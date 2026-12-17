/* Teleprompter by Australian Jeevitham - plain JavaScript, everything stays on the phone.
   Scripts and settings live in localStorage; camera videos are made on the phone and never uploaded.
   On every file change bump ?v=N in index.html AND the list + VERSION in sw.js. */
(function () {
  'use strict';

  var VER = (function () { var s = document.querySelector('script[src*="app.js"]'); var m = s && /v=(\d+)/.exec(s.src); return m ? m[1] : '1'; })();
  var KEY = 'aj-tp-scripts', PREF = 'aj-tp-prefs';
  var app = document.getElementById('app');
  document.getElementById('appVer').textContent = 'v' + VER;

  /* ---------- storage ---------- */
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { toast('Could not save - the phone storage may be full.'); } }

  var DEF = {
    speed: 4, size: Math.round(Math.min(60, Math.max(34, window.innerWidth / 9))), line: 1.45, margin: 7,
    align: 'left', marker: 50, camMarker: 50, countdown: 3, mirror: false, showMarker: true, color: '#FFFFFF'
  };
  var prefs = Object.assign({}, DEF, load(PREF, {}));
  prefs.speed = Math.max(1, Math.min(15, Math.round(prefs.speed) || DEF.speed));
  function savePrefs() { save(PREF, prefs); }

  var scripts = load(KEY, null);
  if (!scripts) {
    scripts = [{
      id: newId(), title: 'Try me first', updated: Date.now(),
      text: 'Hello and welcome! This is a sample script, so you can see how the teleprompter works.\n\n' +
        'Tap the screen to start or pause. Drag up or down to move back or forward.\n\n' +
        '[smile] Words in square brackets show in yellow. Use them for notes to yourself, like pauses or actions.\n\n' +
        'നമസ്കാരം! മലയാളം സ്ക്രിപ്റ്റുകളും ഇതിൽ നന്നായി വായിക്കാം.\n\n' +
        'Change the speed with the minus and plus buttons. When you are ready, make your own script from the home screen.'
    }];
    save(KEY, scripts);
  }
  function saveScripts() { save(KEY, scripts); }
  function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  function byId(id) { for (var i = 0; i < scripts.length; i++) if (scripts[i].id === id) return scripts[i]; return null; }

  /* ---------- helpers ---------- */
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function words(t) { var m = String(t).replace(/\[[^\]]*\]/g, ' ').match(/\S+/g); return m ? m.length : 0; }
  function titleOf(s) { if (s.title && s.title.trim()) return s.title.trim(); var first = (s.text || '').trim().split('\n')[0]; return first ? first.slice(0, 50) : 'Untitled script'; }
  function mins(sec) { sec = Math.max(0, Math.round(sec)); return Math.floor(sec / 60) + ':' + ('0' + sec % 60).slice(-2); }
  function readTime(t) { var w = words(t); return w ? '~' + mins(w / 130 * 60) + ' at normal pace' : 'empty'; }
  function ago(ts) {
    var d = (Date.now() - ts) / 1000;
    if (d < 60) return 'just now'; if (d < 3600) return Math.floor(d / 60) + ' min ago';
    if (d < 86400) return Math.floor(d / 3600) + ' h ago';
    return new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  }
  var toastT;
  function toast(msg) {
    var el = document.querySelector('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); }
    el.textContent = msg; el.hidden = false; clearTimeout(toastT); toastT = setTimeout(function () { el.hidden = true; }, 3200);
  }
  var ICON = {
    play: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>',
    back: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M15.4 7.4 14 6l-6 6 6 6 1.4-1.4L10.8 12z"/></svg>',
    restart: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M12 5V2L7 6l5 4V7a5 5 0 1 1-5 5H5a7 7 0 1 0 7-7z"/></svg>',
    mirror: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M11 2h2v20h-2zM9 6v12L2 18zm6 0 7 12h-7z" opacity=".95"/></svg>',
    cam: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path fill="currentColor" d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11z"/></svg>',
    rec: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="7" fill="currentColor"/></svg>',
    minus: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M5 11h14v2H5z"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>',
    add: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M11 5h2v6h6v2h-6v6h-2v-6H5v-2h6z"/></svg>'
  };

  /* ---------- install (same idea as English Coach) ---------- */
  var installEvt = null;
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); installEvt = e; if (location.hash === '' || location.hash === '#/') route(); });
  function standalone() { return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  function isIOS() { return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1); }

  /* ---------- router ---------- */
  function route() {
    var parts = (location.hash.replace(/^#\/?/, '') || '').split('/');
    if (parts[0] !== 'play') closeStage(true);
    if (parts[0] === 'edit' && byId(parts[1])) return editPage(byId(parts[1]));
    if (parts[0] === 'play' && byId(parts[1])) return playPage(byId(parts[1]), parts[2] === 'cam');
    if (parts[0] === 'settings') return settingsPage();
    homePage();
  }
  window.addEventListener('hashchange', route);

  /* ---------- home ---------- */
  function homePage() {
    document.title = 'Teleprompter for Phone - Malayalam & English | Australian Jeevitham';
    var list = scripts.slice().sort(function (a, b) { return b.updated - a.updated; });
    var html = '<h1>Teleprompter</h1><p class="lead">Read your script while you film. Malayalam and English, mirror mode and selfie-camera recording. Your scripts stay on this phone.</p>' +
      '<div class="row"><button class="btn primary" id="newBtn">' + ICON.add + 'New script</button>' +
      '<label class="btn" for="fileIn">Open a .txt file</label><input type="file" id="fileIn" accept=".txt,text/plain" class="sr"></div>' +
      '<h2>Your scripts</h2>';
    if (!list.length) html += '<div class="card empty">No scripts yet. Tap <b>New script</b> and paste your text.</div>';
    else html += '<ul class="scripts">' + list.map(function (s) {
      return '<li class="card" style="padding:0"><div class="script"><a class="info" href="#/edit/' + s.id + '" style="text-decoration:none"><b>' + esc(titleOf(s)) + '</b>' +
        '<small>' + words(s.text) + ' words · ' + readTime(s.text) + ' · ' + ago(s.updated) + '</small></a>' +
        '<a class="play-mini" href="#/play/' + s.id + '" data-play aria-label="Start ' + esc(titleOf(s)) + '">' + ICON.play + '</a></div></li>';
    }).join('') + '</ul>';

    if (!standalone()) {
      html += '<h2>Put it on your home screen</h2><div class="card stack">';
      if (installEvt) html += '<p>Install the teleprompter like an app. It opens full screen and works without internet.</p><button class="btn navy" id="installBtn">Install the app</button>';
      else if (isIOS()) html += '<p>On iPhone: open this page in <b>Safari</b>, tap the <b>Share</b> button, then <b>Add to Home Screen</b>.</p>';
      else html += '<p>In Chrome, tap the <b>⋮</b> menu, then <b>Add to Home screen</b> or <b>Install app</b>. It then opens full screen and works without internet.</p>';
      html += '</div>';
    }

    html += '<h2>How to use it</h2><div class="card"><ol class="how">' +
      '<li>Make a script, or paste one in. Leave an empty line between paragraphs.</li>' +
      '<li>Tap <b>Start</b>. Tap the screen to pause or go on; drag to move back.</li>' +
      '<li>Change the speed with <b>−</b> and <b>+</b>. Size, margins and the reading line are in <b>Settings</b>.</li>' +
      '<li>Filming yourself with the front camera? Use <b>Start with camera</b>: the text sits at the top, near the lens, so your eyes look at the viewer.</li>' +
      '<li>Using a teleprompter glass? Turn on <b>Mirror</b>.</li>' +
      '<li>Keyboard or Bluetooth remote: Space = start/pause, ↑ ↓ = speed, Page Up / Page Down = move, M = mirror.</li></ol></div>';
    app.innerHTML = html;

    document.getElementById('newBtn').onclick = function () {
      var s = { id: newId(), title: '', text: '', updated: Date.now() }; scripts.push(s); saveScripts(); location.hash = '#/edit/' + s.id;
    };
    document.getElementById('fileIn').onchange = function (e) {
      var f = e.target.files[0]; if (!f) return;
      if (f.size > 1000000) return toast('That file is too big for a script.');
      var r = new FileReader();
      r.onload = function () { var s = { id: newId(), title: f.name.replace(/\.txt$/i, ''), text: String(r.result).replace(/\r\n?/g, '\n'), updated: Date.now() }; scripts.push(s); saveScripts(); location.hash = '#/edit/' + s.id; };
      r.readAsText(f);
    };
    var ib = document.getElementById('installBtn');
    if (ib) ib.onclick = function () { installEvt.prompt(); installEvt.userChoice.then(function () { installEvt = null; route(); }); };
    app.querySelectorAll('[data-play]').forEach(function (a) { a.addEventListener('click', goFull); });
  }

  /* ---------- editor ---------- */
  function editPage(s) {
    document.title = titleOf(s) + ' - Teleprompter';
    app.innerHTML = '<p><a href="#/" class="muted small">← All scripts</a></p>' +
      '<h1>Edit script</h1>' +
      '<div class="stack"><div><label class="f" for="ttl">Title</label><input class="t" id="ttl" maxlength="80" placeholder="For example: Passion fruit video" value="' + esc(s.title || '') + '"></div>' +
      '<div><label class="f" for="txt">Script</label><textarea class="t" id="txt" placeholder="Type or paste your script here. Leave an empty line between paragraphs. [Notes in square brackets] show in yellow.">' + esc(s.text || '') + '</textarea>' +
      '<p class="stats" id="stats"></p></div></div>' +
      '<div class="start-row"><a class="btn primary" href="#/play/' + s.id + '" data-play>' + ICON.play + 'Start</a>' +
      '<a class="btn navy" href="#/play/' + s.id + '/cam" data-play>' + ICON.cam + 'Start with camera</a></div>' +
      '<p class="hint">Saved on this phone as you type.</p>' +
      '<div class="row" style="margin-top:18px"><button class="btn small" id="dupBtn">Make a copy</button><button class="btn small" id="shareBtn">Share text</button><button class="btn small danger" id="delBtn">Delete</button></div>';
    var ttl = document.getElementById('ttl'), txt = document.getElementById('txt'), stats = document.getElementById('stats');
    function upd() { stats.textContent = words(txt.value) + ' words · ' + readTime(txt.value); }
    var t;
    function store() { s.title = ttl.value; s.text = txt.value; s.updated = Date.now(); clearTimeout(t); t = setTimeout(saveScripts, 300); upd(); }
    ttl.oninput = store; txt.oninput = store; upd();
    window.addEventListener('pagehide', saveScripts);
    if (!s.text) txt.focus();
    app.querySelectorAll('[data-play]').forEach(function (a) {
      a.addEventListener('click', function (e) {
        saveScripts();
        if (!words(txt.value)) { e.preventDefault(); toast('Type or paste your script first.'); return; }
        goFull();
      });
    });
    document.getElementById('dupBtn').onclick = function () {
      var c = { id: newId(), title: (titleOf(s) + ' (copy)').slice(0, 80), text: s.text, updated: Date.now() }; scripts.push(c); saveScripts(); location.hash = '#/edit/' + c.id; toast('Copy made.');
    };
    var sb = document.getElementById('shareBtn');
    if (!navigator.share) sb.hidden = true;
    sb.onclick = function () { navigator.share({ title: titleOf(s), text: s.text }).catch(function () {}); };
    document.getElementById('delBtn').onclick = function () {
      if (!confirm('Delete "' + titleOf(s) + '"? This cannot be undone.')) return;
      scripts = scripts.filter(function (x) { return x !== s; }); saveScripts(); location.hash = '#/'; toast('Script deleted.');
    };
  }

  /* ---------- settings ---------- */
  function settingsPage() {
    document.title = 'Settings - Teleprompter';
    function range(id, label, min, max, step, val, unit, note) {
      return '<div class="set"><label class="lbl" for="' + id + '">' + label + (note ? '<small>' + note + '</small>' : '') + '</label>' +
        '<input type="range" id="' + id + '" min="' + min + '" max="' + max + '" step="' + step + '" value="' + val + '"><span class="val" id="' + id + 'V">' + val + unit + '</span></div>';
    }
    function sw(id, label, on, note) {
      return '<div class="set"><label class="lbl" for="' + id + '">' + label + (note ? '<small>' + note + '</small>' : '') + '</label><span class="switch"><input type="checkbox" id="' + id + '"' + (on ? ' checked' : '') + '><span></span></span></div>';
    }
    function sel(id, label, opts, val) {
      return '<div class="set"><label class="lbl" for="' + id + '">' + label + '</label><select class="t" id="' + id + '">' +
        opts.map(function (o) { return '<option value="' + o[0] + '"' + (String(o[0]) === String(val) ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></div>';
    }
    app.innerHTML = '<p><a href="#/" class="muted small">← All scripts</a></p><h1>Settings</h1><p class="lead">These are used for every script. You can also change speed and size while reading.</p>' +
      '<h2>Text</h2><div class="card">' +
      range('size', 'Text size', 20, 120, 2, prefs.size, '') +
      range('line', 'Line spacing', 1.1, 2.2, 0.05, prefs.line, '') +
      range('margin', 'Side margins', 0, 25, 1, prefs.margin, '%') +
      sel('align', 'Text alignment', [['left', 'Left'], ['center', 'Centre']], prefs.align) +
      sel('color', 'Text colour', [['#FFFFFF', 'White'], ['#FFE76A', 'Yellow'], ['#9BE7A0', 'Green']], prefs.color) +
      '<div class="preview" id="prev">നമസ്കാരം! Hello and welcome to my channel.</div></div>' +
      '<h2>Reading</h2><div class="card">' +
      range('speed', 'Starting speed', 1, 15, 1, prefs.speed, '') +
      range('marker', 'Reading line', 10, 80, 1, prefs.marker, '%', 'How far down the screen the line you read sits. You can also drag the orange arrows on the prompter.') +
      range('camMarker', 'Reading line with camera', 6, 80, 1, prefs.camMarker, '%', 'Higher is closer to the front camera, so your eyes look at the lens') +
      sw('showMarker', 'Show the reading line', prefs.showMarker) +
      sel('countdown', 'Countdown before starting', [[0, 'None'], [3, '3 seconds'], [5, '5 seconds']], prefs.countdown) +
      sw('mirror', 'Mirror the text', prefs.mirror, 'For a teleprompter glass') +
      '</div><div class="row" style="margin-top:16px"><button class="btn small" id="resetBtn">Back to the usual settings</button></div>' +
      '<h2>Your privacy</h2><div class="card"><p class="small">Scripts and settings are saved only in this browser on this phone. The camera is used only while you film, and videos are saved straight to your phone - nothing is uploaded to us.</p></div>';

    function applyPrev() {
      var p = document.getElementById('prev');
      p.style.fontSize = Math.min(prefs.size, 56) + 'px'; p.style.lineHeight = prefs.line; p.style.textAlign = prefs.align;
      p.style.color = prefs.color; p.style.paddingLeft = p.style.paddingRight = prefs.margin + '%'; p.style.fontWeight = 700;
    }
    ['size', 'line', 'margin', 'speed', 'marker', 'camMarker'].forEach(function (id) {
      var el = document.getElementById(id), v = document.getElementById(id + 'V');
      el.oninput = function () { prefs[id] = parseFloat(el.value); v.textContent = el.value + (id === 'margin' || /arker/.test(id) ? '%' : ''); savePrefs(); applyPrev(); };
    });
    ['align', 'color', 'countdown'].forEach(function (id) {
      var el = document.getElementById(id);
      el.onchange = function () { prefs[id] = id === 'countdown' ? parseInt(el.value, 10) : el.value; savePrefs(); applyPrev(); };
    });
    ['showMarker', 'mirror'].forEach(function (id) {
      var el = document.getElementById(id); el.onchange = function () { prefs[id] = el.checked; savePrefs(); };
    });
    document.getElementById('resetBtn').onclick = function () { prefs = Object.assign({}, DEF); savePrefs(); settingsPage(); toast('Settings reset.'); };
    applyPrev();
  }

  /* ---------- full screen + screen awake ---------- */
  function goFull() {
    var d = document.documentElement;
    if (!document.fullscreenElement && d.requestFullscreen && !standalone()) d.requestFullscreen({ navigationUI: 'hide' }).catch(function () {});
  }
  var wake = null;
  function keepAwake() { if ('wakeLock' in navigator && !wake && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then(function (w) { wake = w; w.addEventListener('release', function () { wake = null; }); }).catch(function () {}); }
  document.addEventListener('visibilitychange', function () { if (P && document.visibilityState === 'visible') keepAwake(); if (P && document.visibilityState === 'hidden') pause(); });

  /* ---------- the prompter ---------- */
  var P = null; // current stage state

  function renderText(t) {
    return String(t).replace(/\r\n?/g, '\n').trim().split(/\n\s*\n/).map(function (para) {
      return '<p>' + esc(para).replace(/\[([^\]\n]{1,80})\]/g, '<span class="cue">[$1]</span>') + '</p>';
    }).join('') + '<p class="end">— End —</p>';
  }

  function playPage(s, withCam) {
    closeStage(true);
    document.title = titleOf(s) + ' - Teleprompter';
    var st = document.createElement('div');
    st.className = 'stage';
    st.innerHTML = '<video playsinline muted></video><div class="shade"></div>' +
      '<div class="viewport"><div class="flip"><div class="textbox"></div></div><div class="dim-above"></div><div class="marker"><i></i><b class="mh l" aria-hidden="true"></b><b class="mh r" aria-hidden="true"></b></div></div>' +
      '<div class="count" aria-live="assertive"></div><div class="recbadge">REC <span>0:00</span></div>' +
      '<div class="bar topbar"><button class="sbtn" data-a="exit" aria-label="Back to the script">' + ICON.back + '</button><span class="ttl"></span><span class="time"></span></div>' +
      '<div class="bar botbar">' +
      '<div class="ctl-row"><div class="stepper"><button class="sbtn" data-a="slower" aria-label="Slower">' + ICON.minus + '</button><span class="v"><span data-o="speed"></span><small>speed</small></span><button class="sbtn" data-a="faster" aria-label="Faster">' + ICON.plus + '</button></div>' +
      '<div class="stepper"><button class="sbtn" data-a="smaller" aria-label="Smaller text">A−</button><span class="v"><span data-o="size"></span><small>size</small></span><button class="sbtn" data-a="bigger" aria-label="Bigger text">A+</button></div></div>' +
      '<div class="ctl-row"><button class="sbtn" data-a="restart" aria-label="Back to the start">' + ICON.restart + '</button>' +
      '<button class="sbtn" data-a="mirror" aria-label="Mirror the text" aria-pressed="false">' + ICON.mirror + '</button>' +
      '<button class="sbtn big" data-a="toggle" aria-label="Start">' + ICON.play + '</button>' +
      '<button class="sbtn" data-a="cam" aria-label="Camera on or off" aria-pressed="false">' + ICON.cam + '</button>' +
      '<button class="sbtn rec" data-a="rec" aria-label="Record a video">' + ICON.rec + '</button></div></div>' +
      '<div class="progress"><b></b></div>';
    document.body.appendChild(st);
    document.body.classList.add('playing');

    P = {
      s: s, st: st, box: st.querySelector('.textbox'), vp: st.querySelector('.viewport'), marker: st.querySelector('.marker'),
      dim: st.querySelector('.dim-above'), count: st.querySelector('.count'), timeEl: st.querySelector('.time'), prog: st.querySelector('.progress b'),
      video: st.querySelector('video'), playBtn: st.querySelector('[data-a=toggle]'),
      offset: 0, max: 1, playing: false, last: 0, raf: 0, drag: null, hideT: 0, cdT: 0, camOn: false, stream: null, rec: null
    };
    st.querySelector('.ttl').textContent = titleOf(s);
    P.box.innerHTML = renderText(s.text);
    st.classList.toggle('mirror', !!prefs.mirror);
    st.classList.toggle('nomarker', !prefs.showMarker);
    layout(); showOut();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { if (P) layout(); });

    st.addEventListener('click', onClick);
    st.addEventListener('pointerdown', onDown);
    st.addEventListener('pointermove', onMove);
    st.addEventListener('pointerup', onUp);
    st.addEventListener('pointercancel', onUp);
    st.addEventListener('wheel', onWheel, { passive: false });
    keepAwake();
    if (withCam) setCam(true);
    P.raf = requestAnimationFrame(tick);
    if (prefs.showMarker && !prefs.markerTip) {
      prefs.markerTip = true; savePrefs();
      setTimeout(function () { if (P) toast('Drag the orange arrows up or down to move the reading line.'); }, 600);
    }
  }

  function markerKey() { return P.camOn ? 'camMarker' : 'marker'; }
  function markerY() { return Math.round(P.vp.clientHeight * prefs[markerKey()] / 100); }
  // keep = keep the text where it is (used while dragging the reading line).
  function layout(keep) {
    if (!P) return;
    var ratio = P.max > 1 ? P.offset / P.max : 0, off = P.offset;
    var b = P.box.style, my = markerY();
    b.fontSize = prefs.size + 'px'; b.lineHeight = prefs.line; b.textAlign = prefs.align; b.color = prefs.color;
    b.paddingLeft = b.paddingRight = prefs.margin + '%';
    b.paddingTop = Math.max(0, my - prefs.size * prefs.line * 0.62) + 'px';
    b.paddingBottom = P.vp.clientHeight + 'px';
    P.marker.style.top = my + 'px';
    P.dim.style.height = Math.max(0, my - prefs.size * prefs.line * 0.7) + 'px';
    P.st.classList.toggle('cam', P.camOn);
    P.st.classList.toggle('camtop', P.camOn && prefs.camMarker <= 40);
    P.max = Math.max(1, P.box.offsetHeight - P.vp.clientHeight - prefs.size * prefs.line * 0.5);
    P.offset = keep ? Math.min(off, P.max) : ratio * P.max;
    draw();
  }
  window.addEventListener('resize', function () { if (P) layout(); });

  // Each speed step is a clear jump: speed 4 = about 150 words a minute on a phone held upright.
  function pxPerSec() { return prefs.speed * prefs.size * 0.3; }
  function draw() {
    P.box.style.transform = 'translate3d(0,' + (-P.offset).toFixed(2) + 'px,0)';
    P.prog.style.width = (P.offset / P.max * 100).toFixed(2) + '%';
    P.timeEl.textContent = mins((P.max - P.offset) / pxPerSec()) + ' left';
  }
  function tick(now) {
    if (!P) return;
    var dt = P.last ? Math.min(0.1, (now - P.last) / 1000) : 0; P.last = now;
    if (P.playing && !P.drag) {
      P.offset += pxPerSec() * dt;
      if (P.offset >= P.max) { P.offset = P.max; pause(); if (P.rec) setTimeout(function () { if (P && P.rec && !P.playing) stopRec(); }, 1500); }
      draw();
    }
    P.raf = requestAnimationFrame(tick);
  }

  function showOut() {
    P.st.querySelector('[data-o=speed]').textContent = prefs.speed;
    P.st.querySelector('[data-o=size]').textContent = prefs.size;
    var m = P.st.querySelector('[data-a=mirror]'); m.classList.toggle('on', !!prefs.mirror); m.setAttribute('aria-pressed', !!prefs.mirror);
    var c = P.st.querySelector('[data-a=cam]'); c.classList.toggle('on', P.camOn); c.setAttribute('aria-pressed', P.camOn);
    P.st.querySelector('[data-a=rec]').classList.toggle('on', !!P.rec);
    P.playBtn.innerHTML = P.playing ? ICON.pause : ICON.play;
    P.playBtn.setAttribute('aria-label', P.playing ? 'Pause' : 'Start');
  }
  function bars(show) {
    clearTimeout(P.hideT);
    P.st.classList.toggle('hidebars', !show);
    if (show && P.playing) P.hideT = setTimeout(function () { if (P && P.playing) P.st.classList.add('hidebars'); }, 1800);
  }

  function play(force) {
    if (!P || P.playing || P.cdT) return;
    if (P.offset >= P.max - 1) P.offset = 0;
    var n = prefs.countdown;
    if (!force && n > 0 && P.offset < 5) {
      P.st.classList.add('hidebars');
      P.count.classList.add('on'); P.count.textContent = n;
      var step = function () {
        if (!P) return;
        n -= 1;
        if (n <= 0) { P.cdT = 0; P.count.classList.remove('on'); play(true); return; }
        P.count.textContent = n; P.cdT = setTimeout(step, 1000);
      };
      P.cdT = setTimeout(step, 1000);
      return;
    }
    if (P.pendingRec) { P.pendingRec = false; startRecorder(); }
    P.playing = true; P.last = 0; showOut(); bars(false);
  }
  function pause() {
    if (!P) return;
    if (P.cdT) { clearTimeout(P.cdT); P.cdT = 0; P.count.classList.remove('on'); P.pendingRec = false; }
    P.playing = false; showOut(); bars(true);
  }
  function toggle() { if (P.playing || P.cdT) pause(); else play(); }
  function nudge(px) { P.offset = Math.max(0, Math.min(P.max, P.offset + px)); draw(); }

  function act(a) {
    switch (a) {
      case 'exit': return leave();
      case 'toggle': return toggle();
      case 'restart': pause(); P.offset = 0; draw(); return;
      case 'slower': prefs.speed = Math.max(1, Math.round(prefs.speed) - 1); break;
      case 'faster': prefs.speed = Math.min(15, Math.round(prefs.speed) + 1); break;
      case 'smaller': prefs.size = Math.max(16, prefs.size - 4); savePrefs(); layout(); break;
      case 'bigger': prefs.size = Math.min(140, prefs.size + 4); savePrefs(); layout(); break;
      case 'mirror': prefs.mirror = !prefs.mirror; P.st.classList.toggle('mirror', prefs.mirror); break;
      case 'cam': if (P.rec) return toast('Stop recording first.'); setCam(!P.camOn); return;
      case 'rec': return P.rec ? stopRec() : startRec();
    }
    savePrefs(); showOut(); draw(); bars(true);
  }

  function onClick(e) {
    var b = e.target.closest('[data-a]');
    if (b) { e.stopPropagation(); act(b.getAttribute('data-a')); }
  }
  function onDown(e) {
    if (e.target.closest('.bar, .sheet')) return;
    if (e.target.closest('.mh')) {
      e.preventDefault();
      P.mdrag = { id: e.pointerId };
      P.marker.classList.add('dragging');
      try { P.st.setPointerCapture(e.pointerId); } catch (x) {}
      return;
    }
    P.drag = { y: e.clientY, off: P.offset, moved: false, id: e.pointerId };
    try { P.st.setPointerCapture(e.pointerId); } catch (x) {}
  }
  function onMove(e) {
    if (P.mdrag && P.mdrag.id === e.pointerId) {
      var r = P.vp.getBoundingClientRect();
      var pc = Math.round((e.clientY - r.top) / r.height * 100);
      var k = markerKey(), lo = P.camOn ? 6 : 10;
      pc = Math.max(lo, Math.min(80, pc));
      if (pc !== prefs[k]) { prefs[k] = pc; layout(true); }
      return;
    }
    if (!P.drag || P.drag.id !== e.pointerId) return;
    var dy = e.clientY - P.drag.y;
    if (Math.abs(dy) > 8) P.drag.moved = true;
    if (P.drag.moved) { P.offset = Math.max(0, Math.min(P.max, P.drag.off - dy)); draw(); }
  }
  function onUp(e) {
    if (P.mdrag && P.mdrag.id === e.pointerId) {
      P.mdrag = null; P.marker.classList.remove('dragging'); savePrefs(); return;
    }
    if (!P.drag || P.drag.id !== e.pointerId) return;
    var moved = P.drag.moved; P.drag = null; P.last = 0;
    if (!moved && e.type === 'pointerup') {
      if (P.playing || P.cdT) pause();
      else if (P.st.classList.contains('hidebars')) bars(true);
      else play();
    }
  }
  function onWheel(e) { if (e.target.closest('.sheet')) return; e.preventDefault(); nudge(e.deltaY); }

  document.addEventListener('keydown', function (e) {
    if (!P || e.target.closest && e.target.closest('input, textarea, select')) return;
    var k = e.key, line = prefs.size * prefs.line;
    if (k === ' ' || k === 'Enter' || k === 'k' || k === 'AudioVolumeUp' || k === 'MediaPlayPause') { e.preventDefault(); toggle(); }
    else if (k === 'ArrowUp' || k === 'ArrowRight' || k === '+' || k === '=') { e.preventDefault(); act('faster'); }
    else if (k === 'ArrowDown' || k === 'ArrowLeft' || k === '-') { e.preventDefault(); act('slower'); }
    else if (k === 'PageDown') { e.preventDefault(); nudge(line * 3); }
    else if (k === 'PageUp') { e.preventDefault(); nudge(-line * 3); }
    else if (k === 'Home') { e.preventDefault(); act('restart'); }
    else if (k === 'm' || k === 'M') act('mirror');
    else if (k === 'Escape') leave();
  });

  /* ---------- camera + recording ---------- */
  function setCam(on) {
    if (!on) { stopStream(); P.camOn = false; layout(); showOut(); return Promise.resolve(false); }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { toast('This browser cannot use the camera. Try Chrome or Safari.'); return Promise.resolve(false); }
    return navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1920 }, height: { ideal: 1080 }, frameRate: { ideal: 30 } },
      audio: { echoCancellation: true, noiseSuppression: true }
    }).then(function (stream) {
      if (!P) { stream.getTracks().forEach(function (t) { t.stop(); }); return false; }
      P.stream = stream; P.video.srcObject = stream; P.video.play().catch(function () {});
      P.camOn = true; layout(); showOut(); return true;
    }).catch(function (err) {
      toast(err && err.name === 'NotAllowedError' ? 'Camera not allowed. Allow the camera and microphone for this site in the browser settings.' : 'Could not start the camera.');
      return false;
    });
  }
  function stopStream() { if (P && P.stream) { P.stream.getTracks().forEach(function (t) { t.stop(); }); P.stream = null; P.video.srcObject = null; } }

  function pickType() {
    if (!window.MediaRecorder) return null;
    var list = ['video/mp4;codecs=avc1.42E01F,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'];
    for (var i = 0; i < list.length; i++) if (MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i];
    return '';
  }
  function startRec() {
    if (pickType() === null) return toast('This browser cannot record video. Use your camera app with Mirror off instead.');
    var go = function () { pause(); P.offset = 0; draw(); P.pendingRec = true; play(); };
    if (P.camOn) go(); else setCam(true).then(function (ok) { if (ok) go(); });
  }
  function startRecorder() {
    var type = pickType(), opts = { videoBitsPerSecond: 8000000 };
    if (type) opts.mimeType = type;
    var r;
    try { r = new MediaRecorder(P.stream, opts); } catch (e) { try { r = new MediaRecorder(P.stream); } catch (x) { toast('Could not start recording.'); return; } }
    var chunks = [];
    r.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    r.onstop = function () { finished(new Blob(chunks, { type: (r.mimeType || type || 'video/webm').split(';')[0] })); };
    r.start(1000);
    P.rec = r; P.recStart = Date.now();
    var badge = P.st.querySelector('.recbadge'); badge.classList.add('on');
    P.recT = setInterval(function () { if (P) badge.querySelector('span').textContent = mins((Date.now() - P.recStart) / 1000); }, 500);
    showOut();
  }
  function stopRec() {
    if (!P || !P.rec) return;
    clearInterval(P.recT); P.st.querySelector('.recbadge').classList.remove('on');
    var r = P.rec; P.rec = null; pause();
    if (r.state !== 'inactive') r.stop();
    showOut();
  }
  function finished(blob) {
    if (!P) return;
    var ext = /mp4/.test(blob.type) ? 'mp4' : 'webm';
    var d = new Date(), name = 'teleprompter-' + d.getFullYear() + ('0' + (d.getMonth() + 1)).slice(-2) + ('0' + d.getDate()).slice(-2) + '-' + ('0' + d.getHours()).slice(-2) + ('0' + d.getMinutes()).slice(-2) + '.' + ext;
    var url = URL.createObjectURL(blob);
    var file = null; try { file = new File([blob], name, { type: blob.type }); } catch (e) {}
    var canShare = file && navigator.canShare && navigator.canShare({ files: [file] });
    var sh = document.createElement('div'); sh.className = 'sheet';
    sh.innerHTML = '<h2>Your video is ready</h2><p>' + (blob.size / 1048576).toFixed(1) + ' MB · ' + ext.toUpperCase() + '. Save it before you film again - it is not kept here.</p>' +
      '<div class="stack"><a class="btn primary block" href="' + url + '" download="' + name + '">Save to phone</a>' +
      (canShare ? '<button class="btn block" data-s="share">Share…</button>' : '') +
      '<button class="btn block" data-s="close">Done</button></div>';
    P.st.appendChild(sh);
    sh.addEventListener('click', function (e) {
      var b = e.target.closest('[data-s]'); if (!b) return;
      if (b.getAttribute('data-s') === 'share') navigator.share({ files: [file], title: name }).catch(function () {});
      else { sh.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 60000); }
    });
  }

  function leave() {
    if (P && P.rec && !confirm('Stop recording and leave? The video will be lost.')) return;
    var id = P && P.s.id;
    closeStage();
    location.hash = id ? '#/edit/' + id : '#/';
  }
  function closeStage(quiet) {
    if (!P) return;
    if (P.rec) { P.rec.onstop = null; try { P.rec.stop(); } catch (e) {} P.rec = null; clearInterval(P.recT); }
    clearTimeout(P.cdT); clearTimeout(P.hideT); cancelAnimationFrame(P.raf);
    stopStream();
    P.st.remove(); P = null;
    document.body.classList.remove('playing');
    if (wake) { wake.release().catch(function () {}); wake = null; }
    if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(function () {});
  }

  /* ---------- start ---------- */
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(function () {});
})();

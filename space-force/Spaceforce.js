/* ==========================================================
   Spaceforce.js — penghubung Game.css + Game.js ke index.html
   Urutan: font -> Game.css -> pasang markup -> Game.js
   Taruh Spaceforce.js, Game.js, Game.css di folder yang sama.
   Status bisa dicek di console: window.SpaceForce.status
   ========================================================== */
(function () {
  'use strict';
  if (window.SpaceForce) return; // cegah dimuat dobel

  var cur  = document.currentScript;
  var BASE = cur && cur.src ? cur.src.slice(0, cur.src.lastIndexOf('/') + 1) : '';
  var FILES = { css: 'Game.css', js: 'Game.js' };
  var FONT_URL = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap';

  var state = window.SpaceForce = { version: '1.0', status: 'loading', base: BASE, files: FILES };

  var MARKUP = `
<div id="app">
<canvas id="cv" width="400" height="240" aria-label="Layar permainan"></canvas>
<div id="layer" class="layer">
<button id="pauseBtn" hidden aria-label="Jeda">II</button>
<div id="ui" class="screen mid"></div>
<div id="toast" role="status" hidden></div>
</div>
</div>

`;

  function log(m) { console.log('[Spaceforce] ' + m); }

  function loadCSS(href, optional) {
    return new Promise(function (ok, fail) {
      var l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      l.onload = function () { ok(l); };
      l.onerror = function () { optional ? ok(l) : fail(new Error('Gagal memuat ' + href)); };
      document.head.appendChild(l);
    });
  }

  function loadJS(src) {
    return new Promise(function (ok, fail) {
      var s = document.createElement('script');
      s.src = src;
      s.charset = 'utf-8';
      s.onload = function () { ok(s); };
      s.onerror = function () { fail(new Error('Gagal memuat ' + src)); };
      document.body.appendChild(s);
    });
  }

  function mount() {
    if (document.getElementById('app')) { log('#app sudah ada, markup tidak dipasang ulang'); return; }
    var host = document.getElementById('spaceforce') || document.body;
    host.insertAdjacentHTML('beforeend', MARKUP);
  }

  function showError(err) {
    console.error('[Spaceforce]', err);
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;padding:24px;background:#07061a;color:#ff7b86;font:16px monospace;text-align:center;z-index:99';
    d.textContent = 'Space Force gagal dimuat: ' + err.message;
    document.body.appendChild(d);
  }

  function start() {
    if (!document.title) document.title = 'Space Force';
    loadCSS(FONT_URL, true); // font opsional, tidak ditunggu
    loadCSS(BASE + FILES.css)
      .then(function () { log(FILES.css + ' dimuat'); mount(); log('markup dipasang'); return loadJS(BASE + FILES.js); })
      .then(function () { state.status = 'ready'; log(FILES.js + ' dimuat — game berjalan'); })
      .catch(function (e) { state.status = 'error'; showError(e); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

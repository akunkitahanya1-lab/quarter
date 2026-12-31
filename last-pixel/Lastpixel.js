/* ==========================================================
   Lastpixel.js — penghubung Game.css + Game.js ke index.html
   Urutan: font -> Game.css -> pasang markup -> Game.js
   Taruh Lastpixel.js, Game.js, Game.css di folder yang sama.
   Status bisa dicek di console: window.LastPixel.status
   ========================================================== */
(function () {
  'use strict';
  if (window.LastPixel) return; // cegah dimuat dobel

  var cur  = document.currentScript;
  var BASE = cur && cur.src ? cur.src.slice(0, cur.src.lastIndexOf('/') + 1) : '';
  var FILES = { css: 'Game.css', js: 'Game.js' };
  var FONT_URL = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Pixelify+Sans:wght@400;600;700&display=swap';

  var state = window.LastPixel = { version: '1.0', status: 'loading', base: BASE, files: FILES };

  var MARKUP = `
<div id="app">
<canvas id="cv" aria-label="Layar game Last Pixel"></canvas>
<div id="hud" class="layer" hidden>
 <div id="stats">
  <div class="st" id="s_hp"><span>HP</span><i><b style="background:var(--blood)"></b></i></div>
  <div class="st" id="s_food"><span>LPR</span><i><b style="background:var(--food)"></b></i></div>
  <div class="st" id="s_water"><span>HAUS</span><i><b style="background:var(--water)"></b></i></div>
  <div class="st" id="s_stam"><span>STM</span><i><b style="background:var(--stam)"></b></i></div>
  <div id="lvrow"><b id="lvl">Lv 1</b><i><u id="xpb"></u></i></div>
  <div id="wep"></div>
  <div id="buffs"></div>
  <canvas id="mini" width="104" height="68" aria-label="Peta mini"></canvas>
 </div>
 <div id="topr"><button id="tAuto" aria-label="Auto tarung">AUTO</button><button id="tBag">TAS</button><button id="tCraft">RAKIT</button><button id="tPause" aria-label="Jeda">II</button></div>
 <div id="quest"></div>
 <div id="toasts" aria-live="polite"></div>
 <div id="banner"></div>
 <div id="boss" hidden>SUBJEK NOL<i><b></b></i></div>
</div>
<div id="ctl" class="layer" hidden>
 <div id="joyzone"><div id="joy"><div id="knob"></div></div></div>
 <div id="pad">
  <button class="k" id="bT" hidden>LEMPAR</button><button class="k" id="bR">LARI</button><button class="k" id="bC">JONG<br>KOK</button>
  <button class="k" id="bW">GANTI</button><button class="k" id="bJ">LOMPAT</button>
  <button class="k" id="bE">AKSI</button><button class="k" id="bA">SERANG</button>
 </div>
 <div id="quick"></div>
</div>
<div id="dialog" class="layer" hidden><div id="dbox"><div id="dname"></div><div id="dtext"></div><div id="dchoices"></div><div id="dnext">ketuk untuk lanjut ▶</div></div></div>
<div id="fish" class="layer" hidden><div id="fbox"><div id="fmsg"></div><div id="ftrack"><div id="fzone"></div><div id="fcur"></div></div><div id="fprog"><b></b></div><button class="pbtn" id="fbtn">TARIK</button><button class="pbtn" id="fquit">Berhenti</button></div></div>
<div id="panel" class="layer" hidden><div id="pbox"><div id="phead"></div><div id="pbody"></div></div></div>
<div id="cut" class="layer" hidden><button class="pbtn" id="cskip">Lewati ▶▶</button><div id="ctext"><span id="cname"></span><span id="cline"></span><b id="cauto"></b></div></div>
<div id="over" class="layer" hidden></div>
<div id="menu" class="layer" hidden>
 <div class="logo">LAST<br><span>PIXEL</span></div>
 <p>Bertahan hidup di Valhalla</p>
 <div class="mbox" id="mMain"><button class="pbtn main" id="mStart">START</button><button class="pbtn" id="mOption">OPTION</button></div>
 <div class="mbox" id="mPlay" hidden><button class="pbtn main" id="mCont">LANJUTKAN</button><button class="pbtn" id="mNew">GAME BARU</button><button class="pbtn" id="mBack">KEMBALI</button></div>
 <div id="ver">v1.2 ALPHA · Kenzo Reyzhano Abimanyu</div>
</div>
<div id="opt" class="layer" hidden>
 <div id="obox">
  <h2>OPTION</h2>
  <div class="orow"><span>Suara</span><button class="pbtn" id="oSound">NYALA</button></div>
  <div class="orow"><span>Musik</span><div class="vol" id="vMusic"></div></div>
  <div class="orow"><span>SFX</span><div class="vol" id="vSfx"></div></div>
  <div class="orow"><span>Getar</span><button class="pbtn" id="oVib"></button></div>
  <div class="orow"><span>Guncangan layar</span><button class="pbtn" id="oShake"></button></div>
  <div class="obtns"><button class="pbtn" id="oHelp">Cara Main</button><button class="pbtn" id="oNews">Yang Baru</button></div>
  <div id="credit"><small>PEMBUAT</small><strong>Kenzo Reyzhano Abimanyu</strong><span>Last Pixel · v1.2 ALPHA</span></div>
  <button class="pbtn main" id="oBack">KEMBALI</button>
 </div>
</div>
<div id="loading" class="layer"><div class="logo">LAST<br><span>PIXEL</span></div><canvas id="walker" width="32" height="32"></canvas><div id="bar"><div id="barfill"></div></div><div id="loadpct">0%</div><div id="tip"></div></div>
</div>
`;

  function log(m) { console.log('[Lastpixel] ' + m); }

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
    var host = document.getElementById('lastpixel') || document.body;
    host.insertAdjacentHTML('beforeend', MARKUP);
  }

  function showError(err) {
    console.error('[Lastpixel]', err);
    var d = document.createElement('div');
    d.style.cssText = 'position:fixed;left:0;top:0;right:0;bottom:0;display:flex;align-items:center;justify-content:center;padding:24px;background:#0d0b14;color:#ff7b86;font:16px monospace;text-align:center;z-index:99';
    d.textContent = 'Last Pixel gagal dimuat: ' + err.message;
    document.body.appendChild(d);
  }

  function start() {
    if (!document.title) document.title = 'Last Pixel';
    loadCSS(FONT_URL, true); // font opsional, tidak ditunggu
    loadCSS(BASE + FILES.css)
      .then(function () { log(FILES.css + ' dimuat'); mount(); log('markup dipasang'); return loadJS(BASE + FILES.js); })
      .then(function () { state.status = 'ready'; log(FILES.js + ' dimuat — game berjalan'); })
      .catch(function (e) { state.status = 'error'; showError(e); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();

/* Launcher one-last-seed - memuat markup HTML, Game.css, dan Game.js */
(() => {
  'use strict';
  const BODY_HTML = "<div id=\"rotate-lock\">\n  <canvas id=\"rotate-canvas\" width=\"32\" height=\"32\"></canvas>\n  <div class=\"rot-title\">ROTATE YOUR DEVICE</div>\n  <div class=\"rot-sub\">Please turn your device horizontally to continue.</div>\n</div>\n\n<div id=\"app\">\n  <div id=\"wrap\">\n    <canvas id=\"c\"></canvas>\n    <div id=\"hud\"></div>\n    <div id=\"prompt\"><span id=\"pn\"></span><button class=\"chip\" id=\"pa\"></button><button class=\"chip\" id=\"pbw\"><kbd>E</kbd><span id=\"pb\"></span></button></div>\n    <div id=\"banner\"></div>\n    <div id=\"dlg\" class=\"px-box\">\n      <div id=\"dlg-head\"><canvas id=\"dlg-ico\" width=\"20\" height=\"20\"></canvas><b id=\"dn\"></b></div>\n      <div id=\"dt\"></div>\n      <small>[E / SPASI / KETUK] LANJUT</small>\n    </div>\n    <div id=\"toast\"></div>\n    <div id=\"menu\"></div>\n    <div id=\"cut\"><button id=\"cut-skip\" class=\"px-btn\">LEWATI</button><canvas id=\"cut-art\" width=\"160\" height=\"96\"></canvas><div id=\"ct\"></div><small>[KETUK / E / SPASI]</small><span id=\"cut-count\"></span></div>\n    <div id=\"fade\"><i style=\"top:18%\"></i><i style=\"top:31%\"></i><i style=\"top:44%\"></i><i style=\"top:58%\"></i><i style=\"top:69%\"></i><i style=\"top:83%\"></i></div>\n    <div id=\"joy\"><div id=\"knob\"></div></div>\n    <div id=\"btns\">\n      <button id=\"bI\" class=\"m-btn\"><span>INV</span></button>\n      <button id=\"bE\" class=\"m-btn\"><span>E</span></button>\n      <button id=\"bA\" class=\"m-btn\"><span>AKSI</span></button>\n    </div>\n  </div>\n  <div id=\"loader\">\n    <div class=\"load-logo\">ONE LAST SEED</div>\n    <canvas id=\"load-seed\" width=\"32\" height=\"32\"></canvas>\n    <div class=\"load-bar-wrap\">\n      <div class=\"load-bar-outer\"><div id=\"load-bar-fill\"></div></div>\n      <div class=\"load-meta\"><span id=\"load-txt\">LOADING WORLD</span><span id=\"load-pct\">0%</span></div>\n    </div>\n  </div>\n</div>";
  if (!document.body.dataset.qgsMounted) {
    document.body.dataset.qgsMounted = '1';
    document.body.insertAdjacentHTML('afterbegin', BODY_HTML);
  }
  const s = document.createElement('script');
  s.src = 'Game.js';
  document.body.appendChild(s);
})();

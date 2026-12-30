/* ===========================================================
   LABIRIN LAPAR - labirinlapar.js (Retro Pixel Edition)
   Penyambung: memuat game.css dan game.js ke index.html,
   sambil menampilkan layar pemuatan piksel 0 sampai 100 persen.
   =========================================================== */
(function () {
  'use strict';

  var me = document.currentScript;
  var base = me && me.src ? me.src.replace(/[^\/]*$/, '') : '';
  var head = document.head || document.getElementsByTagName('head')[0];

  var css = document.createElement('style');
  css.textContent =
    'html,body{margin:0;height:100%;background:#090714;image-rendering:pixelated}' +
    '#llboot{position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px;' +
    'background:#0c091d;color:#f3f1ff;' +
    'font-family:"Press Start 2P","VT323","Courier New",monospace;transition:opacity .35s steps(4)}' +
    '#llboot.out{opacity:0;pointer-events:none}' +
    '#llboot .t{font-size:clamp(18px,4.5vh,36px);font-weight:700;letter-spacing:.1em;text-align:center;line-height:1.4;text-transform:uppercase;text-shadow:4px 4px 0 #261b5c}' +
    '#llboot .t b{display:block;color:#ffd400;font-size:1.35em;margin-top:6px;text-shadow:4px 4px 0 #7a2c00}' +
    '#llboot .bar{width:min(320px,74vw);height:18px;border:3px solid #f3f1ff;background:#181236;padding:2px;box-sizing:border-box;box-shadow:4px 4px 0 #000}' +
    '#llboot .bar i{display:block;height:100%;width:0;background:repeating-linear-gradient(90deg,#ffd400 0 10px,#ff9900 10px 12px)}' +
    '#llboot .p{font-size:12px;letter-spacing:.14em;color:#7df9ff}' +
    '#llboot .e{max-width:340px;text-align:center;color:#ff5a6a;font-size:11px;line-height:1.7;display:none}';
  head.appendChild(css);

  var boot = document.createElement('div');
  boot.id = 'llboot';
  boot.innerHTML = '<div class="t">LABIRIN<b>LAPAR</b></div><div class="bar"><i></i></div><div class="p">0%</div><div class="e"></div>';
  (document.body || document.documentElement).appendChild(boot);
  var fill = boot.querySelector('.bar i'), txt = boot.querySelector('.p'), err = boot.querySelector('.e');

  var target = 0, shown = 0, done = false;
  function tick() {
    shown += (target - shown) * .2 + .4;
    if (shown > target) shown = target;
    var v = Math.round(shown);
    fill.style.width = v + '%'; txt.textContent = v + '%';
    if (shown >= 100 && done) {
      setTimeout(function () {
        boot.classList.add('out');
        setTimeout(function () { boot.remove(); css.remove(); }, 400);
      }, 180);
      return;
    }
    requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);

  function fail(name) {
    err.style.display = 'block';
    err.textContent = 'GAGAL MEMUAT ' + name + '. PASTIKAN SEMUA FILE BERADA DALAM SATU FOLDER.';
    target = shown = 0; fill.style.width = '0'; txt.textContent = 'ERROR';
  }

  var font = document.createElement('link');
  font.rel = 'stylesheet';
  font.href = 'https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap';
  head.appendChild(font);

  var link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = base + 'game.css';
  link.onload = function () {
    target = 45;
    var js = document.createElement('script');
    js.src = base + 'game.js';
    js.onload = function () {
      target = 85;
      var tries = 0;
      (function waitBoot() {
        var L = window.LabirinLapar;
        if (L && L.booted) { target = 100; done = true; }
        else if (++tries > 200) fail('PERMAINAN');
        else setTimeout(waitBoot, 25);
      })();
    };
    js.onerror = function () { fail('game.js'); };
    document.body.appendChild(js);
  };
  link.onerror = function () { fail('game.css'); };
  target = 15;
  head.appendChild(link);
})();

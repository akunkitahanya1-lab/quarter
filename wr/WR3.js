// Wasteland Riders - versi JS dari index.txt
// Cara pakai: <script src="index.js"></script> di file HTML kosong

(function() {
  document.documentElement.lang = 'id';

  // 1. Tambah meta + title + css
  const head = document.head;
  const baseEl = head.querySelector('base');
  const baseTag = baseEl ? baseEl.outerHTML : '';
  head.innerHTML = baseTag + `
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
    <link rel="stylesheet" href="css/style.css">
    <title>Wasteland Riders</title>
    <meta name="claude:viewport-fit-sides" content="cover">
    <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&family=VT323&display=swap">
  `;

  // 2. Bikin isi body-nya (yang tadinya di index.txt)
  document.body.innerHTML = `
  <div id="app">
    <canvas id="game" width="480" height="270" aria-label="Layar permainan"></canvas>
    <div id="hud" class="layer" hidden></div>
    <div id="ui" class="layer" hidden></div>
    <div id="cut" class="layer" hidden></div>
    <div id="modal" class="layer" hidden></div>
    <div id="portrait" class="layer"><div class="ph"></div><div>PUTAR HP KE MODE<br>LANDSCAPE</div><div style="font:18px var(--body);color:var(--mut)">Game ini hanya bisa dimainkan mendatar</div></div>
    <div id="loader" class="layer on" role="status" aria-live="polite">
      <canvas id="ldCv" width="480" height="270"></canvas>
      <div id="ldUI">
        <h1 class="logo"><span>WASTELAND</span><span>RIDERS</span></h1>
        <div id="ldBottom">
          <div id="ldTitle">Preparing the Wasteland...</div>
          <div id="ldBar"><div id="ldFill"></div></div>
          <div class="row"><span id="ldStage">Starting...</span><span id="ldPct">0%</span></div>
          <div id="ldTip"></div>
          <div class="row"><span id="ldDetail" class="mut"></span><button id="ldSound">SUARA: SENTUH</button></div>
          <div id="ldErr" hidden></div>
        </div>
      </div>
    </div>
  </div>
  `;

  // 3. Ini yang tadinya <script>window.WRM={};</script>
  window.WRM = {};

  // 4. Load file JS game-nya
  function loadJS(src) {
    const s = document.createElement('script');
    s.async = false;
    s.src = src;
    document.body.appendChild(s);
  }
  loadJS('js/loader.js');
  loadJS('js/main.js');
})();
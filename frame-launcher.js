/* Quarter Game Station — launcher untuk game yang berjalan di iframe terisolasi.
   Dipakai oleh: Labirin Lapar, Manuk Mumbul, Last Pixel, Pixel Rift, Space Force, Pixel Tetris, Wasteland Riders.
   Tiap game dimuat di iframe sendiri (srcdoc, tanpa file HTML baru), sehingga CSS/JS
   satu game tidak bisa merusak katalog maupun game lain. Gameplay asli tidak diubah.
   Menambah game baru bergaya sama: tambah satu baris di GAMES + satu entri di GAME_STATION_GAMES. */
(() => {
  'use strict';

  // body = markup yang dibutuhkan game; script = launcher asli game (tidak diubah).
  const GAMES = {
    launchLabirin:     { id: 'labirin-lapar',    title: 'Labirin Lapar',    dir: 'labirin lapar', bg: '#090714',
      body: '', script: 'labirinlapar.js' },
    launchManukMumbul: { id: 'manuk-mumbul',     title: 'Manuk Mumbul',     dir: 'manuk-mumbul',  bg: '#120a26',
      body: '<div id="manuk-mumbul"></div>', script: 'ManukMumbul.js' },
    launchLastPixel:   { id: 'last-pixel',       title: 'Last Pixel',       dir: 'last-pixel',    bg: '#0d0b14',
      body: '', script: 'Lastpixel.js' },
    launchPixelRift:   { id: 'pixel-rift',       title: 'Pixel Rift',       dir: 'pixel-rift',    bg: '#000',
      body: '<canvas id="game" aria-label="Layar game Pixel Rift"></canvas><div id="rot">PUTAR PERANGKAT KE LANDSCAPE</div>', script: 'pixel rift.js' },
    launchSpaceForce:  { id: 'space-force',      title: 'Space Force',      dir: 'space-force',   bg: '#07061a',
      body: '', script: 'Spaceforce.js' },
    launchTetris:      { id: 'tetris',           title: 'Pixel Tetris',     dir: 'tetris',        bg: '#07081a',
      head: '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap"><link rel="stylesheet" href="Game.css"><script src="https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js"><\/script>',
      body: '<div id="app"></div>', script: 'Tetris.js', module: true },
    launchWastelandRiders: { id: 'wasteland-riders', title: 'Wasteland Riders', dir: 'wr',        bg: '#0c080c',
      body: '', script: 'WR3.js' },
    launchOneLastSeed:     { id: 'one-last-seed',    title: 'One Last Seed',    dir: 'one-last-seed', bg: '#0d1614',
      head: "<link rel=\"stylesheet\" href=\"Game.css\"><script src=\"https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js\"><\/script><script src=\"https://cdn.jsdelivr.net/npm/motion@11.11.13/dist/motion.js\"><\/script>",
      body: '', script: 'OneLastSeed.js' },
    launchTurboPixel:      { id: 'turbo-pixel',      title: 'Turbo Pixel',      dir: 'turbo-pixel',   bg: '#070b18',
      head: "<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family=Press+Start+2P&display=swap\"><link rel=\"stylesheet\" href=\"Game.css\"><script src=\"https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js\"><\/script>",
      body: '', script: 'TurboPixel.js' },
    launchTheHive:         { id: 'the-hive',         title: 'The Hive',         dir: 'the-hive',      bg: '#080a0f',
      head: "<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600&family=Poppins:wght@300;400;500;600;700;800&display=swap\"><link rel=\"stylesheet\" href=\"Game.css\"><script src=\"https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js\"><\/script>",
      body: '', script: 'TheHive.js' },
    launchIslandRacing:    { id: 'island-racing',    title: 'Island Racing',    dir: 'island-racing', bg: '#2b8ff0',
      head: "<meta name=\"theme-color\" content=\"#2b8ff0\"><link rel=\"stylesheet\" href=\"assets/css/main.css\"><link rel=\"stylesheet\" href=\"assets/css/menu.css\"><link rel=\"stylesheet\" href=\"assets/css/solo.css\"><link rel=\"stylesheet\" href=\"assets/css/premium.css\"><script src=\"https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js\"><\/script>",
      body: '', script: 'IslandRacing.js' },
    launchTideglass:       { id: 'tideglass',        title: 'Tideglass',        dir: 'tideglass',     bg: '#041526',
      head: "<link rel=\"stylesheet\" href=\"https://fonts.googleapis.com/css2?family=Press+Start+2P&family=Fredoka:wght@500;600;700&family=Nunito:wght@600;700;800&display=swap\"><link rel=\"stylesheet\" href=\"Game.css\"><script src=\"https://cdnjs.cloudflare.com/ajax/libs/gsap/3.12.5/gsap.min.js\"><\/script>",
      body: '', script: 'Tideglass.js' }
  };

  // Dokumen mini untuk iframe (srcdoc) — tidak ada file HTML tambahan di proyek.
  const buildDoc = g => {
    const base = new URL(g.dir + '/', document.baseURI).href;
    return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8"><base href="' + base + '">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no">' +
      '<title>' + g.title + '</title><style>html,body{margin:0;height:100%;background:' + g.bg + ';overflow:hidden;overscroll-behavior:none}</style>' +
      (g.head || '') +
      '</head><body>' + g.body + '<script' + (g.module ? ' type="module"' : '') + ' src="' + g.script + '"><\/script></body></html>';
  };

  const CATALOG_TITLE = document.title;
  let overlay = null, frame = null, exitBtn = null, current = null, opening = false;

  const killSwipe = e => { if (current) e.preventDefault(); };

  function lockPage(on) {
    const root = document.documentElement;
    root.classList.toggle('qgs-locked', on);
    // cegah scroll/swipe/pull-to-refresh halaman selama game berjalan
    const opt = { passive: false };
    if (on) {
      document.addEventListener('touchmove', killSwipe, opt);
      document.addEventListener('wheel', killSwipe, opt);
    } else {
      document.removeEventListener('touchmove', killSwipe, opt);
      document.removeEventListener('wheel', killSwipe, opt);
    }
  }

  function leaveFullscreen() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    } catch (_) {}
  }

  function close() {
    if (!current) return;
    const id = current.id;
    if (frame) { try { frame.src = 'about:blank'; } catch (_) {} frame.remove(); }
    overlay?.remove();
    exitBtn?.remove();
    overlay = frame = exitBtn = null;
    current = null;
    document.body.classList.remove('playing-' + id);
    lockPage(false);
    document.title = CATALOG_TITLE;
    leaveFullscreen();
  }

  function build(game) {
    overlay = document.createElement('div');
    overlay.className = 'qgs-play';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-label', game.title);

    frame = document.createElement('iframe');
    frame.title = game.title;
    frame.allow = 'fullscreen; gamepad; autoplay; camera';
    frame.allowFullscreen = true;
    frame.referrerPolicy = 'same-origin';
    frame.srcdoc = buildDoc(game);
    frame.addEventListener('load', () => { try { frame.contentWindow.focus(); } catch (_) {} });

    exitBtn = document.createElement('button');
    exitBtn.type = 'button';
    exitBtn.className = 'qgs-exit';
    exitBtn.setAttribute('aria-label', 'Kembali ke katalog game');
    exitBtn.innerHTML = '<span aria-hidden="true">←</span> KATALOG';
    exitBtn.addEventListener('click', close);

    overlay.append(frame, exitBtn);
    document.body.append(overlay);
    document.body.classList.add('playing-' + game.id);
    lockPage(true);
    document.title = game.title + ' — Quarter Game Station';

    // Fullscreen (butuh gestur pengguna; diabaikan bila browser menolak)
    try {
      const r = overlay.requestFullscreen ? overlay.requestFullscreen() : overlay.webkitRequestFullscreen?.();
      r?.catch?.(() => {});
    } catch (_) {}
  }

  function open(game) {
    if (current || opening) return;
    opening = true;
    current = game;
    const go = () => {
      opening = false;
      if (current === game) {
        try {
          build(game);
        } catch (err) {
          console.error('[QGS] Gagal membuka game:', game.id, err);
          current = null;
          opening = false;
          document.documentElement.classList.remove('qgs-lock');
          document.body.classList.remove('qgs-lock');
          lockPage(false);
          if (typeof window.qgsShowToast === 'function') {
            window.qgsShowToast('Gagal membuka ' + game.title + ': ' + (err && err.message ? err.message : err));
          }
        }
      }
    };
    try {
      if (window.GameStationIntro && typeof window.GameStationIntro.play === 'function') {
        window.GameStationIntro.play(go);
      } else {
        go();
      }
    } catch (err) {
      console.error('[QGS] Intro error, lanjut langsung:', err);
      go();
    }
  }

  Object.keys(GAMES).forEach(name => { window[name] = () => open(GAMES[name]); });
  window.addEventListener('pagehide', close);
})();

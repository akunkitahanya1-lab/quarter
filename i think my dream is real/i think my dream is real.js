/* I Think My Dream Is Real — launcher, dimuat oleh katalog Game Station.
 *
 * Game ini berjalan sendiri begitu game.js dimuat (tidak punya start/stop),
 * jadi dijalankan di dalam iframe. Saat ditutup, iframe dibuang sehingga
 * loop, audio, dan listener game ikut berhenti sepenuhnya.
 * Progres tetap tersimpan lewat localStorage milik game.
 */
(() => {
  const BASE = new URL('./', document.currentScript.src);
  const CATALOG_TITLE = document.title;
  const GAME_TITLE = 'I Think My Dream Is Real';
  let frame = null;
  let exitButton = null;

  function ensureExitButton() {
    if (exitButton) return;
    exitButton = document.createElement('button');
    exitButton.type = 'button';
    exitButton.className = 'sw-catalog-exit';
    exitButton.innerHTML = '<span aria-hidden="true">←</span> KATALOG';
    exitButton.setAttribute('aria-label', 'Kembali ke katalog game');
    // Di tengah atas: sisi kiri dan kanan dipakai HUD game.
    exitButton.style.left = '50%';
    exitButton.style.transform = 'translateX(-50%)';
    exitButton.style.padding = '8px 13px';
    exitButton.style.opacity = '.8';
    exitButton.addEventListener('click', closeGame);
    document.body.appendChild(exitButton);
  }

  function leaveFullscreen() {
    try {
      if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen();
      else if (document.webkitFullscreenElement && document.webkitExitFullscreen) document.webkitExitFullscreen();
      if (screen.orientation && screen.orientation.unlock) screen.orientation.unlock();
    } catch (_) {}
  }

  function buildFrame() {
    const f = document.createElement('iframe');
    f.title = GAME_TITLE;
    f.setAttribute('allow', 'fullscreen; autoplay');
    f.setAttribute('allowfullscreen', '');
    f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;background:#000;z-index:2147482000;visibility:hidden';
    f.srcdoc =
      '<!DOCTYPE html><html><head><meta charset="utf-8">' +
      '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">' +
      '<link rel="stylesheet" href="' + new URL('game.css', BASE).href + '">' +
      '<style>html,body{margin:0;height:100%;overflow:hidden;background:#000}</style>' +
      '</head><body><script src="' + new URL('game.js', BASE).href + '"><\/script></body></html>';
    return f;
  }

  function showGame() {
    if (!frame) return;
    let ok = true;
    try { ok = !!frame.contentDocument.getElementById('dr'); } catch (_) {}
    if (!ok) {
      closeGame();
      alert(GAME_TITLE + ' gagal dimuat. Periksa file game.js dan game.css.');
      return;
    }
    frame.style.visibility = 'visible';
    ensureExitButton();
    exitButton.style.display = 'inline-flex';
    document.body.classList.add('playing-dream');
    try { frame.contentWindow.focus(); } catch (_) {}
  }

  function closeGame() {
    if (frame) { frame.remove(); frame = null; }
    if (exitButton) exitButton.style.display = 'none';
    document.body.classList.remove('playing-dream');
    document.title = CATALOG_TITLE;
    leaveFullscreen();
  }

  function runIntro(done) {
    if (window.GameStationIntro && typeof window.GameStationIntro.play === 'function') {
      window.GameStationIntro.play(done);
    } else {
      done();
    }
  }

  function launch() {
    if (frame) return;
    let introDone = false;
    let ready = false;
    const tryShow = () => { if (introDone && ready) showGame(); };

    // Intro dimulai langsung dari klik PLAY agar izin fullscreen browser berlaku.
    runIntro(() => { introDone = true; tryShow(); });

    frame = buildFrame();
    const mine = frame;
    frame.addEventListener('load', () => { if (frame === mine) { ready = true; tryShow(); } });
    document.body.appendChild(frame);
  }

  window.launchDream = launch;
  window.closeDream = closeGame;
})();

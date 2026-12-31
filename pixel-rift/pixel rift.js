'use strict';

(function () {
  const head = document.head || document.getElementsByTagName('head')[0];

  const link = document.createElement('link');
  link.rel = 'stylesheet';
  link.href = 'game.css';
  head.appendChild(link);

  function loadGameScript() {
    const script = document.createElement('script');
    script.src = 'game.js';
    script.async = false;
    (document.body || head).appendChild(script);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadGameScript, { once: true });
  } else {
    loadGameScript();
  }
})();

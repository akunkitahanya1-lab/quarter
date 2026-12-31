// Gerak menu terpusat. Mengikuti setelan Motion game (ir_rm) dan prefers-reduced-motion.
let gsap = null;
try { gsap = (await import('https://esm.sh/gsap@3.13.0')).gsap; } catch (e) { console.warn('GSAP tidak termuat', e); }
const calm = () => {
  let s = null; try { s = localStorage.getItem('ir_rm'); } catch {}
  return s === null ? matchMedia('(prefers-reduced-motion: reduce)').matches : s === '1';
};
const UI = '.menu-screen,.mp-setup-screen,.lobby-screen,.panel,.ir-mode-shell,#sPausePanel,#sResult';

function enter(root) {
  if (!gsap || calm()) return;
  const parts = [...root.querySelectorAll('h1,h2,h3,.tagline,.pbtn,.btn,.sb')].filter(e => e.offsetParent).slice(0, 16);
  gsap.fromTo(root, { opacity: 0 }, { opacity: 1, duration: .3, clearProps: 'opacity', overwrite: 'auto' });
  gsap.fromTo(parts, { opacity: 0, y: 12, scale: .97 }, { opacity: 1, y: 0, scale: 1, duration: .34, stagger: .04, ease: 'power3.out', clearProps: 'opacity,transform', overwrite: 'auto' });
}
// layar yang baru ditampilkan (class hidden dilepas) mendapat animasi masuk
const seen = new MutationObserver(list => {
  for (const { target, oldValue } of list)
    if (/\bhidden\b/.test(oldValue || '') && !target.classList.contains('hidden')) enter(target);
});
document.querySelectorAll('.menu-screen,.mp-setup-screen,.lobby-screen,#pauseOverlay').forEach(el => seen.observe(el, { attributeFilter: ['class'], attributeOldValue: true }));
const first = document.getElementById('menuScreen');
if (first && !first.classList.contains('hidden')) enter(first);

// tombol membesar halus saat ditekan; tombol kontrol balap tidak ikut
let pressed = null;
const release = () => { if (pressed) gsap.to(pressed, { scale: 1, duration: .25, ease: 'power2.out', clearProps: 'transform', overwrite: 'auto' }); pressed = null; };
if (gsap) {
  document.addEventListener('pointerdown', e => {
    const b = e.target.closest?.('button,.mp-arena-card,.ccard,.tcard');
    if (!b || b.disabled || !b.closest(UI) || calm()) return;
    release(); pressed = b; gsap.to(b, { scale: 0.985, duration: .11, ease: 'power2.out', overwrite: 'auto' });
  }, { passive: true });
  addEventListener('pointerup', release); addEventListener('pointercancel', release);
}

/* Pointer depth is independent of the images' CSS floating transforms. */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero) return;
  const desktop = matchMedia('(min-width: 861px) and (hover: hover) and (pointer: fine)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let finger = null;
  let visible = true;
  const enabled = () => visible && !document.hidden && !reduced.matches;
  let frame = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;
  const render = () => {
    frame = 0;
    if (!enabled()) return;
    x += (targetX - x) * 0.11;
    y += (targetY - y) * 0.11;
    const settled = Math.abs(targetX - x) + Math.abs(targetY - y) <= 0.05;
    if (settled) { x = targetX; y = targetY; }
    hero.style.setProperty('--hero-pointer-x', `${x.toFixed(2)}px`);
    hero.style.setProperty('--hero-pointer-y', `${y.toFixed(2)}px`);
    if (!settled) frame = requestAnimationFrame(render);
  };
  const schedule = () => {
    if (!frame && enabled()) frame = requestAnimationFrame(render);
  };
  const reset = () => { finger = null; targetX = 0; targetY = 0; schedule(); };
  const sync = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    hero.classList.toggle('hero-motion-paused', !visible || document.hidden);
    if (!enabled()) {
      finger = null;
      x = y = targetX = targetY = 0;
      hero.style.removeProperty('--hero-pointer-x');
      hero.style.removeProperty('--hero-pointer-y');
    } else schedule();
  };
  const follow = ({ clientX, clientY }) => {
    const bounds = hero.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    targetX = Math.max(-11, Math.min(11, ((clientX - bounds.left) / bounds.width - 0.5) * 22));
    targetY = Math.max(-8, Math.min(8, ((clientY - bounds.top) / bounds.height - 0.58) * 20));
    schedule();
  };
  hero.addEventListener('pointermove', (event) => {
    if (desktop.matches && enabled() && finger === null && event.pointerType !== 'touch') follow(event);
  }, { passive: true });
  hero.addEventListener('pointerleave', (event) => {
    if (event.pointerType !== 'touch' && finger === null) reset();
  });

  // Passive touch events keep following the finger during native scrolling.
  const endTouch = () => { if (finger !== null) reset(); };
  hero.addEventListener('touchstart', (event) => {
    if (!enabled() || event.touches.length !== 1 || event.target.closest('a, button, input, [role="button"]')) {
      endTouch();
      return;
    }
    finger = event.touches[0].identifier;
    follow(event.touches[0]);
  }, { passive: true });
  hero.addEventListener('touchmove', (event) => {
    if (finger === null) return;
    if (event.touches.length !== 1 || event.touches[0].identifier !== finger) return endTouch();
    follow(event.touches[0]);
  }, { passive: true });
  hero.addEventListener('touchend', endTouch, { passive: true });
  hero.addEventListener('touchcancel', endTouch, { passive: true });
  window.addEventListener('videopower:routechange', reset);
  window.addEventListener('blur', reset);
  document.addEventListener('visibilitychange', sync);
  desktop.addEventListener('change', reset);
  reduced.addEventListener('change', sync);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      sync();
    }).observe(hero);
  }
  sync();
})();

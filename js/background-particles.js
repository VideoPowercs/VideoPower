(() => {
  const colors = { orange: '#ffa100', snow: '#ffffff' };
  let mode='orange';
  try { if(localStorage.getItem('vp-background-particles')==='snow') mode='snow'; } catch {}
  const button = document.getElementById('bg-particles-toggle');
  const hamburger = document.getElementById('hamburger');
  const mobile = matchMedia('(max-width: 860px)');
  const canvas = document.createElement('canvas'); canvas.id = 'bg-particles-layer';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');
  let particles = [];
  let frame = null;
  let paused = false;
  let w = 0, h = 0, pixelRatio = 0, previousTime = null;

  function setSnow(enabled) {
    mode = enabled ? 'snow' : 'orange';
    button.setAttribute('aria-pressed', String(enabled));
    button.setAttribute('aria-label', enabled ? 'Switch to amber particles' : 'Enable snow effect');
    try { localStorage.setItem('vp-background-particles', mode); } catch {}
  }

  function resize() {
    if (paused || (w === innerWidth && h === innerHeight && pixelRatio === devicePixelRatio)) return;
    w = innerWidth;
    h = innerHeight;
    pixelRatio = devicePixelRatio;
    canvas.width = w * pixelRatio;
    canvas.height = h * pixelRatio;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    // CSS pixels per second, matching the original motion at 60 FPS.
    particles = Array.from({ length: Math.min(64, Math.floor(w * h / 19000)) }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 1 + Math.random() * 2.2,
      vy: 15 + Math.random() * 42,
      vx: (Math.random() - 0.5) * 14.4,
      a: 0.12 + Math.random() * 0.34,
    }));
  }

  function draw(now) {
    const seconds = paused || previousTime === null ? 0 : (now - previousTime) / 1000;
    previousTime = now;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = colors[mode];
    for (const p of particles) {
      p.y += p.vy * seconds;
      p.x += p.vx * seconds;
      if (p.y > h + 3) {
        p.y = (p.y + 4) % (h + 7) - 4;
        p.x = Math.random() * w;
      }
      if (p.x < 0 || p.x > w) {
        p.x = p.x < 0 ? -p.x : 2 * w - p.x;
        p.vx *= -1;
      }
      ctx.globalAlpha = p.a;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    frame = paused ? null : requestAnimationFrame(draw);
  }

  function syncMenu() {
    const open = mobile.matches && hamburger.getAttribute('aria-expanded') === 'true';
    if (open === paused) return;
    paused = open;
    previousTime = null;
    if (paused) {
      cancelAnimationFrame(frame);
      frame = null;
    } else {
      resize();
      frame = requestAnimationFrame(draw);
    }
  }

  // Keep the selected colour visible while the menu holds the particles still.
  button.addEventListener('click', () => {
    setSnow(mode !== 'snow');
    if (paused) draw(performance.now());
  });
  document.addEventListener('visibilitychange', () => { previousTime = null; });
  addEventListener('resize', resize);
  resize();
  setSnow(mode === 'snow');
  frame = requestAnimationFrame(draw);
  if (hamburger) {
    new MutationObserver(syncMenu).observe(hamburger, { attributes: true, attributeFilter: ['aria-expanded'] });
    mobile.addEventListener('change', syncMenu);
    syncMenu();
  }
})();

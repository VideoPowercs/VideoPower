(() => {
  const root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 800;
  let winter;
  let amount = 0;
  let cleanup;

  const canvas = document.createElement('canvas');
  canvas.id = 'bg-particles-layer';
  canvas.setAttribute('aria-hidden', 'true');
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  // Decorative children leave the existing hover layers and hit targets intact.
  function addFrost() {
    if (root.hasAttribute('data-winter-art')) return;
    root.setAttribute('data-winter-art', '');
    document.querySelectorAll('.bonus-reward-card, .giveaway-card').forEach(host => {
      const frost = document.createElement('span');
      frost.className = 'vp-frost';
      frost.setAttribute('aria-hidden', 'true');
      host.appendChild(frost);
    });
  }

  function setWinter(enabled, animate = true) {
    clearTimeout(cleanup);
    winter = enabled;
    if (winter) addFrost();
    root.toggleAttribute('data-winter', winter);
    if (!animate || reduced.matches) amount = Number(winter);
    if (!winter && root.hasAttribute('data-winter-art')) {
      cleanup = setTimeout(() => {
        root.removeAttribute('data-winter-art');
        document.querySelectorAll('.vp-frost').forEach(art => art.remove());
      }, reduced.matches ? 0 : duration);
    }
  }

  // One season for all visitors, regardless of device time zone or old toggle settings.
  const riga = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Europe/Riga', month: 'numeric', day: 'numeric'
  });
  const hour = 60 * 60 * 1000;
  let seasonTimer;
  function syncSeason() {
    const now = Date.now();
    const parts = riga.formatToParts(now);
    const month = Number(parts.find(p => p.type === 'month').value);
    const day = Number(parts.find(p => p.type === 'day').value);
    const enabled = month === 12 || (month === 1 && day <= 3);
    if (enabled !== winter) setWinter(enabled, winter !== undefined);

    // Riga midnight is on a UTC hour boundary, including across DST changes.
    clearTimeout(seasonTimer);
    seasonTimer = setTimeout(syncSeason, hour - (now % hour));
  }
  syncSeason();
  addEventListener('pageshow', syncSeason);
  addEventListener('focus', syncSeason);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) syncSeason();
  });
  if (!ctx) return;

  let w, h, pixelRatio, amber, snow;
  let previousTime = null, elapsed = 0;
  function resize() {
    if (w === innerWidth && h === innerHeight && pixelRatio === devicePixelRatio) return;
    w = innerWidth;
    h = innerHeight;
    pixelRatio = devicePixelRatio;
    canvas.width = w * pixelRatio;
    canvas.height = h * pixelRatio;
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    // Original amber density and speed, in CSS pixels per second.
    amber = Array.from({ length: Math.min(64, Math.floor(w * h / 19000)) }, () => ({
      x: Math.random() * w, y: Math.random() * h,
      r: 1 + Math.random() * 2.2, vy: 15 + Math.random() * 42,
      vx: (Math.random() - 0.5) * 14.4, a: 0.12 + Math.random() * 0.34
    }));
    snow = Array.from({ length: Math.min(150, Math.ceil(w * h / 8500)) }, (_, i) => {
      // More distant flakes than foreground flakes.
      const depth = i % 7 === 0 ? 2 : i % 3 === 0 ? 1 : 0;
      return {
        x: Math.random() * w, y: Math.random() * h,
        r: [0.8, 1.5, 2.4][depth] + Math.random() * 0.55,
        vy: [14, 28, 46][depth] + Math.random() * 10,
        a: 0.23 + Math.random() * 0.32 + depth * 0.045,
        phase: Math.random() * Math.PI * 2
      };
    });
  }

  function paint(particles, opacity, seconds, isSnow) {
    if (!opacity) return;
    ctx.fillStyle = isSnow ? '#effaff' : '#ffa100';
    const breeze = 15 * Math.max(0, Math.sin(elapsed * 0.49)) ** 4 * Math.cos(elapsed * 0.22);
    for (const p of particles) {
      p.y += p.vy * seconds;
      if (p.y > h + 3) {
        p.y = (p.y + 4) % (h + 7) - 4;
        p.x = Math.random() * w;
      }
      if (isSnow) {
        p.x += seconds * (Math.sin(elapsed * 0.84 + p.phase) * 6 + breeze * p.r);
        if (p.x < -4) p.x += w + 8;
        if (p.x > w + 4) p.x -= w + 8;
      } else {
        p.x += p.vx * seconds;
        if (p.x < 0 || p.x > w) {
          p.x = p.x < 0 ? -p.x : 2 * w - p.x;
          p.vx *= -1;
        }
      }
      ctx.globalAlpha = p.a * opacity;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function draw(now) {
    const dt = previousTime === null ? 0 : Math.min(0.1, (now - previousTime) / 1000);
    previousTime = now;
    elapsed += dt;
    const step = reduced.matches ? 1 : dt * 1000 / duration;
    amount = Math.max(0, Math.min(1, amount + (winter ? step : -step)));
    const blend = amount * amount * (3 - 2 * amount);
    ctx.clearRect(0, 0, w, h);
    paint(amber, 1 - blend, dt, false);
    paint(snow, blend, reduced.matches ? 0 : dt, true);
    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  document.addEventListener('visibilitychange', () => { previousTime = null; });
  addEventListener('resize', resize);
  resize();
  requestAnimationFrame(draw);
})();

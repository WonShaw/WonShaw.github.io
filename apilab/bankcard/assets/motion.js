// Behind the page: bank cards drifting about, one now and then giving off contactless waves.
(() => {
  const canvas = document.getElementById('motion');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let w = 0, h = 0, cards = [], waves = [], running = false, last = 0, nextWave = 0;

  const rand = (a, b) => a + Math.random() * (b - a);

  function size() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = innerWidth; h = innerHeight;
    canvas.width = w * dpr; canvas.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function seed() {
    const count = Math.max(5, Math.round((w * h) / 110000));
    cards = Array.from({ length: count }, () => ({
      x: rand(0, w), y: rand(0, h), s: rand(0.75, 1.2),
      rot: rand(-0.5, 0.5), spin: rand(-0.00003, 0.00003),
      vx: rand(-0.01, 0.01), vy: rand(-0.008, 0.008), glow: 0,
    }));
  }

  function roundRect(x, y, wd, ht, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + wd, y, x + wd, y + ht, r);
    ctx.arcTo(x + wd, y + ht, x, y + ht, r);
    ctx.arcTo(x, y + ht, x, y, r);
    ctx.arcTo(x, y, x + wd, y, r);
    ctx.closePath();
  }

  // A card at its place: outline, chip and a row of digits, lit up while it sends.
  function drawCard(c) {
    const W = 76 * c.s, H = 48 * c.s;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    roundRect(-W / 2, -H / 2, W, H, 7 * c.s);
    ctx.fillStyle = `rgba(255, 255, 255, ${0.55 + 0.3 * c.glow})`;
    ctx.fill();
    ctx.lineWidth = 1.2;
    ctx.strokeStyle = `rgba(31, 154, 88, ${0.22 + 0.45 * c.glow})`;
    ctx.stroke();
    roundRect(-W / 2 + 9 * c.s, -H / 2 + 10 * c.s, 13 * c.s, 10 * c.s, 2.5 * c.s);
    ctx.fillStyle = `rgba(31, 154, 88, ${0.18 + 0.4 * c.glow})`;
    ctx.fill();
    ctx.fillStyle = `rgba(31, 154, 88, ${0.16 + 0.35 * c.glow})`;
    for (let g = 0; g < 4; g++) {
      ctx.fillRect(-W / 2 + (9 + g * 15) * c.s, H / 2 - 15 * c.s, 11 * c.s, 2.4 * c.s);
    }
    ctx.restore();
  }

  // Contactless waves: three arcs leaving the card's right edge, one after another.
  function drawWave(wv, now) {
    const c = wv.card, t = now - wv.at;
    const W = 76 * c.s;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    for (let i = 0; i < 3; i++) {
      const p = (t - i * 220) / 1500;
      if (p <= 0 || p >= 1) continue;
      const r = (14 + 70 * p) * c.s;
      ctx.beginPath();
      ctx.arc(W / 2 - 6 * c.s, 0, r, -0.75, 0.75);
      ctx.strokeStyle = `rgba(47, 191, 113, ${0.55 * (1 - p)})`;
      ctx.lineWidth = 2;
      ctx.lineCap = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  function draw(now, dt) {
    ctx.clearRect(0, 0, w, h);
    waves = waves.filter(wv => now - wv.at < 2000);
    for (const c of cards) {
      c.x += c.vx * dt; c.y += c.vy * dt; c.rot += c.spin * dt;
      // Back in from the other side once off the screen.
      if (c.x < -80) c.x = w + 80; if (c.x > w + 80) c.x = -80;
      if (c.y < -60) c.y = h + 60; if (c.y > h + 60) c.y = -60;
      c.glow = Math.max(0, c.glow - dt / 1600);
      drawCard(c);
    }
    for (const wv of waves) drawWave(wv, now);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(64, now - (last || now));
    last = now;
    if (now > nextWave) {
      const c = cards[Math.floor(Math.random() * cards.length)];
      c.glow = 1;
      waves.push({ card: c, at: now });
      nextWave = now + rand(900, 1700);
    }
    draw(now, dt);
    requestAnimationFrame(frame);
  }

  function update() {
    const go = !still && !document.hidden;
    if (go && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    if (!go) running = false;
  }

  size();
  seed();
  draw(performance.now(), 0);
  addEventListener('resize', () => { size(); if (!running) draw(performance.now(), 0); });
  document.addEventListener('visibilitychange', update);
  update();
})();

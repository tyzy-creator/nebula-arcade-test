// Twinkling stars and shooting stars on the background canvas.
(function () {
  'use strict';
  const canvas = document.getElementById('sky');
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COLORS = ['255,255,255', '255,255,255', '233,213,255', '191,230,255', '245,208,254'];
  const TRAILS = ['255,150,232', '150,195,255', '214,170,255'];

  let width = 0, height = 0, stars = [], shooters = [];
  let last = 0, nextShoot = 2600, intensity = 1;
  let warp = null; // { start, dur, done }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    makeStars();
  }

  function makeStars() {
    const count = Math.round((width * height) / 2400);
    stars = [];
    for (let i = 0; i < count; i++) {
      const big = Math.random() < 0.07;
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: big ? 1.1 + Math.random() * 1.0 : 0.3 + Math.random() * 0.85,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        base: 0.25 + Math.random() * 0.55,
        amp: 0.25 + Math.random() * 0.5,
        speed: 0.5 + Math.random() * 2.6,
        phase: Math.random() * Math.PI * 2,
        glint: big && Math.random() < 0.7,
      });
    }
  }

  function spawnShooter(big) {
    const fromLeft = Math.random() < 0.5;
    const angle = big ? 0.38 : 0.22 + Math.random() * 0.42;
    const speed = big ? 1.5 : 0.85 + Math.random() * 0.8;
    const dir = fromLeft ? 1 : -1;
    shooters.push({
      x: big ? (fromLeft ? -80 : width + 80) : (fromLeft ? Math.random() * width * 0.55 : width * 0.45 + Math.random() * width * 0.55),
      y: big ? height * 0.12 : Math.random() * height * 0.5 - 20,
      vx: Math.cos(angle) * speed * dir,
      vy: Math.sin(angle) * speed,
      len: big ? 420 : 130 + Math.random() * 190,
      life: 0,
      max: big ? 1300 : 850 + Math.random() * 700,
      w: big ? 2.8 : 1.1 + Math.random() * 0.9,
      trail: TRAILS[(Math.random() * TRAILS.length) | 0],
    });
  }

  function drawStars(seconds) {
    const boost = 0.55 + 0.45 * intensity;
    for (const s of stars) {
      const twinkle = reduceMotion ? 0 : s.amp * Math.sin(s.phase + seconds * s.speed);
      const a = Math.max(0, Math.min(1, s.base + twinkle)) * boost;
      if (a < 0.02) continue;
      ctx.globalAlpha = a;
      ctx.fillStyle = 'rgb(' + s.color + ')';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
      if (s.glint && a > 0.55) {
        const g = s.r * 6 * a;
        ctx.globalAlpha = a * 0.5;
        ctx.fillRect(s.x - g, s.y - 0.4, g * 2, 0.8);
        ctx.fillRect(s.x - 0.4, s.y - g, 0.8, g * 2);
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawShooters(dt) {
    for (let i = shooters.length - 1; i >= 0; i--) {
      const s = shooters[i];
      s.life += dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const p = s.life / s.max;
      const fade = p < 0.12 ? p / 0.12 : p > 0.7 ? Math.max(0, (1 - p) / 0.3) : 1;
      const mag = Math.hypot(s.vx, s.vy);
      const tx = s.x - (s.vx / mag) * s.len;
      const ty = s.y - (s.vy / mag) * s.len;

      const grad = ctx.createLinearGradient(s.x, s.y, tx, ty);
      grad.addColorStop(0, 'rgba(255,255,255,' + 0.95 * fade + ')');
      grad.addColorStop(0.18, 'rgba(' + s.trail + ',' + 0.75 * fade + ')');
      grad.addColorStop(1, 'rgba(' + s.trail + ',0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = s.w;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      const head = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.w * 6);
      head.addColorStop(0, 'rgba(255,255,255,' + fade + ')');
      head.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = head;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.w * 6, 0, Math.PI * 2);
      ctx.fill();

      if (p >= 1) shooters.splice(i, 1);
    }
  }

  // Warp speed: stars stream outward from the middle of the screen.
  function drawWarp(t, dt) {
    const e = Math.min(1, (t - warp.start) / warp.dur);
    const speed = 0.05 + e * e * 2.8;
    const cx = width / 2, cy = height * 0.42;
    ctx.lineCap = 'round';
    for (const s of stars) {
      const dx = s.x - cx, dy = s.y - cy;
      const d = Math.hypot(dx, dy) || 1;
      const step = speed * (0.25 + d / 260) * dt;
      s.x += (dx / d) * step;
      s.y += (dy / d) * step;
      const tail = Math.min(260, step * 7 + 2);
      ctx.globalAlpha = Math.min(1, 0.45 + e * 0.8);
      ctx.strokeStyle = 'rgb(' + s.color + ')';
      ctx.lineWidth = Math.max(0.6, s.r * 1.3);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - (dx / d) * tail, s.y - (dy / d) * tail);
      ctx.stroke();
      if (s.x < -60 || s.x > width + 60 || s.y < -60 || s.y > height + 60) {
        const a = Math.random() * Math.PI * 2, r = 8 + Math.random() * 140;
        s.x = cx + Math.cos(a) * r;
        s.y = cy + Math.sin(a) * r;
      }
    }
    ctx.globalAlpha = 1;
    if (e >= 1) {
      const done = warp.done;
      warp = null;
      makeStars();
      if (done) done();
    }
  }

  function frame(t) {
    const dt = Math.min(50, t - (last || t));
    last = t;
    ctx.clearRect(0, 0, width, height);
    if (warp) {
      if (!warp.start) warp.start = t;
      drawWarp(t, dt);
      requestAnimationFrame(frame);
      return;
    }
    drawStars(t / 1000);
    if (!reduceMotion) {
      nextShoot -= dt;
      if (nextShoot <= 0) {
        spawnShooter(false);
        nextShoot = (1800 + Math.random() * 3600) / Math.max(0.3, intensity);
      }
      drawShooters(dt);
    }
    requestAnimationFrame(frame);
  }

  window.NebulaSky = {
    setIntensity(value) { intensity = value; },
    shoot(big) { if (!reduceMotion) spawnShooter(!!big); },
    warp(duration, done) {
      if (reduceMotion) { if (done) setTimeout(done, 0); return; }
      shooters = [];
      warp = { start: 0, dur: duration, done };
    },
  };

  window.addEventListener('resize', resize);
  resize();
  requestAnimationFrame(frame);
})();

/* Night sky behind the pages: white stars drift left to right, and now and then a meteor falls from the top left. */
(function () {
  'use strict';
  var style = document.createElement('style');
  style.textContent = 'html{background:#000}body{background:transparent!important}'
    + '#login #gx2{background:transparent}'
    + '#gxSky{position:fixed;left:0;top:0;width:100%;height:100%;z-index:-1;pointer-events:none}';
  document.head.appendChild(style);

  var sky = document.createElement('canvas');
  sky.id = 'gxSky';
  sky.setAttribute('aria-hidden', 'true');
  document.body.appendChild(sky);
  var ctx = sky.getContext('2d');
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var W = 0, H = 0, stars = [], meteors = [], wait = 2, last = 0, R = Math.random;

  function size() {
    var w = sky.clientWidth, h = sky.clientHeight, d = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return;
    var rebuild = w !== W || Math.abs(h - H) > 150; /* the phone's address bar must not reshuffle the stars */
    W = w; H = h;
    sky.width = w * d; sky.height = h * d;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    if (rebuild) {
      stars = [];
      for (var i = 0, n = Math.min(160, Math.round(w * h / 5000)); i < n; i++) stars.push({ x: R() * w, y: R() * h, r: .3 + R() * 1.1 });
    }
    draw(0);
  }

  /* mostly slow, sometimes medium, now and then fast */
  function meteor() {
    var p = R(), speed = p < .6 ? 70 + R() * 30 : p < .85 ? 150 + R() * 50 : 320 + R() * 80;
    var a = (30 + R() * 8) * Math.PI / 180;
    meteors.push({
      x: R() * W * .35, y: R() * H * .15, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed,
      len: 50 + speed * .15, w: 1.2 + R() * .8, life: 0, max: speed < 100 ? 4 : speed < 250 ? 2.4 : 1
    });
  }

  function draw(dt) {
    ctx.clearRect(0, 0, W, H);
    ctx.fillStyle = '#fff';
    stars.forEach(function (s) {
      s.x = (s.x + dt * s.r * 7) % W;
      ctx.globalAlpha = .2 + s.r * .4;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 7); ctx.fill();
    });
    meteors = meteors.filter(function (m) {
      m.life += dt; m.x += m.vx * dt; m.y += m.vy * dt;
      if (m.life > m.max) return false;
      var v = Math.hypot(m.vx, m.vy), tx = m.x - m.vx / v * m.len, ty = m.y - m.vy / v * m.len;
      var tail = ctx.createLinearGradient(m.x, m.y, tx, ty);
      tail.addColorStop(0, '#fff'); tail.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = Math.max(0, Math.sin(Math.PI * m.life / m.max));
      ctx.strokeStyle = tail; ctx.lineWidth = m.w; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(tx, ty); ctx.stroke();
      return true;
    });
    ctx.globalAlpha = 1;
  }

  function frame(now) {
    var dt = last ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    wait -= dt;
    if (wait < 0) {
      meteor();
      if (R() < .2) meteor(); /* sometimes two together */
      wait = 5 + R() * 7;
    }
    draw(dt);
    requestAnimationFrame(frame);
  }

  window.addEventListener('resize', size);
  size();
  if (!still) requestAnimationFrame(frame);
})();

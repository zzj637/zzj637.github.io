// Transparent foreground for the homepage star field.
(() => {
  'use strict';
  const canvas = document.getElementById('orbit-sky');
  const ctx = canvas && canvas.getContext('2d');
  if (!ctx) return;

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const tau = Math.PI * 2;
  const clamp = n => Math.min(1, Math.max(0, n));
  let width = 0, height = 0, scale = 0;
  let enabled = !reduced.matches;
  let frame = 0, last = 0, time = 0;
  let x = 0, y = 0, targetX = 0, targetY = 0;

  // Cache the soft halo and diffraction spikes once, not per star and frame.
  function flare(rgb) {
    const sprite = document.createElement('canvas');
    sprite.width = sprite.height = 64;
    const g = sprite.getContext('2d');
    const halo = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    halo.addColorStop(0, '#fff');
    halo.addColorStop(0.09, '#ecfaff');
    halo.addColorStop(0.18, 'rgba(' + rgb + ',.65)');
    halo.addColorStop(0.42, 'rgba(' + rgb + ',.22)');
    halo.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = halo;
    g.fillRect(0, 0, 64, 64);
    g.fillStyle = 'rgba(213,246,255,.65)';
    g.translate(32, 32);
    g.beginPath();
    for (let i = 0; i < 4; i++) {
      g.lineTo(29, 0);
      g.lineTo(1.5, 1.5);
      g.rotate(tau / 4);
    }
    g.fill();
    return sprite;
  }
  const blue = flare('99,202,255');
  const violet = flare('180,143,255');
  const stars = Array.from({ length: 320 }, () => ({
    u: Math.random(), v: Math.random(), depth: Math.random() ** 2,
    phase: Math.random() * tau, speed: 0.8 + Math.random() * 2.2,
    light: Math.random() < 0.28 ? violet : blue
  }));

  function drawStars() {
    const count = Math.min(stars.length, Math.ceil(width * height / 4800));
    for (let i = 0; i < count; i++) {
      const { u, v, depth, phase, speed, light } = stars[i];
      const glow = 0.5 + 0.5 * Math.sin(phase + time * speed);
      const size = 4 + depth * (6 + 7 * glow);
      const px = u * (width + 30) - 15 + x * depth;
      const py = v * (height + 30) - 15 + y * depth;
      ctx.globalAlpha = (0.25 + 0.75 * glow) * (0.56 + 0.44 * depth);
      ctx.drawImage(light, px - size / 2, py - size / 2, size, size);
    }
    ctx.globalAlpha = 1;
  }

  // The same coordinate system drives both the orbital lines and their lights.
  function orbit(radius, angle, direction, light) {
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, tau);
    ctx.lineWidth = 0.85;
    ctx.strokeStyle = 'rgba(151,197,255,.2)';
    ctx.stroke();
    ctx.save();
    ctx.rotate(angle);
    ctx.scale(1, direction);
    const tail = ctx.createLinearGradient(0, -radius * 0.34, 0, 0);
    tail.addColorStop(0, 'rgba(104,172,255,0)');
    tail.addColorStop(1, 'rgba(143,222,255,.94)');
    ctx.beginPath();
    ctx.arc(0, 0, radius, -0.35, 0);
    ctx.strokeStyle = tail;
    ctx.lineWidth = 1.45;
    ctx.stroke();
    ctx.drawImage(light, radius - 14, -14, 28, 28);
    ctx.restore();
  }

  function drawOrbits() {
    const radius = Math.min(width * 0.34, height * 0.34);
    ctx.save();
    ctx.translate(width * 0.79 + x * 0.24, height * 0.2 + y * 0.24);
    ctx.scale(1, 0.9);
    orbit(radius, 2.14 + time * 0.13, 1, blue);
    orbit(radius * 0.72, 0.38 - time * 0.18, -1, violet);
    orbit(radius * 0.47, 3 + time * 0.23, 1, blue);
    ctx.restore();
  }

  function drawMeteor() {
    const progress = (time % 5.8) / 1.45;
    if (progress > 1) return;
    const pass = Math.floor(time / 5.8);
    const length = Math.min(154, width * 0.2);
    ctx.save();
    ctx.translate(width * (0.48 + 0.31 * Math.sin(pass * 2.4)),
      height * (0.465 + 0.23 * Math.sin(pass * 1.7)));
    ctx.rotate(-0.4 - 0.14 * Math.sin(pass));
    ctx.translate((0.5 - progress) * length * 3.5, 0);
    ctx.globalAlpha = Math.sin(progress * Math.PI) ** 2;
    const trail = ctx.createLinearGradient(0, 0, length, 0);
    trail.addColorStop(0, '#dffbff');
    trail.addColorStop(0.24, 'rgba(100,194,255,.7)');
    trail.addColorStop(1, 'rgba(155,127,255,0)');
    ctx.strokeStyle = trail;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(length, 0);
    ctx.lineWidth = 5;
    ctx.globalAlpha *= 0.14;
    ctx.stroke();
    ctx.lineWidth = 1.4;
    ctx.globalAlpha /= 0.14;
    ctx.stroke();
    ctx.drawImage(blue, -15, -15, 30, 30);
    ctx.restore();
  }

  function paint() {
    ctx.clearRect(0, 0, width, height);
    drawStars();
    drawOrbits();
    drawMeteor();
  }

  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now - last < 32) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    time += dt;
    x += (targetX - x) * (1 - Math.exp(-dt * 4));
    y += (targetY - y) * (1 - Math.exp(-dt * 4));
    paint();
  }

  function sync() {
    cancelAnimationFrame(frame);
    last = 0;
    if (enabled && !document.hidden && width && height) frame = requestAnimationFrame(tick);
  }

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(2200000 / (w * h)));
    if (width === w && height === h && scale === ratio) return;
    width = w;
    height = h;
    scale = ratio;
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    if (width && height) paint();
    sync();
  }

  window.addEventListener('pointermove', event => {
    if (!enabled || event.pointerType === 'touch' || !width || !height) return;
    targetX = 24 * (clamp(event.clientX / width) - 0.5);
    targetY = 24 * (clamp(event.clientY / height) - 0.5);
  }, { passive: true });
  document.addEventListener('pointerleave', () => { targetX = targetY = 0; });
  document.addEventListener('visibilitychange', sync);
  // Keep body copy readable when the bright galactic core slides behind it.
  function dimOnScroll() {
    canvas.parentElement.classList.toggle('dimmed', window.scrollY > 100);
  }
  window.addEventListener('scroll', dimOnScroll, { passive: true });
  dimOnScroll();
  const control = document.querySelector('.orbit-motion');
  function setMotion(playing) {
    enabled = playing;
    document.body.style.setProperty('--motion', enabled ? 'running' : 'paused');
    if (control) {
      control.hidden = false;
      control.toggleAttribute('data-paused', !enabled);
      control.title = enabled ? 'Pause animation' : 'Play animation';
      control.setAttribute('aria-label', control.title);
    }
    sync();
  }
  if (control) {
    control.addEventListener('click', () => setMotion(!enabled));
  }
  function preferenceChanged() {
    setMotion(!reduced.matches);
  }
  if (reduced.addEventListener) reduced.addEventListener('change', preferenceChanged);
  else reduced.addListener(preferenceChanged);
  preferenceChanged();
  window.addEventListener('resize', resize);
  if (window.ResizeObserver) new ResizeObserver(resize).observe(canvas);
  resize();
})();

/* ============================================================
   NEON RONIN — player art, portraits, weapon satellites, auras
   ============================================================ */
'use strict';

R.shade = function (hex, amt) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (amt < 0) { r *= 1 + amt; g *= 1 + amt; b *= 1 + amt; }
  else { r += (255 - r) * amt; g += (255 - g) * amt; b += (255 - b) * amt; }
  return `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
};

R.starPath = function (ctx, x, y, outer, inner, points, rot) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i++) {
    const a = (rot || 0) + i * Math.PI / points, rr = i % 2 ? inner : outer;
    const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
    i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
  }
  ctx.closePath();
};

/* ------------------------------------------------------------
   Hero figure — local +X is forward
   ------------------------------------------------------------ */
R.drawPlayerFigure = function (ctx, o) {
  const cls = CLASSES[o.classId] || CLASSES.edgerunner;
  const pal = cls.portrait;
  const s = o.scale || 1, t = o.time || 0;
  ctx.save();
  ctx.translate(o.x, o.y);
  ctx.scale(s, s);
  ctx.rotate(o.angle || 0);

  if (o.ghostColor) {
    ctx.globalAlpha = o.alpha == null ? .5 : o.alpha;
    ctx.fillStyle = o.ghostColor;
    ctx.shadowColor = o.ghostColor; ctx.shadowBlur = 10;
    // trailing coat silhouette
    ctx.beginPath(); ctx.moveTo(-6, -13); ctx.lineTo(-30, -8); ctx.lineTo(-23, 0); ctx.lineTo(-34, 9); ctx.lineTo(-7, 13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-10, -11); ctx.lineTo(13, -12); ctx.lineTo(20, 0); ctx.lineTo(13, 12); ctx.lineTo(-10, 11); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(10, 0, 10, 0, R.TAU); ctx.fill();
    if (pal.hairStyle === 'spiky' || pal.hairStyle === 'wild' || pal.hairStyle === 'swept') {
      for (let i = 0; i < 5; i++) {
        const a = Math.PI * (.62 + i * .19);
        ctx.beginPath(); ctx.moveTo(10 + Math.cos(a - .22) * 8, Math.sin(a - .22) * 8); ctx.lineTo(10 + Math.cos(a) * 20, Math.sin(a) * 20); ctx.lineTo(10 + Math.cos(a + .22) * 8, Math.sin(a + .22) * 8); ctx.closePath(); ctx.fill();
      }
    }
    ctx.restore();
    return;
  }

  if (!o.noShadow) {
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    ctx.beginPath(); ctx.ellipse(0, 15, 22, 10, 0, 0, R.TAU); ctx.fill();
  }
  const step = o.moving ? Math.sin(t * 15) : 0;
  const wind = Math.sin(t * 6.5) * 3 + (o.moving ? Math.sin(t * 13) * 1.5 : 0);

  // ---- trailing garment (behind torso) ----
  ctx.save();
  ctx.lineJoin = 'round';
  if (cls.id === 'limitbreaker') {
    const gr = ctx.createLinearGradient(-4, 0, -44, 0);
    gr.addColorStop(0, '#f6eed7'); gr.addColorStop(1, 'rgba(244,232,205,.22)');
    ctx.fillStyle = gr; ctx.strokeStyle = 'rgba(255,205,40,.85)'; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-4, -12); ctx.bezierCurveTo(-17, -22, -28 + wind, -19, -40 + wind * 2, -12 + wind);
    ctx.lineTo(-29 + wind, -2); ctx.lineTo(-43 + wind * 2.2, 3 + wind); ctx.lineTo(-27 + wind, 7);
    ctx.lineTo(-35 + wind * 1.8, 16 + wind); ctx.bezierCurveTo(-22, 17, -12, 15, -4, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 10; ctx.stroke();
  } else if (cls.id === 'kiwarrior') {
    const gr = ctx.createLinearGradient(-4, 0, -38, 0);
    gr.addColorStop(0, '#ff7c1a'); gr.addColorStop(1, 'rgba(255,90,15,.22)');
    ctx.fillStyle = gr;
    ctx.beginPath(); ctx.moveTo(-5, -11); ctx.quadraticCurveTo(-24, -19 + wind, -37 + wind * 2, -9 + wind);
    ctx.lineTo(-21 + wind, -2); ctx.lineTo(-33 + wind * 1.6, 8 + wind); ctx.quadraticCurveTo(-17, 14, -5, 11); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#2c7dff'; ctx.lineWidth = 1.9; ctx.beginPath(); ctx.moveTo(-5, -11); ctx.quadraticCurveTo(-24, -19 + wind, -37 + wind * 2, -9 + wind); ctx.stroke();
  } else if (cls.id === 'fiend') {
    const gr = ctx.createLinearGradient(-4, 0, -35, 0);
    gr.addColorStop(0, '#e9e3d9'); gr.addColorStop(1, 'rgba(70,48,58,.3)');
    ctx.fillStyle = gr; ctx.strokeStyle = 'rgba(25,18,26,.8)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(-5, -12); ctx.lineTo(-18, -18 + wind); ctx.lineTo(-29, -11 + wind * 2); ctx.lineTo(-22, -4);
    ctx.lineTo(-34, -1 + wind); ctx.lineTo(-23, 3); ctx.lineTo(-32, 12 + wind); ctx.lineTo(-17, 9); ctx.lineTo(-21, 18 + wind); ctx.lineTo(-5, 12); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,30,86,.7)'; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(-8, -9); ctx.lineTo(-27, -12 + wind * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-8, 9); ctx.lineTo(-26, 11 + wind * 2); ctx.stroke();
  } else {
    ctx.fillStyle = '#0e1934'; ctx.strokeStyle = 'rgba(0,240,255,.8)'; ctx.lineWidth = 1.4; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 7;
    ctx.beginPath(); ctx.moveTo(-6, -11); ctx.lineTo(-19 + wind * .5, -16 + wind); ctx.lineTo(-15, -5); ctx.lineTo(-25 + wind, 2 + wind * .5); ctx.lineTo(-13, 5); ctx.lineTo(-21 + wind * .4, 13 + wind); ctx.lineTo(-6, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,43,214,.9)'; ctx.fillRect(-17 + wind * .5, -8, 3, 12);
  }
  ctx.restore();

  // ---- boots ----
  const by = step * 3.6;
  ctx.fillStyle = '#090b17'; ctx.strokeStyle = 'rgba(165,188,255,.4)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(-10 + by * .6, -8, 8.5, 3.9, 0, 0, R.TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(-10 - by * .6, 8, 8.5, 3.9, 0, 0, R.TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = pal.trim; ctx.fillRect(-15 + by * .6, -10.5, 4, 2); ctx.fillRect(-15 - by * .6, 6.5, 4, 2);

  // ---- arms ----
  ctx.fillStyle = R.shade(pal.jacket, -.18); ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.ellipse(5, -14, 5.2, 4.4, -.35, 0, R.TAU); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(5, 14, 5.2, 4.4, .35, 0, R.TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = cls.id === 'fiend' ? '#ff1e56' : pal.skin;
  ctx.beginPath(); ctx.arc(11.5 - by * .25, -14, 3.5, 0, R.TAU); ctx.fill();
  ctx.beginPath(); ctx.arc(11.5 + by * .25, 14, 3.5, 0, R.TAU); ctx.fill();
  ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(1, -16.5); ctx.lineTo(8, -15.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(1, 16.5); ctx.lineTo(8, 15.5); ctx.stroke();

  // ---- torso ----
  const tg = ctx.createLinearGradient(-14, -12, 15, 12);
  tg.addColorStop(0, R.shade(pal.jacket, .18)); tg.addColorStop(.5, pal.jacket); tg.addColorStop(1, R.shade(pal.jacket, -.42));
  ctx.fillStyle = tg; ctx.strokeStyle = pal.trim; ctx.lineWidth = 1.6;
  ctx.shadowColor = cls.color; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.moveTo(15, 0); ctx.lineTo(7, -11); ctx.lineTo(-7, -12.5); ctx.lineTo(-14, -8); ctx.lineTo(-14, 8); ctx.lineTo(-7, 12.5); ctx.lineTo(7, 11); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  // jacket seam details
  ctx.strokeStyle = 'rgba(0,0,0,.45)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(5, -10.5); ctx.lineTo(5, 10.5); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-7, -11); ctx.lineTo(-2, 0); ctx.lineTo(-7, 11); ctx.stroke();
  ctx.fillStyle = cls.color;
  ctx.beginPath(); ctx.moveTo(8, -4.5); ctx.lineTo(12, 0); ctx.lineTo(8, 4.5); ctx.lineTo(6, 0); ctx.closePath(); ctx.fill();
  if (cls.id === 'kiwarrior') {
    ctx.strokeStyle = '#2f7dff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-11, -8.5); ctx.lineTo(-6, 0); ctx.lineTo(-11, 8.5); ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(4, -8, 2.1, 0, R.TAU); ctx.fill();
  }
  if (cls.id === 'limitbreaker') {
    ctx.fillStyle = '#c8202f'; ctx.beginPath(); ctx.moveTo(12, -2.3); ctx.lineTo(9, -9.8); ctx.lineTo(6.8, -3.8); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(12, 2.3); ctx.lineTo(9, 9.8); ctx.lineTo(6.8, 3.8); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fff6dc'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(4.5, 0, 7.5, 0, R.TAU); ctx.stroke();
  }
  if (cls.id === 'edgerunner') {
    ctx.fillStyle = 'rgba(255,43,214,.9)'; ctx.fillRect(-3, -10, 2.4, 20);
    ctx.fillStyle = 'rgba(0,240,255,.85)'; ctx.fillRect(-8, -6, 2, 12);
  }
  if (cls.id === 'fiend') {
    ctx.fillStyle = '#1b1b22'; ctx.beginPath(); ctx.moveTo(8, -3); ctx.lineTo(13, -5); ctx.lineTo(13, 5); ctx.lineTo(8, 3); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(1, -7); ctx.lineTo(5, -5.5); ctx.lineTo(1, -2); ctx.closePath(); ctx.fill();
  }

  // ---- head + hair ----
  const hx = 10, hy = 0, hr = 9.2;
  ctx.fillStyle = pal.skin; ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 1.1;
  ctx.beginPath(); ctx.arc(hx, hy, hr, 0, R.TAU); ctx.fill(); ctx.stroke();
  // ear
  ctx.fillStyle = R.shade(pal.skin, -.16); ctx.beginPath(); ctx.ellipse(hx - 4, hy + 8.5, 2.2, 1.6, .4, 0, R.TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(hx - 4, hy - 8.5, 2.2, 1.6, -.4, 0, R.TAU); ctx.fill();

  const hairCol = cls.id === 'kiwarrior' && o.overdrive ? '#ffe34f' : pal.hair;
  if (pal.hairStyle === 'swept') {
    ctx.fillStyle = hairCol; ctx.strokeStyle = 'rgba(30,80,120,.5)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hx + 7, hy - 6); ctx.quadraticCurveTo(hx, hy - 12, hx - 6, hy - 9);
    ctx.lineTo(hx - 19, hy - 13); ctx.lineTo(hx - 10, hy - 5); ctx.lineTo(hx - 22, hy - 2); ctx.lineTo(hx - 8, hy + 1);
    ctx.lineTo(hx - 17, hy + 8); ctx.lineTo(hx - 4, hy + 8); ctx.quadraticCurveTo(hx + 5, hy + 9, hx + 7, hy - 6); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = hairCol; ctx.beginPath(); ctx.moveTo(hx + 8, hy - 3); ctx.lineTo(hx + 17, hy - 4.5); ctx.lineTo(hx + 8, hy - 0.5); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#00f0ff'; ctx.globalAlpha = .7; ctx.beginPath(); ctx.arc(hx + 2, hy - 5.5, 1.4, 0, R.TAU); ctx.fill(); ctx.globalAlpha = 1;
  } else if (pal.hairStyle === 'bald') {
    ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(hx - 1, hy, hr - 3, -1.05, -.2); ctx.stroke();
    ctx.strokeStyle = 'rgba(80,45,20,.45)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(hx + 4, hy - 4); ctx.lineTo(hx + 7, hy - 1.5); ctx.stroke();
  } else if (pal.hairStyle === 'spiky') {
    ctx.fillStyle = hairCol; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1;
    const spikes = [[2.25, 16], [2.58, 19], [2.92, 20], [3.26, 19], [3.58, 17], [3.9, 15], [2.05, 14]];
    spikes.forEach(([a, len], i) => {
      const ox = Math.cos(a) * 6.5, oy = Math.sin(a) * 6.5;
      const tx = hx + Math.cos(a) * len + (i % 2 ? 1.8 : -1.2), ty = Math.sin(a) * len;
      const px = -Math.sin(a) * 4.2, py = Math.cos(a) * 4.2;
      ctx.beginPath(); ctx.moveTo(hx + ox + px, hy + oy + py); ctx.lineTo(tx, ty); ctx.lineTo(hx + ox - px, hy + oy - py); ctx.closePath(); ctx.fill(); ctx.stroke();
    });
    // top cap + bangs
    ctx.beginPath(); ctx.arc(hx - 1.5, hy, hr - .6, Math.PI * .5, Math.PI * 1.5); ctx.lineTo(hx + 3, hy - 7.5); ctx.lineTo(hx + 7, hy - 8.5); ctx.lineTo(hx + 5, hy - 3); ctx.lineTo(hx + 9, hy - 5); ctx.lineTo(hx + 6, hy); ctx.lineTo(hx + 9, hy + 5); ctx.lineTo(hx + 5, hy + 3); ctx.lineTo(hx + 7, hy + 8.5); ctx.lineTo(hx + 3, hy + 7.5); ctx.quadraticCurveTo(hx - 4, hy + 9, hx - 10, hy); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (o.overdrive) { ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 12; ctx.fill(); ctx.shadowBlur = 0; }
  } else {
    // wild fiend hair + horns
    ctx.fillStyle = hairCol; ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const a = 2.0 + i * .27, len = 14 + (i % 2) * 5;
      const ox = Math.cos(a) * 6.5, oy = Math.sin(a) * 6.5, px = -Math.sin(a) * 3.8, py = Math.cos(a) * 3.8;
      ctx.beginPath(); ctx.moveTo(hx + ox + px, hy + oy + py); ctx.lineTo(hx + Math.cos(a) * len, Math.sin(a) * len); ctx.lineTo(hx + ox - px, hy + oy - py); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(hx - 2, hy, hr - .3, Math.PI * .45, Math.PI * 1.55); ctx.lineTo(hx + 4, hy - 7.5); ctx.lineTo(hx + 8, hy - 8.5); ctx.lineTo(hx + 5, hy - 2); ctx.lineTo(hx + 8, hy); ctx.lineTo(hx + 5, hy + 2); ctx.lineTo(hx + 8, hy + 8.5); ctx.lineTo(hx + 4, hy + 7.5); ctx.quadraticCurveTo(hx - 4, hy + 9, hx - 10, hy); ctx.closePath(); ctx.fill(); ctx.stroke();
    // horns
    ctx.fillStyle = '#f1e6d2'; ctx.strokeStyle = '#6b1a2c'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(hx + 1, hy - 7); ctx.lineTo(hx + 14, hy - 14); ctx.lineTo(hx + 7, hy - 4); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(hx + 1, hy + 7); ctx.lineTo(hx + 14, hy + 14); ctx.lineTo(hx + 7, hy + 4); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  if (o.overdrive) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(255,240,150,.55)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, 26 + Math.sin(t * 9) * 2, 0, R.TAU); ctx.stroke();
    ctx.restore();
  }
  if (o.hit) {
    ctx.fillStyle = 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(0, 0, 24, 0, R.TAU); ctx.fill();
  }
  ctx.restore();
};

/* ------------------------------------------------------------
   Title-screen class portraits
   ------------------------------------------------------------ */
R.drawHeroPortrait = function (canvas, classId) {
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(60, Math.round(rect.width)), h = Math.max(50, Math.round(rect.height));
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const c = canvas.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const cls = CLASSES[classId], col = cls.color, acc = cls.accent;
  const rnd = R.mulberry32(classId.length * 977 + classId.charCodeAt(0) * 31);
  let g = c.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, '#0a0e22'); g.addColorStop(.55, '#070812'); g.addColorStop(1, '#03040a');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // radial class glow
  g = c.createRadialGradient(w * .42, h * .55, 4, w * .42, h * .55, w * .55);
  g.addColorStop(0, R.hexA(col, .42)); g.addColorStop(.5, R.hexA(acc, .14)); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.fillStyle = g; c.fillRect(0, 0, w, h);
  // speed lines
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const y = rnd() * h, x = rnd() * w, len = 20 + rnd() * 110;
    c.strokeStyle = rnd() < .25 ? R.hexA(col, .34) : 'rgba(255,255,255,.09)'; c.lineWidth = rnd() < .3 ? 2 : 1;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + len, y - len * .22); c.stroke();
  }
  c.restore();
  // faint grid
  c.strokeStyle = 'rgba(120,160,255,.08)'; c.lineWidth = 1;
  for (let gx = 14; gx < w; gx += 22) { c.beginPath(); c.moveTo(gx + .5, 0); c.lineTo(gx + .5, h); c.stroke(); }
  for (let gy = 14; gy < h; gy += 22) { c.beginPath(); c.moveTo(0, gy + .5); c.lineTo(w, gy + .5); c.stroke(); }
  // floor ring
  const fy = h * .82, fx = w * .28;
  c.save(); c.strokeStyle = R.hexA(col, .6); c.lineWidth = 2; c.shadowColor = col; c.shadowBlur = 10;
  c.beginPath(); c.ellipse(fx, fy, w * .17, h * .085, 0, 0, R.TAU); c.stroke();
  c.strokeStyle = R.hexA(col, .22); c.lineWidth = 1; c.beginPath(); c.ellipse(fx, fy, w * .22, h * .12, 0, 0, R.TAU); c.stroke();
  c.restore();
  // dramatic slash arc
  c.save(); c.translate(fx, h * .52); c.rotate(-.5);
  c.strokeStyle = R.hexA(acc, .45); c.lineWidth = 6; c.shadowColor = acc; c.shadowBlur = 14;
  c.beginPath(); c.arc(0, 0, h * .38, -1.2, -.15); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, h * .34, -1.05, -.3); c.stroke();
  c.restore();
  // hero
  const sc = Math.max(.9, Math.min(1.9, h / 58));
  R.drawPlayerFigure(c, { x: w * .37, y: h * .58, angle: -.2, scale: sc, classId, time: 1.1, moving: false, noShadow: false });
  // starter weapon glow, floating at right
  const W = WEAPONS[cls.weapon];
  c.save(); c.globalAlpha = .95;
  R.drawWeaponSatellite(c, W.id, w * .8, h * .42, Math.min(h * .62, 54), .25, 1, W.color, W.accent, .25, 1);
  c.restore();
  // floor reflection / label marks
  c.fillStyle = 'rgba(255,255,255,.08)'; c.font = '700 8px monospace'; c.fillText('// ' + cls.source.split(' // ')[0], 8, h - 8);
  c.strokeStyle = R.hexA(col, .55); c.lineWidth = 1.5;
  c.beginPath(); c.moveTo(6, 6); c.lineTo(18, 6); c.moveTo(6, 6); c.lineTo(6, 16); c.moveTo(w - 6, h - 6); c.lineTo(w - 18, h - 6); c.moveTo(w - 6, h - 6); c.lineTo(w - 6, h - 16); c.stroke();
};

/* ------------------------------------------------------------
   Floating weapon satellites
   ------------------------------------------------------------ */
R.drawWeaponSatellite = function (ctx, id, x, y, size, angle, tier, color, accent, pulse, alpha) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  const k = (size / 26) * (1 + (pulse || 0) * .17);
  ctx.scale(k, k);
  ctx.globalAlpha = alpha == null ? 1 : alpha;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.shadowColor = color; ctx.shadowBlur = 9 + (pulse || 0) * 20;
  const lw = 2;
  switch (id) {
    case 'mantis':
      ctx.strokeStyle = color; ctx.lineWidth = 3.4;
      ctx.beginPath(); ctx.moveTo(-7, -10); ctx.lineTo(13, -5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-7, 10); ctx.lineTo(13, 5); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(-11, -8); ctx.lineTo(-3, -11.5); ctx.lineTo(15, -5.5); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-11, 8); ctx.lineTo(-3, 11.5); ctx.lineTo(15, 5.5); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 4.4, 0, R.TAU); ctx.fill();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(0, 0, 2.3, 0, R.TAU); ctx.fill();
      break;
    case 'chainsaws':
      ctx.fillStyle = '#d9deea'; ctx.beginPath(); ctx.ellipse(-11, 0, 4.5, 9, 0, 0, R.TAU); ctx.fill();
      for (const s of [-1, 1]) {
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.moveTo(-10, s * 10); ctx.lineTo(9, s * 12); ctx.lineTo(15, s * 8.6); ctx.lineTo(15, s * 5.4); ctx.lineTo(-10, s * 5.4); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = accent; ctx.lineWidth = 1.5; ctx.beginPath();
        for (let tx = -6; tx <= 13; tx += 4) { ctx.moveTo(tx, s * 5.6); ctx.lineTo(tx + 2, s * (tx > 6 ? 2.4 : 3.2)); ctx.lineTo(tx + 4, s * 5.6); }
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(-6, s * 7 - .6, 15, 1.2);
      }
      break;
    case 'ripcord':
      ctx.strokeStyle = accent; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(0, 0, 9.5, 0, R.TAU); ctx.stroke();
      ctx.strokeStyle = color; ctx.lineWidth = 2.4;
      for (let i = 0; i < 8; i++) { const a = i / 8 * R.TAU + .25; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 9.5, Math.sin(a) * 9.5); ctx.lineTo(Math.cos(a + .22) * 13, Math.sin(a + .22) * 13); ctx.stroke(); }
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, 5, 0, R.TAU); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 2.2, 0, R.TAU); ctx.fill();
      break;
    case 'punches':
      ctx.fillStyle = accent; R.starPath(ctx, 0, 0, 13, 5, 6, .2); ctx.fill();
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(0, 0, 7.2, 0, R.TAU); ctx.fill();
      ctx.strokeStyle = '#4b3400'; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(-3.4, -3.2); ctx.lineTo(3.8, -3.2); ctx.moveTo(-3.5, 0); ctx.lineTo(4, 0); ctx.moveTo(-2.6, 3.2); ctx.lineTo(3, 3.2); ctx.stroke();
      break;
    case 'incinerate':
      ctx.fillStyle = '#311a24'; ctx.strokeStyle = color; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(-11, -5); ctx.lineTo(5, -5); ctx.lineTo(8, -2.5); ctx.lineTo(8, 2.5); ctx.lineTo(5, 5); ctx.lineTo(-11, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(6, -4); ctx.lineTo(15, -7); ctx.lineTo(18, 0); ctx.lineTo(15, 7); ctx.lineTo(6, 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.moveTo(1, -4); ctx.lineTo(-6, -12); ctx.lineTo(-2, -3); ctx.lineTo(-10, -8); ctx.lineTo(-2, 0); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#fff3c4'; ctx.beginPath(); ctx.arc(1, 0, 2.6, 0, R.TAU); ctx.fill();
      break;
    case 'kamehameha': {
      const gr = ctx.createRadialGradient(2, 0, 1, 2, 0, 11);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(.42, color); gr.addColorStop(1, 'rgba(0,120,255,0)');
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(2, 0, 11.5, 0, R.TAU); ctx.fill();
      ctx.strokeStyle = accent; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(2, 0, 11.5, -1.25, .55); ctx.stroke();
      ctx.beginPath(); ctx.arc(2, 0, 11.5, Math.PI - 1.25, Math.PI + .55); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(2, 0, 3.8, 0, R.TAU); ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 14, .6, 1.6); ctx.stroke();
      break;
    }
    case 'kiblast':
      ctx.strokeStyle = accent; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.arc(0, 0, 11, .3, 2.6); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, 11, 3.4, 5.7); ctx.stroke();
      [[-5, -5, 4.6], [5, 2, 5.4], [-2, 6, 3.8]].forEach(([ox, oy, r]) => {
        const gr = ctx.createRadialGradient(ox, oy, .5, ox, oy, r);
        gr.addColorStop(0, '#fff'); gr.addColorStop(.5, color); gr.addColorStop(1, 'rgba(0,140,255,0)');
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(ox, oy, r, 0, R.TAU); ctx.fill();
      });
      break;
    case 'kiblastvolley':
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-13, -6); ctx.lineTo(-7, -4.5); ctx.moveTo(-13, 6); ctx.lineTo(-7, 4.5); ctx.stroke();
      [[8, 0, 5.6], [-3, -7, 4.2], [-3, 7, 4.2]].forEach(([ox, oy, r]) => {
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ox, oy, r * .55, 0, R.TAU); ctx.fill();
        ctx.fillStyle = color; ctx.globalAlpha = .8; ctx.beginPath(); ctx.arc(ox, oy, r, 0, R.TAU); ctx.fill(); ctx.globalAlpha = 1;
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(ox - .8, oy - .8, r * .36, 0, R.TAU); ctx.fill();
      });
      break;
    case 'monowire':
      ctx.strokeStyle = color; ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.moveTo(-12, 7); ctx.bezierCurveTo(-5, -12, 6, 12, 13, -6); ctx.stroke();
      ctx.strokeStyle = accent; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-12, 6); ctx.bezierCurveTo(-5, -13, 6, 11, 13, -7); ctx.stroke();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-12, 7, 2.8, 0, R.TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(13, -6, 2.2, 0, R.TAU); ctx.fill();
      break;
    case 'funnels':
      ctx.fillStyle = '#0e2a2a'; ctx.strokeStyle = color; ctx.lineWidth = lw;
      ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(10, 0); ctx.lineTo(0, 10); ctx.lineTo(-10, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(0, -15); ctx.lineTo(4, -9); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 15); ctx.lineTo(-4, 9); ctx.closePath(); ctx.fill();
      ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(1.5, 0, 3.4, 0, R.TAU); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(1.5, 0, 1.4, 0, R.TAU); ctx.fill();
      break;
    default:
      ctx.fillStyle = color; R.starPath(ctx, 0, 0, 12, 5, 5, 0); ctx.fill();
  }
  if (tier >= 3) { ctx.strokeStyle = tier >= 4 ? '#ffd700' : '#ff45c8'; ctx.lineWidth = 1.3; ctx.shadowBlur = 6; ctx.beginPath(); ctx.arc(0, 0, 15, 0, R.TAU); ctx.stroke(); }
  ctx.restore();
};

/* ------------------------------------------------------------
   Overdrive aura + lightning, Sandevistan rings, trail ghosts
   ------------------------------------------------------------ */
R.drawOverdriveAura = function (ctx, p, time, scale, alphaMul) {
  const sc = scale || 1, am = alphaMul == null ? 1 : alphaMul;
  ctx.save();
  ctx.translate(p.x, p.y); ctx.scale(sc, sc);
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = `rgba(255,215,0,${.55 * am})`; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.arc(0, 0, 38 + Math.sin(time * 6) * 3, 0, R.TAU); ctx.stroke();
  for (let layer = 0; layer < 2; layer++) {
    const spikes = layer === 0 ? 18 : 13, baseR = layer === 0 ? 22 : 16, maxTip = layer === 0 ? 96 : 74;
    ctx.beginPath();
    for (let i = 0; i < spikes; i++) {
      const a = i / spikes * R.TAU + time * (layer ? -0.55 : 0.4);
      const flick = .6 + .4 * Math.abs(Math.sin(time * (4.6 + i * .43) + i * 2.13));
      const tip = baseR + (maxTip - baseR) * (layer === 0 ? flick : flick * .86);
      const a0 = a - R.TAU / spikes * .5, a1 = a + R.TAU / spikes * .5, am2 = a + R.TAU / spikes * .17;
      if (i === 0) ctx.moveTo(Math.cos(a0) * baseR, Math.sin(a0) * baseR);
      ctx.quadraticCurveTo(Math.cos(a) * baseR * 1.35, Math.sin(a) * baseR * 1.35, Math.cos(am2) * tip, Math.sin(am2) * tip);
      ctx.quadraticCurveTo(Math.cos(a1) * baseR * .95, Math.sin(a1) * baseR * .95, Math.cos(a1) * baseR, Math.sin(a1) * baseR);
    }
    ctx.closePath();
    const gr = ctx.createRadialGradient(0, 0, 6, 0, 0, maxTip);
    if (layer === 0) { gr.addColorStop(0, `rgba(255,235,140,${.5 * am})`); gr.addColorStop(.45, `rgba(255,170,20,${.36 * am})`); gr.addColorStop(1, 'rgba(255,90,0,0)'); }
    else { gr.addColorStop(0, `rgba(255,255,235,${.82 * am})`); gr.addColorStop(.5, `rgba(255,215,0,${.56 * am})`); gr.addColorStop(1, 'rgba(255,150,0,0)'); }
    ctx.fillStyle = gr; ctx.shadowColor = layer === 0 ? '#ff7a00' : '#ffe066'; ctx.shadowBlur = layer === 0 ? 32 : 20; ctx.fill();
  }
  ctx.shadowBlur = 10; ctx.strokeStyle = `rgba(255,240,160,${.5 * am})`; ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = time * 1.5 + i * 2.3, rr = 26 + ((time * 62 + i * 29) % 48);
    ctx.beginPath(); ctx.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); ctx.lineTo(Math.cos(a + .6) * (rr + 7), Math.sin(a + .6) * (rr + 7)); ctx.stroke();
  }
  ctx.restore();
};

R.drawOverdriveLightning = function (ctx, p, time, scale) {
  const sc = scale || 1;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc);
  ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  for (let i = 0; i < 5; i++) {
    let a = Math.random() * R.TAU, r = 24 + Math.random() * 6, px = Math.cos(a) * r, py = Math.sin(a) * r;
    ctx.beginPath(); ctx.moveTo(px, py);
    const steps = 5 + Math.floor(Math.random() * 3);
    for (let s = 0; s < steps; s++) {
      const aa = a + (Math.random() - .5) * 1.2, step = 10 + Math.random() * 12;
      px += Math.cos(aa) * step; py += Math.sin(aa) * step * 1.1;
      ctx.lineTo(px, py);
      if (Math.random() < .35) { ctx.lineTo(px + (Math.random() - .5) * 16, py + (Math.random() - .5) * 16); ctx.moveTo(px, py); }
    }
    ctx.strokeStyle = i % 3 === 0 ? '#ffffff' : i % 2 ? '#ffe45c' : '#ffb300';
    ctx.lineWidth = i % 3 === 0 ? 2.2 : 1.5; ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 14; ctx.stroke();
  }
  // crackle across body
  ctx.strokeStyle = 'rgba(255,250,200,.8)'; ctx.lineWidth = 1.4; ctx.shadowBlur = 10;
  let lx = -14 + Math.random() * 10, ly = -8 + Math.random() * 16; ctx.beginPath(); ctx.moveTo(lx, ly);
  for (let s = 0; s < 4; s++) { lx += 6 + Math.random() * 6; ly += (Math.random() - .5) * 13; ctx.lineTo(lx, ly); }
  ctx.stroke();
  ctx.restore();
};

R.drawSandAura = function (ctx, p, time, scale) {
  const sc = scale || 1;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(sc, sc);
  ctx.globalCompositeOperation = 'lighter';
  ctx.save(); ctx.rotate(time * 2.1);
  ctx.strokeStyle = 'rgba(0,240,255,.65)'; ctx.lineWidth = 2.2; ctx.setLineDash([11, 8]);
  ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(0, 0, 33, 0, R.TAU); ctx.stroke(); ctx.setLineDash([]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * R.TAU, r1 = i % 3 ? 37 : 35, r2 = 42; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); ctx.stroke(); }
  ctx.restore();
  ctx.strokeStyle = 'rgba(157,255,60,.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(0, 0, 47 + Math.sin(time * 7) * 3, 0, R.TAU); ctx.stroke();
  ctx.restore();
};

R.drawSandTrail = function (ctx, trail, classId) {
  if (!trail || !trail.length) return;
  ctx.save();
  for (let i = 0; i < trail.length; i++) {
    const s = trail[i], a = Math.max(0, s.life / s.maxLife);
    if (a <= 0) continue;
    R.drawPlayerFigure(ctx, { x: s.x, y: s.y, angle: s.angle, scale: s.scale || 1, classId: s.classId || classId, time: s.time || 0, ghostColor: s.color, alpha: a * .58, noShadow: true });
  }
  ctx.restore();
};

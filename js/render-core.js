/* ============================================================
   NEON RONIN — render core: helpers, arena backdrop, ambience
   ============================================================ */
'use strict';

const R = {};
R.TAU = Math.PI * 2;
R.SAND_COLORS = ['#00f0ff', '#9dff3c', '#ffe600', '#ff2bd6'];
R.rain = [];
R.embers = [];
R.titleT = 0;

R.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
R.lerp = (a, b, t) => a + (b - a) * t;
R.mulberry32 = function (seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
R.fmt = n => Math.round(n).toLocaleString('en-US');
R.hexA = function (hex, a) {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

R.initAmbient = function () {
  R.rain = [];
  for (let i = 0; i < 130; i++) {
    R.rain.push({ x: Math.random(), y: Math.random(), len: 10 + Math.random() * 24, sp: 0.75 + Math.random() * 0.75, a: 0.05 + Math.random() * 0.17, w: Math.random() < 0.15 ? 1.5 : 0.8 });
  }
  R.embers = [];
  for (let i = 0; i < 46; i++) {
    R.embers.push({ x: 80 + Math.random() * 1840, y: 80 + Math.random() * 1240, vx: -12 + Math.random() * 24, vy: -14 - Math.random() * 34, r: 1 + Math.random() * 2.2, hue: Math.random() < 0.55 ? '#ff9a3d' : '#55e9ff', ph: Math.random() * 6.28 });
  }
};

/* ------------------------------------------------------------
   Arena backdrop — pre-rendered once, 2000 x 1400
   ------------------------------------------------------------ */
R.buildBackground = function () {
  const W = 2000, H = 1400, AX = 64, AY = 64, AW = 1872, AH = 1272;
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d');
  const rnd = R.mulberry32(90417);

  // deep midnight base
  let g = x.createRadialGradient(1000, 700, 80, 1000, 700, 1250);
  g.addColorStop(0, '#151a34'); g.addColorStop(0.45, '#0c0f22'); g.addColorStop(1, '#05060e');
  x.fillStyle = g; x.fillRect(0, 0, W, H);

  // surrounding city blocks & rooftop scatter
  const blockCols = ['#0b0e1e', '#0e1126', '#090b18', '#11152b'];
  for (let by = -30; by < H + 40; by += 132) {
    for (let bx = -40; bx < W + 40; bx += 156) {
      const bw = 118 + rnd() * 28, bh = 98 + rnd() * 24;
      x.fillStyle = blockCols[Math.floor(rnd() * blockCols.length)];
      x.fillRect(bx, by, bw, bh);
      x.strokeStyle = 'rgba(120,150,255,.09)'; x.lineWidth = 1; x.strokeRect(bx + .5, by + .5, bw - 1, bh - 1);
      for (let k = 0; k < 6; k++) {
        const wx = bx + 8 + rnd() * (bw - 20), wy = by + 8 + rnd() * (bh - 16);
        x.fillStyle = rnd() < .5 ? 'rgba(0,240,255,.18)' : rnd() < .5 ? 'rgba(255,43,214,.16)' : 'rgba(255,200,80,.15)';
        x.fillRect(wx, wy, 2 + rnd() * 5, 1.5);
      }
      if (rnd() < .22) { x.strokeStyle = 'rgba(0,240,255,.16)'; x.strokeRect(bx + 14, by + 14, bw - 28, bh - 28); }
    }
  }
  // roof pipes / power lines in outer city
  x.strokeStyle = 'rgba(0,0,0,.5)'; x.lineWidth = 3;
  for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(i * 280 + 20, 0); x.lineTo(i * 280 - 40, H); x.stroke(); }

  // ---- arena floor ----
  x.save();
  x.beginPath(); x.rect(AX, AY, AW, AH); x.clip();
  g = x.createRadialGradient(1000, 700, 60, 1000, 700, 1080);
  g.addColorStop(0, '#161b38'); g.addColorStop(.42, '#0f1328'); g.addColorStop(1, '#090b18');
  x.fillStyle = g; x.fillRect(AX, AY, AW, AH);

  // broad diagonal tonal bands
  x.save(); x.globalAlpha = .5;
  for (let i = -6; i < 14; i++) {
    x.fillStyle = i % 2 ? 'rgba(255,255,255,.012)' : 'rgba(0,0,0,.08)';
    x.beginPath(); x.moveTo(AX + i * 190, AY); x.lineTo(AX + i * 190 + 110, AY); x.lineTo(AX + i * 190 - 340, AY + AH); x.lineTo(AX + i * 190 - 450, AY + AH); x.closePath(); x.fill();
  }
  x.restore();

  // grid — 80px tiles, 400px major lines
  for (let gx = AX; gx <= AX + AW; gx += 80) {
    const major = ((gx - AX) % 400 === 0);
    x.strokeStyle = major ? 'rgba(0,220,255,.16)' : 'rgba(110,145,255,.065)';
    x.lineWidth = major ? 1.6 : 1;
    x.beginPath(); x.moveTo(gx + .5, AY); x.lineTo(gx + .5, AY + AH); x.stroke();
  }
  for (let gy = AY; gy <= AY + AH; gy += 80) {
    const major = ((gy - AY) % 400 === 0);
    x.strokeStyle = major ? 'rgba(0,220,255,.16)' : 'rgba(110,145,255,.065)';
    x.lineWidth = major ? 1.6 : 1;
    x.beginPath(); x.moveTo(AX, gy + .5); x.lineTo(AX + AW, gy + .5); x.stroke();
  }
  // shattered-grid: dark plates breaking up the regular lines
  for (let i = 0; i < 46; i++) {
    const px = AX + Math.floor(rnd() * 23) * 80 + 1, py = AY + Math.floor(rnd() * 15) * 80 + 1;
    const pw = 30 + rnd() * 46, ph = 22 + rnd() * 52;
    x.fillStyle = rnd() < .5 ? 'rgba(7,9,20,.72)' : 'rgba(24,30,60,.55)';
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + pw, py + rnd() * 8); x.lineTo(px + pw * (.6 + rnd() * .3), py + ph); x.lineTo(px + rnd() * 8, py + ph * (.7 + rnd() * .3)); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(140,170,255,.13)'; x.lineWidth = 1; x.stroke();
  }
  // subtle micro noise specks
  for (let i = 0; i < 1300; i++) {
    x.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,240,255,.045)';
    x.fillRect(AX + rnd() * AW, AY + rnd() * AH, 1 + rnd() * 2, 1);
  }

  // giant fracture sigil at center
  const cx = 1000, cy = 700;
  x.save(); x.translate(cx, cy);
  x.strokeStyle = 'rgba(0,240,255,.16)'; x.lineWidth = 2.5;
  [395, 368, 286, 164].forEach((r, i) => { x.lineWidth = i === 0 ? 3 : 1.3; x.globalAlpha = i === 0 ? .8 : .55; x.beginPath(); x.arc(0, 0, r, 0, R.TAU); x.stroke(); });
  x.globalAlpha = 1; x.setLineDash([16, 18]); x.strokeStyle = 'rgba(255,43,214,.24)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 331, 0, R.TAU); x.stroke(); x.setLineDash([]);
  // ticks
  x.strokeStyle = 'rgba(0,240,255,.22)'; x.lineWidth = 2;
  for (let i = 0; i < 48; i++) { const a = i / 48 * R.TAU; const r1 = i % 4 === 0 ? 360 : 376; x.beginPath(); x.moveTo(Math.cos(a) * r1, Math.sin(a) * r1); x.lineTo(Math.cos(a) * 393, Math.sin(a) * 393); x.stroke(); }
  // inscribed triangles
  for (let k = 0; k < 2; k++) {
    x.save(); x.rotate(k * Math.PI / 3 + 0.2);
    x.strokeStyle = k === 0 ? 'rgba(0,240,255,.28)' : 'rgba(255,43,214,.25)'; x.lineWidth = k === 0 ? 4 : 2;
    x.beginPath(); for (let i = 0; i < 3; i++) { const a = i / 3 * R.TAU; const px = Math.cos(a) * 286, py = Math.sin(a) * 286; i ? x.lineTo(px, py) : x.moveTo(px, py); } x.closePath(); x.stroke(); x.restore();
  }
  // radial spokes
  x.strokeStyle = 'rgba(0,240,255,.12)'; x.lineWidth = 2;
  for (let i = 0; i < 6; i++) { const a = i / 6 * R.TAU + 0.15; x.beginPath(); x.moveTo(Math.cos(a) * 164, Math.sin(a) * 164); x.lineTo(Math.cos(a) * 286, Math.sin(a) * 284); x.stroke(); }
  // center glyph
  x.fillStyle = 'rgba(8,10,22,.82)'; x.beginPath(); x.arc(0, 0, 132, 0, R.TAU); x.fill();
  x.strokeStyle = 'rgba(0,240,255,.35)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 132, 0, R.TAU); x.stroke();
  x.strokeStyle = 'rgba(255,43,214,.5)'; x.lineWidth = 8; x.lineCap = 'round';
  x.beginPath(); x.moveTo(-58, -58); x.lineTo(58, 58); x.moveTo(58, -58); x.lineTo(-58, 58); x.stroke();
  x.strokeStyle = 'rgba(0,240,255,.6)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 92, -0.9, 0.7); x.stroke(); x.beginPath(); x.arc(0, 0, 92, Math.PI - 0.9, Math.PI + 0.7); x.stroke();
  x.fillStyle = 'rgba(255,215,0,.65)'; x.beginPath(); x.moveTo(0, -18); x.lineTo(15, 10); x.lineTo(0, 3); x.lineTo(-15, 10); x.closePath(); x.fill();
  x.restore();

  // cracks radiating across the floor
  for (let i = 0; i < 34; i++) {
    let px, py;
    if (i < 12) { const a = rnd() * R.TAU, rr = 320 + rnd() * 260; px = cx + Math.cos(a) * rr; py = cy + Math.sin(a) * rr; }
    else { px = AX + 40 + rnd() * (AW - 80); py = AY + 40 + rnd() * (AH - 80); }
    const ang = rnd() * R.TAU; let len = 44 + rnd() * 130;
    const col = i % 7 === 0 ? 'rgba(0,240,255,.36)' : i % 11 === 0 ? 'rgba(255,43,214,.3)' : 'rgba(165,185,255,.24)';
    x.strokeStyle = col; x.lineWidth = i % 7 === 0 ? 2.2 : 1.4; x.lineJoin = 'miter';
    x.beginPath(); x.moveTo(px, py);
    let a = ang; const seg = 4 + Math.floor(rnd() * 4), sl = len / seg;
    const pts = [[px, py]];
    for (let s = 0; s < seg; s++) { a += (rnd() - .5) * 1.1; px += Math.cos(a) * sl; py += Math.sin(a) * sl; x.lineTo(px, py); pts.push([px, py]); }
    x.stroke();
    // branch
    if (rnd() < .7 && pts.length > 2) {
      const b = pts[1 + Math.floor(rnd() * (pts.length - 2))]; let ba = a + (rnd() < .5 ? 1 : -1) * (0.5 + rnd() * .6);
      x.beginPath(); x.moveTo(b[0], b[1]); x.lineTo(b[0] + Math.cos(ba) * sl * 1.2, b[1] + Math.sin(ba) * sl * 1.2); x.lineTo(b[0] + Math.cos(ba + .3) * sl * 1.7, b[1] + Math.sin(ba + .3) * sl * 1.7); x.stroke();
    }
    // dark shard chip at origin
    x.fillStyle = 'rgba(4,6,14,.7)'; x.beginPath(); x.moveTo(pts[0][0] - 7, pts[0][1] - 3); x.lineTo(pts[0][0] + 8, pts[0][1] - 6); x.lineTo(pts[0][0] + 5, pts[0][1] + 7); x.lineTo(pts[0][0] - 5, pts[0][1] + 5); x.closePath(); x.fill();
  }

  // rain-slick puddles reflecting neon
  const puddleCols = ['0,240,255', '255,43,214', '255,160,40', '120,110,255'];
  for (let i = 0; i < 13; i++) {
    const px = AX + 90 + rnd() * (AW - 180), py = AY + 90 + rnd() * (AH - 180), rx = 46 + rnd() * 100, ry = 20 + rnd() * 44;
    const pc = puddleCols[Math.floor(rnd() * puddleCols.length)];
    const pg = x.createRadialGradient(px, py, 2, px, py, rx);
    pg.addColorStop(0, `rgba(${pc},.19)`); pg.addColorStop(.55, `rgba(${pc},.07)`); pg.addColorStop(1, `rgba(${pc},0)`);
    x.save(); x.translate(px, py); x.scale(1, ry / rx); x.fillStyle = pg; x.beginPath(); x.arc(0, 0, rx, 0, R.TAU); x.fill(); x.restore();
    x.strokeStyle = `rgba(${pc},.14)`; x.lineWidth = 1.2;
    for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(px - rx * .5 + k * 14, py + (rnd() - .5) * ry); x.lineTo(px + rx * .2 - k * 10, py + (rnd() - .5) * ry); x.stroke(); }
  }

  // floor panel hatches / vents / neon strips
  for (let i = 0; i < 9; i++) {
    const px = AX + 120 + rnd() * (AW - 300), py = AY + 110 + rnd() * (AH - 260), pw = 70 + rnd() * 70, ph = 38 + rnd() * 34;
    x.save(); x.translate(px, py); x.rotate((rnd() - .5) * .25);
    x.fillStyle = 'rgba(6,8,18,.82)'; x.fillRect(0, 0, pw, ph);
    x.strokeStyle = 'rgba(140,165,255,.25)'; x.lineWidth = 1.5; x.strokeRect(0, 0, pw, ph);
    x.strokeStyle = 'rgba(0,240,255,.22)';
    for (let k = 8; k < pw - 6; k += 10) { x.beginPath(); x.moveTo(k, 6); x.lineTo(k, ph - 6); x.stroke(); }
    x.fillStyle = 'rgba(255,43,214,.5)'; x.fillRect(6, ph - 5, 18, 2);
    x.restore();
  }
  // hazard border strips
  x.save();
  const strip = (sx, sy, sw, sh, horiz) => {
    x.save(); x.beginPath(); x.rect(sx, sy, sw, sh); x.clip();
    x.fillStyle = 'rgba(12,13,24,.9)'; x.fillRect(sx, sy, sw, sh);
    x.strokeStyle = 'rgba(255,200,50,.34)'; x.lineWidth = 12;
    for (let k = -sh; k < sw + sh; k += 34) {
      x.beginPath();
      if (horiz) { x.moveTo(sx + k, sy + sh); x.lineTo(sx + k + sh, sy); } else { x.moveTo(sx, sy + k); x.lineTo(sx + sw, sy + k + sw); }
      x.stroke();
    }
    x.restore();
  };
  strip(AX, AY, AW, 12, true); strip(AX, AY + AH - 12, AW, 12, true);
  strip(AX, AY, 12, AH, false); strip(AX + AW - 12, AY, 12, AH, false);
  x.restore();

  // big stencil graffiti
  x.save(); x.translate(287, 1210); x.rotate(-0.075);
  x.fillStyle = 'rgba(235,240,255,.065)'; x.font = '900 34px Impact, Arial Black, sans-serif'; x.fillText('NO GODS // NO LIMITS', 0, 0);
  x.fillStyle = 'rgba(0,240,255,.14)'; x.font = '700 10px monospace'; x.fillText('SECTOR 09 · ROOFTOP ARENA · FRACTURE PROTOCOL', 4, 20);
  x.restore();
  x.save(); x.translate(1520, 252); x.rotate(.045);
  x.strokeStyle = 'rgba(255,43,214,.2)'; x.lineWidth = 3; x.font = '900 104px Impact, Arial Black, sans-serif';
  x.strokeText('限界', -20, 0); x.strokeText('突破', 190, 0);
  x.fillStyle = 'rgba(255,215,0,.2)'; x.font = '700 13px monospace'; x.fillText('LIMIT / BREAK', 6, 28);
  x.restore();
  x.save(); x.translate(1560, 1178); x.rotate(-.05);
  x.fillStyle = 'rgba(255,255,255,.045)'; x.font = '900 72px Impact, Arial Black, sans-serif'; x.fillText('NR-09', 0, 0);
  x.restore();
  x.save(); x.translate(180, 260); x.rotate(.08);
  x.fillStyle = 'rgba(255,215,0,.12)'; x.font = '900 26px Impact, Arial Black, sans-serif'; x.fillText('▲ DANGER · LIVE FIRE ZONE ▲', 0, 0);
  x.restore();

  // scattered metal/glass debris
  for (let i = 0; i < 90; i++) {
    const px = AX + 30 + rnd() * (AW - 60), py = AY + 30 + rnd() * (AH - 60), s = 2 + rnd() * 5;
    x.save(); x.translate(px, py); x.rotate(rnd() * R.TAU);
    x.fillStyle = rnd() < .2 ? 'rgba(0,240,255,.25)' : rnd() < .3 ? 'rgba(255,43,214,.22)' : 'rgba(120,140,190,.16)';
    x.beginPath(); x.moveTo(-s, s * .5); x.lineTo(s, 0); x.lineTo(-s * .4, -s); x.closePath(); x.fill();
    x.restore();
  }
  // inner vignette on the floor
  g = x.createRadialGradient(cx, cy, 380, cx, cy, 1120);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(2,3,10,.62)');
  x.fillStyle = g; x.fillRect(AX, AY, AW, AH);
  x.restore();

  // outer wall base frame
  x.strokeStyle = '#05060d'; x.lineWidth = 12; x.strokeRect(AX - 6, AY - 6, AW + 12, AH + 12);
  x.strokeStyle = 'rgba(0,240,255,.28)'; x.lineWidth = 2; x.strokeRect(AX - 14, AY - 14, AW + 28, AH + 28);
  x.strokeStyle = 'rgba(255,43,214,.2)'; x.lineWidth = 4; x.strokeRect(AX, AY, AW, AH);
  R.bgCanvas = c;
};

/* ------------------------------------------------------------
   Animated arena walls
   ------------------------------------------------------------ */
R.drawWalls = function (ctx, time) {
  const A = G.arena;
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const pulse = .72 + Math.sin(time * 2.2) * .16;
  ctx.lineCap = 'butt';
  // wide soft aura
  ctx.strokeStyle = `rgba(0,150,255,${.10 * pulse})`; ctx.lineWidth = 26; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 28;
  ctx.strokeRect(A.x, A.y, A.w, A.h);
  // main neon rail
  ctx.strokeStyle = `rgba(60,236,255,${.74 * pulse})`; ctx.lineWidth = 3.5; ctx.shadowBlur = 14;
  ctx.strokeRect(A.x, A.y, A.w, A.h);
  ctx.strokeStyle = 'rgba(255,43,214,.36)'; ctx.lineWidth = 1.5; ctx.shadowColor = '#ff2bd6'; ctx.shadowBlur = 8;
  ctx.setLineDash([42, 26]); ctx.lineDashOffset = -time * 26;
  ctx.strokeRect(A.x + 12, A.y + 12, A.w - 24, A.h - 24);
  ctx.setLineDash([]);
  // travelling energy pulses along edges
  ctx.shadowBlur = 18; ctx.lineWidth = 7; ctx.lineCap = 'round';
  const seg = 120, total = (A.w + A.h) * 2;
  for (let i = 0; i < 4; i++) {
    let d = ((time * (180 + i * 26) + i * total / 4) % total + total) % total;
    let x1, y1, x2, y2;
    const perimeter = (p) => {
      if (p < A.w) return [A.x + p, A.y];
      p -= A.w; if (p < A.h) return [A.x + A.w, A.y + p];
      p -= A.h; if (p < A.w) return [A.x + A.w - p, A.y + A.h];
      p -= A.w; return [A.x, A.y + A.h - p];
    };
    [x1, y1] = perimeter(d); [x2, y2] = perimeter((d + seg) % total);
    const gr = ctx.createLinearGradient(x1, y1, x2, y2);
    const col = i % 2 ? '#ff2bd6' : '#7df9ff';
    gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(.5, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.strokeStyle = gr; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  }
  // corner braces
  ctx.shadowBlur = 12; ctx.strokeStyle = 'rgba(255,255,255,.65)'; ctx.lineWidth = 3;
  const cr = 34;
  [[A.x, A.y, 1, 1], [A.x + A.w, A.y, -1, 1], [A.x + A.w, A.y + A.h, -1, -1], [A.x, A.y + A.h, 1, -1]].forEach(([cx, cy, sx, sy]) => {
    ctx.beginPath(); ctx.moveTo(cx + sx * cr, cy); ctx.lineTo(cx + sx * 10, cy); ctx.lineTo(cx, cy + sy * 10); ctx.lineTo(cx, cy + sy * cr); ctx.stroke();
    ctx.fillStyle = i => '#ffd700';
    ctx.fillStyle = Math.sin(time * 3 + cx) > .3 ? '#ffd700' : 'rgba(255,215,0,.35)';
    ctx.beginPath(); ctx.arc(cx + sx * 10, cy + sy * 10, 4, 0, R.TAU); ctx.fill();
  });
  ctx.restore();
  // dim the city outside the arena walls
  const g = ctx.createRadialGradient(A.x + A.w / 2, A.y + A.h / 2, A.w * .32, A.x + A.w / 2, A.y + A.h / 2, A.w * .86);
  g.addColorStop(0, 'rgba(3,4,10,0)'); g.addColorStop(1, 'rgba(3,4,10,.66)');
  ctx.fillStyle = g; ctx.fillRect(-400, -400, G.world.w + 800, G.world.h + 800);
};

/* ------------------------------------------------------------
   Ambient rain & embers
   ------------------------------------------------------------ */
R.drawRain = function (dt, slow, sandOn) {
  const sc = G.sceneCtx, dpr = G.view.dpr, cw = G.view.w, ch = G.view.h;
  const mul = dt * (sandOn ? .22 : 1);
  const wind = sandOn ? .32 : .5;
  sc.save(); sc.setTransform(dpr, 0, 0, dpr, 0, 0);
  sc.lineCap = 'round';
  for (const r of R.rain) {
    r.y += r.sp * mul * (ch / 760) * 1.5; r.x += r.sp * wind * mul * (cw / 1280) * 1.2;
    if (r.y > 1.08) { r.y = -.08; r.x = Math.random(); }
    if (r.x > 1.08) r.x = -.08;
    const px = r.x * cw, py = r.y * ch;
    sc.strokeStyle = `rgba(155,205,255,${r.a})`; sc.lineWidth = r.w;
    sc.beginPath(); sc.moveTo(px, py); sc.lineTo(px - wind * r.len * .5, py - r.len); sc.stroke();
  }
  // occasional neon chromatic rain streaks
  if (Math.random() < dt * 3) {
    const px = Math.random() * cw, py = Math.random() * ch * .7;
    sc.strokeStyle = 'rgba(255,43,214,.28)'; sc.lineWidth = 1.4; sc.beginPath(); sc.moveTo(px, py); sc.lineTo(px - 12, py - 44); sc.stroke();
  }
  sc.restore();
};

R.drawEmbers = function (ctx, dt, time, sandOn) {
  const A = G.arena, mul = dt * (sandOn ? .3 : 1);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const e of R.embers) {
    e.x += (e.vx + Math.sin(time * .8 + e.ph) * 14) * mul; e.y += e.vy * mul;
    if (e.y < A.y + 14) { e.y = A.y + A.h - 10; e.x = A.x + 30 + Math.random() * (A.w - 60); }
    if (e.x < A.x + 10) e.x = A.x + A.w - 14; else if (e.x > A.x + A.w - 10) e.x = A.x + 14;
    const fl = .55 + Math.sin(time * 5 + e.ph) * .35;
    ctx.globalAlpha = fl * .75; ctx.fillStyle = e.hue; ctx.shadowColor = e.hue; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, R.TAU); ctx.fill();
  }
  ctx.restore();
};

/* ============================================================
   NEON RONIN — FX rendering: beams, pickups, particles, text, post
   ============================================================ */
'use strict';

/* ------------------------------------------------------------
   Energy beams (Kamehameha, boss laser sweeps)
   ------------------------------------------------------------ */
R.drawBeams = function (ctx, time) {
  if (!G.beams || !G.beams.length) return;
  const A = G.arena;
  ctx.save();
  ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of G.beams) {
    const alpha = R.clamp(b.ttl / (b.fade || 0.14), 0, 1) * (b.alpha == null ? 1 : b.alpha);
    if (alpha <= 0.01) continue;
    const drawOne = (ang, widthMul, col, acc) => {
      const ex = b.x + Math.cos(ang) * b.length, ey = b.y + Math.sin(ang) * b.length;
      const nx = -Math.sin(ang), ny = Math.cos(ang), w = b.width * widthMul;
      ctx.lineCap = 'round';
      ctx.shadowColor = col; ctx.shadowBlur = 42;
      ctx.strokeStyle = R.hexA(col, .25 * alpha); ctx.lineWidth = w * 2.4;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.shadowBlur = 20;
      ctx.strokeStyle = R.hexA(col, .9 * alpha); ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke();
      ctx.shadowBlur = 10; ctx.strokeStyle = `rgba(255,255,255,${.92 * alpha})`; ctx.lineWidth = w * .42;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke();
      // racing energy bands
      ctx.setLineDash([w * .9, w * .62]); ctx.lineDashOffset = -time * 620 * (b.speed || 1);
      ctx.strokeStyle = R.hexA(acc, .9 * alpha); ctx.lineWidth = w * .2; ctx.shadowBlur = 12; ctx.shadowColor = acc;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(b.x + nx * w * .3 * s, b.y + ny * w * .3 * s); ctx.lineTo(ex + nx * w * .3 * s, ey + ny * w * .3 * s); ctx.stroke();
      }
      ctx.setLineDash([]);
      // crackling arcs around beam
      ctx.strokeStyle = `rgba(255,255,255,${.5 * alpha})`; ctx.lineWidth = 1.4; ctx.shadowBlur = 8;
      for (let k = 0; k < 3; k++) {
        const d0 = (time * 500 + k * 290 + (b.seed || 0)) % b.length;
        const px = b.x + Math.cos(ang) * d0, py = b.y + Math.sin(ang) * d0;
        const off = (Math.random() - .5) * w * 1.5;
        ctx.beginPath(); ctx.moveTo(px + nx * off, py + ny * off); ctx.lineTo(px + Math.cos(ang) * 26 + nx * (off + (Math.random() - .5) * w), py + Math.sin(ang) * 26 + ny * (off + (Math.random() - .5) * w)); ctx.stroke();
      }
      // origin burst
      const gr = ctx.createRadialGradient(b.x, b.y, 1, b.x, b.y, w * 2.1);
      gr.addColorStop(0, `rgba(255,255,255,${alpha})`); gr.addColorStop(.32, R.hexA(col, .9 * alpha)); gr.addColorStop(1, R.hexA(col, 0));
      ctx.fillStyle = gr; ctx.shadowBlur = 26; ctx.beginPath(); ctx.arc(b.x, b.y, w * 2.1, 0, R.TAU); ctx.fill();
      ctx.strokeStyle = R.hexA(acc, .7 * alpha); ctx.lineWidth = 2.5; ctx.shadowBlur = 8;
      for (let r = 0; r < 2; r++) { ctx.beginPath(); ctx.arc(b.x, b.y, w * (1.25 + r * .55) + Math.sin(time * 22 + r) * 3, time * (r ? -3 : 4), time * (r ? -3 : 4) + 4.6); ctx.stroke(); }
      // ground scorch glow
      ctx.strokeStyle = R.hexA(col, .16 * alpha); ctx.lineWidth = w * 3.2; ctx.shadowBlur = 0;
      ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(ex, ey); ctx.stroke();
    };
    drawOne(b.angle, 1, b.color, b.accent || '#fff');
    if (b.cross) drawOne(b.angle + Math.PI, .8, b.color, b.accent || '#fff');
    if (b.dual) drawOne(b.angle + Math.PI, 1, b.color, b.accent || '#fff');
  }
  ctx.restore();
};

/* ------------------------------------------------------------
   Pickups — Soul/Data shards + Crimson Blood Orbs
   ------------------------------------------------------------ */
R.drawShards = function (ctx, time) {
  for (const s of G.shards) {
    const sz = s.size || 5.5;
    const a = s.age < 0.2 ? s.age / 0.2 : 1;
    if (s.magnet && s.px != null) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = R.hexA(s.color, .28 * a); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s.px, s.py); ctx.lineTo(s.x, s.y); ctx.stroke(); ctx.restore();
    }
    ctx.save(); ctx.translate(s.x, s.y); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
    const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, sz * 3.2);
    gr.addColorStop(0, R.hexA(s.color, .5)); gr.addColorStop(.5, R.hexA(s.color, .16)); gr.addColorStop(1, R.hexA(s.color, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, sz * 3.2, 0, R.TAU); ctx.fill();
    ctx.rotate(s.spin);
    ctx.shadowColor = s.color; ctx.shadowBlur = 12;
    ctx.fillStyle = R.hexA(s.color, .95);
    ctx.beginPath(); ctx.moveTo(0, -sz * 1.35); ctx.lineTo(sz * .85, 0); ctx.lineTo(0, sz * 1.35); ctx.lineTo(-sz * .85, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.92)';
    ctx.beginPath(); ctx.moveTo(0, -sz * .72); ctx.lineTo(sz * .34, 0); ctx.lineTo(0, sz * .72); ctx.lineTo(-sz * .34, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
};

R.drawBloodOrbs = function (ctx, time) {
  for (const o of G.bloodOrbs) {
    const a = Math.min(1, o.age / 0.15);
    const pulse = 1 + Math.sin(time * 7 + o.seed) * .12;
    ctx.save(); ctx.translate(o.x, o.y); ctx.globalAlpha = a;
    ctx.globalCompositeOperation = 'lighter';
    const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, 24 * pulse);
    gr.addColorStop(0, 'rgba(255,60,90,.6)'); gr.addColorStop(.45, 'rgba(255,20,70,.22)'); gr.addColorStop(1, 'rgba(255,20,70,0)');
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, 24 * pulse, 0, R.TAU); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.shadowColor = '#ff1e56'; ctx.shadowBlur = 12;
    ctx.fillStyle = '#ff1e56'; ctx.beginPath(); ctx.arc(0, 0, 6.4 * pulse, 0, R.TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,170,185,.9)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, 6.4 * pulse, 0, R.TAU); ctx.stroke();
    ctx.fillStyle = 'rgba(255,220,225,.95)'; ctx.beginPath(); ctx.ellipse(-1.8, -2.2, 2.2, 1.4, -.6, 0, R.TAU); ctx.fill();
    ctx.fillStyle = '#ffe4e9'; ctx.fillRect(-.9, -2.6, 1.8, 5.2); ctx.fillRect(-2.6, -.9, 5.2, 1.8);
    ctx.restore();
  }
};

/* ------------------------------------------------------------
   Particles
   ------------------------------------------------------------ */
R.drawParticles = function (ctx, layer, time) {
  const arr = G.particles; if (!arr.length) return;
  for (let i = 0; i < arr.length; i++) {
    const p = arr[i];
    if ((p.layer || 'front') !== layer) continue;
    const a = R.clamp(p.life / p.maxLife, 0, 1);
    if (a <= 0) continue;
    switch (p.type) {
      case 'spark': {
        const sp = Math.hypot(p.vx, p.vy) || 1, len = p.len || Math.min(34, 5 + sp * .04);
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        ctx.strokeStyle = p.color; ctx.lineWidth = p.size || 2; ctx.lineCap = 'round'; ctx.shadowColor = p.color; ctx.shadowBlur = 7;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.vx / sp * len, p.y - p.vy / sp * len); ctx.stroke(); ctx.restore();
        break;
      }
      case 'glow': case 'flame': {
        const r = (p.size || 6) * (p.type === 'flame' ? (1.25 - a * .75) : (.35 + a * .8));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (p.alpha || .9);
        const gr = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 1.6);
        gr.addColorStop(0, p.color); gr.addColorStop(.5, R.hexA(p.color, .55)); gr.addColorStop(1, R.hexA(p.color, 0));
        ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(p.x, p.y, r * 1.6, 0, R.TAU); ctx.fill(); ctx.restore();
        break;
      }
      case 'smoke': {
        ctx.save(); ctx.globalAlpha = a * .32; ctx.fillStyle = p.color || '#6f7ba3';
        ctx.beginPath(); ctx.arc(p.x, p.y, (p.size || 8) * (1.6 - a * .7), 0, R.TAU); ctx.fill(); ctx.restore();
        break;
      }
      case 'ring': {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * (p.alpha || .95);
        ctx.strokeStyle = p.color; ctx.lineWidth = Math.max(.6, (p.width || 4) * a); ctx.shadowColor = p.color; ctx.shadowBlur = p.blur == null ? 14 : p.blur;
        ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, p.r), 0, R.TAU); ctx.stroke();
        if (p.inner) { ctx.globalAlpha = a * .5; ctx.lineWidth = Math.max(.5, (p.width || 4) * a * .35); ctx.beginPath(); ctx.arc(p.x, p.y, Math.max(1, p.r * .88), 0, R.TAU); ctx.stroke(); }
        ctx.restore();
        break;
      }
      case 'slash': {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(1, a * 1.5);
        const R0 = p.r, w = (p.width || 18) * (0.55 + a * .55), arc = p.arc || 1.6;
        let a0 = -(arc / 2) + (1 - a) * (p.sweep || .3) * (p.dir || 1), a1 = arc / 2 + (1 - a) * (p.sweep || .3) * (p.dir || 1);
        if (p.dir < 0) { const t = a0; a0 = -a1; a1 = -t; }
        ctx.shadowColor = p.color; ctx.shadowBlur = 16;
        const gr = ctx.createLinearGradient(R0 * .7, 0, R0, 0);
        gr.addColorStop(0, R.hexA(p.color, 0)); gr.addColorStop(.45, R.hexA(p.color, .5)); gr.addColorStop(1, p.color);
        ctx.fillStyle = gr;
        ctx.beginPath(); ctx.arc(0, 0, R0, a0, a1); ctx.arc(0, 0, Math.max(4, R0 - w), a1, a0, true); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = Math.max(1, w * .14);
        ctx.beginPath(); ctx.arc(0, 0, R0 - w * .12, a0 + .06, a1 - .06); ctx.stroke();
        ctx.restore();
        break;
      }
      case 'impact': {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate((p.rot || 0) + (1 - a) * .9); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        const sz = (p.size || 26) * (.55 + a * .65);
        ctx.shadowColor = p.color; ctx.shadowBlur = 16;
        ctx.fillStyle = p.color; R.starPath(ctx, 0, 0, sz, sz * .34, p.points || 6, 0); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,.95)'; R.starPath(ctx, 0, 0, sz * .58, sz * .19, p.points || 6, .3); ctx.fill();
        ctx.restore();
        break;
      }
      case 'debris': {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0); ctx.globalAlpha = Math.min(1, a * 2);
        ctx.fillStyle = p.color; ctx.beginPath(); ctx.moveTo(-p.size, p.size * .6); ctx.lineTo(p.size, 0); ctx.lineTo(-p.size * .4, -p.size); ctx.closePath(); ctx.fill();
        ctx.restore();
        break;
      }
      case 'lightning': {
        if (!p.points || p.points.length < 2) break;
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = (p.width || 2.4) * (.5 + a * .5);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.shadowColor = p.color; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.moveTo(p.points[0][0], p.points[0][1]);
        for (let k = 1; k < p.points.length; k++) ctx.lineTo(p.points[k][0], p.points[k][1]);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(.8, (p.width || 2.4) * .3); ctx.stroke();
        ctx.restore();
        break;
      }
      case 'streak': {
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a; ctx.strokeStyle = p.color; ctx.lineWidth = p.size || 2; ctx.lineCap = 'round';
        ctx.shadowColor = p.color; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - (p.dx || 30), p.y - (p.dy || 0)); ctx.stroke(); ctx.restore();
        break;
      }
      case 'shard': {
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot || 0); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a;
        ctx.fillStyle = p.color; ctx.shadowColor = p.color; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.moveTo(0, -p.size); ctx.lineTo(p.size * .55, 0); ctx.lineTo(0, p.size); ctx.lineTo(-p.size * .55, 0); ctx.closePath(); ctx.fill(); ctx.restore();
        break;
      }
      default: break;
    }
  }
};

/* ------------------------------------------------------------
   Floating anime damage numbers
   ------------------------------------------------------------ */
R.drawTexts = function (ctx) {
  if (!G.texts.length) return;
  ctx.save();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  for (const t of G.texts) {
    const a = R.clamp(t.life / t.maxLife, 0, 1);
    if (a <= 0) continue;
    const intro = t.life > t.maxLife - .07 ? 1 + (t.life - (t.maxLife - .07)) / .07 * .45 : 1;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(intro, intro);
    ctx.globalAlpha = Math.min(1, a * 2.4);
    ctx.font = `${t.italic === false ? '' : 'italic '}900 ${t.size || 22}px Impact, 'Arial Black', sans-serif`;
    ctx.lineWidth = Math.max(3.5, (t.size || 22) * .2); ctx.strokeStyle = 'rgba(4,5,12,.92)';
    if (t.crit) { ctx.shadowColor = t.color; ctx.shadowBlur = 14; }
    ctx.strokeText(t.text, 0, 0); ctx.fillStyle = t.color; ctx.fillText(t.text, 0, 0);
    if (t.crit) { ctx.shadowBlur = 0; ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillText(t.text, -1.2, -1.2); }
    ctx.restore();
  }
  ctx.restore();
};

/* ------------------------------------------------------------
   Drone (Fin Funnels) rendering
   ------------------------------------------------------------ */
R.drawDrone = function (ctx, d, time) {
  ctx.save(); ctx.translate(d.x, d.y);
  // orbit trail
  ctx.globalCompositeOperation = 'lighter';
  ctx.strokeStyle = 'rgba(125,255,178,.28)'; ctx.lineWidth = 2; ctx.shadowColor = '#7dffb2'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.arc(d.x, d.y, 5, 0, R.TAU); ctx.stroke();
  ctx.globalCompositeOperation = 'source-over';
  ctx.rotate(d.angle + .785);
  // fins
  ctx.fillStyle = '#0b2a2c'; ctx.strokeStyle = '#7dffb2'; ctx.lineWidth = 1.4;
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.rotate(i * Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -5); ctx.lineTo(9, -10); ctx.lineTo(6, -4); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); }
  ctx.fillStyle = '#153a3d'; ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(7, 0); ctx.lineTo(0, 7); ctx.lineTo(-7, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#d9fff0'; ctx.shadowColor = '#7dffb2'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, R.TAU); ctx.fill();
  ctx.restore();
};

/* ------------------------------------------------------------
   Present scene buffer to screen + post effects
   ------------------------------------------------------------ */
R.present = function (time) {
  const ctx = G.ctx, sc = G.sceneCanvas, dpr = G.view.dpr;
  const W = G.view.w * dpr, H = G.view.h * dpr;
  const fx = G.fx, p = G.player;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; ctx.shadowBlur = 0;
  ctx.drawImage(sc, 0, 0);
  const sand = !!(p && p.isSand && (G.state === 'playing' || G.state === 'levelup' || G.state === 'shop' || G.state === 'paused'));
  const chroma = fx.chroma || 0;
  if (sand || chroma > 0.015) {
    const dx = Math.max(1, Math.round((2.2 + (sand ? 2.4 : 0) + chroma * 11) * dpr));
    ctx.save(); ctx.globalCompositeOperation = 'screen';
    ctx.globalAlpha = Math.min(.55, .22 * (sand ? 1 : .6) + chroma * .26 + .03);
    ctx.drawImage(sc, dx, 0); ctx.drawImage(sc, -dx, 0);
    if (sand) { ctx.globalAlpha = .14; ctx.drawImage(sc, 0, Math.round(dx * .5)); ctx.drawImage(sc, 0, -Math.round(dx * .5)); }
    ctx.restore();
    if (sand) {
      ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = 'rgba(96,160,255,.24)'; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  }
  // Sandevistan / Overdrive / damage vignettes
  let vg = null;
  if (sand) {
    vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .24, W / 2, H / 2, Math.max(W, H) * .72);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(.62, 'rgba(0,30,90,.16)'); vg.addColorStop(1, 'rgba(0,4,28,.78)');
  } else if (p && p.overdrive > 0 && G.state === 'playing') {
    vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .7);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(.72, 'rgba(255,170,20,.05)'); vg.addColorStop(1, 'rgba(255,120,0,.22)');
  }
  if (vg) { ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H); }
  if (p && G.state === 'playing') {
    const frac = p.hp / p.maxHp;
    if (frac < .3) {
      const a = (.2 + Math.sin(time * 7) * .08) * (1 - frac / .3);
      const rvg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .32, W / 2, H / 2, Math.max(W, H) * .72);
      rvg.addColorStop(0, 'rgba(0,0,0,0)'); rvg.addColorStop(1, `rgba(255,10,50,${a})`);
      ctx.fillStyle = rvg; ctx.fillRect(0, 0, W, H);
    }
    if (p.heatOverheat) {
      const a = .12 + Math.sin(time * 14) * .05;
      const hvg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .3, W / 2, H / 2, Math.max(W, H) * .72);
      hvg.addColorStop(0, 'rgba(0,0,0,0)'); hvg.addColorStop(1, `rgba(255,30,20,${a})`);
      ctx.fillStyle = hvg; ctx.fillRect(0, 0, W, H);
    }
  }
  if (fx.sandFlash > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = Math.min(.6, fx.sandFlash * .9);
    ctx.fillStyle = '#4fdfff'; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  if (fx.odFlash > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = Math.min(.7, fx.odFlash);
    const og = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, Math.max(W, H) * .7);
    og.addColorStop(0, 'rgba(255,255,255,.9)'); og.addColorStop(.4, 'rgba(255,215,0,.7)'); og.addColorStop(1, 'rgba(255,120,0,0)');
    ctx.fillStyle = og; ctx.fillRect(0, 0, W, H); ctx.restore();
  }
  // low-time crimson edge pulse
  if (G.state === 'playing' && G.waveTime <= 5 && G.waveTime > 0 && !(G.isBossWave && G.boss && !G.boss.dead)) {
    const a = .05 + .04 * Math.sin(time * 6);
    const lvg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .4, W / 2, H / 2, Math.max(W, H) * .74);
    lvg.addColorStop(0, 'rgba(0,0,0,0)'); lvg.addColorStop(1, `rgba(0,240,255,${a})`);
    ctx.fillStyle = lvg; ctx.fillRect(0, 0, W, H);
  }
  // Sakuga impact frame: invert flash + inked slash bars
  if (fx.flash > 0) {
    const ratio = R.clamp(fx.flash / (fx.flashMax || .04), 0, 1);
    const inv = R.clamp(fx.flash / .022, 0, 1);
    if (inv > 0) {
      ctx.save(); ctx.globalCompositeOperation = 'difference'; ctx.globalAlpha = inv;
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(fx.flashAngle == null ? -.36 : fx.flashAngle); ctx.globalAlpha = Math.min(1, ratio * 1.2);
    const S = Math.max(W, H);
    // inked black slash
    ctx.fillStyle = 'rgba(3,4,8,.86)';
    ctx.beginPath(); ctx.moveTo(-S, -S * .05); ctx.lineTo(S, -S * .12); ctx.lineTo(S, -S * .015); ctx.lineTo(-S, S * .055); ctx.closePath(); ctx.fill();
    // bright negative slash
    ctx.fillStyle = 'rgba(255,255,255,.95)';
    ctx.beginPath(); ctx.moveTo(-S, -S * .028); ctx.lineTo(S, -S * .082); ctx.lineTo(S, -S * .048); ctx.lineTo(-S, S * .006); ctx.closePath(); ctx.fill();
    // secondary thinner cut
    ctx.rotate(.23);
    ctx.fillStyle = 'rgba(3,4,8,.6)'; ctx.beginPath(); ctx.moveTo(-S, S * .16); ctx.lineTo(S, S * .135); ctx.lineTo(S, S * .152); ctx.lineTo(-S, S * .19); ctx.closePath(); ctx.fill();
    ctx.restore();
    // radial manga speed lines from edges
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.globalAlpha = .55 * ratio; ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 26; i++) {
      const a = i / 26 * R.TAU + (fx.flashAngle || 0), r0 = S * (.36 + (i % 3) * .04), r1 = S * .78, aw = .008 + (i % 4) * .003;
      ctx.beginPath(); ctx.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); ctx.lineTo(Math.cos(a - aw) * r1, Math.sin(a - aw) * r1); ctx.lineTo(Math.cos(a + aw) * r1, Math.sin(a + aw) * r1); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  if (fx.letterbox > 0) {
    const bar = Math.min(H * .09, H * .1 * fx.letterbox);
    ctx.fillStyle = '#02030a'; ctx.fillRect(0, 0, W, bar); ctx.fillRect(0, H - bar, W, bar);
  }
};

/* ------------------------------------------------------------
   Title attract backdrop
   ------------------------------------------------------------ */
R.renderTitle = function (dt) {
  const sc = G.sceneCtx, dpr = G.view.dpr;
  R.titleT += dt;
  const t = R.titleT;
  const camX = 1000 + Math.cos(t * .045) * 170, camY = 700 + Math.sin(t * .06) * 80;
  const zoom = G.view.zoom * 1.04;
  const scale = dpr * zoom;
  sc.setTransform(1, 0, 0, 1, 0, 0);
  sc.fillStyle = '#05060e'; sc.fillRect(0, 0, G.view.w * dpr, G.view.h * dpr);
  sc.setTransform(scale, 0, 0, scale, dpr * (G.view.w / 2 - camX * zoom), dpr * (G.view.h / 2 - camY * zoom));
  if (R.bgCanvas) sc.drawImage(R.bgCanvas, 0, 0);
  R.drawWalls(sc, t * 1.2);
  R.drawEmbers(sc, dt, t, false);
  // drifting neon flare orbs in the arena
  sc.save(); sc.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 7; i++) {
    const a = t * (.12 + i * .017) + i * 1.9, rr = 260 + i * 72;
    const x = 1000 + Math.cos(a) * rr, y = 700 + Math.sin(a * 1.3) * rr * .62;
    const gr = sc.createRadialGradient(x, y, 1, x, y, 90);
    const col = i % 3 === 0 ? '#ff2bd6' : i % 3 === 1 ? '#00f0ff' : '#ffd700';
    gr.addColorStop(0, R.hexA(col, .10)); gr.addColorStop(1, R.hexA(col, 0));
    sc.fillStyle = gr; sc.beginPath(); sc.arc(x, y, 90, 0, R.TAU); sc.fill();
  }
  sc.restore();
  // giant decorative slash sweeps
  const ph = (t * .22) % 1;
  sc.save(); sc.globalCompositeOperation = 'lighter'; sc.translate(1000, 700); sc.rotate(-.55);
  sc.globalAlpha = Math.sin(ph * Math.PI) * .4; sc.strokeStyle = '#00f0ff'; sc.lineWidth = 5; sc.shadowColor = '#00f0ff'; sc.shadowBlur = 28;
  sc.beginPath(); sc.arc(0, 0, 520, -.9 + ph * .6, -.25 + ph * .6); sc.stroke();
  sc.strokeStyle = '#ff2bd6'; sc.shadowColor = '#ff2bd6'; sc.lineWidth = 3; sc.rotate(.7);
  sc.beginPath(); sc.arc(0, 0, 430, 2.1 - ph * .5, 2.8 - ph * .5); sc.stroke();
  sc.restore();
  R.drawRain(dt, false, false);
  R.present(t);
  // title post tint (no player fx)
  const ctx = G.ctx, W = G.view.w * dpr, H = G.view.h * dpr;
  ctx.save(); ctx.globalCompositeOperation = 'source-over';
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(4,6,16,.18)'); g.addColorStop(1, 'rgba(3,4,10,.5)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
};

/* ------------------------------------------------------------
   Player entity rendering
   ------------------------------------------------------------ */
R.drawPlayerEntity = function (ctx, p, time) {
  const cls = CLASSES[p.classId], W = WEAPONS;
  // class under-glow
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const ug = ctx.createRadialGradient(p.x, p.y + 4, 2, p.x, p.y + 4, 52);
  ug.addColorStop(0, R.hexA(cls.color, p.isSand ? .32 : .2)); ug.addColorStop(1, R.hexA(cls.color, 0));
  ctx.fillStyle = ug; ctx.beginPath(); ctx.arc(p.x, p.y + 4, 52, 0, R.TAU); ctx.fill();
  ctx.restore();
  if (p.overdrive > 0) R.drawOverdriveAura(ctx, p, time, 1, 1);
  else if (p.isSand) R.drawSandAura(ctx, p, time, 1);
  if (p.barrier) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(0,240,255,.8)'; ctx.lineWidth = 2; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 14;
    ctx.setLineDash([9, 6]); ctx.lineDashOffset = -time * 30;
    ctx.beginPath(); ctx.arc(p.x, p.y, 32 + Math.sin(time * 5) * 2, 0, R.TAU); ctx.stroke();
    ctx.setLineDash([]); ctx.globalAlpha = .25; ctx.fillStyle = '#00f0ff'; ctx.beginPath(); ctx.arc(p.x, p.y, 32, 0, R.TAU); ctx.fill();
    ctx.restore();
  }
  if (p.immortalUsed) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,215,0,.28)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(p.x, p.y, 42 + Math.sin(time * 2) * 2, time, time + 2.2); ctx.stroke(); ctx.restore();
  }
  R.drawPlayerFigure(ctx, { x: p.x, y: p.y, angle: p.angle, scale: 1, classId: p.classId, time, moving: p.moving, overdrive: p.overdrive > 0, hit: p.hurtFlash > 0 });
  if (p.overdrive > 0) R.drawOverdriveLightning(ctx, p, time, 1);
  // weapon satellites
  const n = G.weapons.length;
  for (let i = 0; i < n; i++) {
    const w = G.weapons[i], def = W[w.id];
    const orbit = time * 1.1 + i * R.TAU / n + (p.satPhase || 0);
    const rr = 56 + (i % 2) * 7 + Math.sin(time * 2.2 + i) * 2;
    const sx = p.x + Math.cos(orbit) * rr, sy = p.y + Math.sin(orbit) * rr * .8 - 5;
    const behind = Math.sin(orbit) < -.15;
    ctx.save();
    if (behind) ctx.globalAlpha = .82;
    ctx.translate(0, 0);
    R.drawWeaponSatellite(ctx, w.id, sx, sy, 25, p.angle * .3 + orbit * .7, w.tier, def.color, def.accent, w.pulse || 0, 1);
    ctx.restore();
  }
  // fin funnels drones
  if (G.drones) for (const d of G.drones) R.drawDrone(ctx, d, time);
};

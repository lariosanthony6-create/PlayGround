/* ============================================================
   NEON RONIN — enemy & boss art, ground telegraphs
   ============================================================ */
'use strict';

/* ------------------------------------------------------------
   Ground telegraph helpers
   ------------------------------------------------------------ */
R.drawPortal = function (ctx, x, y, r, p, color, time) {
  ctx.save(); ctx.translate(x, y); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = .28 + .55 * p; ctx.strokeStyle = color; ctx.shadowColor = color; ctx.shadowBlur = 14; ctx.lineWidth = 2.4;
  ctx.rotate(time * 2.4);
  ctx.setLineDash([r * .42, r * .34]); ctx.beginPath(); ctx.arc(0, 0, r * (1.12 - .26 * p), 0, R.TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.rotate(-time * 4.6); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(0, 0, r * .62, 0, R.TAU); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * R.TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .96, Math.sin(a) * r * .96); ctx.lineTo(Math.cos(a + .36) * r * .52, Math.sin(a + .36) * r * .52); ctx.lineTo(Math.cos(a - .36) * r * .52, Math.sin(a - .36) * r * .52); ctx.closePath(); ctx.stroke();
  }
  ctx.restore();
};

R.drawLane = function (ctx, x, y, ang, len, width, pr, color, time, future) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
  const half = width / 2;
  ctx.fillStyle = R.hexA(color, .06 + .2 * pr); ctx.fillRect(0, -half, len, width);
  if (future) { ctx.fillStyle = R.hexA(color, .07); ctx.fillRect(0, -half - 12, len, width + 24); ctx.strokeStyle = R.hexA(color, .45); ctx.lineWidth = 1.5; ctx.strokeRect(0, -half - 12, len, width + 24); }
  ctx.strokeStyle = R.hexA(color, .45 + .5 * pr); ctx.lineWidth = 2.2; ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(0, -half); ctx.lineTo(len, -half); ctx.moveTo(0, half); ctx.lineTo(len, half); ctx.stroke();
  // tip cap
  ctx.beginPath(); ctx.moveTo(len, -half); ctx.lineTo(len + 16, 0); ctx.lineTo(len, half); ctx.stroke();
  // center dashed rail
  ctx.setLineDash([24, 16]); ctx.lineDashOffset = -time * 150; ctx.lineWidth = 1.5; ctx.globalAlpha = .55 + .35 * pr;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len, 0); ctx.stroke(); ctx.setLineDash([]);
  // chevrons fill up with charge
  ctx.strokeStyle = R.hexA('#ffffff', .25 + .6 * pr); ctx.lineWidth = 2;
  const count = Math.floor(len / 62);
  for (let i = 0; i < count; i++) {
    const px = 30 + i * 62; if (px > len) break;
    const a = .2 + pr * .8 * (px / len < pr + .15 ? 1 : .35);
    ctx.globalAlpha = a; ctx.beginPath(); ctx.moveTo(px - 8, -half * .45); ctx.lineTo(px + 7, 0); ctx.lineTo(px - 8, half * .45); ctx.stroke();
  }
  ctx.restore();
};

R.drawAimLine = function (ctx, e, time) {
  const pr = R.clamp(1 - e.windup / e.windupMax, 0, 1);
  const len = 980, col = e.kind === 'turret' ? '#ff9d00' : '#ff2bd6', future = G.stats && G.stats.futureSight;
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.aimAngle || 0); ctx.globalCompositeOperation = 'lighter';
  if (future) {
    ctx.strokeStyle = R.hexA(col, .14 + .12 * pr); ctx.lineWidth = 16; ctx.shadowColor = col; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.moveTo(e.radius, 0); ctx.lineTo(len, 0); ctx.stroke();
  }
  const gr = ctx.createLinearGradient(e.radius, 0, len, 0);
  gr.addColorStop(0, R.hexA(col, .65 + .3 * pr)); gr.addColorStop(.45, R.hexA(col, .3 + .3 * pr)); gr.addColorStop(1, R.hexA(col, .03));
  ctx.strokeStyle = gr; ctx.lineWidth = 1.4 + pr * 2.6; ctx.shadowColor = col; ctx.shadowBlur = 8 + pr * 12;
  ctx.beginPath(); ctx.moveTo(e.radius, 0); ctx.lineTo(len, 0); ctx.stroke();
  // white-hot core segment
  const cg = ctx.createLinearGradient(e.radius, 0, e.radius + 360, 0);
  cg.addColorStop(0, `rgba(255,255,255,${.3 + .6 * pr})`); cg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.strokeStyle = cg; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(e.radius, 0); ctx.lineTo(e.radius + 360, 0); ctx.stroke();
  // drifting reticle ticks
  ctx.shadowBlur = 0; ctx.strokeStyle = R.hexA(col, .28 + .35 * pr); ctx.lineWidth = 1.5;
  const off = (time * 90) % 130;
  for (let d = e.radius + 40 + off; d < len; d += 130) {
    ctx.beginPath(); ctx.moveTo(d, -7); ctx.lineTo(d, 7); ctx.stroke();
  }
  // muzzle focus
  ctx.fillStyle = `rgba(255,255,255,${.4 + .55 * pr})`; ctx.shadowColor = col; ctx.shadowBlur = 12 + pr * 10;
  ctx.beginPath(); ctx.arc(e.radius + 4, 0, 2.4 + pr * 2.4, 0, R.TAU); ctx.fill();
  ctx.restore();
};

R.drawMeleeTelegraph = function (ctx, e, time) {
  const pr = R.clamp(1 - e.windup / e.windupMax, 0, 1);
  const rad = e.radius + (e.kind === 'aegis' ? 58 : 40), arc = e.kind === 'aegis' ? 1.15 : .9;
  const col = e.kind === 'aegis' ? '#46d6ff' : '#ff3b5b';
  ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(e.attackAngle || 0);
  const g = ctx.createRadialGradient(0, 0, rad * .3, 0, 0, rad);
  g.addColorStop(0, R.hexA(col, 0)); g.addColorStop(1, R.hexA(col, .1 + .22 * pr));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, rad, -arc / 2, arc / 2); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = R.hexA(col, .4 + .55 * pr); ctx.lineWidth = 2.5 + pr * 3; ctx.shadowColor = col; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(0, 0, rad, -arc / 2, arc / 2); ctx.stroke();
  ctx.lineWidth = 1.5; ctx.globalAlpha = .6; ctx.beginPath(); ctx.arc(0, 0, rad * .82, -arc / 2 + .15, arc / 2 - .15); ctx.stroke();
  if (G.stats && G.stats.futureSight) {
    ctx.setLineDash([5, 5]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, rad + 8, -arc / 2, arc / 2); ctx.stroke(); ctx.setLineDash([]);
  }
  ctx.restore();
};

/* ------------------------------------------------------------
   Ground layer: all telegraphs, hazard rings, gravity zones
   ------------------------------------------------------------ */
R.drawGroundFX = function (ctx, time) {
  const A = G.arena, B = G.boss;
  ctx.save();
  ctx.beginPath(); ctx.rect(A.x, A.y, A.w, A.h); ctx.clip();

  // expanding shockwave rings
  for (const h of G.hazards) {
    if (h.age < 0) {
      const p = 1 + h.age / h.delay;
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = R.hexA(h.color, .25 + .35 * p); ctx.lineWidth = 3; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.arc(h.x, h.y, 26 + (1 - p) * 20, 0, R.TAU); ctx.stroke(); ctx.setLineDash([]); ctx.restore();
      continue;
    }
    const lifeP = R.clamp(h.age / h.life, 0, 1), a = Math.pow(1 - lifeP, .7);
    // ground scorch trail
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = R.hexA(h.color, .14 * a); ctx.lineWidth = (h.width || 20) * 2.4; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, R.TAU); ctx.stroke();
    ctx.strokeStyle = R.hexA(h.color, .9 * a); ctx.lineWidth = h.width || 20; ctx.shadowColor = h.color; ctx.shadowBlur = 22; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, R.TAU); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${.82 * a})`; ctx.lineWidth = 3; ctx.shadowBlur = 8; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, R.TAU); ctx.stroke();
    ctx.restore();
  }

  // enemy telegraphs
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (e.spawnT > 0) { R.drawPortal(ctx, e.x, e.y, e.radius + 15, 1 - e.spawnT / (e.spawnMax || .55), e.color, time); continue; }
    if (e.kind === 'charger' && e.state === 'charge' && e.windup > 0 && e.chargeDir) {
      R.drawLane(ctx, e.x, e.y, Math.atan2(e.chargeDir.y, e.chargeDir.x), e.chargeLen || 520, 54, 1 - e.windup / e.windupMax, '#ff2a3a', time, G.stats && G.stats.futureSight);
    } else if ((e.kind === 'sniper' || e.kind === 'turret') && e.windup > 0 && e.state === 'aim') {
      R.drawAimLine(ctx, e, time);
    } else if (e.windup > 0 && e.state === 'melee') {
      R.drawMeleeTelegraph(ctx, e, time);
    }
    if (G.stats && G.stats.futureSight && (e.state === 'aim' || e.state === 'charge' || e.state === 'melee') && e.windup > 0) {
      // danger diamond above enemy
      const p = 1 - e.windup / e.windupMax;
      ctx.save(); ctx.translate(e.x, e.y - e.radius - 24 - Math.sin(time * 12) * 2); ctx.rotate(Math.PI / 4); ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255,60,90,${.5 + .4 * p})`; ctx.shadowColor = '#ff2a4a'; ctx.shadowBlur = 12; ctx.fillRect(-5, -5, 10, 10);
      ctx.restore();
    }
  }

  // boss action telegraphs
  if (B && !B.dead && B.action) R.drawBossTelegraph(ctx, B, time);
  ctx.restore();
};

R.drawBossTelegraph = function (ctx, b, time) {
  const act = b.action, col = b.accent || '#ffd700', r = b.radius, future = G.stats && G.stats.futureSight;
  switch (act.type) {
    case 'dashSlash': {
      if (act.phase === 'windup') {
        const pr = R.clamp(1 - act.t / act.windup, 0, 1);
        R.drawLane(ctx, b.x, b.y, Math.atan2(act.dir.y, act.dir.x), act.len || 540, 88, pr, b.color, time, future);
      }
      break;
    }
    case 'slam': {
      if (act.phase === 'windup') {
        const pr = R.clamp(1 - act.t / act.windup, 0, 1);
        ctx.save(); ctx.translate(b.x, b.y); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = R.hexA(b.color, .25 + .5 * pr); ctx.lineWidth = 5; ctx.setLineDash([14, 10]); ctx.lineDashOffset = -time * 80;
        ctx.shadowColor = b.color; ctx.shadowBlur = 16; ctx.beginPath(); ctx.arc(0, 0, r + 18 + (1 - pr) * 40, 0, R.TAU); ctx.stroke(); ctx.setLineDash([]);
        ctx.strokeStyle = R.hexA('#ffffff', .3 + .5 * pr); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 10, 0, R.TAU); ctx.stroke();
        ctx.fillStyle = R.hexA(b.color, .08 + .12 * pr); ctx.beginPath(); ctx.arc(0, 0, r + 34, 0, R.TAU); ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'laserSweep': {
      if (act.phase === 'windup') {
        const pr = R.clamp(1 - act.t / act.windup, 0, 1), a0 = act.a0;
        ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a0); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = R.hexA(col, .18 + .25 * pr); ctx.lineWidth = 26; ctx.shadowColor = col; ctx.shadowBlur = 18;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(act.len || 1900, 0); ctx.stroke();
        ctx.strokeStyle = R.hexA('#ffffff', .5 + .4 * pr); ctx.lineWidth = 2.5; ctx.shadowBlur = 8;
        ctx.setLineDash([22, 14]); ctx.lineDashOffset = -time * 140; ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo(act.len || 1900, 0); ctx.stroke(); ctx.setLineDash([]);
        // sweep arc guide
        if (act.cross) { ctx.rotate(Math.PI); ctx.strokeStyle = R.hexA(col, .4 + .3 * pr); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r, 0); ctx.lineTo((act.len || 1900) * .7, 0); ctx.stroke(); }
        const dirSign = act.a1 > act.a0 ? 1 : -1;
        ctx.strokeStyle = R.hexA(b.color, .4); ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, r + 46, 0, Math.abs(act.a1 - act.a0) * dirSign, dirSign < 0); ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'radial': case 'fan': case 'bladeWave': {
      if (act.phase === 'windup') {
        const pr = R.clamp(1 - act.t / act.windup, 0, 1);
        ctx.save(); ctx.translate(b.x, b.y); ctx.globalCompositeOperation = 'lighter';
        ctx.strokeStyle = R.hexA(col, .35 + .45 * pr); ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 16;
        ctx.beginPath(); ctx.arc(0, 0, r + 16 + (1 - pr) * 30, 0, R.TAU); ctx.stroke();
        ctx.save(); ctx.rotate(time * 2.2); ctx.setLineDash([10, 12]); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 26 + (1 - pr) * 24, 0, R.TAU); ctx.stroke(); ctx.restore();
        if (act.type === 'fan' || act.type === 'bladeWave') {
          ctx.rotate(act.baseAngle || b.angle);
          const spread = act.spread || .55; ctx.fillStyle = R.hexA(b.color, .1 + .14 * pr);
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 480, -spread, spread); ctx.closePath(); ctx.fill();
          ctx.strokeStyle = R.hexA(b.color, .35 + .3 * pr); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(-spread) * 480, Math.sin(-spread) * 480); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(spread) * 480, Math.sin(spread) * 480); ctx.stroke();
        }
        ctx.restore();
      }
      break;
    }
    case 'meteor': {
      for (const m of act.marks) {
        if (m.age > m.delay + .28) continue;
        const p = R.clamp(m.age / m.delay, 0, 1), burst = m.age >= m.delay;
        ctx.save(); ctx.translate(m.x, m.y);
        if (burst) {
          ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 1 - (m.age - m.delay) / .28;
          ctx.fillStyle = '#ffb347'; ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = 24; ctx.beginPath(); ctx.arc(0, 0, m.r, 0, R.TAU); ctx.fill();
        } else {
          ctx.fillStyle = R.hexA(b.color, .08 + .16 * p); ctx.beginPath(); ctx.arc(0, 0, m.r, 0, R.TAU); ctx.fill();
          ctx.strokeStyle = R.hexA(b.color, .55 + .4 * p); ctx.lineWidth = 2.5; ctx.shadowColor = b.color; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.arc(0, 0, m.r, 0, R.TAU); ctx.stroke();
          ctx.setLineDash([8, 8]); ctx.lineDashOffset = time * 60; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, m.r * (1.15 - p * .15), 0, R.TAU); ctx.stroke(); ctx.setLineDash([]);
          ctx.strokeStyle = R.hexA('#ffffff', .35 + .4 * p); ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.moveTo(-12, 0); ctx.lineTo(12, 0); ctx.moveTo(0, -12); ctx.lineTo(0, 12); ctx.stroke();
          ctx.fillStyle = R.hexA(col, .16 + .25 * p); ctx.beginPath(); ctx.arc(0, 0, m.r * (1 - p * .75), 0, R.TAU); ctx.fill();
          // falling meteor streak
          ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = R.hexA('#ffb347', .25 + .55 * p); ctx.lineWidth = 3; ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = 12;
          ctx.beginPath(); ctx.moveTo(30 + (1 - p) * 160, -30 - (1 - p) * 160); ctx.lineTo(0, 0); ctx.stroke();
        }
        ctx.restore();
      }
      break;
    }
    case 'summon': {
      if (act.spots) for (const s of act.spots) {
        const p = R.clamp(1 - act.t / act.windup, 0, 1);
        R.drawPortal(ctx, s.x, s.y, 25, p, b.accent || '#ff2bd6', time);
      }
      break;
    }
    default: break;
  }
};

/* ------------------------------------------------------------
   Enemy silhouettes
   ------------------------------------------------------------ */
function drawGrunt(ctx, e) {
  const r = e.radius, c = e.color;
  ctx.lineJoin = 'round';
  ctx.fillStyle = '#2a0c1b'; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.shadowColor = c; ctx.shadowBlur = 9;
  ctx.beginPath(); ctx.moveTo(r * 1.08, 0); ctx.lineTo(r * .25, -r * .86); ctx.lineTo(-r * .86, -r * .72); ctx.lineTo(-r * .42, 0); ctx.lineTo(-r * .86, r * .72); ctx.lineTo(r * .25, r * .86); ctx.closePath(); ctx.fill(); ctx.stroke();
  // horns / claws
  ctx.fillStyle = '#ff9a7a';
  ctx.beginPath(); ctx.moveTo(r * .18, -r * .72); ctx.lineTo(r * .9, -r * 1.3); ctx.lineTo(r * .52, -r * .38); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(r * .18, r * .72); ctx.lineTo(r * .9, r * 1.3); ctx.lineTo(r * .52, r * .38); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = c; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(r * .1, -r * .82); ctx.lineTo(r * .8, -r * 1.08); ctx.lineTo(r * 1.12, -r * .9); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r * .1, r * .82); ctx.lineTo(r * .8, r * 1.08); ctx.lineTo(r * 1.12, r * .9); ctx.stroke();
  // glowing eyes
  ctx.fillStyle = '#ffe45c'; ctx.shadowColor = '#ffe45c'; ctx.shadowBlur = 8;
  ctx.beginPath(); ctx.ellipse(r * .55, -r * .25, r * .19, r * .1, -.35, 0, R.TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r * .55, r * .25, r * .19, r * .1, .35, 0, R.TAU); ctx.fill();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(r * .2, 0); ctx.lineTo(r * .82, 0); ctx.stroke();
}

function drawDrone(ctx, e, time) {
  const r = e.radius, c = e.color;
  ctx.strokeStyle = '#6f86b5'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(-r * .7, -r * .7); ctx.lineTo(r * .7, r * .7); ctx.moveTo(r * .7, -r * .7); ctx.lineTo(-r * .7, r * .7); ctx.stroke();
  // rotors
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    const rx = sx * r * .74, ry = sy * r * .74;
    ctx.strokeStyle = 'rgba(0,240,255,.42)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(rx, ry, r * .44, 0, R.TAU); ctx.stroke();
    ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.shadowColor = c; ctx.shadowBlur = 7;
    const a = time * 22 + sx + sy;
    ctx.beginPath(); ctx.arc(rx, ry, r * .36, a, a + 2.1); ctx.arc(rx, ry, r * .36, a + Math.PI, a + Math.PI + 2.1); ctx.stroke();
  }
  ctx.fillStyle = '#102232'; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.shadowColor = c; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(r * 1.05, 0); ctx.lineTo(0, -r * .62); ctx.lineTo(-r * .95, 0); ctx.lineTo(0, r * .62); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff39c6'; ctx.shadowColor = '#ff39c6'; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(r * .22, 0, r * .28, 0, R.TAU); ctx.fill();
  ctx.fillStyle = '#e9feff'; ctx.beginPath(); ctx.arc(r * .28, -r * .05, r * .1, 0, R.TAU); ctx.fill();
}

function drawSniper(ctx, e) {
  const r = e.radius, c = e.color;
  ctx.fillStyle = '#22112e'; ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.shadowColor = c; ctx.shadowBlur = 9;
  // legs
  ctx.strokeStyle = '#7d6a95'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-r * .2, -r * .35); ctx.lineTo(-r * .95, -r * .8); ctx.moveTo(-r * .2, r * .35); ctx.lineTo(-r * .95, r * .8); ctx.stroke();
  // body
  ctx.fillStyle = '#23112f'; ctx.strokeStyle = c; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(0, 0, r * .82, r * .58, 0, 0, R.TAU); ctx.fill(); ctx.stroke();
  // long rifle
  ctx.fillStyle = '#11172a'; ctx.strokeStyle = '#ff8ee8'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(-r * .2, -r * .12); ctx.lineTo(r * 2.1, -r * .12); ctx.lineTo(r * 2.1, r * .02); ctx.lineTo(-r * .2, r * .2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c; ctx.fillRect(r * 1.95, -r * .2, 3.5, r * .28);
  // scope
  ctx.fillStyle = '#ff39c6'; ctx.shadowColor = '#ff39c6'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.arc(r * .64, -r * .2, r * .2, 0, R.TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(r * .68, -r * .24, r * .07, 0, R.TAU); ctx.fill();
  // head/hood
  ctx.fillStyle = '#37164a'; ctx.strokeStyle = c; ctx.lineWidth = 1.6; ctx.shadowBlur = 5;
  ctx.beginPath(); ctx.arc(r * .32, r * .32, r * .38, 0, R.TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ffe45c'; ctx.shadowColor = '#ffe45c'; ctx.shadowBlur = 7; ctx.beginPath(); ctx.arc(r * .55, r * .24, r * .1, 0, R.TAU); ctx.fill();
}

function drawTurret(ctx, e, time) {
  const r = e.radius, c = e.color;
  ctx.lineJoin = 'round';
  // three legs
  ctx.strokeStyle = '#5b4a36'; ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) { const a = i / 3 * R.TAU + .5; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r * .5, Math.sin(a) * r * .5); ctx.lineTo(Math.cos(a) * r * 1.3, Math.sin(a) * r * 1.3); ctx.stroke(); }
  // hex base
  ctx.fillStyle = '#2b1d12'; ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.shadowColor = c; ctx.shadowBlur = 10;
  ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * R.TAU + .3, px = Math.cos(a) * r, py = Math.sin(a) * r; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); } ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,190,90,.35)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(0, 0, r * .68, 0, R.TAU); ctx.stroke();
  // rotating turret top
  ctx.save(); ctx.rotate(time * .7);
  ctx.strokeStyle = 'rgba(255,160,40,.5)'; ctx.setLineDash([5, 6]); ctx.beginPath(); ctx.arc(0, 0, r * .86, 0, R.TAU); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  // cannon
  ctx.fillStyle = '#3b2b1e'; ctx.strokeStyle = c; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(r * .15, -r * .28); ctx.lineTo(r * 1.32, -r * .24); ctx.lineTo(r * 1.32, r * .24); ctx.lineTo(r * .15, r * .28); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = c; ctx.shadowColor = c; ctx.shadowBlur = 10; ctx.fillRect(r * 1.22, -r * .34, r * .16, r * .27); ctx.fillRect(r * 1.22, r * .07, r * .16, r * .27);
  // core eye
  const pul = .7 + Math.sin(time * 8) * .3;
  ctx.fillStyle = '#ffcf5c'; ctx.shadowColor = '#ff9d00'; ctx.shadowBlur = 14 * pul; ctx.beginPath(); ctx.arc(0, 0, r * .38, 0, R.TAU); ctx.fill();
  ctx.fillStyle = '#ff2a2a'; ctx.beginPath(); ctx.arc(0, 0, r * .2 * pul, 0, R.TAU); ctx.fill();
  ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.arc(r * .05, -r * .06, r * .07, 0, R.TAU); ctx.fill();
}

function drawCharger(ctx, e, time) {
  const r = e.radius, c = e.color, dash = e.state === 'dash', stun = e.state === 'stunned';
  if (dash) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(255,60,50,.32)';
    for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(-r * (.5 + i * .9), -r * .55 * (1 - i * .12)); ctx.lineTo(-r * (.4 + i * .9), 0); ctx.lineTo(-r * (.5 + i * .9), r * .55 * (1 - i * .12)); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  const g = ctx.createLinearGradient(-r, -r, r * 1.4, r);
  g.addColorStop(0, '#4a587b'); g.addColorStop(.45, '#1b2138'); g.addColorStop(1, '#080b16');
  ctx.fillStyle = g; ctx.strokeStyle = c; ctx.lineWidth = 2.2; ctx.shadowColor = c; ctx.shadowBlur = dash ? 20 : 9; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(r * 1.55, 0); ctx.lineTo(r * .42, -r * .88); ctx.lineTo(-r * .85, -r * .76); ctx.lineTo(-r * 1.05, 0); ctx.lineTo(-r * .85, r * .76); ctx.lineTo(r * .42, r * .88); ctx.closePath(); ctx.fill(); ctx.stroke();
  // armor facets
  ctx.strokeStyle = 'rgba(190,215,255,.35)'; ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(r * 1.2, 0); ctx.lineTo(r * .3, -r * .5); ctx.lineTo(-r * .7, -r * .45); ctx.moveTo(r * 1.2, 0); ctx.lineTo(r * .3, r * .5); ctx.lineTo(-r * .7, r * .45); ctx.stroke();
  // exhausts
  ctx.fillStyle = dash ? '#ffb347' : '#ff2a3a'; ctx.shadowColor = '#ff5a2a'; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(-r * .84, -r * .42, r * .2, 0, R.TAU); ctx.fill(); ctx.beginPath(); ctx.arc(-r * .84, r * .42, r * .2, 0, R.TAU); ctx.fill();
  // visor
  ctx.fillStyle = '#ff2a3a'; ctx.shadowColor = '#ff2a3a'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(r * .95, -r * .3); ctx.lineTo(r * .45, -r * .62); ctx.lineTo(r * .2, -r * .2); ctx.lineTo(r * .55, 0); ctx.lineTo(r * .2, r * .2); ctx.lineTo(r * .45, r * .62); ctx.lineTo(r * .95, r * .3); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#fff0c9'; ctx.beginPath(); ctx.arc(r * .62, 0, r * .12, 0, R.TAU); ctx.fill();
  if (stun) {
    ctx.fillStyle = '#ffe45c'; ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 8;
    for (let i = 0; i < 3; i++) { const a = time * 6 + i * 2.1; ctx.beginPath(); ctx.arc(Math.cos(a) * r * .5, -r * 1.1 + Math.sin(a) * r * .25, r * .16, 0, R.TAU); ctx.fill(); }
  }
}

function drawAegis(ctx, e, time) {
  const r = e.radius, c = e.color, broken = e.shieldBroken > 0;
  ctx.lineJoin = 'round';
  // back power pack
  ctx.fillStyle = '#0c1522'; ctx.strokeStyle = '#3a6f8f'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * .7, -r * .62); ctx.lineTo(-r * 1.1, -r * .42); ctx.lineTo(-r * 1.1, r * .42); ctx.lineTo(-r * .7, r * .62); ctx.closePath(); ctx.fill(); ctx.stroke();
  // shoulders
  ctx.fillStyle = '#16263c'; ctx.strokeStyle = '#69dcff'; ctx.lineWidth = 2;
  for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(r * .05, s * r * .82, r * .42, 0, R.TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(0,240,255,.55)'; ctx.beginPath(); ctx.arc(r * .05, s * r * .82, r * .16, 0, R.TAU); ctx.fill(); ctx.fillStyle = '#16263c'; }
  // bulky torso
  const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#253a58'); g.addColorStop(.5, '#101b2e'); g.addColorStop(1, '#070d18');
  ctx.fillStyle = g; ctx.strokeStyle = c; ctx.lineWidth = 2.4; ctx.shadowColor = c; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(r * .95, 0); ctx.lineTo(r * .55, -r * .72); ctx.lineTo(-r * .55, -r * .78); ctx.lineTo(-r * .9, 0); ctx.lineTo(-r * .55, r * .78); ctx.lineTo(r * .55, r * .72); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(130,220,255,.35)'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(r * .62, -r * .5); ctx.lineTo(r * .2, -r * .2); ctx.lineTo(r * .3, r * .05); ctx.lineTo(-r * .18, r * .55); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r * .62, r * .5); ctx.lineTo(r * .2, r * .2); ctx.lineTo(r * .3, -r * .05); ctx.stroke();
  // head visor
  ctx.fillStyle = '#0b1524'; ctx.strokeStyle = '#8fe9ff'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(r * .3, 0, r * .3, 0, R.TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#ff3b5b'; ctx.shadowColor = '#ff3b5b'; ctx.shadowBlur = 9; ctx.fillRect(r * .44, -r * .14, r * .14, r * .28);
  // core
  const pul = .65 + Math.sin(time * 5) * .25;
  ctx.fillStyle = '#ffd76a'; ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 12 * pul; ctx.beginPath(); ctx.arc(-r * .12, 0, r * .17 * pul, 0, R.TAU); ctx.fill();
  // frontal riot shield
  if (!broken) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const flash = e.shieldFlash > 0 ? e.shieldFlash * 4 : 0;
    ctx.strokeStyle = `rgba(0,240,255,${.5 + .15 * Math.sin(time * 4) + flash})`; ctx.lineWidth = 12; ctx.lineCap = 'round'; ctx.shadowColor = '#00f0ff'; ctx.shadowBlur = 18;
    ctx.beginPath(); ctx.arc(0, 0, r + 11, -1.02, 1.02); ctx.stroke();
    ctx.strokeStyle = `rgba(225,252,255,${.75 + flash * .2})`; ctx.lineWidth = 3.5; ctx.shadowBlur = 6;
    ctx.beginPath(); ctx.arc(0, 0, r + 15, -.96, .96); ctx.stroke();
    // shield hex cells
    ctx.strokeStyle = 'rgba(0,240,255,.4)'; ctx.lineWidth = 1.4;
    for (let i = -2; i <= 2; i++) { const a = i * .38; ctx.beginPath(); ctx.moveTo(Math.cos(a) * (r + 5), Math.sin(a) * (r + 5)); ctx.lineTo(Math.cos(a) * (r + 17), Math.sin(a) * (r + 17)); ctx.stroke(); }
    ctx.restore();
    // shield bracket icon at front
    ctx.fillStyle = 'rgba(0,240,255,.9)'; ctx.beginPath(); ctx.moveTo(r + 24, -7); ctx.lineTo(r + 35, 0); ctx.lineTo(r + 24, 7); ctx.lineTo(r + 27, 0); ctx.closePath(); ctx.fill();
  } else {
    ctx.fillStyle = '#ffb347'; ctx.shadowColor = '#ff7a18'; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.moveTo(r * .9, -r * .3); ctx.lineTo(r * 1.22, 0); ctx.lineTo(r * .9, r * .3); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#ffcf70'; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { const a = time * 5 + i * 2.1; ctx.beginPath(); ctx.arc(r * .75 + Math.cos(a) * 9, Math.sin(a) * 14, 2.5, 0, R.TAU); ctx.stroke(); }
  }
}

const ENEMY_DRAW = { grunt: drawGrunt, drone: drawDrone, sniper: drawSniper, turret: drawTurret, charger: drawCharger, aegis: drawAegis };

R.drawEnemy = function (ctx, e, time) {
  if (e.dead) return;
  const spawn = e.spawnT > 0, sr = spawn ? e.spawnT / (e.spawnMax || .55) : 0;
  ctx.save(); ctx.translate(e.x, e.y);
  if (spawn) { const s = .55 + (1 - sr) * .45; ctx.scale(s, s); ctx.globalAlpha = .2 + .8 * (1 - sr); }
  // shadow + elite ring
  ctx.fillStyle = 'rgba(0,0,0,.46)'; ctx.beginPath(); ctx.ellipse(0, e.radius * .8, e.radius * 1.08, e.radius * .42, 0, 0, R.TAU); ctx.fill();
  if (e.elite) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.rotate(time * 1.3); ctx.strokeStyle = 'rgba(255,215,0,.75)'; ctx.lineWidth = 2; ctx.setLineDash([7, 6]); ctx.shadowColor = '#ffd700'; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(0, e.radius * .45, e.radius + 9, 0, R.TAU); ctx.stroke(); ctx.restore();
  }
  ctx.save(); ctx.rotate(e.angle || 0);
  (ENEMY_DRAW[e.kind] || drawGrunt)(ctx, e, time);
  ctx.restore();
  // burn / bleed overlay marks
  if (e.burn && e.burn.t > 0 && e.burn.dps > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = 10;
    for (let i = 0; i < 3; i++) { const a = time * 7 + i * 2.1 + e.x * .01, px = Math.cos(a) * e.radius * .7, py = -e.radius * .3 + Math.sin(a * 1.3) * e.radius * .5; ctx.fillStyle = i % 2 ? '#ffb347' : '#ff5a1f'; ctx.beginPath(); ctx.arc(px, py, 2.4 + (i % 2), 0, R.TAU); ctx.fill(); }
    ctx.restore();
  }
  if (e.bleed && e.bleed.t > 0 && Math.random() < .18) {
    ctx.fillStyle = 'rgba(255,40,80,.85)'; ctx.beginPath(); ctx.arc((Math.random() - .5) * e.radius, e.radius * .6 + Math.random() * 8, 1.8, 0, R.TAU); ctx.fill();
  }
  if (e.hitFlash > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(.85, e.hitFlash * 6); ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(0, 0, e.radius * 1.04, 0, R.TAU); ctx.fill(); ctx.restore();
  }
  ctx.restore();

  // health bars
  const showBar = !spawn && (e.hp < e.maxHp || e.elite);
  if (showBar) {
    const w = Math.max(26, e.radius * 2.15), h = e.elite ? 5 : 3.6, x = e.x - w / 2, y = e.y - e.radius - 14;
    ctx.save();
    ctx.fillStyle = 'rgba(3,5,12,.82)'; ctx.fillRect(x - 1, y - 1, w + 2, h + 2);
    ctx.fillStyle = e.elite ? '#ffd700' : (e.kind === 'aegis' ? '#4fe3ff' : '#ff3b5b');
    ctx.fillRect(x, y, Math.max(0, w * R.clamp(e.hp / e.maxHp, 0, 1)), h);
    if (e.elite) { ctx.fillStyle = '#fff'; ctx.fillRect(x + w - 3, y - 3, 3, 3); ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y - 4); ctx.lineTo(x, y); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
};

/* ------------------------------------------------------------
   BOSS ART — four distinct multi-phase arena kings
   ------------------------------------------------------------ */
function drawEnforcer(ctx, b, r, t, phase) {
  const col = b.color, acc = b.accent, w = Math.sin(t * 2.4) * .12;
  // cape
  ctx.fillStyle = '#360a1e'; ctx.strokeStyle = 'rgba(255,60,110,.8)'; ctx.lineWidth = 2; ctx.shadowColor = col; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.moveTo(-r * .2, -r * .55); ctx.quadraticCurveTo(-r * 1.1, -r * 1.2 + w * r, -r * 1.85, -r * .95 + Math.sin(t * 3) * 5);
  ctx.lineTo(-r * 1.45, -r * .5); ctx.lineTo(-r * 1.98, -r * .1); ctx.lineTo(-r * 1.35, r * .15); ctx.lineTo(-r * 1.8, r * .72); ctx.quadraticCurveTo(-r * 1.0, r * 1.1, -r * .2, r * .6); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(0,240,255,.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * .5, -r * .2); ctx.lineTo(-r * 1.1, -r * .45); ctx.lineTo(-r * 1.35, -r * .12); ctx.lineTo(-r * .8, r * .15); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * .6, r * .35); ctx.lineTo(-r * 1.2, r * .42); ctx.lineTo(-r * 1.45, r * .72); ctx.stroke();
  // giant thermal blade
  ctx.save(); ctx.rotate(.3 + Math.sin(t * 3) * .05);
  ctx.shadowColor = acc; ctx.shadowBlur = 20; ctx.fillStyle = R.hexA(acc, .85); ctx.strokeStyle = '#e8ffff'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(r * .7, r * .62); ctx.lineTo(r * 2.45, r * .95); ctx.lineTo(r * 2.85, r * .5); ctx.lineTo(r * 2.3, r * .5); ctx.lineTo(r * .8, r * .3); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(r * .95, r * .5); ctx.lineTo(r * 2.55, r * .62); ctx.stroke();
  ctx.restore();
  // body
  const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#2a1f44'); g.addColorStop(.5, '#141222'); g.addColorStop(1, '#07070e');
  ctx.fillStyle = g; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.moveTo(r * .95, 0); ctx.lineTo(r * .55, -r * .72); ctx.lineTo(-r * .45, -r * .86); ctx.lineTo(-r * .9, -r * .4); ctx.lineTo(-r * .9, r * .4); ctx.lineTo(-r * .45, r * .86); ctx.lineTo(r * .55, r * .72); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  // armor plates + neon lines
  ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r * .55, -r * .55); ctx.lineTo(r * .05, -r * .15); ctx.lineTo(-r * .5, -r * .25); ctx.moveTo(r * .55, r * .55); ctx.lineTo(r * .05, r * .15); ctx.lineTo(-r * .5, r * .25); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,70,120,.7)'; ctx.beginPath(); ctx.moveTo(-r * .25, -r * .82); ctx.lineTo(-r * .05, -r * .32); ctx.moveTo(-r * .25, r * .82); ctx.lineTo(-r * .05, r * .32); ctx.stroke();
  // shoulder pods
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(-r * .05, s * r * .8);
    ctx.fillStyle = '#1d1730'; ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.arc(0, 0, r * .4, 0, R.TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = acc; ctx.shadowColor = acc; ctx.shadowBlur = 10; ctx.fillRect(-r * .2, -r * .08, r * .4, r * .16);
    ctx.restore();
  }
  // head / helmet with V-fin
  ctx.fillStyle = '#10111e'; ctx.strokeStyle = acc; ctx.lineWidth = 2.4; ctx.shadowColor = acc; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(r * .3, 0, r * .42, 0, R.TAU); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#ffd700'; ctx.beginPath(); ctx.moveTo(r * .38, -r * .1); ctx.lineTo(r * 1.15, -r * .68); ctx.lineTo(r * .62, -r * .04); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(r * .38, r * .1); ctx.lineTo(r * 1.15, r * .68); ctx.lineTo(r * .62, r * .04); ctx.closePath(); ctx.fill();
  ctx.fillStyle = col; ctx.shadowColor = col; ctx.shadowBlur = 14; ctx.fillRect(r * .56, -r * .16, r * .2, r * .32);
  ctx.fillStyle = '#fff'; ctx.fillRect(r * .64, -r * .07, r * .07, r * .14);
  // chest reactor
  const pul = .6 + Math.sin(t * 5) * .3;
  ctx.fillStyle = acc; ctx.shadowColor = acc; ctx.shadowBlur = 18 * pul; ctx.beginPath(); ctx.arc(r * .05, 0, r * .17 * pul, 0, R.TAU); ctx.fill();
  if (phase >= 3) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(0,240,255,.65)'; ctx.lineWidth = 2; ctx.setLineDash([6, 8]); ctx.lineDashOffset = -t * 40;
    ctx.beginPath(); ctx.arc(0, 0, r + 22, 0, R.TAU); ctx.stroke(); ctx.restore();
  }
}

function drawKatanaFiend(ctx, b, r, t, phase) {
  const col = b.color, acc = b.accent, sway = Math.sin(t * 3.2) * r * .1;
  // white haori tail
  ctx.fillStyle = '#ebe4d8'; ctx.strokeStyle = 'rgba(90,70,90,.7)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-r * .15, -r * .58); ctx.lineTo(-r * 1.25, -r * .95 + sway); ctx.lineTo(-r * 1.05, -r * .35); ctx.lineTo(-r * 1.65 + sway, -r * .05); ctx.lineTo(-r * 1.05, r * .2); ctx.lineTo(-r * 1.35, r * .8 + sway); ctx.lineTo(-r * .55, r * .55); ctx.lineTo(-r * .65, r * .98 + sway); ctx.lineTo(-r * .1, r * .58); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(-r * .5, -r * .35); ctx.lineTo(-r * 1.15, -r * .48); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-r * .6, r * .3); ctx.lineTo(-r * 1.2, r * .48); ctx.stroke();
  // twin katanas
  for (const s of [-1, 1]) {
    ctx.save(); ctx.rotate(s * (.42 + Math.sin(t * 4) * .04));
    ctx.strokeStyle = acc; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.shadowColor = acc; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.moveTo(r * .35, s * r * .82); ctx.lineTo(r * 2.25, s * r * 1.03); ctx.stroke();
    ctx.strokeStyle = '#fffdf2'; ctx.lineWidth = 3; ctx.shadowBlur = 6; ctx.beginPath(); ctx.moveTo(r * .5, s * r * .84); ctx.lineTo(r * 2.2, s * r * 1.02); ctx.stroke();
    ctx.strokeStyle = '#2b1520'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(r * .05, s * r * .78); ctx.lineTo(r * .38, s * r * .82); ctx.stroke();
    ctx.restore();
  }
  // body
  const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#3b1220'); g.addColorStop(.5, '#190c14'); g.addColorStop(1, '#08060b');
  ctx.fillStyle = g; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 16;
  ctx.beginPath(); ctx.moveTo(r * .98, 0); ctx.lineTo(r * .5, -r * .68); ctx.lineTo(-r * .35, -r * .84); ctx.lineTo(-r * .85, -r * .5); ctx.lineTo(-r * .55, 0); ctx.lineTo(-r * .85, r * .5); ctx.lineTo(-r * .35, r * .84); ctx.lineTo(r * .5, r * .68); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  // arms
  for (const s of [-1, 1]) { ctx.fillStyle = '#2a121c'; ctx.strokeStyle = acc; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(r * .2, s * r * .7, r * .34, r * .25, s * .3, 0, R.TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(r * .36, s * r * .82, r * .13, 0, R.TAU); ctx.fill(); }
  // head: wild hair + horns + grin
  ctx.fillStyle = '#1a0d14'; ctx.beginPath(); ctx.arc(r * .3, 0, r * .43, 0, R.TAU); ctx.fill();
  ctx.fillStyle = '#efe7da'; ctx.strokeStyle = '#6a1a2c'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.moveTo(r * .32, -r * .32); ctx.lineTo(r * .92, -r * .95); ctx.lineTo(r * .62, -r * .2); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r * .32, r * .32); ctx.lineTo(r * .92, r * .95); ctx.lineTo(r * .62, r * .2); ctx.closePath(); ctx.fill(); ctx.stroke();
  // hair spikes
  ctx.fillStyle = '#0e0a12'; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.2;
  for (const [a, len] of [[2.3, 1.05], [2.65, 1.2], [3.0, 1.25], [3.35, 1.18], [3.7, 1.05]]) {
    const ox = r * .22 + Math.cos(a) * r * .38, oy = Math.sin(a) * r * .38, px = -Math.sin(a) * r * .2, py = Math.cos(a) * r * .2;
    ctx.beginPath(); ctx.moveTo(ox + px, oy + py); ctx.lineTo(r * .22 + Math.cos(a) * r * len, Math.sin(a) * r * len); ctx.lineTo(ox - px, oy - py); ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  // face / grin
  ctx.fillStyle = '#2a0c16'; ctx.beginPath(); ctx.ellipse(r * .54, 0, r * .32, r * .34, 0, 0, R.TAU); ctx.fill();
  ctx.fillStyle = '#fff4e0'; ctx.beginPath(); ctx.moveTo(r * .6, -r * .22); ctx.lineTo(r * .86, 0); ctx.lineTo(r * .6, r * .22); ctx.lineTo(r * .68, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = '#7a1028'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(r * .62, 0); ctx.lineTo(r * .82, 0); ctx.stroke();
  ctx.fillStyle = acc; ctx.shadowColor = acc; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.ellipse(r * .56, -r * .22, r * .13, r * .055, -.4, 0, R.TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r * .56, r * .22, r * .13, r * .055, .4, 0, R.TAU); ctx.fill();
  if (phase >= 2) {
    ctx.shadowBulr = 0; ctx.strokeStyle = R.hexA(acc, .45 + .25 * Math.sin(t * 6)); ctx.lineWidth = 2.5;
    for (let k = 0; k < 2; k++) { ctx.beginPath(); ctx.arc(0, 0, r * (1.3 + k * .22), t * (k ? -1.4 : 1.7), t * (k ? -1.4 : 1.7) + 2.2); ctx.stroke(); }
  }
}

function drawCosmicTyrant(ctx, b, r, t, phase) {
  const col = b.color, acc = b.accent;
  // orbiting gravity rings
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    ctx.save(); ctx.rotate(t * (.35 + i * .12) * (i % 2 ? -1 : 1) + i * 1.7);
    ctx.strokeStyle = R.hexA(i === 1 ? acc : col, .4 + .15 * Math.sin(t * 3 + i)); ctx.lineWidth = i === 0 ? 4 : 2.2; ctx.shadowColor = i === 1 ? acc : col; ctx.shadowBlur = 16;
    ctx.beginPath(); ctx.ellipse(0, 0, r * (1.55 + i * .3), r * (.5 + i * .16), 0, 0, R.TAU); ctx.stroke();
    ctx.restore();
  }
  ctx.restore();
  // dark star core
  const g = ctx.createRadialGradient(r * .28, -r * .25, r * .08, 0, 0, r * 1.05);
  g.addColorStop(0, '#e6d8ff'); g.addColorStop(.22, '#9a6bff'); g.addColorStop(.5, '#3a1e83'); g.addColorStop(.82, '#120a32'); g.addColorStop(1, '#05030f');
  ctx.fillStyle = g; ctx.strokeStyle = '#d9c2ff'; ctx.lineWidth = 2.4; ctx.shadowColor = col; ctx.shadowBlur = 28;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, R.TAU); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  // swirling galaxy arms inside
  ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r - 2, 0, R.TAU); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = R.hexA(i === 0 ? '#dfb8ff' : i === 1 ? col : '#ffe27a', .3); ctx.lineWidth = 6 - i; ctx.shadowColor = col; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(0, 0, r * (.36 + i * .2), t * (.8 - i * .2) + i * 2, t * (.8 - i * .2) + i * 2 + 3.2); ctx.stroke();
  }
  // stars
  for (let i = 0; i < 14; i++) { const a = i * 2.399 + t * .12, rr = r * (.25 + (i * .137 % .65)); ctx.fillStyle = i % 3 ? 'rgba(255,255,255,.85)' : '#ffe27a'; ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr, i % 4 === 0 ? 2 : 1.2, 0, R.TAU); ctx.fill(); }
  ctx.restore();
  // golden eye facing forward
  const ex = r * .35, ey = 0, ew = r * .46, eh = r * (.26 + .04 * Math.sin(t * 4));
  ctx.save(); ctx.translate(ex, ey); ctx.globalCompositeOperation = 'lighter'; ctx.shadowColor = acc; ctx.shadowBlur = 22;
  ctx.fillStyle = acc; ctx.beginPath(); ctx.moveTo(-ew, 0); ctx.quadraticCurveTo(0, -eh * 1.5, ew, 0); ctx.quadraticCurveTo(0, eh * 1.5, -ew, 0); ctx.fill();
  ctx.fillStyle = '#1a0b00'; ctx.beginPath(); ctx.ellipse(ew * .14, 0, ew * .3, eh * .78, 0, 0, R.TAU); ctx.fill();
  ctx.fillStyle = '#fff3b0'; ctx.beginPath(); ctx.ellipse(ew * .2, -eh * .15, ew * .1, eh * .3, 0, 0, R.TAU); ctx.fill();
  ctx.restore();
  // crown orbs
  const orbs = phase >= 3 ? 7 : 5;
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < orbs; i++) {
    const a = t * .9 + i * R.TAU / orbs, rr = r * 1.5;
    const ox = Math.cos(a) * rr, oy = Math.sin(a) * rr * .82;
    ctx.fillStyle = i % 2 ? acc : '#c79bff'; ctx.shadowColor = i % 2 ? acc : col; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.arc(ox, oy, r * .11 + Math.sin(t * 5 + i) * 2, 0, R.TAU); ctx.fill();
  }
  ctx.restore();
}

function drawKaiju(ctx, b, r, t, phase) {
  const col = b.color, acc = b.accent, sway = Math.sin(t * 2.6) * r * .16;
  // tail
  ctx.strokeStyle = '#3b210c'; ctx.lineWidth = r * .52; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-r * .55, 0); ctx.quadraticCurveTo(-r * 1.35, sway * 1.8, -r * 2.15, sway * 2.8); ctx.stroke();
  ctx.strokeStyle = col; ctx.lineWidth = r * .2; ctx.globalAlpha = .35; ctx.beginPath(); ctx.moveTo(-r * .9, sway); ctx.quadraticCurveTo(-r * 1.5, sway * 1.9, -r * 2.1, sway * 2.7); ctx.stroke(); ctx.globalAlpha = 1;
  // tail spikes
  ctx.fillStyle = acc; ctx.shadowColor = acc; ctx.shadowBlur = 8;
  for (let i = 0; i < 3; i++) { const px = -r * (.95 + i * .36), py = sway * (1 + i * .55); ctx.beginPath(); ctx.moveTo(px - r * .15, py - r * .12); ctx.lineTo(px - r * .05, py - r * .42); ctx.lineTo(px + r * .12, py - r * .14); ctx.closePath(); ctx.fill(); }
  // dorsal spikes (back)
  ctx.fillStyle = '#ffcf4a'; ctx.strokeStyle = acc; ctx.lineWidth = 1.6; ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 10;
  for (let i = 0; i < 4; i++) { const px = -r * .72 + i * r * .24, len = r * (.34 + (i % 2) * .12); ctx.beginPath(); ctx.moveTo(px - r * .12, -r * .72); ctx.lineTo(px, -r * .72 - len); ctx.lineTo(px + r * .12, -r * .66); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  // massive body
  const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#6a4315'); g.addColorStop(.45, '#3a210d'); g.addColorStop(1, '#160d08');
  ctx.fillStyle = g; ctx.strokeStyle = col; ctx.lineWidth = 3.2; ctx.shadowColor = '#ff9d00'; ctx.shadowBlur = 18;
  ctx.beginPath(); ctx.moveTo(r * 1.0, 0); ctx.lineTo(r * .62, -r * .78); ctx.lineTo(-r * .35, -r * .95); ctx.lineTo(-r * .95, -r * .52); ctx.lineTo(-r * .8, 0); ctx.lineTo(-r * .95, r * .52); ctx.lineTo(-r * .35, r * .95); ctx.lineTo(r * .62, r * .78); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  // scales/plates
  ctx.strokeStyle = 'rgba(255,200,90,.42)'; ctx.lineWidth = 2;
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.arc(-r * .35 + k * r * .28, 0, r * .62, -1.05, 1.05); ctx.stroke(); }
  ctx.strokeStyle = 'rgba(255,60,40,.6)'; ctx.beginPath(); ctx.moveTo(-r * .55, -r * .62); ctx.lineTo(-r * .15, -r * .2); ctx.lineTo(-r * .55, -r * .25); ctx.moveTo(-r * .55, r * .62); ctx.lineTo(-r * .15, r * .2); ctx.lineTo(-r * .55, r * .25); ctx.stroke();
  // arms with claws
  for (const s of [-1, 1]) {
    ctx.save(); ctx.translate(r * .12, s * r * .86); ctx.rotate(s * (.25 + Math.sin(t * 3 + s) * .08));
    ctx.fillStyle = '#4a2c11'; ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(0, 0, r * .42, r * .26, 0, 0, R.TAU); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffe6b0'; ctx.shadowColor = acc; ctx.shadowBlur = 8;
    for (let c = 0; c < 3; c++) { ctx.beginPath(); ctx.moveTo(r * .35, s * (-r * .16 + c * r * .16)); ctx.lineTo(r * .72, s * (-r * .22 + c * r * .2)); ctx.lineTo(r * .42, s * (-r * .06 + c * r * .16)); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  // head
  ctx.fillStyle = '#4a2a10'; ctx.strokeStyle = col; ctx.lineWidth = 2.8; ctx.shadowColor = '#ffb300'; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.moveTo(r * .35, -r * .5); ctx.lineTo(r * 1.15, -r * .32); ctx.lineTo(r * 1.35, 0); ctx.lineTo(r * 1.15, r * .32); ctx.lineTo(r * .35, r * .5); ctx.closePath(); ctx.fill(); ctx.stroke();
  // horns
  ctx.fillStyle = '#ffd35a'; ctx.strokeStyle = acc; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(r * .45, -r * .42); ctx.quadraticCurveTo(r * .9, -r * 1.2, r * 1.55, -r * 1.05); ctx.quadraticCurveTo(r * 1.0, -r * .9, r * .78, -r * .33); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(r * .45, r * .42); ctx.quadraticCurveTo(r * .9, r * 1.2, r * 1.55, r * 1.05); ctx.quadraticCurveTo(r * 1.0, r * .9, r * .78, r * .33); ctx.closePath(); ctx.fill(); ctx.stroke();
  // eyes
  ctx.fillStyle = '#ff2a2a'; ctx.shadowColor = '#ff2a2a'; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.ellipse(r * .82, -r * .22, r * .14, r * .07, -.3, 0, R.TAU); ctx.fill();
  ctx.beginPath(); ctx.ellipse(r * .82, r * .22, r * .14, r * .07, .3, 0, R.TAU); ctx.fill();
  // jaw & teeth
  ctx.strokeStyle = '#ffe9c4'; ctx.lineWidth = 2; ctx.shadowBlur = 4;
  ctx.beginPath(); ctx.moveTo(r * 1.05, -r * .2); ctx.lineTo(r * 1.3, 0); ctx.lineTo(r * 1.05, r * .2); ctx.stroke();
  ctx.fillStyle = '#fff3da';
  for (let k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(r * 1.02, k * r * .11 - r * .04); ctx.lineTo(r * 1.2, k * r * .08); ctx.lineTo(r * 1.02, k * r * .11 + r * .04); ctx.closePath(); ctx.fill(); }
  // chest core
  const pul = .65 + Math.sin(t * 5) * .3;
  ctx.fillStyle = '#ffd35a'; ctx.shadowColor = '#ff6a00'; ctx.shadowBlur = 22 * pul; ctx.beginPath(); ctx.arc(-r * .12, 0, r * .2 * pul, 0, R.TAU); ctx.fill();
  ctx.fillStyle = '#fff6cf'; ctx.beginPath(); ctx.arc(-r * .12, 0, r * .09 * pul, 0, R.TAU); ctx.fill();
  // flames around shoulders in later phases
  if (phase >= 2) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = R.hexA(acc, .4 + .2 * Math.sin(t * 8)); ctx.lineWidth = 3; ctx.shadowColor = acc; ctx.shadowBlur = 16;
    for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(0, 0, r * (1.12 + i * .16), t * 1.8 * (i ? -1 : 1), t * 1.8 * (i ? -1 : 1) + 1.7); ctx.stroke(); }
    ctx.restore();
  }
}

R.drawBoss = function (ctx, b, time) {
  if (b.dead) return;
  const tpl = BOSS_TEMPLATES[b.template], r = b.radius, col = tpl.color, acc = tpl.accent;
  const intro = b.introTimer > 0 ? b.introTimer / (b.introMax || 1) : 0;
  ctx.save(); ctx.translate(b.x, b.y);
  const sc = intro > 0 ? 1.25 - intro * .25 : 1; ctx.scale(sc, sc);
  // ground shadow
  ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.beginPath(); ctx.ellipse(0, r * .82, r * 1.42, r * .52, 0, 0, R.TAU); ctx.fill();
  // aura / phase ring
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const auraC = b.phase >= 3 ? col : acc;
  const gr = ctx.createRadialGradient(0, 0, r * .5, 0, 0, r * 2.2);
  gr.addColorStop(0, R.hexA(auraC, b.phase >= 2 ? .18 : .1)); gr.addColorStop(1, R.hexA(auraC, 0));
  ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r * 2.2, 0, R.TAU); ctx.fill();
  ctx.rotate(time * .9 * (b.phase >= 2 ? 1.6 : 1)); ctx.strokeStyle = R.hexA(auraC, .5 + .2 * Math.sin(time * 5)); ctx.lineWidth = 3; ctx.setLineDash([14, 12]); ctx.shadowColor = auraC; ctx.shadowBlur = 14;
  ctx.beginPath(); ctx.arc(0, 0, r + 16 + Math.sin(time * 3) * 4, 0, R.TAU); ctx.stroke(); ctx.setLineDash([]);
  if (b.phase >= 2) { ctx.rotate(-time * 2.2); ctx.strokeStyle = R.hexA(col, .45); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, r + 27, 0, R.TAU); ctx.stroke(); }
  ctx.restore();
  // body (facing direction)
  ctx.save(); ctx.rotate(b.angle || 0);
  if (b.template === 0) drawEnforcer(ctx, b, r, time, b.phase);
  else if (b.template === 1) drawKatanaFiend(ctx, b, r, time, b.phase);
  else if (b.template === 2) drawCosmicTyrant(ctx, b, r, time, b.phase);
  else drawKaiju(ctx, b, r, time, b.phase);
  ctx.restore();
  // hit flash
  if (b.hitFlash > 0) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = Math.min(.7, b.hitFlash * 5); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, r * 1.02, 0, R.TAU); ctx.fill(); ctx.restore(); }
  // invulnerable transition shell
  if (b.invuln > 0 && b.phaseTransition > 0) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = `rgba(255,255,255,${.4 + .3 * Math.sin(time * 20)})`; ctx.lineWidth = 4; ctx.shadowColor = acc; ctx.shadowBlur = 22;
    ctx.beginPath(); ctx.arc(0, 0, r + 12, 0, R.TAU); ctx.stroke();
    ctx.strokeStyle = R.hexA(acc, .6); ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.arc(0, 0, r + 26, time * 3, time * 3 + 4.5); ctx.stroke(); ctx.restore();
  }
  // dash streak while dashing
  const act = b.action;
  if (act && act.type === 'dashSlash' && act.phase === 'dash') {
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.rotate(time * 3); ctx.strokeStyle = R.hexA(col, .7); ctx.lineWidth = 6; ctx.shadowColor = col; ctx.shadowBlur = 20;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(0, 0, r + 12 + i * 10, i * 2.1, i * 2.1 + 1.2); ctx.stroke(); }
    ctx.restore();
  }
  ctx.restore();
};

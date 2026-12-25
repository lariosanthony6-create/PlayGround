/* ============================================================
   NEON RONIN // FRACTURE PROTOCOL — game engine
   ============================================================ */
'use strict';

const G = {
  state: 'title', time: 0, view: { w: 1, h: 1, dpr: 1, zoom: 1 },
  arena: { x: 64, y: 64, w: 1872, h: 1272 }, world: { w: 2000, h: 1400 },
  sceneCanvas: null, sceneCtx: null, ctx: null,
  player: null, weapons: [], enemies: [], boss: null, bullets: [], hazards: [],
  shards: [], bloodOrbs: [], particles: [], texts: [], beams: [], drones: [], saws: [], shots: [],
  trail: [], timers: [], stats: null, waveTime: 0, isBossWave: false, visualTime: 0,
  clearing: false, clearTimer: 0, intermissionT: 0,
  fx: { shake: 0, chroma: 0, flash: 0, flashMax: .045, flashAngle: -.36, letterbox: 0, odFlash: 0, sandFlash: 0, hitstop: 0, slowmo: 0 },
  cam: { x: 1000, y: 700 },
  autoAim: true, mouse: { sx: 0, sy: 0, wx: 1000, wy: 700 }, keys: {}, touch: { x: 0, y: 0 },
  clearTimer: 0, clearing: false, intermissionT: 0, spawnT: 0, addT: 0, xpStreak: 0, xpStreakT: 0,
  dmgWindow: [], levelChoices: [], loopVals: { chainsaw: 0, beam: 0 }, annTimer: null,
  frames: 0, fps: 60, fpsT: 0
};
let lastFrame = 0;
if (typeof window !== 'undefined') window.G = G;

/* ------------------------------------------------------------
   Small helpers
   ------------------------------------------------------------ */
const $ = id => document.getElementById(id);
const TAU = Math.PI * 2;
const ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const pad2 = n => String(n).padStart(2, '0');
const rand = (a, b) => a + Math.random() * (b - a);
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const len = (x, y) => Math.hypot(x, y);
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const normAngle = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const angDiff = (a, b) => Math.abs(normAngle(a - b));
const easeOut = t => 1 - Math.pow(1 - clamp(t, 0, 1), 2.2);
const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const fmtTime = s => { s = Math.max(0, Math.ceil(s)); return pad2(Math.floor(s / 60)) + ':' + pad2(s % 60); };
const roman = n => ROMAN[Math.min(ROMAN.length - 1, n)];

function weightedPick(items, weightFn) {
  let total = 0;
  for (const it of items) total += Math.max(0, weightFn(it));
  if (total <= 0) return null;
  let r = Math.random() * total;
  for (const it of items) { r -= Math.max(0, weightFn(it)); if (r <= 0) return it; }
  return items[items.length - 1];
}

function setText(el, txt) {
  if (!el) return;
  if (el._nrText !== txt) { el._nrText = txt; el.textContent = txt; }
}
function setHTML(el, html) {
  if (!el) return;
  if (el._nrHTML !== html) { el._nrHTML = html; el.innerHTML = html; }
}
function setWidth(el, frac) {
  if (!el) return;
  const v = clamp(frac, 0, 1) * 100;
  const key = v.toFixed(1) + '%';
  if (el._nrW !== key) { el._nrW = key; el.style.width = key; }
}
function addClassIf(el, cls, on) {
  if (!el) return;
  if (el.classList.contains(cls) !== !!on) el.classList.toggle(cls, !!on);
}

/* ------------------------------------------------------------
   Run / player state (globals populated in startRun)
   ------------------------------------------------------------ */
let run = null;
let p = null;
let titleClass = 'edgerunner';
let titleMode = 'campaign';
try {
  const sc = localStorage.getItem('nr_class');
  if (sc && CLASSES[sc]) titleClass = sc;
} catch (e) { /* ignore */ }

/* ------------------------------------------------------------
   Canvas & boot
   ------------------------------------------------------------ */
function resize() {
  const w = Math.max(320, window.innerWidth), h = Math.max(320, window.innerHeight);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  G.view.w = w; G.view.h = h; G.view.dpr = dpr;
  const canvas = $('game-canvas');
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  if (!G.sceneCanvas) G.sceneCanvas = document.createElement('canvas');
  G.sceneCanvas.width = canvas.width; G.sceneCanvas.height = canvas.height;
  G.ctx = canvas.getContext('2d');
  G.sceneCtx = G.sceneCanvas.getContext('2d');
  G.view.zoom = clamp(Math.min(w / 1340, h / 830), .62, 1.45);
  if (G.state === 'title') redrawPortraits();
}

function boot() {
  resize();
  R.initAmbient();
  R.buildBackground();
  buildTitle();
  bindEvents();
  syncToggles();
  updateTitleBest();
  selectTitleMode(titleMode, true);
  selectTitleClass(titleClass, true);
  lastFrame = performance.now();
  requestAnimationFrame(frame);
}

/* ------------------------------------------------------------
   Title screen
   ------------------------------------------------------------ */
function buildTitle() {
  const grid = $('class-grid');
  grid.innerHTML = CLASS_ORDER.map(id => {
    const c = CLASSES[id], w = WEAPONS[c.weapon];
    return `<button class="class-card" data-class="${id}" role="option" style="--c:${c.color}">
      <div class="class-card-top"><span>${c.source}</span><span class="class-check">✓</span></div>
      <canvas class="class-portrait" data-class="${id}" aria-label="${c.name} portrait"></canvas>
      <div class="class-name">${c.name}</div>
      <div class="class-epithet">${c.epithet}</div>
      <p class="class-tagline">${c.tagline}</p>
      <div class="class-passive"><b>PASSIVE PROTOCOL</b>${c.passive}</div>
      <div class="class-starter"><div class="starter-ico">${icon(w.icon)}</div><div><small>STARTER WEAPON</small><strong>${w.name}</strong></div></div>
    </button>`;
  }).join('');
  grid.querySelectorAll('.class-card').forEach(card => {
    card.addEventListener('click', () => { audio.ensure(); selectTitleClass(card.dataset.class); audio.select(); });
    card.addEventListener('pointerenter', () => audio.hover());
  });
  redrawPortraits();
}

function redrawPortraits() {
  const titleScreen = $('title-screen');
  if (!titleScreen || !titleScreen.classList.contains('active')) return;
  titleScreen.querySelectorAll('canvas.class-portrait').forEach(c => {
    try { R.drawHeroPortrait(c, c.dataset.class); } catch (e) { /* ignore zero-size */ }
  });
}

function selectTitleClass(id, silent) {
  if (!CLASSES[id]) return;
  titleClass = id;
  try { localStorage.setItem('nr_class', id); } catch (e) { /* ignore */ }
  document.querySelectorAll('.class-card').forEach(c => {
    const on = c.dataset.class === id;
    c.classList.toggle('selected', on);
    c.setAttribute('aria-selected', on ? 'true' : 'false');
  });
}

function selectTitleMode(mode, silent) {
  titleMode = mode === 'endless' ? 'endless' : 'campaign';
  document.querySelectorAll('#mode-seg .seg-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === titleMode));
  const desc = $('mode-desc');
  if (desc) desc.textContent = titleMode === 'endless'
    ? 'No finish line. Bosses every 5 waves, escalating forever. How deep can you cut before the Fracture takes you?'
    : 'Defeat 4 multi-phase bosses and break the Fracture at Wave 20, or keep going forever.';
  const sub = document.querySelector('#start-btn .start-sub');
  if (sub) sub.textContent = titleMode === 'endless' ? 'ENDLESS DEPLOY →' : 'DEPLOY TO THE ROOFTOP →';
  const label = document.querySelector('#start-btn .start-label');
  if (label) label.textContent = titleMode === 'endless' ? 'START ENDLESS' : 'START RUN';
}

function updateTitleBest() {
  let best = null;
  try { best = JSON.parse(localStorage.getItem('nr_best') || 'null'); } catch (e) { /* ignore */ }
  const el = $('title-best');
  if (!el) return;
  if (best && best.wave) {
    el.textContent = (best.victory ? 'CLEARED // ' : 'WAVE ' + pad2(best.wave) + ' // ') + R.fmt(best.points || 0) + ' PTS';
  } else el.textContent = '—';
}

function recordBest(victory) {
  let best = null;
  try { best = JSON.parse(localStorage.getItem('nr_best') || 'null'); } catch (e) { /* ignore */ }
  const score = { wave: run.wave, points: run.points, victory: !!victory, mode: run.mode, classId: run.classId };
  const better = !best || score.wave > best.wave || (score.wave === best.wave && score.points > (best.points || 0)) || (score.victory && !best.victory && score.wave >= best.wave);
  if (better) {
    try { localStorage.setItem('nr_best', JSON.stringify(score)); } catch (e) { /* ignore */ }
  }
  updateTitleBest();
}

/* ------------------------------------------------------------
   Announcements & toasts
   ------------------------------------------------------------ */
function announce(o) {
  const el = $('announce');
  el.className = 'announce';
  el.style.setProperty('--ac', o.color || '#00f0ff');
  el.style.setProperty('--dur', (o.dur || 2) + 's');
  el.innerHTML = `<div class="ann-band"></div><div class="ann-kicker">${o.kicker || ''}</div><div class="ann-title">${o.title || ''}</div>${o.sub ? `<div class="ann-sub">${o.sub}</div>` : ''}`;
  void el.offsetWidth;
  el.classList.add('show');
  if (o.cls) el.classList.add(o.cls);
  clearTimeout(G.annTimer);
  G.annTimer = setTimeout(() => { el.classList.remove('show'); }, (o.dur || 2) * 1000 + 100);
}

function toast(html, color) {
  const stack = $('toast-stack');
  const d = document.createElement('div');
  d.className = 'toast'; d.style.setProperty('--tc', color || '#00f0ff');
  d.innerHTML = html;
  stack.appendChild(d);
  while (stack.children.length > 5) stack.firstChild.remove();
  setTimeout(() => { if (d.parentNode) d.parentNode.removeChild(d); }, 3050);
}

/* ------------------------------------------------------------
   Stats & upgrades
   ------------------------------------------------------------ */
function upLv(id) { return (run && run.upgrades[id]) || 0; }

function computeStats() {
  const cls = CLASSES[run.classId], base = cls.base;
  const s = {
    maxHp: base.hp, damageMul: 1, meleeMul: base.melee || 1, rangedMul: 1, beamMul: base.energy || 1,
    attackSpeedMul: 1, rangedSpeedMul: 1, moveMul: base.move || 1, crit: base.crit || 0, critDmg: 1.75,
    armor: 0, pickupMul: 1, xpMul: 1, pointMul: 1, hypeMul: base.hype || 1,
    sandoDrain: base.sandoDrain || 1, sandoRegen: base.sandoRegen || 1,
    dashCdMul: base.dashCd || 1, dashDistMul: 1, knockbackMul: base.knockback || 1, aoeMul: base.aoe || 1,
    hpSteal: 0, regen: 0, barrier: 0, barrierCd: 9, afterimage: 0, miniSand: 0, ssPot: 0, choppingIron: 0,
    crimsonEngine: 0, soulTax: 0, flowState: 0, glassEdge: 0, immortal: 0, limiter: 0, bloodPact: 0,
    gunDevil: 0, futureSight: 0, zenkai: 0, kereznikov: 0,
    scalingPerKill: base.scalingPerKill || 0, meleeCritBonus: 0, gunEnemySpeed: 1,
    barrierMax: 0, zenkaiStacks: 0, regenAcc: 0
  };
  const L = id => upLv(id);

  // Max HP
  s.maxHp += 25 * L('cell_regen') + 15 * L('crimson_engine');
  if (L('blood_pact')) s.maxHp *= .75;
  if (L('glass_edge')) s.maxHp *= Math.pow(.85, L('glass_edge'));
  s.maxHp = Math.max(25, Math.round(s.maxHp));

  // damage
  s.damageMul += .12 * L('synth_muscle') + .35 * L('glass_edge') + .15 * L('chopping_iron');
  s.meleeMul *= 1 + .22 * L('iron_knuckle');
  s.meleeMul *= 1 + .75 * L('blood_pact');
  s.rangedMul *= 1 + .20 * L('smart_link');
  s.beamMul *= 1 + .30 * L('ki_conduit');
  s.attackSpeedMul += .15 * L('overclocked');
  s.crit += .06 * L('steady_hands') + .08 * L('devils_luck') + .12 * L('flow_state');
  s.critDmg += .35 * L('devils_luck') + .20 * L('flow_state');
  s.moveMul += .08 * L('neon_runner');
  s.armor += 3 * L('kinetic_damp');
  s.pickupMul += .30 * L('bloodhound');
  s.xpMul += .12 * L('bloodhound') + .20 * L('data_siphon') + .15 * L('soul_tax');
  s.pointMul += .30 * L('soul_tax');
  s.hypeMul *= 1 + .25 * L('adrenal');
  s.sandoDrain *= Math.pow(.8, L('neural_link'));
  s.sandoRegen *= Math.pow(1.25, L('neural_link'));
  s.dashCdMul *= Math.pow(.8, L('slide_actuator')) * Math.pow(.8, L('afterimage'));
  s.dashDistMul += .15 * L('slide_actuator');
  s.knockbackMul += .15 * L('iron_knuckle') + .25 * L('shockwave_tuning');
  s.aoeMul += .25 * L('shockwave_tuning');
  s.hpSteal += 1 * L('vital_tap');
  s.regen += 1.0 * L('combat_stims');
  s.barrier = L('reactive_plating');
  s.afterimage = L('afterimage'); s.miniSand = L('mini_sand'); s.ssPot = L('ss_potential');
  s.choppingIron = L('chopping_iron'); s.crimsonEngine = L('crimson_engine'); s.soulTax = L('soul_tax');
  s.flowState = L('flow_state'); s.glassEdge = L('glass_edge'); s.immortal = L('immortal');
  s.limiter = L('limiter'); s.bloodPact = L('blood_pact'); s.gunDevil = L('gun_devil');
  s.futureSight = L('future_sight'); s.zenkai = L('zenkai'); s.kereznikov = L('kereznikov');
  if (L('gun_devil')) { s.rangedSpeedMul *= 2; s.gunEnemySpeed = 1.2; }
  s.zenkaiStacks = run ? run.zenkaiStacks || 0 : 0;
  return s;
}

function recalcStats(healDelta) {
  const oldMax = p.maxHp;
  const s = computeStats();
  p.maxHp = s.maxHp; G.stats = s;
  const delta = p.maxHp - oldMax;
  if (delta > 0) p.hp += delta;
  p.hp = clamp(p.hp, 1, p.maxHp);
  p.hpGhost = clamp(p.hpGhost, p.hp, p.maxHp);
  if (G.stats.barrier <= 0) { p.barrier = 0; }
}

function upgradeAvailable(id) {
  const u = UPGRADES[id];
  if (!u) return false;
  return upLv(id) < u.max;
}

function applyUpgrade(id) {
  const u = UPGRADES[id];
  if (!u) return;
  run.upgrades[id] = (run.upgrades[id] || 0) + 1;
  recalcStats();
  if (id === 'cell_regen') { p.hp = Math.min(p.maxHp, p.hp + 25); }
  if (id === 'immortal') p.immortalUsed = false;
  if (id === 'reactive_plating') p.barrierCd = Math.min(p.barrierCd, 1.5);
  p.hp = clamp(p.hp, 1, p.maxHp);
}

/* ------------------------------------------------------------
   Weapon inventory helpers
   ------------------------------------------------------------ */
function makeWeapon(id, tier) {
  return { id, tier: tier || 1, cd: .15, pulse: .8, combo: 0, charging: false, chargeT: 0, aimAngle: 0, beamT: 0, beamTick: 0, hot: 0, punchCount: 0 };
}
function hasMatchingWeapon(id, tier) {
  return run.weapons.some(w => w.id === id && w.tier === tier && w.tier < 4);
}
function canAddWeapon(id, tier) {
  if (run.weapons.length < 6) return true;
  return hasMatchingWeapon(id, tier);
}
function addWeapon(id, tier) {
  let w = makeWeapon(id, tier);
  run.weapons.push(w);
  let merges = 0;
  let merged = true;
  while (merged) {
    merged = false;
    for (let i = 0; i < run.weapons.length && !merged; i++) {
      for (let j = i + 1; j < run.weapons.length; j++) {
        const a = run.weapons[i], b = run.weapons[j];
        if (a && b && a.id === b.id && a.tier === b.tier && a.tier < 4) {
          const nt = a.tier + 1;
          run.weapons.splice(j, 1); run.weapons.splice(i, 1);
          const nw = makeWeapon(id, nt); nw.pulse = 1;
          run.weapons.push(nw);
          merges++; merged = true; break;
        }
      }
    }
  }
  let best = null;
  if (merges > 0) {
    const def = WEAPONS[id];
    best = run.weapons.filter(x => x.id === id).sort((x, y) => y.tier - x.tier)[0];
    const tn = best ? TIER_NAMES[best.tier - 1] : 'II';
    toast(`<b>AUTO-MERGE</b> // ${def.name.toUpperCase()} → TIER ${tn}`, TIER_COLORS[(best ? best.tier : 2) - 1]);
    audio.merge();
    showFloatText(p.x, p.y - 46, 'FORGE MERGE!', '#ffd700', 20, true);
    spawnBurst(p.x, p.y, { color: TIER_COLORS[(best ? best.tier : 2) - 1], sparks: 16, ring: true });
  }
  return best ? best.tier : tier;
}

/* ------------------------------------------------------------
   Run lifecycle
   ------------------------------------------------------------ */
function startRun(classId, mode) {
  audio.ensure();
  if (!CLASSES[classId]) classId = 'edgerunner';
  run = {
    classId, mode: mode === 'endless' ? 'endless' : 'campaign', initialMode: mode === 'endless' ? 'endless' : 'campaign',
    wave: 0, waveTime: 0, wavesCleared: 0, points: 0, kills: 0, damage: 0, eliteKills: 0, bossKills: 0,
    level: 1, xp: 0, xpNext: 26, pendingLevels: 0, upgrades: {}, zenkaiStacks: 0, zenkaiWaveUsed: false,
    time: 0, dmgTaken: 0, pendingShopFlag: false, victory: false, hasContinued: false, shop: null,
    weapons: [], isBossWave: false, bossTemplate: 0, totalXp: 0, bestStreak: 0
  };
  G.stats = computeStats();

  const cls = CLASSES[run.classId];
  p = {
    classId: run.classId, x: G.arena.x + G.arena.w / 2, y: G.arena.y + G.arena.h / 2,
    vx: 0, vy: 0, angle: -Math.PI / 2, moving: false,
    hp: G.stats.maxHp, maxHp: G.stats.maxHp, hpGhost: G.stats.maxHp, hurtFlash: 0,
    sando: 100, sandoOn: false, isSand: false, freeSand: 0, miniSandCd: 0, kereznikovCd: 0,
    hype: 35, heat: 0, overheated: 0, overdrive: 0, odMax: 0,
    dashCd: 0, dashT: 0, dashVx: 0, dashVy: 0, invuln: 1.2,
    barrier: 0, barrierCd: 2.5, immortalUsed: false,
    timeSinceHit: 0, trailAcc: 0, satPhase: 0, zenkaiStacks: 0
  };
  G.player = p;
  run.weapons = [makeWeapon(cls.weapon, 1)];
  G.weapons = run.weapons;
  run.zenkaiStacks = 0;
  if (G.stats.barrier > 0) { p.barrier = 1; p.barrierCd = G.stats.barrierCd; }

  G.enemies = []; G.boss = null; G.bullets = []; G.hazards = []; G.shards = []; G.bloodOrbs = [];
  G.particles = []; G.texts = []; G.beams = []; G.drones = []; G.saws = []; G.shots = []; G.trail = []; G.timers = [];
  G.dmgWindow = []; G.levelChoices = []; G.clearTimer = 0; G.clearing = false; G.timers = [];
  G.fx = { shake: 0, chroma: 0, flash: 0, flashMax: .045, flashAngle: -.36, letterbox: 0, odFlash: 0, sandFlash: 0, hitstop: 0, slowmo: 0 };
  G.cam.x = p.x; G.cam.y = p.y; G.spawnT = .7; G.addT = 5; G.xpStreak = 0; G.xpStreakT = 1.2;
  G.loopVals.chainsaw = 0; G.loopVals.beam = 0;
  G.state = 'playing'; G.isBossWave = false; G.waveTime = 0;
  if (typeof lastFrame === 'number') lastFrame = performance.now();

  // UI state
  $('title-screen').classList.remove('active');
  $('end-screen').classList.add('hidden');
  ['levelup-modal', 'shop-modal', 'pause-modal'].forEach(id => $(id).classList.add('hidden'));
  $('hud').classList.remove('hidden');
  hideAnnounceNow();
  setHTML($('hud-weapons'), ''); 
  beginWave();
}

function hideAnnounceNow() {
  const el = $('announce');
  if (el) { el.classList.remove('show'); el.innerHTML = ''; }
  clearTimeout(G.annTimer);
}

function sendToTitle() {
  if (run && CLASSES[run.classId]) titleClass = run.classId;
  audio.setLoop('chainsaw', 0); audio.setLoop('beam', 0);
  G.loopVals.chainsaw = 0; G.loopVals.beam = 0;
  $('hud').classList.add('hidden');
  ['levelup-modal', 'shop-modal', 'pause-modal', 'end-screen'].forEach(id => $(id).classList.add('hidden'));
  $('title-screen').classList.add('active');
  hideAnnounceNow();
  G.state = 'title'; G.player = null; G.boss = null; G.enemies = []; G.bullets = []; G.hazards = []; G.beams = [];
  G.shards = []; G.bloodOrbs = []; G.particles = []; G.texts = []; G.trail = []; G.drones = []; G.timers = [];
  G.shots = []; G.saws = []; G.clearing = false; G.clearTimer = 0; G.isBossWave = false; G.waveTime = 0;
  G.fx = { shake: 0, chroma: 0, flash: 0, flashMax: .045, flashAngle: -.36, letterbox: 0, odFlash: 0, sandFlash: 0, hitstop: 0, slowmo: 0 };
  R.titleT = 0;
  p = null; run = null;
  redrawPortraits();
  updateTitleBest();
  selectTitleClass(titleClass, true);
  selectTitleMode(titleMode, true);
  syncToggles();
  if (typeof lastFrame === 'number') lastFrame = performance.now();
}

/* ------------------------------------------------------------
   Visual FX helpers
   ------------------------------------------------------------ */
const MAX_PARTICLES = 760;
function addParticle(o) {
  if (G.particles.length >= MAX_PARTICLES) G.particles.splice(0, 24);
  o.life = o.life == null ? .4 : o.life;
  o.maxLife = o.life;
  if (o.vx == null) o.vx = 0; if (o.vy == null) o.vy = 0;
  G.particles.push(o);
  return o;
}
function addShake(n) { G.fx.shake = Math.min(34, Math.max(G.fx.shake, n)); }
function addFlash(angle, dur, letterbox) {
  G.fx.flash = dur || .045; G.fx.flashMax = dur || .045;
  G.fx.flashAngle = angle == null ? rand(-.7, .7) : angle;
  if (letterbox) G.fx.letterbox = Math.max(G.fx.letterbox, letterbox);
}
function addHitstop(t) { G.fx.hitstop = Math.max(G.fx.hitstop, t); }
function addText(x, y, text, color, size, crit) {
  if (G.texts.length > 70) G.texts.splice(0, 12);
  G.texts.push({ x: x + rand(-7, 7), y: y + rand(-5, 5), vy: crit ? -72 : -56, text: String(text), color: color || '#fff', size: size || (crit ? 27 : 18), crit: !!crit, life: crit ? .85 : .68, maxLife: crit ? .85 : .68, italic: true });
}
function showFloatText(x, y, text, color, size, crit) { addText(x, y, text, color, size || 20, !!crit); }

function spawnSparks(x, y, color, count, speed, o) {
  o = o || {};
  for (let i = 0; i < count; i++) {
    const a = o.angle != null ? o.angle + rand(-(o.arc || .5), o.arc || .5) : rand(0, TAU);
    const sp = speed * rand(.45, 1.25);
    addParticle({
      type: 'spark', layer: 'front', x: x + rand(-4, 4), y: y + rand(-4, 4),
      vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color: Math.random() < .28 ? '#ffffff' : color,
      size: rand(1.3, 2.9), len: rand(8, 22), life: rand(.16, .42), drag: 2.8
    });
  }
}
function spawnBurst(x, y, o) {
  o = o || {};
  const color = o.color || '#00f0ff', acc = o.accent || '#ffffff';
  if (o.ring) {
    addParticle({ type: 'ring', layer: 'back', x, y, r0: o.r0 || 6, r1: o.r1 || 62, color, width: o.width || 5, life: o.ringLife || .32, blur: 14, inner: true });
  }
  if (o.impact) {
    addParticle({ type: 'impact', layer: 'front', x, y, color: acc, size: o.impact, points: o.points || 6, rot: rand(0, TAU), life: .22, alpha: 1 });
  }
  if (o.glow !== 0) {
    addParticle({ type: 'glow', layer: 'front', x, y, color, size: o.glow || 22, life: o.glowLife || .3, alpha: .8 });
  }
  if (o.sparks !== 0) spawnSparks(x, y, color, o.sparks == null ? 8 : o.sparks, o.speed || 220, o);
  if (o.debris) {
    for (let i = 0; i < o.debris; i++) {
      const a = rand(0, TAU), sp = rand(90, 300);
      addParticle({ type: 'debris', layer: 'back', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, rot: rand(0, TAU), vr: rand(-9, 9), color: Math.random() < .4 ? acc : color, size: rand(2.5, 5.5), life: rand(.32, .62), drag: 2.2 });
    }
  }
}
function spawnSlash(x, y, angle, r, o) {
  o = o || {};
  addParticle({ type: 'slash', layer: 'front', x, y, angle, r: r || 120, width: o.width || 22, arc: o.arc || 1.6, sweep: o.sweep || .35, dir: o.dir || (Math.random() < .5 ? 1 : -1), color: o.color || '#00f0ff', life: o.life || .24 });
}
function spawnRing(x, y, r0, r1, color, width, life, layer) {
  addParticle({ type: 'ring', layer: layer || 'back', x, y, r0, r1, color, width: width || 5, life: life || .34, blur: 16, inner: true });
}
function addHype(amount) {
  if (!p || !G.stats || p.overdrive > 0) return;
  p.hype = clamp(p.hype + amount * G.stats.hypeMul, 0, 100);
  if (p.hype >= 100 && !p._hypeReadySeen) {
    p._hypeReadySeen = true;
    showFloatText(p.x, p.y - 44, 'OVERDRIVE READY [E]', '#ffd700', 18, true);
    audio.select();
  }
  if (p.hype < 96) p._hypeReadySeen = false;
}

/* ------------------------------------------------------------
   Player
   ------------------------------------------------------------ */
function healPlayer(amount, silent) {
  if (!p || amount <= 0) return;
  const before = p.hp;
  p.hp = Math.min(p.maxHp, p.hp + amount);
  if (!silent && p.hp > before) addText(p.x, p.y - 24, '+' + Math.round(p.hp - before), '#57ff9a', 15);
}

function damagePlayer(amount, source) {
  if (!p || G.state !== 'playing') return 'immune';
  if (p.invuln > 0 || p.dashT > 0) return 'immune';
  if (G.clearTimer > 0) return 'immune';
  const s = G.stats;
  // Future Devil dodge
  if (s.futureSight && Math.random() < Math.min(.65, .30 * s.futureSight)) {
    p.invuln = Math.max(p.invuln, .18);
    addText(p.x, p.y - 30, 'DODGE', '#ff9bf0', 17, true);
    audio.dodge();
    spawnBurst(p.x, p.y, { color: '#ff39c6', sparks: 5, glow: 16, ring: true, ringLife: .22 });
    return 'dodged';
  }
  // Reactive barrier
  if (p.barrier > 0) {
    p.barrier--; p.barrierCd = s.barrierCd; p.invuln = Math.max(p.invuln, .4);
    addText(p.x, p.y - 34, 'BARRIER', '#00f0ff', 17, true);
    audio.shieldBlock();
    spawnRing(p.x, p.y, 20, 70, '#00f0ff', 6, .32); spawnSparks(p.x, p.y, '#00f0ff', 10, 240);
    addShake(5);
    return 'blocked';
  }
  if (p.overdrive > 0) amount *= .62;
  let dmg = Math.max(1, amount - s.armor);
  dmg = Math.round(dmg * 10) / 10;
  p.hp -= dmg;
  run.dmgTaken += dmg;
  p.invuln = .55; p.hurtFlash = .32; p.timeSinceHit = 0;
  G.fx.chroma = Math.max(G.fx.chroma, .75);
  addShake(9);
  audio.hurt();
  addText(p.x, p.y - 38, '-' + Math.round(dmg), '#ff4d6d', 20, true);
  spawnSparks(p.x, p.y, '#ff1e56', 12, 250);
  // Zenkai trigger
  if (p.hp > 0 && s.zenkai > 0 && !run.zenkaiWaveUsed && p.hp / p.maxHp < .3) {
    run.zenkaiWaveUsed = true;
    run.zenkaiStacks = Math.min(5, (run.zenkaiStacks || 0) + 1);
    s.zenkaiStacks = run.zenkaiStacks;
    showFloatText(p.x, p.y - 52, 'ZENKAI BOOST ×' + run.zenkaiStacks, '#9dff3c', 20, true);
    toast(`<b>ZENKAI BOOST</b> // +15% DAMAGE & SPEED PERMANENTLY (STACK ${run.zenkaiStacks})`, '#9dff3c');
    spawnRing(p.x, p.y, 10, 120, '#9dff3c', 6, .45);
    audio.levelUp();
    addFlash(.4, .045);
  }
  // Undying Will
  if (p.hp <= 0) {
    if (s.immortal > 0 && !p.immortalUsed) {
      p.immortalUsed = true;
      p.hp = Math.ceil(p.maxHp * .4);
      p.invuln = 2.0; p.hurtFlash = .1;
      G.fx.odFlash = .8; addFlash(.2, .06, .5); addHitstop(.1);
      audio.bossPhase();
      announce({ kicker: 'ICONIC PROTOCOL // UNDYING WILL', title: 'NOT YET', sub: 'LETHAL BLOW DENIED // PURGING SHOCKWAVE', color: '#ffd700', dur: 1.7, cls: 'phase' });
      explodeAt(p.x, p.y, 250 * s.aoeMul, 45 * s.damageMul, '#ffd700', { knockback: 380, crit: true });
      addShake(20);
    } else {
      p.hp = 0;
      gameOver(source);
      return 'dead';
    }
  }
  p.hpGhost = Math.max(p.hpGhost, p.hp);
  return 'hit';
}

function tryToggleSand() {
  if (G.state !== 'playing' || !p) return;
  if (p.sandoOn) {
    p.sandoOn = false;
    audio.sandEnd();
    return;
  }
  if (p.freeSand > 0) { addText(p.x, p.y - 30, 'AUTO-SAND ACTIVE', '#00f0ff', 14); return; }
  if (p.sando < 12 || p.overheated > 0.4) { audio.error(); showFloatText(p.x, p.y - 30, 'SAND DEPLETED', '#7896b8', 14); return; }
  p.sandoOn = true;
  p._hypeReadySeen = p._hypeReadySeen;
  audio.ensure(); audio.sandStart();
  G.fx.sandFlash = .42; G.fx.chroma = Math.max(G.fx.chroma, .5);
  spawnRing(p.x, p.y, 14, 84, '#00f0ff', 5, .3);
}

function tryDash() {
  if (G.state !== 'playing' || !p) return;
  if (p.dashCd > 0 || p.overheated > 0.35) return;
  const s = G.stats, cls = CLASSES[run.classId];
  let ix = (G.keys.d || G.keys.arrowright ? 1 : 0) - (G.keys.a || G.keys.arrowleft ? 1 : 0) + G.touch.x;
  let iy = (G.keys.s || G.keys.arrowdown ? 1 : 0) - (G.keys.w || G.keys.arrowup ? 1 : 0) + G.touch.y;
  let a;
  if (Math.abs(ix) + Math.abs(iy) > .2) a = Math.atan2(iy, ix); else a = p.angle;
  if (!G.autoAim && (Math.abs(ix) + Math.abs(iy) <= .2)) a = p.angle;
  const sp = 1320 * s.dashDistMul;
  p.dashVx = Math.cos(a) * sp; p.dashVy = Math.sin(a) * sp;
  p.dashT = .16; p.dashCd = 1.55 * s.dashCdMul; p.invuln = Math.max(p.invuln, .3);
  audio.dash();
  spawnBurst(p.x, p.y, { color: cls.color, accent: cls.accent, sparks: 10, glow: 18, ring: true, r0: 8, r1: 46, ringLife: .24, angle: a + Math.PI, arc: .9 });
  // afterimage protocol
  if (s.afterimage > 0) {
    const ax = p.x, ay = p.y, dmg = 26 * s.damageMul * (1 + .25 * (s.afterimage - 1)) * (1 + run.zenkaiStacks * .15);
    G.timers.push({ t: .09, fn: () => explodeAt(ax, ay, 82 * s.aoeMul * (1 + .1 * (s.afterimage - 1)), dmg, '#ff39c6', { crit: true, knockback: 180 }) });
  }
  // Mini-Sandevistan
  if (s.miniSand > 0 && p.miniSandCd <= 0) {
    p.miniSandCd = 5; p.freeSand = Math.max(p.freeSand, .85);
    G.fx.sandFlash = Math.max(G.fx.sandFlash, .28);
    audio.overclock();
  }
  // Kereznikov Reflexes
  if (s.kereznikov > 0 && p.kereznikovCd <= 0 && threatNearby()) {
    p.kereznikovCd = 5; p.freeSand = Math.max(p.freeSand, 1.5);
    G.fx.sandFlash = Math.max(G.fx.sandFlash, .35);
    showFloatText(p.x, p.y - 42, 'KEREZNIKOV!', '#00f0ff', 18, true);
    toast('<b>KEREZNIKOV REFLEXES</b> // FREE SANDEVISTAN TRIGGERED', '#00f0ff');
    audio.overclock();
  }
}

function threatNearby() {
  const near = (x, y, d) => Math.hypot(x - p.x, y - p.y) < d;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    if (near(e.x, e.y, 190) && (e.state === 'charge' || e.state === 'dash' || e.state === 'melee' || e.state === 'aim') && e.windup > 0 && e.windup < .75) return true;
  }
  for (const b of G.bullets) if (near(b.x, b.y, 140)) return true;
  if (G.boss && !G.boss.dead && G.boss.action && G.boss.action.phase === 'windup' && near(G.boss.x, G.boss.y, 320)) return true;
  return false;
}

function tryOverdrive() {
  if (G.state !== 'playing' || !p) return;
  if (p.overdrive > 0) { showFloatText(p.x, p.y - 36, 'OVERDRIVE ACTIVE', '#ffd700', 15); return; }
  if (p.hype < 100) {
    audio.error();
    showFloatText(p.x, p.y - 34, 'HYPE ' + Math.floor(p.hype) + '%', '#ffd700', 14);
    return;
  }
  const s = G.stats, cls = CLASSES[run.classId];
  const dur = 10 + 4 * s.ssPot;
  p.overdrive = dur; p.odMax = dur; p.hype = 0; p._hypeReadySeen = false;
  p.invuln = Math.max(p.invuln, .9); p.heat = Math.min(p.heat, 35);
  if (s.ssPot > 0) healPlayer(Math.ceil(p.maxHp * .25), true);
  const rad = 240 * (1 + .4 * s.ssPot) * s.aoeMul;
  explodeAt(p.x, p.y, rad, 46 * s.damageMul, '#ffd700', { crit: true, knockback: 420, shake: 22 });
  G.fx.odFlash = 1; addFlash(.25, .06, .55); addHitstop(.1); G.fx.slowmo = Math.max(G.fx.slowmo, .22);
  addShake(22);
  audio.overdrive();
  announce({
    kicker: run.classId === 'kiwarrior' ? 'SUPER SAIYAN PROTOCOL // GOLDEN HOUR' : 'LIMITER RELEASED // HYPE OVERFLOW',
    title: 'OVERDRIVE', sub: `${cls.name} // +50% ATTACK SPEED · +50% DAMAGE · ${dur.toFixed(0)}s`, color: '#ffd700', dur: 1.7, cls: 'overdrive'
  });
  spawnBurst(p.x, p.y, { color: '#ffd700', accent: '#ffffff', ring: true, r0: 20, r1: rad, ringLife: .5, sparks: 26, speed: 420, glow: 50, glowLife: .5 });
}

function updatePlayer(dt, worldScale) {
  const s = G.stats, cls = CLASSES[run.classId];
  // timers
  if (p.invuln > 0) p.invuln -= dt;
  if (p.hurtFlash > 0) p.hurtFlash -= dt;
  if (p.dashCd > 0) p.dashCd -= dt;
  if (p.miniSandCd > 0) p.miniSandCd -= dt;
  if (p.kereznikovCd > 0) p.kereznikovCd -= dt;
  if (p.freeSand > 0) p.freeSand = Math.max(0, p.freeSand - dt);
  if (p.overheated > 0) { p.overheated -= dt; if (p.overheated <= 0) { p.overheated = 0; showFloatText(p.x, p.y - 34, 'COOLED', '#7df9ff', 14); } }
  p.timeSinceHit += dt;
  run.time += dt;

  // barrier
  if (s.barrier > 0) {
    if (p.barrier <= 0) {
      p.barrierCd -= dt;
      if (p.barrierCd <= 0) {
        p.barrier = 1; p.barrierCd = s.barrierCd;
        spawnRing(p.x, p.y, 16, 52, '#00f0ff', 4, .3);
        addText(p.x, p.y - 36, 'BARRIER ONLINE', '#00f0ff', 13);
        audio.shieldBlock();
      }
    }
  } else p.barrier = 0;

  // Sandevistan state
  const wasSand = p.isSand;
  p.isSand = (p.sandoOn && p.sando > 0) || p.freeSand > 0;
  if (p.isSand) {
    if (p.freeSand > 0) {
      // free sandevistan doesn't drain the meter
      if (!p.sandoOn) p.sando = p.sando;
    } else {
      p.sando -= 22 * s.sandoDrain * dt;
      if (p.sando <= 0) { p.sando = 0; p.sandoOn = false; audio.sandEnd(); }
    }
  } else {
    p.sando = Math.min(100, p.sando + 9 * s.sandoRegen * dt);
  }
  if (wasSand && !p.isSand && p.sandoOn) { p.sandoOn = false; }

  // Overdrive timer + heat
  if (p.overdrive > 0) {
    p.overdrive -= dt;
    p.heat += 19 * dt;
    if (p.heat >= 100) {
      p.heat = 0; p.overheated = 1.7;
      const rad = 235 * s.aoeMul;
      explodeAt(p.x, p.y, rad, 52 * s.damageMul, '#ff7a18', { crit: true, knockback: 360, shake: 18 });
      G.fx.odFlash = Math.max(G.fx.odFlash, .55); addFlash(.1, .05, .3); addShake(18); addHitstop(.05);
      addShake(16);
      audio.explode();
      toast('<b>HEAT OVERLOAD</b> // OVERCLOCK MELTDOWN — COOLING DOWN', '#ff7a18');
      showFloatText(p.x, p.y - 46, 'MELTDOWN!', '#ff7a18', 24, true);
    }
    if (p.overdrive <= 0) {
      p.overdrive = 0; p.hype = 0;
      showFloatText(p.x, p.y - 36, 'OVERDRIVE ENDED', '#ffd6a0', 15);
      audio.sandEnd();
    }
  } else {
    p.heat = Math.max(0, p.heat - 16 * dt);
  }

  // regen
  if (s.regen > 0 && p.hp < p.maxHp && p.hp > 0) p.hp = Math.min(p.maxHp, p.hp + s.regen * dt);
  if (p.hpGhost > p.hp) p.hpGhost = Math.max(p.hp, p.hpGhost - Math.max(20, (p.hpGhost - p.hp) * 2.4) * dt);

  // movement input
  let ix = (G.keys.d || G.keys.arrowright ? 1 : 0) - (G.keys.a || G.keys.arrowleft ? 1 : 0) + G.touch.x;
  let iy = (G.keys.s || G.keys.arrowdown ? 1 : 0) - (G.keys.w || G.keys.arrowup ? 1 : 0) + G.touch.y;
  const il = Math.hypot(ix, iy);
  if (il > 1) { ix /= il; iy /= il; }
  p.moving = il > .12;
  G.keysList = G.keysList || [];
  if (p.dashT > 0) {
    p.dashT -= dt;
    p.x += p.dashVx * dt; p.y += p.dashVy * dt;
    p.trailAcc += dt;
    if (p.trailAcc > .025) {
      p.trailAcc = 0;
      G.trail.push({ x: p.x, y: p.y, angle: p.angle, life: .22, maxLife: .22, color: p.isSand ? '#00f0ff' : cls.color, classId: run.classId, scale: 1, time: G.time });
    }
  } else {
    let speed = 286 * s.moveMul;
    if (p.isSand) speed *= 1.35;
    if (p.overdrive > 0) speed *= 1.15;
    if (p.overheated > 0) speed *= .78;
    let charging = false;
    for (const w of run.weapons) if (w.charging) { charging = true; break; }
    if (charging) speed *= .55;
    p.vx = ix * speed; p.vy = iy * speed;
    p.x += p.vx * dt; p.y += p.vy * dt;
    if (p.moving && p.isSand) {
      p.trailAcc += dt;
      if (p.trailAcc > .045) {
        p.trailAcc = 0;
        G.trail.push({ x: p.x, y: p.y, angle: p.angle, life: .28, maxLife: .28, color: '#00f0ff', classId: run.classId, scale: .96, time: G.time });
      }
    }
  }

  // clamp to arena
  const pad = 24;
  p.x = clamp(p.x, G.arena.x + pad, G.arena.x + G.arena.w - pad);
  p.y = clamp(p.y, G.arena.y + pad, G.arena.y + G.arena.h - pad);

  // facing / aim
  updateMouseWorld();
  let target = pickTarget(99999);
  if (G.autoAim) {
    if (target) p.angle = Math.atan2(target.y - p.y, target.x - p.x);
    else if (p.moving) p.angle = Math.atan2(iy, ix);
  } else {
    p.angle = Math.atan2(G.mouse.wy - p.y, G.mouse.wx - p.x);
  }

  // trail aging
  for (const t of G.trail) t.life -= dt;
  if (G.trail.length && G.trail[0].life <= 0) G.trail = G.trail.filter(t => t.life > 0);
}

/* ------------------------------------------------------------
   Targets, crits, damage numbers, DPS tracking
   ------------------------------------------------------------ */
function pickTarget(maxDist) {
  let best = null, bd = maxDist == null ? 1e9 : maxDist;
  for (const e of G.enemies) {
    if (e.dead || e.spawnT > 0) continue;
    const d = Math.hypot(e.x - p.x, e.y - p.y) - e.radius * .5;
    if (d < bd) { bd = d; best = e; }
  }
  const b = G.boss;
  if (b && !b.dead && b.introTimer <= 0) {
    const d = Math.hypot(b.x - p.x, b.y - p.y) - b.radius * .5;
    if (d < bd) { bd = d; best = b; }
  }
  return best;
}

function recordDamage(d) {
  G.damageAcc = (G.damageAcc || 0) + d;
  G.runDamageAcc = (G.runDamageAcc || 0) + d;
  run.damage += d;
  G.dmgWindow.push({ t: G.time, d });
  if (G.dmgWindow.length > 900) G.dmgWindow.splice(0, 200);
}

function hitTarget(t, dmg, opts) {
  if (!t || t.dead) return false;
  opts = opts || {};
  if (t.isBoss) { hitBoss(t, dmg, opts); return true; }
  if (t.spawnT > 0) return false;
  const s = G.stats;
  let crit = false;
  if (!opts.noCrit && opts.crit !== false) {
    let cc = s.crit + (opts.critBonus || 0);
    if (p && p.heat >= 70) cc += .30;
    if (opts.crit) cc = 1;
    crit = Math.random() < cc;
  }
  let amount = dmg;
  if (crit) amount *= s.critDmg + (opts.critDmgBonus || 0);
  // Aegis frontal shield
  if (t.kind === 'aegis' && t.shieldBroken <= 0 && t.shieldHp > 0) {
    let shielded = true;
    if (opts.breakShield) shielded = false;
    else if (opts.fromX != null) {
      const toSrc = Math.atan2(opts.fromY - t.y, opts.fromX - t.x);
      if (angDiff(toSrc, t.angle) > 1.35) shielded = false; // flanked / behind
    }
    if (shielded) {
      const sd = amount * (opts.breakShield ? 2.2 : .55);
      t.shieldHp -= sd; t.shieldFlash = .15;
      amount *= .18;
      if (t.shieldHp <= 0) breakAegisShield(t);
    } else if (opts.breakShield) {
      t.shieldHp -= amount * 2.2; t.shieldFlash = .15;
      if (t.shieldHp <= 0) breakAegisShield(t);
    }
  }
  amount = Math.max(1, amount);
  t.hp -= amount;
  t.hitFlash = .12;
  recordDamage(amount);
  if (!opts.silent) {
    if (!opts.noText) addText(t.x, t.y - t.radius - 8, Math.round(amount), crit ? '#ffe45c' : (opts.color || '#ffffff'), crit ? 28 : 18, crit);
    if (crit) { audio.crit(); addShake(2.5); } else audio.hit();
    addParticle({ type: 'impact', layer: 'front', x: t.x + rand(-6, 6), y: t.y + rand(-8, 4), color: crit ? '#fff2a8' : (opts.color || '#ffffff'), size: crit ? 30 : 18, points: crit ? 7 : 5, rot: rand(0, TAU), life: .2 });
    spawnSparks(t.x, t.y, opts.color || '#9fe8ff', crit ? 7 : 3, crit ? 280 : 170);
  }
  // status effects
  if (opts.burn) {
    const b = opts.burn;
    if (!t.burn || t.burn.dps <= b.dps) t.burn = { t: b.t, dps: b.dps, tick: t.burn ? t.burn.tick : 0 };
    else t.burn.t = Math.max(t.burn.t, b.t);
  }
  if (opts.bleed) {
    const b = opts.bleed;
    if (!t.bleed || t.bleed.dps <= b.dps) t.bleed = { t: b.t, dps: b.dps, tick: t.bleed ? t.bleed.tick : 0 };
    else t.bleed.t = Math.max(t.bleed.t, b.t);
  }
  // knockback
  if (opts.knockback) {
    const kb = opts.knockback * s.knockbackMul / (t.elite ? 1.6 : 1);
    let a; if (opts.fromX != null) a = Math.atan2(t.y - opts.fromY, t.x - opts.fromX); else a = Math.atan2(t.y - p.y, t.x - p.x);
    t.kx = (t.kx || 0) + Math.cos(a) * kb; t.ky = (t.ky || 0) + Math.sin(a) * kb;
  }
  // flow state / crit hype
  if (crit && s.flowState > 0) addHype(1.5 * s.flowState);
  else addHype(.35);
  if (t.hp <= 0) killEnemy(t, opts);
  return true;
}

function hitBoss(b, dmg, opts) {
  if (b.dead || b.introTimer > 0) return false;
  if (b.invuln > 0) {
    if (!opts.silent && Math.random() < .18) addText(b.x + rand(-30, 30), b.y - b.radius - 10, 'IMMUNE', '#9db3d8', 15);
    return false;
  }
  const s = G.stats;
  let crit = false;
  if (!opts.noCrit && opts.crit !== false) { crit = !!opts.crit || Math.random() < s.crit + (opts.critBonus || 0) + (p && p.heat >= 70 ? .30 : 0); }
  let amount = dmg;
  if (crit) amount *= s.critDmg + (opts.critDmgBonus || 0);
  amount = Math.max(1, amount);
  b.hp -= amount; b.hitFlash = .1;
  recordDamage(amount);
  if (!opts.silent) {
    if (!opts.noText) addText(b.x + rand(-36, 36), b.y - b.radius * .55, Math.round(amount), crit ? '#ffe45c' : (opts.color || '#ffffff'), crit ? 31 : 20, crit);
    if (crit) { audio.crit(); addShake(3); } else audio.hit();
    addParticle({ type: 'impact', layer: 'front', x: b.x + rand(-b.radius * .6, b.radius * .6), y: b.y + rand(-b.radius * .4, b.radius * .4), color: crit ? '#fff2a8' : (opts.color || '#fff'), size: crit ? 36 : 22, points: crit ? 8 : 5, rot: rand(0, TAU), life: .22 });
    spawnSparks(b.x + rand(-20, 20), b.y + rand(-20, 20), opts.color || '#ffd700', crit ? 8 : 4, crit ? 300 : 180);
  }
  if (opts.knockback) addShake(1.5);
  if (crit && s.flowState > 0) addHype(1.5 * s.flowState); else addHype(.35);
  if (b.hp <= 0) { b.hp = 0; killBoss(b); }
  return true;
}

/* iterate all live targets */
function forEachTarget(cb) {
  for (let i = 0; i < G.enemies.length; i++) { const e = G.enemies[i]; if (!e.dead && e.spawnT <= 0) cb(e); }
  const b = G.boss;
  if (b && !b.dead && b.introTimer <= 0) cb(b);
}

function inArc(ox, oy, ang, halfArc, radius, t) {
  const dx = t.x - ox, dy = t.y - oy, d = Math.hypot(dx, dy);
  if (d > radius + t.radius) return false;
  if (d < t.radius + 12) return true;
  const da = angDiff(Math.atan2(dy, dx), ang);
  return da <= halfArc + Math.asin(Math.min(1, t.radius / Math.max(1, d)));
}

function hitArc(ox, oy, ang, radius, halfArc, dmg, opts) {
  opts = opts || {};
  let hits = 0;
  forEachTarget(t => {
    if (inArc(ox, oy, ang, halfArc, radius, t)) {
      if (hitTarget(t, dmg, Object.assign({ fromX: ox, fromY: oy }, opts))) hits++;
    }
  });
  return hits;
}

function hitCircle(x, y, radius, dmg, opts) {
  opts = opts || {};
  let hits = 0;
  forEachTarget(t => {
    if (Math.hypot(t.x - x, t.y - y) <= radius + t.radius) {
      if (hitTarget(t, dmg, Object.assign({ fromX: x, fromY: y }, opts))) hits++;
    }
  });
  return hits;
}

function hitLine(x, y, ang, length, width, dmg, opts) {
  opts = opts || {};
  const cx = Math.cos(ang), cy = Math.sin(ang), ex = x + cx * length, ey = y + cy * length;
  let hits = 0;
  forEachTarget(t => {
    const px = t.x - x, py = t.y - y;
    const proj = px * cx + py * cy;
    if (proj < -t.radius || proj > length + t.radius) return;
    const perp = Math.abs(px * (-cy) + py * cx);
    if (perp > width * .5 + t.radius) return;
    const nearX = x + cx * clamp(proj, 0, length), nearY = y + cy * clamp(proj, 0, length);
    if (hitTarget(t, dmg, Object.assign({ fromX: nearX, fromY: nearY }, opts))) hits++;
  });
  return hits;
}

function explodeAt(x, y, radius, dmg, color, opts) {
  opts = opts || {};
  spawnBurst(x, y, { color, accent: '#ffffff', ring: true, r0: 12, r1: radius, ringLife: .4, width: 7, sparks: 20, speed: 340, glow: 36, glowLife: .35, impact: opts.impact });
  addShake(opts.shake == null ? 7 : opts.shake);
  const hits = hitCircle(x, y, radius, dmg, Object.assign({ color, fromX: x, fromY: y, critBonus: .05 }, opts));
  if (hits > 0 && opts.flash !== false) { audio.explode(); }
  return hits;
}

/* ------------------------------------------------------------
   Weapons
   ------------------------------------------------------------ */
const WD = { mantis: 25, chainsaws: 7.5, ripcord: 22, punches: 13, incinerate: 6.5, kamehameha: 62, kiblast: 22, kiblastvolley: 11, monowire: 19, funnels: 18 };

function dmgMulFor(kind) {
  const s = G.stats;
  let m = s.damageMul * (1 + .15 * run.zenkaiStacks) * (1 + s.scalingPerKill * run.kills);
  if (s.limiter) m *= 1 + Math.min(1, p.timeSinceHit * .04);
  if (p.overdrive > 0) m *= 1.5;
  if (kind === 'melee') m *= s.meleeMul;
  else if (kind === 'ranged') m *= s.rangedMul;
  else if (kind === 'beam') m *= s.beamMul;
  else if (kind === 'burn') m *= s.beamMul;
  return m;
}

function setBeam(id, o) {
  let b = G.beams.find(x => x.id === id);
  if (!b) {
    b = { id };
    G.beams.push(b);
  }
  Object.assign(b, o);
  if (o.angle != null) b.angle = o.angle;
  return b;
}
function clearBeam(id) { G.beams = G.beams.filter(b => b.id !== id); }

function updateDrones(dt) {
  let total = 0;
  for (const w of run.weapons) if (w.id === 'funnels') total += (w.tier + 1 + G.stats.choppingIron);
  total = Math.min(12, total);
  while (G.drones.length < total) G.drones.push({ i: G.drones.length, x: p.x, y: p.y, angle: 0 });
  while (G.drones.length > total) { const d = G.drones.pop(); clearBeam('fun' + d.i); }
  const n = Math.max(1, G.drones.length);
  for (let i = 0; i < G.drones.length; i++) {
    const d = G.drones[i]; d.i = i;
    const a = G.time * 2.1 + i * TAU / n;
    const targetX = p.x + Math.cos(a) * (70 + (i % 3) * 5), targetY = p.y + Math.sin(a) * (52 + (i % 2) * 6) - 3;
    d.x = lerp(d.x, targetX, Math.min(1, dt * 14)); d.y = lerp(d.y, targetY, Math.min(1, dt * 14));
    d.angle = a + Math.PI / 2;
  }
}

function updateWeapons(dt) {
  updateDrones(dt);
  let chainsawHot = 0, beamLevel = 0;
  for (const w of run.weapons) {
    const def = WEAPONS[w.id];
    w.pulse = Math.max(0, w.pulse - dt * 4);
    if (w.id === 'chainsaws') w.hot = Math.max(0, w.hot - dt * 2.2);

    if (w.id === 'kamehameha') {
      if (w.beamT > 0) {
        w.beamT -= dt; w.beamTick -= dt;
        const bx = p.x + Math.cos(w.beamAngle) * 20, by = p.y + Math.sin(w.beamAngle) * 20;
        const bw = 34 + (w.tier - 1) * 9;
        setBeam('kame', { x: bx, y: by, angle: w.beamAngle, length: def.range, width: bw, color: def.color, accent: def.accent, ttl: .13, fade: .14, speed: 2.4 });
        beamLevel = Math.max(beamLevel, .055 + .012 * w.tier);
        if (w.beamTick <= 0) {
          w.beamTick = .09;
          const tm = TIER_MULT[w.tier - 1];
          const dmg = WD.kamehameha * tm * dmgMulFor('beam');
          hitLine(p.x, p.y, w.beamAngle, def.range, bw + 18, dmg, { color: def.color, beam: true, breakShield: true, critBonus: .05, knockback: 55 });
          // beam edge sparks
          for (let k = 0; k < 3; k++) {
            const dd = rand(60, def.range * .9), off = rand(-bw, bw) * .5;
            spawnSparks(p.x + Math.cos(w.beamAngle) * dd - Math.sin(w.beamAngle) * off, p.y + Math.sin(w.beamAngle) * dd + Math.cos(w.beamAngle) * off, k % 2 ? '#ffffff' : def.accent, 2, 240, { angle: w.beamAngle + Math.PI, arc: 1.1 });
          }
          addShake(2.2);
        }
        if (w.beamT <= 0) { clearBeam('kame'); w.beamT = 0; }
      }
      if (w.charging) {
        w.chargeT -= dt;
        const cxm = p.x + Math.cos(w.aimAngle) * 26, cym = p.y + Math.sin(w.aimAngle) * 26;
        if (Math.random() < dt * 80) {
          const a = rand(0, TAU), rr = rand(28, 70);
          addParticle({ type: 'glow', layer: 'front', x: cxm + Math.cos(a) * rr, y: cym + Math.sin(a) * rr, vx: -Math.cos(a) * rr * 3, vy: -Math.sin(a) * rr * 3, color: Math.random() < .4 ? '#ffe680' : def.color, size: rand(5, 10), life: .26, alpha: .9 });
        }
        if (Math.random() < dt * 30) addParticle({ type: 'ring', layer: 'back', x: cxm, y: cym, r0: 44, r1: 6, color: def.color, width: 3, life: .25, blur: 12 });
        beamLevel = Math.max(beamLevel, .022);
        if (w.chargeT <= 0) {
          w.charging = false; w.beamT = .54; w.beamTick = 0; w.beamAngle = w.aimAngle;
          w.cd = def.cooldown * TIER_CD[w.tier - 1];
          w.pulse = 1; w.hot = .5;
          audio.kameFire(); addFlash(w.beamAngle, .055, .5); addShake(13); addHitstop(.045); G.fx.slowmo = Math.max(G.fx.slowmo, .07);
          spawnBurst(cxm, cym, { color: def.color, accent: def.accent, ring: true, r0: 10, r1: 110, width: 8, ringLife: .34, sparks: 22, speed: 420, glow: 55, glowLife: .3, impact: 46 });
          showFloatText(p.x, p.y - 48, 'KAMEHAMEHA!', def.accent, 18, true);
        }
        continue;
      }
      if (w.beamT > 0) continue;
    }

    let speed = G.stats.attackSpeedMul;
    if (p.isSand) speed *= 1.3;
    if (p.overdrive > 0) speed *= 1.5;
    if (p.overheated > 0) speed *= .55;
    if (p.heat >= 70) speed *= 1.3;
    if (G.stats.crimsonEngine > 0 && p.hp / p.maxHp < .5) speed *= 1 + .3 * G.stats.crimsonEngine;
    if (def.type === 'ranged') speed *= G.stats.rangedSpeedMul;
    w.cd -= dt * speed;
    if (w.cd > 0) continue;

    const tr = pickTarget(def.range + (def.type === 'melee' ? 46 : 20));
    if (!tr) { w.cd = 0; continue; }
    const fireAng = G.autoAim ? Math.atan2(tr.y - p.y, tr.x - p.x) : p.angle;
    w.cd = def.cooldown * TIER_CD[w.tier - 1];
    fireWeapon(w, def, tr, fireAng);
  }
  // chainsaw engine loop
  for (const w of run.weapons) if (w.id === 'chainsaws' && w.hot > 0) chainsawHot = Math.max(chainsawHot, .035 + .012 * w.tier);
  setLoopVal('chainsaw', chainsawHot, 2);
  setLoopVal('beam', beamLevel, 3);
}

function setLoopVal(name, val, extra) {
  const cur = G.loopVals[name] || 0;
  if (Math.abs(cur - val) > .003 || (val > 0 && Math.random() < .05)) {
    G.loopVals[name] = val;
    audio.setLoop(name, val, extra);
  }
}

function fireWeapon(w, def, target, ang) {
  const s = G.stats, tm = TIER_MULT[w.tier - 1], id = w.id;
  w.pulse = 1;
  switch (id) {
    case 'mantis': {
      const dmg = WD.mantis * tm * dmgMulFor('melee');
      const range = def.range + (w.tier - 1) * 8;
      const opts = { color: def.color, accent: def.accent, critBonus: .1 + s.meleeCritBonus, knockback: 150, melee: true, close: true };
      hitArc(p.x, p.y, ang, range, .95, dmg, opts);
      spawnSlash(p.x, p.y, ang - .5, range * .9, { color: def.color, width: 24, arc: 1.7, sweep: .5, dir: 1, life: .22 });
      spawnSlash(p.x, p.y, ang + .45, range * .82, { color: def.accent, width: 14, arc: 1.35, sweep: .45, dir: -1, life: .2 });
      audio.slash();
      G.timers.push({ t: .085, fn: () => { if (G.state !== 'playing' && G.state !== 'intermission') return; hitArc(p.x, p.y, ang, range, .9, dmg * .9, opts); spawnSlash(p.x, p.y, ang, range * .86, { color: '#ffffff', width: 9, arc: 1.75, sweep: .5, dir: 1, life: .18 }); } });
      break;
    }
    case 'chainsaws': {
      w.hot = .24;
      const dmg = WD.chainsaws * tm * dmgMulFor('melee');
      const range = def.range + (w.tier - 1) * 6;
      hitArc(p.x, p.y, ang, range, .82, dmg, { color: def.color, accent: def.accent, critBonus: .04, knockback: 40, melee: true, close: true });
      spawnSlash(p.x, p.y, ang + rand(-.2, .2), range * .8, { color: Math.random() < .5 ? def.color : def.accent, width: 16, arc: 1.45, sweep: .4, dir: Math.random() < .5 ? 1 : -1, life: .16 });
      if (Math.random() < .6) spawnSparks(p.x + Math.cos(ang) * rand(40, range), p.y + Math.sin(ang) * rand(40, range), def.accent, 2, 170, { angle: ang, arc: .9 });
      audio.slash();
      break;
    }
    case 'ripcord': {
      const dmg = WD.ripcord * tm * dmgMulFor('melee');
      const cx = Math.cos(ang), cy = Math.sin(ang);
      forEachTarget(t => {
        const px = t.x - p.x, py = t.y - p.y, proj = px * cx + py * cy;
        if (proj < -t.radius || proj > def.range + t.radius) return;
        const perp = Math.abs(px * (-cy) + py * cx);
        if (perp > 26 + t.radius) return;
        if (!t.isBoss) {
          const d = Math.hypot(px, py) || 1, pull = Math.min(72, d * .32);
          t.x += (px / d) * -pull; t.y += (py / d) * -pull;
        }
        hitTarget(t, dmg, { color: def.color, melee: true, critBonus: .05, knockback: 0, fromX: p.x, fromY: p.y });
        addParticle({ type: 'ring', layer: 'back', x: t.x, y: t.y, r0: 30, r1: 8, color: def.accent, width: 3, life: .22, blur: 10 });
      });
      G.saws.push({ x: p.x + cx * 20, y: p.y + cy * 20, angle: ang, spin: 0, life: .32, maxLife: .32, dist: 0, color: def.color, accent: def.accent, tier: w.tier });
      const p0x = p.x, p0y = p.y;
      G.timers.push({ t: .3, fn: () => {
        if (!p) return;
        const radius = 148 * s.aoeMul * (1 + .08 * (w.tier - 1));
        explodeAt(p.x, p.y, radius, WD.ripcord * tm * dmgMulFor('melee') * 1.2, def.accent, { melee: true, close: true, knockback: 300, critBonus: .05, shake: 8 });
        spawnRing(p.x, p.y, 14, radius, def.color, 6, .36);
        audio.explode();
      } });
      audio.slash();
      break;
    }
    case 'punches': {
      w.punchCount = (w.punchCount || 0) + 1;
      const dmgBase = WD.punches * tm * dmgMulFor('melee');
      if (w.punchCount % 5 === 0) {
        const radius = 255 * s.aoeMul;
        audio.serious();
        addFlash(ang, .05, .5); addHitstop(.075); addShake(17); G.fx.slowmo = Math.max(G.fx.slowmo, .1);
        showFloatText(p.x + Math.cos(ang) * 70, p.y - 44, 'SERIOUS PUNCH', '#ffd700', 26, true);
        addParticle({ type: 'ring', layer: 'back', x: p.x + Math.cos(ang) * 60, y: p.y + Math.sin(ang) * 60, r0: 24, r1: radius, color: '#ffd700', width: 12, life: .45, blur: 22, inner: true });
        addParticle({ type: 'impact', layer: 'front', x: p.x + Math.cos(ang) * 85, y: p.y + Math.sin(ang) * 85, color: '#ffffff', size: 90, points: 8, rot: ang, life: .3 });
        hitArc(p.x, p.y, ang, radius, .72, dmgBase * 5.2, { color: '#ffd700', accent: '#ffffff', critBonus: .25, knockback: 680, melee: true, close: true, critDmgBonus: .25 });
        spawnSparks(p.x + Math.cos(ang) * 90, p.y + Math.sin(ang) * 90, '#ffd700', 26, 520, { angle: ang, arc: 1.15 });
        for (let i = 0; i < 8; i++) {
          const a2 = rand(0, TAU), rr = rand(50, radius);
          addParticle({ type: 'glow', layer: 'back', x: p.x + Math.cos(a2) * rr, y: p.y + Math.sin(a2) * rr, color: i % 2 ? '#ffd700' : '#ffffff', size: rand(18, 44), life: rand(.25, .5), alpha: .8 });
        }
      } else {
        const extra = (w.tier - 1) + s.choppingIron;
        const count = 3 + extra;
        for (let i = 0; i < count; i++) {
          const a2 = ang + rand(-.42, .42), rng = def.range + rand(-18, 22);
          hitArc(p.x, p.y, a2, rng, .55, dmgBase, { color: '#ffd700', accent: '#ffffff', critBonus: .06, knockback: 190, melee: true, close: true });
          const ix = p.x + Math.cos(a2) * rng * rand(.45, .9), iy = p.y + Math.sin(a2) * rng * rand(.45, .9);
          addParticle({ type: 'impact', layer: 'front', x: ix, y: iy, color: i % 2 ? '#fff2a8' : '#ffd700', size: rand(20, 34), points: 5, rot: rand(0, TAU), life: .2 });
          addParticle({ type: 'streak', layer: 'front', x: ix, y: iy, dx: Math.cos(a2) * 34, dy: Math.sin(a2) * 34, color: '#ffffff', size: 2.4, life: .16 });
        }
        spawnSlash(p.x, p.y, ang, def.range * .9, { color: '#ffd700', width: 20, arc: 1.3, sweep: .4, dir: 1, life: .2 });
        spawnSparks(p.x + Math.cos(ang) * 95, p.y + Math.sin(ang) * 95, '#ffd700', 8, 300, { angle: ang, arc: .65 });
        audio.punch();
        addShake(3.5);
      }
      break;
    }
    case 'incinerate': {
      const m = dmgMulFor('burn') * (s.rangedMul * .5 + .5);
      const dmg = WD.incinerate * tm * m * (1 + (w.tier - 1) * .12);
      const dps = 6 * tm * m;
      hitArc(p.x, p.y, ang, def.range, .52, dmg, { color: def.color, accent: def.accent, burn: { t: 3.6, dps }, knockback: 22, ranged: true });
      for (let i = 0; i < 11; i++) {
        const a2 = ang + rand(-.44, .44), sp = rand(260, 640), rr = rand(10, 40);
        addParticle({ type: 'flame', layer: 'front', x: p.x + Math.cos(ang) * rr, y: p.y + Math.sin(ang) * rr, vx: Math.cos(a2) * sp, vy: Math.sin(a2) * sp, color: Math.random() < .45 ? '#ffd36b' : (Math.random() < .5 ? def.color : '#ff2a1a'), size: rand(7, 15), life: rand(.22, .48), drag: 2.6 });
      }
      addParticle({ type: 'glow', layer: 'front', x: p.x + Math.cos(ang) * 70, y: p.y + Math.sin(ang) * 70, color: '#ff7a18', size: 48, life: .18, alpha: .6 });
      audio.explode();
      break;
    }
    case 'kamehameha': {
      w.charging = true; w.chargeT = .58; w.aimAngle = G.autoAim ? ang : p.angle; w.cd = 99;
      audio.kameCharge();
      spawnRing(p.x + Math.cos(w.aimAngle) * 24, p.y + Math.sin(w.aimAngle) * 24, 60, 10, def.color, 4, .35);
      break;
    }
    case 'kiblast': case 'kiblastvolley': {
      const isBig = id === 'kiblast';
      const baseCount = isBig ? 3 : 3;
      const count = baseCount + (w.tier > 2 ? 1 : 0) + s.choppingIron;
      const base = isBig ? WD.kiblast : WD.kiblastvolley;
      const dmg = base * tm * dmgMulFor('ranged');
      const radius = isBig ? 74 * s.aoeMul : 42 * s.aoeMul;
      for (let i = 0; i < count; i++) {
        const a = ang + rand(-.5, .5) + (i - (count - 1) / 2) * .22;
        G.shots.push({
          type: 'ki', x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, vx: Math.cos(a) * (isBig ? 470 : 620), vy: Math.sin(a) * (isBig ? 470 : 620),
          target, dmg, radius, color: def.color, accent: def.accent, life: 2.2, homing: true, turn: isBig ? 5.5 : 8.5, wobble: rand(2, 4.5), wobblePhase: rand(0, TAU), seed: Math.random() * 6, big: isBig, pierce: s.gunDevil > 0 ? 2 : 0, hitList: []
        });
      }
      audio.kiShot();
      break;
    }
    case 'monowire': {
      const dmg = WD.monowire * tm * dmgMulFor('melee');
      const range = def.range + (w.tier - 1) * 10;
      hitArc(p.x, p.y, ang, range, 1.0, dmg, { color: def.color, accent: def.accent, critBonus: .05, knockback: 160, melee: true, bleed: { t: 3.2, dps: 7 * tm * dmgMulFor('burn') } });
      spawnSlash(p.x, p.y, ang, range * .92, { color: def.color, width: 28, arc: 2.05, sweep: .55, dir: 1, life: .28 });
      spawnSlash(p.x, p.y, ang, range * .82, { color: def.accent, width: 12, arc: 1.9, sweep: .5, dir: 1, life: .22 });
      spawnSlash(p.x, p.y, ang, range * .7, { color: '#ffffff', width: 5, arc: 1.7, sweep: .45, dir: 1, life: .18 });
      spawnSparks(p.x + Math.cos(ang) * range * .5, p.y + Math.sin(ang) * range * .5, def.color, 9, 280, { angle: ang, arc: 1.0 });
      audio.whip();
      break;
    }
    case 'funnels': {
      const dmg = WD.funnels * tm * dmgMulFor('ranged') * (1 + (w.tier - 1) * .06);
      const n = Math.max(1, G.drones.length);
      for (const d of G.drones) {
        const ta = Math.atan2(target.y - d.y, target.x - d.x) + (d.i - (n - 1) / 2) * .035;
        const lenB = 660;
        setBeam('fun' + d.i, { x: d.x, y: d.y, angle: ta, length: lenB, width: 10 + w.tier * 1.2, color: def.color, accent: def.accent, ttl: .17, fade: .17, speed: 2 });
        hitLine(d.x, d.y, ta, lenB, 20, dmg, { color: def.color, ranged: true, breakShield: true, knockback: 20, fromX: d.x, fromY: d.y });
        addParticle({ type: 'glow', layer: 'front', x: d.x, y: d.y, color: def.color, size: 20, life: .16, alpha: .9 });
      }
      audio.kiShot();
      if (n > 0) addShake(1.5);
      break;
    }
  }
}

/* ------------------------------------------------------------
   Homing ki shots
   ------------------------------------------------------------ */
function updateShots(dt, wdt) {
  if (!G.shots) G.shots = [];
  for (const s of G.shots) {
    if (s.dead) continue;
    s.life -= dt;
    if (s.life <= 0) { s.dead = true; continue; }
    // retarget if needed
    if (!s.target || s.target.dead) s.target = pickTarget(700);
    if (s.target) {
      const desired = Math.atan2(s.target.y - s.y, s.target.x - s.x);
      let cur = Math.atan2(s.vy, s.vx);
      const diff = normAngle(desired - cur);
      const turn = s.turn * dt;
      cur += clamp(diff, -turn, turn) + Math.sin(G.time * s.wobble + s.wobblePhase) * s.wobble * dt;
      const sp = Math.hypot(s.vx, s.vy) || 500;
      s.vx = Math.cos(cur) * sp; s.vy = Math.sin(cur) * sp;
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
    // particles
    if (Math.random() < dt * 60) addParticle({ type: 'glow', layer: 'front', x: s.x + rand(-3, 3), y: s.y + rand(-3, 3), vx: rand(-20, 20), vy: rand(-20, 20), color: Math.random() < .35 ? s.accent : s.color, size: s.big ? rand(6, 11) : rand(4, 7), life: .22, alpha: .8 });
    if (s.x < G.arena.x + 4 || s.x > G.arena.x + G.arena.w - 4 || s.y < G.arena.y + 4 || s.y > G.arena.y + G.arena.h - 4) {
      // bounce once off the walls
      if (s.x < G.arena.x + 8 || s.x > G.arena.x + G.arena.w - 8) { s.vx *= -1; s.x = clamp(s.x, G.arena.x + 8, G.arena.x + G.arena.w - 8); }
      if (s.y < G.arena.y + 8 || s.y > G.arena.y + G.arena.h - 8) { s.vy *= -1; s.y = clamp(s.y, G.arena.y + 8, G.arena.y + G.arena.h - 8); }
    }
    // collide
    forEachTarget(t => {
      if (s.dead || s.hitList.indexOf(t) >= 0) return;
      if (Math.hypot(t.x - s.x, t.y - s.y) > t.radius + (s.big ? 12 : 8)) return;
      s.hitList.push(t);
      explodeAt(s.x, s.y, s.radius, s.dmg, s.color, { ranged: true, knockback: s.big ? 170 : 80, fromX: s.x, fromY: s.y, flash: false });
      audio.explode();
      if (s.pierce > 0) { s.pierce--; s.target = null; } else s.dead = true;
    });
  }
  if (G.shots.some(s => s.dead)) G.shots = G.shots.filter(s => !s.dead);
}

/* ------------------------------------------------------------
   Pickups: XP shards & blood orbs
   ------------------------------------------------------------ */
function dropXp(x, y, total, color, elite) {
  const n = clamp(Math.round(total / 2.6), 1, elite ? 8 : 5);
  const val = total / n;
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(60, 210);
    G.shards.push({
      x: x + rand(-6, 6), y: y + rand(-6, 6), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      value: val, color: elite ? '#ffd700' : (color || '#7df9ff'), age: 0, spin: rand(0, TAU), seed: rand(0, 6),
      size: elite ? 6.2 : 5, magnet: false, px: null, py: null
    });
  }
}

function collectShard(s) {
  const gain = s.value * G.stats.xpMul;
  addXp(gain, true);
  G.xpStreakT = 1.25; G.xpStreak = Math.min(10, G.xpStreak + 1);
  audio.xp(G.xpStreak);
  addParticle({ type: 'glow', layer: 'front', x: p.x, y: p.y, color: s.color, size: 12, life: .18, alpha: .8 });
}

function updateShards(dt) {
  const pr = 96 * G.stats.pickupMul;
  for (const s of G.shards) {
    s.age += dt; s.spin += dt * 4.5;
    if (s.age < .18) {
      s.x += s.vx * dt; s.y += s.vy * dt; s.vx *= Math.exp(-5 * dt); s.vy *= Math.exp(-5 * dt);
      s.x = clamp(s.x, G.arena.x + 14, G.arena.x + G.arena.w - 14); s.y = clamp(s.y, G.arena.y + 14, G.arena.y + G.arena.h - 14);
      continue;
    }
    const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy) || 1;
    if (!s.magnet && (d < pr || s.age > 32)) s.magnet = true;
    if (s.magnet) {
      s.px = s.x; s.py = s.y;
      const sp = 560 + Math.min(600, s.age * 60);
      const step = Math.min(d, sp * dt);
      s.x += dx / d * step; s.y += dy / d * step;
      if (d < 26) { s.dead = true; collectShard(s); }
    }
  }
  if (G.shards.some(s => s.dead)) G.shards = G.shards.filter(s => !s.dead);
}

function updateBloodOrbs(dt) {
  const pr = 94 * G.stats.pickupMul;
  for (const o of G.bloodOrbs) {
    o.age += dt;
    if (o.age < .22) {
      o.x += (o.vx || 0) * dt; o.y += (o.vy || 0) * dt; o.vx *= Math.exp(-5 * dt); o.vy *= Math.exp(-5 * dt);
      o.x = clamp(o.x, G.arena.x + 14, G.arena.x + G.arena.w - 14); o.y = clamp(o.y, G.arena.y + 14, G.arena.y + G.arena.h - 14);
      continue;
    }
    const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy) || 1;
    if (d < pr) {
      const step = Math.min(d, 640 * dt);
      o.x += dx / d * step; o.y += dy / d * step;
      if (d < 26) {
        o.dead = true;
        if (p.hp < p.maxHp) { p.hp = Math.min(p.maxHp, p.hp + o.heal); addText(p.x, p.y - 26, '+' + Math.round(o.heal), '#ff6b8b', 16); audio.heart(); }
        addParticle({ type: 'glow', layer: 'front', x: p.x, y: p.y, color: '#ff1e56', size: 20, life: .25, alpha: .8 });
      }
    }
    if (o.age > 28) o.dead = true;
  }
  if (G.bloodOrbs.some(o => o.dead)) G.bloodOrbs = G.bloodOrbs.filter(o => !o.dead);
}

function addXp(amount, scaled) {
  if (!run || !p) return;
  run.xp += amount;
  run.totalXp += amount;
  while (run.xp >= run.xpNext) {
    run.xp -= run.xpNext;
    run.level++;
    run.xpNext = Math.round(run.xpNext * 1.32 + 2);
    run.pendingLevels++;
  }
}

/* ------------------------------------------------------------
   FX / timers / beams / particles updates
   ------------------------------------------------------------ */
function updateFx(dt) {
  const fx = G.fx;
  if (fx.shake > 0) fx.shake = Math.max(0, fx.shake - dt * 34);
  if (fx.chroma > 0) fx.chroma = Math.max(0, fx.chroma - dt * 2.1);
  if (fx.flash > 0) fx.flash = Math.max(0, fx.flash - dt);
  if (fx.odFlash > 0) fx.odFlash = Math.max(0, fx.odFlash - dt * 2.4);
  if (fx.sandFlash > 0) fx.sandFlash = Math.max(0, fx.sandFlash - dt * 2.4);
  if (fx.letterbox > 0) fx.letterbox = Math.max(0, fx.letterbox - dt * 1.4);
  if (fx.slowmo > 0) fx.slowmo = Math.max(0, fx.slowmo - dt);
}

function updateVisualFX(dt) {
  // particles
  for (const q of G.particles) {
    q.life -= dt;
    if (q.life <= 0) continue;
    q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt;
    if (q.drag) { const f = Math.exp(-q.drag * dt); q.vx *= f; q.vy *= f; }
    if (q.vr) q.rot = (q.rot || 0) + q.vr * dt;
    if (q.type === 'ring') { const t = 1 - q.life / q.maxLife; q.r = q.r0 + (q.r1 - q.r0) * easeOutCubic(t); }
  }
  if (G.particles.length && (G.particles.some(q => q.life <= 0) || G.frames % 30 === 0)) G.particles = G.particles.filter(q => q.life > 0);
  // texts
  for (const t of G.texts) { t.life -= dt; t.y += t.vy * dt; t.vy *= Math.exp(-1.6 * dt); }
  if (G.texts.length && (G.frames % 20 === 0 || G.texts.some(t => t.life <= 0))) G.texts = G.texts.filter(t => t.life > 0);
  // beams
  for (const b of G.beams) b.ttl -= dt;
  if (G.beams.some(b => b.ttl <= 0)) G.beams = G.beams.filter(b => b.ttl > 0);
  // trail
  for (const t of G.trail) t.life -= dt;
  if (G.trail.length && (G.trail[0].life <= 0)) G.trail = G.trail.filter(t => t.life > 0);
  // saws
  for (const s of G.saws) {
    s.life -= dt; s.spin += dt * 26; s.dist += dt * 980;
    s.x = p.x + Math.cos(s.angle) * Math.min(s.dist, 330); s.y = p.y + Math.sin(s.angle) * Math.min(s.dist, 330);
  }
  if (G.saws.some(s => s.life <= 0)) G.saws = G.saws.filter(s => s.life > 0);
  // delayed timers are handled in world update
}

/* ------------------------------------------------------------
   Enemy creation
   ------------------------------------------------------------ */
let enemyIdSeq = 1;

function enemyMults(wave) {
  return {
    hp: 1 + .16 * (wave - 1) + .0075 * (wave - 1) * (wave - 1),
    dmg: 1 + .065 * (wave - 1),
    speed: Math.min(1.42, 1 + .012 * (wave - 1)) * (G.stats.gunEnemySpeed || 1)
  };
}

function spawnEnemy(kind, x, y, opts) {
  opts = opts || {};
  const def = ENEMY_BASE[kind] || ENEMY_BASE.grunt;
  const wave = run.wave;
  const m = enemyMults(wave);
  const elite = opts.elite != null ? opts.elite : (wave >= 3 && Math.random() < Math.min(.2, .035 + wave * .0075));
  const radius = def.radius * (elite ? 1.16 : 1);
  let hp = def.hp * m.hp * (elite ? 2.6 : 1);
  if (kind === 'aegis') hp *= 1.05;
  const e = {
    id: enemyIdSeq++, kind, x: clamp(x, G.arena.x + 30, G.arena.x + G.arena.w - 30), y: clamp(y, G.arena.y + 30, G.arena.y + G.arena.h - 30),
    radius, speed: def.speed * m.speed * (elite ? .93 : 1), baseSpeed: def.speed,
    dmg: def.dmg * m.dmg * (elite ? 1.35 : 1), hp, maxHp: hp,
    xp: def.xp * (1 + wave * .055) * (elite ? 2.4 : 1), pts: def.pts * (1 + wave * .07) * (elite ? 2.5 : 1),
    color: def.color, elite, dead: false,
    angle: Math.atan2(p.y - y, p.x - x), state: 'idle', windup: 0, windupMax: 1, atkCd: rand(.35, 1.2),
    spawnT: opts.noSpawn ? 0 : .58, spawnMax: .58, hitFlash: 0,
    kx: 0, ky: 0, burn: null, bleed: null, stunT: 0,
    shieldBroken: 0, shieldFlash: 0, shieldHp: 0, maxShield: 0,
    atkCdBase: kind === 'sniper' ? 2.1 : kind === 'turret' ? 2.3 : kind === 'grunt' ? .75 : kind === 'aegis' ? 1.0 : .7,
    dashCd: rand(.4, 1.2), dashT: 0, dvx: 0, dvy: 0, hitOnce: false, chargeDir: null, chargeLen: 560, chargeT: 0, orbit: rand(0, TAU),
    aimAngle: 0, dotTxt: 0
  };
  if (kind === 'aegis') { e.maxShield = 62 + wave * 8 + (elite ? 50 : 0); e.shieldHp = e.maxShield; }
  G.enemies.push(e);
  // spawn flash
  addParticle({ type: 'ring', layer: 'back', x: e.x, y: e.y, r0: radius + 40, r1: radius + 8, color: e.elite ? '#ffd700' : def.color, width: 3, life: .4, blur: 12 });
  return e;
}

function spawnEnemyAtEdge(kind, opts) {
  opts = opts || {};
  const A = G.arena, pad = 84;
  let x, y, tries = 0;
  do {
    const side = Math.floor(Math.random() * 4);
    if (side === 0) { x = rand(A.x + pad, A.x + A.w - pad); y = A.y + pad; }
    else if (side === 1) { x = A.x + A.w - pad; y = rand(A.y + pad, A.y + A.h - pad); }
    else if (side === 2) { x = rand(A.x + pad, A.x + A.w - pad); y = A.y + A.h - pad; }
    else { x = A.x + pad; y = rand(A.y + pad, A.y + A.h - pad); }
    tries++;
  } while (tries < 10 && p && Math.hypot(x - p.x, y - p.y) < 230);
  if (kind === 'turret') {
    // scatter turrets deeper inside the arena
    x = clamp(p.x + rand(-520, 520), A.x + pad + 80, A.x + A.w - pad - 80);
    y = clamp(p.y + rand(-420, 420), A.y + pad + 80, A.y + A.h - pad - 80);
    if (Math.hypot(x - p.x, y - p.y) < 230) { const a = rand(0, TAU); x = p.x + Math.cos(a) * 300; y = p.y + Math.sin(a) * 300; }
  }
  return spawnEnemy(kind, x, y, opts);
}

function spawnPoolForWave(wave) {
  const pool = [];
  pool.push({ kind: 'grunt', w: 46 });
  pool.push({ kind: 'drone', w: 26 + Math.min(10, wave * .5) });
  if (wave >= 2) pool.push({ kind: 'sniper', w: 18 });
  if (wave >= 3) pool.push({ kind: 'charger', w: 20 });
  if (wave >= 4) pool.push({ kind: 'turret', w: 10 });
  if (wave >= 6) pool.push({ kind: 'aegis', w: 11 });
  return pool;
}

function countAlive(kind) {
  let n = 0;
  for (const e of G.enemies) if (!e.dead && e.kind === kind) n++;
  return n;
}

function spawnWaveEnemy() {
  const wave = run.wave;
  const pool = spawnPoolForWave(wave).filter(o => !(o.kind === 'turret' && countAlive('turret') >= 2 + Math.floor(wave / 5)));
  const pickO = weightedPick(pool, o => o.w);
  if (!pickO) return;
  spawnEnemyAtEdge(pickO.kind);
}

function breakAegisShield(e) {
  if (e.shieldBroken > 0) return;
  e.shieldHp = 0; e.shieldBroken = 4.8; e.shieldFlash = .2;
  addShake(6);
  audio.shieldBreak();
  showFloatText(e.x, e.y - e.radius - 16, 'SHIELD BREAK!', '#ffd700', 17, true);
  spawnBurst(e.x, e.y, { color: '#00f0ff', accent: '#ffffff', ring: true, r0: 16, r1: 96, ringLife: .32, sparks: 18, speed: 330, debris: 6 });
  run.points += Math.round(5 * G.stats.pointMul);
}

/* ------------------------------------------------------------
   Enemy AI
   ------------------------------------------------------------ */
function updateEnemies(wdt) {
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (e.hitFlash > 0) e.hitFlash -= wdt;
    if (e.shieldFlash > 0) e.shieldFlash -= wdt;
    if (e.spawnT > 0) {
      e.spawnT -= wdt;
      if (e.spawnT <= 0) { e.spawnT = 0; audio.telegraph(); }
      continue;
    }
    // knockback
    if (Math.abs(e.kx) + Math.abs(e.ky) > 3) {
      e.x += e.kx * wdt; e.y += e.ky * wdt;
      const f = Math.exp(-6 * wdt); e.kx *= f; e.ky *= f;
    } else { e.kx = 0; e.ky = 0; }
    // damage over time
    if (e.burn && e.burn.t > 0) {
      e.burn.t -= wdt; e.burn.tick = (e.burn.tick || 0) - wdt;
      hitTarget(e, e.burn.dps * wdt, { dot: true, noCrit: true, silent: true, noText: true });
      if (e.burn.tick <= 0) { e.burn.tick = .55; if (!e.dead) addText(e.x + rand(-8, 8), e.y - e.radius - 4, Math.round(e.burn.dps * .55), '#ff9a3d', 12, false); }
      if (e.burn.t <= 0) e.burn = null;
      if (e.dead) continue;
    }
    if (e.bleed && e.bleed.t > 0) {
      e.bleed.t -= wdt; e.bleed.tick = (e.bleed.tick || 0) - wdt;
      hitTarget(e, e.bleed.dps * wdt, { dot: true, noCrit: true, silent: true, noText: true });
      if (e.bleed.tick <= 0) { e.bleed.tick = .6; if (!e.dead) addText(e.x + rand(-8, 8), e.y - e.radius - 4, Math.round(e.bleed.dps * .6), '#ff5c8a', 12, false); }
      if (e.bleed.t <= 0) e.bleed = null;
      if (e.dead) continue;
    }
    if (e.shieldBroken > 0) {
      e.shieldBroken -= wdt;
      if (e.shieldBroken <= 0) {
        e.shieldBroken = 0; e.shieldHp = e.maxShield * .7; e.shieldFlash = .3;
        addParticle({ type: 'ring', layer: 'back', x: e.x, y: e.y, r0: 14, r1: 70, color: '#00f0ff', width: 4, life: .35, blur: 12 });
      }
    }
    const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy) || 1, angP = Math.atan2(dy, dx);
    const spd = e.speed * (e.shieldBroken > 0 ? 1.25 : 1);

    if (e.stunT > 0) {
      e.stunT -= wdt;
      if (e.stunT <= 0) e.state = 'idle';
      clampEnemy(e); continue;
    }
    if (e.atkCd > 0) e.atkCd -= wdt;

    switch (e.kind) {
      case 'grunt': {
        if (e.state === 'melee') {
          e.windup -= wdt; e.angle = e.attackAngle;
          if (e.windup <= 0) {
            e.state = 'idle'; e.atkCd = e.atkCdBase;
            const a2 = Math.atan2(p.y - e.y, p.x - e.x);
            spawnSlash(e.x, e.y, e.attackAngle, e.radius + 46, { color: '#ff4d6d', width: 13, arc: 1.1, sweep: .35, dir: 1, life: .22 });
            if (d < e.radius + 66 && angDiff(a2, e.attackAngle) < 1.0) damagePlayer(e.dmg, e);
          }
        } else {
          e.angle = angP;
          if (d > e.radius + 42) { e.x += Math.cos(angP) * spd * wdt; e.y += Math.sin(angP) * spd * wdt; }
          else if (e.atkCd <= 0) { e.state = 'melee'; e.windup = .44; e.windupMax = .44; e.attackAngle = angP; e.angle = angP; audio.telegraph(); }
        }
        break;
      }
      case 'drone': {
        if (e.state === 'dash') {
          e.dashT -= wdt;
          e.x += e.dvx * wdt; e.y += e.dvy * wdt;
          if (Math.random() < wdt * 50) addParticle({ type: 'glow', layer: 'front', x: e.x, y: e.y, color: '#00f0ff', size: 9, life: .18, alpha: .7 });
          if (!e.hitOnce && d < e.radius + 20) { e.hitOnce = true; damagePlayer(e.dmg, e); }
          if (e.dashT <= 0) { e.state = 'idle'; e.dashCd = 1.15; e.atkCd = .4; }
        } else {
          e.dashCd -= wdt;
          const orbitA = Math.atan2(p.y - e.y, p.x - e.x) + Math.PI * .62 * (e.id % 2 ? 1 : -1);
          const targetR = 155;
          const mx = p.x + Math.cos(orbitA) * targetR, my = p.y + Math.sin(orbitA) * targetR;
          const ma = Math.atan2(my - e.y, mx - e.x);
          e.x += Math.cos(ma) * spd * wdt; e.y += Math.sin(ma) * spd * wdt;
          e.angle = angP;
          if (e.dashCd <= 0 && e.atkCd <= 0 && d < 230) {
            const lead = Math.atan2(p.y + (p.vy || 0) * .14 - e.y, p.x + (p.vx || 0) * .14 - e.x);
            e.state = 'dash'; e.dashT = .34; e.dvx = Math.cos(lead) * 610 * (e.elite ? 1.13 : 1); e.dvy = Math.sin(lead) * 610 * (e.elite ? 1.13 : 1);
            e.hitOnce = false; e.angle = lead;
          }
        }
        break;
      }
      case 'sniper': {
        if (e.state === 'aim') {
          e.windup -= wdt;
          if (e.windup > .45) e.aimAngle = angP;
          e.angle = e.aimAngle;
          if (e.windup <= 0) {
            e.state = 'idle'; e.atkCd = e.atkCdBase;
            const mx = e.x + Math.cos(e.aimAngle) * (e.radius + 22), my = e.y + Math.sin(e.aimAngle) * (e.radius + 22);
            fireEnemyBullet(mx, my, e.aimAngle, 450, e.dmg, '#ff39c6', { radius: 7, type: 'orb', accent: '#ffd0f6' });
            audio.kiShot();
          }
        } else {
          e.angle = angP;
          let mv = 0, ma = 0;
          if (d < 270) { ma = angP + Math.PI; mv = spd; }
          else if (d > 430) { ma = angP; mv = spd; }
          else { ma = angP + Math.PI / 2 * (e.id % 2 ? 1 : -1); mv = spd * .55; }
          // avoid arena walls
          if (e.x < G.arena.x + 70) ma = 0; else if (e.x > G.arena.x + G.arena.w - 70) ma = Math.PI;
          if (e.y < G.arena.y + 70) ma = Math.PI / 2; else if (e.y > G.arena.y + G.arena.h - 70) ma = -Math.PI / 2;
          e.x += Math.cos(ma) * mv * wdt; e.y += Math.sin(ma) * mv * wdt;
          if (e.atkCd <= 0) { e.state = 'aim'; e.windup = 1.2; e.windupMax = 1.2; e.aimAngle = angP; audio.telegraph(); }
        }
        break;
      }
      case 'turret': {
        if (e.state === 'aim') {
          e.windup -= wdt;
          if (e.windup > .25) e.aimAngle = angP;
          e.angle = e.aimAngle;
          if (e.windup <= 0) {
            e.state = 'idle'; e.atkCd = e.atkCdBase;
            const shots = e.elite ? 5 : 3;
            for (let i = 0; i < shots; i++) {
              G.timers.push({ t: i * .13, fn: () => {
                if (!e || e.dead || !p) return;
                const a2 = e.aimAngle + (i - (shots - 1) / 2) * .11;
                fireEnemyBullet(e.x + Math.cos(a2) * (e.radius + 16), e.y + Math.sin(a2) * (e.radius + 16), a2, 400, e.dmg, '#ff9d00', { radius: 7, type: 'orb', accent: '#ffe0a8' });
                audio.kiShot();
              } });
            }
          }
        } else {
          e.angle = angP;
          if (e.atkCd <= 0) { e.state = 'aim'; e.windup = 1.45; e.windupMax = 1.45; e.aimAngle = angP; audio.telegraph(); }
        }
        break;
      }
      case 'charger': {
        if (e.state === 'charge') {
          e.windup -= wdt; e.angle = Math.atan2(e.chargeDir.y, e.chargeDir.x);
          if (e.windup <= 0) { e.state = 'dash'; e.chargeT = e.chargeLen / (700 * Math.min(1.25, 1 + run.wave * .008)); e.hitOnce = false; audio.dash(); }
        } else if (e.state === 'dash') {
          e.chargeT -= wdt;
          e.x += e.chargeDir.x * 700 * Math.min(1.25, 1 + run.wave * .008) * wdt;
          e.y += e.chargeDir.y * 700 * Math.min(1.25, 1 + run.wave * .008) * wdt;
          if (Math.random() < wdt * 60) addParticle({ type: 'glow', layer: 'front', x: e.x, y: e.y, color: '#ff5a2a', size: 12, life: .2, alpha: .8 });
          if (!e.hitOnce && d < e.radius + 20) { e.hitOnce = true; damagePlayer(e.dmg, e); }
          if (e.chargeT <= 0 || e.x <= G.arena.x + e.radius + 4 || e.x >= G.arena.x + G.arena.w - e.radius - 4 || e.y <= G.arena.y + e.radius + 4 || e.y >= G.arena.y + G.arena.h - e.radius - 4) {
            e.state = 'stunned'; e.stunT = e.elite ? .7 : .95;
            addShake(3); spawnSparks(e.x, e.y, '#ff2a3a', 10, 260);
          }
        } else {
          e.angle = angP;
          if (d > e.radius + 60) { e.x += Math.cos(angP) * spd * wdt; e.y += Math.sin(angP) * spd * wdt; }
          if (d < 420 && e.atkCd <= 0) {
            e.state = 'charge'; e.windup = .82; e.windupMax = .82;
            e.chargeDir = { x: dx / d, y: dy / d }; e.chargeLen = 540; e.angle = angP; audio.telegraph();
          }
        }
        break;
      }
      case 'aegis': {
        if (e.state === 'melee') {
          e.windup -= wdt; e.angle = e.attackAngle;
          if (e.windup <= 0) {
            e.state = 'idle'; e.atkCd = e.atkCdBase;
            spawnSlash(e.x, e.y, e.attackAngle, e.radius + 66, { color: '#46d6ff', width: 22, arc: 1.3, sweep: .45, dir: 1, life: .28 });
            if (d < e.radius + 84 && angDiff(Math.atan2(p.y - e.y, p.x - e.x), e.attackAngle) < 1.1) damagePlayer(e.dmg, e);
            addShake(4);
          }
        } else {
          e.angle = angP;
          if (d > e.radius + 54) { e.x += Math.cos(angP) * spd * wdt; e.y += Math.sin(angP) * spd * wdt; }
          else if (e.atkCd <= 0) { e.state = 'melee'; e.windup = .85; e.windupMax = .85; e.attackAngle = angP; e.angle = angP; audio.telegraph(); }
        }
        break;
      }
      default: break;
    }
    clampEnemy(e);
  }
  if (G.enemies.some(e => e.dead)) G.enemies = G.enemies.filter(e => !e.dead);
}

function clampEnemy(e) {
  e.x = clamp(e.x, G.arena.x + e.radius + 6, G.arena.x + G.arena.w - e.radius - 6);
  e.y = clamp(e.y, G.arena.y + e.radius + 6, G.arena.y + G.arena.h - e.radius - 6);
}

/* ------------------------------------------------------------
   Enemy bullets & hazards
   ------------------------------------------------------------ */
function fireEnemyBullet(x, y, ang, speed, dmg, color, opts) {
  opts = opts || {};
  G.bullets.push({
    x, y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: opts.radius || 7, dmg, color: color || '#ff39c6',
    accent: opts.accent || '#ffffff', type: opts.type || 'orb', life: opts.life || 5.5, rot: ang, spin: opts.spin || 0, dead: false
  });
  addParticle({ type: 'glow', layer: 'front', x, y, color, size: 16, life: .16, alpha: .8 });
}

function addHazard(o) {
  G.hazards.push(Object.assign({ age: -(o.delay || 0), life: .4, width: 20, color: '#ffd700', r: o.r0 || 20, r0: o.r || 100, r1: o.r || 100, rStart: o.r0 || 10, hit: false, damage: 0, hitPlayer: true }, o));
}

function updateBullets(wdt) {
  for (const b of G.bullets) {
    if (b.dead) continue;
    b.life -= wdt;
    if (b.life <= 0) { b.dead = true; continue; }
    b.x += b.vx * wdt; b.y += b.vy * wdt;
    if (b.spin) b.rot += b.spin * wdt;
    if (b.type === 'blade' || b.type === 'boss') {
      // no bounce for blades; remove off arena bounds
    }
    if (b.x < G.arena.x - 40 || b.x > G.arena.x + G.arena.w + 40 || b.y < G.arena.y - 40 || b.y > G.arena.y + G.arena.h + 40) { b.dead = true; continue; }
    if (b.x < G.arena.x + 6 || b.x > G.arena.x + G.arena.w - 6) { b.vx *= -1; b.x = clamp(b.x, G.arena.x + 6, G.arena.x + G.arena.w - 6); }
    if (b.y < G.arena.y + 6 || b.y > G.arena.y + G.arena.h - 6) { b.vy *= -1; b.y = clamp(b.y, G.arena.y + 6, G.arena.y + G.arena.h - 6); }
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (d < b.r + 15) {
      const res = damagePlayer(b.dmg, b);
      if (res !== 'immune') { b.dead = true; spawnSparks(b.x, b.y, b.color, 5, 180); }
    }
  }
  if (G.bullets.some(b => b.dead)) G.bullets = G.bullets.filter(b => !b.dead);
}

function updateHazards(wdt) {
  for (const h of G.hazards) {
    h.age += wdt;
    if (h.age < 0) {
      h.r = h.rStart + (h.r0 - h.rStart) * Math.max(0, 1 + h.age / Math.max(.01, h.delay || .5)) * .25;
      continue;
    }
    const t = clamp(h.age / h.life, 0, 1);
    h.r = h.r0 + (h.r1 - h.r0) * easeOutCubic(t);
    if (!h.hit) {
      h.hit = true;
      if (h.damage > 0) {
        addShake(8); audio.explode();
        spawnBurst(h.x, h.y, { color: h.color, accent: '#ffffff', ring: true, r0: 12, r1: h.r1, ringLife: .34, width: 8, sparks: 14, speed: 320, debris: 4 });
      }
      if (h.hitPlayer && h.damage > 0 && Math.hypot(p.x - h.x, p.y - h.y) < h.r1 + 8) damagePlayer(h.damage, h);
    }
  }
  if (G.hazards.some(h => h.age > h.life)) G.hazards = G.hazards.filter(h => h.age <= h.life);
}

/* ------------------------------------------------------------
   Bosses
   ------------------------------------------------------------ */
function spawnBoss(templateIdx) {
  const tpl = BOSS_TEMPLATES[templateIdx % BOSS_TEMPLATES.length];
  const cycle = Math.max(0, Math.floor(run.wave / 5) - 1);
  const scale = 1 + (cycle > 0 ? (cycle - 1) * .06 : 0);
  const hp = Math.round(tpl.hp * Math.max(.85, scale));
  const b = {
    isBoss: true, template: templateIdx % BOSS_TEMPLATES.length, name: tpl.name, title: tpl.title, tag: tpl.tag,
    x: G.arena.x + G.arena.w / 2, y: G.arena.y + 230, radius: tpl.radius, hp, maxHp: hp,
    speed: tpl.speed, color: tpl.color, accent: tpl.accent, angle: Math.PI / 2, phase: 1, attackIndex: 0,
    action: null, cooldown: 1.35, invuln: 0, phaseTransition: 0, introTimer: 1.7, introMax: 1.7,
    hitFlash: 0, dead: false, kx: 0, ky: 0, burn: null, bleed: null, dotTxt: 0,
    dmgBase: 10 + cycle * 3, wave: run.wave, strafe: Math.random() < .5 ? 1 : -1
  };
  G.boss = b;
  G.addT = 5.5;
  G.bullets = [];
  // dramatic entrance
  spawnRing(b.x, b.y, 40, 360, tpl.color, 10, .7); spawnRing(b.x, b.y, 20, 220, tpl.accent, 6, .55);
  spawnSparks(b.x, b.y, tpl.color, 30, 500);
  addShake(14);
  return b;
}

function bossPhaseThresholdCheck(b) {
  if (b.dead || b.hp <= 0) return;
  const frac = b.hp / b.maxHp;
  const np = frac > 2 / 3 ? 1 : frac > 1 / 3 ? 2 : 3;
  if (np > b.phase) {
    b.phase = np;
    const tpl = BOSS_TEMPLATES[b.template];
    b.phaseTransition = 1.9; b.invuln = 1.9; b.action = null; b.cooldown = 1.25;
    clearBeam('boss_main'); clearBeam('boss_cross');
    G.bullets = [];
    // purge shockwave
    addHazard({ x: b.x, y: b.y, r: 260 + b.phase * 24, r0: 40, r1: 260 + b.phase * 24, width: 26, color: b.color, life: .5, damage: 0, hitPlayer: false });
    spawnRing(b.x, b.y, 30, 420, b.accent, 12, .65); spawnRing(b.x, b.y, 20, 300, b.color, 8, .5);
    spawnSparks(b.x, b.y, b.accent, 30, 480);
    addFlash(b.angle, .06, .6); addHitstop(.08); addShake(20); G.fx.slowmo = Math.max(G.fx.slowmo, .18);
    audio.bossPhase();
    announce({
      kicker: `${tpl.name} // PHASE ${roman(b.phase)}`, title: tpl.phaseNames[b.phase - 1] || 'PHASE SHIFT',
      sub: `${tpl.title} — ${tpl.tag}`, color: b.accent, dur: 1.8, cls: 'phase'
    });
    const bar = $('boss-bar');
    if (bar) { bar.classList.remove('phase-flash'); void bar.offsetWidth; bar.classList.add('phase-flash'); }
    showFloatText(b.x, b.y - b.radius - 24, 'PHASE ' + roman(b.phase), b.accent, 24, true);
  }
}

function bossStartAction(b) {
  const tpl = BOSS_TEMPLATES[b.template];
  const list = tpl.phases[b.phase - 1];
  const name = list[b.attackIndex % list.length];
  b.attackIndex++;
  const ph = b.phase, ang = Math.atan2(p.y - b.y, p.x - b.x);
  const act = { type: name, phase: 'windup', windup: .6, t: .6, ang };
  b.action = act;
  switch (name) {
    case 'dashSlash':
      act.windup = .62 - (ph - 1) * .06; act.t = act.windup;
      act.dir = { x: Math.cos(ang), y: Math.sin(ang) };
      act.len = 500 + ph * 55 + Math.floor(b.wave / 5) * 14;
      break;
    case 'fan':
      act.windup = .58 - (ph - 1) * .04; act.t = act.windup;
      act.baseAngle = ang; act.spread = .58 + (ph - 1) * .07; act.two = ph >= 3;
      break;
    case 'slam':
      act.windup = .76 - (ph - 1) * .06; act.t = act.windup;
      break;
    case 'radial':
      act.windup = .7; act.t = .7; act.waves = ph >= 2 ? (ph >= 3 ? 3 : 2) : 1;
      break;
    case 'laserSweep': {
      act.windup = .92; act.t = .92; act.len = 1960;
      const sweep = (ph >= 3 ? 2.7 : 2.15) + Math.floor(b.wave / 5) * .08;
      const dirSign = Math.random() < .5 ? -1 : 1;
      act.a0 = ang - sweep / 2 * dirSign; act.a1 = ang + sweep / 2 * dirSign;
      act.cross = ph >= 2; act.fireT = 1.5; act.total = act.fireT;
      break;
    }
    case 'bladeWave':
      act.windup = .62; act.t = .62; act.baseAngle = ang; act.spread = .4; act.count = 3 + ph;
      break;
    case 'meteor': {
      act.windup = .3; act.phase = 'meteor';
      const marks = [];
      const n = 5 + ph * 2;
      marks.push({ x: p.x, y: p.y, r: 62, delay: .5, age: 0, hit: false });
      for (let i = 1; i < n; i++) {
        const a = rand(0, TAU), rr = rand(40, 250);
        marks.push({ x: clamp(p.x + Math.cos(a) * rr, G.arena.x + 70, G.arena.x + G.arena.w - 70), y: clamp(p.y + Math.sin(a) * rr, G.arena.y + 70, G.arena.y + G.arena.h - 70), r: rand(48, 68), delay: .42 + i * .13 + rand(0, .16), age: 0, hit: false });
      }
      act.marks = marks;
      act.t = Math.max(...marks.map(m => m.delay)) + .35;
      break;
    }
    case 'summon': act.windup = .5; act.t = .5; break;
    default: act.windup = .5; act.t = .5; break;
  }
  if (name !== 'meteor') audio.telegraph();
}

function bossFireFan(b, baseAngle, spread, sched) {
  const ph = b.phase, count = 5 + ph + (ph >= 3 ? 2 : 0);
  const speed = 255 + ph * 30 + Math.floor(b.wave / 5) * 8;
  const dmg = b.dmgBase + ph * 2;
  for (let i = 0; i < count; i++) {
    const a = baseAngle + (i - (count - 1) / 2) * (spread * 2 / Math.max(1, count - 1));
    fireEnemyBullet(b.x + Math.cos(a) * (b.radius * .7), b.y + Math.sin(a) * (b.radius * .7), a, speed, dmg, b.color, { radius: 9, accent: b.accent });
  }
}

function bossRadial(b, n, speed, angleOffset) {
  const dmg = b.dmgBase + b.phase * 2;
  for (let i = 0; i < n; i++) {
    const a = angleOffset + i / n * TAU;
    fireEnemyBullet(b.x + Math.cos(a) * b.radius * .7, b.y + Math.sin(a) * b.radius * .7, a, speed, dmg, b.accent, { radius: i % 2 ? 7.5 : 9, accent: '#ffffff' });
  }
}

function bossBladeWave(b) {
  const act = b.action;
  const count = act.count;
  for (let i = 0; i < count; i++) {
    const a = act.baseAngle + (i - (count - 1) / 2) * (act.spread * 2 / Math.max(1, count - 1));
    G.bullets.push({ x: b.x + Math.cos(a) * (b.radius * .8), y: b.y + Math.sin(a) * (b.radius * .8), vx: Math.cos(a) * 370, vy: Math.sin(a) * 370, r: 17, dmg: b.dmgBase + b.phase * 3, color: b.color, accent: b.accent, type: 'blade', life: 2.6, rot: a, spin: 0, dead: false });
  }
  audio.whip();
}

function updateBoss(wdt) {
  const b = G.boss;
  if (!b) return;
  if (b.hitFlash > 0) b.hitFlash -= wdt;
  // DoT on boss
  if (!b.dead) {
    if (b.burn && b.burn.t > 0) {
      b.burn.t -= wdt; b.burn.tick = (b.burn.tick || 0) - wdt;
      hitBoss(b, b.burn.dps * wdt, { dot: true, noCrit: true, silent: true, noText: true });
      if (b.burn.tick <= 0) { b.burn.tick = .55; addText(b.x + rand(-30, 30), b.y - b.radius * .5, Math.round(b.burn.dps * .55), '#ff9a3d', 15, false); }
      if (b.burn.t <= 0) b.burn = null;
    }
    if (b.bleed && b.bleed.t > 0) {
      b.bleed.t -= wdt; b.bleed.tick = (b.bleed.tick || 0) - wdt;
      hitBoss(b, b.bleed.dps * wdt, { dot: true, noCrit: true, silent: true, noText: true });
      if (b.bleed.tick <= 0) { b.bleed.tick = .6; addText(b.x + rand(-30, 30), b.y - b.radius * .5, Math.round(b.bleed.dps * .6), '#ff5c8a', 15, false); }
      if (b.bleed.t <= 0) b.bleed = null;
    }
  }
  if (b.dead) return;
  if (b.phaseTransition > 0) b.phaseTransition -= wdt;
  if (b.invuln > 0) b.invuln -= wdt;
  if (b.introTimer > 0) {
    b.introTimer -= wdt;
    b.angle = Math.atan2(p.y - b.y, p.x - b.x);
    if (b.introTimer <= 0) { b.introTimer = 0; showFloatText(b.x, b.y - b.radius - 20, 'FIGHT!', '#ffd700', 24, true); }
    return;
  }
  const dx = p.x - b.x, dy = p.y - b.y, d = Math.hypot(dx, dy) || 1, angP = Math.atan2(dy, dx);
  const act = b.action;
  if (act) {
    switch (act.type) {
      case 'dashSlash': {
        if (act.phase === 'windup') {
          act.t -= wdt; b.angle = Math.atan2(act.dir.y, act.dir.x);
          if (act.t <= 0) {
            act.phase = 'dash'; act.speed = 740 + b.phase * 75 + Math.floor(b.wave / 5) * 22;
            act.t = act.len / act.speed; act.hit = false; audio.dash();
            spawnSparks(b.x, b.y, b.accent, 16, 360, { angle: act.t ? Math.atan2(act.dir.y, act.dir.x) + Math.PI : 0, arc: 1.2 });
            addShake(6);
          }
        } else if (act.phase === 'dash') {
          act.t -= wdt;
          b.x += act.dir.x * act.speed * wdt; b.y += act.dir.y * act.speed * wdt;
          if (Math.random() < wdt * 70) addParticle({ type: 'slash', layer: 'front', x: b.x, y: b.y, angle: b.angle + rand(-.2, .2), r: b.radius + 22, width: 26, arc: 1.5, sweep: .3, dir: Math.random() < .5 ? 1 : -1, color: b.color, life: .22 });
          if (Math.random() < wdt * 50) addParticle({ type: 'glow', layer: 'front', x: b.x + rand(-20, 20), y: b.y + rand(-20, 20), color: b.accent, size: 24, life: .22, alpha: .65 });
          if (!act.hit && Math.hypot(p.x - b.x, p.y - b.y) < b.radius + 20) {
            act.hit = true; damagePlayer(b.dmgBase + 12 + b.phase * 3, b);
          }
          if (act.t <= 0) { act.phase = 'recover'; act.t = .55; }
          clampBossPos(b);
        } else {
          act.t -= wdt;
          if (act.t <= 0) { b.action = null; b.cooldown = .32; }
        }
        break;
      }
      case 'fan': {
        if (act.phase === 'windup') {
          act.t -= wdt; b.angle = act.baseAngle;
          if (act.t <= 0) {
            bossFireFan(b, act.baseAngle, act.spread);
            if (act.two) G.timers.push({ t: .24, fn: () => { if (G.boss === b && !b.dead) { bossFireFan(b, Math.atan2(p.y - b.y, p.x - b.x), act.spread); audio.kiShot(); } } });
            audio.kiShot(); act.phase = 'recover'; act.t = .72;
          }
        } else {
          act.t -= wdt;
          b.angle = angP;
          if (act.t <= 0) { b.action = null; b.cooldown = .36; }
        }
        break;
      }
      case 'slam': {
        if (act.phase === 'windup') {
          act.t -= wdt; b.angle = angP;
          if (act.t <= 0) {
            const R1 = 170 + b.phase * 24 + Math.floor(b.wave / 5) * 10;
            addHazard({ x: b.x, y: b.y, r: R1, r0: 44, r1: R1, width: 28, color: b.color, life: .46, damage: b.dmgBase + 14 + b.phase * 3, hitPlayer: true, delay: 0 });
            addHazard({ x: b.x, y: b.y, r: R1 * 1.38, r0: 30, r1: R1 * 1.38, width: 12, color: b.accent, life: .58, damage: b.dmgBase + 6 + b.phase * 2, hitPlayer: true, delay: 0 });
            addShake(20); audio.explode();
            for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; spawnSparks(b.x + Math.cos(a) * R1 * .5, b.y + Math.sin(a) * R1 * .5, b.accent, 2, 380, { angle: a, arc: .3 }); }
            if (b.phase >= 3) {
              G.timers.push({ t: .4, fn: () => {
                if (G.boss !== b || b.dead) return;
                const R2 = (150 + b.phase * 18);
                addHazard({ x: playerPos().x, y: playerPos().y, r: R2, r0: 30, r1: R2, width: 24, color: b.accent, life: .42, damage: b.dmgBase + 12, hitPlayer: true });
              } });
            }
            act.phase = 'recover'; act.t = .78;
          }
        } else {
          act.t -= wdt;
          if (act.t <= 0) { b.action = null; b.cooldown = .42; }
        }
        break;
      }
      case 'radial': {
        if (act.phase === 'windup') {
          act.t -= wdt; b.angle = angP;
          if (act.t <= 0) {
            const n = 14 + b.phase * 4 + Math.floor(b.wave / 5);
            const sp = 190 + b.phase * 26;
            bossRadial(b, n, sp, rand(0, TAU));
            for (let k = 1; k < act.waves; k++) {
              G.timers.push({ t: k * .34, fn: () => {
                if (G.boss !== b || b.dead) return;
                bossRadial(b, n + (k === 2 ? 4 : 0), sp + k * 24, rand(0, TAU));
                audio.kiShot(); addShake(5);
                spawnRing(b.x, b.y, 20, 110, b.accent, 5, .3);
              } });
            }
            audio.kiShot(); addShake(5);
            spawnRing(b.x, b.y, b.radius, b.radius + 90, b.accent, 6, .3);
            act.phase = 'recover'; act.t = .75 + act.waves * .22;
          }
        } else {
          act.t -= wdt;
          if (act.t <= 0) { b.action = null; b.cooldown = .42; }
        }
        break;
      }
      case 'laserSweep': {
        if (act.phase === 'windup') {
          act.t -= wdt; b.angle = angP;
          if (act.t <= 0) {
            act.phase = 'fire'; act.t = act.fireT; act.total = act.fireT; audio.kameCharge();
            addFlash(act.a0, .05, .4); addShake(8);
          }
        } else if (act.phase === 'fire') {
          act.t -= wdt;
          const prog = clamp(1 - act.t / act.total, 0, 1), cur = act.a0 + (act.a1 - act.a0) * prog;
          act.cur = cur; b.angle = cur;
          const w = 24 + b.phase * 2;
          setBeam('boss_main', { x: b.x, y: b.y, angle: cur, length: act.len, width: w, color: b.color, accent: b.accent, ttl: wdt * 2 + .04, fade: .05, speed: 1.6 });
          if (act.cross) setBeam('boss_cross', { x: b.x, y: b.y, angle: cur + Math.PI, length: act.len, width: w * .8, color: b.accent, accent: '#ffffff', ttl: wdt * 2 + .04, fade: .05, speed: 1.6 });
          if (Math.random() < wdt * 55) spawnSparks(b.x + Math.cos(cur) * rand(b.radius, act.len * .8), b.y + Math.sin(cur) * rand(b.radius, act.len * .8), b.accent, 2, 200, { angle: cur, arc: .5 });
          if (b.hp > 0 && p.invuln <= 0) {
            const px = p.x - b.x, py = p.y - b.y, proj = px * Math.cos(cur) + py * Math.sin(cur), perp = Math.abs(px * (-Math.sin(cur)) + py * Math.cos(cur));
            if (proj > 0 && perp < w * .5 + 12) damagePlayer(b.dmgBase + 8 + b.phase * 2, b);
            if (act.cross) {
              const cur2 = cur + Math.PI, proj2 = px * Math.cos(cur2) + py * Math.sin(cur2), perp2 = Math.abs(px * (-Math.sin(cur2)) + py * Math.cos(cur2));
              if (proj2 > 0 && perp2 < w * .4 + 12) damagePlayer(b.dmgBase + 6 + b.phase * 2, b);
            }
          }
          if (Math.random() < wdt * 26) addShake(2.5);
          if (act.t <= 0) {
            clearBeam('boss_main'); clearBeam('boss_cross');
            act.phase = 'recover'; act.t = .78;
          }
        } else {
          act.t -= wdt;
          if (act.t <= 0) { b.action = null; b.cooldown = .42; }
        }
        break;
      }
      case 'bladeWave': {
        if (act.phase === 'windup') {
          act.t -= wdt; b.angle = act.baseAngle;
          if (act.t <= 0) {
            bossBladeWave(b);
            if (b.phase >= 3) G.timers.push({ t: .28, fn: () => { if (G.boss === b && !b.dead && b.action) { b.action.baseAngle = Math.atan2(p.y - b.y, p.x - b.x); bossBladeWave(b); } } });
            act.phase = 'recover'; act.t = .72;
          }
        } else {
          act.t -= wdt; b.angle = angP;
          if (act.t <= 0) { b.action = null; b.cooldown = .36; }
        }
        break;
      }
      case 'meteor': {
        act.t -= wdt;
        let allDone = true;
        for (const m of act.marks) {
          m.age += wdt;
          if (m.age < m.delay + .3) allDone = false;
          if (!m.hit && m.age >= m.delay) {
            m.hit = true;
            addHazard({ x: m.x, y: m.y, r: m.r, r0: 20, r1: m.r, width: 22, color: '#ff9a3d', life: .38, hitPlayer: false, damage: 0 });
            spawnBurst(m.x, m.y, { color: '#ff9a3d', accent: '#fff2c0', ring: true, r0: 8, r1: m.r, ringLife: .3, sparks: 12, speed: 320, glow: 34, glowLife: .28, impact: 26, debris: 3 });
            addShake(5);
            if (Math.hypot(p.x - m.x, p.y - m.y) < m.r + 10) damagePlayer(b.dmgBase + 12 + b.phase * 2, b);
            audio.explode();
          }
        }
        b.angle = angP;
        if (allDone && act.t <= 0) { b.action = null; b.cooldown = .5; }
        else if (act.t <= -1.2) { b.action = null; b.cooldown = .4; }
        break;
      }
      default: {
        act.t -= wdt;
        if (act.t <= 0) { b.action = null; b.cooldown = .5; }
      }
    }
  } else {
    if (b.cooldown > 0) b.cooldown -= wdt;
    b.angle = angP;
    // movement
    if (d > 300) {
      b.x += Math.cos(angP) * b.speed * wdt; b.y += Math.sin(angP) * b.speed * wdt;
    } else if (d < 190) {
      b.x -= Math.cos(angP) * b.speed * .6 * wdt; b.y -= Math.sin(angP) * b.speed * .6 * wdt;
    } else {
      b.x += Math.cos(angP + Math.PI / 2 * b.strafe) * b.speed * .5 * wdt;
      b.y += Math.sin(angP + Math.PI / 2 * b.strafe) * b.speed * .5 * wdt;
    }
    clampBossPos(b);
    if (b.cooldown <= 0) bossStartAction(b);
  }
  // phase transition check
  bossPhaseThresholdCheck(b);
}

function playerPos() { return { x: p.x, y: p.y }; }
function clampBossPos(b) {
  const nm = b.radius + 22;
  if (b.x < G.arena.x + nm) { b.x = G.arena.x + nm; b.strafe *= -1; }
  if (b.x > G.arena.x + G.arena.w - nm) { b.x = G.arena.x + G.arena.w - nm; b.strafe *= -1; }
  if (b.y < G.arena.y + nm) { b.y = G.arena.y + nm; b.strafe *= -1; }
  if (b.y > G.arena.y + G.arena.h - nm) { b.y = G.arena.y + G.arena.h - nm; b.strafe *= -1; }
}

function killBoss(b) {
  if (b.dead) return;
  b.dead = true; b.action = null;
  clearBeam('boss_main'); clearBeam('boss_cross');
  run.bossKills++;
  const tpl = BOSS_TEMPLATES[b.template];
  const bonus = Math.round((280 + run.wave * 36) * G.stats.pointMul);
  run.points += bonus;
  addXp(50 + run.wave * 5, false);
  G.bullets = []; G.hazards = []; G.timers = []; G.saws = [];
  G.fx.odFlash = .95; G.fx.slowmo = Math.max(G.fx.slowmo, .55); G.fx.letterbox = 1; addFlash(.15, .07, .7); addHitstop(.24); addShake(30);
  for (let i = 0; i < 5; i++) {
    G.timers.push({ t: i * .11, fn: () => {
      const a = rand(0, TAU), rr = rand(20, b.radius + 60);
      spawnBurst(b.x + Math.cos(a) * rr, b.y + Math.sin(a) * rr, { color: i % 2 ? tpl.accent : tpl.color, accent: '#ffffff', ring: true, r0: 12, r1: rand(90, 190), ringLife: .42, sparks: 22, speed: 440, glow: 46, glowLife: .35, impact: rand(40, 70), debris: 6 });
      addShake(15); audio.explode();
    } });
  }
  spawnRing(b.x, b.y, 20, 520, tpl.accent, 14, .8); spawnRing(b.x, b.y, 30, 360, tpl.color, 10, .65);
  // kill remaining adds
  for (const e of [...G.enemies]) if (!e.dead) killEnemy(e, { waveClear: true });
  audio.bossDie();
  announce({ kicker: `${tpl.name} // ELIMINATED`, title: 'APEX DOWN', sub: `+${bonus} POINTS // FRACTURE DESTABILIZED`, color: '#ffd700', dur: 2.2, cls: 'boss' });
  G.clearing = true; G.clearTimer = 1.25;
}

/* ============================================================
   Input, lifecycle, progression, UI, and frame loop
   (restored runtime layer)
   ============================================================ */

function clearQueuedKeys() {
  if (G.keys) for (const k of Object.keys(G.keys)) G.keys[k] = false;
  G.touch.x = 0; G.touch.y = 0;
  const knob = $('touch-knob');
  if (knob) knob.style.transform = 'translate(0,0)';
}

function syncToggles() {
  const muted = !!audio.muted;
  const aimLabel = G.autoAim ? 'AUTO AIM' : 'MANUAL AIM';
  const aimTitle = $('aim-btn');
  if (aimTitle) { setText(aimTitle, aimLabel); addClassIf(aimTitle, 'manual', !G.autoAim); }
  const aimTitle2 = $('title-aim-btn');
  if (aimTitle2) { setText(aimTitle2, aimLabel); addClassIf(aimTitle2, 'manual', !G.autoAim); }
  const aimPause = $('pause-aim-btn');
  if (aimPause) { setText(aimPause, G.autoAim ? 'AIM: AUTO' : 'AIM: MANUAL'); addClassIf(aimPause, 'manual', !G.autoAim); }

  const muteLabel = muted ? 'SOUND OFF' : 'SOUND ON';
  const muteBtn = $('mute-btn');
  if (muteBtn) { setText(muteBtn, muteLabel); addClassIf(muteBtn, 'muted', muted); }
  const muteTitle = $('title-mute-btn');
  if (muteTitle) { setText(muteTitle, muteLabel); addClassIf(muteTitle, 'muted', muted); }
  const mutePause = $('pause-mute-btn');
  if (mutePause) { setText(mutePause, muted ? 'SOUND: OFF' : 'SOUND: ON'); addClassIf(mutePause, 'muted', muted); }
}

function toggleAim() {
  G.autoAim = !G.autoAim;
  syncToggles();
  audio.ui();
  if (G.state === 'playing' && p) {
    showFloatText(p.x, p.y - 40, G.autoAim ? 'AUTO AIM' : 'MANUAL AIM', '#00f0ff', 15, false);
  }
}

function toggleMute() {
  audio.ensure();
  audio.setMuted(!audio.muted);
  if (!audio.muted) audio.ui();
  syncToggles();
}

function bindEvents() {
  const on = (el, ev, fn, opts) => { if (el) el.addEventListener(ev, fn, opts); };

  // Title & modes
  on($('start-btn'), 'click', () => { audio.ensure(); audio.select(); startRun(titleClass, titleMode); });
  document.querySelectorAll('#mode-seg .seg-btn').forEach(btn => {
    on(btn, 'click', () => { audio.ensure(); selectTitleMode(btn.dataset.mode); audio.select(); });
  });
  on($('title-aim-btn'), 'click', () => { audio.ensure(); toggleAim(); });
  on($('title-mute-btn'), 'click', () => { toggleMute(); });

  // HUD toggles
  on($('aim-btn'), 'click', () => { audio.ensure(); toggleAim(); });
  on($('mute-btn'), 'click', () => { toggleMute(); });

  // Pause actions
  on($('pause-resume-btn'), 'click', () => { audio.ensure(); togglePause(); });
  on($('pause-restart-btn'), 'click', () => {
    if (!run) return;
    audio.ensure(); audio.select();
    const cls = run.classId, mode = run.initialMode || (run.mode === 'endless' ? 'endless' : 'campaign');
    startRun(cls, mode);
  });
  on($('pause-quit-btn'), 'click', () => { audio.ensure(); audio.select(); sendToTitle(); });
  on($('pause-aim-btn'), 'click', () => { audio.ensure(); toggleAim(); });
  on($('pause-mute-btn'), 'click', () => { toggleMute(); });

  // Level-up choices (delegated)
  on($('levelup-cards'), 'click', e => {
    const card = e.target && e.target.closest ? e.target.closest('.upgrade-card') : null;
    if (!card) return;
    audio.ensure();
    chooseLevelUpgrade(Number(card.dataset.index));
  });

  // Shop actions
  on($('shop-close-btn'), 'click', () => { audio.ensure(); audio.select(); closeShop(); });
  on($('shop-reroll-btn'), 'click', () => { audio.ensure(); rerollShop(); });
  const shopClick = e => {
    const btn = e.target && e.target.closest ? e.target.closest('[data-buy]') : null;
    if (!btn || btn.disabled) return;
    audio.ensure();
    const parts = String(btn.dataset.buy || '').split(':');
    if (parts.length !== 2) return;
    buyShopItem(parts[0], Number(parts[1]));
  };
  on($('shop-weapons'), 'click', shopClick);
  on($('shop-training'), 'click', shopClick);
  on($('shop-contracts'), 'click', shopClick);

  // End-screen actions
  on($('end-continue-btn'), 'click', () => {
    if (!run || !p) return;
    audio.ensure(); audio.select();
    run.hasContinued = true;
    run.mode = 'endless';
    G.state = 'playing';
    $('end-screen').classList.add('hidden');
    hideAnnounceNow();
    clearQueuedKeys();
    beginWave();
  });
  on($('end-restart-btn'), 'click', () => {
    if (!run) return;
    audio.ensure(); audio.select();
    startRun(run.classId, run.initialMode || (run.mode === 'endless' ? 'endless' : 'campaign'));
  });
  on($('end-title-btn'), 'click', () => { audio.ensure(); audio.select(); sendToTitle(); });

  // Keyboard
  const moveKeys = { w: 1, a: 1, s: 1, d: 1, arrowup: 1, arrowdown: 1, arrowleft: 1, arrowright: 1 };
  window.addEventListener('keydown', e => {
    const k = (e.key || '').toLowerCase();
    const tag = (e.target && e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea') return;

    if (moveKeys[k]) {
      G.keys[k] = true;
      if (G.state === 'playing' && (k.startsWith('arrow') || k === ' ')) e.preventDefault();
      return;
    }
    if (k === ' ' || k === 'arrowup' || k === 'arrowdown' || k === 'arrowleft' || k === 'arrowright') e.preventDefault();

    if (G.state === 'levelup') {
      if (k === '1' || k === '2' || k === '3') {
        e.preventDefault();
        if (!e.repeat) { audio.ensure(); chooseLevelUpgrade(parseInt(k, 10) - 1); }
      }
      return;
    }
    if (G.state === 'shop') {
      if ((k === 'escape' || k === 'enter') && !e.repeat) { e.preventDefault(); audio.ensure(); closeShop(); }
      return;
    }
    if (G.state === 'end') {
      if (k === 'enter' && !e.repeat) { const b = $('end-restart-btn'); if (b) b.click(); }
      return;
    }
    if (e.repeat) return;

    if (k === 'm') { toggleMute(); return; }
    if (k === 't') { audio.ensure(); toggleAim(); return; }

    if (G.state === 'title') {
      if (k === 'enter' || k === ' ') { e.preventDefault(); audio.ensure(); audio.select(); startRun(titleClass, titleMode); }
      return;
    }
    if (G.state === 'paused') {
      if (k === 'p' || k === 'escape') { e.preventDefault(); audio.ensure(); togglePause(); }
      return;
    }
    if (G.state !== 'playing') return;

    if (k === ' ' || k === 'spacebar') { e.preventDefault(); audio.ensure(); tryToggleSand(); }
    else if (k === 'shift') { e.preventDefault(); audio.ensure(); tryDash(); }
    else if (k === 'e') { audio.ensure(); tryOverdrive(); }
    else if (k === 'p' || k === 'escape') { e.preventDefault(); audio.ensure(); togglePause(); }
  });

  window.addEventListener('keyup', e => {
    const k = (e.key || '').toLowerCase();
    if (k in G.keys || moveKeys[k]) G.keys[k] = false;
  });

  // Mouse aim + right-click Sandevistan
  on(window, 'mousemove', e => {
    G.mouse.sx = e.clientX; G.mouse.sy = e.clientY;
    updateMouseWorld();
  });
  const canvas = $('game-canvas');
  on(canvas, 'mousedown', e => {
    if (e.button === 2) {
      e.preventDefault();
      audio.ensure();
      if (G.state === 'playing') tryToggleSand();
    }
  });
  on(canvas, 'contextmenu', e => e.preventDefault());
  on(window, 'resize', () => resize());

  // Touch controls
  const stick = $('touch-stick'), knob = $('touch-knob');
  let stickPointer = null;
  const updateStick = e => {
    if (!stick) return;
    const rect = stick.getBoundingClientRect();
    const cx = rect.left + rect.width / 2, cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx, dy = e.clientY - cy;
    const maxR = rect.width * .32;
    const mag = Math.hypot(dx, dy);
    const nx = mag > maxR ? dx / mag * maxR : dx;
    const ny = mag > maxR ? dy / mag * maxR : dy;
    G.touch.x = nx / maxR; G.touch.y = ny / maxR;
    if (knob) knob.style.transform = `translate(${nx * .8}px,${ny * .8}px)`;
  };
  const endStick = e => {
    if (stickPointer != null && e && e.pointerId != null && e.pointerId !== stickPointer) return;
    stickPointer = null;
    G.touch.x = 0; G.touch.y = 0;
    if (knob) knob.style.transform = 'translate(0,0)';
  };
  if (stick) {
    stick.addEventListener('pointerdown', e => {
      e.preventDefault();
      audio.ensure();
      stickPointer = e.pointerId;
      try { stick.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      updateStick(e);
    });
    stick.addEventListener('pointermove', e => {
      if (stickPointer !== e.pointerId) return;
      e.preventDefault();
      updateStick(e);
    });
    stick.addEventListener('pointerup', endStick);
    stick.addEventListener('pointercancel', endStick);
    stick.addEventListener('lostpointercapture', endStick);
  }
  document.querySelectorAll('[data-touch]').forEach(btn => {
    btn.addEventListener('pointerdown', e => {
      e.preventDefault();
      audio.ensure();
      const act = btn.dataset.touch;
      if (act === 'dash') tryDash();
      else if (act === 'sando') tryToggleSand();
      else if (act === 'overdrive') tryOverdrive();
    });
  });
  const enableTouch = () => document.body.classList.add('touch-device');
  if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) enableTouch();
  window.addEventListener('touchstart', enableTouch, { passive: true, once: true });

  // Clear held input when focus is lost; auto-pause if hidden
  window.addEventListener('blur', () => { clearQueuedKeys(); });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearQueuedKeys();
      if (G.state === 'playing') togglePause();
    }
  });
}

function updateMouseWorld() {
  clampCam();
  const z = G.view.zoom || 1;
  G.mouse.wx = G.cam.x + (G.mouse.sx - G.view.w / 2) / z;
  G.mouse.wy = G.cam.y + (G.mouse.sy - G.view.h / 2) / z;
}

function clampCam() {
  const z = G.view.zoom || 1;
  const vw = G.view.w / z, vh = G.view.h / z;
  if (vw >= G.world.w) G.cam.x = G.world.w / 2;
  else G.cam.x = clamp(G.cam.x, vw / 2, G.world.w - vw / 2);
  if (vh >= G.world.h) G.cam.y = G.world.h / 2;
  else G.cam.y = clamp(G.cam.y, vh / 2, G.world.h - vh / 2);
}

function updateCamera(dt) {
  if (!p) return;
  const k = Math.min(1, dt * 7.5);
  G.cam.x = lerp(G.cam.x, p.x, k);
  G.cam.y = lerp(G.cam.y, p.y, k);
  clampCam();
}

/* ------------------------------------------------------------
   Pause
   ------------------------------------------------------------ */
function togglePause(force) {
  if (!run || !p) return;
  if (G.state === 'playing' && force !== true) {
    G.state = 'paused';
    clearQueuedKeys();
    audio.setLoop('chainsaw', 0); audio.setLoop('beam', 0);
    $('pause-modal').classList.remove('hidden');
    syncToggles();
  } else if (G.state === 'paused' && force !== false) {
    G.state = 'playing';
    $('pause-modal').classList.add('hidden');
    syncToggles();
    if (typeof lastFrame === 'number') lastFrame = performance.now();
  }
}

/* ------------------------------------------------------------
   Wave lifecycle
   ------------------------------------------------------------ */
function beginWave() {
  if (!run || !p) return;
  run.wave++;
  run.zenkaiWaveUsed = false;
  G.clearing = false; G.clearTimer = 0; G.intermissionT = 0;
  G.enemies = []; G.boss = null; G.bullets = []; G.hazards = [];
  G.shots = []; G.saws = []; G.drones = []; G.timers = []; G.beams = [];
  G.weaponDrops = G.weaponDrops || [];
  G.fx.letterbox = 0; G.fx.slowmo = 0; G.fx.hitstop = 0;
  clearBeam('kame'); clearBeam('boss_main'); clearBeam('boss_cross');

  const isBoss = run.wave % 5 === 0;
  G.isBossWave = isBoss; run.isBossWave = isBoss;

  if (isBoss) {
    const templateIdx = Math.floor(run.wave / 5) - 1;
    run.bossTemplate = templateIdx;
    G.waveTime = 0;
    G.spawnT = 9999;
    G.addT = 6.5;
    const b = spawnBoss(templateIdx);
    audio.bossIntro();
    const tpl = BOSS_TEMPLATES[b.template];
    announce({
      kicker: `WAVE ${pad2(run.wave)} // APEX SIGNATURE`,
      title: tpl.name,
      sub: `${tpl.title} — ${tpl.tag}`,
      color: tpl.accent || tpl.color, dur: 2.35, cls: 'boss'
    });
  } else {
    G.waveTime = Math.round(25 + Math.min(12, run.wave * .9));
    G.spawnT = .45;
    G.addT = 6;
    announce({
      kicker: `${run.mode === 'endless' ? 'ENDLESS PROTOCOL' : 'CAMPAIGN PROTOCOL'} // WAVE ${pad2(run.wave)}`,
      title: `WAVE ${pad2(run.wave)}`,
      sub: run.wave === 1 ? 'PURGE THE SOURCES // SURVIVE THE FRACTURE' : (run.wave % 5 === 4 ? 'APEX SIGNATURE DETECTED NEXT WAVE' : 'PURGE THE SOURCES'),
      color: '#00f0ff', dur: 1.55, cls: 'small'
    });
  }
  if (typeof lastFrame === 'number') lastFrame = performance.now();
}

function updateTimers(wdt) {
  if (!G.timers || !G.timers.length) return;
  const due = [];
  for (let i = 0; i < G.timers.length;) {
    const tm = G.timers[i];
    tm.t -= wdt;
    if (tm.t <= 0) { G.timers.splice(i, 1); due.push(tm); }
    else i++;
  }
  for (const tm of due) {
    try { if (typeof tm.fn === 'function') tm.fn(); } catch (err) { /* keep the run alive */ }
  }
}

function updateWave(dt) {
  if (!run || !p) return;

  if (G.clearing) {
    G.clearTimer -= dt;
    if (G.clearTimer <= 0) { G.clearTimer = 0; G.clearing = false; waveClear(); }
    return;
  }

  if (G.isBossWave) {
    if (G.boss && !G.boss.dead) {
      G.addT -= dt;
      if (G.addT <= 0) {
        G.addT = Math.max(6.0, 8.5 - run.wave * .05);
        const alive = G.enemies.filter(e => !e.dead).length;
        const cap = run.wave >= 15 ? 6 : 4;
        if (alive < cap) {
          const pool = spawnPoolForWave(run.wave).filter(o => run.wave >= 10 || o.kind !== 'aegis');
          const pickO = weightedPick(pool, o => o.w);
          if (pickO) {
            const n = run.wave >= 10 ? 2 : 1;
            for (let i = 0; i < n; i++) spawnEnemyAtEdge(pickO.kind);
          }
        }
      }
    }
    return;
  }

  G.waveTime = Math.max(0, G.waveTime - dt);
  G.spawnT -= dt;
  const wave = run.wave;
  const cap = Math.min(46, 16 + wave * 2);
  const interval = Math.max(.4, 1.22 - wave * .034);
  if (G.spawnT <= 0) {
    const active = G.enemies.filter(e => !e.dead && e.spawnT <= 0).length;
    if (active < cap) {
      let batch = 1 + (wave >= 8 && Math.random() < .45 ? 1 : 0) + (wave >= 15 && Math.random() < .3 ? 1 : 0);
      for (let i = 0; i < batch; i++) spawnWaveEnemy();
    }
    G.spawnT = interval * rand(.72, 1.18);
  }

  if (G.waveTime <= 0) {
    for (const e of [...G.enemies]) if (!e.dead) killEnemy(e, { waveClear: true });
    G.enemies = []; G.bullets = []; G.hazards = []; G.shots = []; G.saws = [];
    G.clearing = true; G.clearTimer = .85;
    audio.waveClear();
    announce({
      kicker: `WAVE ${pad2(run.wave)} // PURGE COMPLETE`,
      title: 'WAVE CLEAR',
      sub: 'SALVAGE POINTS // XP SHARDS AUTO-COLLECTED',
      color: '#00f0ff', dur: 1.45, cls: 'small'
    });
  }
}

function killEnemy(e, opts) {
  if (!e || e.dead) return;
  e.dead = true;
  opts = opts || {};
  if (opts.waveClear) {
    spawnBurst(e.x, e.y, {
      color: e.elite ? '#ffd700' : e.color, accent: '#ffffff', ring: e.elite,
      r0: 6, r1: e.elite ? 84 : 38, ringLife: .25, sparks: e.elite ? 12 : 4,
      speed: 220, glow: e.elite ? 26 : 14, glowLife: .22, impact: e.elite ? 18 : 0, debris: e.elite ? 3 : 0
    });
    return;
  }
  if (!run || !p) return;

  run.kills++;
  const pts = Math.max(1, Math.round((e.pts || 5) * G.stats.pointMul));
  run.points += pts;
  if (e.elite > 0) run.eliteKills++;

  dropXp(e.x, e.y, e.xp || 4, e.elite ? '#ffd700' : e.color, e.elite);

  // Vital Tap
  if (G.stats.hpSteal > 0 && p.hp < p.maxHp) healPlayer(G.stats.hpSteal, true);

  // Blood orbs / Blood Devil pact on close kills
  const cls = CLASSES[run.classId];
  const closeKill = !!(opts.close || opts.melee);
  if (closeKill) {
    const hasOrb = !!(cls.base.bloodOrbs || G.stats.bloodPact > 0);
    if (hasOrb) {
      const heal = 4 + (G.stats.bloodPact > 0 ? Math.max(2, Math.round(p.maxHp * .025)) : 0);
      const a = rand(0, TAU), sp = rand(55, 150);
      G.bloodOrbs.push({
        x: e.x + rand(-7, 7), y: e.y + rand(-7, 7),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
        heal, age: 0, seed: rand(0, 6), dead: false
      });
      if (G.stats.bloodPact > 0) healPlayer(p.maxHp * .025 * G.stats.bloodPact, true);
    }
  }

  addHype(e.elite ? 3.2 : 1.1);
  spawnBurst(e.x, e.y, {
    color: e.elite ? '#ffd700' : e.color, accent: '#ffffff', ring: e.elite,
    r0: 8, r1: e.elite ? 92 : 42, ringLife: .28, width: e.elite ? 7 : 4,
    sparks: e.elite ? 18 : 7, speed: e.elite ? 340 : 215,
    glow: e.elite ? 36 : 18, glowLife: .25, impact: e.elite ? 26 : 12,
    debris: e.elite ? 6 : 2
  });
  addShake(e.elite ? 8 : 1.4);
  addText(e.x, e.y - e.radius - 12, '+' + pts, '#ffd700', e.elite ? 17 : 12, false);
  audio.enemyDie();
  if (e.elite) {
    addFlash(rand(-.5, .5), .04, .35);
    audio.crit();
  }
}

function waveClear() {
  if (!run || !p) return;

  // Auto-collect all remaining XP shards at wave end
  for (const s of G.shards) {
    if (!s.dead) { s.dead = true; addXp(s.value * G.stats.xpMul, true); }
  }
  G.shards = [];
  G.bloodOrbs = [];
  G.bullets = []; G.hazards = []; G.shots = []; G.saws = []; G.drones = [];
  G.shots = [];
  run.waveTime = 0;
  run.wavesCleared = Math.max(run.wavesCleared || 0, run.wave);

  const bonus = Math.round((28 + run.wave * 11) * G.stats.pointMul);
  run.points += bonus;
  toast(`<b>WAVE ${pad2(run.wave)} SALVAGE</b> // +${bonus} PTS`, '#00f0ff');

  if (run.mode === 'campaign' && run.wave >= 20 && !run.hasContinued) {
    victory();
    return;
  }

  run.pendingShopFlag = true;
  if (run.pendingLevels > 0) openLevelUp();
  else openShop();
}

/* ------------------------------------------------------------
   Level-up choices
   ------------------------------------------------------------ */
function rarityWeightsForWave() {
  const idx = clamp(Math.floor(Math.max(0, run.wave - 1) / 6), 0, RARITY_WEIGHTS_BY_WAVE.length - 1);
  return RARITY_WEIGHTS_BY_WAVE[idx];
}

function rollLevelChoices() {
  const weights = rarityWeightsForWave();
  const pool = UPGRADE_IDS.filter(id => !UPGRADES[id].contract && upgradeAvailable(id));
  const out = [];
  while (out.length < 3 && pool.length) {
    const id = weightedPick(pool, uid => weights[UPGRADES[uid].rarity] || 1);
    if (!id) break;
    out.push(id);
    pool.splice(pool.indexOf(id), 1);
  }
  return out;
}

function openLevelUp() {
  if (!run || !p || G.state === 'levelup') return;
  G.state = 'levelup';
  clearQueuedKeys();
  audio.setLoop('chainsaw', 0); audio.setLoop('beam', 0);
  G.levelChoices = rollLevelChoices();

  if (!G.levelChoices.length) {
    // Everything maxed: award a fallback bonus instead of stalling.
    run.pendingLevels = Math.max(0, run.pendingLevels - 1);
    run.points += 150;
    healPlayer(p.maxHp, true);
    toast('<b>SYSTEM SATURATED</b> // +150 PTS // FULL REPAIR', '#ffd700');
    if (run.pendingLevels > 0) { openLevelUp(); return; }
    G.state = 'playing';
    if (run.pendingShopFlag) { run.pendingShopFlag = false; openShop(); }
    return;
  }

  const sub = $('levelup-sub'); if (sub) sub.textContent = `LEVEL ${run.level}`;
  const q = $('levelup-queue');
  if (q) q.textContent = run.pendingLevels > 1 ? `${run.pendingLevels} LEVELS QUEUED` : '';

  const grid = $('levelup-cards');
  if (grid) {
    grid.innerHTML = G.levelChoices.map((id, i) => {
      const u = UPGRADES[id];
      const rar = RARITY[u.rarity] || RARITY.common;
      const cur = upLv(id);
      return `<button class="upgrade-card rarity-${u.rarity}" data-index="${i}" style="--rc:${rar.color}">
        <div class="uc-top"><span class="uc-rarity">${rar.label}</span><span class="uc-key">${i + 1}</span></div>
        <div class="uc-art">${icon(u.icon)}<span class="uc-kind">${u.contract ? 'DEVIL DEAL' : 'PASSIVE'}</span></div>
        <div class="uc-source">${u.source || 'NEON RONIN // ASCENSION PROTOCOL'}</div>
        <div class="uc-name">${u.name}</div>
        <p class="uc-desc">${u.desc}</p>
        <div class="uc-foot"><span class="take">CHOOSE // ${i + 1}</span><span class="uc-stacks">LV ${cur} / ${u.max}</span></div>
      </button>`;
    }).join('');
  }
  $('levelup-modal').classList.remove('hidden');
  audio.levelUp();
  spawnRing(p.x, p.y, 18, 150, '#ffd700', 6, .45);
  spawnBurst(p.x, p.y, { color: '#ffd700', accent: '#ffffff', ring: true, r0: 16, r1: 120, sparks: 16, speed: 280, glow: 36, glowLife: .3 });
}

function chooseLevelUpgrade(idx) {
  if (G.state !== 'levelup' || !run) return;
  const id = G.levelChoices[idx];
  if (!id) return;
  const u = UPGRADES[id];
  applyUpgrade(id);
  audio.select();
  toast(`<b>${u.name.toUpperCase()}</b> // ${u.desc}`, u.rarity === 'iconic' ? '#ffd700' : (RARITY[u.rarity] || RARITY.common).color);
  showFloatText(p.x, p.y - 48, u.name.toUpperCase(), (RARITY[u.rarity] || RARITY.common).color, 18, true);
  run.pendingLevels = Math.max(0, run.pendingLevels - 1);
  G.levelChoices = [];
  $('levelup-modal').classList.add('hidden');

  if (run.pendingLevels > 0) {
    G.state = 'playing';
    openLevelUp();
  } else {
    G.state = 'playing';
    if (run.pendingShopFlag) {
      run.pendingShopFlag = false;
      openShop();
    }
  }
  if (typeof lastFrame === 'number') lastFrame = performance.now();
}

/* ------------------------------------------------------------
   Black market shop
   ------------------------------------------------------------ */
function shopPrice(base, wave, scale) {
  return Math.max(5, Math.round(base * (scale || 1) / 5) * 5);
}

function generateShopStock() {
  const wave = run.wave;
  const scale = 1 + Math.max(0, wave - 1) * .045;

  // Weapon forge stock — 3 offers, unique IDs
  const remaining = [...WEAPON_IDS];
  const weapons = [];
  for (let i = 0; i < 3 && remaining.length; i++) {
    const id = pick(remaining);
    remaining.splice(remaining.indexOf(id), 1);
    const def = WEAPONS[id];
    let tier = 1;
    if (wave >= 14 && Math.random() < .28) tier = 2;
    else if (wave >= 7 && Math.random() < .18) tier = 2;
    const price = shopPrice(def.price * (tier === 2 ? 2.15 : 1), wave, scale);
    weapons.push({ id, tier, price, bought: false });
  }

  // Training stock — weighted toward unmaxed upgrades
  const weights = rarityWeightsForWave();
  const trainPool = UPGRADE_IDS.filter(id => !UPGRADES[id].contract && upgradeAvailable(id));
  const training = [];
  if (p && p.hp < p.maxHp - 1) {
    training.push({ id: 'repair', price: SHOP_REPAIR.price, bought: false });
  }
  while (training.length < 5 && trainPool.length) {
    const id = weightedPick(trainPool, uid => weights[UPGRADES[uid].rarity] || 1);
    if (!id) break;
    trainPool.splice(trainPool.indexOf(id), 1);
    const u = UPGRADES[id], cur = upLv(id);
    const price = shopPrice(u.price * (1 + cur * .08), wave, scale);
    training.push({ id, price, bought: false });
  }

  // Devil contracts — up to 2 unowned pacts
  const contractPool = CONTRACT_IDS.filter(id => !upLv(id));
  const contracts = [];
  while (contracts.length < 2 && contractPool.length) {
    const id = pick(contractPool);
    contractPool.splice(contractPool.indexOf(id), 1);
    const u = UPGRADES[id];
    const price = shopPrice(u.price, wave, 1 + Math.max(0, wave - 1) * .025);
    contracts.push({ id, price, bought: false });
  }
  return { weapons, training, contracts };
}

function rollShop(fresh) {
  if (!run) return;
  if (!run.shop || fresh) run.shop = { rerolls: 0, stock: null };
  run.shop.stock = generateShopStock();
}

function shopItemMeta(kind, item) {
  if (kind === 'weapon') {
    const def = WEAPONS[item.id];
    return {
      name: def.name, rarity: def.rarity, icon: def.icon, desc: def.desc,
      source: def.source, pill: `TIER ${TIER_NAMES[item.tier - 1]}`
    };
  }
  if (kind === 'training') {
    if (item.id === 'repair') {
      return {
        name: SHOP_REPAIR.name, rarity: SHOP_REPAIR.rarity, icon: SHOP_REPAIR.icon,
        desc: SHOP_REPAIR.desc, source: 'FIELD MEDIC // SAFE HOUSE',
        pill: `RESTORE ${Math.ceil(p.maxHp * .35)} HP`
      };
    }
    const u = UPGRADES[item.id];
    return {
      name: u.name, rarity: u.rarity, icon: u.icon, desc: u.desc,
      source: u.source || 'NEON RONIN // TRAINING', pill: `LV ${upLv(item.id)}/${u.max}`
    };
  }
  const u = UPGRADES[item.id];
  return {
    name: u.name, rarity: u.rarity, icon: u.icon, desc: u.desc,
    source: u.source || 'DEVIL CONTRACT', pill: 'DEVIL DEAL'
  };
}

function shopItemAvailable(kind, item) {
  if (!item || item.bought) return false;
  if (run.points < item.price) return false;
  if (kind === 'weapon') return canAddWeapon(item.id, item.tier);
  if (kind === 'training') {
    if (item.id === 'repair') return !!(p && p.hp < p.maxHp - .5);
    return upgradeAvailable(item.id);
  }
  if (kind === 'contract') return upLv(item.id) === 0;
  return false;
}

function renderShopItem(kind, item, index) {
  const meta = shopItemMeta(kind, item);
  const rar = RARITY[meta.rarity] || RARITY.common;
  const avail = shopItemAvailable(kind, item);
  const classes = ['shop-item', `rarity-${meta.rarity}`];
  if (kind === 'contract') classes.push('contract');
  if (item.bought) classes.push('sold');

  const pills = [`<span class="si-pill">${meta.pill}</span>`];
  if (kind === 'weapon') {
    const cnt = run.weapons.filter(w => w.id === item.id && w.tier === item.tier).length;
    if (cnt > 0) pills.push(`<span class="si-pill alt">MERGE ×${cnt}</span>`);
    if (hasMatchingWeapon(item.id, item.tier) && run.weapons.length >= 6) pills.push('<span class="si-pill">AUTO-MERGE</span>');
    if (!canAddWeapon(item.id, item.tier)) pills.push('<span class="si-pill warn">SLOTS FULL</span>');
  } else if (kind === 'training') {
    if (item.id === 'repair') pills.push(`<span class="si-pill warn">HP ${Math.ceil(p.hp)}/${p.maxHp}</span>`);
    else {
      const u = UPGRADES[item.id];
      const cur = upLv(item.id);
      if (cur >= u.max) pills.push('<span class="si-pill warn">MAXED</span>');
    }
  } else if (upLv(item.id) > 0) {
    pills.push('<span class="si-pill alt">OWNED</span>');
  }

  const desc = (meta.desc || '').replace(/\. /g, '.<br>');
  return `<div class="${classes.join(' ')}" style="--rc:${rar.color}">
    <div class="si-ico">${icon(meta.icon)}</div>
    <div class="si-body">
      <div class="si-top"><span class="si-name">${meta.name}</span><span class="si-rarity">${rar.label}</span>${pills.join('')}</div>
      <div class="si-desc">${desc}</div>
      <span class="si-source">${meta.source || ''}</span>
    </div>
    <button class="buy-btn" data-buy="${kind}:${index}" ${avail ? '' : 'disabled'}><small>BUY</small><b>${item.price}</b></button>
  </div>`;
}

function renderShop() {
  if (!run || !run.shop || !run.shop.stock) return;
  const stock = run.shop.stock;
  setText($('shop-points'), R.fmt(run.points));
  setText($('shop-next-wave'), `WAVE ${pad2(run.wave + 1)}`);
  const nextBoss = (run.wave + 1) % 5 === 0;
  const hint = $('shop-hint');
  if (hint) {
    hint.classList.toggle('gold', nextBoss);
    hint.innerHTML = nextBoss
      ? `<b>APEX SIGNATURE INCOMING</b> // Wave ${pad2(run.wave + 1)} is a boss wave. Upgrade weapons, stack contracts, and spend your points before deployment.`
      : `<b>SAFE HOUSE OPEN</b> // Spend points on permanent run upgrades. Two identical weapons at the same tier <b>AUTO-MERGE</b>; reroll stock for ${25 + (run.shop.rerolls || 0) * 20} points.`;
  }

  const wEl = $('shop-weapons'), tEl = $('shop-training'), cEl = $('shop-contracts');
  if (wEl) wEl.innerHTML = stock.weapons.length
    ? stock.weapons.map((it, i) => renderShopItem('weapon', it, i)).join('')
    : '<div class="shop-empty">FORGE EMPTY // ALL STOCK ACQUIRED</div>';
  if (tEl) tEl.innerHTML = stock.training.length
    ? stock.training.map((it, i) => renderShopItem('training', it, i)).join('')
    : '<div class="shop-empty">NO TRAINING AVAILABLE // ALL MAXED</div>';
  if (cEl) cEl.innerHTML = stock.contracts.length
    ? stock.contracts.map((it, i) => renderShopItem('contract', it, i)).join('')
    : '<div class="shop-empty">NO UNBOUND DEVIL CONTRACTS REMAIN</div>';

  // Owned build chips
  const owned = $('shop-owned');
  if (owned) {
    const chips = ['<span class="own-label">ACTIVE BUILD</span>'];
    for (const w of run.weapons) {
      const def = WEAPONS[w.id];
      chips.push(`<span class="own-chip" style="color:${def.color};border-color:${TIER_COLORS[w.tier - 1]}">${def.name} ${TIER_NAMES[w.tier - 1]}</span>`);
    }
    for (const id of UPGRADE_IDS) {
      const lv = upLv(id);
      if (!lv) continue;
      const u = UPGRADES[id];
      chips.push(`<span class="own-chip ${u.contract ? 'contract' : 'up'}">${u.short || u.name}${lv > 1 ? ' ×' + lv : ''}</span>`);
    }
    owned.innerHTML = chips.join('');
  }

  const cost = 25 + (run.shop.rerolls || 0) * 20;
  setText($('shop-reroll-cost'), String(cost));
  const rb = $('shop-reroll-btn');
  if (rb) rb.disabled = run.points < cost;
}

function openShop() {
  if (!run || !p) return;
  G.state = 'shop';
  clearQueuedKeys();
  audio.setLoop('chainsaw', 0); audio.setLoop('beam', 0);
  rollShop(true);
  renderShop();
  $('shop-modal').classList.remove('hidden');
  audio.ui();
}

function buyShopItem(kind, index) {
  if (G.state !== 'shop' || !run || !run.shop || !run.shop.stock) return;
  const list = run.shop.stock[kind === 'weapon' ? 'weapons' : kind === 'contract' ? 'contracts' : 'training'];
  const item = list && list[index];
  if (!item || item.bought) { audio.error(); return; }
  if (!shopItemAvailable(kind, item)) {
    audio.error();
    if (run.points < item.price) toast('<b>INSUFFICIENT POINTS</b> // SALVAGE MORE WAVES', '#ff5a7a');
    else if (kind === 'weapon') toast('<b>WEAPON SLOTS FULL</b> // BUY A MATCHING TIER TO AUTO-MERGE', '#ff5a7a');
    else if (kind === 'training' && item.id === 'repair') toast('<b>HP ALREADY FULL</b>', '#ff5a7a');
    else toast('<b>ALREADY MAXED</b>', '#ff5a7a');
    return;
  }
  run.points -= item.price;
  item.bought = true;

  if (kind === 'weapon') {
    const def = WEAPONS[item.id];
    addWeapon(item.id, item.tier);
    audio.buy();
    addShake(4);
    toast(`<b>FORGED</b> // ${def.name.toUpperCase()} TIER ${TIER_NAMES[item.tier - 1]}`, def.color);
  } else if (kind === 'training') {
    if (item.id === 'repair') {
      const heal = Math.ceil(p.maxHp * .35);
      healPlayer(heal, true);
      audio.heart();
      toast(`<b>FIELD REPAIR</b> // +${heal} HP`, '#57ff9a');
    } else {
      const u = UPGRADES[item.id];
      applyUpgrade(item.id);
      audio.buy();
      toast(`<b>TRAINING COMPLETE</b> // ${u.name.toUpperCase()} LV ${upLv(item.id)}`, '#ffd700');
    }
  } else {
    const u = UPGRADES[item.id];
    applyUpgrade(item.id);
    audio.buy();
    audio.merge();
    showFloatText(p.x, p.y - 48, 'DEVIL PACT SEALED', '#ff3b5c', 20, true);
    toast(`<b>DEVIL CONTRACT SIGNED</b> // ${u.name.toUpperCase()}`, '#ff3b5c');
  }
  renderShop();
  updateHUD();
}

function rerollShop() {
  if (G.state !== 'shop' || !run || !run.shop) return;
  const cost = 25 + (run.shop.rerolls || 0) * 20;
  if (run.points < cost) { audio.error(); toast('<b>INSUFFICIENT POINTS</b> // REROLL DENIED', '#ff5a7a'); return; }
  run.points -= cost;
  run.shop.rerolls++;
  rollShop(false);
  renderShop();
  audio.buy();
  updateHUD();
}

function closeShop() {
  if (G.state !== 'shop' || !run) return;
  $('shop-modal').classList.add('hidden');
  G.state = 'playing';
  clearQueuedKeys();
  if (typeof lastFrame === 'number') lastFrame = performance.now();
  beginWave();
}

/* ------------------------------------------------------------
   End screens
   ------------------------------------------------------------ */
function sourceLabel(source) {
  if (!source) return '';
  if (source.isBoss) {
    const tpl = BOSS_TEMPLATES[source.template];
    return tpl ? tpl.name : 'an Apex boss';
  }
  if (source.kind) {
    const def = ENEMY_BASE[source.kind];
    return def ? def.name : 'a Fracture enemy';
  }
  if (source.type) return 'a stray Fracture projectile';
  return '';
}

function populateEnd(victory) {
  if (!run) return;
  const cls = CLASSES[run.classId];
  const inner = document.querySelector('.end-inner');
  if (inner) inner.classList.toggle('victory', !!victory);
  const kicker = $('end-kicker');
  const title = $('end-title');
  const quote = $('end-quote');
  if (victory) {
    if (kicker) kicker.innerHTML = `<span>CAMPAIGN CLEARED</span> // FRACTURE SEALED`;
    if (title) title.innerHTML = `THE FRACTURE <em>IS BROKEN</em>`;
    if (quote) quote.textContent = `${cls.name} cut through four Apex signatures and sealed the Fracture at Wave 20. The rooftop falls silent — for now. The Endless Protocol is still open if you want to see how deep the rabbit hole goes.`;
  } else {
    if (kicker) kicker.innerHTML = `<span>RUN TERMINATED</span> // WAVE ${pad2(run.wave)}`;
    if (title) title.innerHTML = `DEVOURED BY THE <em>FRACTURE</em>`;
    const src = sourceLabel(G._lastSource);
    if (quote) quote.textContent = src
      ? `${src} cut the signal at Wave ${pad2(run.wave)}. The rooftop remembers every scar — recalibrate, reforge, and run it back.`
      : `The Fracture swallowed another runner at Wave ${pad2(run.wave)}. The rooftop remembers every scar — recalibrate, reforge, and run it back.`;
  }

  const tiles = [
    ['WAVE REACHED', pad2(run.wave), '#00f0ff'],
    ['LEVEL', run.level, '#ffd700'],
    ['POINTS', R.fmt(run.points), '#ffd700'],
    ['KILLS', R.fmt(run.kills), '#ff39c6'],
    ['TIME SURVIVED', fmtTime(run.time), '#9dff3c'],
    ['DAMAGE DEALT', R.fmt(run.damage), '#ff7a18'],
    ['BOSSES FELLED', run.bossKills, '#ff1e56'],
    ['ARCHETYPE', cls.name, cls.color]
  ];
  const stats = $('end-stats');
  if (stats) stats.innerHTML = tiles.map(t => `<div class="stat-tile" style="--tc:${t[2]}"><span>${t[0]}</span><b>${t[1]}</b></div>`).join('');

  const cont = $('end-continue-btn');
  if (cont) {
    const show = !!victory && run.mode === 'campaign' && !run.hasContinued;
    cont.classList.toggle('hidden', !show);
  }
}

function showEnd(victory) {
  G.state = 'end';
  clearQueuedKeys();
  audio.setLoop('chainsaw', 0); audio.setLoop('beam', 0);
  G.loopVals.chainsaw = 0; G.loopVals.beam = 0;
  hideAnnounceNow();
  ['levelup-modal', 'shop-modal', 'pause-modal'].forEach(id => { const el = $(id); if (el) el.classList.add('hidden'); });
  populateEnd(victory);
  const end = $('end-screen');
  if (end) end.classList.remove('hidden');
  syncToggles();
}

function gameOver(source) {
  if (!run || !p) return;
  if (G.state === 'end') return;
  G._lastSource = source || null;
  run.victory = false;
  run.wavesCleared = Math.max(run.wavesCleared || 0, Math.max(0, run.wave - 1));
  recordBest(false);
  audio.gameOver();
  audio.updateMusic('menu', false);
  showEnd(false);
}

function victory() {
  if (!run || !p) return;
  if (G.state === 'end') return;
  run.victory = true;
  run.wavesCleared = Math.max(run.wavesCleared || 0, run.wave);
  recordBest(true);
  audio.victory();
  audio.updateMusic('menu', false);
  spawnRing(p.x, p.y, 30, 560, '#ffd700', 14, .85);
  spawnBurst(p.x, p.y, { color: '#ffd700', accent: '#ffffff', ring: true, r0: 20, r1: 320, sparks: 40, speed: 520, glow: 60, glowLife: .5 });
  showEnd(true);
}

/* ------------------------------------------------------------
   HUD
   ------------------------------------------------------------ */
let hudDpsT = 0, hudDpsVal = 0;

function updateHUD() {
  if (!run || !p) return;
  const cls = CLASSES[run.classId];
  const s = G.stats;

  setText($('hud-class'), cls.name);
  setText($('hud-level'), 'LV ' + run.level);
  const odTag = $('hud-overdrive-tag');
  if (odTag) odTag.classList.toggle('hidden', !(p.overdrive > 0));

  // HP
  const hpFrac = clamp(p.hp / p.maxHp, 0, 1);
  const ghostFrac = clamp(p.hpGhost / p.maxHp, 0, 1);
  setWidth($('hp-fill'), hpFrac);
  setWidth($('hp-ghost'), ghostFrac);
  setText($('hp-text'), Math.ceil(p.hp) + ' / ' + p.maxHp);
  const hpRow = document.querySelector('.stat-row.hp');
  if (hpRow) hpRow.classList.toggle('low', hpFrac < .3);

  // Sandevistan
  setWidth($('sando-fill'), clamp(p.sando / 100, 0, 1));
  const sandoTxt = $('sando-text');
  if (sandoTxt) {
    const html = p.freeSand > 0
      ? `FREE ${p.freeSand.toFixed(1)}s <em>SPACE</em>`
      : `${Math.round(p.sando)}% <em>SPACE</em>`;
    setHTML(sandoTxt, html);
  }
  const sandoRow = document.querySelector('.stat-row.sando');
  if (sandoRow) sandoRow.classList.toggle('active', !!p.isSand);

  // Heat
  setWidth($('heat-fill'), clamp(p.heat / 100, 0, 1));
  setText($('heat-text'), Math.round(p.heat) + '%');
  const heatRow = $('heat-row');
  if (heatRow) {
    heatRow.classList.toggle('overclock', (p.overdrive > 0 || p.heat >= 70) && p.overheated <= 0);
    heatRow.classList.toggle('overheat', p.overheated > 0);
  }

  // Hype
  setWidth($('hype-fill'), clamp(p.hype / 100, 0, 1));
  const hypeTxt = $('hype-text');
  if (hypeTxt) {
    const html = p.overdrive > 0
      ? `OVERDRIVE ${p.overdrive.toFixed(1)}s <em>E</em>`
      : `${Math.floor(p.hype)}% <em>E</em>`;
    setHTML(hypeTxt, html);
  }
  const hypeRow = $('hype-row');
  if (hypeRow) {
    hypeRow.classList.toggle('ready', p.hype >= 100 && p.overdrive <= 0);
    hypeRow.classList.toggle('active', p.overdrive > 0);
  }

  // Buff chips
  const chips = [];
  if (p.overdrive > 0) chips.push(`<span class="buff-chip gold">OVERDRIVE ${Math.ceil(p.overdrive)}s</span>`);
  if (p.overheated > 0) chips.push(`<span class="buff-chip red">MELTDOWN ${p.overheated.toFixed(1)}s</span>`);
  else if (p.heat >= 70) chips.push(`<span class="buff-chip red">HEAT ${Math.round(p.heat)}%</span>`);
  if (run.zenkaiStacks > 0) chips.push(`<span class="buff-chip pink">ZENKAI ×${run.zenkaiStacks}</span>`);
  if (p.barrier > 0) chips.push(`<span class="buff-chip cyan">BARRIER ×${p.barrier}</span>`);
  else if (s.barrier > 0) chips.push(`<span class="buff-chip">BARRIER ${Math.max(0, p.barrierCd).toFixed(1)}s</span>`);
  if (p.isSand) chips.push(`<span class="buff-chip cyan">SANDEVISTAN</span>`);
  if (s.crimsonEngine > 0 && hpFrac < .5) chips.push(`<span class="buff-chip red">CRIMSON ENGINE</span>`);
  if (s.limiter > 0) chips.push(`<span class="buff-chip gold">LIMITER +${Math.round(Math.min(1, p.timeSinceHit * .04) * 100)}%</span>`);
  if (s.immortal > 0 && !p.immortalUsed) chips.push(`<span class="buff-chip gold">UNDYING READY</span>`);
  if (s.afterimage > 0) chips.push(`<span class="buff-chip pink">AFTERIMAGE</span>`);
  const buffRow = $('buff-row');
  if (buffRow) setHTML(buffRow, chips.join(''));

  // Center wave info
  const modeTag = $('hud-mode-tag');
  if (modeTag) modeTag.textContent = run.mode === 'endless' ? 'ENDLESS' : 'CAMPAIGN';
  setText($('hud-wave'), pad2(run.wave));
  setText($('hud-wave-max'), run.mode === 'endless' ? ' / ∞' : ' /20');

  const timerEl = $('hud-timer');
  if (timerEl) {
    let timerTxt = fmtTime(G.waveTime), low = false, ot = false;
    if (G.clearing) { timerTxt = 'CLEAR'; ot = true; }
    else if (G.isBossWave) timerTxt = G.boss && G.boss.dead ? 'DOWN' : 'BOSS';
    else low = G.waveTime <= 5 && G.waveTime > 0;
    setText(timerEl, timerTxt);
    addClassIf(timerEl, 'low', low);
    addClassIf(timerEl, 'overtime', ot);
  }

  const statusEl = $('hud-wave-status');
  if (statusEl) {
    let st = 'PURGE THE SOURCES', warn = false, danger = false;
    if (G.clearing) { st = 'WAVE CLEAR // SALVAGE'; warn = true; }
    else if (G.isBossWave) { st = G.boss && !G.boss.dead ? 'ELIMINATE THE APEX' : 'APEX DOWN'; danger = true; }
    else if (G.waveTime <= 5) { st = 'HURRY // PURGE'; danger = true; }
    else if (G.waveTime <= 12) { st = 'SOURCES ESCALATING'; warn = true; }
    setText(statusEl, st);
    addClassIf(statusEl, 'warn', warn);
    addClassIf(statusEl, 'danger', danger);
  }

  // Boss bar
  const bossBar = $('boss-bar');
  const showBoss = !!(G.boss && !G.boss.dead && G.isBossWave);
  if (bossBar) bossBar.classList.toggle('hidden', !showBoss);
  if (showBoss) {
    const tpl = BOSS_TEMPLATES[G.boss.template];
    setText($('boss-name'), tpl.name);
    setText($('boss-phase'), `PHASE ${roman(G.boss.phase)} // ${tpl.phaseNames[G.boss.phase - 1] || ''}`);
    setWidth($('boss-fill'), clamp(G.boss.hp / G.boss.maxHp, 0, 1));
  }

  // Score / DPS
  setText($('hud-points'), R.fmt(run.points));
  setText($('hud-kills'), run.kills + ' KILLS');
  G.fpsT = (G.fpsT || 0);
  hudDpsT -= 1 / 60;
  if (hudDpsT <= 0) {
    hudDpsT = .2;
    const cutoff = G.time - 3;
    while (G.dmgWindow.length && G.dmgWindow[0].t < cutoff) G.dmgWindow.shift();
    let sum = 0;
    for (const d of G.dmgWindow) sum += d.d;
    hudDpsVal = sum / 3;
  }
  setText($('hud-dps'), 'DPS ' + R.fmt(hudDpsVal));

  // Weapon slots (6)
  const slots = [];
  for (let i = 0; i < 6; i++) {
    const w = run.weapons[i];
    if (!w) { slots.push('<div class="wslot empty"></div>'); continue; }
    const def = WEAPONS[w.id];
    slots.push(`<div class="wslot" style="--wc:${def.color};--tc:${TIER_COLORS[w.tier - 1]}">
      <div class="w-ico">${icon(def.icon)}</div>
      <div class="w-info"><span class="w-name">${def.name.toUpperCase()}</span><span class="w-tier"><i></i>TIER ${TIER_NAMES[w.tier - 1]}</span></div>
    </div>`);
  }
  setHTML($('hud-weapons'), slots.join(''));

  // XP
  setText($('hud-xp-level'), String(run.level));
  setText($('hud-xp-text'), Math.floor(run.xp) + ' / ' + run.xpNext + ' XP' + (run.pendingLevels > 0 ? ' // LEVEL UP!' : ''));
  setWidth($('xp-fill'), clamp(run.xp / Math.max(1, run.xpNext), 0, 1));
}

/* ------------------------------------------------------------
   Music routing
   ------------------------------------------------------------ */
function updateMusic() {
  let mode = 'menu';
  if (G.state === 'title' || G.state === 'end') mode = 'menu';
  else if (G.state === 'playing') {
    if (p && p.overdrive > 0) mode = 'od';
    else if (G.boss && !G.boss.dead) mode = 'boss';
    else mode = 'combat';
  } else mode = 'calm';
  audio.updateMusic(mode, G.state === 'playing');
}

/* ------------------------------------------------------------
   World rendering extras + full scene
   ------------------------------------------------------------ */
function drawShots(ctx, time) {
  if (!G.shots || !G.shots.length) return;
  for (const s of G.shots) {
    if (s.dead) continue;
    const r = s.big ? 13 : 8;
    const ang = Math.atan2(s.vy, s.vx);
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.globalCompositeOperation = 'lighter';
    const tailLen = s.big ? 48 : 34;
    const lg = ctx.createLinearGradient(-Math.cos(ang) * tailLen, -Math.sin(ang) * tailLen, 0, 0);
    lg.addColorStop(0, R.hexA(s.color, 0));
    lg.addColorStop(1, R.hexA(s.color, .6));
    ctx.strokeStyle = lg; ctx.lineWidth = r * 1.25; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(-Math.cos(ang) * tailLen, -Math.sin(ang) * tailLen); ctx.lineTo(0, 0); ctx.stroke();
    const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.5);
    gr.addColorStop(0, '#ffffff');
    gr.addColorStop(.3, s.accent || '#ffffff');
    gr.addColorStop(.62, R.hexA(s.color, .9));
    gr.addColorStop(1, R.hexA(s.color, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r * 2.3, 0, R.TAU); ctx.fill();
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(0, 0, r * .58, 0, R.TAU); ctx.fill();
    ctx.strokeStyle = R.hexA(s.accent || '#fff', .75); ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, r * (1.25 + Math.sin(time * 12 + (s.seed || 0)) * .16), 0, R.TAU); ctx.stroke();
    ctx.restore();
  }
}

function drawBullets(ctx, time) {
  if (!G.bullets || !G.bullets.length) return;
  for (const b of G.bullets) {
    if (b.dead) continue;
    const r = b.r || 8;
    ctx.save();
    ctx.translate(b.x, b.y);
    if (b.type === 'blade') {
      ctx.rotate(b.rot || 0);
      ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = b.color; ctx.shadowBlur = 16;
      ctx.fillStyle = R.hexA(b.color, .85);
      ctx.beginPath(); ctx.arc(0, 0, r * 1.15, -1.05, 1.05); ctx.arc(0, 0, r * .48, 1.05, -1.05, true); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ctx.shadowBlur = 8;
      ctx.beginPath(); ctx.arc(0, 0, r * 1.12, -.9, .9); ctx.stroke();
    } else {
      ctx.globalCompositeOperation = 'lighter';
      const gr = ctx.createRadialGradient(0, 0, 1, 0, 0, r * 2.6);
      gr.addColorStop(0, '#ffffff');
      gr.addColorStop(.32, b.accent || '#ffffff');
      gr.addColorStop(.68, R.hexA(b.color, .9));
      gr.addColorStop(1, R.hexA(b.color, 0));
      ctx.fillStyle = gr; ctx.beginPath(); ctx.arc(0, 0, r * 2.5, 0, R.TAU); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.95)'; ctx.beginPath(); ctx.arc(0, 0, r * .46, 0, R.TAU); ctx.fill();
      ctx.strokeStyle = R.hexA(b.accent || '#ffffff', .55); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(0, 0, r * (1.15 + Math.sin(time * 10 + (b.x + b.y) * .04) * .12), 0, R.TAU); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawSaws(ctx, time) {
  if (!G.saws || !G.saws.length) return;
  for (const s of G.saws) {
    if (s.life <= 0) continue;
    const baseR = 22 + (s.tier || 1) * 3;
    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.spin || 0);
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = s.color; ctx.shadowColor = s.color; ctx.shadowBlur = 16;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, baseR, 0, R.TAU); ctx.stroke();
    ctx.strokeStyle = s.accent || '#ffffff'; ctx.lineWidth = 2.4;
    for (let i = 0; i < 9; i++) {
      const a = i / 9 * R.TAU;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * baseR, Math.sin(a) * baseR);
      ctx.lineTo(Math.cos(a + .24) * (baseR + 9), Math.sin(a + .24) * (baseR + 9));
      ctx.lineTo(Math.cos(a + .52) * baseR, Math.sin(a + .52) * baseR);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.arc(0, 0, baseR * .42, 0, R.TAU); ctx.stroke();
    ctx.restore();
  }
}

function drawWorld(dt) {
  const sc = G.sceneCtx, dpr = G.view.dpr, w = G.view.w, h = G.view.h, zoom = G.view.zoom;
  const time = G.visualTime;
  clampCam();
  const scale = dpr * zoom;
  sc.setTransform(1, 0, 0, 1, 0, 0);
  sc.fillStyle = '#05060e';
  sc.fillRect(0, 0, w * dpr, h * dpr);
  sc.setTransform(scale, 0, 0, scale, dpr * (w / 2 - G.cam.x * zoom), dpr * (h / 2 - G.cam.y * zoom));

  if (R.bgCanvas) sc.drawImage(R.bgCanvas, 0, 0);
  R.drawWalls(sc, time);
  R.drawGroundFX(sc, time);
  const sandOn = !!(p && p.isSand);
  R.drawEmbers(sc, dt, time, sandOn);

  R.drawParticles(sc, 'back', time);
  drawSaws(sc, time);
  R.drawShards(sc, time);
  R.drawBloodOrbs(sc, time);

  for (const e of G.enemies) if (!e.dead) R.drawEnemy(sc, e, time);
  if (G.boss && !G.boss.dead) R.drawBoss(sc, G.boss, time);

  if (p) {
    if (G.trail && G.trail.length) R.drawSandTrail(sc, G.trail, run.classId);
    R.drawPlayerEntity(sc, p, time);
  }

  R.drawBeams(sc, time);
  drawShots(sc, time);
  drawBullets(sc, time);
  R.drawParticles(sc, 'front', time);
  R.drawTexts(sc);

  R.drawRain(dt, false, sandOn);
  R.present(time);
}

function checkPendingLevelUp() {
  if (G.state === 'playing' && run && p && run.pendingLevels > 0) {
    openLevelUp();
  }
}

function frame(now) {
  requestAnimationFrame(frame);
  if (!lastFrame) lastFrame = now;
  let rawDt = (now - lastFrame) / 1000;
  lastFrame = now;
  if (!isFinite(rawDt) || rawDt < 0) rawDt = 0;
  rawDt = Math.min(rawDt, .05);
  G.frames++;
  G.visualTime += rawDt;
  G.fpsT += rawDt;
  if (G.fpsT >= .5) { G.fps = Math.round(G.frames / Math.max(.001, G.fpsT)); }

  if (G.state === 'title') {
    R.renderTitle(rawDt);
    audio.updateMusic('menu', false);
    return;
  }

  if (!run || !p) {
    R.renderTitle(rawDt);
    audio.updateMusic('menu', false);
    return;
  }

  if (G.state === 'playing') {
    updateCamera(rawDt);
    let hitFreeze = false;
    if (G.fx.hitstop > 0) {
      G.fx.hitstop = Math.max(0, G.fx.hitstop - rawDt);
      hitFreeze = true;
    }

    if (!hitFreeze && G.state === 'playing') {
      G.time += rawDt;
      updatePlayer(rawDt, 1);
      p.heatOverheat = p.overheated > 0;
      const slowMul = G.fx.slowmo > 0 ? .45 : 1;
      const worldScale = (p.isSand ? .3 : 1) * slowMul;
      const wdt = rawDt * worldScale;

      if (G.state === 'playing') updateWeapons(rawDt);
      if (G.state === 'playing') updateShots(rawDt, wdt);
      if (G.state === 'playing') updateEnemies(wdt);
      if (G.state === 'playing' && G.boss) updateBoss(wdt);
      if (G.state === 'playing') updateBullets(wdt);
      if (G.state === 'playing') updateHazards(wdt);
      if (G.state === 'playing') updateShards(rawDt);
      if (G.state === 'playing') updateBloodOrbs(rawDt);
      if (G.state === 'playing') updateTimers(wdt);
      if (G.state === 'playing') updateWave(rawDt);
      if (G.state === 'playing') checkPendingLevelUp();
      if (G.state === 'playing' && p && p.hp <= 0) gameOver(G._lastSource || null);
      updateVisualFX(rawDt);
    }

    updateFx(rawDt);
  }

  updateHUD();
  updateMusic();
  drawWorld(rawDt);
}

// Boot after all declarations are available.
if (typeof document !== 'undefined') {
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot, { once: true });
  else boot();
}

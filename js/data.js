/* ============================================================
   NEON RONIN // FRACTURE PROTOCOL — data layer
   ============================================================ */
'use strict';

const PALETTE = {
  bg: '#090a14', cyan: '#00f0ff', gold: '#ffd700', crimson: '#ff1e56',
  magenta: '#ff007f', pink: '#ff39c6', violet: '#8a5cff', lime: '#9dff3c',
  orange: '#ff7a18', white: '#f6f2ff', steel: '#8fa3c8', green: '#57ff9a'
};

const ICONS = {
  blade: '<path d="M4 20 L20 4 M13 4h7v7 M4 20l5-1-4-4z"/>',
  chainsaw: '<path d="M3 15h12l3-3 3 3-3 3h-3l-2 3H3z"/><circle cx="7" cy="18" r="1.4"/><circle cx="11" cy="18" r="1.4"/><path d="M15 15V9h4"/>',
  chain: '<circle cx="6" cy="12" r="3"/><circle cx="12" cy="8" r="3"/><circle cx="18" cy="13" r="3"/><path d="M8.5 10.5l1.5-1M13.8 10.5l2 1.5"/>',
  fist: '<path d="M5 13V9a1.5 1.5 0 013 0v3V6.5a1.5 1.5 0 013 0V11V7a1.5 1.5 0 013 0v4V8.5a1.5 1.5 0 013 0V14c0 4-2.5 6-6.5 6H10c-2 0-3.3-.8-4.3-2.3L3 14.5c-.7-1.1 0-2.4 2-1.5z"/>',
  flame: '<path d="M12 3c1 4 5 5 5 10a5 5 0 01-10 0c0-2 1-3 2-4 0 2 1 3 2 3 1-3 0-6 1-9z"/><path d="M12 20a3 3 0 003-3c0-2-2-3-3-5-1 2-3 3-3 5a3 3 0 003 3z"/>',
  beam: '<path d="M3 12h11M9 8l5 4-5 4M17 5v14M20 8v8"/>',
  orb: '<circle cx="12" cy="12" r="4"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"/><circle cx="19" cy="7" r="1.2" fill="currentColor"/>',
  whip: '<path d="M3 19c4 1 6-3 8-7s4-7 10-8M18 4l3 0-1 3"/><circle cx="3" cy="19" r="1.5"/>',
  funnel: '<path d="M12 3l7 4v8l-7 4-7-4V7z"/><circle cx="12" cy="11" r="2.5"/><path d="M12 3v5M19 15l-4-2M5 15l4-2"/>',
  heart: '<path d="M12 20S4 15 4 9.5A4.5 4.5 0 0112 7a4.5 4.5 0 018 2.5C20 15 12 20 12 20z"/>',
  bolt: '<path d="M13 2L4 14h6l-1 8 9-12h-6z"/>',
  speed: '<path d="M3 7h11M3 12h16M3 17h9M18 5l3 3-3 3M15 14l4 3-4 3"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  shield: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  skull: '<path d="M5 11a7 7 0 0114 0v4l-2 2v3H7v-3l-2-2z"/><circle cx="9" cy="11" r="1.4" fill="currentColor"/><circle cx="15" cy="11" r="1.4" fill="currentColor"/><path d="M10 17v3M14 17v3"/>',
  star: '<path d="M12 2l2.8 6.3L21 9.2l-4.6 4.3 1.2 6.5L12 17l-5.6 3 1.2-6.5L3 9.2l6.2-.9z"/>',
  cross: '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  shieldbreak: '<path d="M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z"/><path d="M8 8l8 8M16 8l-8 8"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="1"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/><rect x="10" y="10" width="4" height="4" fill="currentColor"/>',
  chainlink: '<path d="M9 15l6-6M7 12l-2 2a3.5 3.5 0 005 5l2-2M17 12l2-2a3.5 3.5 0 00-5-5l-2 2"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  aura: '<path d="M12 2l2 5 4-3-1 6 5 2-5 2 1 6-4-3-2 5-2-5-4 3 1-6-5-2 5-2-1-6 4 3z"/>',
  drop: '<path d="M12 3c3 4 6 7 6 11a6 6 0 01-12 0c0-4 3-7 6-11z"/>',
  coin: '<circle cx="12" cy="12" r="8"/><path d="M9 9h4a2 2 0 010 4H9V9zM9 13h5M12 6v12"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
  meteor: '<path d="M14 10l7-7M10 10l3-3M14 14l3-3"/><circle cx="8" cy="16" r="4"/><path d="M2 22l3-3"/>',
  sonic: '<path d="M4 12h2M9 7c3 3 3 7 0 10M13 4c5 5 5 11 0 16M17 2c6 6 6 14 0 20"/>',
  banner: '<path d="M6 3h12v18l-6-4-6 4z"/><path d="M9 8h6M9 12h4"/>'
};

function icon(name, cls) {
  const body = ICONS[name] || ICONS.star;
  return `<svg class="ico ${cls || ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
}

const RARITY = {
  common: { label: 'COMMON', color: '#9db3d8', glow: 'rgba(157,179,216,.35)', rank: 0 },
  rare: { label: 'RARE', color: '#00e7ff', glow: 'rgba(0,231,255,.4)', rank: 1 },
  epic: { label: 'EPIC', color: '#ff45c8', glow: 'rgba(255,69,200,.42)', rank: 2 },
  iconic: { label: 'ICONIC', color: '#ffd700', glow: 'rgba(255,215,0,.48)', rank: 3 }
};

const RARITY_WEIGHTS_BY_WAVE = [
  { common: 62, rare: 30, epic: 7, iconic: 1 },
  { common: 52, rare: 33, epic: 12, iconic: 3 },
  { common: 40, rare: 34, epic: 20, iconic: 6 },
  { common: 30, rare: 33, epic: 26, iconic: 11 }
];

/* ------------------------------------------------------------
   PLAYABLE CLASSES
   ------------------------------------------------------------ */
const CLASSES = {
  edgerunner: {
    id: 'edgerunner', name: 'EDGERUNNER', epithet: 'Chrome Ghost of Arasaka Row',
    source: 'CYBERPUNK // EDGERUNNERS', weapon: 'mantis',
    color: '#00f0ff', accent: '#ff2bd6',
    tagline: 'Sandevistan prodigy with a pair of thermal Mantis Blades and zero respect for corporate security.',
    passive: 'Chrome Reflexes: +12% Move Speed, +6% Crit Chance, Sandevistan drains 20% slower, Dash recharges 15% faster.',
    base: { hp: 95, move: 1.12, crit: 0.06, sandoDrain: 0.8, dashCd: 0.85 },
    portrait: { hair: '#dff8ff', hairStyle: 'swept', jacket: '#101a33', trim: '#00f0ff', skin: '#f2c6a0' }
  },
  limitbreaker: {
    id: 'limitbreaker', name: 'LIMIT-BREAKER', epithet: 'The Bald Menace',
    source: 'ONE-PUNCH // HERO ASSOC.', weapon: 'punches',
    color: '#ffd700', accent: '#ff5a1f',
    tagline: 'One normal punch is a combo. Every fifth is a Serious Punch. Physics files a complaint after every wave.',
    passive: 'Unlimited Strength: +50% Knockback, +25% Blast Radius, +1% Damage per 20 kills this run.',
    base: { hp: 125, knockback: 1.5, aoe: 1.25, scalingPerKill: 0.0005, move: 1.0, crit: 0.0, sandoDrain: 1.0, dashCd: 1.0 },
    portrait: { hair: null, hairStyle: 'bald', jacket: '#f2c230', trim: '#fff3c4', skin: '#f4c9a2' }
  },
  kiwarrior: {
    id: 'kiwarrior', name: 'KI WARRIOR', epithet: 'Last Saiyan of Planet Vex',
    source: 'DRAGON BALL // Z-FIGHTERS', weapon: 'kiblastvolley',
    color: '#ffb000', accent: '#2fa8ff',
    tagline: 'Faster Hype charge, stronger beams, and a golden Super state that turns the arena into a crater.',
    passive: 'Battle Spirit: +35% Hype gain, +25% Beam / Burn / Blast damage, +15% Sandevistan recharge.',
    base: { hp: 100, hype: 1.35, energy: 1.25, sandoRegen: 1.15, move: 1.03, crit: 0.02, sandoDrain: 1.0, dashCd: 1.0 },
    portrait: { hair: '#14121e', hairStyle: 'spiky', jacket: '#ff7a18', trim: '#1f6bff', skin: '#f4c49c' }
  },
  fiend: {
    id: 'fiend', name: 'CHAINSAW FIEND', epithet: 'The Devil Hunter\'s Devil',
    source: 'CHAINSAW // PUBLIC SAFETY', weapon: 'chainsaws',
    color: '#ff1e56', accent: '#ffb000',
    tagline: 'Dual chainsaw arms, a bottomless appetite for close kills, and Crimson Blood Orbs for every one of them.',
    passive: 'Carnage Appetite: +10% Melee Damage. Every close-range kill drops a Crimson Blood Orb that heals 4 HP.',
    base: { hp: 115, melee: 1.1, bloodOrbs: 1.0, move: 1.04, crit: 0.03, sandoDrain: 1.0, dashCd: 1.0 },
    portrait: { hair: '#2b1b24', hairStyle: 'wild', jacket: '#e8e4dc', trim: '#ff1e56', skin: '#efd0b0' }
  }
};
const CLASS_ORDER = ['edgerunner', 'limitbreaker', 'kiwarrior', 'fiend'];

/* ------------------------------------------------------------
   WEAPONS (10 — all auto-aim / orbit the player)
   ------------------------------------------------------------ */
const WEAPONS = {
  mantis: {
    id: 'mantis', name: 'Mantis Blades', slot: 'MANTIS', source: 'EDGERUNNER', rarity: 'epic', price: 135,
    type: 'melee', icon: 'blade', color: '#00f0ff', accent: '#ff2bd6', cooldown: 0.52, range: 158,
    desc: 'Twin thermal mantis blades carve a wide arc. Two cuts per swing, bonus crit chance, close-range shred.'
  },
  chainsaws: {
    id: 'chainsaws', name: 'Dual Chainsaw Arms', slot: 'CHAINSAWS', source: 'CHAINSAW MAN', rarity: 'rare', price: 120,
    type: 'melee', icon: 'chainsaw', color: '#ff1e56', accent: '#ffb000', cooldown: 0.16, range: 116,
    desc: 'Continuous revving shred arcs in front of you. Rapid multi-hits, spark showers, and close kills drop Blood Orbs.'
  },
  ripcord: {
    id: 'ripcord', name: 'Chain Ripcord', slot: 'RIPCORD', source: 'CHAINSAW MAN', rarity: 'rare', price: 120,
    type: 'melee', icon: 'chain', color: '#ffb000', accent: '#ff1e56', cooldown: 1.8, range: 330,
    desc: 'Launches a spinning chain saw that pierces a line, yanks enemies inward, then detonates a shred burst around you.'
  },
  punches: {
    id: 'punches', name: 'Consecutive Normal Punches', slot: 'PUNCHES', source: 'ONE-PUNCH MAN', rarity: 'epic', price: 135,
    type: 'melee', icon: 'fist', color: '#ffd700', accent: '#ffffff', cooldown: 0.72, range: 205,
    desc: 'A blinding phantom-fist flurry in a cone. Every 5th volley becomes a SERIOUS PUNCH shockwave with domino collisions.'
  },
  incinerate: {
    id: 'incinerate', name: 'Incinerate Cannon', slot: 'INCINERATE', source: 'ONE-PUNCH MAN', rarity: 'rare', price: 115,
    type: 'ranged', icon: 'flame', color: '#ff5a1f', accent: '#ffd36b', cooldown: 0.14, range: 238,
    desc: 'A wide scorching plasma-flame cone that ignites crowds, stacking heavy burn damage over time.'
  },
  kamehameha: {
    id: 'kamehameha', name: 'Kamehameha Wave', slot: 'KAMEHAMEHA', source: 'DRAGON BALL', rarity: 'epic', price: 155,
    type: 'ranged', icon: 'beam', color: '#00c8ff', accent: '#ffe680', cooldown: 3.3, range: 1120,
    desc: 'Charges with swirling blue-gold ki, then fires a massive sustained piercing beam. Shatters Aegis shields and triggers Sakuga kills.'
  },
  kiblast: {
    id: 'kiblast', name: 'Ki Blast Barrage', slot: 'KI BARRAGE', source: 'DRAGON BALL', rarity: 'epic', price: 145,
    type: 'ranged', icon: 'orb', color: '#7df9ff', accent: '#ff4fd8', cooldown: 2.0, range: 640,
    desc: 'Itano-Circus homing energy spheres that curve wildly through the air and detonate in neon bursts.'
  },
  kiblastvolley: {
    id: 'kiblastvolley', name: 'Ki Blast Volley', slot: 'KI VOLLEY', source: 'DRAGON BALL', rarity: 'rare', price: 110,
    type: 'ranged', icon: 'orb', color: '#38e8ff', accent: '#ffffff', cooldown: 1.05, range: 600,
    desc: 'A rapid triple burst of seeking ki bolts. Clean, reliable, and the signature opener of the Ki Warrior.'
  },
  monowire: {
    id: 'monowire', name: 'Monowire Whip', slot: 'MONOWIRE', source: 'EDGERUNNERS', rarity: 'epic', price: 130,
    type: 'melee', icon: 'whip', color: '#ff2bd6', accent: '#ff9bf0', cooldown: 1.4, range: 245,
    desc: 'A wide glowing plasma whip sweep that cleaves everything in an arc and inflicts heavy bleed.'
  },
  funnels: {
    id: 'funnels', name: 'Orbiting Fin Funnels', slot: 'FIN FUNNELS', source: 'MECHA // CYBER', rarity: 'epic', price: 155,
    type: 'ranged', icon: 'funnel', color: '#7dffb2', accent: '#00f0ff', cooldown: 1.65, range: 620,
    desc: 'Autonomous laser drones orbit you and fire synchronized piercing beams at nearby targets.'
  }
};
const WEAPON_IDS = Object.keys(WEAPONS);
const TIER_MULT = [1, 1.55, 2.25, 3.2];
const TIER_CD = [1, 0.94, 0.88, 0.8];
const TIER_NAMES = ['I', 'II', 'III', 'IV'];
const TIER_COLORS = ['#cfe3ff', '#00f0ff', '#ff45c8', '#ffd700'];

/* ------------------------------------------------------------
   UPGRADES / PASSIVES / DEVIL CONTRACTS
   ------------------------------------------------------------ */
const UPGRADES = {
  /* ---- COMMON ---- */
  cell_regen: { name: 'Cellular Reconstruction', rarity: 'common', icon: 'heart', price: 55, max: 6, desc: '+25 Max HP and heal 25 HP immediately.' },
  synth_muscle: { name: 'Synth Muscle Fiber', rarity: 'common', icon: 'fist', price: 60, max: 8, desc: '+12% Damage.' },
  neon_runner: { name: 'Neon Runner', rarity: 'common', icon: 'speed', price: 50, max: 5, desc: '+8% Move Speed.' },
  bloodhound: { name: 'Bloodhound Optics', rarity: 'common', icon: 'target', price: 50, max: 4, desc: '+30% pickup radius, +12% XP gain.' },
  kinetic_damp: { name: 'Kinetic Dampener', rarity: 'common', icon: 'shield', price: 55, max: 5, desc: '+3 Armor (reduces all incoming damage).' },
  data_siphon: { name: 'Data Siphon', rarity: 'common', icon: 'chip', price: 50, max: 4, desc: '+20% XP gain.' },
  steady_hands: { name: 'Steady Hands', rarity: 'common', icon: 'cross', price: 55, max: 5, desc: '+6% Crit Chance.' },
  vital_tap: { name: 'Vital Tap', rarity: 'common', icon: 'drop', price: 60, max: 3, desc: 'Restore 1 HP for every enemy you kill.' },
  /* ---- RARE ---- */
  overclocked: { name: 'Overclocked Reflexes', rarity: 'rare', icon: 'bolt', price: 95, max: 5, desc: '+15% Attack Speed.' },
  devils_luck: { name: 'Devil\'s Luck', rarity: 'rare', icon: 'star', price: 100, max: 3, desc: '+8% Crit Chance and +35% Crit Damage.' },
  neural_link: { name: 'Neural Link', rarity: 'rare', icon: 'chip', price: 100, max: 3, desc: 'Sandevistan drains 20% slower and recharges 25% faster.' },
  adrenal: { name: 'Adrenal Surge', rarity: 'rare', icon: 'aura', price: 90, max: 3, desc: '+25% Hype gain.' },
  slide_actuator: { name: 'Slide Actuator', rarity: 'rare', icon: 'speed', price: 90, max: 3, desc: 'Dash cooldown -20%, dash distance +15%.' },
  iron_knuckle: { name: 'Iron Knuckle', rarity: 'rare', icon: 'fist', price: 95, max: 4, desc: '+22% Melee Damage and +15% knockback.' },
  smart_link: { name: 'Smart Link', rarity: 'rare', icon: 'target', price: 95, max: 4, desc: '+20% Ranged Damage.' },
  ki_conduit: { name: 'Ki Conduit', rarity: 'rare', icon: 'beam', price: 100, max: 3, desc: '+30% Beam, Burn and Blast damage.' },
  shockwave_tuning: { name: 'Shockwave Tuning', rarity: 'rare', icon: 'sonic', price: 95, max: 3, desc: '+25% Blast radius and knockback.' },
  combat_stims: { name: 'Combat Stims', rarity: 'rare', icon: 'cross', price: 95, max: 3, desc: 'Regenerate 1.0 HP per second.' },
  reactive_plating: { name: 'Reactive Plating', rarity: 'rare', icon: 'shield', price: 105, max: 2, desc: 'Every 9s, project a barrier that blocks one hit.' },
  /* ---- EPIC ---- */
  afterimage: { name: 'Afterimage Protocol', rarity: 'epic', icon: 'aura', price: 150, max: 3, desc: 'Dash leaves an explosive afterimage (40 damage, 25% bigger per stack). Dash cooldown -20%.' },
  mini_sand: { name: 'Mini-Sandevistan', rarity: 'epic', icon: 'clock', price: 160, max: 1, desc: 'Dashing triggers 0.85s of free Sandevistan. 5s cooldown.' },
  ss_potential: { name: 'Super Saiyan Potential', rarity: 'epic', icon: 'aura', price: 160, max: 2, desc: 'Overdrive lasts +4s, heals 25% HP on trigger, shockwave radius +40%.' },
  chopping_iron: { name: 'Chopping Iron', rarity: 'epic', icon: 'chainsaw', price: 165, max: 2, desc: '+1 projectile, slash, punch or funnel on every weapon. +15% Damage.' },
  crimson_engine: { name: 'Crimson Engine', rarity: 'epic', icon: 'flame', price: 150, max: 2, desc: '+30% Attack Speed while below 50% HP. +15 Max HP.' },
  soul_tax: { name: 'Soul Tax', rarity: 'epic', icon: 'coin', price: 150, max: 2, desc: '+30% Points and +15% XP from shards.' },
  flow_state: { name: 'Flow State', rarity: 'epic', icon: 'eye', price: 160, max: 2, desc: '+12% Crit Chance, +20% Crit Damage. Crits build +1.5 extra Hype.' },
  glass_edge: { name: 'Glass Edge', rarity: 'epic', icon: 'blade', price: 155, max: 2, desc: '+35% Damage. -15% Max HP.' },
  /* ---- ICONIC / DEVIL CONTRACTS ---- */
  immortal: { name: 'Undying Will', rarity: 'iconic', icon: 'banner', price: 240, max: 1, desc: 'Once per run, survive a lethal hit: restore 40% HP, gain 2s invulnerability and a purging shockwave.' },
  limiter: { name: 'Limiter Broken', rarity: 'iconic', icon: 'fist', price: 190, max: 1, contract: true, source: 'ONE-PUNCH MAN', short: 'Limit-Breaker', desc: 'Gain +4% Damage every second you don\'t take damage (max +100%). Resets on hit.' },
  blood_pact: { name: 'Blood Devil Pact', rarity: 'iconic', icon: 'drop', price: 180, max: 1, contract: true, source: 'CHAINSAW MAN', short: 'Blood Devil', desc: '+75% Melee Damage and heal 2.5% Max HP on close kills. -25% Max HP.' },
  gun_devil: { name: 'Gun Devil Fragment', rarity: 'iconic', icon: 'target', price: 190, max: 1, contract: true, source: 'CHAINSAW MAN', short: 'Gun Devil', desc: '+100% Ranged Fire Rate and +2 Pierce. Enemies move 20% faster.' },
  future_sight: { name: 'Future Devil Sight', rarity: 'iconic', icon: 'eye', price: 185, max: 1, contract: true, source: 'CHAINSAW MAN', short: 'Future Devil', desc: '+30% Dodge Chance. Glowing danger indicators appear before enemy attacks.' },
  zenkai: { name: 'Zenkai Boost', rarity: 'iconic', icon: 'aura', price: 200, max: 1, contract: true, source: 'DRAGON BALL', short: 'Zenkai', desc: 'Dropping below 30% HP grants +15% Damage and Attack Speed for the rest of the run (once per wave, stacks).' },
  kereznikov: { name: 'Kereznikov Reflexes', rarity: 'iconic', icon: 'clock', price: 195, max: 1, contract: true, source: 'EDGERUNNERS', short: 'Kereznikov', desc: 'Dashing right before an attack hits triggers 1.5s of free Sandevistan. 5s cooldown.' }
};
const UPGRADE_IDS = Object.keys(UPGRADES);
const CONTRACT_IDS = UPGRADE_IDS.filter(id => UPGRADES[id].contract);

/* ------------------------------------------------------------
   ENEMIES & BOSSES
   ------------------------------------------------------------ */
const ENEMY_BASE = {
  grunt:   { name: 'Devil Grunt',   hp: 26,  speed: 128, dmg: 9,  radius: 15, xp: 4,  pts: 3,  color: '#ff3b6b', icon: 'skull' },
  drone:   { name: 'Swarm Drone',   hp: 18,  speed: 184, dmg: 7,  radius: 12, xp: 3,  pts: 3,  color: '#00f0ff', icon: 'cross' },
  sniper:  { name: 'Ki Sniper',     hp: 34,  speed: 96,  dmg: 14, radius: 15, xp: 7,  pts: 6,  color: '#ff2bd6', icon: 'target' },
  turret:  { name: 'Net Turret',    hp: 58,  speed: 0,   dmg: 8,  radius: 20, xp: 9,  pts: 7,  color: '#ff9d00', icon: 'funnel' },
  charger: { name: 'Chrome Charger',hp: 54,  speed: 96,  dmg: 16, radius: 20, xp: 9,  pts: 8,  color: '#ff2a2a', icon: 'bolt' },
  aegis:   { name: 'Aegis Heavy',   hp: 125, speed: 58,  dmg: 20, radius: 28, xp: 15, pts: 12, color: '#00f0ff', icon: 'shield' }
};

const BOSS_TEMPLATES = [
  {
    id: 'enforcer', name: 'APEX CYBER-ENFORCER', title: 'CHROME SENTINEL', tag: 'MAX-TAC // LIMITER CLASS',
    hp: 2400, radius: 50, speed: 82, color: '#ff1e56', accent: '#00f0ff', hair: '#d9fbff',
    phases: [
      ['dashSlash', 'fan', 'dashSlash', 'slam'],
      ['dashSlash', 'laserSweep', 'slam', 'fan', 'dashSlash'],
      ['laserSweep', 'dashSlash', 'slam', 'radial', 'dashSlash', 'fan']
    ],
    phaseNames: ['COMBAT FRAME', 'OVERCLOCKED', 'APEX PROTOCOL'],
    desc: 'A corporate execution engine in samurai plating. Dash-slashes, shotgun volleys and rotating laser sweeps.'
  },
  {
    id: 'katana', name: 'KATANA FIEND', title: 'CURSED BLADE', tag: 'SIXTH SPECIAL // FIEND CLASS',
    hp: 5600, radius: 48, speed: 108, color: '#ff1e56', accent: '#ffd700', hair: '#241019',
    phases: [
      ['dashSlash', 'dashSlash', 'bladeWave', 'fan'],
      ['dashSlash', 'bladeWave', 'slam', 'dashSlash', 'fan'],
      ['bladeWave', 'dashSlash', 'radial', 'dashSlash', 'slam', 'dashSlash']
    ],
    phaseNames: ['BLOOD TEMPO', 'CURSED EDGE', 'HELL\'S DRAW'],
    desc: 'A devil-blooded swordsman. Triple dash-slashes, crescent blade waves and shockwave slams.'
  },
  {
    id: 'cosmic', name: 'COSMIC TYRANT', title: 'BEYOND THE LIMIT', tag: 'CONQUEROR // COSMIC CLASS',
    hp: 11000, radius: 54, speed: 74, color: '#9b6bff', accent: '#ffd700', hair: '#f1e7ff',
    phases: [
      ['radial', 'fan', 'meteor', 'radial'],
      ['laserSweep', 'radial', 'meteor', 'fan', 'radial'],
      ['laserSweep', 'radial', 'meteor', 'radial', 'slam', 'fan']
    ],
    phaseNames: ['GRAVITY WELL', 'STAR BREAKER', 'EVENT HORIZON'],
    desc: 'A galaxy-eyed tyrant. Dense radial bullet-hell, crossfiring laser sweeps and meteor carpets.'
  },
  {
    id: 'kaiju', name: 'DRAGON-LEVEL KAIJU', title: 'APOCALYPSE CLASS', tag: 'THREAT LEVEL: DRAGON',
    hp: 23000, radius: 62, speed: 60, color: '#ffb300', accent: '#ff2a2a', hair: '#1a1210',
    phases: [
      ['slam', 'fan', 'dashSlash', 'meteor'],
      ['laserSweep', 'slam', 'meteor', 'fan', 'slam'],
      ['laserSweep', 'radial', 'slam', 'meteor', 'dashSlash', 'fan']
    ],
    phaseNames: ['AWAKENING', 'CATACLYSM', 'EXTINCTION EVENT'],
    desc: 'A horned dragon of pure destruction. Triple shockwave slams, wide sweeping beams, meteor carpets and bullet storms.'
  }
];

const SHOP_REPAIR = { id: 'repair', name: 'Field Repair', rarity: 'common', icon: 'heart', price: 35, desc: 'Restore 35% of Max HP immediately.' };

const KEY_HINTS = {
  move: 'WASD / ARROWS', sand: 'SPACE / RIGHT-CLICK', dash: 'SHIFT', overdrive: 'E', pause: 'P / ESC', aim: 'T', mute: 'M'
};

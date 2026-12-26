// Fixed numbers and data tables: arena size, tile types, enemy types, upgrades, pickups,
// colours, and the campaign and balance settings. A new enemy type, upgrade or pickup starts here.
'use strict';

const T = 32, COLS = 21, ROWS = 15, HUD = 58;
const PW = COLS * T, PH = ROWS * T, W = PW, H = PH + HUD;
const EMPTY = 0, WALL = 1, BLOCK = 2, WATER = 3, CANOPY = 4, MUD = 5, SANDBAG = 6, RUBBLE = 7, ICE = 8, TOWER = 9, HQ_TILE = 10;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];           // 0 up, 1 right, 2 down, 3 left
const CORE = { c: 10, r: 14 };
const RING = [[9, 13], [10, 13], [11, 13], [9, 14], [11, 14]];
const P_SPAWN = [{ c: 7, r: 14 }, { c: 13, r: 14 }];
const A_SPAWN = { c: 4, r: 14 };                         // where the AI friend starts
const E_SPAWN = [{ c: 0, r: 0 }, { c: 5, r: 0 }, { c: 20, r: 0 }, { c: 15, r: 0 }];
const PCOL = [{ col: '#ff4f87', dark: '#a51f4d', lite: '#ffc2d6' }, { col: '#35d6ff', dark: '#11789a', lite: '#c4f3ff' },
              { col: '#5b83ff', dark: '#22399c', lite: '#dbe4ff' }];      // the AI friend
// bs: shell speed, fd: reload time, fr: chance per second to fire once reloaded.
// The four expansion types copy bs/fd/fr from the closest original type (noted on each line).
// cap: most alive or warping in at once.
const ETYPES = {
  grunt:  { speed: 52, hp: 1, bs: 190, fd: 1.0, fr: 0.9, score: 100, col: '#aab6cc', dark: '#5c6880', lite: '#e3e9f5' },
  scout:  { speed: 98, hp: 1, bs: 210, fd: 1.1, fr: 0.7, score: 150, col: '#f3c64e', dark: '#8f6f1c', lite: '#fff0bf' },
  gunner: { speed: 50, hp: 1, bs: 330, fd: 0.6, fr: 1.6, score: 200, col: '#c08bff', dark: '#6a3fb0', lite: '#ead9ff' },
  heavy:  { speed: 38, hp: 3, bs: 200, fd: 1.0, fr: 0.9, score: 300, col: '#ff8257', dark: '#9c3d1c', lite: '#ffd8c9' },
  striker:{ speed: 80, hp: 2, bs: 280, fd: 0.7, fr: 1.3, score: 400, col: '#7be37b', dark: '#2c7a35', lite: '#d9ffd9' },
  guardian:   { speed: 42, hp: 3, bs: 200, fd: 1.0, fr: 0.9, score: 350, col: '#4fc9a6', dark: '#1c6652', lite: '#d4fff0' },            // like heavy
  siege:      { speed: 38, hp: 2, bs: 200, fd: 1.0, fr: 0.9, score: 300, col: '#c4ae5e', dark: '#6b5b22', lite: '#f6ecc4', wallDmg: 2, cap: 2 },  // like heavy
  repair:     { speed: 48, hp: 2, bs: 190, fd: 1.0, fr: 0.9, score: 350, col: '#e4ebf5', dark: '#4f6f86', lite: '#5cf29a', cap: 1 },    // like grunt
  interceptor:{ speed: 95, hp: 1, bs: 210, fd: 1.1, fr: 0.7, score: 200, col: '#ff5f5f', dark: '#8f1f2a', lite: '#ffd0d0' }, // like scout
  boss:   { speed: 34, hp: 100, bs: 240, fd: 1.7, fr: 0, score: 5000, col: '#d63c5e', dark: '#5e1226', lite: '#ffc0cc' },
};

// ---- campaign ----
const MAX_LEVEL = 50;
// Boss levels. Each variant scales the original Juggernaut by its own numbers only (they never stack).
// hp: health multiplier, speed: movement multiplier, fire: multiplier on the time between volleys.
const BOSSES = {
  20: { name: 'JUGGERNAUT',         sub: 'Destroy the Juggernaut',         next: 'BOSS: THE JUGGERNAUT',     hp: 1,    speed: 1,    fire: 1,   col: '#d63c5e', look: '' },
  30: { name: 'ARMORED JUGGERNAUT', sub: 'Destroy the Armored Juggernaut', next: 'BOSS: ARMORED JUGGERNAUT', hp: 1.2,  speed: 1,    fire: 1,   col: '#b23652', look: 'armored' },
  40: { name: 'FAST JUGGERNAUT',    sub: 'Destroy the Fast Juggernaut',    next: 'BOSS: FAST JUGGERNAUT',    hp: 1,    speed: 1.15, fire: 1,   col: '#ec4f73', look: 'fast' },
  50: { name: 'FINAL JUGGERNAUT',   sub: 'Destroy the Final Juggernaut',   next: 'THE FINAL BATTLE',         hp: 1.35, speed: 1,    fire: 0.9, col: '#c22a4c', look: 'final' },
};
// Difficulty guardrails. The caps are the original game's level-19 values, so scaling stops there.
const DIFF = {
  maxField: n => (n < 18 ? 8 : n < 28 ? 10 : n < 40 ? 12 : 14),   // most enemies on the field at once, boss and warp-ins included
  minGap: n => (n < 20 ? 0.9 : n < 35 ? 0.7 : 0.5), // shortest time between warp-ins (s)
  speedCap: 1.55, fireCap: 2.3, shellCap: 1.65,
  // extra health for every enemy: you keep getting stronger, so do they (more so against two of you)
  hp: (n, duo) => Math.floor((n - 1) / 6) + Math.max(0, Math.floor((n - 15) / 2.5)) + (duo ? Math.floor(n / 6) : 0),
  waveCap: (n, duo) => (n <= 20 ? 30 : n <= 35 ? 34 : 38) + (duo ? 6 : 0),   // enemies in a regular level
  punch: n => 1 + (n >= 14 ? 1 : 0) + (n >= 26 ? 1 : 0) + (n >= 38 ? 1 : 0),   // how many hits of your armour, or of a tower, one enemy shell knocks off
  boss: { 20: 1.7, 30: 3.2, 40: 5.5, 50: 9 },         // boss health on top of its own multiplier
};
// Expansion enemies' share of regular spawns: `intro` on level `from`, then +`step` a level up to `max`.
// All four together stay under 35%; the rest use the original mix.
const NEW_FOES = {
  guardian:    { from: 13, intro: 0.05, step: 0.005, max: 0.10 },
  siege:       { from: 17, intro: 0.04, step: 0.004, max: 0.08 },
  repair:      { from: 23, intro: 0.04, step: 0.002, max: 0.06 },
  interceptor: { from: 27, intro: 0.05, step: 0.004, max: 0.09 },
};
const REPAIR_TANK = { every: 5, range: 64 };             // heals 1 HP every 5 s, within two tiles

// ---- terrain ----
// from: first level it appears on. w: weight among new-terrain pieces.
const TERRAIN = {
  mud:     { tile: MUD,     from: 8,  w: 3, speed: 0.70 },
  sandbag: { tile: SANDBAG, from: 11, w: 3, hp: 1 },
  rubble:  { tile: RUBBLE,  from: 15, w: 2, speed: 0.85, fromBrick: 0.25 },  // chance a shot-out brick (not a core brick) leaves rubble
  ice:     { tile: ICE,     from: 22, w: 3, slide: 0.15 },                   // seconds a tank keeps sliding after letting go
};
// share of map pieces that become new terrain instead of the original mix (rounded down)
function terrainShare(n) { return n < 8 ? 0 : n <= 10 ? 0.10 : n <= 20 ? 0.12 + (n - 11) * 0.003 : Math.min(0.25, 0.15 + (n - 21) * 0.005); }

// ---- co-op rescue, lives, base defence ----
const RESCUE = { radius: 40, time: 2, near: 4, far: 8 };   // near/far: preferred path distance (tiles) from the survivor's spawn
const LIVES_CAP = 5;
const SPAWN_SHIELD = 2.5;
const PICKUP_R = 22;

// ---- cash and research ----
// Cash: every point scored is also a point of cash in the shared pot. Research unlocks technologies in the workshop.
const START_CASH = 1000;                                 // per player who starts the game
const START_RP = 1, CLEAR_RP = 1, FLAWLESS_RP = 1, BOSS_RP = 5, CHIP_RP = 1;
const clearCash = n => 300 + 250 * n;                    // each player, for clearing level n
const CASH_COL = '#ffd84d', RP_COL = '#c6ff4d';
const SHOP_WAIT = 45;                                    // seconds the second player gets once the first is ready

// ---- enemy bonuses ----
const DROP_CHANCE = 0.24, PICKUP_TTL = 14, CHIP_TTL = 20;
const TANK = { speed: 114, shell: 315, reload: 0.25, respawn: 1.3 };      // a player's tank before any upgrades
// how many enemies arrive already powered up (each carries a research chip)
function eliteCount(n) { return n < 2 ? 0 : n < 10 ? 1 : n < 20 ? 2 : n < 30 ? 3 : n < 40 ? 5 : 7; }
function eliteBoons(n) { return n < 25 ? 1 : n < 38 ? 2 : 3; }      // bonuses each of them has
const BOONS = { rapid: 1, shield: 1, pierce: 8 };        // what a powered-up enemy can have, and the first level it can arrive with it
const FOE = { guard: 2, rapidRate: 1.4, rapidDelay: 0.65, rapidShell: 1.15, breaker: 4, backup: 2, greedy: 0.45, sniff: 9, near: 3.5 };

// ---- the enemy base ----
// hp + perLevel * level (times duo with two players). grace: seconds it can't be hurt after a hit. maxHit: most one shell can take off.
// guns: levels its turrets arrive (one from the start, like yours). alarm: seconds it calls for extra guards after a hit.
const HQ = { c: 10, r: 0, hp: 14, perLevel: 1.6, duo: 1.5, grace: 0.3, maxHit: 3, cash: 300, cashPer: 60, rp: 1, guns: [1, 7, 16, 28], alarm: 3.5 };
const FOE_RING = [[9, 0], [11, 0], [9, 1], [10, 1], [11, 1]], FOE_PADS = [[7, 1], [13, 1], [9, 3], [11, 3]];

// ---- boxes that drop in the middle for either side ----
// first, gap: seconds. freezeThem, freezeUs, giant, steel, rush: how long each lasts. fuse: warning before the bombs land.
const BOX = { first: 5, gap: 12, fall: 1.7, ttl: 14, freezeThem: 5, freezeUs: 3.5, mash: 0.42, bombR: 34, fuse: 1.3, giant: 11, steel: 15, rush: 9 };
const BOXES = {      // w: how often. us, them: what the banner says when that side gets it
  freeze: { name: 'FREEZE',    w: 3,   col: '#9fe8ff', us: 'Every enemy is frozen. Go!', them: 'Mash fire to break out!' },
  bombs:  { name: 'AIR RAID',  w: 2,   col: '#ff8a4d', us: 'Bombs on every enemy, and on their base', them: 'Incoming! Get off the targets' },
  giant:  { name: 'GIANT',     w: 2,   col: '#ffd84d', us: 'Drive through walls and shrug off three hits', them: 'A giant is coming for you' },
  backup: { name: 'BACKUP',    w: 1.5, col: '#7d9cff', us: 'An AI tank joins you for this level', them: 'Two more tanks are on the way' },
  steel:  { name: 'STEEL WALLS', w: 1.5, col: '#cfd9ea', us: 'Your base walls are steel', them: 'Their base walls are steel' },
  cash:   { name: 'CASH',      w: 1.8, col: '#ffd84d', us: 'Straight into the pot', them: '' },
  rush:   { name: 'OVERDRIVE', w: 2,   col: '#6dffb0', us: 'Faster driving, faster firing', them: 'They are faster for a while' },
};
// ---- combos and twists ----
const COMBO = { time: 3.4, step: 0.25, max: 3, names: { 3: 'TRIPLE KILL', 5: 'RAMPAGE', 8: 'UNSTOPPABLE', 12: 'LEGENDARY' } };
const TWISTS = {
  gold:    { name: 'GOLD RUSH',    desc: 'Every kill pays double' },
  bonanza: { name: 'BOX BONANZA',  desc: 'Boxes drop twice as fast' },
  night:   { name: 'NIGHT RAID',   desc: 'Lights out. Watch for their lamps' },
  smash:   { name: 'WRECKING DAY', desc: 'One shell flattens any brick' },
  turbo:   { name: 'TURBO',        desc: 'Every tank is 30% faster' },
  ice:     { name: 'DEEP FREEZE',  desc: 'The ground is one big ice rink' },
};
const TWIST_ORDER = ['gold', 'bonanza', 'night', 'smash', 'turbo', 'ice'];

// ---- towers ----
// Base towers stand on fixed pads round the core and are rebuilt free every level. Sentries are the portable version.
const PADS = { towers: [[8, 12], [12, 12], [5, 13], [15, 13]], tesla: [[8, 14]], cryo: [[12, 14]] };
const TOWERS = {
  gun:    { hp: 3, range: 6, gap: 1.5, speed: 310, col: '#5ee0c0' },
  sentry: { hp: 3, range: 5, gap: 1.2, speed: 310, col: '#5ee0c0' },
  foe:    { hp: 3, range: 5, gap: 2.3, speed: 205, col: '#ff6b5a' },                        // the enemy base's turrets
  tesla:  { hp: 4, range: 4, gap: [2.4, 2.0, 1.6, 1.1], hits: [1, 2, 3, 5], dmg: [1, 1, 2, 2], hop: 2.6, col: '#8fd4ff' },      // rank: shorter gap, one more target
  cryo:   { hp: 4, range: 4.5, slow: [0.35, 0.5, 0.65], col: '#cdf3ff' },
};

// ---- the AI friend, per rank ----
// react: seconds between decisions, back: seconds before it returns after being destroyed
const ALLY = { speed: [100, 112, 124], dmg: [1, 2, 3], shells: [1, 2, 2], armor: [1, 2, 3], react: [0.3, 0.24, 0.18], back: [14, 10, 6], leash: 9 };      // leash: only goes after enemies this close (in tiles) to your core

// ---- special kit: charges refill every level ----
const KITS = {
  decoy:  { uses: [1, 2, 3], time: 9, hp: 4, r: [58, 72, 84], dmg: [2, 4, 6], lure: 8 },
  nova:   { uses: [2, 3, 4], r: [78, 104, 140], dmg: [3, 5, 9] },
  sentry: { uses: [1, 2, 3] },
  strike: { uses: [1, 2, 2], r: 38, dmg: [3, 4, 6], step: 38, speed: 430 },
};

// ---- remote bombs, by rank ----
// r: blast radius in px. ready: seconds before the next one. jet: how many tiles the fire shoots out each way
const BOMB = { ranks: [{ r: 54, dmg: 3, ready: 5 }, { r: 68, dmg: 4, ready: 5 }, { r: 74, dmg: 6, ready: 2.5 }, { r: 78, dmg: 8, ready: 2.5, jet: 4 }, { r: 112, dmg: 12, ready: 2, jet: 6 }] };

// ---- the workshop ----
// Every item does one job nothing else does, and every rank changes something you'll notice.
// rp: research to unlock (0: open from the start). cost: cash for each rank. team: shared by both players.
// duo: only with two players. price: for things you can keep buying. desc: one line per rank.
const UPG = {
  cannon:   { name: 'RAPID CANNON', col: '#ffd84d', rp: 0, cost: [800, 2500, 6000, 12000, 24000],
              desc: ['Reload and fire 15% quicker', 'A second shell in the air', 'Quicker again', 'A third shell in the air', 'A fourth shell, and the quickest reload'] },
  turbo:    { name: 'TURBO TRACKS', col: '#6dffb0', rp: 0, cost: [800, 2500, 7000, 20000],
              desc: ['Drive 10% faster, with better grip', '20% faster. Mud and ice barely slow you', '30% faster. No ground slows you', '40% faster, and you drive straight through brick'] },
  blast:    { name: 'BLAST SHELLS', col: '#ff6b6b', rp: 3, cost: [2500, 7000, 15000, 28000],
              desc: ['+1 damage per shell', 'Shells explode and hurt everything close by', '+1 damage and a bigger blast', '+1 damage and a huge blast'] },
  spread:   { name: 'SPREAD SHOT', col: '#ff9d4d', rp: 5, cost: [5000, 14000, 30000],
              desc: ['Fire three shells at once, in a fan', 'Five shells at once', 'Seven shells at once'] },
  rockets:  { name: 'HOMING ROCKETS', short: 'ROCKETS', col: '#ff8a4d', rp: 6, cost: [7000, 15000, 26000, 42000],
              desc: ['A rocket launches by itself every few seconds', 'Rockets launch more often', 'Two rockets at a time', 'Three at a time, with bigger warheads'] },
  chain:    { name: 'LIGHTNING ROUNDS', short: 'LIGHTNING', col: '#ffe066', rp: 7, cost: [9000, 18000, 34000],
              desc: ['Each hit jumps to one more enemy', 'Each hit jumps to two more', 'Jumps to four more, and hits harder'] },

  armor:    { name: 'ARMOUR', col: '#7db8ff', rp: 3, cost: [2000, 6000, 14000, 28000],
              desc: ['Survive one extra hit', 'Two extra hits, and they grow back', 'Three extra hits', 'Four extra hits that grow back twice as fast'] },
  magnet:   { name: 'MAGNET', col: '#ff7ab8', rp: 2, cost: [1500, 5000, 14000],
              desc: ['Pickups fly to you. Everything lasts 25% longer', 'Pulls from further away, lasts 50% longer', 'Pulls from the whole map, lasts 75% longer'] },
  delivery: { name: 'BOX DELIVERY', col: '#ffd84d', rp: 3, cost: [3000, 9000, 18000], team: true,
              desc: ['A box just for you lands by your base every level', 'Two boxes a level', 'Three boxes a level'] },
  thaw:     { name: 'DEFROSTER', col: '#ffb066', rp: 2, cost: [2000, 7000, 16000], duo: true, team: true,
              desc: ['Free a frozen partner on the spot, once a level', 'Twice a level, and they come back shielded', 'Three times a level'] },
  spare:    { name: 'SPARE TANK', col: '#ff7a9c', rp: 0, price: n => 1500 + 300 * n, desc: 'One more tank in reserve (up to ' + LIVES_CAP + ')' },

  core:     { name: 'CORE ARMOUR', col: '#6dffb0', rp: 0, cost: [1500, 5000, 12000, 26000], team: true,
              desc: ['+1 core health', '+1 health, and the first hit each level is blocked', '+1 core health', '+1 health, and the first two hits are blocked'] },
  walls:    { name: 'FORTRESS WALLS', short: 'FORTRESS', col: '#e2aa72', rp: 2, cost: [2000, 6000, 13000, 26000], team: true,
              desc: ['Core walls take one more hit', 'Tougher, and fallen walls rebuild themselves', 'Tougher, and they rebuild twice as fast', 'Steel for 20s each level, and whenever the core is hit'] },
  towers:   { name: 'GUN TOWERS', col: '#5ee0c0', rp: 4, cost: [0, 4000, 8000, 15000, 28000], team: true,
              desc: ['', 'A second gun tower, on the other side', 'A third tower, further out', 'A fourth tower, further out', 'Twin barrels: every tower hits twice as hard'] },
  cryo:     { name: 'CRYO TOWER', col: '#cdf3ff', rp: 6, cost: [8000, 14000, 26000], team: true,
              desc: ['Slows every enemy near your base by 35%', 'Slows them by 50%', 'Slows them by 65%'] },
  tesla:    { name: 'TESLA COIL', col: '#8fd4ff', rp: 8, cost: [10000, 16000, 26000, 40000], team: true,
              desc: ['Zaps the nearest enemy, even through walls', 'Quicker, and hits two', 'Hits three, and harder', 'A storm: hits five at a time'] },
  ally:     { name: 'AI FRIEND', col: '#7d9cff', rp: 15, cost: [30000, 40000, 55000], team: true,
              desc: ['A third tank that guards your base by itself', 'Tougher, quicker, and hits harder', 'An ace: toughest, quickest, hits hardest'] },

  bombs:    { name: 'REMOTE BOMBS', short: 'BOMBS', col: '#ff6b6b', rp: 2, cost: [2000, 6000, 13000, 26000],
              desc: ['The bombs on your bomb button get a bigger blast', 'Ready again in half the time, and they hit harder', 'Fire shoots out in four directions', 'An enormous blast. Stand well back'] },
  decoy:    { name: 'DECOY TANK', short: 'DECOY', col: '#ff9de0', rp: 3, cost: [3000, 8000, 15000], kit: true,
              desc: ['A fake tank lures enemies in, then blows up', '2 decoys a level, with a bigger bang', '3 decoys a level'] },
  nova:     { name: 'SHOCKWAVE', col: '#d9b3ff', rp: 4, cost: [4000, 11000, 24000], kit: true,
              desc: ['Blast everything around you, shells too. Twice a level', 'Wider and stronger, 3 a level', 'Enormous, 4 a level'] },
  sentry:   { name: 'SENTRY TURRET', short: 'SENTRY', col: '#5ee0c0', rp: 5, cost: [5000, 11000, 22000], kit: true,
              desc: ['Put a turret down anywhere. Face it to pick it up', '2 sentries a level', '3 sentries a level'] },
  strike:   { name: 'AIRSTRIKE', col: '#ff9d4d', rp: 8, cost: [8000, 16000, 32000], kit: true,
              desc: ['A plane bombs the whole lane in front of you', '2 airstrikes a level', 'Three planes at once, 2 a level'] },
  sell:     { name: 'SELL RESEARCH', desc: 'Trade spare research points for cash', rp: 0, sell: 3, pays: n => 1200 + 200 * n, col: '#ffd84d', team: true },
};
for (const k in UPG) { const u = UPG[k]; u.max = u.cost ? u.cost.length : 99; if (!u.short) u.short = u.name; }      // no cost list: can be bought again and again
const SHOP = [
  { name: 'FIREPOWER', note: 'each of you buys your own', keys: ['cannon', 'blast', 'spread', 'rockets', 'chain', 'turbo'] },
  { name: 'SURVIVAL', note: 'armour, magnet and spare tanks are your own', keys: ['armor', 'magnet', 'spare', 'delivery', 'thaw'] },
  { name: 'HOME BASE', note: 'shared', keys: ['core', 'walls', 'towers', 'cryo', 'tesla', 'ally'] },
  { name: 'SPECIAL KIT', note: 'your own, on the kit button (bombs have their own). It refills every level', keys: ['bombs', 'decoy', 'nova', 'sentry', 'strike', 'sell'] },
];
// ---- what each rank does (index 0: not bought) ----
const POWERS = {
  reload: [1, 0.85, 0.8, 0.66, 0.6, 0.46], shell: [1, 1.12, 1.18, 1.32, 1.38, 1.5], inAir: [1, 1, 2, 2, 3, 4],
  dmg: [1, 2, 2, 3, 4], blast: [0, 0, 32, 42, 56],
  spread: [0, 1, 2, 3], spreadAngle: 0.2,
  rockets: [null, { gap: 4, n: 1, dmg: 2 }, { gap: 2.6, n: 1, dmg: 2 }, { gap: 2.6, n: 2, dmg: 3 }, { gap: 2.3, n: 3, dmg: 4 }],
  chain: [0, 1, 2, 4], chainDmg: [0, 1, 1, 2], chainHop: 3.5,
  speed: [1, 1.1, 1.2, 1.3, 1.4], grip: [1, 0.6, 0.25, 0, 0], ploughAt: 4,
  regrow: [0, 0, 9, 9, 4.5],                              // seconds unhit before a lost hit of armour grows back
  magnet: [0, 4, 8, 40], lasting: 0.25,
  delivery: [3, 15, 27],                                  // seconds into the level
  coreShield: [0, 0, 1, 1, 2],
  rebuild: [0, 0, 9, 4.5, 4.5], steelStart: 20, steelHit: 6,
  thawShield: 5,
};
const PU = {
  rapid:  { col: '#ffd84d', label: 'RAPID FIRE' },
  pierce: { col: '#ff9d4d', label: 'PIERCING SHELLS' },
  shield: { col: '#7db8ff', label: 'SHIELD' },
  repair: { col: '#6dffb0', label: 'CORE REPAIR' },
  life:   { col: '#ff7a9c', label: 'EXTRA TANK' },
  chip:   { col: RP_COL, label: 'RESEARCH' },
  bag:    { col: CASH_COL, label: 'CASH BACK' },
};
// what an enemy gets when it reaches a pickup first
const STEAL = { rapid: 'RAPID FIRE', pierce: 'WALL BREAKER', shield: 'A SHIELD', repair: 'REPAIRS FOR ITS SQUAD', life: 'BACKUP: 2 MORE TANKS', chip: 'YOUR RESEARCH', bag: 'YOUR CASH' };
const ICECOL = { col: '#9fc4d8', dark: '#4b6a80', lite: '#e6f6ff' };     // frozen tanks
const FONT = '"Avenir Next", "Futura", system-ui, sans-serif';

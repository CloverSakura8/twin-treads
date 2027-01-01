// Fixed numbers and data tables: arena size, tile types, enemy types, upgrades, pickups,
// colours, and the campaign and balance settings. A new enemy type, upgrade or pickup starts here.
'use strict';

const T = 32, HUD = 58;
const VW = 960, VH = 540, W = VW, H = VH + HUD;          // the play area on screen, and the whole canvas
const MW = 672, MH = 538;                                // menus are laid out in a box this size, then scaled to fit
let COLS = 49, ROWS = 37, PW = COLS * T, PH = ROWS * T;  // the world, in tiles and px: setWorld (world.js) grows it with the level
const EMPTY = 0, WALL = 1, BLOCK = 2, WATER = 3, CANOPY = 4, MUD = 5, SANDBAG = 6, RUBBLE = 7, ICE = 8, TOWER = 9, HQ_TILE = 10;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];           // 0 up, 1 right, 2 down, 3 left
// your base, always in the middle of the world: setWorld fills these in
const CORE = { c: 0, r: 0 }, RING = [], P_SPAWN = [{ c: 0, r: 0 }, { c: 0, r: 0 }], A_SPAWN = { c: 0, r: 0 };
const PCOL = [{ col: '#ff4f87', dark: '#a51f4d', lite: '#ffc2d6' }, { col: '#35d6ff', dark: '#11789a', lite: '#c4f3ff' },
              { col: '#5b83ff', dark: '#22399c', lite: '#dbe4ff' }];      // your AI tanks
// bs: shell speed, fd: reload time, fr: chance per second to fire once reloaded.
// The four expansion types copy bs/fd/fr from the closest original type (noted on each line).
// cap: most alive or warping in at once.
const ETYPES = {
  grunt:  { speed: 52, hp: 1, bs: 190, fd: 1.0, fr: 0.9, score: 20, col: '#aab6cc', dark: '#5c6880', lite: '#e3e9f5' },
  scout:  { speed: 98, hp: 1, bs: 210, fd: 1.1, fr: 0.7, score: 25, col: '#f3c64e', dark: '#8f6f1c', lite: '#fff0bf' },
  gunner: { speed: 50, hp: 1, bs: 330, fd: 0.6, fr: 1.6, score: 35, col: '#c08bff', dark: '#6a3fb0', lite: '#ead9ff' },
  heavy:  { speed: 38, hp: 3, bs: 200, fd: 1.0, fr: 0.9, score: 50, col: '#ff8257', dark: '#9c3d1c', lite: '#ffd8c9' },
  striker:{ speed: 80, hp: 2, bs: 280, fd: 0.7, fr: 1.3, score: 55, col: '#7be37b', dark: '#2c7a35', lite: '#d9ffd9' },
  guardian:   { speed: 42, hp: 3, bs: 200, fd: 1.0, fr: 0.9, score: 60, col: '#4fc9a6', dark: '#1c6652', lite: '#d4fff0' },            // like heavy
  siege:      { speed: 38, hp: 2, bs: 200, fd: 1.0, fr: 0.9, score: 60, col: '#c4ae5e', dark: '#6b5b22', lite: '#f6ecc4', wallDmg: 2, cap: 3 },  // like heavy
  repair:     { speed: 48, hp: 2, bs: 190, fd: 1.0, fr: 0.9, score: 60, col: '#e4ebf5', dark: '#4f6f86', lite: '#5cf29a', cap: 3 },    // like grunt
  interceptor:{ speed: 95, hp: 1, bs: 210, fd: 1.1, fr: 0.7, score: 35, col: '#ff5f5f', dark: '#8f1f2a', lite: '#ffd0d0' }, // like scout
  truck:  { speed: 58, hp: 4, bs: 190, fd: 1.0, fr: 0.9, score: 300, col: '#ffd84d', dark: '#7a5a12', lite: '#fff3c4' },   // supply truck: carries upgrades between bases, never shoots
  ace:    { speed: 74, hp: 1, bs: 270, fd: 0.55, fr: 1.8, score: 0, col: '#ff5c9a', dark: '#7d1444', lite: '#ffc4dc' },          // health and weapons: ACE and ACES
  boss:   { speed: 34, hp: 100, bs: 240, fd: 1.7, fr: 0, score: 5000, col: '#d63c5e', dark: '#5e1226', lite: '#ffc0cc' },
};

// ---- campaign ----
const MAX_LEVEL = 50;
// Raids: every so often a group sets off for your core together, with a warning. In between, you're free to explore.
// first: when, in seconds. gap: time between raids. size: how many tanks
const RAID = { first: n => Math.max(22, 45 - n), gap: n => Math.max(30, 74 - n * 1.9), size: (n, np) => Math.min(14, 2 + Math.floor(n * 0.33) + (np > 1 ? 1 : 0)) };
// Each time you lose on the same level, there are fewer of them on the next try, up to `most` times, and you start with one more tank.
// You also keep this share of the `cash` you'd earned
const MERCY = { step: 0.14, most: 3, cash: 0.5 };
// Most enemies out at once, however big their factories
const FIELD_CAP = 64;
// Packs (packs.js). gap: seconds between them. size: tanks. sides: the levels from which they come from two sides, then three.
// near, far: how many tiles' drive from you they start. skip: types that are too slow or too clever for a pack.
// reload, aim, shell: what makes them worse shots than other tanks (times the reload, seconds longer to aim, times the shell's speed)
const PACK = { first: 7, gap: n => Math.max(4.5, 9 - n * 0.33), size: (n, duo) => Math.min(26, Math.round((5 + n * 0.8) * (duo ? 1.35 : 0.75))), sides: [4, 10], near: 11, far: 17, skip: ['heavy', 'siege', 'repair', 'guardian'], reload: 2.7, aim: 0.55, shell: 0.85 };
// Bruisers: one tank in `every`. Health: times hp, plus `plus`, plus `perLevel` a level. rapid: the first level they have rapid fire. more: the first with something else too.
const BRUISER = { every: 10, hp: 2.5, plus: 2, perLevel: 0.4, rapid: 2, more: 12, loot: 0.45, size: 1.28 };
// Minefields (mines.js). r: how far a mine reaches (px). chain: how close another has to be to go off with it. proof: the chassis that mines can't hurt
const MINES = { from: 4, fields: n => Math.min(12, 3 + Math.floor(n / 3)), r: 34, chain: 50, dmg: 4, proof: 2 };
// Squads (squads.js): raids from level `from` on. repair, siege, guardian: the first level with one of those in the squad.
// twoDuo, twoSolo: when every other raid becomes two squads from different sides, each `share` of the usual size.
// fight: tiles from the leader at which they turn on you. storm: how far from your core they break ranks. place: tiles kept behind the leader.
// tough: how much more health the tank in front has (and a shield, from level `shield` on). react, fire: a squad aims and reloads quicker than lone tanks
const SQUAD = { from: 3, repair: 5, siege: 8, guardian: 13, sieges: n => (n < 8 ? 0 : n < 22 ? 1 : 2), twoDuo: 12, twoSolo: 20, share: 0.65, fight: 7, storm: 10, formFor: 12, hurry: 1.25, tough: n => 1 + 0.6 * ramp(n, 3, 12), react: n => 1 - 0.4 * ramp(n, 3, 12), fire: n => 1 - 0.2 * ramp(n, 3, 12), shield: 7, place: { line: 1, mend: 1.6, back: 3.2, lead: 0 } };
// Enemy aces (aces.js). One per level from `from` on, apart from boss levels. first: seconds in (`again` if it got away last time).
// second, third: levels at which they bring another weapon. better: levels at which the weapons go up a rank
const ACE = {
  from: 6, first: 20, again: 12, second: 12, third: 25, better: [18, 34], cash: 1000, cashPer: 200, rp: 2, stand: 1.1,
  hp: (n, duo) => Math.round((8 + n * 1.6 + n * n * 0.18) * (duo ? 1.4 : 1)),
  react: n => 0.55 - 0.41 * ramp(n, 5, 18), dodge: n => 0.15 + 0.6 * ramp(n, 5, 22), fire: n => 1.7 - 0.7 * ramp(n, 5, 14),      // the first ones aim and reload slowly
  rocket: { n: [1, 2, 3], gap: 3.5, range: 10, turn: 2.3, commit: 64, speed: 215, life: 3.4 },      // commit: this close (px), it stops turning and flies straight on
  wave: { r: [92, 104, 116], warn: 0.95, gap: 6.5 },
  names: { rockets: 'homing rockets', spread: 'a spread shot', nova: 'a shockwave' },
};
// they take turns. tough, quick: health and speed next to other aces
const ACES = [
  { name: 'ROCKET ROSIE',   arms: ['rockets', 'spread', 'nova'], tough: 0.95, quick: 1,    col: '#ff5c9a', dark: '#7d1444', lite: '#ffc4dc' },
  { name: 'THE HORNET',     arms: ['spread', 'rockets', 'nova'], tough: 0.8,  quick: 1.2,  col: '#ffcf33', dark: '#5c4300', lite: '#fff2b8' },
  { name: 'BASHER BETTY',   arms: ['nova', 'spread', 'rockets'], tough: 1.25, quick: 0.95, col: '#b07bff', dark: '#43208a', lite: '#e5d4ff' },
  { name: 'BARON BOOM',     arms: ['rockets', 'nova', 'spread'], tough: 1.1,  quick: 0.95, col: '#ff8a3c', dark: '#7a3000', lite: '#ffd9bd' },
  { name: 'DOCTOR SCATTER', arms: ['spread', 'nova', 'rockets'], tough: 1,    quick: 1.05, col: '#3fd6c6', dark: '#0d5a55', lite: '#c9fff8' },
  { name: 'COLONEL CLANK',  arms: ['nova', 'rockets', 'spread'], tough: 1.35, quick: 0.9,  col: '#9fb4d8', dark: '#33456a', lite: '#eef4ff' },
];
// Boss levels. Each variant scales the original Juggernaut by its own numbers only (they never stack).
// hp: health multiplier, speed: movement multiplier, fire: multiplier on the time between volleys.
const BOSSES = {
  20: { name: 'JUGGERNAUT',         sub: 'Destroy the Juggernaut',         next: 'BOSS: THE JUGGERNAUT',     hp: 1,    speed: 1,    fire: 1,   col: '#d63c5e', look: '' },
  30: { name: 'ARMORED JUGGERNAUT', sub: 'Destroy the Armored Juggernaut', next: 'BOSS: ARMORED JUGGERNAUT', hp: 1.2,  speed: 1,    fire: 1,   col: '#b23652', look: 'armored' },
  40: { name: 'FAST JUGGERNAUT',    sub: 'Destroy the Fast Juggernaut',    next: 'BOSS: FAST JUGGERNAUT',    hp: 1,    speed: 1.15, fire: 1,   col: '#ec4f73', look: 'fast' },
  50: { name: 'FINAL JUGGERNAUT',   sub: 'Destroy the Final Juggernaut',   next: 'THE FINAL BATTLE',         hp: 1.35, speed: 1,    fire: 0.9, col: '#c22a4c', look: 'final' },
};
// ---- the world ----
// cols, rows: size on level 1; it grows from there. bases, stock: how many enemy bases, and tanks each can build.
// sight: how far you light up the map (tiles). freeTime, takeTime: seconds next to a captured tank or neutral turret. truckEvery: seconds between a base's supply trucks
const WORLD = {
  cols: 49, rows: 37, roadSpeed: 1.12, sight: 9, freeTime: 1.5, takeTime: 1.4, truckEvery: 30,
  topTech: n => (n < 4 ? 1 : n < 10 ? 2 : 3),             // how many upgrades a base can get in one level
  bases: n => (n < 3 ? 2 : n < 7 ? 3 : n < 15 ? 4 : n < 28 ? 5 : 6),
  stock: (n, np) => Math.round((BOSSES[n] ? 24 : 17 + n * 1.9) * (np > 1 ? 1.6 : 0.9)),
};
const RANGE = [11, 9];                                   // how many tiles your shells and theirs fly
const DIFF = {
  maxField: (n, np) => Math.round((13 + n * 2.6) * (np > 1 ? 1.4 : 0.78) * (BOSSES[n] ? 0.6 : 1)),      // most enemies out at once, warp-ins included, up to FIELD_CAP
  atHome: 0.45,                                          // how much of that the bases fill by themselves. The rest is for packs
  start: n => (n < 3 ? 2 : n < 9 ? 3 : n < 20 ? 5 : 6),             // tanks waiting at each base when the level starts
  gap: n => Math.max(0.35, 2 - n * 0.1),      // time between new tanks (s)
  boss: { 20: 1.7, 30: 3.2, 40: 5.5, 50: 9 },            // boss health on top of its own multiplier
};
// What the enemy buys for itself, one upgrade after every level (enemybase.js picks). k: how many times it has bought it.
const FOE_TECH = {
  armour: { name: 'THICKER ARMOUR', note: 'their tanks take more hits', hp: (k, duo) => Math.round(k * 0.35 + Math.max(0, k - 4) * (duo ? 0.8 : 0.5)) },
  loader: { name: 'FASTER LOADERS', note: 'they fire more often', rate: k => 1 + k * 0.07 },
  engine: { name: 'BETTER ENGINES', note: 'they drive faster', speed: k => Math.min(1.55, 1 + k * 0.055) },
  guns:   { name: 'BIGGER GUNS', note: 'faster shells that hit harder', shell: k => Math.min(1.65, 1 + k * 0.065), punch: k => 1 + (k >= 5) + (k >= 8) },   // punch: hits of your armour one shell knocks off
  shield: { name: 'SHIELD GENERATORS', note: 'more of them arrive powered up' },
  factory: { name: 'BIGGER FACTORIES', note: 'more tanks in every pack', field: k => k * 2, pack: k => Math.floor(k * 0.6), gap: k => 1 / (1 + k * 0.08) },
  // only ever bought with the extra upgrade an easy win gives them (PACE)
  lookout: { name: 'BETTER LOOKOUTS', note: 'they see further and shoot sooner', extra: true, sight: k => 1 + k * 0.07, react: k => 1 / (1 + k * 0.12) },
};
// Keeping pace: win a level from `from` on without losing a tank or taking a hit on your core, and they buy one more
// upgrade than usual. Never armour, so they get cleverer and quicker rather than slower to kill. Each has a limit.
// Lose the game and they give back the last `back` of them.
const ramp = (n, a, b) => Math.max(0, Math.min(1, (n - a) / (b - a)));      // 0 up to level a, 1 from level b on
const PACE = { from: 3, back: 2, most: { loader: 13, engine: 10, guns: 10, shield: 13, factory: 14, lookout: 5 } };
// Expansion enemies' share of regular spawns: `intro` on level `from`, then +`step` a level up to `max`.
// All four together stay under 35%; the rest use the original mix.
const NEW_FOES = {
  guardian:    { from: 13, intro: 0.05, step: 0.005, max: 0.10 },
  siege:       { from: 17, intro: 0.04, step: 0.004, max: 0.08 },
  repair:      { from: 7,  intro: 0.06, step: 0.001, max: 0.08 },
  interceptor: { from: 27, intro: 0.05, step: 0.004, max: 0.09 },
};
const SIEGE_REACH = 11;                                 // tiles from which a Siege Tank can shell your core (7 for the rest)
const REPAIR_TANK = { every: 5, raid: 2.5, heal: 0.12, range: 64 };      // seconds between repairs (raid: with a squad), how much of the tank's health each one gives back (at least 1 HP), and how close it has to be

// ---- terrain ----
// from: first level it appears on. w: weight among new-terrain pieces.
const TERRAIN = {
  mud:     { tile: MUD,     from: 2,  w: 3, speed: 0.48 },
  sandbag: { tile: SANDBAG, from: 5, w: 3, hp: 1 },
  rubble:  { tile: RUBBLE,  from: 7,  w: 2, speed: 0.75, fromBrick: 0.25 },  // chance a shot-out brick (not a core brick) leaves rubble
  ice:     { tile: ICE,     from: 3,  w: 3, slide: 0.3 },                    // seconds a tank keeps sliding after letting go or turning
};
// ---- co-op rescue, lives, base defence ----
const RESCUE = { radius: 40, time: 2, near: 4, far: 8 };   // near/far: preferred path distance (tiles) from the survivor's spawn
const LIVES_CAP = 5, LIVES_BACK = 3;                    // clearing a level gives anyone below LIVES_BACK one tank back
const ARMOR_FREE = 1;                                    // hits every tank can take before it's destroyed, without any Armour
const CORE_HP = 4;                                       // your core's health before any Core Armour
const CORE_GRACE = 6;                                  // seconds your core can't be hurt after a hit: time to get home
const SPAWN_SHIELD = 2.5;
const PICKUP_R = 22;

// ---- cash and research ----
// Cash: every point scored is also a point of cash in the shared pot. Research unlocks technologies in the workshop.
const START_CASH = 1000;                                 // per player who starts the game
const START_RP = 1, CLEAR_RP = 1, FLAWLESS_RP = 1, BOSS_RP = 5, CHIP_RP = 1;
const clearCash = n => 250 + 150 * n;                    // each player, for clearing level n
const CASH_COL = '#ffd84d', RP_COL = '#c6ff4d';
const SHOP_WAIT = 45;                                    // seconds the second player gets once the first is ready

// ---- enemy bonuses ----
const DROP_CHANCE = 0.09, PICKUP_TTL = 14, RAPID = { time: 8, shells: 2, reload: 0.5 }, CHIP_TTL = 20;
const TANK = { speed: 114, shell: 315, reload: 0.25, respawn: 1.3 };      // a player's tank before any upgrades
// how many of a level's bruisers carry a research chip
function eliteCount(n) { return n < 10 ? 1 : n < 20 ? 2 : n < 30 ? 3 : n < 40 ? 5 : 7; }
function eliteBoons(n) { return n < 25 ? 1 : n < 38 ? 2 : 3; }      // bonuses each of them has
const BOONS = { rapid: 1, shield: 1, pierce: 8 };        // what a powered-up enemy can have, and the first level it can arrive with it
const FOE = { guard: 2, rapidRate: 1.4, rapidDelay: 0.65, rapidShell: 1.15, breaker: 4, backup: 2, greedy: 0.6, sniff: 11, near: 4.5 };

// ---- the enemy bases ----
// hp + perLevel * level, and late more a level after 15 (times duo with two players). grace: seconds it can't be hurt after a hit. maxHit: most one shell can take off.
// guns: levels its turrets arrive (one from the start, like yours). alarm: seconds it calls for extra guards after a hit.
const HQ = { hp: 8, perLevel: 1.1, late: 0.8, duo: 1.35, grace: 0.25, maxHit: 3, cash: 250, cashPer: 30, rp: 1, guns: [1, 6, 16, 28], alarm: 5 };

// ---- boxes that drop for either side ----
// first, gap: seconds. freezeThem, freezeUs, giant, steel, rush: how long each lasts. fuse: warning before the bombs land.
const BOX = { first: 6, gap: 13, fall: 1.7, ttl: 20, freezeThem: 5, freezeUs: 3.5, mash: 0.42, bombR: 34, fuse: 1.3, giant: 11, steel: 15, rush: 9 };
const BOXES = {      // w: how often. us, them: what the banner says when that side gets it
  freeze: { name: 'FREEZE',    w: 3,   col: '#9fe8ff', us: 'Every enemy is frozen. Go!', them: 'Mash fire to break out!' },
  bombs:  { name: 'AIR RAID',  w: 2,   col: '#ff8a4d', us: 'Bombs on the tanks and the base nearest you', them: 'Incoming! Get off the targets' },
  giant:  { name: 'GIANT',     w: 2,   col: '#ffd84d', us: 'Drive through walls and shrug off three hits', them: 'A giant is coming for you' },
  backup: { name: 'BACKUP',    w: 1.5, col: '#7d9cff', us: 'An AI tank joins you for this level', them: 'Three more tanks are on the way' },
  steel:  { name: 'STEEL WALLS', w: 1.5, col: '#cfd9ea', us: 'Your base walls are steel', them: 'All their base walls are steel' },
  cash:   { name: 'CASH',      w: 1.8, col: '#ffd84d', us: 'Straight into the pot', them: '' },
  rush:   { name: 'OVERDRIVE', w: 2,   col: '#6dffb0', us: 'Faster driving, faster firing', them: 'They are faster for a while' },
};
// ---- combos and twists ----
const COMBO = { time: 2.6, step: 0.05, max: 1.6, names: { 5: 'FIVE IN A ROW', 10: 'RAMPAGE', 18: 'UNSTOPPABLE', 30: 'LEGENDARY' } };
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
const PADS = { towers: [], tesla: [], cryo: [] };        // where they stand: setWorld (world.js)
const TOWERS = {
  gun:    { hp: 5, range: 7.5, gap: 0.75, speed: 310, col: '#5ee0c0' },
  sentry: { hp: 3, range: 5, gap: 1.2, speed: 310, col: '#5ee0c0' },
  foe:    { hp: 3, range: 5, gap: 3.6, speed: 205, col: '#ff6b5a' },                        // the enemy bases' turrets
  post:   { hp: 5, range: 6.5, gap: 0.9, theirs: 3, speed: 310, col: '#9fb0c8' },                      // neutral: fights for whoever took it last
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
  chassis:  { name: 'CHASSIS', col: '#b8c6e0', rp: 0, cost: [1500, 7000, 18000, 36000],
              desc: ['Carries your first real guns. Adds a little weight', 'Room for bigger guns and armour, and mines can\'t hurt you', 'Room for bigger guns and armour again', 'Carries the biggest guns and armour there are'] },
  cannon:   { name: 'RAPID CANNON', col: '#ffd84d', rp: 0, cost: [2500, 9000, 19000, 34000, 58000],
              desc: ['Reload and fire 15% quicker', 'A second shell in the air', 'Quicker again', 'A third shell in the air', 'A fourth shell, and the quickest reload'] },
  turbo:    { name: 'TURBO ENGINE', short: 'ENGINE', col: '#6dffb0', rp: 0, cost: [1500, 5000, 13000, 34000],
              desc: ['More speed to carry the weight, and better grip', 'Faster again. Mud and ice bother you less', 'Faster again, with hardly any slipping', 'Top speed on any ground, and straight through brick'] },
  blast:    { name: 'BLAST SHELLS', col: '#ff6b6b', rp: 6, cost: [5500, 15000, 30000, 52000],
              desc: ['+1 damage per shell', 'Shells explode and hurt everything close by', '+1 damage and a bigger blast', '+1 damage and a huge blast'] },
  spread:   { name: 'SPREAD SHOT', col: '#ff9d4d', rp: 11, cost: [13000, 32000, 60000],
              desc: ['Fire three shells at once, in a fan', 'Five shells at once', 'Seven shells at once'] },
  rockets:  { name: 'HOMING ROCKETS', short: 'ROCKETS', col: '#ff8a4d', rp: 13, cost: [14000, 30000, 50000, 75000],
              desc: ['A rocket launches by itself every few seconds', 'Rockets launch more often', 'Two rockets at a time', 'Three at a time, with bigger warheads'] },
  chain:    { name: 'LIGHTNING ROUNDS', short: 'LIGHTNING', col: '#ffe066', rp: 16, cost: [18000, 36000, 64000],
              desc: ['Each hit jumps to one more enemy', 'Each hit jumps to two more', 'Jumps to four more, and hits harder'] },

  armor:    { name: 'ARMOUR', col: '#7db8ff', rp: 6, cost: [3000, 9500, 22500, 45000],
              desc: ['Survive one extra hit', 'Two extra hits, and they grow back', 'Three extra hits', 'Four extra hits that grow back twice as fast'] },
  magnet:   { name: 'MAGNET', col: '#ff7ab8', rp: 4, cost: [2400, 8000, 22500],
              desc: ['Pickups fly to you. Everything lasts 25% longer', 'Pulls from further away, lasts 50% longer', 'Pulls in everything on your screen, lasts 75% longer'] },
  delivery: { name: 'BOX DELIVERY', col: '#ffd84d', rp: 6, cost: [5000, 14500, 29000], team: true,
              desc: ['A box just for you lands by your base every level', 'Two boxes a level', 'Three boxes a level'] },
  thaw:     { name: 'DEFROSTER', col: '#ffb066', rp: 4, cost: [3000, 11000, 25500], duo: true, team: true,
              desc: ['Free a frozen partner on the spot, once a level', 'Twice a level, and they come back shielded', 'Three times a level'] },
  spare:    { name: 'SPARE TANK', col: '#ff7a9c', rp: 0, price: n => 1500 + 300 * n, desc: 'One more tank in reserve (up to ' + LIVES_CAP + ')' },

  core:     { name: 'CORE ARMOUR', col: '#6dffb0', rp: 0, cost: [2400, 8000, 19000, 41500], team: true,
              desc: ['+1 core health', '+1 health, and the first hit each level is blocked', '+1 core health', '+1 health, and the first two hits are blocked'] },
  walls:    { name: 'FORTRESS WALLS', short: 'FORTRESS', col: '#e2aa72', rp: 4, cost: [3000, 9500, 21000, 41500], team: true,
              desc: ['Core walls take one more hit', 'Tougher, and fallen walls rebuild themselves', 'Tougher, and they rebuild twice as fast', 'Steel for 20s each level, and whenever the core is hit'] },
  towers:   { name: 'GUN TOWERS', col: '#5ee0c0', rp: 9, cost: [0, 0, 8000, 19000, 40000], team: true,
              desc: ['', '', 'A third gun tower', 'A gun tower on every corner', 'Twin barrels: every tower hits twice as hard'] },
  cryo:     { name: 'CRYO TOWER', col: '#cdf3ff', rp: 12, cost: [13000, 22500, 41500], team: true,
              desc: ['Slows every enemy near your base by 35%', 'Slows them by 50%', 'Slows them by 65%'] },
  tesla:    { name: 'TESLA COIL', col: '#8fd4ff', rp: 16, cost: [16000, 25500, 41500, 64000], team: true,
              desc: ['Zaps the nearest enemy, even through walls', 'Quicker, and hits two', 'Hits three, and harder', 'A storm: hits five at a time'] },
  ally:     { name: 'AI FRIEND', col: '#7d9cff', rp: 28, cost: [48000, 64000, 88000], team: true,
              desc: ['An AI tank every level. Give it orders with one button', 'Tougher, quicker, and hits harder', 'An ace: toughest, quickest, hits hardest'] },

  bombs:    { name: 'REMOTE BOMBS', short: 'BOMBS', col: '#ff6b6b', rp: 4, cost: [3000, 9500, 21000, 41500],
              desc: ['The bombs on your bomb button get a bigger blast', 'Ready again in half the time, and they hit harder', 'Fire shoots out in four directions', 'An enormous blast. Stand well back'] },
  decoy:    { name: 'DECOY TANK', short: 'DECOY', col: '#ff9de0', rp: 6, cost: [5000, 13000, 24000], kit: true,
              desc: ['A fake tank lures enemies in, then blows up', '2 decoys a level, with a bigger bang', '3 decoys a level'] },
  nova:     { name: 'SHOCKWAVE', col: '#d9b3ff', rp: 9, cost: [6500, 17500, 38500], kit: true,
              desc: ['Blast everything around you, shells too. Twice a level', 'Wider and stronger, 3 a level', 'Enormous, 4 a level'] },
  sentry:   { name: 'SENTRY TURRET', short: 'SENTRY', col: '#5ee0c0', rp: 10, cost: [8000, 17500, 35000], kit: true,
              desc: ['Put a turret down anywhere. Face it to pick it up', '2 sentries a level', '3 sentries a level'] },
  strike:   { name: 'AIRSTRIKE', col: '#ff9d4d', rp: 16, cost: [13000, 25500, 51000], kit: true,
              desc: ['A plane bombs the whole lane in front of you', '2 airstrikes a level', 'Three planes at once, 2 a level'] },
  sell:     { name: 'SELL RESEARCH', desc: 'Trade spare research points for cash', rp: 0, sell: 3, pays: n => 600 + 60 * n, col: '#ffd84d', team: true },
};
for (const k in UPG) { const u = UPG[k]; u.max = u.cost ? u.cost.length : 99; if (!u.short) u.short = u.name; }      // no cost list: can be bought again and again
const SHOP = [
  { name: 'FIREPOWER', note: 'your own. Every gun needs a strong enough chassis, and makes you heavier', keys: ['chassis', 'cannon', 'blast', 'spread', 'rockets', 'chain'] },
  { name: 'SPEED AND SURVIVAL', note: 'armour slows you down, a better engine speeds you up', keys: ['turbo', 'armor', 'magnet', 'spare', 'delivery', 'thaw'] },
  { name: 'HOME BASE', note: 'shared', keys: ['core', 'walls', 'towers', 'cryo', 'tesla', 'ally'] },
  { name: 'SPECIAL KIT', note: 'your own, on the kit button (bombs have their own). It refills every level', keys: ['bombs', 'decoy', 'nova', 'sentry', 'strike', 'sell'] },
];
// What the next rank needs first: for each rank of a gun or of armour, the chassis that can carry it.
const NEEDS = { cannon: [1, 2, 3, 3, 4], blast: [1, 2, 3, 4], spread: [1, 2, 4], rockets: [2, 2, 3, 4], chain: [2, 3, 4], armor: [0, 1, 2, 3] };
// Weight: how much slower each rank makes you, as a share of a new tank's speed. The engine (POWERS.engine) wins it back. Nobody goes slower than SLOWEST.
const WEIGHT = { chassis: [0, 0.04, 0.08, 0.11, 0.14], armor: [0, 0.12, 0.2, 0.27, 0.33], cannon: [0, 0.01, 0.02, 0.03, 0.04, 0.05], blast: [0, 0.02, 0.03, 0.04, 0.05], spread: [0, 0.03, 0.05, 0.06], rockets: [0, 0.03, 0.05, 0.06, 0.07], chain: [0, 0.02, 0.03, 0.04] };
const SLOWEST = 0.6;
// ---- what each rank does (index 0: not bought) ----
const POWERS = {
  reload: [1, 0.85, 0.8, 0.66, 0.6, 0.46], shell: [1, 1.12, 1.18, 1.32, 1.38, 1.5], inAir: [1, 1, 2, 2, 3, 4],
  dmg: [1, 2, 2, 3, 4], blast: [0, 0, 32, 42, 56],
  spread: [0, 1, 2, 3], spreadAngle: 0.2,
  rockets: [null, { gap: 4, n: 1, dmg: 2 }, { gap: 2.6, n: 1, dmg: 2 }, { gap: 2.6, n: 2, dmg: 3 }, { gap: 2.3, n: 3, dmg: 4 }],
  chain: [0, 1, 2, 4], chainDmg: [0, 1, 1, 2], chainHop: 3.5,
  engine: [0, 0.16, 0.34, 0.55, 1], grip: [1, 0.75, 0.5, 0.25, 0], ploughAt: 4,
  regrow: [0, 0, 9, 9, 4.5],                              // seconds unhit before a lost hit of armour grows back
  magnet: [0, 4, 8, 15], lasting: 0.25,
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

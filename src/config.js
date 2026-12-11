// Fixed numbers and data tables: arena size, tile types, enemy types, upgrades, pickups,
// colours, and the campaign and balance settings. A new enemy type, upgrade or pickup starts here.
'use strict';

const T = 32, COLS = 21, ROWS = 15, HUD = 40;
const PW = COLS * T, PH = ROWS * T, W = PW, H = PH + HUD;
const EMPTY = 0, WALL = 1, BLOCK = 2, WATER = 3, CANOPY = 4, MUD = 5, SANDBAG = 6, RUBBLE = 7, ICE = 8;
const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];           // 0 up, 1 right, 2 down, 3 left
const CORE = { c: 10, r: 14 };
const RING = [[9, 13], [10, 13], [11, 13], [9, 14], [11, 14]];
const P_SPAWN = [{ c: 7, r: 14 }, { c: 13, r: 14 }];
const E_SPAWN = [{ c: 0, r: 0 }, { c: 10, r: 0 }, { c: 20, r: 0 }];
const PCOL = [{ col: '#ff4f87', dark: '#a51f4d', lite: '#ffc2d6' }, { col: '#35d6ff', dark: '#11789a', lite: '#c4f3ff' }];
// bs: shell speed, fd: reload time, fr: chance per second to fire once reloaded.
// The four expansion types copy bs/fd/fr from the closest original type (noted on each line).
// cap: most alive or warping in at once. hunter: 1 always chases players, 0 never does (default: 35% do).
const ETYPES = {
  grunt:  { speed: 52, hp: 1, bs: 190, fd: 1.0, fr: 0.9, score: 100, col: '#aab6cc', dark: '#5c6880', lite: '#e3e9f5' },
  scout:  { speed: 98, hp: 1, bs: 210, fd: 1.1, fr: 0.7, score: 150, col: '#f3c64e', dark: '#8f6f1c', lite: '#fff0bf' },
  gunner: { speed: 50, hp: 1, bs: 330, fd: 0.6, fr: 1.6, score: 200, col: '#c08bff', dark: '#6a3fb0', lite: '#ead9ff' },
  heavy:  { speed: 38, hp: 3, bs: 200, fd: 1.0, fr: 0.9, score: 300, col: '#ff8257', dark: '#9c3d1c', lite: '#ffd8c9' },
  striker:{ speed: 80, hp: 2, bs: 280, fd: 0.7, fr: 1.3, score: 400, col: '#7be37b', dark: '#2c7a35', lite: '#d9ffd9' },
  guardian:   { speed: 42, hp: 3, bs: 200, fd: 1.0, fr: 0.9, score: 350, col: '#4fc9a6', dark: '#1c6652', lite: '#d4fff0' },            // like heavy
  siege:      { speed: 38, hp: 2, bs: 200, fd: 1.0, fr: 0.9, score: 300, col: '#c4ae5e', dark: '#6b5b22', lite: '#f6ecc4', wallDmg: 2, cap: 2, hunter: 0 },  // like heavy
  repair:     { speed: 48, hp: 2, bs: 190, fd: 1.0, fr: 0.9, score: 350, col: '#e4ebf5', dark: '#4f6f86', lite: '#5cf29a', cap: 1 },    // like grunt
  interceptor:{ speed: 95, hp: 1, bs: 210, fd: 1.1, fr: 0.7, score: 200, col: '#ff5f5f', dark: '#8f1f2a', lite: '#ffd0d0', hunter: 1 }, // like scout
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
  maxField: 8,          // most enemies on the field at once, boss and warp-ins included
  minGap: 0.9,          // shortest time between warp-ins (s)
  speedCap: 1.30, fireCap: 1.54, shellCap: 1.27, hpCap: 2,
  waveCap: n => (n <= 30 ? 30 : n <= 40 ? 31 : 32),   // enemies in a regular level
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
const RESCUE = { radius: 40, time: 2, kitStep: 0.4, minTime: 1.2, near: 4, far: 8 };   // near/far: preferred path distance (tiles) from the survivor's spawn
const LIVES_CAP = 5;
const SPAWN_SHIELD = 2.5, EXT_SHIELD_STEP = 0.5, EMERGENCY_SHIELD = 2;
const PICKUP_R = 22, MAGNET_STEP = 8;
const FIELD_REPAIR_DELAY = 10, MAINT_DELAY = 10;
const TURRET = { range: [4, 5, 6], gap: [2.4, 1.9, 1.5], speed: 260 };          // per rank; range in tiles
const SUPPLY_TYPES = ['rapid', 'pierce', 'shield', 'emp'], SUPPLY_BONUS = 250;

// team: shared by both players. from: first offered after clearing that level. duo: only with two players.
// needs: only once the player owns that upgrade. filler: only offered when fewer than three others are left.
const UPG = {
  velocity: { name: 'HOT SHELLS',   short: 'HOT',    desc: 'Your shells fly 20% faster', max: 3, col: '#ffd84d' },
  reload:   { name: 'AUTOLOADER',   short: 'AUTO',   desc: 'Reload 15% quicker', max: 3, col: '#ff9d4d' },
  barrel:   { name: 'TWIN FEED',    short: 'TWIN',   desc: 'One more shell in the air at once', max: 2, col: '#ff7a9c' },
  damage:   { name: 'HEAVY SHELLS', short: 'HEAVY',  desc: '+1 damage per shell', max: 2, col: '#ff6b6b' },
  engine:   { name: 'TURBO TRACKS', short: 'TURBO',  desc: 'Drive 10% faster', max: 3, col: '#6dffb0' },
  armor:    { name: 'PLATING',      short: 'PLATE',  desc: 'Each tank shrugs off one extra hit', max: 2, col: '#7db8ff' },
  fuse:     { name: 'LONG FUSE',    short: 'FUSE',   desc: 'Pickups last 50% longer', max: 2, col: '#b99cff' },
  core:     { name: 'CORE PLATING', short: 'CORE',   desc: 'Core gains +1 max health (shared)', max: 2, col: '#6dffb0', team: true },
  spare:    { name: 'SPARE TANK',   short: 'SPARE',  desc: 'One more tank in reserve', max: 99, col: '#ff7a9c' },
  walls:    { name: 'REINFORCED WALLS', short: 'WALLS',   desc: 'Core bricks take +1 hit each (shared)', max: 2, col: '#e2aa72', team: true, from: 8 },
  cshield:  { name: 'CORE SHIELD',      short: 'C.SHIELD',desc: 'Blocks the first core hit each level (shared)', max: 1, col: '#7db8ff', team: true, from: 12 },
  turret:   { name: 'AUTO-TURRET',      short: 'TURRET',  desc: 'A core gun covers the lanes nearby (shared)', max: 3, col: '#5ee0c0', team: true, from: 15 },
  maint:    { name: 'MAINTENANCE',      short: 'MAINT',   desc: 'Rebuilds a lost core brick each level (shared)', max: 2, col: '#ffd84d', team: true, from: 20 },
  tracks:   { name: 'REINFORCED TRACKS',short: 'TRACKS',  desc: 'Mud, rubble and ice slow you less', max: 2, col: '#c9a46a', from: 9 },
  magnet:   { name: 'PICKUP MAGNET',    short: 'MAGNET',  desc: 'Grab pickups from further away', max: 2, col: '#ff9d4d', from: 11 },
  extshield:{ name: 'EXTENDED SHIELD',  short: 'EXT.SH',  desc: '+0.5s shield when you spawn or are rescued', max: 2, col: '#7db8ff', from: 13 },
  fieldrep: { name: 'FIELD REPAIR',     short: 'FIELD',   desc: 'Lost plating regrows after 10s unhit', max: 2, col: '#9fc8ff', from: 16, needs: 'armor' },
  kit:      { name: 'RESCUE KIT',       short: 'KIT',     desc: 'Free a frozen partner 0.4s faster', max: 2, col: '#9fe8ff', from: 6, duo: true },
  eshield:  { name: 'EMERGENCY SHIELD', short: 'E.SH',    desc: '2s shield after you free your partner', max: 1, col: '#9fe8ff', from: 10, duo: true },
  supply:   { name: 'SUPPLY DROP',      short: 'SUPPLY',  desc: 'A pickup waits near the core next level', max: 99, col: '#ffd84d', filler: true },
};
const PU = {
  rapid:  { col: '#ffd84d', label: 'RAPID FIRE' },
  pierce: { col: '#ff9d4d', label: 'PIERCING SHELLS' },
  shield: { col: '#7db8ff', label: 'SHIELD' },
  emp:    { col: '#b99cff', label: 'EMP BLAST' },
  repair: { col: '#6dffb0', label: 'CORE REPAIR' },
  life:   { col: '#ff7a9c', label: 'EXTRA TANK' },
};
const ICECOL = { col: '#9fc4d8', dark: '#4b6a80', lite: '#e6f6ff' };     // frozen tanks
const FONT = '"Avenir Next", "Futura", system-ui, sans-serif';

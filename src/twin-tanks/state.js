// Everything that changes during a game. Other files read and assign these directly.
'use strict';

let state = 'lobby', prevState = 'playing', time = 0;
let grid = [], wallHp = [];
let players = [null, null], enemies = [], tanks = [], bullets = [], powerups = [], parts = [], pending = [];
let wave = 0, core = { hp: CORE_HP, max: CORE_HP, flash: 0, shield: 0, safe: 0 }, boss = null, empTimer = 0, spawnTimer = 0, spawnIdx = 0, maxField = 4;
let kept = null;      // a raid or ace message that pickups, combos and the like don't push off the screen
let banner = null, shake = 0, cd = 0, cdLast = 0, clearT = 0, overT = 0, overWhy = '', won = false, shopLock = 0, shopT = null, shopDone = 0;
// team upgrades (shared by both players), time into the current level, and when each core brick was destroyed (null while standing)
function noTeamUp() { const t = {}; for (const k in UPG) if (UPG[k].team && !UPG[k].sell) t[k] = 0; t.towers = 2; return t; }      // two gun towers are free
let teamUp = noTeamUp(), levelT = 0, ringLost = [];
// the shared pot, and which technologies research has unlocked
let bank = { cash: 0, rp: 0 }, unlocked = new Set();
// towers and sentries on the map, remote bombs, decoys, airstrikes under way, and tesla bolts being drawn
let towers = [], charges = [], decoys = [], strikes = [], bolts = [];
// empTimer: seconds the enemies are still frozen. jamT: the same for your side (each player's own ice can crack sooner). coreHurt: has the core lost health this level?
// coreCall: seconds until the next warning that the core is under attack
// spawnNo / eliteAt: which spawns of this level arrive powered up
// allies: AI tanks on your side (the AI friend once bought, and backup from a box). thawLeft: Defroster uses left this level
let allies = [], thawLeft = 0;
// boxes on the field and bombs on their way; the timers of what boxes do: steel walls and overdrive for each side
let rockets = [], deliveries = 0;      // rockets in flight, and how many Box Deliveries have come this level
let boxes = [], airBombs = [], boxT = 0, lastBox = '', steelUs = 0, steelThem = 0, rushUs = 0, rushThem = 0;
// combo: kills in a row. twist: this level's twist, if any. scars: scorch marks. flash: a quick tint of the whole screen.
// hold, slowT: hit-stop and slow motion, in real seconds
let combo = { n: 0, t: 0, best: 0 }, twist = '', scars = [], flash = null, hold = 0, slowT = 0;
// the world: enemy bases, loot hidden in ruins and vaults, captured tanks to free, warp gates, where enemy patrols call in, and how many tiles you've lit up
let bases = [], finds = [], captives = [], gates = [], patrolStops = [], seenCount = 0, mapDirty = true, wonByBases = false;
// what the enemy has bought so far, and its latest buy
const noFoeTech = () => Object.fromEntries(Object.keys(FOE_TECH).map(k => [k, 0]));
let foeTech = noFoeTech(), foeBought = '';
// foeExtra: what they've bought with the extra upgrade an easy win gives them, in order. foeBonus: the one from the last level, if any. tankLost: has either of you lost a tank this level?
let tries = 0;      // how many times you've lost on this level
const mercy = () => 1 - MERCY.step * Math.min(MERCY.most, tries);
let foeExtra = [], foeBonus = '', tankLost = false;
// squads on a raid (squads.js). raidNo: raids this level. raidFrom: the base the last one came from
let squads = [], squadId = 0, squadT = 0, raidNo = 0, raidFrom = null;
// the level's ace, once it's here (aces.js). aceAway: the last one got away, so it'll be back
let packT = 0, chipsLeft = 0, mines = [];      // seconds until the next pack (packs.js), research chips still to come with this level's bruisers, and mines (mines.js)
const mineMap = new Set();
let ace = null, aceT = 0, acesBeaten = 0, aceAway = false;
// the order your AI tanks are following, whether a player chose it, and whom they follow
let raidT = 0;                         // seconds until the next raid on your core
let aiOrder = 'guard', orderGiven = false, leader = 0;
let jamT = 0, coreHurt = false, coreCall = 0, spawnNo = 0, eliteAt = new Set();
let best = 0;
try { best = +localStorage.getItem('twinTanksBest') || 0; } catch (e) {}
function inGame() { return state === 'playing' || state === 'clear' || state === 'paused' || state === 'upgrade'; }

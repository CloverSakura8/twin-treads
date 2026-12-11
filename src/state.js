// Everything that changes during a game. Other files read and assign these directly.
'use strict';

let state = 'lobby', prevState = 'playing', time = 0;
let grid = [], wallHp = [];
let players = [null, null], enemies = [], tanks = [], bullets = [], powerups = [], parts = [], pending = [], queue = [];
let wave = 0, core = { hp: 3, max: 3, flash: 0, shield: 0 }, boss = null, empTimer = 0, spawnTimer = 0, spawnIdx = 0, maxField = 4;
let banner = null, shake = 0, cd = 0, cdLast = 0, clearT = 0, overT = 0, overWhy = '', won = false, upT = 0, upLock = 0, upDone = 0;
// team upgrades (shared by both players), Supply Drops waiting for the next level, time into the current level,
// when each core brick was destroyed (null while standing), and Maintenance rebuilds left this level
let teamUp = { core: 0, walls: 0, cshield: 0, turret: 0, maint: 0 }, supplyQ = [], levelT = 0, ringLost = [], maintLeft = 0;
const gun = { team: 0, turret: true, cool: 0, aim: 0, flash: 0 };   // the core auto-turret; also the owner of its shells
let best = 0;
try { best = +localStorage.getItem('twinTreadsBest') || 0; } catch (e) {}
function inGame() { return state === 'playing' || state === 'clear' || state === 'paused' || state === 'upgrade'; }

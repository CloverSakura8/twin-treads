// The enemy bases. Each is a walled compound with gates, turrets, loot and a headquarters in the middle. It builds
// tanks until its stock runs out, and stops for good when the headquarters falls. Destroy them all to win.
// Also here: the supply trucks that upgrade a base, and what the enemy buys for itself between levels.
'use strict';

function liveBases() { return bases.filter(b => !b.dead); }
function baseAt(c, r) { return bases.find(b => b.c === c && b.r === r); }
function nearestBase(x, y, range, ok) {
  let best = null, bd = range;
  for (const b of bases) if (!b.dead && (!ok || ok(b))) { const d = Math.hypot(b.x - x, b.y - y); if (d < bd) { bd = d; best = b; } }
  return best;
}
function tanksLeft() { return enemies.filter(e => !e.dead).length + pending.length + bases.reduce((a, b) => a + (b.dead ? 0 : b.stock), 0); }
function hurtHQ(b, dmg, by) {
  if (!b || b.dead || b.flash > 0 || state !== 'playing') return;      // brief grace after each hit, like your own core
  b.hp -= dmg; b.flash = HQ.grace; if (onScreen(b.x, b.y)) { shake = Math.max(shake, 3); sfx.hq(); }
  burst(b.x, b.y, '#ff8a7a', 10, 150, 0.4);
  if (b.alarmT <= 0) orderT = 0;
  b.alarmT = HQ.alarm; b.found = true;
  if (b.hp <= 0) fallHQ(b, by);
}
function wreckHQ(b) {
  b.dead = true; b.stock = 0; grid[b.r][b.c] = EMPTY; scorch(b.x, b.y, 40); mapDirty = true;
  burst(b.x, b.y, '#ff6b5a', 90, 340, 1.4); burst(b.x, b.y, '#ffd84d', 40, 220, 1.1); ring(b.x, b.y, '#ffffff', 130); ring(b.x, b.y, '#ff8a7a', 80);
  for (const t of towers.slice()) if (t.team === 1 && t.home === b) wreckTower(t);
  for (const [c, r] of b.ring) if (grid[r][c] === WALL) breakWall(c, r);
}
function fallHQ(b, by) {
  wreckHQ(b); if (onScreen(b.x, b.y)) sfx.bigboom(); shake = Math.max(shake, 14); flash = { t: 0.2, col: '#ffffff' };
  const pay = HQ.cash + HQ.cashPer * wave;
  if (by && by.team === 0 && !by.turret && !by.ai) earn(by, pay, b.x, b.y + 34); else earnShared(pay, b.x, b.y + 34);
  addResearch(HQ.rp, b.x, b.y + 50);
  for (const p of players) if (p) rumble(p, 1, 500);
  gates.push({ x: b.x, y: b.y, t: 0 });      // what's left becomes a warp gate back to your base
  const left = liveBases().length;
  if (left || (boss && !boss.dead)) {
    slowMotion(0.35); orderT = 0;
    banner = { text: 'ENEMY BASE DESTROYED', sub: (left ? left + (left > 1 ? ' bases' : ' base') + ' to go. ' : '') + 'Drive onto the gate to warp home', t: 2.8, small: true, col: '#6dffb0' };
    return;
  }
  // that was the last one: the level is won, and every tank still out there goes up with it
  wonByBases = true; slowMotion(1.1); pending = [];
  for (const e of enemies) if (!e.dead) killEnemy(e, null, true);
}
// a base rebuilds one wall or turret (engineers and supply trucks do this)
function mendBase(b) {
  for (const [c, r] of [...b.ring, ...b.walls]) if (grid[r][c] === EMPTY && !tileTaken(mid(c), mid(r))) { grid[r][c] = WALL; wallHp[r][c] = tileHp(WALL, c, r); mapDirty = true; ring(mid(c), mid(r), '#5cf29a', 22); return true; }
  for (const [c, r] of b.pads) if (grid[r][c] === EMPTY && !tileTaken(mid(c), mid(r))) { addTower('foe', c, r).home = b; ring(mid(c), mid(r), '#5cf29a', 26); return true; }
  return false;
}
// A base that gets supplies goes up a level: every tank it has, and every one it builds from now on, is tougher and shoots faster
function upgradeBase(b, why) {
  if (b.tech >= WORLD.topTech(wave)) return;
  b.tech++; b.hp = Math.min(b.max, b.hp + b.max * 0.25); b.stock += 3;
  for (const e of enemies) if (!e.dead && e.home === b && !e.truck) rankUp(e, b.tech);
  ring(b.x, b.y, '#ffd84d', 90); sfx.steal();
  banner = { text: why, sub: 'Tanks from that base are now level ' + (b.tech + 1), t: 2.4, small: true, col: '#ff8a7a' };
}
function rankUp(e, rank) {
  while (e.rank < rank) { e.rank++; const h = 1 + Math.floor(wave / 15); e.hp += h; e.maxHp += h; e.fireDelay *= 0.86; e.speed *= 1.06; }
  ring(e.x, e.y, '#ffd84d', 30);
}
// Supply trucks: unarmed, and worth stopping. They run along the roads from one base to another.
function sendTrucks(dt) {
  if (state !== 'playing') return;
  const live = liveBases();
  for (const b of live) {
    if (live.length < 2 || (b.truckT -= dt) > 0) continue;
    b.truckT = WORLD.truckEvery + Math.random() * 12;
    if (enemies.filter(e => e.truck && !e.dead).length >= (wave < 10 ? 1 : 2)) continue;
    const to = pick(live.filter(o => o !== b && o.tech < WORLD.topTech(wave))); if (!to) continue;
    const [c, r] = b.spawns[roll(0, 3)], s = freeSpotNear(mid(c), mid(r), 13), e = makeEnemy('truck', s.x, s.y, b);
    e.truck = true; e.to = to; e.bag = 250 + 30 * wave; e.loot = ['bag', 'chip']; enemies.push(e); tanks.push(e);
    banner = { text: 'SUPPLY TRUCK ON THE MOVE', sub: 'Stop it before it upgrades a base. It\'s the yellow dot on the map', t: 2.6, small: true, col: '#ffd84d' }; sfx.elite();
  }
}
// ---- what the enemy buys between levels ----
// One upgrade per level (FOE_TECH in config.js), always from the two they're furthest behind on, so they grow evenly.
// After an easy win for you they get an extra one on top (PACE).
const punch = () => FOE_TECH.guns.punch(foeTech.guns);
function foeShops(n) {
  const got = [];
  while (Object.values(foeTech).reduce((a, b) => a + b, 0) < n - 1 + foeExtra.length) { const ks = Object.keys(foeTech).filter(k => !FOE_TECH[k].extra).sort((a, b) => foeTech[a] - foeTech[b] + (Math.random() - 0.5) * 0.9), k = pick(ks.slice(0, 2)); foeTech[k]++; got.push(k); }
  if (got.length) foeBought = got[got.length - 1];
}
const easyWin = () => wave >= PACE.from && !tankLost && !coreHurt;
function foeKeepsPace() {
  foeBonus = '';
  if (!easyWin()) return;
  const times = k => foeExtra.filter(x => x === k).length, ks = Object.keys(PACE.most).filter(k => foeTech[k] < PACE.most[k]).sort((a, b) => times(a) - times(b) + (Math.random() - 0.5) * 0.9);
  if (!ks.length) return;
  foeBonus = ks[0]; foeTech[foeBonus]++; foeExtra.push(foeBonus);
}

// The enemy base at the top of the arena. Destroying it wins the level at once. It has a gun turret from the
// start and more on later levels, and calls for extra guards when it's hit (foeai.js decides who comes).
// Boss levels have no base: the Juggernaut is the target there.
'use strict';

function isFoeRing(c, r) { return !!hq && FOE_RING.some(([a, b]) => a === c && b === r); }
function hqWall(n) { return 2 + (n >= 15 ? 1 : 0) + (n >= 30 ? 1 : 0); }
function newHQ(n) {
  if (BOSSES[n]) return null;
  const np = players.filter(Boolean).length, hp = Math.round((HQ.hp + HQ.perLevel * n + Math.max(0, n - 15) * 3) * (np > 1 ? HQ.duo : 1));
  return { x: HQ.c * T + 16, y: HQ.r * T + 16, hp, max: hp, flash: 0, alarmT: 0, dead: false };
}
function foePads(n) { return BOSSES[n] ? [] : FOE_PADS.slice(0, HQ.guns.filter(l => n >= l).length); }
function hurtHQ(dmg, by) {
  if (!hq || hq.dead || hq.flash > 0 || state !== 'playing') return;      // brief grace after each hit, like your own core
  hq.hp -= dmg; hq.flash = HQ.grace; shake = Math.max(shake, 3); sfx.hq();
  burst(hq.x, hq.y, '#ff8a7a', 10, 150, 0.4);
  if (hq.alarmT <= 0) orderT = 0;
  hq.alarmT = HQ.alarm;
  if (hq.hp <= 0) fallHQ(by);
}
function wreckHQ() {
  hq.dead = true; grid[HQ.r][HQ.c] = EMPTY; scorch(hq.x, hq.y, 40);
  burst(hq.x, hq.y, '#ff6b5a', 90, 340, 1.4); burst(hq.x, hq.y, '#ffd84d', 40, 220, 1.1); ring(hq.x, hq.y, '#ffffff', 130); ring(hq.x, hq.y, '#ff8a7a', 80);
  for (const t of towers.slice()) if (t.team === 1) wreckTower(t);
}
// the base is down: the level is won, and everything left goes up with it (no cash for tanks you didn't fight)
function fallHQ(by) {
  wreckHQ(); hq.won = true; sfx.bigboom(); shake = 18; slowMotion(1.1); flash = { t: 0.25, col: '#ffffff' };
  const pay = HQ.cash + HQ.cashPer * wave;
  if (by && by.team === 0 && !by.turret && !by.ai) earn(by, pay, hq.x, hq.y + 34); else earnShared(pay, hq.x, hq.y + 34);
  addResearch(HQ.rp, hq.x, hq.y + 50);
  queue = []; pending = [];
  for (const e of enemies) if (!e.dead) { bolts.push({ x0: hq.x, y0: hq.y, x1: e.x, y1: e.y, t: 0.4, col: '#ff8a7a' }); killEnemy(e, null, true); }
  for (const p of players) if (p) rumble(p, 1, 500);
}

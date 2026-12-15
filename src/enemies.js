// Enemy tanks: creation, death and pickup drops, steering, repair tanks, and which types spawn each level.
'use strict';

function makeEnemy(type, x, y) {
  const d = ETYPES[type], n = Math.max(1, wave), isBoss = type === 'boss', bv = isBoss ? BOSSES[n] || BOSSES[20] : null;
  // enemies get tougher as the campaign goes on, up to the caps in DIFF
  const sp = isBoss ? bv.speed : Math.min(DIFF.speedCap, 1 + 0.02 * (n - 1)), np = players.filter(Boolean).length;
  const hp = isBoss ? Math.round((60 + 40 * np) * bv.hp) : d.hp + Math.min(DIFF.hpCap, Math.floor((n - 1) / 7));
  return { team: 1, type, x, y, rx: x, ry: y, dir: 2, h: isBoss ? 26 : 13, speed: d.speed * sp, hp, maxHp: hp,
           bulletSpeed: d.bs * (isBoss ? 1 : Math.min(DIFF.shellCap, 1 + 0.015 * (n - 1))), fireDelay: d.fd,
           fireRate: d.fr * Math.min(DIFF.fireCap, 1 + 0.03 * (n - 1)), fireMul: isBoss ? bv.fire : 1, look: isBoss ? bv.look : '',
           boss: isBoss, aim: 2, maxBullets: isBoss ? 99 : 1, cool: 0.4 + Math.random() * 0.6, think: 0.5 + Math.random() * 1.5, blocked: 0,
           hunter: d.hunter === undefined ? Math.random() < 0.35 : !!d.hunter, wallDmg: d.wallDmg || 0,
           fix: REPAIR_TANK.every, beam: null, skid: 0, skidTo: 2, tread: 0, flash: 0, dead: false };
}

function killEnemy(e, by, noDrop) {
  e.dead = true;
  const d = ETYPES[e.type];
  if (by && by.turret) {
    // turret kills: the points are split between the joined players
    const js = players.filter(Boolean);
    for (const p of js) p.score += Math.floor(d.score / js.length);
  } else if (by && by.team === 0) by.score += d.score;
  burst(e.x, e.y, d.col, e.boss ? 90 : 20, e.boss ? 320 : 170, e.boss ? 1.4 : 0.6); ring(e.x, e.y, d.lite, e.boss ? 120 : 34);
  if (e.boss) {
    sfx.bigboom(); shake = 18; queue = []; pending = [];
    for (const o of enemies) if (!o.dead) killEnemy(o, null, true);
    return;
  }
  sfx.boom(); shake = Math.max(shake, 4);
  if (!noDrop && Math.random() < 0.22 && powerups.length < 2) {
    const keys = ['rapid', 'pierce', 'shield', 'emp', 'repair', 'life'], wts = [3, 2.5, 2.5, 2, core.hp < core.max ? 3 : 1, 1];
    let r = Math.random() * wts.reduce((a, b) => a + b, 0), k = 0;
    while (r > wts[k]) r -= wts[k++];
    powerups.push({ x: e.x, y: e.y, type: keys[k], ttl: 12 });
  }
}
function wallAhead(e) {
  const c = Math.floor((e.x + DX[e.dir] * (e.h + 6)) / T), r = Math.floor((e.y + DY[e.dir] * (e.h + 6)) / T);
  return c >= 0 && r >= 0 && c < COLS && r < ROWS && grid[r][c] === WALL;
}
function chooseDir(e) {
  let tx = CORE.c * T + 16, ty = CORE.r * T + 16;
  if (e.hunter) {
    let bd = 1e9;
    for (const p of players) if (p && !p.dead) { const d = Math.abs(p.x - e.x) + Math.abs(p.y - e.y); if (d < bd) { bd = d; tx = p.x; ty = p.y; } }
  }
  const ddx = tx - e.x, ddy = ty - e.y, wts = [];
  for (let d = 0; d < 4; d++) {
    let s = 1;
    if (DX[d] * ddx > 0) s += 1.6 * Math.min(1, Math.abs(ddx) / 100);
    if (DY[d] * ddy > 0) s += 1.6 * Math.min(1, Math.abs(ddy) / 100);
    if (d === e.dir && e.blocked > 0) s *= 0.15;
    if (d === (e.dir + 2) % 4) s *= 0.5;
    if (boxHitsTiles(e.x + DX[d] * 20, e.y + DY[d] * 20, e.h, true)) s *= 0.08;
    wts.push(s);
  }
  let r = Math.random() * (wts[0] + wts[1] + wts[2] + wts[3]), d = 0;
  while (d < 3 && r > wts[d]) r -= wts[d++];
  // on ice a moving tank skids on in its old direction for a moment before the turn takes
  if (d !== e.dir && e.blocked === 0 && tileAt(e.x, e.y) === ICE) { e.skid = slideTime(e); e.skidTo = d; }
  else turn(e, d);
}
// Repair Tank: every few seconds, one damaged normal enemy close by gets 1 HP back (never itself or the boss)
function updateRepair(e, dt) {
  e.fix -= dt;
  if (e.fix > 0) return;
  let best = null, bd = REPAIR_TANK.range;
  for (const o of enemies) {
    if (o === e || o.dead || o.boss || o.hp >= o.maxHp) continue;
    const d = Math.hypot(o.x - e.x, o.y - e.y);
    if (d <= bd) { bd = d; best = o; }
  }
  if (!best) return;                 // stays ready until someone needs it
  best.hp++; e.fix = REPAIR_TANK.every; e.beam = { o: best, t: 0.5 };
  burst(best.x, best.y, ETYPES.repair.lite, 8, 70, 0.5); ring(best.x, best.y, ETYPES.repair.lite, 22); sfx.repair();
}

function foeShare(k, n) { const f = NEW_FOES[k]; return n < f.from ? 0 : Math.min(f.max, f.intro + (n - f.from) * f.step); }
function rollType(n, skip) {
  const m = Math.min(n, 30);       // the original mix stops drifting after level 30
  const w = { grunt: Math.max(1.5, 6 - m * 0.6), scout: 0.6 + m * 0.3, gunner: m > 1 ? m * 0.4 : 0,
              heavy: m > 2 ? (m - 2) * 0.45 : 0, striker: m > 10 ? (m - 10) * 0.6 : 0 };
  const base = Object.keys(w).reduce((a, k) => a + w[k], 0);
  let share = 0;
  for (const k in NEW_FOES) share += foeShare(k, n);
  for (const k in w) w[k] *= (1 - share) / base;
  for (const k in NEW_FOES) w[k] = foeShare(k, n);
  if (skip) for (const k of skip) w[k] = 0;
  const keys = Object.keys(w), total = keys.reduce((a, k) => a + w[k], 0);
  let r = Math.random() * total, k = 0;
  while (k < keys.length - 1 && r > w[keys[k]]) r -= w[keys[k++]];
  return keys[k];
}
// a type whose cap is reached (alive + warping in) is swapped for another eligible type, so the queue never stalls
function uncapped(type) {
  const skip = new Set();
  while (ETYPES[type].cap && enemies.filter(e => !e.dead && e.type === type).length + pending.filter(s => s.type === type).length >= ETYPES[type].cap) {
    skip.add(type); type = rollType(wave, skip);
  }
  return type;
}

// Your AI tanks: the AI Friend from the workshop, captured tanks you free, and backup from boxes. They fight
// whatever they can see, and otherwise follow the order you've given with the order button.
'use strict';

const ORDERS = {
  guard:   { name: 'GUARD THE BASE', does: 'guard your base' },
  follow:  { name: 'FOLLOW ME', does: 'follow you' },
  explore: { name: 'EXPLORE', does: 'explore and collect things' },
  attack:  { name: 'ATTACK THEIR BASES', does: 'attack the enemy bases' },
};
let allyId = 0;
// rank: 1 to 3, how good it is. from: where it joined you. Tanks that join during a level only have one life; the AI Friend comes back.
function makeAlly(rank, from) {
  return { id: ++allyId, rk: rank - 1, from: from ? { x: from.x, y: from.y } : null, ice: 0, giant: 0, giantHp: 0, team: 0, ai: true, idx: 2, x: 0, y: 0, rx: 0, ry: 0, dir: 0, h: 13, speed: 100, dead: true, respawn: 0.2, shield: 0, pierce: 0, cool: 0, tread: 0,
           maxBullets: 1, fireDelay: 0.35, bulletSpeed: 300, dmg: 1, armor: 0, slide: 0, hitAt: 0, up: { turbo: 2 }, warpT: 0,
           think: 0, step: null, look: -1, face: -1, aimT: 0, react: 0.12, stand: 0, holdT: 0, blocked: 0, skid: 0, skidTo: 0, aim: null, aimAge: 0 };
}
function spawnAlly(a) {
  const s = a.from ? freeSpotNear(a.from.x, a.from.y, a.h) : freeSpotNear(mid(A_SPAWN.c), mid(A_SPAWN.r), a.h);
  a.x = a.rx = s.x; a.y = a.ry = s.y; a.dir = 0; a.dead = false; a.cool = 0; a.think = 0; a.shield = SPAWN_SHIELD; a.armor = ALLY.armor[a.rk]; a.ice = 0; a.aim = null;
  tanks.push(a); ring(a.x, a.y, PCOL[2].col, 34);
}
function killAlly(a) {
  a.dead = true; a.respawn = ALLY.back[a.rk]; a.giant = 0; scorch(a.x, a.y, 14);
  if (a.from) allies.splice(allies.indexOf(a), 1);
  burst(a.x, a.y, PCOL[2].col, 26, 190, 0.7); ring(a.x, a.y, '#ffffff', 40); if (onScreen(a.x, a.y)) { sfx.boom(); shake = Math.max(shake, 6); }
}
function nextOrder(p) {
  if (!allies.length) { popup(p.x, p.y - 20, 'NO AI TANKS YET. FREE A CAPTURED ONE', PCOL[2].col); sfx.nope(); return; }
  const k = Object.keys(ORDERS); aiOrder = k[(k.indexOf(aiOrder) + 1) % k.length]; orderGiven = true; leader = p.idx;
  for (const a of allies) { a.think = 0; a.aim = null; }
  banner = { text: 'AI TANKS: ' + ORDERS[aiOrder].name, sub: '', t: 1.3, small: true, col: PCOL[2].col }; sfx.join();
}
// something to go and look at: the nearest dark edge of the map, or loot it has seen, counted from where it is now
function scoutGoal(a) {
  const f = makeField(clampC(cell(a.x)), clampR(cell(a.y)), 0); let best = null, bk = 1e5;
  const others = allies.filter(o => o !== a && o.aim).map(o => o.aim);
  const weigh = (x, y, k) => { if (k < bk && !others.some(o => Math.hypot(o.x - x, o.y - y) < 5 * T)) { bk = k; best = { x, y }; } };
  for (const u of powerups) if (!u.dead && known(u) && !players.some(p => p && !p.dead && tileGap(p, u) < 4)) weigh(u.x, u.y, f[idx(clampC(cell(u.x)), clampR(cell(u.y)))] - 8);
  for (const u of captives) if (known(u)) weigh(u.x, u.y, 1e6);
  for (let r = 1; r < ROWS - 1; r += 2) for (let c = 1; c < COLS - 1; c += 2) { const i = idx(c, r); if (!seen[i] && f[i] < 1e5 && !bases.some(b => !b.dead && Math.abs(b.c - c) < 8 && Math.abs(b.r - r) < 7)) weigh(mid(c), mid(r), f[i] + Math.random() * 3); }
  return best;
}
function planAlly(a) {
  a.step = null; a.face = -1; a.look = -1;
  // meet an incoming shell head on, so the two cancel out
  const b = shellComing(a); if (b) { a.face = (b.dir + 2) % 4; a.aimT = 1; return; }
  const see = a.holdT > 0 ? null : inSights(a);
  if (see) { a.face = see.dir; a.aimT = 1; return; }
  const box = boxes.find(q => q.fall < 0.6 && tileGap(q, a) < 8 && !players.some(p => p && !p.dead && tileGap(p, q) < tileGap(a, q)));
  if (box) { a.step = go(a, 'usbox' + Math.round(box.x), box, 3); if (a.step) return; }
  const hunt = (from, range) => { let best = null, bd = range; for (const e of enemies) if (!e.dead) { const d = tileGap(e, from); if (d < bd && known(e)) { bd = d; best = e; } } return best; };
  const chase = e => { a.step = go(a, 'foe' + (e.uid || 0), e); return !!a.step; };
  if (aiOrder === 'guard') {
    const e = hunt(corePos(), ALLY.leash); if (e && chase(e)) return;
    const w = [[0, -5], [5, 0], [0, 5], [-5, 0]][a.id % 4], at = { x: mid(CORE.c + w[0]), y: mid(CORE.r + w[1]) };
    if (tileGap(a, at) > 1.3) a.step = go(a, 'wait' + (a.id % 4), at, 6); else a.look = w[0] ? (w[0] > 0 ? 1 : 3) : w[1] > 0 ? 2 : 0;
    return;
  }
  if (aiOrder === 'follow') {
    const p = [players[leader], players[1 - leader]].find(q => q && !q.dead); if (!p) { a.look = a.dir; return; }
    const e = hunt(p, 7); if (e && tileGap(a, p) < 9 && chase(e)) return;
    if (tileGap(a, p) > 2.2 + (a.id % 3) * 0.8) a.step = go(a, 'us' + p.idx, p); else a.look = p.dir;
    return;
  }
  const e = hunt(a, 5.5); if (e && chase(e)) return;
  if (aiOrder === 'attack') { const h = nearestBase(a.x, a.y, 1e9, q => q.found); if (h) { a.step = go(a, 'usbase' + h.id, h, 3); if (a.step) return; } }
  a.aimAge -= ALLY.react[a.rk];
  if (!a.aim || a.aimAge <= 0 || tileGap(a, a.aim) < 1 || (seen[idx(clampC(cell(a.aim.x)), clampR(cell(a.aim.y)))] && !powerups.some(u => !u.dead && Math.hypot(u.x - a.aim.x, u.y - a.aim.y) < 4))) { a.aim = scoutGoal(a); a.aimAge = 9; }
  if (a.aim) a.step = go(a, 'scout' + a.id, a.aim, 2);
  else { const p = players.find(q => q && !q.dead); if (p && tileGap(a, p) > 3) a.step = go(a, 'us' + p.idx, p); }
}
function updateAllies(dt) { for (const a of allies.slice()) updateAlly(a, dt); }
function updateAlly(a, dt) {
  if (a.dead) { a.respawn -= dt; if (a.respawn <= 0) spawnAlly(a); return; }
  if (a.giant > 0) a.giant -= dt;
  if (a.ice > 0) { a.ice -= dt; return; }
  const rk = a.rk;
  a.speed = ALLY.speed[rk]; a.dmg = ALLY.dmg[rk]; a.maxBullets = ALLY.shells[rk];
  a.shield = Math.max(0, a.shield - dt); a.cool -= dt; a.think -= dt; a.holdT = Math.max(0, a.holdT - dt);
  if (a.think <= 0) { a.think = ALLY.react[rk] * (0.8 + Math.random() * 0.4); planAlly(a); }
  if (driveTank(a, dt, a.speed * groundSpeed(a) * paceFor(0))) fire(a);
  // loot it drives over goes to the team: cash and research to the pot, the rest to whoever is nearest
  for (const u of powerups) if (!u.dead && canGrab(a, u)) {
    const p = players.filter(q => q && !q.dead).sort((q, w) => tileGap(q, a) - tileGap(w, a))[0];
    if (!p && u.type !== 'chip' && u.type !== 'bag') continue;
    u.dead = true; applyPowerup(u.type === 'chip' || u.type === 'bag' ? a : p, u.type, u.x, u.y, u.amt);
  }
}

// Turrets that stand on the map: gun towers, the tesla coil and the cryo tower on pads round the core, the
// portable sentries players put down, and the enemy base's own turrets (team 1). Shells fly over turrets on
// their own side and wreck the other side's.
'use strict';

// the base towers the team owns, as { c, r, kind }
function basePads() {
  const out = [];
  PADS.towers.slice(0, teamUp.towers).forEach(([c, r]) => out.push({ c, r, kind: 'gun' }));
  if (teamUp.tesla) out.push({ c: PADS.tesla[0][0], r: PADS.tesla[0][1], kind: 'tesla' });
  if (teamUp.cryo) out.push({ c: PADS.cryo[0][0], r: PADS.cryo[0][1], kind: 'cryo' });
  return out;
}
function addTower(kind, c, r) {
  const d = TOWERS[kind], foe = kind === 'foe', hp = d.hp + Math.floor(wave / (foe ? 8 : 12));
  const t = { kind, c, r, x: c * T + 16, y: r * T + 16, hp, max: hp, cool: 0.6 + Math.random() * 0.4, ang: foe ? Math.PI / 2 : -Math.PI / 2, flash: 0, hit: 0, born: 0,
              under: grid[r][c] === TOWER ? EMPTY : grid[r][c], turret: true, team: foe ? 1 : 0, col: d.col };
  grid[r][c] = TOWER; towers.push(t);
  return t;
}
function buildBase() { towers = []; for (const p of basePads()) addTower(p.kind, p.c, p.r); for (const [c, r] of foePads(wave)) addTower('foe', c, r); }
function towerAt(c, r) { return towers.find(t => t.c === c && t.r === r); }
function removeTower(t) { grid[t.r][t.c] = t.under; towers.splice(towers.indexOf(t), 1); }
function wreckTower(t) {
  removeTower(t); burst(t.x, t.y, t.col, 24, 170, 0.6); burst(t.x, t.y, '#5c6880', 14, 120, 0.7); ring(t.x, t.y, '#ffffff', 36);
  sfx.boom(); shake = Math.max(shake, 5);
}
function hitTower(t, dmg, by) {
  t.hp -= dmg; t.hit = 0.2; burst(t.x, t.y, '#cfe0ff', 6, 100, 0.3); sfx.clang();
  if (t.hp > 0) return;
  wreckTower(t);
  if (t.team === 1) { if (by && by.team === 0 && !by.turret && !by.ai) earn(by, 300, t.x, t.y); else earnShared(300, t.x, t.y); }
}
// straight line from the tower to the target with no brick, steel or sandbags in the way
function canSee(x0, y0, x1, y1) {
  const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 5);
  for (let i = 1; i < n; i++) if (stopsShell(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n)) return false;
  return true;
}
function nearestEnemy(x, y, range, ok) {
  let best = null, bd = range;
  for (const e of enemies) {
    if (e.dead) continue;
    const d = Math.hypot(e.x - x, e.y - y) - (e.boss ? e.h : 0);
    if (d < bd && (!ok || ok(e))) { bd = d; best = e; }
  }
  return best;
}
function shootTower(t, d, dt) {
  let e = null;
  if (t.team === 1) {
    let bd = d.range * T;
    for (const o of [...friends(), ...decoys]) if (!o.dead) { const k = Math.hypot(o.x - t.x, o.y - t.y); if (k < bd && canSee(t.x, t.y, o.x, o.y)) { bd = k; e = o; } }
  } else {
    e = nearestEnemy(t.x, t.y, d.range * T, o => canSee(t.x, t.y, o.x, o.y));
    // a sentry in range of the enemy base shoots at that when nobody's about
    if (!e && hq && !hq.dead) { const k = Math.hypot(hq.x - t.x, hq.y - t.y), f = 1 - 23 / k; if (k < d.range * T && canSee(t.x, t.y, t.x + (hq.x - t.x) * f, t.y + (hq.y - t.y) * f)) e = hq; }
  }
  if (!e) return;
  // aim a little ahead of a moving target
  const lead = t.team === 1 || e === hq || e.blocked > 0 || empTimer > 0 ? 0 : Math.hypot(e.x - t.x, e.y - t.y) / d.speed;
  const want = Math.atan2(e.y + (lead ? DY[e.dir] * e.speed * lead : 0) - t.y, e.x + (lead ? DX[e.dir] * e.speed * lead : 0) - t.x);
  let off = want - t.ang; off = Math.atan2(Math.sin(off), Math.cos(off));
  t.ang += Math.max(-9 * dt, Math.min(9 * dt, off));
  if (t.cool > 0 || Math.abs(off) > 0.12) return;
  const ux = Math.cos(want), uy = Math.sin(want), dir = Math.abs(ux) > Math.abs(uy) ? (ux > 0 ? 1 : 3) : (uy > 0 ? 2 : 0);
  bullets.push({ x: t.x + ux * 17, y: t.y + uy * 17, dir, ux, uy, speed: d.speed, owner: t, team: t.team, pierce: false, dmg: t.team === 0 && teamUp.towers >= 5 ? 2 : 1, wallDmg: 0, soft: true,
                 dead: false, hits: null, left: d.range * T });
  t.ang = want; t.cool = t.team === 1 ? Math.max(1.2, d.gap - wave * 0.02) : d.gap; t.flash = 0.12; burst(t.x + ux * 18, t.y + uy * 18, t.col, 4, 70, 0.2); sfx.turret();
}
function zapTower(t, d) {
  const rk = teamUp.tesla;
  if (t.cool > 0 || !rk) return;
  let from = t, hit = [];
  for (let i = 0; i < d.hits[rk - 1]; i++) {
    const e = nearestEnemy(from.x, from.y, (i ? d.hop : d.range) * T, o => !hit.includes(o));
    if (!e) break;
    bolts.push({ x0: from.x, y0: from.y - (i ? 0 : 8), x1: e.x, y1: e.y, t: 0.22 });
    hit.push(e); from = e;
  }
  if (!hit.length) return;
  for (const e of hit) { hurtEnemy(e, d.dmg[rk - 1], t); burst(e.x, e.y, d.col, 7, 110, 0.3); }
  t.cool = d.gap[rk - 1]; t.flash = 0.2; sfx.zap();
}
function updateTowers(dt) {
  for (const b of bolts) b.t -= dt;
  bolts = bolts.filter(b => b.t > 0);
  for (const t of towers) {
    const d = TOWERS[t.kind];
    t.flash = Math.max(0, t.flash - dt); t.hit = Math.max(0, t.hit - dt); t.born += dt;
    if (t.team === 1 ? empTimer > 0 : jamT > 0) continue;
    t.cool -= dt;
    if (t.kind === 'tesla') zapTower(t, d); else if (t.kind !== 'cryo') shootTower(t, d, dt);
  }
}
// how much the cryo tower slows this enemy (1: not at all)
function cryoSlow(e) {
  if (!teamUp.cryo || jamT > 0) return 1;
  const t = towers.find(o => o.kind === 'cryo'), d = TOWERS.cryo;
  return t && Math.hypot(t.x - e.x, t.y - e.y) < d.range * T ? 1 - d.slow[teamUp.cryo - 1] : 1;
}

// The team's base upgrades during a level: the core auto-turret, Maintenance rebuilding
// core bricks, and Field Repair regrowing plating. (Core Shield lives in damageCore.)
'use strict';

// The turret's muzzles sit just outside the five core bricks, so its shells only ever fly away from the base.
const MUZZLES = [
  { dir: 0, x: CORE.c * T + 16, y: 13 * T - 4 },
  { dir: 3, x: 9 * T - 4, y: 13 * T + 16 }, { dir: 3, x: 9 * T - 4, y: 14 * T + 16 },
  { dir: 1, x: 12 * T + 4, y: 13 * T + 16 }, { dir: 1, x: 12 * T + 4, y: 14 * T + 16 },
];
function stopsShell(x, y) {
  const c = Math.floor(x / T), r = Math.floor(y / T);
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return true;
  const t = grid[r][c];
  return t === WALL || t === BLOCK || t === SANDBAG || (c === CORE.c && r === CORE.r);
}
function laneClear(m, len) {
  const px = DY[m.dir] !== 0 ? 5 : 0, py = DX[m.dir] !== 0 ? 5 : 0;
  for (let s = 0; s <= len; s += 4) {
    const x = m.x + DX[m.dir] * s, y = m.y + DY[m.dir] * s;
    if (stopsShell(x - px, y - py) || stopsShell(x + px, y + py)) return false;
  }
  return true;
}
// fires one 1-damage shell at the nearest enemy in a clear straight lane within range; one shell in the air at a time
function updateTurret(dt) {
  gun.flash = Math.max(0, gun.flash - dt);
  const rk = teamUp.turret;
  if (!rk) return;
  gun.cool -= dt;
  if (gun.cool > 0 || bullets.some(b => b.owner === gun && !b.dead)) return;
  const range = TURRET.range[rk - 1] * T;
  let best = null;
  for (const m of MUZZLES) for (const e of enemies) {
    if (e.dead) continue;
    const side = DX[m.dir] ? Math.abs(e.y - m.y) : Math.abs(e.x - m.x);
    const ahead = DX[m.dir] ? (e.x - m.x) * DX[m.dir] : (e.y - m.y) * DY[m.dir];
    if (side >= e.h || ahead <= 0 || ahead - e.h > range) continue;
    const gap = Math.max(0, ahead - e.h);
    if ((!best || gap < best.gap) && laneClear(m, gap)) best = { m, gap };
  }
  if (!best) return;
  const m = best.m;
  bullets.push({ x: m.x, y: m.y, dir: m.dir, speed: TURRET.speed, owner: gun, team: 0, pierce: false, dmg: 1, wallDmg: 0,
                 dead: false, hits: null, left: range + T });
  gun.cool = TURRET.gap[rk - 1]; gun.aim = m.dir; gun.flash = 0.15;
  burst(m.x, m.y, '#5ee0c0', 4, 70, 0.2); sfx.turret();
}
// Maintenance: rebuilds a fallen core brick at least 10 s after it fell, once nobody is standing on it
function updateMaintenance() {
  if (maintLeft <= 0) return;
  RING.forEach(([c, r], i) => {
    if (maintLeft <= 0 || ringLost[i] === null || ringLost[i] === undefined || grid[r][c] === WALL || levelT - ringLost[i] < MAINT_DELAY) return;
    const x = c * T + 16, y = r * T + 16;
    if (tileTaken(x, y)) return;
    grid[r][c] = WALL; wallHp[r][c] = tileHp(WALL, c, r); ringLost[i] = null; maintLeft--;
    ring(x, y, '#ffd84d', 22); burst(x, y, '#e2aa72', 8, 90, 0.4); sfx.build();
  });
}
// Field Repair: a spent plating charge comes back after 10 s without being hit, once per rank per level
function fieldRepair(p) {
  if (p.fieldLeft <= 0 || p.armor >= p.up.armor || levelT - p.hitAt < FIELD_REPAIR_DELAY) return;
  p.armor++; p.fieldLeft--; p.hitAt = levelT;
  ring(p.x, p.y, '#9fc8ff', 24); sfx.build();
}

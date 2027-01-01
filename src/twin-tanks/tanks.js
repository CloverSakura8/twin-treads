// Movement, turning and firing shared by player and enemy tanks.
'use strict';

function canPlace(t, nx, ny) {
  if (boxHitsTiles(nx, ny, t.h)) return false;
  for (const o of tanks) {
    if (o === t || o.dead) continue;
    if (t.team === 0 && o.team === 0 && (t.ai || o.ai)) continue;      // you can drive straight through your AI friends, so they never block you in
    const lim = t.h + o.h;
    if (Math.abs(nx - o.x) < lim && Math.abs(ny - o.y) < lim) {
      const was = Math.abs(t.x - o.x) < lim && Math.abs(t.y - o.y) < lim;
      if (!was) return false;
      if (t.team === o.team) continue;                              // tanks on the same side that end up on top of each other can always drive off
      // already overlapping (e.g. spawned on top of each other): only allow moving apart
      if (Math.abs(nx - o.x) + Math.abs(ny - o.y) <= Math.abs(t.x - o.x) + Math.abs(t.y - o.y)) return false;
    }
  }
  return true;
}
function turn(t, dir) {
  if (t.dir === dir) return;
  if ((t.dir + dir) % 2 === 1) {
    // quarter turn: nudge onto the nearest lane so corners are easy to take
    const horiz = dir === 1 || dir === 3, cur = horiz ? t.y : t.x, base = Math.round(cur / 16) * 16;
    const cands = [base, base + 16, base - 16].filter(v => Math.abs(v - cur) <= 14).sort((a, b) => Math.abs(a - cur) - Math.abs(b - cur));
    let chosen = null;
    for (const v of cands) {
      const nx = horiz ? t.x : v, ny = horiz ? v : t.y;
      if (!canPlace(t, nx, ny)) continue;
      if (chosen === null) chosen = v;
      if (canPlace(t, nx + DX[dir] * 4, ny + DY[dir] * 4)) { chosen = v; break; }
    }
    if (chosen !== null) { if (horiz) t.y = chosen; else t.x = chosen; }
  }
  t.dir = dir;
}
// a giant, or a tank with the best Turbo Engine, drives straight through brick and sandbags, but not the walls round either base
function plough(x, y) {
  for (const [ox, oy] of [[-14, -14], [14, -14], [-14, 14], [14, 14]]) {
    const c = cell(x + ox), r = cell(y + oy);
    if (grid[r] && (grid[r][c] === WALL || grid[r][c] === SANDBAG) && !isRing(c, r) && !isFoeRing(c, r)) { breakWall(c, r); sfx.wall(); shake = Math.max(shake, 3); }
  }
}
function moveTank(t, dist) {
  let moved = false;
  while (dist > 0) {
    const s = Math.min(dist, 2), nx = t.x + DX[t.dir] * s, ny = t.y + DY[t.dir] * s;
    if (t.boss) crush(nx, ny, t.h);
    if (t.giant > 0 || (t.up && t.up.turbo >= POWERS.ploughAt)) plough(nx, ny);
    if (!canPlace(t, nx, ny)) break;
    t.x = nx; t.y = ny; moved = true; dist -= s;
  }
  if (moved) t.movedAt = levelT;
  return moved;
}
function fire(t) {
  if (t.cool > 0 || t.ice > 0) return;
  let active = 0;
  for (const b of bullets) if (b.owner === t && !b.side && !b.dead) active++;
  const rapid = t.team === 1 && hasBoon(t, 'rapid'), breaker = t.team === 1 && hasBoon(t, 'pierce');
  if (active >= t.maxBullets + (rapid ? 1 : 0)) return;
  t.cool = t.fireDelay * (rapid ? FOE.rapidDelay : 1) * ((t.team === 1 ? rushThem : rushUs) > 0 ? 0.6 : 1);
  bullets.push({ x: t.x + DX[t.dir] * (t.h + 2), y: t.y + DY[t.dir] * (t.h + 2), dir: t.dir, speed: t.bulletSpeed * (rapid ? FOE.rapidShell : 1) * (twist === 'turbo' ? 1.15 : 1), big: t.giant > 0,
                 owner: t, team: t.team, pierce: t.team === 0 && t.pierce > 0, dmg: t.team === 0 ? t.dmg + (t.pierce > 0 ? 1 : 0) + (t.giant > 0 ? 2 : 0) : 1,
                 wallDmg: breaker || t.giant > 0 || twist === 'smash' ? FOE.breaker : t.wallDmg || 0, dead: false, hits: null, left: (t.type === 'siege' ? SIEGE_REACH + 2 : RANGE[t.team]) * T });
  if ((t.team === 0 && !t.ai) || t.ace) fireSpread(t, bullets[bullets.length - 1]);
  sfx.shoot(t.team);
}
// is any tank standing on the tile centred at (x, y)?
function tileTaken(x, y) { return tanks.some(t => !t.dead && Math.abs(t.x - x) < 16 + t.h && Math.abs(t.y - y) < 16 + t.h); }

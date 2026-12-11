// What each pickup does when collected, and Supply Drops placed at the start of a level.
'use strict';

function applyPowerup(p, type) {
  sfx.power(); p.score += 50;
  const full = type === 'life' && p.lives >= LIVES_CAP;
  banner = { text: PU[type].label + (full ? ' (MAX)' : ''), sub: '', t: 1.2, small: true, col: PU[type].col };
  const m = 1 + 0.5 * p.up.fuse;
  if (type === 'rapid') p.rapid = 12 * m;
  else if (type === 'pierce') p.pierce = 12 * m;
  else if (type === 'shield') p.shield = 10 * m;
  else if (type === 'life') p.lives = Math.min(LIVES_CAP, p.lives + 1);
  else if (type === 'emp') { empTimer = 6 * m; sfx.emp(); for (const e of enemies) ring(e.x, e.y, '#b99cff', 26); }
  else if (type === 'repair') {
    core.hp = Math.min(core.max, core.hp + 1);
    RING.forEach(([c, r], i) => {
      const x = c * T + 16, y = r * T + 16;
      if (tileTaken(x, y)) return;
      grid[r][c] = WALL; wallHp[r][c] = tileHp(WALL, c, r); ringLost[i] = null; ring(x, y, '#6dffb0', 22);
    });
  }
}
// close enough to grab? Pickup Magnet widens the reach, but not through brick or steel
function canGrab(p, u) {
  const dx = Math.abs(p.x - u.x), dy = Math.abs(p.y - u.y), reach = PICKUP_R + MAGNET_STEP * p.up.magnet;
  if (dx < PICKUP_R && dy < PICKUP_R) return true;
  if (dx >= reach || dy >= reach) return false;
  const n = Math.ceil(Math.hypot(dx, dy) / 4);
  for (let i = 1; i < n; i++) {
    const x = p.x + (u.x - p.x) * i / n, y = p.y + (u.y - p.y) * i / n, c = Math.floor(x / T), r = Math.floor(y / T);
    const t = grid[r] && grid[r][c];
    if (t === WALL || t === BLOCK || (c === CORE.c && r === CORE.r)) return false;
  }
  return true;
}
// Supply Drop upgrades bought last screen: one random timed pickup each near the core,
// or a small score bonus if the field is full or there's no free tile
function dropSupplies() {
  for (const i of supplyQ) {
    const spot = powerups.length < 2 ? dropSpot() : null;
    if (spot) { powerups.push({ x: spot.x, y: spot.y, type: SUPPLY_TYPES[Math.floor(Math.random() * SUPPLY_TYPES.length)], ttl: 12 }); ring(spot.x, spot.y, '#ffd84d', 26); }
    else if (players[i]) players[i].score += SUPPLY_BONUS;
  }
  supplyQ = [];
}

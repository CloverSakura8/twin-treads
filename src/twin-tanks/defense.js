// Looking after what's yours during a level: Fortress Walls rebuilding the bricks round the core, and armour growing back.
'use strict';

function stopsShell(x, y) {
  const c = cell(x), r = cell(y);
  if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return true;
  const t = grid[r][c];
  return t === WALL || t === BLOCK || t === SANDBAG || t === HQ_TILE || (c === CORE.c && r === CORE.r);
}
// Fortress Walls from rank 2: a fallen core brick comes back after a while, once nobody is standing on it
function updateWalls() {
  const wait = POWERS.rebuild[teamUp.walls];
  if (!wait) return;
  RING.forEach(([c, r], i) => {
    if (ringLost[i] === null || ringLost[i] === undefined || grid[r][c] === WALL || levelT - ringLost[i] < wait) return;
    const x = c * T + 16, y = r * T + 16;
    if (tileTaken(x, y)) return;
    grid[r][c] = WALL; wallHp[r][c] = tileHp(WALL, c, r); ringLost[i] = null;
    ring(x, y, '#ffd84d', 22); burst(x, y, '#e2aa72', 8, 90, 0.4); sfx.build();
  });
}
// Armour from rank 2: a lost hit grows back after a few seconds without being hit
function regrowArmor(p) {
  const wait = POWERS.regrow[p.up.armor];
  if (!wait || p.armor >= ARMOR_FREE + p.up.armor || levelT - p.hitAt < wait) return;
  p.armor++; p.hitAt = levelT;
  ring(p.x, p.y, '#9fc8ff', 24); sfx.build();
}

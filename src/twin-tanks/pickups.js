// What each pickup does when collected.
'use strict';

function applyPowerup(p, type, x, y, amt) {
  if (type === 'bag') { bank.cash += amt; popup(x, y, '+' + money(amt), CASH_COL, 14); sfx.power(); return; }
  if (type === 'chip') { addResearch(CHIP_RP, x, y); sfx.chip(); ring(x, y, RP_COL, 30); return; }
  sfx.power(); earn(p, 20, x, y);
  const full = type === 'life' && p.lives >= LIVES_CAP;
  banner = { text: PU[type].label + (full ? ' (MAX)' : ''), sub: '', t: 1.2, small: true, col: PU[type].col };
  const m = lasting(p);
  if (type === 'rapid') p.rapid = RAPID.time * m;
  else if (type === 'pierce') p.pierce = 12 * m;
  else if (type === 'shield') p.shield = 10 * m;
  else if (type === 'life') p.lives = Math.min(LIVES_CAP, p.lives + 1);
  else if (type === 'repair') {
    core.hp = Math.min(core.max, core.hp + 1);
    RING.forEach(([c, r], i) => {
      const x = c * T + 16, y = r * T + 16;
      if (tileTaken(x, y)) return;
      grid[r][c] = WALL; wallHp[r][c] = tileHp(WALL, c, r); ringLost[i] = null; ring(x, y, '#6dffb0', 22);
    });
  }
}
// close enough to grab?
function canGrab(p, u) { return Math.abs(p.x - u.x) < PICKUP_R && Math.abs(p.y - u.y) < PICKUP_R; }

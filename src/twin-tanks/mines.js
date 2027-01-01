// Minefields: patches of mines on the map from level 4. They're always in plain sight. Anyone's tank sets one off,
// yours or theirs, and shooting one clears it. Mines that are close together go off together.
'use strict';

const mineAt = (c, r) => mineMap.has(idx(c, r));
function layMines(n) {
  mines = []; mineMap.clear();
  if (n < MINES.from) return;
  const ok = (c, r) => inWorld(c, r) && grid[r][c] === EMPTY && !mineAt(c, r) && homeField[idx(c, r)] < 1e5 && Math.hypot(c - CORE.c, r - CORE.r) > 9 && bases.every(b => Math.abs(c - b.c) > 6 || Math.abs(r - b.r) > 5) &&
    ![...powerups, ...captives, ...towers].some(o => tileGap(o, { x: mid(c), y: mid(r) }) < 1.6);
  for (let i = 0; i < MINES.fields(n); i++) {
    const c0 = roll(3, COLS - 4), r0 = roll(3, ROWS - 4);
    for (let k = 0; k < 14; k++) { const c = c0 + roll(-3, 3), r = r0 + roll(-2, 2); if (ok(c, r) && (c + r) % 2 === 0) { mines.push({ c, r, x: mid(c), y: mid(r) }); mineMap.add(idx(c, r)); } }
  }
}
function blowMine(m) {
  if (m.gone) return;
  m.gone = true; mineMap.delete(idx(m.c, m.r));
  offstage(m.x, m.y, () => { burst(m.x, m.y, '#ffb347', 16, 190, 0.45); burst(m.x, m.y, '#ffffff', 6, 120, 0.25); ring(m.x, m.y, '#ff8a5a', MINES.r + 6); scorch(m.x, m.y, 14); sfx.boom(); shake = Math.max(shake, 4); });
  for (const t of tanks) if (!t.dead && Math.hypot(t.x - m.x, t.y - m.y) < MINES.r) { if (t.team === 0) { if (!(t.up.chassis >= MINES.proof)) hitFriend(t, t.x, t.y, 1); } else if (!t.boss) hurtEnemy(t, MINES.dmg, null); }
  for (const o of mines) if (!o.gone && Math.hypot(o.x - m.x, o.y - m.y) < MINES.chain) blowMine(o);
}
function updateMines() {
  if (!mines.length) return;
  for (const m of mines) {
    if (m.gone) continue;
    if (tanks.some(t => !t.dead && Math.abs(t.x - m.x) < t.h + 3 && Math.abs(t.y - m.y) < t.h + 3)) { blowMine(m); continue; }
    const b = bullets.find(q => !q.dead && q.team === 0 && Math.abs(q.x - m.x) < 10 && Math.abs(q.y - m.y) < 10);
    if (b) { b.dead = !b.pierce; blowMine(m); }
  }
  if (mines.some(m => m.gone)) mines = mines.filter(m => !m.gone);
}

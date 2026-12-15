// Bullet hits against walls, the core and tanks.
'use strict';

function damageCore() {
  if (core.hp <= 0 || core.flash > 0) return;      // brief grace period after each hit
  const x = CORE.c * T + 16, y = CORE.r * T + 16;
  if (core.shield > 0) {                           // Core Shield soaks up the first hit of the level
    core.shield--; core.flash = 0.8; sfx.clang(); ring(x, y, '#7db8ff', 46); burst(x, y, '#7db8ff', 14, 140, 0.5);
    return;
  }
  core.hp--; core.flash = 0.8; sfx.core(); shake = Math.max(shake, 10);
  burst(x, y, '#ffffff', 16, 160, 0.6);
  for (const p of players) if (p) rumble(p, 0.7, 250);
  if (core.hp <= 0) { burst(x, y, '#ff6b6b', 60, 260, 1.2); ring(x, y, '#ffffff', 90); sfx.bigboom(); shake = 18; gameOver('THE CORE WAS DESTROYED'); }
}
function bulletCheck(b) {
  if (b.x < 0 || b.y < 0 || b.x > PW || b.y > PH) { b.dead = true; burst(b.x, b.y, '#9fb3d1', 3, 60, 0.25); return; }
  const px = DY[b.dir] !== 0 ? 5 : 0, py = DX[b.dir] !== 0 ? 5 : 0;
  let hit = false, hard = false, lc = -1, lr = -1;
  for (const s of [-1, 1]) {
    const c = Math.floor((b.x + px * s) / T), r = Math.floor((b.y + py * s) / T);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS || (c === lc && r === lr)) continue;
    lc = c; lr = r;
    if (c === CORE.c && r === CORE.r) { hit = hard = true; if (b.team === 1) damageCore(); else sfx.clang(); continue; }
    const t = grid[r][c];
    if (t === WALL) {
      hit = true;
      wallHp[r][c] -= b.pierce ? 9 : Math.max(b.dmg, b.wallDmg || 0);     // Siege shells hit brick for 2
      if (wallHp[r][c] <= 0) breakWall(c, r);
      else burst(b.x, b.y, '#e0a56b', 4, 80, 0.3);
      sfx.wall();
    } else if (t === SANDBAG) {
      // sandbags soak up a shell and fall apart (piercing shells carry on, as they do through brick)
      hit = true;
      if (--wallHp[r][c] <= 0) { grid[r][c] = EMPTY; wallHp[r][c] = 0; burst(c * T + 16, r * T + 16, '#c8b07a', 10, 100, 0.45); }
      sfx.wall();
    } else if (t === BLOCK) { hit = hard = true; burst(b.x, b.y, '#cfe0ff', 4, 90, 0.25); sfx.clang(); }
  }
  if (hit && (hard || !b.pierce)) { b.dead = true; return; }
  for (const t of tanks) {
    if (t.dead || t.team === b.team) continue;
    if (Math.abs(b.x - t.x) < t.h + 2 && Math.abs(b.y - t.y) < t.h + 2) {
      if (b.hits && b.hits.has(t)) continue;
      if (t.team === 0) {
        b.dead = true; t.hitAt = levelT;
        if (t.shield > 0) { sfx.clang(); burst(b.x, b.y, '#7db8ff', 6, 100, 0.3); }
        else if (t.armor > 0) { t.armor--; t.shield = 0.8; sfx.clang(); burst(b.x, b.y, '#cfe0ff', 12, 140, 0.35); rumble(t, 0.5, 150); }
        else killPlayer(t);
      } else {
        // Guardians take one less damage (at least 1) from shells hitting them head-on
        const front = t.type === 'guardian' && b.dir === (t.dir + 2) % 4;
        t.hp -= front ? Math.max(1, b.dmg - 1) : b.dmg; t.flash = 0.15;
        if (t.hp <= 0) killEnemy(t, b.owner);
        else { sfx.clang(); burst(b.x, b.y, front ? ETYPES.guardian.lite : '#ffffff', front ? 9 : 5, 90, 0.3); }
        if (b.pierce) (b.hits || (b.hits = new Set())).add(t); else b.dead = true;
      }
      if (b.dead) return;
    }
  }
}

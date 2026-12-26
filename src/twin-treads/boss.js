// The Juggernaut boss (levels 20, 30, 40 and 50; the variants only change numbers from BOSSES).
'use strict';

function crush(x, y, h) {
  const c0 = Math.max(0, Math.floor((x - h) / T)), c1 = Math.min(COLS - 1, Math.floor((x + h - 0.01) / T));
  const r0 = Math.max(0, Math.floor((y - h) / T)), r1 = Math.min(ROWS - 1, Math.floor((y + h - 0.01) / T));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (grid[r][c] === TOWER) { const t = towerAt(c, r); if (t) wreckTower(t); }
  else if (grid[r][c] === WALL) {
    grid[r][c] = EMPTY; burst(c * T + 16, r * T + 16, '#b97a45', 8, 110, 0.4);
  }
}
function bossDir(e) {
  let px = e.x, bd = 1e9;
  for (const p of friends()) { const d = Math.abs(p.x - e.x) + Math.abs(p.y - e.y); if (d < bd) { bd = d; px = p.x; } }
  const wts = [1, 3, 1, 3];
  if (px > e.x + 20) wts[1] += 3; else if (px < e.x - 20) wts[3] += 3;
  for (let d = 0; d < 4; d++) {
    const nx = e.x + DX[d] * 24, ny = e.y + DY[d] * 24;
    if (nx - e.h < 0 || nx + e.h > PW || ny - e.h < 0 || ny + e.h > 9 * T) wts[d] *= 0.02;
    if (d === e.dir && e.blocked > 0) wts[d] *= 0.2;
  }
  let r = Math.random() * (wts[0] + wts[1] + wts[2] + wts[3]), d = 0;
  while (d < 3 && r > wts[d]) r -= wts[d++];
  turn(e, d);
}
function bossFire(e) {
  let dir = 2;
  for (const p of friends()) {
    if (Math.abs(p.y - e.y) < 30) dir = p.x > e.x ? 1 : 3;
    else if (Math.abs(p.x - e.x) < 30 && p.y < e.y) dir = 0;
  }
  e.aim = dir;
  for (const off of [-15, 0, 15]) {
    bullets.push({ x: e.x + DX[dir] * (e.h + 2) + (DY[dir] !== 0 ? off : 0), y: e.y + DY[dir] * (e.h + 2) + (DX[dir] !== 0 ? off : 0),
                   dir, speed: e.bulletSpeed, owner: e, team: 1, pierce: false, dmg: 1, dead: false, hits: null });
  }
  sfx.shoot(1); tone(150, 0.18, 'sawtooth', 0.06, 70);
}
function updateBoss(e, dt) {
  const rage = e.hp < e.maxHp / 2;
  e.cool -= dt; e.think -= dt;
  if (moveTank(e, e.speed * (rage ? 1.5 : 1) * dt)) { e.blocked = 0; e.tread += dt * 1.5; } else e.blocked += dt;
  if (e.think <= 0 || e.blocked > 0.2) { bossDir(e); e.think = 1.2 + Math.random() * 2; e.blocked = 0; }
  if (e.cool <= 0) { bossFire(e); e.cool = (rage ? 1.0 : 1.7) * e.fireMul; }
}

// The Juggernaut boss (levels 20, 30, 40 and 50; the variants only change numbers from BOSSES). It marches on your
// base from the edge of the world, flattening anything in the way, then circles it.
'use strict';

function crush(x, y, h) {
  const c0 = Math.max(0, Math.floor((x - h) / T)), c1 = Math.min(COLS - 1, Math.floor((x + h - 0.01) / T));
  const r0 = Math.max(0, Math.floor((y - h) / T)), r1 = Math.min(ROWS - 1, Math.floor((y + h - 0.01) / T));
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const g = grid[r][c];
    if (isRing(c, r)) continue;
    if (g === TOWER) { const t = towerAt(c, r); if (t) { if (t.kind === 'post') { t.hp = 0; removeTower(t); } else wreckTower(t); } }
    else if (g === WALL || g === BLOCK || g === WATER || g === SANDBAG) { grid[r][c] = g === WATER ? MUD : EMPTY; mapDirty = true; burst(mid(c), mid(r), '#b97a45', 8, 110, 0.4); }
  }
}
const bossGap = e => Math.hypot(e.x - mid(CORE.c), e.y - mid(CORE.r)) / T;
function bossDir(e) {
  const dx = mid(CORE.c) - e.x, dy = mid(CORE.r) - e.y, far = bossGap(e), wts = [1, 1, 1, 1];
  // march in until it's close, then keep circling between five and nine tiles out
  const pull = far > 9 ? 9 : far < 5.5 ? -9 : 0;
  if (pull) { const k = pull > 0 ? 1 : -1; wts[dx * k > 0 ? 1 : 3] += Math.abs(pull) * Math.abs(dx) / (Math.abs(dx) + Math.abs(dy) + 1); wts[dy * k > 0 ? 2 : 0] += Math.abs(pull) * Math.abs(dy) / (Math.abs(dx) + Math.abs(dy) + 1); }
  else { const side = Math.abs(dx) > Math.abs(dy) ? [0, 2] : [1, 3]; for (const d of side) wts[d] += d === e.dir ? 6 : 2; }
  for (let d = 0; d < 4; d++) {
    const nx = e.x + DX[d] * 24, ny = e.y + DY[d] * 24;
    if (nx - e.h < 0 || nx + e.h > PW || ny - e.h < 0 || ny + e.h > PH || Math.hypot(nx - mid(CORE.c), ny - mid(CORE.r)) < 4.4 * T) wts[d] *= 0.02;
    if (d === e.dir && e.blocked > 0) wts[d] *= 0.2;
  }
  let r = Math.random() * wts.reduce((a, b) => a + b, 0), d = 0;
  while (d < 3 && r > wts[d]) r -= wts[d++];
  turn(e, d);
}
function bossFire(e) {
  // at whoever is lined up, or failing that whoever is closest; now and then at the core if that's in line
  let dir = -1, bd = 12 * T;
  for (const p of friends()) { const dx = p.x - e.x, dy = p.y - e.y, d = Math.abs(dx) + Math.abs(dy), k = d + (Math.min(Math.abs(dx), Math.abs(dy)) < 30 ? 0 : 200); if (k < bd) { bd = k; dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0; } }
  const dx = mid(CORE.c) - e.x, dy = mid(CORE.r) - e.y;
  if ((dir < 0 || Math.random() < 0.3) && bossGap(e) < 8.5 && Math.min(Math.abs(dx), Math.abs(dy)) < 24) dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 2 : 0;
  if (dir < 0) return;
  e.aim = dir;
  for (const off of [-15, 0, 15]) bullets.push({ x: e.x + DX[dir] * (e.h + 2) + (DY[dir] ? off : 0), y: e.y + DY[dir] * (e.h + 2) + (DX[dir] ? off : 0), dir, speed: e.bulletSpeed, owner: e, team: 1, pierce: false, dmg: 1, dead: false, hits: null, left: 480 });
  if (onScreen(e.x, e.y)) { sfx.shoot(1); tone(150, 0.18, 'sawtooth', 0.06, 70); }
}
function updateBoss(e, dt) {
  const rage = e.hp < e.maxHp / 2, march = bossGap(e) > 10 ? 1.25 : 1;
  e.cool -= dt; e.think -= dt;
  if (moveTank(e, e.speed * march * (rage ? 1.5 : 1) * dt)) { e.blocked = 0; e.tread += dt * 1.5; } else e.blocked += dt;
  if (e.think <= 0 || e.blocked > 0.2) { bossDir(e); e.think = bossGap(e) > 10 ? 0.7 : 1.2 + Math.random() * 2; e.blocked = 0; }
  if (e.cool <= 0) { bossFire(e); e.cool = (rage ? 1.0 : 1.7) * e.fireMul; }
}

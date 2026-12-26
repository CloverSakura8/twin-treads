// The AI friend: a third tank on your side that finds its own way round. It's the home guard: it stays near
// your core, takes on whatever comes close and collects research chips. It never runs out of lives, but takes a while to come back each time it's destroyed.
'use strict';

// rk: 0 to 2, how good it is. from: the tank that opened a backup box; that kind of helper arrives next to it and only has one life
function makeAlly(rank, from) {
  return { rk: rank - 1, from: from ? { x: from.x, y: from.y } : null, ice: 0, giant: 0, giantHp: 0, team: 0, ai: true, idx: 2, x: 0, y: 0, rx: 0, ry: 0, dir: 0, h: 13, speed: 100, dead: true, respawn: 0.3, shield: 0, pierce: 0, cool: 0, tread: 0,
           maxBullets: 1, fireDelay: 0.35, bulletSpeed: 300, dmg: 1, armor: 0, slide: 0, hitAt: 0, up: { turbo: 2 },
           think: 0, step: null, spot: null, face: -1, duck: -1, stuck: 0 };
}
function spawnAlly(a) {
  const s = a.from ? freeSpotNear(a.from.x, a.from.y, a.h) : freeSpotNear(A_SPAWN.c * T + 16, A_SPAWN.r * T + 16, a.h);
  a.x = a.rx = s.x; a.y = a.ry = s.y; a.dir = 0; a.dead = false; a.cool = 0; a.think = 0; a.shield = SPAWN_SHIELD; a.armor = ALLY.armor[a.rk]; a.ice = 0;
  tanks.push(a); ring(a.x, a.y, PCOL[2].col, 34);
}
function killAlly(a) {
  a.dead = true; a.respawn = ALLY.back[a.rk]; a.giant = 0; scorch(a.x, a.y, 14);
  if (a.from) allies.splice(allies.indexOf(a), 1);      // backup from a box only gets one life
  burst(a.x, a.y, PCOL[2].col, 26, 190, 0.7); ring(a.x, a.y, '#ffffff', 40); sfx.boom(); shake = Math.max(shake, 6);
}
// can a shell fired from tile (c, r) reach (tc, tr) along a row or column? Never through steel, the core or its bricks.
function clearLane(c, r, tc, tr) {
  if (c !== tc && r !== tr) return false;
  const dc = Math.sign(tc - c), dr = Math.sign(tr - r);
  while (c !== tc || r !== tr) { c += dc; r += dr; if (grid[r][c] === BLOCK || standing(c, r)) return false; }
  return true;
}
// Decide what to go for, then where to drive next: the next tile on the way, or a direction to shoot in.
// If there's no way to the best target, it tries the next one down.
function planAlly(a) {
  const goals = [], box = boxes.find(b => b.fall < 0.6);
  // backup tanks (and anyone close by) go for a box if nobody else on your side is nearer
  if (box && (a.from || tileGap(a, box) < 5) && !players.some(p => p && !p.dead && tileGap(p, box) < tileGap(a, box))) goals.push({ x: box.x, y: box.y, go: true, k: -2e4 });
  // a chip nobody else is close to
  for (const u of powerups) if (u.type === 'chip' && !u.dead) {
    const d = Math.abs(u.x - a.x) + Math.abs(u.y - a.y);
    if (d < 7 * T && u.y > 5 * T && !players.some(p => p && !p.dead && Math.hypot(p.x - u.x, p.y - u.y) < 3 * T)) goals.push({ x: u.x, y: u.y, go: true, k: d - 1e4 });
  }
  // then the enemies near home, the closest to the core first
  for (const e of enemies) if (!e.dead) {
    const home = Math.hypot(e.x - (CORE.c * T + 16), e.y - (CORE.r * T + 16));
    if (home < (a.from ? 30 : ALLY.leash) * T) goals.push({ x: e.x, y: e.y, go: false, k: Math.hypot(e.x - a.x, e.y - a.y) + 1.1 * home });
  }
  // backup is there to attack: with nobody in the way it goes for their base
  if (a.from && hq && !hq.dead) goals.push({ x: hq.x, y: hq.y, go: false, k: 9 * T });
  goals.sort((p, q) => p.k - q.k);
  goals.length = Math.min(goals.length, 4);
  // nothing to do: wait in front of the base, wherever there's room
  for (const [c, r] of [[10, 11], [10, 12], [8, 11], [12, 11], [7, 12], [13, 12], [7, 13], [13, 13]]) if (grid[r][c] !== WATER && grid[r][c] !== BLOCK && grid[r][c] !== TOWER) goals.push({ x: c * T + 16, y: r * T + 16, go: true });
  a.step = null; a.face = -1; a.spot = null;
  for (const g of goals) if (routeAlly(a, g)) return;
}
const standing = (c, r) => (c === CORE.c && r === CORE.r) || (isRing(c, r) && grid[r][c] === WALL);
function routeAlly(a, to) {
  const pc = cell(a.x), pr = cell(a.y), go = to.go;
  const tc = Math.max(0, Math.min(COLS - 1, cell(to.x))), tr = Math.max(0, Math.min(ROWS - 1, cell(to.y)));
  const done = (c, r) => go ? c === tc && r === tr : Math.abs(c - tc) + Math.abs(r - tr) >= 1 && Math.abs(c - tc) + Math.abs(r - tr) <= 9 && clearLane(c, r, tc, tr);
  if (done(pc, pr)) { if (go) a.spot = { x: to.x, y: to.y }; else a.face = tc > pc ? 1 : tc < pc ? 3 : tr > pr ? 2 : 0; return true; }
  // cheapest way there; brick can be shot out, so it only costs extra
  const cost = grid.map(row => row.map(() => 1e9)), from = new Map(), open = [[0, pc, pr]];
  cost[pr][pc] = 0;
  let end = null;
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i][0] < open[bi][0]) bi = i;
    const [k, c, r] = open.splice(bi, 1)[0];
    if (k > cost[r][c]) continue;
    if (done(c, r)) { end = [c, r]; break; }
    for (let d = 0; d < 4; d++) {
      const nc = c + DX[d], nr = r + DY[d];
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const g = grid[nr][nc];
      if (g === BLOCK || g === WATER || g === TOWER || g === HQ_TILE || standing(nc, nr)) continue;
      const nk = k + (g === WALL ? 3.5 : g === MUD ? 1.5 : 1);
      if (nk < cost[nr][nc]) { cost[nr][nc] = nk; from.set(nr * COLS + nc, [c, r]); open.push([nk, nc, nr]); }
    }
  }
  if (!end) return false;
  let s = end;
  for (let p = from.get(s[1] * COLS + s[0]); p && !(p[0] === pc && p[1] === pr); p = from.get(s[1] * COLS + s[0])) s = p;
  a.step = s;
  return true;
}
// a shell about to hit it: turn to meet it, so the two shells cancel out
function incoming(a) {
  for (const b of bullets) {
    if (b.team !== 1 || b.dead) continue;
    const d = (b.dir + 2) % 4, side = DX[d] ? Math.abs(b.y - a.y) : Math.abs(b.x - a.x), ahead = DX[d] ? (b.x - a.x) * DX[d] : (b.y - a.y) * DY[d];
    if (side < 15 && ahead > 0 && ahead < 140) return d;
  }
  return -1;
}
function updateAllies(dt) { for (const a of allies.slice()) updateAlly(a, dt); }
function updateAlly(a, dt) {
  if (a.dead) { a.respawn -= dt; if (a.respawn <= 0) spawnAlly(a); return; }
  if (a.giant > 0) a.giant -= dt;
  if (a.ice > 0) { a.ice -= dt; return; }
  const rk = a.rk;
  a.speed = ALLY.speed[rk] * paceFor(0); a.dmg = ALLY.dmg[rk]; a.maxBullets = ALLY.shells[rk];
  a.shield = Math.max(0, a.shield - dt); a.cool -= dt; a.think -= dt;
  if (a.think <= 0) { a.think = ALLY.react[rk] * (0.8 + Math.random() * 0.4); planAlly(a); a.duck = incoming(a); }
  let dir = -1, shoot = false, drive = true;
  if (a.duck >= 0) { dir = a.duck; shoot = a.dir === a.duck; drive = false; }
  else if (a.face >= 0) { dir = a.face; shoot = a.dir === a.face; drive = false; }
  else if (a.step) {
    const [c, r] = a.step, gx = c * T + 16, gy = r * T + 16, pc = cell(a.x), pr = cell(a.y);
    // line up with the lane first, then drive along it
    if (c !== pc && Math.abs(a.y - gy) > 3) dir = a.y < gy ? 2 : 0;
    else if (r !== pr && Math.abs(a.x - gx) > 3) dir = a.x < gx ? 1 : 3;
    else dir = gx > a.x + 2 ? 1 : gx < a.x - 2 ? 3 : gy > a.y + 2 ? 2 : gy < a.y - 2 ? 0 : -1;
    if (dir >= 0) shoot = grid[r][c] === WALL || enemies.some(e => !e.dead && (DX[dir] ? Math.abs(e.y - a.y) < 14 && (e.x - a.x) * DX[dir] > 0 : Math.abs(e.x - a.x) < 14 && (e.y - a.y) * DY[dir] > 0));
  }
  else if (a.spot) { const x = a.spot.x - a.x, y = a.spot.y - a.y; if (Math.abs(x) > 6) dir = x > 0 ? 1 : 3; else if (Math.abs(y) > 6) dir = y > 0 ? 2 : 0; }      // the last few pixels to a chip
  if (dir >= 0) {
    turn(a, dir);
    if (drive) {
      if (moveTank(a, a.speed * groundSpeed(a) * dt)) { a.tread += dt * 3; a.stuck = 0; }
      // another tank in the way: back off somewhere for a moment
      else if ((a.stuck += dt) > 0.5 && !(a.step && grid[a.step[1]][a.step[0]] === WALL)) {
        const d = Math.floor(Math.random() * 4); a.stuck = 0; a.think = 0.35; a.face = -1; a.duck = -1;
        a.step = [Math.max(0, Math.min(COLS - 1, cell(a.x) + DX[d])), Math.max(0, Math.min(ROWS - 1, cell(a.y) + DY[d]))];
      }
    }
  }
  // it won't shoot its own walls round the core
  if (shoot && !facingHome(a)) fire(a);
  for (const u of powerups) if (!u.dead && u.type === 'chip' && canGrab(a, u)) { u.dead = true; applyPowerup(a, 'chip', u.x, u.y); }
}
function facingHome(a) {
  for (let c = cell(a.x), r = cell(a.y); c >= 0 && r >= 0 && c < COLS && r < ROWS; c += DX[a.dir], r += DY[a.dir]) {
    if (standing(c, r)) return true;
    if (grid[r][c] === BLOCK || grid[r][c] === WALL) return false;
  }
  return false;
}

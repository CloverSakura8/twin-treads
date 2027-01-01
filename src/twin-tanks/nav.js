// Finding the way: "fields" that hold, for every tile, how far it is to a goal, so any number of tanks can
// follow the same one. Brick counts as passable but slow, because it can be shot out.
'use strict';

const cell = v => Math.floor(v / T);
const clampC = c => Math.max(0, Math.min(COLS - 1, c)), clampR = r => Math.max(0, Math.min(ROWS - 1, r));
// Cost for a tank of this side to enter a tile. 1e6: it can't.
function navCost(c, r, side) {
  const g = grid[r][c];
  if (mineMap.size && mineAt(c, r)) return 9;
  if (g === EMPTY) return road[r * COLS + c] ? 0.9 : c === CORE.c && r === CORE.r ? 1e6 : 1;
  if (g === BLOCK || g === WATER || g === HQ_TILE) return 1e6;
  if (g === WALL) { const o = own[r * COLS + c]; return o && o === side + 1 ? 1e6 : 3.2; }      // own: 1 your walls, 2 theirs
  if (g === TOWER) { const t = towerAt(c, r); return t && t.team === 1 - side ? 4.5 : 1e6; }
  return g === MUD ? 1.8 : g === RUBBLE ? 1.2 : 1;
}
// Distance from every tile to (c0, r0). extra(c, r): added cost, used to send tanks round different sides.
// A binary heap in two plain arrays, since this runs many times a second on a big map.
let heapK = new Float64Array(0), heapV = new Int32Array(0);
function makeField(c0, r0, side, extra) {
  const n = COLS * ROWS, f = new Float64Array(n).fill(1e6);
  if (heapK.length < n * 5) { heapK = new Float64Array(n * 5); heapV = new Int32Array(n * 5); }
  let len = 1; heapK[0] = 0; heapV[0] = r0 * COLS + c0; f[heapV[0]] = 0;
  while (len) {
    const d = heapK[0], v = heapV[0], ek = heapK[--len], ev = heapV[len];
    let i = 0;
    for (;;) { let k = 2 * i + 1; if (k >= len) break; if (k + 1 < len && heapK[k + 1] < heapK[k]) k++; if (heapK[k] >= ek) break; heapK[i] = heapK[k]; heapV[i] = heapV[k]; i = k; }
    heapK[i] = ek; heapV[i] = ev;
    if (d > f[v]) continue;
    const c = v % COLS, r = (v - c) / COLS, here = d === 0 ? 1 : navCost(c, r, side) + (extra ? extra(c, r) : 0);
    for (let q = 0; q < 4; q++) {
      const nc = c + DX[q], nr = r + DY[q];
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const ni = nr * COLS + nc, nd = d + here;
      if (nd >= f[ni] || navCost(nc, nr, side) >= 1e6) continue;
      f[ni] = nd;
      let j = len++;
      while (j > 0) { const up = (j - 1) >> 1; if (heapK[up] <= nd) break; heapK[j] = heapK[up]; heapV[j] = heapV[up]; j = up; }
      heapK[j] = nd; heapV[j] = ni;
    }
  }
  return f;
}
// Fields are shared and reused. keep: how long one stays good while its goal is still on the same tile. Only a few
// are worked out per frame; the rest carry on with a slightly old one.
const fields = new Map();
let fieldsLeft = 3;
function fieldTo(key, c, r, side, extra, keep) {
  const old = fields.get(key), at = r * COLS + c;
  if (old) {
    const age = levelT - old.t;
    if (age < 0.3 || (old.at === at && age < (keep || 1)) || (fieldsLeft <= 0 && age < 3)) return old.f;
  }
  fieldsLeft--;
  if (fields.size > 90) for (const [k, o] of fields) if (levelT - o.t > 8) fields.delete(k);
  const f = makeField(c, r, side, extra); fields.set(key, { f, t: levelT, at });
  return f;
}
// the next tile on the way along a field, steering round other tanks; null if there's no way or it's arrived
function nextStep(t, f) {
  const pc = clampC(cell(t.x)), pr = clampR(cell(t.y));
  if (f[pr * COLS + pc] <= 0) return null;
  let best = null, bk = 1e6;
  for (let d = 0; d < 4; d++) {
    const c = pc + DX[d], r = pr + DY[d];
    if (!inWorld(c, r)) continue;
    if (t.truck && (grid[r][c] === WALL || grid[r][c] === TOWER)) continue;      // trucks can't shoot their way through
    let k = f[r * COLS + c] + navCost(c, r, t.team);
    if (k >= 1e6) continue;
    if (d === (t.dir + 2) % 4) k += 0.4;
    if (tanks.some(o => o !== t && !o.dead && Math.abs(o.x - mid(c)) < 20 && Math.abs(o.y - mid(r)) < 20)) k += 3;
    if (k < bk) { bk = k; best = [c, r]; }
  }
  return best;
}
// which way to face to get into tile (c, r) from here: line up with the lane first, then drive along it. -1: there already
function steer(t, c, r) {
  const gx = mid(c), gy = mid(r), pc = cell(t.x), pr = cell(t.y);
  if (c !== pc) return Math.abs(t.y - gy) > 3 ? (t.y < gy ? 2 : 0) : gx > t.x ? 1 : 3;
  if (r !== pr) return Math.abs(t.x - gx) > 3 ? (t.x < gx ? 1 : 3) : gy > t.y ? 2 : 0;
  return gx > t.x + 3 ? 1 : gx < t.x - 3 ? 3 : gy > t.y + 3 ? 2 : gy < t.y - 3 ? 0 : -1;
}
// Would a shell from t, fired along direction d, get as far as `dist` px? Returns how many bricks are in the way, or -1 for no.
function laneBricks(t, d, dist) {
  let c = cell(t.x), r = cell(t.y), n = 0;
  for (let k = 0; k < Math.round(dist / T); k++) {
    c += DX[d]; r += DY[d];
    if (!inWorld(c, r)) return -1;
    const g = grid[r][c];
    if (g === BLOCK || (g === HQ_TILE && t.team === 1) || (t.team === 0 && c === CORE.c && r === CORE.r)) return -1;
    if (g === WALL) { if (t.team === 1 ? isFoeRing(c, r) || (isRing(c, r) && steelUs > 0) : isRing(c, r) || (isFoeRing(c, r) && steelThem > 0)) return -1; n++; }
    else if (g === SANDBAG) n++;
  }
  return n;
}
// every tank on the players' side that's still driving
function friends() { return [...players, ...allies].filter(p => p && !p.dead); }

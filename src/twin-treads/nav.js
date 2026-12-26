// Finding the way: "fields" that hold, for every tile, how far it is to a goal, so any number of tanks can
// follow the same one. Brick counts as passable but slow, because it can be shot out.
'use strict';

const cell = v => Math.floor(v / T);
const clampC = c => Math.max(0, Math.min(COLS - 1, c)), clampR = r => Math.max(0, Math.min(ROWS - 1, r));
// Cost for a tank of this side to enter a tile. 1e6: it can't.
function navCost(c, r, side) {
  const g = grid[r][c];
  if (g === BLOCK || g === WATER || g === HQ_TILE || (c === CORE.c && r === CORE.r)) return 1e6;
  if (g === WALL) return (side === 1 ? isFoeRing(c, r) : isRing(c, r)) ? 1e6 : 3.2;
  if (g === TOWER) { const t = towerAt(c, r); return t && t.team !== side ? 4.5 : 1e6; }
  return g === MUD ? 1.5 : g === RUBBLE ? 1.2 : 1;
}
// distance from every tile to (c0, r0). extra(c, r): added cost, used to send tanks round different sides
function makeField(c0, r0, side, extra) {
  const f = new Float64Array(COLS * ROWS).fill(1e6), heap = [[0, r0 * COLS + c0]];
  f[r0 * COLS + c0] = 0;
  while (heap.length) {
    const top = heap[0], end = heap.pop();
    if (heap.length) {
      let i = 0;
      for (;;) { let k = 2 * i + 1; if (k >= heap.length) break; if (k + 1 < heap.length && heap[k + 1][0] < heap[k][0]) k++; if (heap[k][0] >= end[0]) break; heap[i] = heap[k]; i = k; }
      heap[i] = end;
    }
    const [d, idx] = top;
    if (d > f[idx]) continue;
    const c = idx % COLS, r = (idx - c) / COLS, here = d === 0 ? 1 : navCost(c, r, side) + (extra ? extra(c, r) : 0);
    if (here >= 1e6) continue;
    for (let k = 0; k < 4; k++) {
      const nc = c + DX[k], nr = r + DY[k];
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS) continue;
      const ni = nr * COLS + nc, nd = d + here;
      if (nd >= f[ni] || navCost(nc, nr, side) >= 1e6) continue;
      f[ni] = nd;
      let i = heap.length; const node = [nd, ni]; heap.push(node);
      while (i > 0) { const up = (i - 1) >> 1; if (heap[up][0] <= nd) break; heap[i] = heap[up]; i = up; }
      heap[i] = node;
    }
  }
  return f;
}
const fields = new Map();
function fieldTo(key, c, r, side, extra) {
  const old = fields.get(key), at = r * COLS + c;
  if (old && levelT >= old.t && (levelT - old.t < 0.15 || (levelT - old.t < 0.45 && old.at === at))) return old.f;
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
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
    let k = f[r * COLS + c] + navCost(c, r, t.team);
    if (k >= 1e6) continue;
    if (d === (t.dir + 2) % 4) k += 0.4;
    if (tanks.some(o => o !== t && !o.dead && Math.abs(o.x - (c * T + 16)) < 20 && Math.abs(o.y - (r * T + 16)) < 20)) k += 3;
    if (k < bk) { bk = k; best = [c, r]; }
  }
  return best;
}
// which way to face to get into tile (c, r) from here: line up with the lane first, then drive along it. -1: there already
function steer(t, c, r) {
  const gx = c * T + 16, gy = r * T + 16, pc = cell(t.x), pr = cell(t.y);
  if (c !== pc && Math.abs(t.y - gy) > 3) return t.y < gy ? 2 : 0;
  if (r !== pr && Math.abs(t.x - gx) > 3) return t.x < gx ? 1 : 3;
  return gx > t.x + 2 ? 1 : gx < t.x - 2 ? 3 : gy > t.y + 2 ? 2 : gy < t.y - 2 ? 0 : -1;
}
// Would a shell from t, fired along direction d, get as far as `dist` px? Returns how many bricks are in the way, or -1 for no.
function laneBricks(t, d, dist) {
  let c = cell(t.x), r = cell(t.y), n = 0;
  for (let k = 0; k < Math.round(dist / T); k++) {
    c += DX[d]; r += DY[d];
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return -1;
    const g = grid[r][c];
    if (g === BLOCK || (g === HQ_TILE && t.team === 1) || (t.team === 0 && c === CORE.c && r === CORE.r)) return -1;
    if (g === WALL) { if (t.team === 1 ? isFoeRing(c, r) || (isRing(c, r) && steelUs > 0) : isRing(c, r)) return -1; n++; }
    else if (g === SANDBAG) n++;
  }
  return n;
}
// every tank on the players' side that's still driving
function friends() { return [...players, ...allies].filter(p => p && !p.dead); }

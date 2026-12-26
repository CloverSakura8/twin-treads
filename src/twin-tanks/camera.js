// What's on screen. The players share one view for as long as they fit in it: it zooms out a little as they drive apart,
// and only then splits. The split line runs between the two tanks, so each half is on the side its player is really on,
// and it opens and closes without a jump, because at that moment both halves show exactly the same picture.
'use strict';

// How far from the middle of the screen a tank can get before the view zooms out, then splits (px). out: the furthest it zooms out
const VIEW = { x: 250, y: 140, out: 0.8, ease: 9 };
let split = false, viewList = [], eyes = [null, null];      // eyes: the point each player's half is looking at, which glides after their tank

// A view. cam: the world position of the screen's top left corner. z: zoom. poly: the part of the screen it fills.
// sides: the same as half-planes [nx, ny, c], where nx*x + ny*y + c is how far inside that side a screen point is.
// x, y, w, h: the box round what it shows, in world px. at: where its player is on screen
function makeView(cam, z, who, cut, at) {
  const sides = [[1, 0, 0], [-1, 0, VW], [0, 1, 0], [0, -1, VH]]; let poly = [[0, 0], [VW, 0], [VW, VH], [0, VH]];
  if (cut) {
    const far = p => p[0] * cut[0] + p[1] * cut[1] + cut[2], out = [];
    poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], a = far(p), b = far(q); if (a >= 0) out.push(p); if ((a < 0) !== (b < 0)) { const k = a / (a - b); out.push([p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k]); } });
    poly = out; sides.push(cut);
  }
  const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys);
  return { cam, z, who, cut, poly, sides, at: at || [VW / 2, VH / 2], x: cam.x + x0 / z, y: cam.y + y0 / z, w: (Math.max(...xs) - x0) / z, h: (Math.max(...ys) - y0) / z };
}
const toScreen = (v, x, y) => [(x - v.cam.x) * v.z, (y - v.cam.y) * v.z];
// how far inside the view a world position is, in screen px (negative: outside)
function depthIn(v, x, y) { const sx = (x - v.cam.x) * v.z, sy = (y - v.cam.y) * v.z; let d = 1e9; for (const [a, b, c] of v.sides) d = Math.min(d, a * sx + b * sy + c); return d; }
const inView = (v, x, y, pad) => (v.sides ? depthIn(v, x, y) > -pad * v.z : x > v.x - pad && y > v.y - pad && x < v.x + v.w + pad && y < v.y + v.h + pad);
function onScreen(x, y, pad) { return viewList.some(v => inView(v, x, y, pad === undefined ? 70 : pad)); }

function focusOf(p) {      // where a player's view should look
  const q = players[1 - p.idx];
  if (p.frozen && !(p.mark && p.mark.live) && q && !q.dead) return { x: q.rx, y: q.ry };
  if (p.frozen && p.mark) return q && !q.frozen ? { x: q.rx, y: q.ry } : p.mark;
  if (p.dead && p.respawn < TANK.respawn * 0.55) return { x: mid(P_SPAWN[p.idx].c), y: mid(P_SPAWN[p.idx].r) };
  return { x: p.rx, y: p.ry };
}
// snap: jump straight there (new level)
function updateCamera(dt, snap) {
  const list = players.filter(Boolean), ease = snap ? 1 : 1 - Math.exp(-dt * VIEW.ease);
  split = false;
  if (!list.length) { viewList = [makeView({ x: 0, y: 0 }, 1, null)]; return; }
  for (const p of list) {
    const to = focusOf(p), e = eyes[p.idx];
    if (!e || snap) eyes[p.idx] = { x: to.x, y: to.y }; else { e.x += (to.x - e.x) * ease; e.y += (to.y - e.y) * ease; }
  }
  const look = (x, y, z) => ({ x: Math.max(0, Math.min(PW - VW / z, x - VW / 2 / z)), y: Math.max(0, Math.min(PH - VH / z, y - VH / 2 / z)) });
  if (list.length === 1) { const e = eyes[list[0].idx]; viewList = [makeView(look(e.x, e.y, 1), 1, list[0])]; return; }
  // near: 1 when both tanks are as far from the middle as VIEW lets them be. Past that, zoom out to keep them there,
  // and past the furthest zoom, each half's middle is moved off its tank by the same amount, towards the other
  const [a, b] = eyes, dx = b.x - a.x, dy = b.y - a.y, near = Math.hypot(dx / 2 / VIEW.x, dy / 2 / VIEW.y);
  const z = Math.max(VIEW.out, Math.min(1, 1 / near)), k = Math.min(1, 1 / (near * z)) / 2;
  const c0 = look(a.x + dx * k, a.y + dy * k, z), c1 = look(b.x - dx * k, b.y - dy * k, z), gap = Math.hypot(c0.x - c1.x, c0.y - c1.y) * z;
  if (gap < 1) { viewList = [makeView(c0, z, null)]; return; }
  split = true;
  const s0 = [(a.x - c0.x) * z, (a.y - c0.y) * z], s1 = [(b.x - c1.x) * z, (b.y - c1.y) * z], len = Math.hypot(s1[0] - s0[0], s1[1] - s0[1]) || 1;
  const nx = (s0[0] - s1[0]) / len, ny = (s0[1] - s1[1]) / len, c = -(nx * (s0[0] + s1[0]) + ny * (s0[1] + s1[1])) / 2;
  viewList = [makeView(c0, z, list[0], [nx, ny, c], s0), makeView(c1, z, list[1], [-nx, -ny, -c], s1)];
  viewList.gap = gap;
}

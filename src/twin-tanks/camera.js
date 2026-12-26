// What's on screen. One view while the players are close together, split down the middle when they drive apart.
// Positions in the world are in px; each view shows a window of the world at (sx, sy) on the play area.
'use strict';

let split = false, cams = [{ x: 0, y: 0 }, { x: 0, y: 0 }], viewList = [];
function onScreen(x, y, pad) {
  const k = pad === undefined ? 70 : pad;
  return viewList.some(v => x > v.x - k && y > v.y - k && x < v.x + v.w + k && y < v.y + v.h + k);
}
const clampView = (v, w, h) => { v.x = Math.max(0, Math.min(PW - w, v.x)); v.y = Math.max(0, Math.min(PH - h, v.y)); };
function focusOf(p) {      // where a player's view should look
  const q = players[1 - p.idx];
  if (p.frozen && !(p.mark && p.mark.live) && q && !q.dead) return { x: q.rx, y: q.ry };
  if (p.frozen && p.mark) return q && !q.frozen ? { x: q.rx, y: q.ry } : p.mark;
  if (p.dead && p.respawn < TANK.respawn * 0.55) return { x: mid(P_SPAWN[p.idx].c), y: mid(P_SPAWN[p.idx].r) };
  return { x: p.rx, y: p.ry };
}
// snap: jump straight there (new level)
function updateCamera(dt, snap) {
  const list = players.filter(Boolean);
  if (!list.length) { viewList = [{ x: 0, y: 0, w: VW, h: VH, sx: 0, sy: 0, who: null }]; return; }
  const f = list.map(focusOf);
  if (list.length === 2) { const dx = Math.abs(f[0].x - f[1].x), dy = Math.abs(f[0].y - f[1].y), k = split ? 0.82 : 1; split = dx > VW * 0.72 * k || dy > VH * 0.68 * k; } else split = false;
  const ease = snap ? 1 : 1 - Math.exp(-dt * 7);
  if (split) {
    const w = VW / 2 - 2;
    f.forEach((q, i) => { const c = cams[i]; if (!c.on) { const one = viewList[0]; if (one && !snap) { c.x = one.x + (i ? w + 4 : 0); c.y = one.y; } } c.on = true; c.x += (q.x - w / 2 - c.x) * ease; c.y += (q.y - VH / 2 - c.y) * ease; clampView(c, w, VH); });
    viewList = [0, 1].map(i => ({ x: cams[i].x, y: cams[i].y, w, h: VH, sx: i * (w + 4), sy: 0, who: list[i] }));
  } else {
    const q = f.length === 2 ? { x: (f[0].x + f[1].x) / 2, y: (f[0].y + f[1].y) / 2 } : f[0], c = cams[0];
    if (cams[1].on) { cams[1].on = false; }
    c.on = false; c.x += (q.x - VW / 2 - c.x) * ease; c.y += (q.y - VH / 2 - c.y) * ease; clampView(c, VW, VH);
    viewList = [{ x: c.x, y: c.y, w: VW, h: VH, sx: 0, sy: 0, who: list.length === 1 ? list[0] : null }];
  }
}

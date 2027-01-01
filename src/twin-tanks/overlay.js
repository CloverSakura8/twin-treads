// What's drawn over the play area: arrows at the edge pointing to things off screen, the map, the combo meter,
// banners and the full-screen flash.
'use strict';

// arrows at the edge of a view for what's worth knowing about: boxes, supply trucks, enemy bases you've found, tanks at your core
function drawArrows(v) {
  if (state !== 'playing') return;
  const me = { x: v.cam.x + v.at[0] / v.z, y: v.cam.y + v.at[1] / v.z }, m = mapBox();
  const arrow = (o, col, name, size) => {
    if (inView(v, o.x, o.y, -10)) return;
    // from the player's tank (or the middle, when the view is shared), towards the thing, until it meets the edge of the view
    const s = size || 1, dx = o.x - me.x, dy = o.y - me.y, a = Math.atan2(dy, dx), ux = Math.cos(a), uy = Math.sin(a); let k = 1e9;
    for (const [nx, ny, c] of v.sides) { const to = nx * ux + ny * uy; if (to < 0) k = Math.min(k, Math.max(0, (nx * v.at[0] + ny * v.at[1] + c - 26) / -to)); }
    const x = v.at[0] + ux * k; let y = v.at[1] + uy * k;
    if (x > m.x - 20 && x < m.x + m.w + 20 && y > m.y - 34) y = m.y - 34;      // keep clear of the map
    ctx.save(); ctx.translate(x, y); ctx.fillStyle = 'rgba(7,11,20,0.75)'; ctx.beginPath(); ctx.arc(0, 0, 13 * s, 0, 6.3); ctx.fill();
    ctx.rotate(a); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(10 * s, 0); ctx.lineTo(-5 * s, -7 * s); ctx.lineTo(-2 * s, 0); ctx.lineTo(-5 * s, 7 * s); ctx.closePath(); ctx.fill(); ctx.restore();
    const tx = Math.max(40, Math.min(VW - 40, x)), ty = y < 40 ? y + 20 : y - 19;
    txt(name + ' ' + Math.round(Math.hypot(o.x - me.x, o.y - me.y) / T), tx, ty, 8.5, col, 'center', 800);
  };
  const b = nearestBase(me.x, me.y, 1e9, q => q.found); if (b) arrow(b, '#ff8a7a', 'BASE', 0.85);
  for (const o of boxes) arrow(o, BOXES[o.kind].col, BOXES[o.kind].name, 1 + 0.12 * Math.sin(time * 8));
  for (const e of enemies) if (e.truck && !e.dead) arrow(e, '#ffd84d', 'TRUCK', 0.9);
  for (const q of squads) if (q.lead && !q.lead.dead) arrow(q.lead, '#ffb07a', 'RAID', 0.85);
  if (ace && !ace.dead) arrow(ace, ace.ace.col, ace.ace.name, 1.05);
  if (boss && !boss.dead) arrow(boss, '#ff5a7a', 'JUGGERNAUT', 1.1);
  if (coreCall > 5) arrow(corePos(), '#ff3b3b', 'HOME', 1.15 + 0.15 * Math.sin(time * 12));
  for (const p of players) if (p && p.frozen && p.mark && p.mark.live && !(v.who === p)) arrow(p.mark, '#9fe8ff', 'RESCUE P' + (p.idx + 1), 1.1);
}

// ---- the map ----
// the ground is painted once and kept; it's only repainted when something changes
let mapCv = null, mapT = 0;
const MAP_COL = { 1: [150, 100, 60], 2: [111, 128, 160], 3: [30, 85, 135], 4: [38, 120, 78], 5: [77, 56, 38], 6: [170, 150, 105], 7: [95, 80, 68], 8: [105, 165, 195], 9: [120, 130, 150], 10: [255, 90, 74] };
function paintMap() {
  if (!mapCv) mapCv = document.createElement('canvas');
  const fresh = mapCv.width !== COLS || mapCv.height !== ROWS;
  if (fresh) { mapCv.width = COLS; mapCv.height = ROWS; }
  if (!fresh && (!mapDirty || time - mapT < 0.25)) return;
  mapT = time; mapDirty = false;
  const d = mapCv.getContext('2d'), im = d.createImageData(COLS, ROWS), p = im.data;
  for (let i = 0; i < seen.length; i++) {
    const g = grid[(i / COLS) | 0][i % COLS]; let col = !seen[i] ? [10, 15, 27] : g === WALL && own[i] === 2 ? [190, 70, 74] : MAP_COL[g] || (road[i] ? [52, 68, 98] : [28, 40, 64]);
    p[i * 4] = col[0]; p[i * 4 + 1] = col[1]; p[i * 4 + 2] = col[2]; p[i * 4 + 3] = 255;
  }
  d.putImageData(im, 0, 0);
}
// always in the bottom right corner. It goes see-through while a tank is underneath it
function mapBox() { const w = 150, h = w * ROWS / COLS; return { x: VW - w - 12, y: VH - h - 12, w, h }; }
function underMap() { const m = mapBox(); return friends().some(p => viewList.some(v => { if (depthIn(v, p.rx, p.ry) < 0) return false; const [x, y] = toScreen(v, p.rx, p.ry); return x > m.x - 22 && y > m.y - 22; })); }
function drawMap(x, y, w, big, see) {
  paintMap();
  const A = see || 1; ctx.globalAlpha = A;
  const k = w / COLS, h = ROWS * k, at = o => [x + o.x / T * k, y + o.y / T * k], blip = (o, col, r) => { const [a, b] = at(o); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(a, b, r * (big ? 1.7 : 1), 0, 6.3); ctx.fill(); };
  ctx.fillStyle = 'rgba(7,11,20,0.85)'; rr(x - 4, y - 4, w + 8, h + 8, 6); ctx.fill(); ctx.strokeStyle = '#33456a'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.imageSmoothingEnabled = false; ctx.globalAlpha = 0.94 * A; ctx.drawImage(mapCv, x, y, w, h); ctx.globalAlpha = A; ctx.imageSmoothingEnabled = true;
  for (const v of viewList) { ctx.strokeStyle = v.who && split ? PCOL[v.who.idx].col : 'rgba(255,255,255,0.45)'; ctx.globalAlpha = 0.6 * A; ctx.lineWidth = 1; ctx.beginPath(); for (const [px, py] of v.poly) ctx.lineTo(x + (v.cam.x + px / v.z) / T * k, y + (v.cam.y + py / v.z) / T * k); ctx.closePath(); ctx.stroke(); ctx.globalAlpha = A; }
  for (const u of powerups) if (known(u)) blip(u, PU[u.type].col, 1.3);
  for (const u of captives) if (known(u)) blip(u, PCOL[2].lite, 2.1);
  for (const t of towers) if (t.kind === 'post' && known(t)) blip(t, t.col, 1.9);
  for (const g of gates) blip(g, '#9d7bff', 2.4);
  for (const e of enemies) if (!e.ace && (e.truck || e.boss || e.raiding || known(e))) { const on = Math.floor(time * 5) % 2; blip(e, e.truck ? (on ? '#ffd84d' : '#ffffff') : e.raiding && on ? '#ffffff' : '#ff6b5a', e.boss ? 3.4 : e.truck ? 2.4 : e.raiding ? 2.1 : 1.4); }
  if (ace && !ace.dead) { const [a, c] = at(ace); ctx.fillStyle = Math.floor(time * 4) % 2 ? '#ffffff' : ace.ace.col; star(a, c, big ? 9 : 6); }
  for (const b of bases) if (b.found && !b.dead) { const [a, c] = at(b), r = big ? 7 : 4; ctx.fillStyle = b.alarmT > 0 && Math.floor(time * 6) % 2 ? '#ffffff' : '#ff3f36'; ctx.fillRect(a - r / 2, c - r / 2, r, r); }
  for (const b of boxes) blip(b, Math.floor(time * 5) % 2 ? BOXES[b.kind].col : '#ffffff', 2.4);
  const [cx, cy] = at(corePos()), cr = big ? 6 : 3.6; ctx.fillStyle = coreCall > 5 && Math.floor(time * 6) % 2 ? '#ff3b3b' : '#6dffb0'; ctx.save(); ctx.translate(cx, cy); hex(cr); ctx.fill(); ctx.restore();
  for (const p of friends()) blip({ x: p.rx, y: p.ry }, PCOL[p.idx].col, p.ai ? 1.9 : 2.5);
  for (const p of players) if (p && p.frozen && p.mark) blip(p.mark, '#9fe8ff', 2.5);
  ctx.globalAlpha = 1;
  return h;
}

function drawOverlay() {
  if (flash) { ctx.globalAlpha = Math.min(0.4, flash.t * 2); ctx.fillStyle = flash.col; ctx.fillRect(0, 0, VW, VH); ctx.globalAlpha = 1; }
  if (state !== 'gameover' && state !== 'upgrade') {
    const { x, y, w } = mapBox();
    drawMap(x, y, w, false, underMap() ? 0.35 : 1);
    if (allies.length && state === 'playing') txt('AI: ' + ORDERS[aiOrder].name, VW - 12, y - 13, 9, PCOL[2].lite, 'right', 800);
  }
  if (combo.n >= 2 && state === 'playing') {      // the combo meter, tucked into the bottom left corner
    txt('x' + comboPay().toFixed(2).replace(/0$/, ''), 14, VH - 34, 24, '#ff9de0', 'left', 800); txt(combo.n + ' in a row', 16, VH - 15, 10, '#ffd0ee', 'left', 700);
    ctx.fillStyle = 'rgba(255,157,224,0.25)'; rr(14, VH - 8, 90, 3, 1.5); ctx.fill(); ctx.fillStyle = '#ff9de0'; rr(14, VH - 8, Math.max(1, 90 * combo.t / COMBO.time), 3, 1.5); ctx.fill();
  }
  if (banner && state !== 'gameover') {
    ctx.globalAlpha = Math.min(1, banner.t * 2);
    if (banner.small) {
      ctx.font = '800 18px ' + FONT; let w = ctx.measureText(banner.text).width; ctx.font = '700 12px ' + FONT; if (banner.sub) w = Math.max(w, ctx.measureText(banner.sub).width); w += 32;
      ctx.fillStyle = 'rgba(7,11,20,0.84)'; rr(VW / 2 - w / 2, 34, w, banner.sub ? 48 : 30, 9); ctx.fill();
      txt(banner.text, VW / 2, 49.5, 18, banner.col || '#fff', 'center', 800); if (banner.sub) txt(banner.sub, VW / 2, 69, 12, '#dfe7f5', 'center', 700);
    } else {
      ctx.fillStyle = 'rgba(7,11,20,0.72)'; ctx.fillRect(0, 96, VW, 86);
      txt(banner.text, VW / 2, 130, 36, '#ffffff', 'center', 800);
      if (banner.sub) txt(banner.sub, VW / 2, 162, 14, '#9fb3d1', 'center', 600);
    }
    ctx.globalAlpha = 1;
  }
}

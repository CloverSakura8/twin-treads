// Remote bombs. Everyone has one from the start: press the bomb button to put it down, drive away, and press
// again to set it off. The blast doesn't care whose side you're on. Enemy shells and other blasts set it off too.
'use strict';

const bombOf = p => BOMB.ranks[rankOf(p, 'bombs')];
function bombButton(p) {
  const mine = charges.find(b => b.p === p);
  if (mine) { if (mine.t > 0.15) mine.lit = 0.0001; return; }
  if (p.bombT > 0) { sfx.nope(); popup(p.x, p.y - 20, 'NOT READY', '#ff8a7a'); return; }
  charges.push({ x: p.x, y: p.y, p, t: 0, lit: 0 }); sfx.place(); ring(p.x, p.y, PCOL[p.idx].col, 24);
}
function updateBombs(dt) {
  for (const p of players) if (p && p.bombT > 0 && !charges.some(b => b.p === p) && (p.bombT -= dt) <= 0) { p.bombT = 0; if (!p.dead) { sfx.join(); popup(p.x, p.y - 20, 'BOMB READY', PCOL[p.idx].col); } }
  for (const b of charges) {
    b.t += dt;
    for (const s of bullets) if (s.team === 1 && !s.dead && Math.abs(s.x - b.x) < 10 && Math.abs(s.y - b.y) < 10) { s.dead = true; b.lit = b.lit || 0.12; }
    if (b.lit && (b.lit -= dt) <= 0) { b.dead = true; blowUp(b); }
  }
  charges = charges.filter(b => !b.dead);
}
function blowUp(b) {
  const K = bombOf(b.p), c0 = cell(b.x), r0 = cell(b.y);
  b.p.bombT = K.ready;
  // which tiles the fire reaches: everything in the circle, and with the third upgrade four long jets that steel stops
  const jets = [];
  if (K.jet) for (let d = 0; d < 4; d++) for (let k = 1; k <= K.jet; k++) { const c = c0 + DX[d], r = r0 + DY[d], x = c0 + DX[d] * k, y = r0 + DY[d] * k; if (!grid[y] || grid[y][x] === undefined || grid[y][x] === BLOCK) break; jets.push([x, y, k]); }
  const near = (x, y, pad) => Math.hypot(x - b.x, y - b.y) < K.r + pad || jets.some(([c, r]) => Math.abs(c * T + 16 - x) < 15 + pad && Math.abs(r * T + 16 - y) < 15 + pad);
  burst(b.x, b.y, '#ffb347', 46, K.r * 4.4, 0.6); burst(b.x, b.y, '#ffffff', 20, K.r * 3, 0.35); burst(b.x, b.y, '#4a5263', 16, K.r * 2, 1.1);
  ring(b.x, b.y, '#ffffff', K.r); ring(b.x, b.y, '#ff8a4d', K.r * 1.15); scorch(b.x, b.y, 24);
  jets.forEach(([c, r]) => { burst(c * T + 16, r * T + 16, '#ff8a4d', 9, 80, 0.45); burst(c * T + 16, r * T + 16, '#ffe066', 4, 60, 0.3); });
  sfx.bigboom(); shake = Math.max(shake, 12); flash = { t: 0.1, col: '#ffd9a0' }; freezeFrame(0.05);
  const reach = Math.max(Math.ceil(K.r / T) + 1, K.jet || 0);
  for (let r = clampR(r0 - reach); r <= clampR(r0 + reach); r++) for (let c = clampC(c0 - reach); c <= clampC(c0 + reach); c++) {
    const x = c * T + 16, y = r * T + 16, g = grid[r][c];
    if ((g !== WALL && g !== SANDBAG && g !== TOWER && g !== HQ_TILE) || !near(x, y, g === HQ_TILE ? 12 : 6)) continue;
    if (g === HQ_TILE) hurtHQ(baseAt(c, r), K.dmg + 2, b.p);
    else if (g === TOWER) { const t = towerAt(c, r); if (t && t.team === 1) hitTower(t, K.dmg, b.p); }
    else if (!isRing(c, r) && !(isFoeRing(c, r) && steelThem > 0)) breakWall(c, r);
  }
  for (const e of enemies.slice()) if (!e.dead && near(e.x, e.y, e.h * 0.6)) hurtEnemy(e, K.dmg, b.p);
  for (const p of friends()) if (near(p.x, p.y, 2)) hitFriend(p, p.x, p.y);
  for (const o of charges) if (o !== b && !o.dead && !o.lit && near(o.x, o.y, 8)) o.lit = 0.14;      // set off any other bomb close by
}
function drawBomb(b) {
  const K = bombOf(b.p), col = PCOL[b.p.idx].col, beat = 0.5 + 0.5 * Math.sin(time * 9);
  ctx.save(); ctx.translate(b.x, b.y);
  // how far it reaches
  ctx.strokeStyle = 'rgba(255,120,80,' + (0.45 + 0.3 * beat) + ')'; ctx.fillStyle = 'rgba(255,90,60,0.07)'; ctx.lineWidth = 1.6; ctx.setLineDash([7, 6]);
  ctx.beginPath(); ctx.arc(0, 0, K.r, time * 0.5, time * 0.5 + 6.283); ctx.fill(); ctx.stroke(); ctx.setLineDash([]);
  if (K.jet) { const c0 = cell(b.x), r0 = cell(b.y); ctx.fillStyle = 'rgba(255,90,60,' + (0.1 + 0.07 * beat) + ')'; for (let d = 0; d < 4; d++) for (let k = 1; k <= K.jet; k++) { const c = c0 + DX[d] * k, r = r0 + DY[d] * k; if (!grid[r] || grid[r][c] === undefined || grid[r][c] === BLOCK) break; ctx.fillRect(c * T - b.x + 3, r * T - b.y + 3, T - 6, T - 6); } }
  ctx.fillStyle = '#10182a'; ctx.beginPath(); ctx.arc(0, 1, 10, 0, 6.3); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.beginPath(); ctx.arc(-3.5, -2.5, 2.6, 0, 6.3); ctx.fill();
  ctx.strokeStyle = '#c8b07a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(4, -7); ctx.quadraticCurveTo(7, -13, 11, -11); ctx.stroke();
  ctx.fillStyle = beat > 0.5 ? '#ffffff' : '#ff8a4d'; ctx.beginPath(); ctx.arc(11, -11, 2.4 + beat, 0, 6.3); ctx.fill();
  ctx.fillStyle = beat > 0.5 ? '#ff5a4a' : '#5a1f24'; ctx.beginPath(); ctx.arc(0, 1.5, 3, 0, 6.3); ctx.fill();
  if (b.t > 0.6 && !b.p.dead) txt('[' + buttonFor(slots[b.p.idx], 'bomb') + ']', 0, 22, 10, '#ffffff', 'center', 800);
  ctx.restore();
}

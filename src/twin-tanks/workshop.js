// Draws the workshop between levels (the rules are in upgrades.js): one grid of technologies with a cursor per
// player, a panel explaining what each cursor is on, and a Ready button.
'use strict';

const TILE = { w: 104, h: 54, gap: 6, x: (MW - (6 * 104 + 5 * 6)) / 2, y: HUD + 68, row: 70 };
function wrap(s, max, size, weight) {
  ctx.font = weight + ' ' + size + 'px ' + FONT;
  const out = []; let line = '';
  for (const w of s.split(' ')) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; }
  out.push(line); return out;
}
function fit(s, x, y, size, col, align, weight, max) {      // shrink a label until it fits
  ctx.font = weight + ' ' + size + 'px ' + FONT;
  const w = ctx.measureText(s).width; txt(s, x, y, w > max ? size * max / w : size, col, align, weight);
}
function priceTag(name, n, x, y, size, ok, col, align) {
  const s = money(n); ctx.font = '800 ' + size + 'px ' + FONT;
  const w = ctx.measureText(s).width + size * 1.15, x0 = align === 'center' ? x - w / 2 : x;
  ctx.globalAlpha *= ok ? 1 : 0.55;
  icon(name, x0 + size * 0.42, y, size / 22, ok ? col : '#9fb3d1'); txt(s, x0 + size * 1.15, y + 0.5, size, ok ? col : '#9fb3d1', 'left', 800);
  ctx.globalAlpha /= ok ? 1 : 0.55;
  return w;
}
function pips(x, y, lvl, max, col, w) { for (let j = 0; j < max; j++) { ctx.fillStyle = j < lvl ? col : '#2b3850'; rr(x - (max - j) * (w + 2), y, w, w, 1.5); ctx.fill(); } }
// 'you need chassis n first', on a tile
function needTag(n, x, y, col, wide) {
  const s = wide ? 'CHASSIS ' + n + ' FIRST' : String(n); ctx.font = '800 9px ' + FONT; const w = ctx.measureText(s).width + 13;
  icon('chassis', x - w / 2 + 5, y, 0.42, col); txt(s, x - w / 2 + 13, y + 0.5, 9, col, 'left', 800);
}
function drawTile(k, x, y, list) {
  const u = UPG[k], states = list.map(p => techState(p, k)), s = states.find(o => o.ok) || states[0], on = isOpen(k), w = TILE.w, h = TILE.h;
  const maxed = states.every(o => o.st === 'max'), off = s.st === 'off', can = states.some(o => o.ok), pop = Math.max(0, ...list.map(p => p.shop && shopKey(p.shop) === k ? p.shop.pop : 0));
  ctx.save();
  if (pop > 0) { ctx.translate(x + w / 2, y + h / 2); ctx.scale(1 + pop * 0.3, 1 + pop * 0.3); ctx.translate(-x - w / 2, -y - h / 2); }
  ctx.globalAlpha = off ? 0.35 : 1;
  ctx.fillStyle = on ? (can ? '#17233d' : '#111b2f') : '#0c1322'; rr(x, y, w, h, 7); ctx.fill();
  ctx.strokeStyle = can ? (on ? CASH_COL : RP_COL) : '#273550'; ctx.globalAlpha *= can ? 0.75 : 1; ctx.lineWidth = can ? 1.6 : 1.2; ctx.stroke();
  ctx.globalAlpha = off ? 0.35 : 1;
  icon(k, x + 20, y + 18, 0.95, on ? u.col : '#4a5a78');
  if (on && u.cost) {
    if (u.team || list.length === 1) pips(x + w - 5, y + 8, upLevel(list[0], k), u.max, u.team ? u.col : PCOL[list[0].idx].col, 7);
    else list.forEach((p, i) => pips(x + w - 5, y + 6 + i * 10, p.up[k], u.max, PCOL[p.idx].col, 7));
  } else if (!on) icon('lock', x + w - 13, y + 14, 0.55, can ? RP_COL : '#4a5a78');
  fit(u.short, x + w / 2, y + 36, 9.5, on ? '#dfe7f5' : '#8494b0', 'center', 800, w - 6);
  if (u.sell) { const pw = priceTag('flask', u.sell, x + 10, y + 47, 10.5, can, RP_COL, 'left'); priceTag('coin', s.cost, x + 14 + pw, y + 47, 10.5, can, CASH_COL, 'left'); }
  else if (off) txt('2 PLAYERS', x + w / 2, y + 47, 9, '#6c7a94', 'center', 800);
  else if (!on) priceTag('flask', u.rp, x + w / 2, y + 47, 11, bank.rp >= u.rp, RP_COL, 'center');
  else if (maxed) txt(u.price ? 'FULL' : 'MAX', x + w / 2, y + 47, 10, '#6dffb0', 'center', 800);
  else {
    // the two players can be on different ranks, so when their prices differ the tile shows both, each in its owner's colour
    const costs = states.map(o => (o.st === 'open' ? o.cost : null));
    if (states.every(o => o.need && o.need === states[0].need)) needTag(states[0].need, x + w / 2, y + 47, '#9fb3d1', true);
    else if (costs.length === 2 && (costs[0] !== costs[1] || states[0].need !== states[1].need)) list.forEach((p, i) => {
      if (states[i].need) { needTag(states[i].need, x + w * (i ? 0.75 : 0.25), y + 47, PCOL[p.idx].col); return; }
      const ok = costs[i] !== null && bank.cash >= costs[i], label = costs[i] === null ? 'MAX' : money(costs[i]);
      ctx.globalAlpha = ok || costs[i] === null ? 1 : 0.5;
      fit(label, x + w * (i ? 0.75 : 0.25) + (i ? -1 : 1), y + 47, 10.5, PCOL[p.idx].col, 'center', 800, w / 2 - 8); ctx.globalAlpha = 1;
    });
    else { const c = costs.find(v => v !== null); priceTag('coin', c, x + w / 2, y + 47, 11, bank.cash >= c, CASH_COL, 'center'); }
  }
  ctx.restore();
}
function drawCursor(x, y, w, h, p, n) {
  const pc = PCOL[p.idx], o = 2 + n * 3.5 + (Math.sin(time * 6) + 1) * 0.6;
  ctx.strokeStyle = pc.col; ctx.lineWidth = 3; ctx.shadowColor = pc.col; ctx.shadowBlur = 8; rr(x - o, y - o, w + o * 2, h + o * 2, 9); ctx.stroke(); ctx.shadowBlur = 0;
  const tx = p.idx === 0 ? x + 2 : x + w - 22;
  ctx.fillStyle = pc.col; rr(tx, y - o - 7, 20, 12, 4); ctx.fill(); txt('P' + (p.idx + 1), tx + 10, y - o - 0.5, 8.5, '#0a101d', 'center', 800);
}
function drawPanel(p, x, y, w, h) {
  const s = p.shop, pc = PCOL[p.idx], k = shopKey(s);
  ctx.fillStyle = 'rgba(10,17,31,0.95)'; rr(x, y, w, h, 9); ctx.fill(); ctx.strokeStyle = pc.col; ctx.lineWidth = 1.6; ctx.stroke();
  if (!s.moved) {
    txt('PLAYER ' + (p.idx + 1), x + 14, y + 20, 13, pc.col, 'left', 800);
    txt('Move to start shopping. Fire unlocks or buys.', x + 14, y + 44, 11, '#c8d4e8', 'left', 600);
    txt('Research unlocks a technology, then cash buys it.', x + 14, y + 62, 11, '#9fb3d1', 'left', 600);
    return;
  }
  if (!k) {
    txt(s.ready ? 'READY!' : 'All done?', x + 14, y + 22, 15, s.ready ? '#6dffb0' : '#ffffff', 'left', 800);
    const other = players[1 - p.idx];
    txt(s.ready ? (other && !other.shop.ready ? 'Waiting for player ' + (other.idx + 1) + '. Fire to keep shopping.' : 'Here we go') : 'Press fire to start level ' + (wave + 1) + '. Anything left in the pot is kept.', x + 14, y + 46, 11, '#c8d4e8', 'left', 600);
    return;
  }
  const u = UPG[k], t = techState(p, k), lvl = upLevel(p, k), desc = Array.isArray(u.desc) ? u.desc[Math.min(lvl, u.desc.length - 1)] : u.desc;
  icon(k, x + 20, y + 21, 0.95, isOpen(k) ? u.col : '#8494b0');
  txt(u.name, x + 38, y + 16, 13, u.col, 'left', 800);
  txt((u.sell ? 'Any time' : u.cost ? (u.max > 1 ? 'Level ' + lvl + ' of ' + u.max : lvl ? 'Owned' : 'One level') : 'Buy as often as you like') + (u.team && u.cost ? '  ·  shared by the team' : ''), x + 38, y + 30, 9, '#8494b0', 'left', 700);
  // your speed now, and what this would do to it
  if (WEIGHT[k] || k === 'turbo') {
    const was = Math.round(speedOf(p.up) * 100), to = lvl < u.max ? Math.round(speedOf({ ...p.up, [k]: lvl + 1 }) * 100) : was;
    txt('SPEED ' + was + '%' + (to !== was ? ' → ' + to + '%' : ''), x + w - 12, y + 16, 10, to < was ? '#ff9d8f' : to > was ? '#6dffb0' : '#9fb3d1', 'right', 800);
  }
  wrap(desc, w - 28, 10.5, 600).slice(0, 2).forEach((l, i) => txt(l, x + 14, y + 47 + i * 13, 10.5, '#c8d4e8', 'left', 600));
  const by = y + h - 13;
  if (s.msgT > 0) { fit(s.msg, x + 14, by, 11, s.good ? '#6dffb0' : '#ff8a7a', 'left', 800, w - 28); return; }
  if (t.st === 'locked') {
    const pw = priceTag('flask', t.rp, x + 14, by, 12, t.ok, RP_COL, 'left');
    txt(t.ok ? 'Fire to unlock' : t.why, x + 22 + pw, by + 0.5, 10.5, t.ok ? '#ffffff' : '#ff9d8f', 'left', 700);
  } else if (t.st === 'open') {
    const pw = priceTag('coin', t.cost, x + 14, by, 12, t.ok, CASH_COL, 'left');
    txt(t.ok ? 'Fire to buy' : t.why, x + 22 + pw, by + 0.5, 10.5, t.ok ? '#ffffff' : '#ff9d8f', 'left', 700);
  } else if (t.st === 'sell') {
    const pw = priceTag('flask', t.rp, x + 14, by, 12, t.ok, RP_COL, 'left');
    txt(t.ok ? 'Fire to sell for ' + money(t.cost) + ' cash' : t.why, x + 22 + pw, by + 0.5, 10.5, t.ok ? '#ffffff' : '#ff9d8f', 'left', 700);
  } else txt(t.why, x + 14, by, 10.5, '#8494b0', 'left', 700);
}
function drawUpgrades() {
  const list = players.filter(p => p && p.shop), nb = BOSSES[wave + 1];
  if (!list.length) return;
  txt('WORKSHOP', TILE.x, HUD + 20, 22, '#ffffff', 'left', 800);
  if (thisRun) { const w = ctx.measureText('WORKSHOP').width; txt('PROGRESS SAVED', TILE.x + w + 12, HUD + 21, 9.5, '#6dffb0', 'left', 800); }
  const tw = twistFor(wave + 1);
  txt('NEXT: LEVEL ' + (wave + 1) + ' OF ' + MAX_LEVEL + (nb ? '   ' + nb.next : tw ? '   ' + TWISTS[tw].name + ': ' + TWISTS[tw].desc.toUpperCase() : ''), TILE.x, HUD + 37, 9, nb ? '#ffc0cc' : tw ? '#ff9de0' : '#8494b0', 'left', 700);
  if (foeBought) {
    const f = FOE_TECH[foeBought], g = foeBonus && FOE_TECH[foeBonus], own = f.name + ' (LEVEL ' + foeTech[foeBought] + ')';
    txt(!g ? 'THE ENEMY BOUGHT ' + own + ': ' + f.note.toUpperCase() : foeBonus === foeBought ? 'EASY WIN, SO THE ENEMY BOUGHT TWO LOTS OF ' + own : 'EASY WIN, SO THE ENEMY BOUGHT TWO: ' + own + ' AND ' + g.name + ' (LEVEL ' + foeTech[foeBonus] + ')', TILE.x, HUD + 49, 8.5, '#ff8a7a', 'left', 800);
  }
  if (aceDue(wave + 1)) { const A = aceNow(); txt((aceAway ? 'STILL AFTER YOU: ' : 'NEXT ACE: ') + A.name, MW - TILE.x, HUD + 49, 8.5, A.col, 'right', 800); }
  // the pot
  const px = MW - TILE.x - 262;
  for (const [i, name, label, val, col] of [[0, 'coin', 'CASH', money(bank.cash), CASH_COL], [1, 'flask', 'RESEARCH', String(bank.rp), RP_COL]]) {
    const x = px + i * 148, w = i ? 114 : 142;
    ctx.fillStyle = '#0f1829'; rr(x, HUD + 6, w, 34, 9); ctx.fill(); ctx.strokeStyle = col; ctx.globalAlpha = 0.5; ctx.lineWidth = 1.4; ctx.stroke(); ctx.globalAlpha = 1;
    icon(name, x + 18, HUD + 23, 1, col); txt(label, x + 35, HUD + 15, 8, '#9fb3d1', 'left', 800); txt(val, x + 35, HUD + 29, 16, col, 'left', 800);
  }
  SHOP.forEach((row, r) => {
    const y = TILE.y + r * TILE.row;
    txt(row.name, TILE.x, y - 5, 8.5, '#c8d4e8', 'left', 800); const w = ctx.measureText(row.name).width;
    txt(row.note, TILE.x + w + 8, y - 5, 8.5, '#6c7a94', 'left', 600);
    row.keys.forEach((k, c) => drawTile(k, TILE.x + c * (TILE.w + TILE.gap), y + 2, list));
  });
  const pw = (MW - TILE.x * 2 - 8) / 2, py = TILE.y + SHOP.length * TILE.row - 1, ph = 84;
  if (list.length === 1) drawPanel(list[0], (MW - pw - 60) / 2, py, pw + 60, ph);
  else for (const p of list) drawPanel(p, TILE.x + p.idx * (pw + 8), py, pw, ph);
  const ry = py + ph + 7, rw = 300, rx = (MW - rw) / 2, rh = 30, all = list.every(p => p.shop.ready);
  ctx.fillStyle = all ? '#1d4a3a' : '#13233a'; rr(rx, ry, rw, rh, 9); ctx.fill(); ctx.strokeStyle = '#6dffb0'; ctx.globalAlpha = 0.6; ctx.lineWidth = 1.5; ctx.stroke(); ctx.globalAlpha = 1;
  txt(shopT !== null ? 'STARTING IN ' + Math.ceil(shopT) : 'READY FOR LEVEL ' + (wave + 1), MW / 2, ry + rh / 2 + 0.5, 14, '#6dffb0', 'center', 800);
  for (const p of list) if (p.shop.ready) { const x = p.idx === 0 ? rx + 14 : rx + rw - 14; ctx.fillStyle = PCOL[p.idx].col; ctx.beginPath(); ctx.arc(x, ry + rh / 2, 6, 0, 6.3); ctx.fill(); }
  let prev = null;
  for (const p of list) {
    const s = p.shop, k = shopKey(s), at = s.r + ':' + (k ? Math.min(s.c, SHOP[s.r].keys.length - 1) : 0), n = prev === at ? 1 : 0;
    prev = at;
    ctx.globalAlpha = s.moved ? 1 : 0.35;
    if (!k) drawCursor(rx, ry, rw, rh, p, n);
    else drawCursor(TILE.x + Math.min(s.c, SHOP[s.r].keys.length - 1) * (TILE.w + TILE.gap), TILE.y + s.r * TILE.row + 2, TILE.w, TILE.h, p, n);
    ctx.globalAlpha = 1;
  }
}

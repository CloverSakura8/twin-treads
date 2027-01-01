// The HUD and full screens (lobby, controls, pause, game over), and render(), which decides what to draw
// each frame. The workshop between levels is in workshop.js.
'use strict';

function drawHUD() {
  ctx.fillStyle = '#080d18'; ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = '#1c2942'; ctx.fillRect(0, HUD - 1, W, 1);
  for (let i = 0; i < 2; i++) {
    const p = players[i], left = i === 0, x = left ? 12 : W - 12, al = left ? 'left' : 'right', s = left ? 1 : -1;
    if (!p) { txt(left ? 'P1' : 'P2', x, 13, 13, '#39465e', al, 800); txt('press a button to join', x, 29, 10, '#39465e', al, 600); continue; }
    txt('P' + (i + 1), x, 13, 14, PCOL[i].col, al, 800);
    for (let k = 0; k < Math.min(p.lives, 8); k++) { ctx.fillStyle = PCOL[i].col; rr(x + s * (30 + k * 11) - (left ? 0 : 8), 9, 8, 8, 2); ctx.fill(); }
    // the bomb: lit when it's ready, orange while it's out
    if (!p.frozen) {
      const out = charges.some(b => b.p === p), bx = x + s * (40 + Math.min(p.lives, 8) * 11), lab = '[' + buttonFor(slots[i], 'bomb') + ']';
      icon('bombs', bx, 13, 0.5, out ? '#ff8a4d' : p.bombT > 0 ? '#3f4c66' : '#ffffff'); txt(lab, bx + s * 10, 13, 9, out ? '#ff8a4d' : p.bombT > 0 ? '#3f4c66' : '#9fb3d1', al, 800);
    }
    if (p.frozen) {
      const live = p.mark && p.mark.live, q = players[1 - i];
      const msg = thawLeft > 0 && q && !q.dead ? 'FROZEN · P' + (2 - i) + ': [' + kitButton(slots[1 - i]) + '] to defrost' : !live ? 'FROZEN · rescue next level' : p.rescueT > 0 && q ? 'RESCUING ' + Math.floor(100 * Math.min(1, p.rescueT / rescueTime(q))) + '%' : 'FROZEN · P' + (2 - i) + ': drive to me';
      txt(msg, x + s * 30, 13, 10, '#9fe8ff', al, 700);
    } else if (p.lives <= 0) txt('out of tanks', x + s * 30, 13, 10, '#6c7a94', al, 600);
    let tag = String(p.score).padStart(6, '0');
    txt(tag, x, 29, 12, '#dfe7f5', al, 700);
    const tags = [];
    if (!p.frozen) {      // no pickup timers while frozen
      if (p.rapid > 0) tags.push(['RAPID ' + Math.ceil(p.rapid), PU.rapid.col]);
      if (p.pierce > 0) tags.push(['PIERCE ' + Math.ceil(p.pierce), PU.pierce.col]);
      if (p.shield > 0) tags.push(['SHIELD ' + Math.ceil(p.shield), PU.shield.col]);
    }
    if (p.giant > 0) tags.unshift(['GIANT ' + Math.ceil(p.giant), BOXES.giant.col]);
    if (rushUs > 0 && !p.frozen) tags.unshift(['FAST ' + Math.ceil(rushUs), BOXES.rush.col]);
    if (p.ice > 0) { tags.length = 0; tags.push(['FROZEN: MASH FIRE', '#9fe8ff']); }
    const lost = slots[i] && !srcLive(slots[i]); if (lost) { tags.length = 0; tags.push(['controller lost: press a button', '#ff6b6b']); }
    let tx = x + s * 56;
    for (const [label, col] of tags) { txt(label, tx, 29, 9, col, al, 800); tx += s * (ctx.measureText(label).width + 8); }
    // the special kit in hand, its charges, and how many other kits there are to switch to
    const k = p.kitSel;
    if (k && p.up[k] > 0) {
      const u = UPG[k], n = p.kits[k] || 0, more = ownedKits(p).length - 1, label = u.short + ' x' + n + '  [' + kitButton(slots[i]) + ']';
      icon(k, x + s * 7, 46, 0.52, n ? u.col : '#55627c');
      txt(label, x + s * 18, 46, 9.5, n ? u.col : '#55627c', al, 800);
      if (more) { const w = ctx.measureText(label).width; txt('+' + more + ' more [' + swapButton(slots[i]) + ']', x + s * (24 + w), 46, 8.5, '#6c7a94', al, 700); }
    }
  }
  // the shared pot
  const cash = money(bank.cash), rp = String(bank.rp);
  ctx.font = '800 13px ' + FONT;
  const cw = ctx.measureText(cash).width, rw = ctx.measureText(rp).width; let bx0 = W / 2 - (cw + rw + 58) / 2;
  icon('coin', bx0 + 6, 46, 0.62, CASH_COL); txt(cash, bx0 + 16, 46.5, 13, CASH_COL, 'left', 800);
  icon('flask', bx0 + cw + 38, 46, 0.62, RP_COL); txt(rp, bx0 + cw + 48, 46.5, 13, RP_COL, 'left', 800);
  txt('LEVEL ' + wave + ' / ' + MAX_LEVEL, W / 2 - 8, 13, 13, '#dfe7f5', 'right', 800);
  for (let k = 0; k < core.max; k++) {
    ctx.save(); ctx.translate(W / 2 + 10 + k * (core.max > 5 ? 12.5 : 15), 13);
    ctx.fillStyle = k < core.hp ? ['#ff6b6b', '#ffd84d', '#6dffb0'][Math.min(2, Math.max(0, core.hp - 1))] : '#263147'; hex(6); ctx.fill(); ctx.restore();
  }
  if (core.shield > 0) { ctx.save(); ctx.translate(W / 2 + 10 + core.max * (core.max > 5 ? 12.5 : 15), 13); ctx.strokeStyle = '#7db8ff'; ctx.lineWidth = 2; hex(5.5); ctx.stroke(); ctx.restore(); }
  if (boss && !boss.dead) {
    // on boss levels the boss health bar takes the place of the enemy counter
    const bw = 190, bx = W / 2 - bw / 2, k = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = '#263147'; rr(bx, 25, bw, 7, 3); ctx.fill();
    ctx.fillStyle = k < 0.5 ? '#ff5a3c' : '#d63c5e'; rr(bx, 25, Math.max(4, bw * k), 7, 3); ctx.fill();
    txt('BOSS', bx - 8, 29, 9, '#ffc0cc', 'right', 800);
    if (muted) txt('MUTED', bx + bw + 8, 29, 7, '#55627c', 'left', 700);
    return;
  }
  // how the enemy's doing: a little health bar for each base (dark once it's gone), and the tanks they have left
  const n = bases.length, bw = 26, tl = tanksLeft() + ' TANKS LEFT';
  ctx.font = '800 9.5px ' + FONT; const tw = ctx.measureText(tl).width, x0 = W / 2 - (n * (bw + 5) + 6 + tw) / 2;
  bases.forEach((b, i) => {
    const x = x0 + i * (bw + 5), k = Math.max(0, b.hp / b.max), hot = b.alarmT > 0 && Math.floor(time * 6) % 2;
    ctx.fillStyle = '#263147'; rr(x, 25, bw, 8, 2.5); ctx.fill();
    if (!b.dead) { ctx.fillStyle = hot ? '#ffffff' : '#ff5a4a'; rr(x, 25, Math.max(3, bw * k), 8, 2.5); ctx.fill(); }
    else { ctx.strokeStyle = '#6dffb0'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + bw / 2 - 4, 29); ctx.lineTo(x + bw / 2 - 1, 32); ctx.lineTo(x + bw / 2 + 5, 26); ctx.stroke(); }
  });
  txt(tl, x0 + n * (bw + 5) + 6, 29.5, 9.5, '#ffb1a0', 'left', 800);
  if (muted || !musicOn) txt(muted ? 'MUTED' : 'MUSIC OFF', x0 + n * (bw + 5) + 14 + tw, 29.5, 7.5, '#55627c', 'left', 700);
}
function lobbyBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c1424'); g.addColorStop(1, '#131f38');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 16; y < H; y += 32) for (let x = 16; x < W; x += 32) ctx.fillRect(x - 1, y - 1, 2, 2);
}
function padFireLabel() { return padMap.custom ? padMap.fire.map(padLabel).join(', ') || '—' : 'A, X or right trigger'; }
function padBombLabel() { return padMap.bomb.map(padLabel).join(', ') || '—'; }
function padKitLabel() { return padMap.kit.map(padLabel).join(', ') || '—'; }
function padSwapLabel() { return padMap.swap.map(padLabel).join(', ') || '—'; }
function padOrderLabel() { return padMap.order.map(padLabel).join(', ') || '—'; }
function padPauseLabel() { return padMap.custom ? padMap.pause.map(padLabel).join(', ') || '—' : 'Start'; }
function drawLobby() {
  const tg = ctx.createLinearGradient(MW / 2 - 190, 0, MW / 2 + 190, 0); tg.addColorStop(0, '#ffd84d'); tg.addColorStop(1, '#6dffb0');
  ctx.font = '800 58px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = tg; ctx.fillText('TWIN TANKS', MW / 2, 92);
  txt('Two tanks. One base to defend. A whole map to take.', MW / 2, 134, 14, '#9fb3d1', 'center', 600);
  for (let i = 0; i < 2; i++) {
    const x = i === 0 ? 62 : 354, y = 172, w = 256, h = 190, src = slots[i], pc = PCOL[i];
    ctx.fillStyle = 'rgba(8,13,24,0.75)'; rr(x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = src ? pc.col : '#273550'; ctx.lineWidth = 2; rr(x, y, w, h, 12); ctx.stroke();
    txt('PLAYER ' + (i + 1), x + w / 2, y + 28, 16, src ? pc.col : '#52617d', 'center', 800);
    ctx.save(); ctx.translate(x + w / 2, y + 84); ctx.scale(2.2, 2.2); ctx.globalAlpha = src ? 1 : 0.25;
    drawTank({ rx: 0, ry: 0, dir: 0, tread: src ? time * 2 : 0 }, pc); ctx.restore(); ctx.globalAlpha = 1;
    if (src) {
      txt('READY', x + w / 2, y + 138, 15, '#ffffff', 'center', 800);
      txt(srcName(src), x + w / 2, y + 162, 11, '#9fb3d1', 'center', 600);
    } else {
      txt(padsBlocked ? 'Press ' + keyLabel(KB[i].fire[0]) + ' to join' : 'Press any button on a controller', x + w / 2, y + 138, 12, '#c8d4e8', 'center', 700);
      if (padsBlocked) txt('and use ' + kbDirsLabel(i) + ' keys', x + w / 2, y + 160, 11, '#6c7a94', 'center', 600);
      else txt('or ' + keyLabel(KB[i].fire[0]) + ' to use ' + kbDirsLabel(i) + ' keys', x + w / 2, y + 160, 11, '#6c7a94', 'center', 600);
    }
  }
  const any = slots[0] || slots[1];
  if (state === 'countdown') {
    txt(String(Math.max(1, Math.ceil(cd))), MW / 2, 412, 56, '#ffffff', 'center', 800);
    if (saved && startAt === 0) txt('CONTINUING LEVEL ' + saved.level, MW / 2, 376, 12, '#6dffb0', 'center', 800);
    if (!(slots[0] && slots[1])) txt('second player can still join', MW / 2, 452, 11, '#9fb3d1', 'center', 600);
  } else if (any && saved) drawStartChoice();
  else if (any) {
    if (Math.floor(time * 2) % 2) txt('PRESS FIRE AGAIN TO START', MW / 2, 400, 18, '#ffffff', 'center', 800);
    txt(slots[0] && slots[1] ? 'Both players ready' : 'Playing solo? Start now, or wait for a second player to join', MW / 2, 428, 11, '#9fb3d1', 'center', 600);
  } else {
    const n = livePads();
    if (padsBlocked) txt('Controllers are blocked in this preview. Open the game in Chrome to use them.', MW / 2, 404, 13, '#ffd84d', 'center', 700);
    else txt(n ? n + ' controller' + (n > 1 ? 's' : '') + ' detected' : 'No controllers seen yet: press a button on each one to wake it', MW / 2, 404, 13, n ? '#6dffb0' : '#ffd84d', 'center', 700);
    if (saved) txt('SAVED GAME AT LEVEL ' + saved.level, MW / 2, 430, 12, '#6dffb0', 'center', 800);
  }
  txt('MOVE  D-pad / left stick      FIRE  ' + padFireLabel() + '      BOMB  ' + padBombLabel() + '  (keys: ' + [0, 1].map(i => KB[i].bomb.map(keyLabel).join(', ') || '—').join('  ') + ')      PAUSE  ' + padPauseLabel(), MW / 2, 462, 10, '#6c7a94', 'center', 700);
  txt('USE KIT  ' + padKitLabel() + '  (keys: ' + [0, 1].map(i => KB[i].kit.map(keyLabel).join(', ') || '—').join(' / ') + ')      SWITCH KIT  ' + padSwapLabel() + '  (keys: ' + [0, 1].map(i => KB[i].swap.map(keyLabel).join(', ') || '—').join(' / ') + ')      AI ORDERS  ' + padOrderLabel() + '  (keys: ' + [0, 1].map(i => KB[i].order.map(keyLabel).join(', ') || '—').join(' / ') + ')', MW / 2, 479, 10, '#6c7a94', 'center', 700);
  txt('C or Select  change controls      F  fullscreen      M  music / mute      Esc  ' + (slots[0] || slots[1] ? 'reset players' : 'change game') + (best ? '      BEST  ' + best : ''), MW / 2, 496, 10, '#6c7a94', 'center', 700);
  if (ac && ac.state !== 'running' && !muted) txt('click or press any key once to switch sound on', MW / 2, 516, 9, '#ffd84d', 'center', 600);
}
// what each cell of the controls screen shows
function ctlValue(col, row) {
  if (col < 2) return row < 4 ? keyLabel(KB[col].dirs[row]) : row < PAUSE_ROW ? KB[col][KB_BTNS[row - 4]].map(keyLabel).join(', ') || '—' : 'P, Esc';
  if (!padMap.custom) return row < 4 ? 'D-pad / stick' : ['A X RB RT', 'B', 'LT', 'LB', 'Y', 'Start, Select'][row - 4];
  const l = (row < 4 ? padMap.dirs[row] : row < PAUSE_ROW ? padMap[KB_BTNS[row - 4]] : padMap.pause).map(padLabel).join(', ');
  return row < 4 ? (l ? l + ' / stick' : 'stick') : l || '—';
}
function drawControls() {
  txt('CONTROLS', MW / 2, 54, 30, '#ffffff', 'center', 800);
  txt('Choose with arrows / D-pad.   Change with Enter / fire.   Done: Esc / Start.', MW / 2, 82, 11, '#9fb3d1', 'center', 600);
  const heads = [['KEYBOARD  P1', PCOL[0].col], ['KEYBOARD  P2', PCOL[1].col], ['CONTROLLERS', '#6dffb0']], cw = 200, x0 = 18, gapX = 218;
  for (let col = 0; col < 3; col++) {
    const x = x0 + col * gapX;
    txt(heads[col][0], x + cw / 2, 112, 12, heads[col][1], 'center', 800);
    for (let row = 0; row < DONE_ROW; row++) {
      const y = 124 + row * 27.5, sel = ctl.col === col && ctl.row === row, usable = ctlUsable(col, row), waiting = sel && ctl.wait;
      ctx.globalAlpha = usable ? 1 : 0.45;
      ctx.fillStyle = sel ? '#1a2742' : '#0f1829'; rr(x, y, cw, 23.5, 7); ctx.fill();
      ctx.strokeStyle = waiting ? (Math.floor(time * 4) % 2 ? '#ffffff' : heads[col][1]) : sel ? heads[col][1] : '#273550'; ctx.lineWidth = sel ? 2.5 : 1.2; rr(x, y, cw, 23.5, 7); ctx.stroke();
      txt(CTL_ROWS[row], x + 12, y + 12.5, 10, '#9fb3d1', 'left', 800);
      txt(waiting ? (col < 2 ? 'press a key…' : 'press a button…') : ctlValue(col, row), x + cw - 12, y + 12.5, waiting ? 11 : 12, waiting ? '#ffffff' : '#dfe7f5', 'right', 700);
      ctx.globalAlpha = 1;
    }
  }
  const by = 124 + DONE_ROW * 27.5 + 4;
  for (const [x, w, label, on] of [[x0, cw + gapX, 'RESET TO DEFAULTS', ctl.row === DONE_ROW && ctl.col < 2], [x0 + 2 * gapX, cw, 'DONE', ctl.row === DONE_ROW && ctl.col === 2]]) {
    ctx.fillStyle = on ? '#1a2742' : '#0f1829'; rr(x, by, w, 30, 7); ctx.fill();
    ctx.strokeStyle = on ? '#ffffff' : '#273550'; ctx.lineWidth = on ? 2.5 : 1.2; rr(x, by, w, 30, 7); ctx.stroke();
    txt(label, x + w / 2, by + 15, 12, on ? '#ffffff' : '#9fb3d1', 'center', 800);
  }
  const w = ctl.wait;
  const msg = w ? (ctl.col < 2 ? 'Press the new key for P' + (ctl.col + 1) + ' ' + CTL_ROWS[ctl.row] : 'Press the new button for ' + CTL_ROWS[ctl.row] + ' on any controller') + '     Esc cancels  (' + Math.ceil(w.t) + 's)' : ctl.msg;
  if (msg) txt(msg, MW / 2, 446, 13, w ? '#ffd84d' : '#6dffb0', 'center', 700);
  txt('A key or button already in use is swapped over, so nothing is left without a control.', MW / 2, 472, 10, '#6c7a94', 'center', 600);
  txt('Controller settings apply to every controller. The left stick always steers.   P, Esc, M, F and C stay fixed.', MW / 2, 488, 10, '#6c7a94', 'center', 600);
  const n = livePads();
  if (padsBlocked) txt('Controllers are blocked in this preview. Open the game in Chrome to use them.', MW / 2, 510, 10, '#ffd84d', 'center', 700);
  else txt(n ? n + ' controller' + (n > 1 ? 's' : '') + ' connected' : 'No controller seen yet: press a button on it to wake it', MW / 2, 510, 10, n ? '#6dffb0' : '#ffd84d', 'center', 700);
}
// Menus are laid out in a box MW by MH: this draws one scaled up to the full height of the canvas, or, with
// `under`, to just the part below the HUD
function menuBox(fn, under) {
  const k = under ? VH / (MH - HUD) : H / MH;
  ctx.save(); ctx.translate((W - MW * k) / 2, under ? HUD * (1 - k) : 0); ctx.scale(k, k); fn(); ctx.restore();
}
function dim(a) { ctx.fillStyle = 'rgba(7,11,20,' + a + ')'; ctx.fillRect(0, HUD, W, VH); }
function drawGameOver() {
  txt(won ? 'CAMPAIGN COMPLETE' : 'GAME OVER', MW / 2, 190, won ? 40 : 46, won ? '#6dffb0' : '#ff6b6b', 'center', 800);
  txt(won ? overWhy : overWhy + '  ·  level ' + wave + ' of ' + MAX_LEVEL, MW / 2, 232, 13, '#c8d4e8', 'center', 700);
  let total = 0, y = 276;
  for (const p of players) if (p) { total += p.score; txt('PLAYER ' + (p.idx + 1) + '    ' + p.score, MW / 2, y, 16, PCOL[p.idx].col, 'center', 800); y += 28; }
  txt('TEAM  ' + total + (total >= best && total > 0 ? '   NEW BEST' : '   ·   best ' + best), MW / 2, y + 8, 14, '#ffffff', 'center', 800);
  if (combo.best > 2) txt('BEST COMBO  ' + combo.best + ' in a row', MW / 2, y + 30, 11, '#ff9de0', 'center', 700);
  if (!won && thisRun && saved) txt('You can try level ' + saved.level + ' again, with everything you\'ve bought' + (eased ? '. The enemy will have ' + (eased > 1 ? 'two fewer upgrades' : 'one upgrade less') : ''), MW / 2, y + 84, 12, '#6dffb0', 'center', 700);
  if (overT > 1.5 && Math.floor(time * 2) % 2) txt('PRESS FIRE TO CONTINUE', MW / 2, y + 60, 15, '#ffffff', 'center', 800);
}
function render() {
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.fillStyle = '#0d1524'; ctx.fillRect(0, 0, W, H);
  if (state === 'controls' || state === 'lobby' || state === 'countdown') { lobbyBackdrop(); menuBox(state === 'controls' ? drawControls : drawLobby); return; }
  const shop = state === 'upgrade' || (state === 'paused' && prevState === 'upgrade');
  ctx.save(); ctx.beginPath(); ctx.rect(0, HUD, W, VH); ctx.clip(); ctx.translate(0, HUD);
  if (shop) { ctx.fillStyle = '#0a101d'; ctx.fillRect(0, 0, W, VH); }
  else { ctx.save(); if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); drawField(); ctx.restore(); drawOverlay(); }
  ctx.restore();
  drawHUD();
  if (shop) menuBox(drawUpgrades, true);
  if (state === 'paused') { dim(0.84); menuBox(drawPause, true); if (!shop) drawPauseMap(); }
  else if (state === 'gameover') { dim(Math.min(0.8, overT * 0.8)); if (overT > 0.6) menuBox(drawGameOver, true); }
}

// The HUD and full screens (lobby, controls, upgrade picks, pause, game over), and render(),
// which decides what to draw each frame.
'use strict';

function drawUpgrades() {
  ctx.fillStyle = 'rgba(7,11,20,0.88)'; ctx.fillRect(0, HUD, W, PH);
  txt('LEVEL ' + wave + ' CLEARED', W / 2, 74, 26, '#ffffff', 'center', 800);
  txt('Pick a permanent upgrade      up / down to browse, fire to lock in      ' + Math.max(0, Math.ceil(upT)) + 's', W / 2, 100, 11, '#9fb3d1', 'center', 600);
  const list = players.filter(Boolean), cw = 300;
  for (const p of list) {
    const x = list.length === 1 ? (W - cw) / 2 : (p.idx === 0 ? 24 : W - 24 - cw), pc = PCOL[p.idx];
    txt('PLAYER ' + (p.idx + 1), x + cw / 2, 128, 14, pc.col, 'center', 800);
    if (p.frozen) txt('FROZEN', x + cw - 4, 128, 10, '#9fe8ff', 'right', 800);
    (p.choices || []).forEach((k, i) => {
      const u = UPG[k], y = 146 + i * 80, sel = i === p.sel, lvl = upLevel(p, k);
      ctx.globalAlpha = p.picked && !sel ? 0.25 : 1;
      ctx.fillStyle = sel ? '#1a2742' : '#0f1829'; rr(x, y, cw, 70, 10); ctx.fill();
      ctx.strokeStyle = sel ? pc.col : '#273550'; ctx.lineWidth = sel ? 3 : 1.5; rr(x, y, cw, 70, 10); ctx.stroke();
      txt(u.name, x + 16, y + 24, 15, u.col, 'left', 800);
      txt(u.desc, x + 16, y + 48, 11, '#c8d4e8', 'left', 600);
      if (k === 'spare') txt('x' + p.lives, x + cw - 16, y + 24, 12, '#9fb3d1', 'right', 700);
      else if (u.filler) txt('REPEATABLE', x + cw - 16, y + 24, 9, '#9fb3d1', 'right', 700);
      else for (let j = 0; j < u.max; j++) { ctx.fillStyle = j < lvl ? u.col : '#2b3850'; rr(x + cw - 16 - (u.max - j) * 13, y + 19, 9, 9, 2); ctx.fill(); }
      if (p.picked && sel) txt('LOCKED IN', x + cw - 16, y + 48, 10, pc.col, 'right', 800);
      ctx.globalAlpha = 1;
    });
    const owned = Object.keys(UPG).filter(k => !UPG[k].team && !UPG[k].filler && k !== 'spare' && p.up[k] > 0).map(k => UPG[k].short + ' ' + p.up[k]);
    for (let i = 0; i < owned.length; i += 4) txt(owned.slice(i, i + 4).join('    '), x + cw / 2, 398 + (i / 4) * 13, 8.5, '#6c7a94', 'center', 700);
  }
  const team = Object.keys(UPG).filter(k => UPG[k].team && teamUp[k] > 0).map(k => UPG[k].name + ' ' + teamUp[k]);
  if (team.length) txt('TEAM    ' + team.join('    '), W / 2, 478, 8.5, '#5f9c86', 'center', 700);
  const nb = BOSSES[wave + 1];
  txt('NEXT: LEVEL ' + (wave + 1) + ' OF ' + MAX_LEVEL + (nb ? '   ' + nb.next : ''), W / 2, 500, 10, nb ? '#ffc0cc' : '#6c7a94', 'center', 700);
}

function drawHUD() {
  ctx.fillStyle = '#080d18'; ctx.fillRect(0, 0, W, HUD);
  ctx.fillStyle = '#1c2942'; ctx.fillRect(0, HUD - 1, W, 1);
  for (let i = 0; i < 2; i++) {
    const p = players[i], left = i === 0, x = left ? 12 : W - 12, al = left ? 'left' : 'right', s = left ? 1 : -1;
    if (!p) { txt(left ? 'P1' : 'P2', x, 13, 13, '#39465e', al, 800); txt('press a button to join', x, 28, 10, '#39465e', al, 600); continue; }
    txt('P' + (i + 1), x, 13, 14, PCOL[i].col, al, 800);
    for (let k = 0; k < Math.min(p.lives, 8); k++) { ctx.fillStyle = PCOL[i].col; rr(x + s * (30 + k * 11) - (left ? 0 : 8), 9, 8, 8, 2); ctx.fill(); }
    if (p.frozen) {
      const live = p.mark && p.mark.live, q = players[1 - i];
      const msg = !live ? 'FROZEN · rescue next level' : p.rescueT > 0 && q ? 'RESCUING ' + Math.floor(100 * Math.min(1, p.rescueT / rescueTime(q))) + '%' : 'FROZEN · P' + (2 - i) + ': drive to me';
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
    let tx = x + s * 56;
    for (const [label, col] of tags) { txt(label, tx, 29, 9, col, al, 800); tx += s * (ctx.measureText(label).width + 8); }
    if (slots[i] && !srcLive(slots[i])) txt('controller lost: press a button', x + s * 56, 29, 9, '#ff6b6b', al, 700);
  }
  txt('LEVEL ' + wave + ' / ' + MAX_LEVEL, W / 2 - 8, 13, 13, '#dfe7f5', 'right', 800);
  for (let k = 0; k < core.max; k++) {
    ctx.save(); ctx.translate(W / 2 + 10 + k * 15, 13);
    ctx.fillStyle = k < core.hp ? ['#ff6b6b', '#ffd84d', '#6dffb0'][Math.min(2, Math.max(0, core.hp - 1))] : '#263147'; hex(6); ctx.fill(); ctx.restore();
  }
  if (core.shield > 0) { ctx.save(); ctx.translate(W / 2 + 10 + core.max * 15, 13); ctx.strokeStyle = '#7db8ff'; ctx.lineWidth = 2; hex(5.5); ctx.stroke(); ctx.restore(); }
  if (boss && !boss.dead) {
    // on boss levels the boss health bar takes the place of the enemy counter
    const bw = 190, bx = W / 2 - bw / 2, k = Math.max(0, boss.hp / boss.maxHp);
    ctx.fillStyle = '#263147'; rr(bx, 25, bw, 7, 3); ctx.fill();
    ctx.fillStyle = k < 0.5 ? '#ff5a3c' : '#d63c5e'; rr(bx, 25, Math.max(4, bw * k), 7, 3); ctx.fill();
    txt('BOSS', bx - 8, 29, 9, '#ffc0cc', 'right', 800);
    if (muted) txt('MUTED', bx + bw + 8, 29, 7, '#55627c', 'left', 700);
    return;
  }
  const left = queue.length + pending.length + enemies.length, w = left * 7;
  for (let k = 0; k < left; k++) { ctx.fillStyle = k < enemies.length ? '#ffb1a0' : '#55627c'; ctx.fillRect(W / 2 - w / 2 + k * 7, 26, 5, 5); }
  if (muted) txt('MUTED', W / 2, 36, 7, '#55627c', 'center', 700);
}
function lobbyBackdrop() {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0c1424'); g.addColorStop(1, '#131f38');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(255,255,255,0.04)';
  for (let y = 16; y < H; y += 32) for (let x = 16; x < W; x += 32) ctx.fillRect(x - 1, y - 1, 2, 2);
}
function padFireLabel() { return padMap.custom ? padMap.fire.map(padLabel).join(', ') || '—' : 'A, B, X, Y or right trigger'; }
function padPauseLabel() { return padMap.custom ? padMap.pause.map(padLabel).join(', ') || '—' : 'Start'; }
function drawLobby() {
  lobbyBackdrop();
  const tg = ctx.createLinearGradient(W / 2 - 190, 0, W / 2 + 190, 0); tg.addColorStop(0, PCOL[0].col); tg.addColorStop(1, PCOL[1].col);
  ctx.font = '800 58px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = tg; ctx.fillText('TWIN TREADS', W / 2, 92);
  txt('Two tanks. One core. Fifty levels.', W / 2, 134, 14, '#9fb3d1', 'center', 600);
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
      txt('Press any button on a controller', x + w / 2, y + 138, 12, '#c8d4e8', 'center', 700);
      txt('or ' + keyLabel(KB[i].fire[0]) + ' to use ' + kbDirsLabel(i) + ' keys', x + w / 2, y + 160, 11, '#6c7a94', 'center', 600);
    }
  }
  const any = slots[0] || slots[1];
  if (state === 'countdown') {
    txt(String(Math.max(1, Math.ceil(cd))), W / 2, 412, 56, '#ffffff', 'center', 800);
    if (!(slots[0] && slots[1])) txt('second player can still join', W / 2, 452, 11, '#9fb3d1', 'center', 600);
  } else if (any) {
    if (Math.floor(time * 2) % 2) txt('PRESS FIRE AGAIN TO START', W / 2, 400, 18, '#ffffff', 'center', 800);
    txt(slots[0] && slots[1] ? 'Both players ready' : 'Playing solo? Start now, or wait for a second player to join', W / 2, 428, 11, '#9fb3d1', 'center', 600);
  } else {
    const n = livePads();
    txt(n ? n + ' controller' + (n > 1 ? 's' : '') + ' detected' : 'No controllers seen yet: press a button on each one to wake it', W / 2, 404, 13, n ? '#6dffb0' : '#ffd84d', 'center', 700);
  }
  txt('MOVE  D-pad / left stick      FIRE  ' + padFireLabel() + '      PAUSE  ' + padPauseLabel(), W / 2, 474, 10, '#6c7a94', 'center', 700);
  txt('C or Select  change controls      F  fullscreen      M  mute      Esc  reset players' + (best ? '      BEST  ' + best : ''), W / 2, 492, 10, '#6c7a94', 'center', 700);
  if (ac && ac.state !== 'running' && !muted) txt('click or press any key once to switch sound on', W / 2, 510, 9, '#ffd84d', 'center', 600);
}
// what each cell of the controls screen shows
function ctlValue(col, row) {
  if (col < 2) return row < 4 ? keyLabel(KB[col].dirs[row]) : row === 4 ? KB[col].fire.map(keyLabel).join(', ') || '—' : 'P, Esc';
  if (!padMap.custom) return row < 4 ? 'D-pad / stick' : row === 4 ? 'A B X Y RB RT' : 'Start, Select';
  const l = (row < 4 ? padMap.dirs[row] : row === 4 ? padMap.fire : padMap.pause).map(padLabel).join(', ');
  return row < 4 ? (l ? l + ' / stick' : 'stick') : l || '—';
}
function drawControls() {
  lobbyBackdrop();
  txt('CONTROLS', W / 2, 54, 30, '#ffffff', 'center', 800);
  txt('Choose with arrows / D-pad.   Change with Enter / fire.   Done: Esc / Start.', W / 2, 82, 11, '#9fb3d1', 'center', 600);
  const heads = [['KEYBOARD  P1', PCOL[0].col], ['KEYBOARD  P2', PCOL[1].col], ['CONTROLLERS', '#6dffb0']], cw = 200, x0 = 18, gapX = 218;
  for (let col = 0; col < 3; col++) {
    const x = x0 + col * gapX;
    txt(heads[col][0], x + cw / 2, 112, 12, heads[col][1], 'center', 800);
    for (let row = 0; row < 6; row++) {
      const y = 128 + row * 38, sel = ctl.col === col && ctl.row === row, usable = ctlUsable(col, row), waiting = sel && ctl.wait;
      ctx.globalAlpha = usable ? 1 : 0.45;
      ctx.fillStyle = sel ? '#1a2742' : '#0f1829'; rr(x, y, cw, 30, 7); ctx.fill();
      ctx.strokeStyle = waiting ? (Math.floor(time * 4) % 2 ? '#ffffff' : heads[col][1]) : sel ? heads[col][1] : '#273550'; ctx.lineWidth = sel ? 2.5 : 1.2; rr(x, y, cw, 30, 7); ctx.stroke();
      txt(CTL_ROWS[row], x + 12, y + 15, 10, '#9fb3d1', 'left', 800);
      txt(waiting ? (col < 2 ? 'press a key…' : 'press a button…') : ctlValue(col, row), x + cw - 12, y + 15, waiting ? 11 : 12, waiting ? '#ffffff' : '#dfe7f5', 'right', 700);
      ctx.globalAlpha = 1;
    }
  }
  const by = 128 + 6 * 38 + 6;
  for (const [x, w, label, on] of [[x0, cw + gapX, 'RESET TO DEFAULTS', ctl.row === 6 && ctl.col < 2], [x0 + 2 * gapX, cw, 'DONE', ctl.row === 6 && ctl.col === 2]]) {
    ctx.fillStyle = on ? '#1a2742' : '#0f1829'; rr(x, by, w, 30, 7); ctx.fill();
    ctx.strokeStyle = on ? '#ffffff' : '#273550'; ctx.lineWidth = on ? 2.5 : 1.2; rr(x, by, w, 30, 7); ctx.stroke();
    txt(label, x + w / 2, by + 15, 12, on ? '#ffffff' : '#9fb3d1', 'center', 800);
  }
  const w = ctl.wait;
  const msg = w ? (ctl.col < 2 ? 'Press the new key for P' + (ctl.col + 1) + ' ' + CTL_ROWS[ctl.row] : 'Press the new button for ' + CTL_ROWS[ctl.row] + ' on any controller') + '     Esc cancels  (' + Math.ceil(w.t) + 's)' : ctl.msg;
  if (msg) txt(msg, W / 2, 420, 13, w ? '#ffd84d' : '#6dffb0', 'center', 700);
  txt('A key or button already in use is swapped over, so nothing is left without a control.', W / 2, 452, 10, '#6c7a94', 'center', 600);
  txt('Controller settings apply to every controller. The left stick always steers.   P, Esc, M, F and C stay fixed.', W / 2, 470, 10, '#6c7a94', 'center', 600);
  const n = livePads();
  txt(n ? n + ' controller' + (n > 1 ? 's' : '') + ' connected' : 'No controller seen yet: press a button on it to wake it', W / 2, 496, 10, n ? '#6dffb0' : '#ffd84d', 'center', 700);
}
function render() {
  ctx.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0);
  ctx.fillStyle = '#0d1524'; ctx.fillRect(0, 0, W, H);
  if (state === 'controls') { drawControls(); return; }
  if (state === 'lobby' || state === 'countdown') { drawLobby(); return; }
  ctx.save(); ctx.beginPath(); ctx.rect(0, HUD, W, PH); ctx.clip(); ctx.translate(0, HUD);
  if (shake > 0) ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  drawField();
  ctx.restore();
  drawHUD();
  if (state === 'upgrade') drawUpgrades();
  else if (state === 'paused') {
    ctx.fillStyle = 'rgba(7,11,20,0.72)'; ctx.fillRect(0, HUD, W, PH);
    txt('PAUSED', W / 2, H / 2 - 6, 40, '#ffffff', 'center', 800);
    txt('Start, P or fire to resume', W / 2, H / 2 + 30, 13, '#9fb3d1', 'center', 600);
    txt('C or Select: change controls', W / 2, H / 2 + 52, 11, '#6c7a94', 'center', 600);
  } else if (state === 'gameover') {
    const a = Math.min(0.8, overT * 0.8);
    ctx.fillStyle = 'rgba(7,11,20,' + a + ')'; ctx.fillRect(0, HUD, W, PH);
    if (overT > 0.6) {
      txt(won ? 'CAMPAIGN COMPLETE' : 'GAME OVER', W / 2, 190, won ? 40 : 46, won ? '#6dffb0' : '#ff6b6b', 'center', 800);
      txt(won ? overWhy : overWhy + '  ·  level ' + wave + ' of ' + MAX_LEVEL, W / 2, 232, 13, '#c8d4e8', 'center', 700);
      let total = 0, y = 276;
      for (const p of players) if (p) { total += p.score; txt('PLAYER ' + (p.idx + 1) + '    ' + p.score, W / 2, y, 16, PCOL[p.idx].col, 'center', 800); y += 28; }
      txt('TEAM  ' + total + (total >= best && total > 0 ? '   NEW BEST' : '   ·   best ' + best), W / 2, y + 8, 14, '#ffffff', 'center', 800);
      if (overT > 1.5 && Math.floor(time * 2) % 2) txt('PRESS FIRE TO CONTINUE', W / 2, y + 56, 15, '#ffffff', 'center', 800);
    }
  }
}

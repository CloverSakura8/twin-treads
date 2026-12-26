// The pause menu: resume, restart, controls, quit, or go and play the other game. Any controller or keyboard that's playing can use it.
// Restarting or leaving in the middle of a level loses that level, so they ask for a second press.
'use strict';

const PAUSE_ITEMS = [
  { name: 'RESUME', note: 'Back to the game' },
  { name: 'RESTART GAME', note: 'Start again from level 1, with nothing bought', sure: 'Give up this run and start again? Press again' },
  { name: 'CONTROLS', note: 'See or change the buttons' },
  { name: 'QUIT TO START', get note() { return leaveNote(false); }, get sure() { return leaveNote(true); } },
  { name: 'CHANGE GAME', get note() { return leaveNote(false); }, get sure() { return leaveNote(true); } },
];
function leaveGame() { location.href = 'index.html'; }      // the page with both games on it
let pauseMenu = { at: 0, sure: false };
function openPause() { prevState = state; state = 'paused'; pauseMenu = { at: 0, sure: false }; sfx.tick(); }
function keepBest() {
  const total = players.reduce((a, p) => a + (p ? p.score : 0), 0);
  if (total > best) { best = total; try { localStorage.setItem('twinTreadsBest', best); } catch (e) {} }
}
function updatePause() {
  handleJoins();
  if (consumed.size) return;      // that press was somebody joining
  if (wantsControls()) { openControls(); return; }      // C or Select is a shortcut, as on the start screen
  const m = menuInput(), M = pauseMenu;
  if (pressed.has('KeyP') || m.back) { state = prevState; return; }
  if (m.dir === 0 || m.dir === 2) { M.at = (M.at + (m.dir === 0 ? PAUSE_ITEMS.length - 1 : 1)) % PAUSE_ITEMS.length; M.sure = false; sfx.tick(); return; }
  if (!m.ok) return;
  const it = PAUSE_ITEMS[M.at];
  if (it.sure && !M.sure) { M.sure = true; sfx.nope(); return; }
  if (M.at === 0) state = prevState;
  else if (M.at === 1) { keepBest(); sfx.join(); newGame(); state = 'playing'; }
  else if (M.at === 2) openControls();
  else if (M.at === 3) { keepBest(); sfx.tick(); state = 'lobby'; }
  else { keepBest(); leaveGame(); }
}
function drawPause() {
  ctx.fillStyle = 'rgba(7,11,20,0.84)'; ctx.fillRect(0, HUD, W, PH);
  txt('PAUSED', W / 2, 136, 40, '#ffffff', 'center', 800);
  PAUSE_ITEMS.forEach((it, i) => {
    const w = 290, h = 36, x = (W - w) / 2, y = 174 + i * 42.5, on = i === pauseMenu.at, sure = on && pauseMenu.sure, col = sure ? '#ff8a7a' : on ? '#6dffb0' : '#273550';
    ctx.fillStyle = sure ? '#3a1820' : on ? '#17334a' : '#0f1829'; rr(x, y, w, h, 9); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = on ? 2.6 : 1.3; rr(x, y, w, h, 9); ctx.stroke();
    txt(sure ? 'ARE YOU SURE?' : it.name, W / 2, y + h / 2 + 0.5, 15, sure ? '#ffb3a8' : on ? '#ffffff' : '#9fb3d1', 'center', 800);
  });
  const it = PAUSE_ITEMS[pauseMenu.at];
  txt(pauseMenu.sure ? it.sure : it.note, W / 2, 404, 13, pauseMenu.sure ? '#ff8a7a' : '#c8d4e8', 'center', 700);
  txt('Up and down to choose, fire to pick. Start or P goes back to the game.', W / 2, 427, 11, '#6c7a94', 'center', 600);
  players.filter(Boolean).forEach((p, i) => { const s = slots[p.idx]; txt('P' + (p.idx + 1) + '    fire  ' + buttonFor(s, 'fire') + '      bomb  ' + buttonFor(s, 'bomb') + '      use kit  ' + kitButton(s) + '      switch kit  ' + swapButton(s), W / 2, 464 + i * 20, 11, PCOL[p.idx].col, 'center', 700); });
}

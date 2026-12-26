// Keyboard and controller input, joining players to slots, rumble, and the controls screen
// where the keyboard keys and controller buttons can be changed (saved in localStorage).
'use strict';

// dirs: up, right, down, left. Both keyboard layouts can be changed on the controls screen.
const KB_DEFAULT = [
  { dirs: ['KeyW', 'KeyD', 'KeyS', 'KeyA'], fire: ['Space'], bomb: ['KeyB'], kit: ['KeyE'], swap: ['KeyQ'], order: ['KeyR'] },
  { dirs: ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'], fire: ['Enter', 'Slash'], bomb: ['Comma'], kit: ['ShiftRight'], swap: ['Period'], order: ['Semicolon'] },
];
// Controller buttons, by standard-layout number. Until the player changes one (custom: true) the original
// handling is used, which also covers controllers without the standard layout.
const PAD_DEFAULT = { dirs: [[12], [15], [13], [14]], fire: [0, 2, 5, 7], bomb: [1], kit: [6], swap: [4], order: [3], pause: [9, 8], custom: false };
const FIXED_KEYS = ['Escape', 'KeyP', 'KeyM', 'KeyF', 'KeyC'];      // pause, mute, fullscreen, controls: can't be rebound
const KB_BTNS = ['fire', 'bomb', 'kit', 'swap', 'order'];
// Nintendo prints A and B, and X and Y, the other way round, so until someone changes the buttons, A fires, B bombs and Y gives orders by what's printed on them
const isNintendo = id => /057e|nintendo|pro controller|joy-con/i.test(id || '');
const padFire = st => (isNintendo(st.id) ? [1, 3, 5, 7] : PAD_DEFAULT.fire), padBomb = st => (isNintendo(st.id) ? [0] : PAD_DEFAULT.bomb), padOrder = st => (isNintendo(st.id) ? [2] : PAD_DEFAULT.order);
const clone = o => JSON.parse(JSON.stringify(o));
const KB = clone(KB_DEFAULT);
let padMap = clone(PAD_DEFAULT);
function validControls(s) {
  const strs = a => Array.isArray(a) && a.every(v => typeof v === 'string'), ints = a => Array.isArray(a) && a.every(v => Number.isInteger(v) && v >= 0);
  return s && Array.isArray(s.kb) && s.kb.length === 2 && s.kb.every(k => k && strs(k.dirs) && k.dirs.length === 4 && strs(k.fire)) &&
         s.pad && Array.isArray(s.pad.dirs) && s.pad.dirs.length === 4 && s.pad.dirs.every(ints) && ints(s.pad.fire) && ints(s.pad.pause);
}
// Controls saved before the newer buttons existed get the default ones, unless the player already uses them for something else.
// (Y used to be one of the fire buttons. If fire has others, it moves to AI orders.)
function addKitButtons(s) {
  const taken = s.kb.flatMap(k => [...k.dirs, ...KB_BTNS.flatMap(b => Array.isArray(k[b]) ? k[b] : [])]);
  s.kb.forEach((k, i) => { for (const b of ['bomb', 'kit', 'swap', 'order']) if (!Array.isArray(k[b])) k[b] = KB_DEFAULT[i][b].filter(c => !taken.includes(c)); });
  if (!Array.isArray(s.pad.order) && s.pad.fire.length > 1) s.pad.fire = s.pad.fire.filter(v => v !== 3);
  const used = [...s.pad.dirs.flat(), ...s.pad.fire, ...s.pad.pause];
  for (const b of ['bomb', 'kit', 'swap', 'order']) if (!Array.isArray(s.pad[b])) s.pad[b] = PAD_DEFAULT[b].filter(v => !used.includes(v));
}
// The first time, anyone who changed their controls in Twin Treads starts with the same ones here.
try {
  const s = JSON.parse(localStorage.getItem('twinTanksControls') || localStorage.getItem('twinTreadsControls') || 'null');
  if (validControls(s)) {
    addKitButtons(s);
    s.kb.forEach((k, i) => { KB[i].dirs = k.dirs; for (const b of KB_BTNS) KB[i][b] = k[b]; });
    if (s.pad.custom) padMap = { dirs: s.pad.dirs, fire: s.pad.fire, bomb: s.pad.bomb, kit: s.pad.kit, swap: s.pad.swap, order: s.pad.order, pause: s.pad.pause, custom: true };
  }
} catch (e) {}
function saveControls() {
  try { localStorage.setItem('twinTanksControls', JSON.stringify({ kb: KB.map(k => ({ dirs: k.dirs, fire: k.fire, bomb: k.bomb, kit: k.kit, swap: k.swap, order: k.order })), pad: padMap })); } catch (e) {}
}

const held = new Set(), pressed = new Set(), kbStack = [[], []];
function boundKey(code) { return KB.some(k => k.dirs.includes(code) || KB_BTNS.some(b => k[b].includes(code))); }
addEventListener('keydown', e => {
  audio();
  if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Enter' || e.code === 'Slash' || boundKey(e.code)) e.preventDefault();
  if (e.repeat) return;
  held.add(e.code); pressed.add(e.code);
  KB.forEach((k, i) => {
    const d = k.dirs.indexOf(e.code);
    if (d >= 0) { const s = kbStack[i], j = s.indexOf(d); if (j >= 0) s.splice(j, 1); s.push(d); }
  });
  // M: everything on, then sound effects only, then silent
  if (e.code === 'KeyM') { if (muted) { muted = false; musicOn = true; } else if (musicOn) musicOn = false; else muted = true; }
  if (e.code === 'KeyF') {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
  }
});
addEventListener('keyup', e => {
  held.delete(e.code);
  KB.forEach((k, i) => {
    const d = k.dirs.indexOf(e.code);
    if (d >= 0) { const s = kbStack[i], j = s.indexOf(d); if (j >= 0) s.splice(j, 1); }
  });
});
addEventListener('blur', () => { held.clear(); kbStack[0].length = 0; kbStack[1].length = 0; });
addEventListener('pointerdown', audio);

const padState = {};
let padGen = 0;                        // goes up whenever the controller layout changes
const NEUTRAL = { dir: -1, fire: false, firePressed: false, bombPressed: false, kitPressed: false, swapPressed: false, orderPressed: false, startPressed: false, selectPressed: false, dirPressed: -1, rawPressed: [], live: false };
// Some pages that embed the game (a chat preview, say) aren't allowed to read controllers, and asking throws an
// error. The keyboard still works there, and the lobby says why the controllers don't.
let padsBlocked = false;
function readPads() {
  if (padsBlocked || !navigator.getGamepads) return [];
  try { return navigator.getGamepads(); } catch (e) { padsBlocked = true; return []; }
}
function pollPads() {
  const list = readPads();
  const seen = new Set(), m = padMap.custom ? padMap : null;
  for (const gp of list) {
    if (!gp || !gp.connected) continue;
    seen.add(gp.index);
    const st = padState[gp.index] || (padState[gp.index] = { dir: -1, fire: false, bomb: false, kit: false, swap: false, order: false, start: false, select: false, dHeld: [], cur: -1, raw: [], gen: padGen });
    const b = gp.buttons, std = gp.mapping === 'standard';
    const on = i => !!(b[i] && (b[i].pressed || b[i].value > 0.5));
    const dHeld = [];
    if (m) { for (let d = 0; d < 4; d++) if (m.dirs[d].some(on)) dHeld.push(d); }
    else if (std) { if (on(12)) dHeld.push(0); if (on(15)) dHeld.push(1); if (on(13)) dHeld.push(2); if (on(14)) dHeld.push(3); }
    let dir = -1;
    if (dHeld.length) {
      const fresh = dHeld.filter(d => !st.dHeld.includes(d));
      dir = fresh.length ? fresh[0] : (dHeld.includes(st.cur) ? st.cur : dHeld[0]);
      st.cur = dir;
    } else {
      st.cur = -1;
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0, mx = Math.abs(ax), my = Math.abs(ay);
      if (mx > 0.45 || my > 0.45) {
        const prevH = st.dir === 1 || st.dir === 3;
        const horiz = st.dir < 0 ? mx > my : (prevH ? mx + 0.15 > my : mx > my + 0.15);
        dir = horiz ? (ax > 0 ? 1 : 3) : (ay > 0 ? 2 : 0);
      }
    }
    st.dHeld = dHeld;
    st.id = gp.id;
    const fire = (m ? m.fire : std ? padFire(st) : [0, 2]).some(on), bomb = (m ? m.bomb : std ? padBomb(st) : [1]).some(on);
    const kit = m ? m.kit.some(on) : std ? on(6) : (on(5) || on(7)), swap = m ? m.swap.some(on) : std ? on(4) : (on(4) || on(6)), order = (m ? m.order : std ? padOrder(st) : [3]).some(on);
    const start = m ? m.pause.some(on) : on(9) || (std && on(8));
    const select = std && on(8) && !(m && m.fire.includes(8));      // Select/Back/View opens the controls screen from the lobby or pause
    const raw = Array.from(b, (_, i) => on(i));
    st.rawPressed = raw.map((v, i) => v && !st.raw[i]); st.raw = raw;
    // the layout just changed: buttons already held don't count as new presses (else the button
    // that was just bound would fire, confirm or go back on the very next frame)
    if (st.gen !== padGen) { st.gen = padGen; st.fire = fire; st.bomb = bomb; st.kit = kit; st.swap = swap; st.order = order; st.start = start; st.select = select; st.dir = dir; }
    st.bombPressed = bomb && !st.bomb; st.bomb = bomb; st.kitPressed = kit && !st.kit; st.swapPressed = swap && !st.swap; st.kit = kit; st.swap = swap; st.orderPressed = order && !st.order; st.order = order;
    st.firePressed = fire && !st.fire; st.startPressed = start && !st.start; st.selectPressed = select && !st.select;
    st.dirPressed = dir >= 0 && dir !== st.dir ? dir : -1;
    st.fire = fire; st.start = start; st.select = select; st.dir = dir; st.id = gp.id; st.gp = gp; st.live = true;
  }
  for (const k in padState) if (!seen.has(+k)) {
    const st = padState[k];
    st.live = false; st.dir = st.dirPressed = -1; st.fire = st.bomb = st.order = st.orderPressed = st.bombPressed = st.kit = st.swap = st.start = st.select = st.kitPressed = st.swapPressed = st.firePressed = st.startPressed = st.selectPressed = false;
    st.gp = null; st.raw = []; st.rawPressed = [];
  }
}
const slots = [null, null];            // input source id per player: 'pad:N' or 'kb:N'
const consumed = new Set();
function srcInput(src) {
  if (!src) return NEUTRAL;
  if (src[0] === 'p') { const st = padState[src.slice(4)]; return st && st.live ? st : NEUTRAL; }
  const i = +src.slice(3), k = KB[i], s = kbStack[i];
  return { dir: s.length ? s[s.length - 1] : -1, fire: k.fire.some(c => held.has(c)),
           firePressed: k.fire.some(c => pressed.has(c)), bombPressed: k.bomb.some(c => pressed.has(c)), kitPressed: k.kit.some(c => pressed.has(c)), swapPressed: k.swap.some(c => pressed.has(c)), orderPressed: k.order.some(c => pressed.has(c)), startPressed: false, live: true };
}
function srcLive(src) { return !!src && (src[0] === 'k' || !!(padState[src.slice(4)] && padState[src.slice(4)].live)); }
function srcName(src) {
  if (!src) return '';
  if (src[0] === 'k') return kbName(+src.slice(3));
  const st = padState[src.slice(4)];
  const id = st && st.id ? st.id.replace(/\s*\(.*\)\s*$/, '').trim() : 'Controller';
  return (id.length > 26 ? id.slice(0, 25) + '…' : id) || 'Controller';
}
// the button that uses the special kit, and the one that switches kit, for this player's input
// (Nintendo controllers print different names on the same buttons)
const NINTENDO = { 0: 'B', 1: 'A', 2: 'Y', 3: 'X', 4: 'L', 5: 'R', 6: 'ZL', 7: 'ZR', 8: '−', 9: '+' };
function buttonFor(src, what) {
  if (src && src[0] === 'k') return KB[+src.slice(3)][what].map(keyLabel)[0] || '—';
  const st = src && padState[src.slice(4)], nin = st && isNintendo(st.id), own = { fire: padFire, bomb: padBomb, order: padOrder }[what], b = !padMap.custom && st && own ? own(st)[0] : padMap[what][0];
  if (b === undefined) return '—';
  return nin && NINTENDO[b] ? NINTENDO[b] : padLabel(b);
}
function kitButton(src) { return buttonFor(src, 'kit'); }
function swapButton(src) { return buttonFor(src, 'swap'); }
function livePads() { return Object.keys(padState).filter(k => padState[k].live).length; }
function allSources() {
  const a = Object.keys(padState).filter(k => padState[k].live).map(k => 'pad:' + k);
  a.push('kb:0', 'kb:1');
  return a;
}
function handleJoins() {
  for (const src of allSources()) {
    if (slots.includes(src)) continue;
    const inp = srcInput(src);
    if (!(inp.firePressed || inp.startPressed || (src[0] === 'p' && inp.bombPressed))) continue;
    let i = slots.findIndex(s => s && !srcLive(s));   // take over a slot whose controller dropped out
    if (i < 0) i = slots.indexOf(null);
    if (i < 0) continue;
    slots[i] = src; consumed.add(src); sfx.join(); audio();
    if (inGame() && !players[i]) { players[i] = makePlayer(i); if (!claimTank(i, true)) bank.cash += START_CASH; spawnPlayer(players[i]); updateCamera(0, true); }
  }
}
function joinedPress() {
  return slots.some(s => { if (!s || consumed.has(s)) return false; const i = srcInput(s); return i.firePressed || i.startPressed; });
}
function pausePress() {
  if (pressed.has('KeyP') || pressed.has('Escape')) return true;
  return slots.some(s => s && !consumed.has(s) && srcInput(s).startPressed);
}
function rumble(p, strength, ms) {
  const src = slots[p.idx]; if (!src || src[0] !== 'p') return;
  const st = padState[src.slice(4)], gp = st && st.gp;
  try { if (gp && gp.vibrationActuator && gp.vibrationActuator.playEffect) gp.vibrationActuator.playEffect('dual-rumble', { duration: ms, strongMagnitude: strength, weakMagnitude: strength }); } catch (e) {}
}

// ---- names shown for keys and buttons ----
const KEY_NAMES = { ArrowUp: '↑', ArrowRight: '→', ArrowDown: '↓', ArrowLeft: '←', Space: 'Space', Enter: 'Enter', Slash: '/', Period: '.', Comma: ',',
  Semicolon: ';', Quote: "'", BracketLeft: '[', BracketRight: ']', Backslash: '\\', Minus: '-', Equal: '=', Backquote: '`', Tab: 'Tab',
  Backspace: 'Bksp', CapsLock: 'Caps', ShiftLeft: 'L-Shift', ShiftRight: 'R-Shift', ControlLeft: 'L-Ctrl', ControlRight: 'R-Ctrl',
  AltLeft: 'L-Alt', AltRight: 'R-Alt', MetaLeft: 'L-Cmd', MetaRight: 'R-Cmd', NumpadEnter: 'Num Enter' };
function keyLabel(code) {
  if (!code) return '—';
  if (KEY_NAMES[code]) return KEY_NAMES[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'Num ' + code.slice(6);
  return code;
}
const PAD_NAMES = ['A', 'B', 'X', 'Y', 'LB', 'RB', 'LT', 'RT', 'Select', 'Start', 'L-stick', 'R-stick', 'D↑', 'D↓', 'D←', 'D→', 'Home'];
function padLabel(b) { return PAD_NAMES[b] || 'Btn ' + b; }
// 'WASD', 'arrow' or the four keys in up-left-down-right order
function kbDirsLabel(i) {
  const d = KB[i].dirs.join();
  return d === KB_DEFAULT[0].dirs.join() ? 'WASD' : d === KB_DEFAULT[1].dirs.join() ? 'arrow' : [0, 3, 2, 1].map(j => keyLabel(KB[i].dirs[j])).join(' ');
}
function kbName(i) { const d = kbDirsLabel(i); return 'Keyboard: ' + (d === 'arrow' ? 'Arrows' : d) + ' + ' + keyLabel(KB[i].fire[0]); }

// ---- the controls screen ----
// Columns: keyboard P1, keyboard P2, controllers. Rows: up, right, down, left, fire, bomb, use kit, switch kit, AI orders, pause, then the buttons row.
const CTL_ROWS = ['UP', 'RIGHT', 'DOWN', 'LEFT', 'FIRE', 'BOMB', 'USE KIT', 'SWITCH KIT', 'AI ORDERS', 'PAUSE'], PAUSE_ROW = 9, DONE_ROW = 10;
let ctl = { col: 0, row: 0, wait: null, back: 'lobby', msg: '' };
function wantsControls() { return pressed.has('KeyC') || Object.keys(padState).some(k => padState[k].live && padState[k].selectPressed); }
function openControls() { ctl = { col: 0, row: 0, wait: null, back: state, msg: '' }; state = 'controls'; sfx.tick(); }
function ctlUsable(col, row) { return row !== PAUSE_ROW || col === 2; }     // keyboard pause is always P / Esc
// menu navigation: arrows, WASD, Enter, Space, Esc and every bound key, plus any controller's D-pad, stick, fire and Start
function menuInput() {
  const out = { dir: -1, ok: false, back: false }, keys = [['ArrowUp', 'KeyW'], ['ArrowRight', 'KeyD'], ['ArrowDown', 'KeyS'], ['ArrowLeft', 'KeyA']];
  for (let d = 0; d < 4; d++) if (keys[d].some(c => pressed.has(c)) || KB.some(k => pressed.has(k.dirs[d]))) out.dir = d;
  if (['Enter', 'Space', 'NumpadEnter'].some(c => pressed.has(c)) || KB.some(k => k.fire.some(c => pressed.has(c)))) out.ok = true;
  if (pressed.has('Escape') || pressed.has('Backspace')) out.back = true;
  for (const k in padState) {
    const st = padState[k];
    if (!st.live) continue;
    if (st.dirPressed >= 0) out.dir = st.dirPressed;
    if (st.firePressed) out.ok = true;
    if (st.startPressed || st.selectPressed) out.back = true;
  }
  return out;
}
// Put `val` as the only entry of list `target`. Any other list that had it loses it, or, if it was that
// list's only entry, gets target's old first entry instead (a swap), so no action is left with nothing.
function swapIn(lists, target, val) {
  const old = target.find(v => v !== val);
  for (const l of lists) {
    if (l === target) continue;
    const j = l.indexOf(val);
    if (j < 0) continue;
    if (l.length > 1 || old === undefined || l.includes(old)) l.splice(j, 1); else l[j] = old;
  }
  target.length = 0; target.push(val);
}
function bindKey(i, row, code) {
  // directions are single keys: wrap them in lists so swapIn can treat everything alike, then unwrap
  const lists = [];
  for (const k of KB) { k.dirs.forEach((c, d) => lists.push({ k, d, l: c ? [c] : [] })); for (const b of KB_BTNS) lists.push({ k, btn: b, l: k[b] }); }
  const target = lists.find(e => e.k === KB[i] && (row >= 4 ? e.btn === KB_BTNS[row - 4] : e.d === row));
  swapIn(lists.map(e => e.l), target.l, code);
  for (const e of lists) if (!e.btn) e.k.dirs[e.d] = e.l[0];
  kbStack[0].length = kbStack[1].length = 0; held.clear();
  saveControls();
}
function bindPad(row, btn) {
  if (!padMap.custom) padMap = { ...clone(PAD_DEFAULT), custom: true };
  const lists = [...padMap.dirs, padMap.fire, padMap.bomb, padMap.kit, padMap.swap, padMap.order, padMap.pause];      // same order as CTL_ROWS
  swapIn(lists, lists[row], btn);
  padGen++; saveControls();
}
function resetControls() {
  KB.forEach((k, i) => { k.dirs = KB_DEFAULT[i].dirs.slice(); for (const b of KB_BTNS) k[b] = KB_DEFAULT[i][b].slice(); });
  padMap = clone(PAD_DEFAULT); padGen++; kbStack[0].length = kbStack[1].length = 0;
  try { localStorage.setItem('twinTanksControls', 'null'); } catch (e) {}
}
function updateControls(dt) {
  const w = ctl.wait;
  if (w) {
    w.t -= dt;
    if (pressed.has('Escape') || w.t <= 0) { ctl.wait = null; ctl.msg = 'Not changed'; return; }
    const what = (ctl.col < 2 ? 'P' + (ctl.col + 1) + ' ' : 'CONTROLLER ') + CTL_ROWS[ctl.row] + ' is now ';
    if (ctl.col < 2) {
      for (const c of pressed) if (!FIXED_KEYS.includes(c)) { bindKey(ctl.col, ctl.row, c); ctl.wait = null; ctl.msg = what + keyLabel(c); sfx.join(); return; }
    } else {
      for (const k in padState) {
        const st = padState[k], b = st.live && st.rawPressed ? st.rawPressed.indexOf(true) : -1;
        if (b >= 0) { bindPad(ctl.row, b); ctl.wait = null; ctl.msg = what + padLabel(b); sfx.join(); return; }
      }
    }
    return;
  }
  const m = menuInput();
  if (m.back) { state = ctl.back; return; }
  if (m.dir === 0 || m.dir === 2) {
    const step = m.dir === 0 ? -1 : 1;
    do ctl.row = (ctl.row + step + DONE_ROW + 1) % (DONE_ROW + 1); while (ctl.row < DONE_ROW && !ctlUsable(ctl.col, ctl.row));
    sfx.tick();
  } else if (m.dir === 1 || m.dir === 3) {
    ctl.col = (ctl.col + (m.dir === 1 ? 1 : -1) + 3) % 3;
    if (ctl.row < DONE_ROW && !ctlUsable(ctl.col, ctl.row)) ctl.row = PAUSE_ROW - 1;
    sfx.tick();
  }
  if (m.ok) {
    if (ctl.row === DONE_ROW) {
      if (ctl.col < 2) { resetControls(); ctl.msg = 'Controls reset to the defaults'; sfx.power(); }
      else state = ctl.back;
    } else { ctl.wait = { t: 10 }; ctl.msg = ''; sfx.tick(); }
  }
}

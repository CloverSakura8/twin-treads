// Saving progress. The game saves by itself in the workshop, when it opens and after everything you buy, so a saved
// game always carries on in the workshop before the level you'd reached. It's kept in the browser (localStorage).
'use strict';

const SAVE_KEY = 'twinTanksSave';
const ORDER_KEYS = ['guard', 'follow', 'explore', 'attack'];
// thisRun: does the save belong to the run being played? A new run leaves the old save alone until it has cleared level 1.
// bench: the saved tank of a player who hasn't joined yet. startAt: what's picked on the start screen (0 continue, 1 new game)
let thisRun = false, bench = [null, null], startAt = 0, saved = null, noStore = false;
let keptCash = 0;   // and how much of what you'd earned you keep
let eased = 0;      // how many extra upgrades the enemy gave back after the last loss

const whole = (v, lo, hi) => (Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : lo);
// saves from before there was a chassis: you get the one that what you already own needs
const fitChassis = up => ({ ...up, chassis: Math.max(up.chassis, chassisFor(up)) });
// Turns whatever was stored into something safe to use, or null if it isn't a saved game
function cleanSave(s) {
  if (!s || s.v !== 1 || !Number.isInteger(s.level) || s.level < 2 || s.level > MAX_LEVEL || !s.bank || !Array.isArray(s.players) || !s.players.some(Boolean)) return null;
  const ranks = (o, from) => Object.fromEntries(Object.keys(from).map(k => [k, whole(o && o[k], from[k], UPG[k].max)]));
  const team = ranks(s.teamUp, noTeamUp()), max = CORE_HP + team.core;
  const out = { v: 1, level: s.level, bank: { cash: whole(s.bank.cash, 0, 1e9), rp: whole(s.bank.rp, 0, 1e6) }, unlocked: Array.isArray(s.unlocked) ? s.unlocked.filter(k => UPG[k]) : [],
                teamUp: team, core: whole(s.core, 1, max), lastBox: BOXES[s.lastBox] ? s.lastBox : '', combo: whole(s.combo, 0, 1e4) };
  out.players = [0, 1].map(i => { const p = s.players[i]; return p ? { lives: whole(p.lives, 0, LIVES_CAP), score: whole(p.score, 0, 1e12), frozen: !!p.frozen, up: fitChassis(ranks(p.up, makePlayer(i).up)), kitSel: KITS[p.kitSel] ? p.kitSel : null } : null; });
  out.foeTech = Object.fromEntries(Object.keys(FOE_TECH).map(k => [k, whole(s.foeTech && s.foeTech[k], 0, MAX_LEVEL)])); out.foeBought = FOE_TECH[s.foeBought] ? s.foeBought : '';
  out.foeExtra = Array.isArray(s.foeExtra) ? s.foeExtra.filter(k => PACE.most[k]).slice(0, MAX_LEVEL) : []; out.foeBonus = PACE.most[s.foeBonus] ? s.foeBonus : '';
  out.acesBeaten = whole(s.acesBeaten, 0, MAX_LEVEL); out.aceAway = !!s.aceAway; out.tries = whole(s.tries, 0, 99);
  out.aiOrder = ORDER_KEYS.includes(s.aiOrder) ? s.aiOrder : 'guard'; out.orderGiven = !!s.orderGiven; out.leader = s.leader === 1 ? 1 : 0;
  return out;
}
function readSave() { try { return cleanSave(JSON.parse(localStorage.getItem(SAVE_KEY) || 'null')); } catch (e) { return null; } }
function writeSave(s) {
  try { if (s) localStorage.setItem(SAVE_KEY, JSON.stringify(s)); else localStorage.removeItem(SAVE_KEY); saved = s; return true; } catch (e) { noStore = true; return false; }
}
function saveGame() {
  const s = { v: 1, level: wave + 1, bank: { ...bank }, unlocked: [...unlocked], teamUp: { ...teamUp }, core: core.hp, lastBox, combo: combo.best,
           players: players.map((p, i) => (p ? { lives: p.lives, score: p.score, frozen: p.frozen, up: { ...p.up }, kitSel: p.kitSel } : bench[i])),
           foeTech: { ...foeTech }, foeBought, foeExtra: foeExtra.slice(), foeBonus, acesBeaten, aceAway, tries, aiOrder, orderGiven, leader };
  thisRun = writeSave(s);
}
// a player gets their saved tank back. Nobody comes back frozen if there's no partner to rescue them
function claimTank(i, alone) {
  const p = players[i], b = bench[i]; bench[i] = null;
  if (!b) return false;
  Object.assign(p, { lives: b.lives, score: b.score, frozen: b.frozen && !alone, up: { ...b.up }, kitSel: b.kitSel });
  if (!p.frozen) p.lives = Math.max(1, p.lives);
  return true;
}
function resumeGame(s) {
  resetGame(); bench = s.players.slice();
  const here = [0, 1].filter(i => players[i]), alone = here.length === 1;
  if (alone && !bench[here[0]]) bench.reverse();      // one person carrying on gets the tank that was played, whichever side it was
  for (const i of here) if (!claimTank(i, alone)) s.bank.cash += START_CASH;      // someone new: the usual starting cash
  bank = { ...s.bank }; unlocked = new Set(s.unlocked); teamUp = { ...s.teamUp }; core.max = CORE_HP + teamUp.core; core.hp = s.core; lastBox = s.lastBox; combo.best = s.combo;
  foeTech = { ...s.foeTech }; foeBought = s.foeBought; foeExtra = s.foeExtra.slice(); foeBonus = s.foeBonus; acesBeaten = s.acesBeaten; aceAway = s.aceAway; tries = s.tries; aiOrder = s.aiOrder; orderGiven = s.orderGiven; leader = players[s.leader] ? s.leader : 1 - s.leader;
  startWave(s.level - 1); enemies = []; pending = []; boss = null; for (const b of bases) { b.dead = true; b.stock = 0; }
  thisRun = true; openUpgrades();
}
// Losing doesn't lose the save: you can have another go at that level, with a full core and at least three tanks each,
// and the enemy gives back the last couple of extra upgrades it got for your easy wins (PACE).
// Winning the campaign finishes it.
function saveAfterGame(victory) {
  if (!thisRun || !saved) return;
  if (victory) { writeSave(null); return; }
  const keep = saved.foeExtra || [], back = keep.slice(-PACE.back), tech = { ...saved.foeTech }; for (const k of back) tech[k] = Math.max(0, tech[k] - 1);
  eased = back.length; const n = (saved.tries || 0) + 1, part = Math.max(0, Math.round((bank.cash - saved.bank.cash) * MERCY.cash / 10) * 10); keptCash = part;
  writeSave({ ...saved, foeTech: tech, foeExtra: keep.slice(0, keep.length - back.length), foeBonus: '', tries: n, bank: { ...saved.bank, cash: saved.bank.cash + part }, core: CORE_HP + saved.teamUp.core, players: saved.players.map(p => p && { ...p, frozen: false, lives: Math.max(Math.min(LIVES_CAP, 3 + n), p.lives) }) });
}
// what the pause menu says about leaving
function leaveNote(sure) {
  if (noStore) return sure ? 'Lose this run and leave? Press again' : 'This browser isn\'t letting the game save progress';
  if (!thisRun || !saved) return sure ? 'This run isn\'t saved until you clear level 1. Leave anyway? Press again' : 'Progress saves after each level, so clear level 1 first';
  return sure ? 'Leave now? Press again' : 'Your progress is saved. Next time you\'ll start from level ' + saved.level;
}
// the start screen, once somebody has joined and there's a saved game
function pickStart() { const d = menuInput().dir; if (d < 0) return; const to = d === 1 || d === 2 ? 1 : 0; if (to !== startAt) { startAt = to; sfx.tick(); } }
function drawStartChoice() {
  [['CONTINUE LEVEL ' + saved.level, '#6dffb0'], ['NEW GAME', '#ffd84d']].forEach(([name, col], i) => {
    const w = 226, h = 42, x = MW / 2 + (i ? 10 : -10 - w), y = 376, on = i === startAt;
    ctx.fillStyle = on ? '#17334a' : '#0f1829'; rr(x, y, w, h, 9); ctx.fill(); ctx.strokeStyle = on ? col : '#273550'; ctx.lineWidth = on ? 2.8 : 1.3; rr(x, y, w, h, 9); ctx.stroke();
    txt(name, x + w / 2, y + h / 2 + 0.5, 15, on ? '#ffffff' : '#8494b0', 'center', 800);
  });
  txt(startAt ? 'Start over. Your level ' + saved.level + ' save is kept until you clear level 1' : 'Back to the workshop, with everything you\'ve bought', MW / 2, 432, 11.5, '#c8d4e8', 'center', 700);
}
saved = readSave();      // last, because it uses everything above

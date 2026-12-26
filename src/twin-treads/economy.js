// Cash and research points: earning them, and the numbers that float up when you do.
'use strict';

const money = n => Math.round(n).toLocaleString('en-GB');
function popup(x, y, text, col, size) { parts.push({ x, y, text, col, size: size || 10, vx: 0, vy: -42, life: 0.9, max: 0.9 }); }
// points go to the player's score (which never drops) and the same amount goes into the shared pot
function earn(p, n, x, y) {
  p.score += n; bank.cash += n;
  if (x !== undefined) popup(x, y, '+' + money(n), CASH_COL);
}
// points nobody shot for (towers, mines left by a player who has gone) are split between the joined players
function earnShared(n, x, y) {
  const js = players.filter(Boolean);
  for (const p of js) p.score += Math.floor(n / js.length);
  bank.cash += n; popup(x, y, '+' + money(n), CASH_COL);
}
function addResearch(n, x, y) {
  bank.rp += n;
  if (x !== undefined) popup(x, y, '+' + n + ' RESEARCH', RP_COL);
}

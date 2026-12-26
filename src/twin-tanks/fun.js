// The extras that make it more exciting: combos, the twist on every third level, scorch marks, hit-stop and slow motion.
'use strict';

// ---- combos: kills close together pay more ----
function addCombo(x, y) {
  combo.n = combo.t > 0 ? combo.n + 1 : 1; combo.t = COMBO.time; combo.best = Math.max(combo.best, combo.n);
  if (combo.n < 2) return 1;
  popup(x, y - 24, combo.n + ' IN A ROW', '#ff9de0', 11 + Math.min(6, combo.n)); sfx.combo(combo.n);
  const name = COMBO.names[combo.n];
  if (name) { banner = { text: name, sub: 'Kills pay ' + Math.round(comboPay() * 100) + '%', t: 1.3, small: true, col: '#ff9de0' }; shake = Math.max(shake, 7); }
  return comboPay();
}
function comboPay() { return combo.t > 0 ? Math.min(COMBO.max, 1 + COMBO.step * (combo.n - 1)) : 1; }

// ---- twists ----
function twistFor(n) { return n < 3 || n % 3 || BOSSES[n] ? '' : TWIST_ORDER[(n / 3 - 1) % TWIST_ORDER.length]; }
// ---- impact ----
function scorch(x, y, r) { if (scars.some(s => Math.hypot(s.x - x, s.y - y) < 14)) return; scars.push({ x, y, r, a: Math.random() * 6 }); if (scars.length > 120) scars.shift(); }
function freezeFrame(t) { hold = Math.max(hold, t); }
function slowMotion(t) { slowT = Math.max(slowT, t); }
// real seconds in, game seconds out (main.js calls this every frame)
function bendTime(dt) {
  if (state !== 'playing' && state !== 'clear') { hold = slowT = 0; return dt; }
  if (hold > 0) { hold -= dt; return dt * 0.06; }
  if (slowT > 0) { slowT -= dt; return dt * 0.3; }
  return dt;
}

// Enemy bonuses: racing players to pickups, what each one does for them, the enemies that arrive already
// powered up, and what they drop when destroyed.
'use strict';

function hasBoon(e, k) { return e.boons.includes(k); }
function giveBoon(e, k) {
  if (!hasBoon(e, k)) e.boons.push(k);
  if (k === 'shield') e.guard = FOE.guard;
}
// a random bonus this enemy doesn't have yet, or null
function rollBoon(e, n) {
  const ks = Object.keys(BOONS).filter(k => n >= BOONS[k] && !hasBoon(e, k));
  return ks.length ? ks[Math.floor(Math.random() * ks.length)] : null;
}
function makeElite(e) {
  let k = null;
  for (let i = 0; i < eliteBoons(wave); i++) { const b = rollBoon(e, wave); if (b) { giveBoon(e, b); k = b; } }
  e.elite = true; e.loot.push('chip');
  ring(e.x, e.y, PU[k || 'shield'].col, 44); sfx.elite();
}
// which spawns of this level arrive powered up, spread through the wave
function planElites(n, count) {
  const at = new Set(), k = Math.min(eliteCount(n), count);
  while (at.size < k) { const seg = count / k; at.add(Math.min(count - 1, Math.floor(seg * at.size + Math.random() * seg))); }
  return at;
}
// the pickup or chip this enemy is after, if any: some will cross the map for one, the rest only grab what's close
function lootFor(e) {
  let best = null, bd = (e.greedy ? FOE.sniff : FOE.near) * T;
  for (const u of powerups) {
    if (u.dead || u.safe) continue;
    const d = Math.abs(u.x - e.x) + Math.abs(u.y - e.y);
    if (d < bd) { bd = d; best = u; }
  }
  return best;
}
function enemyGrab(e, u) {
  u.dead = true;
  const type = u.type, col = PU[type].col;
  if (type === 'rapid' || type === 'pierce' || type === 'shield') { giveBoon(e, type); e.loot.push(type); }
  else if (type === 'chip') { const k = rollBoon(e, wave) || 'shield'; giveBoon(e, k); e.loot.push('chip'); }
  else if (type === 'bag') { e.bag = (e.bag || 0) + u.amt; if (!e.loot.includes('bag')) e.loot.push('bag'); }
  else if (type === 'repair') for (const o of enemies) { if (!o.dead && !o.boss) { o.hp = Math.min(o.maxHp + 1, o.hp + 1); ring(o.x, o.y, col, 24); } }
  else if (type === 'life' && state === 'playing') { const b = (e.home && !e.home.dead && e.home) || liveBases()[0]; if (b) b.stock += FOE.backup; }
  ring(e.x, e.y, col, 40); burst(e.x, e.y, col, 14, 130, 0.5); sfx.steal();
  if (type === 'chip' || type === 'bag' || onScreen(e.x, e.y)) banner = { text: 'ENEMY GOT ' + STEAL[type], sub: type === 'chip' || type === 'bag' ? 'Stop that tank before it gets home with it' : '', t: 1.8, small: true, col: '#ff8a7a' };
}
// what a destroyed enemy was carrying falls back onto the field
function dropLoot(e) {
  e.loot.forEach((type, i) => {
    const a = (i / Math.max(1, e.loot.length)) * 6.283, d = e.loot.length > 1 ? 13 : 0;
    powerups.push({ x: Math.max(14, Math.min(PW - 14, e.x + Math.cos(a) * d)), y: Math.max(14, Math.min(PH - 14, e.y + Math.sin(a) * d)), type, amt: type === 'bag' ? e.bag : 0, ttl: type === 'chip' || type === 'bag' ? CHIP_TTL : PICKUP_TTL });
  });
  e.loot = [];
}
// Every hit on an enemy that isn't a normal shell (mines, bombs, bolts) and the shells too:
// an enemy shield soaks up two hits first. Returns 'guard', 'hurt' or 'dead'.
function hurtEnemy(e, dmg, by) {
  if (e.dead) return 'dead';
  if (e.guard > 0) {
    e.guard--; ring(e.x, e.y, PU.shield.col, 26); burst(e.x, e.y, PU.shield.col, 8, 110, 0.35); sfx.clang();
    // a shield that's been shot away is used up, so it doesn't drop
    if (e.guard === 0) { e.boons = e.boons.filter(b => b !== 'shield'); const i = e.loot.indexOf('shield'); if (i >= 0) e.loot.splice(i, 1); }
    return 'guard';
  }
  e.hp -= dmg; e.flash = 0.15;
  if (e.hp <= 0) { killEnemy(e, by); return 'dead'; }
  return 'hurt';
}
// a blast that only hurts enemies
function explode(x, y, r, dmg, by) {
  burst(x, y, '#ffb347', 22, 210, 0.5); burst(x, y, '#ffffff', 8, 120, 0.3); ring(x, y, '#ffd9a0', r + 8);
  sfx.boom(); shake = Math.max(shake, 5); scorch(x, y, 15);
  for (const e of enemies.slice()) if (!e.dead && Math.hypot(e.x - x, e.y - y) < r + e.h * 0.7) hurtEnemy(e, dmg, by);
  // enemy bases and their turrets feel it too
  for (const t of towers.slice()) if (t.team === 1 && Math.hypot(t.x - x, t.y - y) < r + 12) hitTower(t, dmg, by);
  for (const b of liveBases()) if (Math.hypot(b.x - x, b.y - y) < r + 12) hurtHQ(b, dmg + 1, by);
}

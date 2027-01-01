// The big powers from the workshop: spread shot, blast shells, lightning rounds, homing rockets, the magnet and
// the shockwave. Numbers are in POWERS (config.js), one entry per rank.
'use strict';

const rankOf = (p, k) => (p.up && p.up[k]) || 0;
// extra shells either side of the main one. They're lighter, and don't count towards the shells you can have in the air.
function fireSpread(t, main) {
  const n = POWERS.spread[rankOf(t, 'spread')], a0 = (t.dir - 1) * Math.PI / 2;
  for (let i = 1; i <= n; i++) for (const s of [-1, 1]) {
    const a = a0 + s * i * POWERS.spreadAngle, ux = Math.cos(a), uy = Math.sin(a);
    bullets.push({ ...main, ux, uy, x: t.x + ux * (t.h + 2), y: t.y + uy * (t.h + 2), dmg: Math.max(1, Math.ceil(main.dmg / 2)), side: true, hits: null });
  }
}
// what happens where a player's main shell lands: blast shells explode, lightning rounds jump on to more enemies
function shellPowers(b, e) {
  const p = b.owner, blast = rankOf(p, 'blast'), r = POWERS.blast[blast], jumps = POWERS.chain[rankOf(p, 'chain')];
  if (r) {
    burst(b.x, b.y, '#ffb347', 9, 150, 0.35); ring(b.x, b.y, '#ffd9a0', r); noise(0.12, 0.06, 900);
    for (const o of enemies.slice()) if (o !== e && !o.dead && Math.hypot(o.x - b.x, o.y - b.y) < r + o.h * 0.6) hurtEnemy(o, Math.max(1, Math.ceil(b.dmg / 2)), p);
  }
  if (!e || !jumps) return;
  let from = e; const seen = [e];
  for (let i = 0; i < jumps; i++) {
    const o = nearestEnemy(from.x, from.y, POWERS.chainHop * T, q => !seen.includes(q));
    if (!o) break;
    bolts.push({ x0: from.x, y0: from.y, x1: o.x, y1: o.y, t: 0.2, col: '#ffe066' }); seen.push(o); from = o;
  }
  if (seen.length > 1) sfx.zap();
  for (const o of seen.slice(1)) hurtEnemy(o, POWERS.chainDmg[rankOf(p, 'chain')], p);
}
// rockets launch by themselves, fly over walls and chase the nearest enemies, or the enemy base if it's close
function updateRockets(dt) {
  for (const p of players) {
    if (!p || p.dead || p.ice > 0 || state !== 'playing') continue;
    const K = POWERS.rockets[rankOf(p, 'rockets')];
    if (!K || (p.rocketT -= dt) > 0) continue;
    const near = enemies.filter(e => !e.dead && Math.hypot(e.x - p.x, e.y - p.y) < 11 * T).sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y));
    const h = near.length ? null : nearestBase(p.x, p.y, 8 * T); if (h) near.push(h);
    if (!near.length) { p.rocketT = 0.3; continue; }
    p.rocketT = K.gap;
    for (let i = 0; i < K.n; i++) rockets.push({ x: p.x, y: p.y, a: (p.dir - 1) * Math.PI / 2 + (i - (K.n - 1) / 2) * 0.9 + (Math.random() - 0.5) * 0.4, at: near[i % near.length], p, dmg: K.dmg, t: 0, trail: [] });
    sfx.rocket();
  }
  for (const k of rockets) {
    k.t += dt;
    if (k.team === 1) { flyAceRocket(k, dt); continue; }
    if (!k.at || k.at.dead) k.at = nearestEnemy(k.x, k.y, 14 * T) || nearestBase(k.x, k.y, 14 * T);
    if (k.at) { let d = Math.atan2(k.at.y - k.y, k.at.x - k.x) - k.a; d = Math.atan2(Math.sin(d), Math.cos(d)); k.a += Math.max(-7.5 * dt, Math.min(7.5 * dt, d)); }
    const v = Math.min(330, 120 + k.t * 420);
    k.trail.push([k.x, k.y]); if (k.trail.length > 9) k.trail.shift();
    k.x += Math.cos(k.a) * v * dt; k.y += Math.sin(k.a) * v * dt;
    const hit = k.at && Math.hypot(k.at.x - k.x, k.at.y - k.y) < (k.at.h || 14) + 5;
    if (hit || k.t > 3.2) { k.dead = true; if (hit) explode(k.x, k.y, 26, k.dmg, k.p); else burst(k.x, k.y, '#ffb347', 8, 90, 0.3); }
  }
  rockets = rockets.filter(k => !k.dead);
}
// pickups and chips slide towards whoever has the magnet
function updateMagnet(dt) {
  for (const p of players) {
    const r = p && !p.dead ? POWERS.magnet[rankOf(p, 'magnet')] * T : 0;
    if (r) for (const u of powerups) { const dx = p.x - u.x, dy = p.y - u.y, d = Math.hypot(dx, dy); if (d < r && d > 4) { const v = Math.min(d, 210 * dt); u.x += dx / d * v; u.y += dy / d * v; } }
  }
}
// how much longer pickups and boxes last for your side
function lasting(p) { return 1 + POWERS.lasting * Math.max(...(p ? [rankOf(p, 'magnet')] : players.map(q => (q ? rankOf(q, 'magnet') : 0)))); }
// Box Delivery: boxes that land by your base at set times, and only for you
function updateDelivery() {
  if (state !== 'playing' || deliveries >= teamUp.delivery || levelT < POWERS.delivery[deliveries]) return;
  deliveries++;
  const s = dropSpot();
  if (!s) return;
  const kind = rollBox(); lastBox = kind; boxes.push({ x: s.x, y: s.y, kind, fall: BOX.fall, ttl: BOX.ttl * 2, mine: true }); sfx.drop();
}
// Shockwave: everything close by is hit and every enemy shell in range is wiped out
function shockwave(p) {
  const rk = p.up.nova - 1, r = KITS.nova.r[rk];
  ring(p.x, p.y, '#ffffff', r); ring(p.x, p.y, UPG.nova.col, r * 0.8); ring(p.x, p.y, UPG.nova.col, r * 0.55); burst(p.x, p.y, UPG.nova.col, 44, r * 3.2, 0.5);
  flash = { t: 0.12, col: UPG.nova.col }; shake = Math.max(shake, 9); sfx.nova(); freezeFrame(0.05);
  for (const b of bullets) if (b.team === 1 && Math.hypot(b.x - p.x, b.y - p.y) < r) { b.dead = true; burst(b.x, b.y, '#ffffff', 4, 90, 0.25); }
  for (const e of enemies.slice()) if (!e.dead && Math.hypot(e.x - p.x, e.y - p.y) < r + e.h * 0.5) hurtEnemy(e, KITS.nova.dmg[rk], p);
  for (const k of rockets) if (k.team === 1 && Math.hypot(k.x - p.x, k.y - p.y) < r) { k.dead = true; burst(k.x, k.y, '#ffb347', 8, 90, 0.3); }
  for (const t of towers.slice()) if (t.team === 1 && Math.hypot(t.x - p.x, t.y - p.y) < r) hitTower(t, KITS.nova.dmg[rk], p);
  for (const b of liveBases()) if (Math.hypot(b.x - p.x, b.y - p.y) < r) hurtHQ(b, KITS.nova.dmg[rk], p);
}

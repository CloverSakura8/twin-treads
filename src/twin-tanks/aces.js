// Enemy aces: one named rival on most levels, carrying some of your own weapons (ACES and ACE in config.js). An ace
// ignores the commander and goes after the closest player. Beat it for a big reward; if it's still going when you
// win the level, it gets away and turns up again on the next one.
'use strict';

const aceNow = () => ACES[acesBeaten % ACES.length];
const aceDue = n => n >= ACE.from && !BOSSES[n];
function planAce(n) { ace = null; aceT = !aceDue(n) ? Infinity : aceAway ? ACE.again : ACE.first + Math.random() * 7; }
function updateAceTimer(dt) { if (!ace && state === 'playing' && (aceT -= dt) <= 0) sendAce(); }
function sendAce() {
  // from the nearest base that none of you are beside
  const gap = o => Math.min(99, ...players.filter(p => p && !p.dead).map(p => tileGap(p, o))), b = liveBases().sort((p, q) => (gap(p) < 11) - (gap(q) < 11) || gap(p) - gap(q))[0];
  if (!b) { aceT = Infinity; return; }
  const [c, r] = b.spawns[roll(0, 3)], s = freeSpotNear(mid(c), mid(r), 13), A = aceNow(), e = makeEnemy('ace', s.x, s.y, b);
  const rank = 1 + (wave >= ACE.better[0]) + (wave >= ACE.better[1]), arms = A.arms.slice(0, 1 + (wave >= ACE.second) + (wave >= ACE.third));
  e.maxHp = e.hp = Math.round(ACE.hp(wave, players[0] && players[1]) * A.tough);
  Object.assign(e, { ace: A, role: 'ace', speed: e.speed * A.quick, fireDelay: e.fireDelay * ACE.fire(wave), maxBullets: 2, react: ACE.react(wave), up: { spread: arms.includes('spread') ? rank : 0 }, rockets: arms.includes('rockets') ? rank : 0, nova: arms.includes('nova') ? rank : 0, rocketT: 2, novaT: 1.5, charge: 0 });
  enemies.push(e); tanks.push(e); ace = e;
  const what = arms.map(k => ACE.names[k]);
  banner = { text: A.name + (aceAway ? ' IS BACK' : ''), sub: 'Enemy ace with ' + (what.length > 1 ? what.slice(0, -1).join(', ') + ' and ' + what[what.length - 1] : what[0]) + '. Beat it for ' + money(acePay(wave)) + ' cash and ' + ACE.rp + ' research', t: 3.6, small: true, keep: true, col: A.lite };
  quiet = false; sfx.ace(); offstage(e.x, e.y, () => { ring(e.x, e.y, A.col, 90); ring(e.x, e.y, '#ffffff', 50); });
}
const acePay = n => ACE.cash + ACE.cashPer * n;
function aceBeaten(e) {
  quiet = false; ace = e; e.dead = true; acesBeaten++; aceAway = false;
  burst(e.x, e.y, e.ace.col, 70, 300, 1.2); burst(e.x, e.y, '#ffffff', 24, 200, 0.6); ring(e.x, e.y, '#ffffff', 130); ring(e.x, e.y, e.ace.lite, 80); scorch(e.x, e.y, 30);
  earnShared(acePay(wave), e.x, e.y - 12); addResearch(ACE.rp, e.x, e.y + 10);
  ['shield', pick(['rapid', 'pierce']), core.hp < core.max ? 'repair' : 'rapid'].forEach((type, i) => powerups.push({ x: Math.max(14, Math.min(PW - 14, e.x + (i - 1) * 24)), y: e.y, type, ttl: PICKUP_TTL }));
  sfx.bigboom(); sfx.aceDown(); shake = Math.max(shake, 14); slowMotion(0.7); flash = { t: 0.2, col: e.ace.col };
  for (const p of players) if (p) rumble(p, 1, 400);
  banner = { text: e.ace.name + ' IS BEATEN', sub: '+' + money(acePay(wave)) + ' cash  ·  +' + ACE.rp + ' research' + (acesBeaten > 1 ? '  ·  ' + acesBeaten + ' aces beaten so far' : ''), t: 3, small: true, keep: true, col: '#ffd84d' };
}
// the level ended first
function aceGone(e) { e.dead = true; aceAway = true; ring(e.x, e.y, e.ace.col, 60); burst(e.x, e.y, e.ace.col, 20, 150, 0.5); }

function aceTarget(e) {
  let best = null, bd = 1e9;
  for (const p of friends()) { const d = tileGap(p, e) + (p.ai ? 6 : 0) - (p === e.after ? 3 : 0); if (d < bd) { bd = d; best = p; } }
  return e.after = best;
}
function aceDecide(e, foe) {
  const pc = clampC(cell(e.x)), pr = clampR(cell(e.y)), was = e.face;
  const open = d => { const c = pc + DX[d], r = pr + DY[d]; return inWorld(c, r) && navCost(c, r, 1) < 3 && !tanks.some(o => o !== e && !o.dead && Math.abs(o.x - mid(c)) < 24 && Math.abs(o.y - mid(r)) < 24) ? [c, r] : null; };
  const aside = d0 => { const d = (d0 + (Math.random() < 0.5 ? 1 : 3)) % 4; e.step = open(d) || open((d + 2) % 4); if (e.step) { e.face = e.look = -1; e.think = 0.3; } return !!e.step; };
  e.face = e.look = -1; e.step = null;
  const b = Math.random() < ACE.dodge(wave) ? shellComing(e) : null;
  if (b && aside(b.dir)) return;
  const bomb = charges.find(o => Math.hypot(o.x - e.x, o.y - e.y) < bombOf(o.p).r + 14);
  if (bomb && Math.random() < 0.6) {
    let far = null, fd = Math.hypot(e.x - bomb.x, e.y - bomb.y);
    for (let d = 0; d < 4; d++) { const q = open(d); if (q) { const k = Math.hypot(mid(q[0]) - bomb.x, mid(q[1]) - bomb.y); if (k > fd) { fd = k; far = q; } } }
    if (far) { e.step = far; e.think = 0.3; return; }
  }
  const see = e.holdT > 0 ? null : inSights(e);
  if (see) {
    if (e.stand > ACE.stand && aside(see.dir)) { e.stand = 0; e.holdT = 0.45; return; }      // never stays put in a shoot-out
    e.face = see.dir; if (was !== see.dir) e.aimT = 0; return;
  }
  const lure = decoyFor(e);
  e.step = lure ? go(e, 'decoy' + decoys.indexOf(lure), lure) : foe ? go(e, friendKey(foe), foe) : go(e, 'core' + e.route, corePos(), 3, SIDES[e.route]);
}
function updateAce(e, dt) {
  e.cool -= dt; e.think -= dt; e.holdT = Math.max(0, e.holdT - dt); e.rocketT -= dt; e.novaT -= dt;
  const foe = aceTarget(e), d = foe ? tileGap(foe, e) : 99;
  if (e.charge > 0) { if ((e.charge -= dt) <= 0) aceWave(e); return; }      // it can't move or shoot while this builds up
  if (e.nova && e.novaT <= 0 && d * T < ACE.wave.r[e.nova - 1] * 0.8) { e.charge = ACE.wave.warn; e.novaT = ACE.wave.gap; sfx.charge(); return; }
  if (e.rockets && e.rocketT <= 0 && d < ACE.rocket.range && onScreen(e.x, e.y)) {
    const n = ACE.rocket.n[e.rockets - 1]; e.rocketT = ACE.rocket.gap;
    for (let i = 0; i < n; i++) rockets.push({ x: e.x, y: e.y, a: (e.dir - 1) * Math.PI / 2 + (i - (n - 1) / 2) * 1.1, at: foe, team: 1, col: e.ace.col, t: 0, trail: [] });
    sfx.rocket();
  }
  if (e.think <= 0) { e.think = 0.15; aceDecide(e, foe); }
  if (driveTank(e, dt, e.speed * groundSpeed(e) * paceFor(1))) fire(e);
}
// the shockwave: the ring has been showing how far it reaches, so there's time to get out
function aceWave(e) {
  const r = ACE.wave.r[e.nova - 1];
  ring(e.x, e.y, '#ffffff', r * 1.1); ring(e.x, e.y, e.ace.col, r); burst(e.x, e.y, e.ace.col, 44, r * 3, 0.5); sfx.nova(); shake = Math.max(shake, 7);
  for (const p of friends()) if (Math.hypot(p.x - e.x, p.y - e.y) < r + 6) hitFriend(p, p.x, p.y, punch());
  for (const b of bullets) if (b.team === 0 && Math.hypot(b.x - e.x, b.y - e.y) < r) b.dead = true;
  for (const t of towers.slice()) if (t.team === 0 && Math.hypot(t.x - e.x, t.y - e.y) < r) hitTower(t, 2, e);
  for (const o of decoys) if (o.hp > 0 && Math.hypot(o.x - e.x, o.y - e.y) < r) { o.hp--; o.hit = 0.2; }
}
// Their rockets fly straight on once they're close, so you can swerve out of the way, and you can shoot them down
function flyAceRocket(k, dt) {
  const K = ACE.rocket;
  if (k.at && Math.hypot(k.at.x - k.x, k.at.y - k.y) < K.commit) k.at = null;
  if (k.at && !k.at.dead && k.t > 0.25) { let d = Math.atan2(k.at.y - k.y, k.at.x - k.x) - k.a; d = Math.atan2(Math.sin(d), Math.cos(d)); k.a += Math.max(-K.turn * dt, Math.min(K.turn * dt, d)); }
  const v = Math.min(K.speed, 110 + k.t * 160);
  k.trail.push([k.x, k.y]); if (k.trail.length > 9) k.trail.shift();
  k.x += Math.cos(k.a) * v * dt; k.y += Math.sin(k.a) * v * dt;
  const shot = bullets.find(b => b.team === 0 && !b.dead && Math.hypot(b.x - k.x, b.y - k.y) < 14), hit = friends().find(p => Math.hypot(p.x - k.x, p.y - k.y) < p.h + 4);
  if (!shot && !hit && k.t < K.life) return;
  k.dead = true; burst(k.x, k.y, '#ffb347', 16, 170, 0.4); ring(k.x, k.y, '#ffd9a0', 24);
  if (shot) { shot.dead = true; sfx.clang(); } else if (hit) { sfx.boom(); hitFriend(hit, k.x, k.y, punch()); }
}

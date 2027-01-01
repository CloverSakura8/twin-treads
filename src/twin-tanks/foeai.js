// How enemy tanks think. Every so often a "commander" gives each tank a job depending on what's going on:
//   guard    stay by a base and go for anyone who comes near it
//   raid     attack your core. Raids set off every so often (RAID in config.js). From level 3 they come as squads (squads.js)
//   hunt     go after your tanks
//   collect  fetch pickups, crates and boxes. Cash and research go home, and that upgrades the base
//   patrol   tour the map and the outposts, and start hunting on sight
//   mend     (repair tanks) rebuild a base's walls and turrets
// Supply trucks just drive. Tanks find real routes (nav.js) and fire when something is in their sights.
// Early levels think slower and slip up more.
'use strict';

const BRAIN = {
  smarts: n => Math.min(1, 0.45 + n * 0.025),            // 1: never dithers
  react: n => 0.6 - 0.34 * Math.min(1, n / 30),          // seconds with a target in its sights before the first shot
  think: n => 0.34 - 0.12 * Math.min(1, n / 25),
  guards: n => (n < 5 ? 1 : n < 14 ? 2 : 3),             // at each base, before anyone attacks it
  hunt: n => Math.min(14, 2 + Math.floor(n / 2)),
  sight: 8.5, patrol: 11, leash: 11,                     // tiles: how far they see, how close to a base you can get before guards come, how far guards go from it
};
// raiders come at the core from different sides: this makes the other three sides look further away
const SIDES = [0, 1, 2, 3].map(k => (c, r) => { const x = c - CORE.c, y = r - CORE.r; if (Math.abs(x) + Math.abs(y) > 12) return 0; const s = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0; return s === k ? 0 : 1.1; });
const tileGap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / T;
const corePos = () => ({ x: mid(CORE.c), y: mid(CORE.r) });

let orderT = 0;
function giveOrders(dt) {
  orderT -= dt; if (state === 'playing') raidT -= dt;
  if (orderT > 0) return;
  orderT = 0.9;
  const live = enemies.filter(e => !e.dead && !e.boss && !e.truck && !e.ace), alive = liveBases(), ours = friends(), duo = players[0] && players[1] ? 1 : 0;
  if (!live.length) return;
  for (const e of live) if (e.pack && (e.pack.dead || tileGap(e, e.pack) > 26)) e.pack = players.find(p => p && !p.dead && tileGap(p, e) < 26) || null;
  let free = live.filter(e => e.type !== 'repair' && !e.raiding && !e.pack);
  for (const e of live) if (e.type === 'repair' && !e.squad) e.role = 'mend';
  const take = (n, role, score, post) => {
    free.sort((a, b) => score(a) - score(b));
    for (const e of free.splice(0, Math.max(0, n))) { if (e.role !== role || (post && e.home !== post)) { e.role = role; e.think = 0; e.prize = null; } if (post) e.home = post; }
  };
  let crew = 1 + Math.floor(live.length / 6);
  for (const e of free.slice()) if (e.loot.some(k => k === 'chip' || k === 'bag') && !e.elite) { free.splice(free.indexOf(e), 1); crew--; if (e.role !== 'collect') { e.role = 'collect'; e.think = 0; } }      // whoever picks up cash or research takes it home
  const calm = Math.ceil(live.length * 0.45 / Math.max(1, alive.length));
  for (const b of alive.sort((p, q) => q.alarmT - p.alarmT)) {
    const near = ours.filter(p => tileGap(p, b) < BRAIN.patrol).length, hot = near || b.alarmT > 0;
    const pool = free.filter(e => tileGap(e, b) < (hot ? 18 : 12)).length, want = hot ? BRAIN.guards(wave) + near * (wave < 5 ? 1 : 2) + (b.hp < b.max / 2 && wave > 2 ? 2 : 1) : Math.min(BRAIN.guards(wave), calm);
    take(Math.min(want, pool), 'guard', e => tileGap(e, b) - (e.role === 'guard' && e.home === b ? 3 : 0) - (e.type === 'guardian' || e.type === 'heavy' ? 2 : 0) + (e.type === 'siege' || e.type === 'interceptor' ? 6 : 0) + (tileGap(e, b) < 18 ? 0 : 99), b);
  }
  // things worth fetching: boxes first, then whatever is lying about. One tank each.
  const prizes = [...boxes.filter(b => !b.mine && b.fall < 0.8), ...powerups.filter(u => !u.dead && !u.safe)].slice(0, 30);
  while (crew-- > 0 && prizes.length && free.length > 1) {
    let bp = null, be = null, bk = 1e9;
    for (const p of prizes) for (const e of free) { const k = tileGap(e, p) * (e.type === 'scout' || e.type === 'interceptor' ? 0.6 : 1) - (e.prize === p ? 4 : 0) - (p.kind ? 6 : 0); if (k < bk) { bk = k; bp = p; be = e; } }
    prizes.splice(prizes.indexOf(bp), 1); free.splice(free.indexOf(be), 1);
    if (be.role !== 'collect') be.think = 0;
    be.role = 'collect'; be.prize = bp;
  }
  const end = !alive.some(b => b.stock > 0) && live.length <= 4;      // the last few stop everything else and come for you
  if (end) take(99, 'raid', () => 0);
  else if (raidT <= 0 && wave >= SQUAD.from && sendSquads(free, duo)) raidT = RAID.gap(wave) * (0.9 + Math.random() * 0.2);
  else if (raidT <= 0 && free.length) {
    const team = free.slice().sort((a, b) => (b.type === 'siege') - (a.type === 'siege') || (a.type === 'interceptor') - (b.type === 'interceptor') || tileGap(a, corePos()) - tileGap(b, corePos())).slice(0, RAID.size(wave, duo + 1));
    raidT = RAID.gap(wave) * (0.9 + Math.random() * 0.2);
    for (const e of team) { e.raiding = true; e.role = 'raid'; e.think = 0; e.prize = null; free.splice(free.indexOf(e), 1); }
    banner = { text: 'RAID ON YOUR BASE', sub: team.length + (team.length > 1 ? ' tanks are' : ' tank is') + ' on the way. They flash on the map', t: 2.6, small: true, col: '#ff8a7a' }; sfx.alarm();
  }
  take(Math.min(BRAIN.hunt(wave) + duo, Math.ceil(free.length * 0.6)), 'hunt', e => (e.role === 'hunt' ? -5 : 0) - (e.type === 'interceptor' ? 20 : 0) + Math.min(...ours.map(p => tileGap(p, e)), 99) * 0.3);
  take(free.length, 'patrol', () => 0);
}

// The nearest thing worth shooting that's lined up with this tank. Tanks under trees are hard to spot.
function inSights(e) {
  let best = null, bd = BRAIN.sight * T * (e.team === 1 ? FOE_TECH.lookout.sight(foeTech.lookout) : 1);
  const look = (o, wide, bricks) => {
    const dx = o.x - e.x, dy = o.y - e.y, d = Math.abs(dx) + Math.abs(dy);
    if (d >= bd || (Math.abs(dx) > wide && Math.abs(dy) > wide)) return;
    const dir = Math.abs(dx) <= wide && Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? 2 : 0) : dx > 0 ? 1 : 3, n = laneBricks(e, dir, d - 14);
    if (n < 0 || n > bricks) return;
    bd = d; best = { o, dir, d };
  };
  if (e.team === 1) {
    for (const p of friends()) if (tileAt(p.x, p.y) !== CANOPY || tileGap(p, e) < 2.6) look(p, 12, 1);
    for (const d of decoys) if (!d.dead) look(d, 14, 1);
    for (const t of towers) if (t.team === 0) look(t, 13, 0);
  } else {
    for (const o of enemies) if (!o.dead) look(o, o.boss ? 24 : 12, 1);
    for (const t of towers) if (t.team === 1) look(t, 13, 1);
    for (const b of bases) if (!b.dead) look(b, 13, 3);
  }
  return best;
}
function coreInSights(e) {
  const c = cell(e.x), r = cell(e.y);
  if (c !== CORE.c && r !== CORE.r) return -1;
  const dir = c === CORE.c ? (r < CORE.r ? 2 : 0) : c < CORE.c ? 1 : 3, d = Math.abs(CORE.c - c) + Math.abs(CORE.r - r);
  const off = DY[dir] ? Math.abs(e.x - mid(CORE.c)) : Math.abs(e.y - mid(CORE.r));
  return d <= (e.type === 'siege' ? SIEGE_REACH : 7) && off < 10 && laneBricks(e, dir, d * T - T) >= 0 ? dir : -1;
}
function shellComing(e) {
  for (const b of bullets) {
    if (b.team === e.team || b.dead || b.ux !== undefined) continue;
    const side = DX[b.dir] ? Math.abs(b.y - e.y) : Math.abs(b.x - e.x), gap = DX[b.dir] ? (e.x - b.x) * DX[b.dir] : (e.y - b.y) * DY[b.dir];
    if (side < 15 && gap > 20 && gap < 130) return b;
  }
  return null;
}
const go = (t, key, o, keep, extra) => nextStep(t, fieldTo(key, clampC(cell(o.x)), clampR(cell(o.y)), t.team, extra, keep));
// the way home: to the yard beside a base's headquarters. Trucks stay off brick, since they can't shoot through it
const goHome = (e, b) => go(e, (e.truck ? 'truck' : 'base') + b.id, { x: mid(b.c - 3), y: b.y }, 5, e.truck ? (c, r) => (grid[r][c] === WALL || grid[r][c] === TOWER ? 500 : 0) : null);
const friendKey = p => (p.ai ? 'ally' + p.id : 'player' + p.idx);
// Pick what to do for the next fraction of a second: face and shoot (e.face), or drive to the next tile (e.step).
function foeDecide(e) {
  const s = BRAIN.smarts(wave), pc = clampC(cell(e.x)), pr = clampR(cell(e.y)), was = e.face;
  e.face = -1; e.step = null; e.look = -1;
  if (e.truck) {
    if (e.to.dead) { const o = nearestBase(e.x, e.y, 1e9); if (!o) { e.truck = false; return; } e.to = o; }
    if (tileGap(e, e.to) < 3.4) { e.dead = true; burst(e.x, e.y, '#ffd84d', 20, 130, 0.5); for (let i = 0; i < 4; i++) mendBase(e.to); upgradeBase(e.to, 'SUPPLIES DELIVERED'); return; }
    e.step = goHome(e, e.to); return;
  }
  const near = d => { const c = pc + DX[d], r = pr + DY[d]; return inWorld(c, r) && navCost(c, r, 1) < 3 ? [c, r] : null; };
  // now and then an inexperienced crew wanders off
  if (Math.random() < (1 - s) * 0.2) { e.step = near(Math.floor(Math.random() * 4)); e.think = 0.5; if (e.step) return; }
  // the quicker tanks step out of the way of a shell
  const b = wave >= 6 && (e.type === 'scout' || e.type === 'striker' || e.type === 'interceptor' || e.elite) && Math.random() < 0.55 * s ? shellComing(e) : null;
  if (b) { const d = (b.dir + (Math.random() < 0.5 ? 1 : 3)) % 4; e.step = near(d) || near((d + 2) % 4); if (e.step) { e.think = 0.3; return; } }
  // experienced crews sometimes back away from a bomb
  const bomb = wave >= 5 && Math.random() < 0.4 * s ? charges.find(o => Math.hypot(o.x - e.x, o.y - e.y) < bombOf(o.p).r + 14) : null;
  if (bomb) {
    let far = null, fd = 0;
    for (let d = 0; d < 4; d++) { const q = near(d); if (q) { const k = Math.hypot(mid(q[0]) - bomb.x, mid(q[1]) - bomb.y); if (k > fd) { fd = k; far = q; } } }
    if (far) { e.step = far; e.think = 0.3; return; }
  }
  const see = e.holdT > 0 ? null : inSights(e), busy = e.role === 'collect' || e.role === 'raid';
  if (see) { if (e.role === 'patrol') e.angry = 7; if (!busy || see.d < 5 * T || see.o.kind) { e.face = see.dir; if (was !== see.dir) e.aimT = 0; return; } }
  if (e.role === 'raid') { const d = coreInSights(e); if (d >= 0) { e.face = d; if (was !== d) e.aimT = 0; return; } }
  // where to?
  const lure = decoyFor(e), loot = lure || e.role === 'collect' ? null : lootFor(e);
  if (lure) { e.step = go(e, 'decoy' + decoys.indexOf(lure), lure); if (e.step) return; }
  if (e.role === 'collect') {
    if (e.loot.some(k => k === 'chip' || k === 'bag') && !e.elite) {
      const h = e.home && !e.home.dead ? e.home : nearestBase(e.x, e.y, 1e9);
      if (h) {
        if (tileGap(e, h) < 3.4) { const cash = e.loot.includes('bag'); e.loot = e.loot.filter(k => k !== 'chip' && k !== 'bag'); e.bag = 0; upgradeBase(h, cash ? 'THEY SPENT YOUR CASH' : 'THEY USED YOUR RESEARCH'); }
        else e.step = goHome(e, h);
        if (e.step) return;
      }
    } else if (e.prize && !e.prize.dead && (e.prize.ttl === undefined || e.prize.ttl > 0)) { const p = e.prize; e.step = go(e, 'prize' + Math.round(p.x) + ',' + Math.round(p.y), p, 5); if (e.step) return; }
  } else if (loot && e.role !== 'raid') { e.step = go(e, 'prize' + Math.round(loot.x) + ',' + Math.round(loot.y), loot, 5); if (e.step) return; }
  if ((e.role === 'guard' || e.role === 'mend') && e.home && !e.home.dead) { guardStep(e); if (e.step || e.look >= 0) return; }
  if (e.role === 'raid') { if (e.squad && squadStep(e)) return; e.step = go(e, 'core' + e.route, corePos(), 3, SIDES[e.route]); if (e.step) return; }
  if (e.role === 'patrol' && !(e.angry > 0)) {
    if (!e.stop || tileGap(e, e.stop) < 2.5 || (e.stopT -= BRAIN.think(wave)) < 0) { e.stop = pick(patrolStops); e.stopT = 25; }
    if (e.stop) { e.step = go(e, 'stop' + e.stop.id, e.stop, 6); if (e.step) return; }
  }
  // hunt: the closest of yours, and the core if there's nobody left to chase. A pack closes in from all sides
  if (e.pack && !e.pack.dead) { e.step = packStep(e, e.pack); if (e.step) return; }
  let best = null, bd = 1e9;
  for (const p of friends()) { const d = tileGap(p, e); if (d < bd) { bd = d; best = p; } }
  e.step = best ? go(e, friendKey(best), best) : go(e, 'core' + e.route, corePos(), 3, SIDES[e.route]);
}
function guardStep(e) {
  const h = e.home; let who = null, bd = BRAIN.patrol;
  if (e.role === 'guard') for (const p of friends()) { const d = tileGap(p, h); if (d < bd) { bd = d; who = p; } }
  if (who) {
    // go for whoever is closest to the base, but don't get drawn too far away from it
    const s = go(e, friendKey(who), who);
    if (s && Math.hypot(s[0] - h.c, s[1] - h.r) <= BRAIN.leash) { e.step = s; return; }
    e.look = Math.abs(who.x - e.x) > Math.abs(who.y - e.y) ? (who.x > e.x ? 1 : 3) : who.y > e.y ? 2 : 0;
    return;
  }
  // nobody about: walk between the gates, watching the way in
  if (!e.post || e.post.h !== h || e.postT <= 0) { const q = pick(h.gates); e.post = { h, id: h.id + '.' + q.d, x: mid(q.c + DX[q.d] * roll(1, 3)), y: mid(q.r + DY[q.d] * roll(1, 3)), d: q.d }; e.postT = 4 + Math.random() * 5; }
  if (tileGap(e, e.post) < 1.6) { e.look = e.post.d; return; }
  e.step = go(e, 'post' + e.post.id, e.post, 6);
  if (!e.step) e.postT = 0;
}
// Driving, shared by enemy tanks and your AI ones: act on face, look or step. Returns true if it wants to shoot.
function driveTank(e, dt, pace) {
  let dir = -1, drive = false, shoot = false;
  if (e.skid > 0) {      // sliding on across the ice before the turn takes
    e.skid -= dt;
    if (!moveTank(e, pace * dt) || e.skid <= 0) { e.skid = 0; turn(e, e.skidTo); }
    return false;
  }
  if (e.face >= 0) {
    dir = e.face;
    if (e.dir === dir) { e.aimT += dt; shoot = e.aimT >= e.react; }
    // don't stand and trade shots for ever: after a while, get moving again
    if ((e.stand += dt) > 2.4 && e.role !== 'raid') { e.stand = 0; e.holdT = 0.9; e.think = 0; }
  } else if (e.look >= 0) dir = e.look;
  else if (e.step) {
    const [c, r] = e.step; e.stand = 0;
    dir = steer(e, c, r); drive = dir >= 0;
    if (dir < 0) { e.step = null; e.think = Math.min(e.think, 0); }
    else if (grid[r][c] === WALL || grid[r][c] === TOWER) shoot = cell(e.x + DX[dir] * (e.h + 8)) === c && cell(e.y + DY[dir] * (e.h + 8)) === r;      // shoot the way clear
  }
  if (dir >= 0) {
    if (dir !== e.dir && drive && e.blocked === 0 && tileAt(e.x, e.y) === ICE) { e.skid = slideTime(e); e.skidTo = dir; }
    else turn(e, dir);
  }
  if (drive && e.skid <= 0) {
    if (moveTank(e, pace * dt)) { e.blocked = 0; e.tread += dt * 3 * e.speed / 100; }
    else if ((e.blocked += dt) > 0.4 && !shoot) {      // someone's in the way: try another side
      const d = Math.floor(Math.random() * 4), c = clampC(cell(e.x) + DX[d]), r = clampR(cell(e.y) + DY[d]);
      e.blocked = 0; e.step = [c, r]; e.think = 0.4;
    }
  }
  return shoot;
}
function updateFoe(e, dt) {
  e.cool -= dt; e.think -= dt; e.postT -= dt; e.holdT = Math.max(0, e.holdT - dt); e.angry = Math.max(0, e.angry - dt);
  if (e.think <= 0) { e.think = BRAIN.think(wave) * (0.8 + Math.random() * 0.4); foeDecide(e); if (e.dead) return; }
  if (driveTank(e, dt, e.speed * groundSpeed(e) * paceFor(1) * squadPace(e)) && !e.truck) fire(e);
}
// Repair tanks also keep their base standing
function mendRound(e, dt) {
  if (e.home && !e.home.dead && tileGap(e, e.home) < 7 && (e.mendT -= dt) <= 0) { e.mendT = 6; mendBase(e.home); }
}

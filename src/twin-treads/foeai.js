// How enemy tanks think. Once a second or so a "commander" gives every tank a job depending on what's going on:
//   guard  stay by their base and go for anyone who comes near it
//   siege  take one of three routes to your core and shoot it out (only a few at a time)
//   hunt   go after the nearest of your tanks
//   race   get to the box before you do
// Tanks find real routes (nav.js) and fire when something is in their sights. Early levels think slower and slip up more.
'use strict';

const BRAIN = {
  smarts: n => Math.min(1, 0.45 + n * 0.025),            // 1: never dithers
  react: n => 0.6 - 0.34 * Math.min(1, n / 30),          // seconds with a target in its sights before the first shot
  think: n => 0.34 - 0.14 * Math.min(1, n / 25),
  guards: n => (n < 4 ? 1 : n < 14 ? 2 : n < 30 ? 3 : 4),
  siege: n => (n < 4 ? 1 : n < 10 ? 2 : n < 20 ? 3 : n < 32 ? 4 : 6),
  racers: n => (n < 10 ? 1 : 2),
  sight: 8.5, patrol: 9.5, leash: 8.5,                   // tiles: how far they see, how close to their base you can get before guards come, how far guards go from it
};
const POSTS = [[7, 3], [13, 3], [10, 4], [5, 2], [15, 2], [8, 5], [12, 5]];
// the three ways round to the core: down the left, the middle or the right
const ROUTES = [c => (c > 7 ? 1.3 : 0), c => (c < 6 || c > 14 ? 1.3 : 0), c => (c < 13 ? 1.3 : 0)];
const tileGap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y) / T;

let orderT = 0;
function giveOrders(dt) {
  orderT -= dt;
  if (orderT > 0) return;
  orderT = 0.7;
  const duo = players[0] && players[1] ? 1 : 0, live = enemies.filter(e => !e.dead && !e.boss), base = hq && !hq.dead ? hq : null, ours = friends();
  if (!live.length) return;
  let free = live.slice();
  const take = (n, role, score) => { free.sort((a, b) => score(a) - score(b)); for (const e of free.splice(0, Math.max(0, n))) { if (e.role !== role) { e.role = role; e.think = 0; } } };
  // the box first: whoever's closest goes for it, unless one of yours is practically on top of it
  const box = boxes.find(b => !b.mine && b.fall < 0.8);
  if (box) take(BRAIN.racers(wave), 'race', e => tileGap(e, box) / (e.speed / 60) + (e.type === 'siege' ? 9 : 0));
  // then the base: more guards when you push up, when it's being hit, and when it's nearly gone
  if (base) {
    const near = ours.filter(p => tileGap(p, base) < BRAIN.patrol).length;
    let want = BRAIN.guards(wave) + near + (base.alarmT > 0 ? 1 : 0) + (base.hp < base.max / 2 ? 1 : 0);
    want = Math.min(want, Math.ceil(live.length * (near ? 0.75 : 0.5)));
    if (!queue.length && !pending.length && live.length <= 2) want = near ? live.length : 0;      // the last ones come out to fight
    take(want, 'guard', e => tileGap(e, base) - (e.role === 'guard' ? 2.5 : 0) - (e.type === 'guardian' || e.type === 'heavy' ? 2 : 0) + (e.type === 'siege' || e.type === 'interceptor' ? 5 : 0));
  }
  take(BRAIN.siege(wave) + duo, 'siege', e => tileGap(e, { x: CORE.c * T + 16, y: CORE.r * T + 16 }) - (e.role === 'siege' ? 3 : 0) - (e.type === 'siege' ? 20 : 0) + (e.type === 'interceptor' ? 20 : 0));
  take(free.length, 'hunt', () => 0);
}

// The nearest thing worth shooting that's lined up with this tank. Tanks under trees are hard to spot.
function inSights(e) {
  let best = null, bd = BRAIN.sight * T;
  const look = (o, wide, bricks) => {
    const dx = o.x - e.x, dy = o.y - e.y, d = Math.abs(dx) + Math.abs(dy);
    if (d >= bd || (Math.abs(dx) > wide && Math.abs(dy) > wide)) return;
    const dir = Math.abs(dx) <= wide && Math.abs(dy) > Math.abs(dx) ? (dy > 0 ? 2 : 0) : dx > 0 ? 1 : 3, n = laneBricks(e, dir, d - 14);
    if (n < 0 || n > bricks) return;
    bd = d; best = { o, dir, d };
  };
  for (const p of friends()) if (tileAt(p.x, p.y) !== CANOPY || tileGap(p, e) < 2.6) look(p, 12, 1);
  for (const d of decoys) if (!d.dead) look(d, 14, 1);
  for (const t of towers) if (t.team === 0) look(t, 13, 0);
  return best;
}
function coreInSights(e) {
  const c = cell(e.x), r = cell(e.y);
  if (c !== CORE.c && r !== CORE.r) return -1;
  const dir = c === CORE.c ? 2 : c < CORE.c ? 1 : 3, d = Math.abs(CORE.c - c) + Math.abs(CORE.r - r);
  const off = dir === 2 ? Math.abs(e.x - (CORE.c * T + 16)) : Math.abs(e.y - (CORE.r * T + 16));
  return d <= 6 && off < 10 && laneBricks(e, dir, d * T - T) >= 0 ? dir : -1;
}
function shellComing(e) {
  for (const b of bullets) {
    if (b.team !== 0 || b.dead || b.ux !== undefined) continue;
    const side = DX[b.dir] ? Math.abs(b.y - e.y) : Math.abs(b.x - e.x), gap = DX[b.dir] ? (e.x - b.x) * DX[b.dir] : (e.y - b.y) * DY[b.dir];
    if (side < 15 && gap > 20 && gap < 130) return b;
  }
  return null;
}
// Pick what to do for the next fraction of a second: face and shoot (e.face), or drive to the next tile (e.step).
function foeDecide(e) {
  const s = BRAIN.smarts(wave), pc = clampC(cell(e.x)), pr = clampR(cell(e.y)), was = e.face;
  e.face = -1; e.step = null; e.look = -1;
  const near = d => { const c = pc + DX[d], r = pr + DY[d]; return c >= 0 && r >= 0 && c < COLS && r < ROWS && navCost(c, r, 1) < 3 ? [c, r] : null; };
  // now and then an inexperienced crew wanders off
  if (Math.random() < (1 - s) * 0.22) { e.step = near(Math.floor(Math.random() * 4)); e.think = 0.5; if (e.step) return; }
  // the quicker tanks step out of the way of a shell
  const b = wave >= 6 && (e.type === 'scout' || e.type === 'striker' || e.type === 'interceptor' || e.elite) && Math.random() < 0.55 * s ? shellComing(e) : null;
  if (b) { const d = (b.dir + (Math.random() < 0.5 ? 1 : 3)) % 4; e.step = near(d) || near((d + 2) % 4); if (e.step) { e.think = 0.3; return; } }
  // experienced crews sometimes back away from a bomb
  const bomb = wave >= 5 && Math.random() < 0.4 * s ? charges.find(o => Math.hypot(o.x - e.x, o.y - e.y) < bombOf(o.p).r + 14) : null;
  if (bomb) {
    let far = null, fd = 0;
    for (let d = 0; d < 4; d++) { const q = near(d); if (q) { const k = Math.hypot(q[0] * T + 16 - bomb.x, q[1] * T + 16 - bomb.y); if (k > fd) { fd = k; far = q; } } }
    if (far) { e.step = far; e.think = 0.3; return; }
  }
  const see = e.holdT > 0 ? null : inSights(e);
  if (see && (e.role !== 'race' || see.d < 3 * T) && (e.role !== 'siege' || see.d < 5 * T || see.o.kind)) { e.face = see.dir; if (was !== see.dir) e.aimT = 0; return; }
  if (e.role === 'siege') { const d = coreInSights(e); if (d >= 0) { e.face = d; if (was !== d) e.aimT = 0; return; } }
  // where to?
  const lure = decoyFor(e), loot = lure ? null : lootFor(e), box = boxes.find(o => !o.mine && o.fall < 0.8);
  const go = (key, o, extra) => nextStep(e, fieldTo(key, clampC(cell(o.x)), clampR(cell(o.y)), 1, extra));
  if (lure) e.step = go('decoy' + decoys.indexOf(lure), lure);
  else if (e.role === 'race' && box) e.step = go('box', box);
  else if (loot && (e.role !== 'guard' || tileGap(loot, e) < 4)) e.step = go('loot' + Math.round(loot.x) + ',' + Math.round(loot.y), loot);
  else if (e.role === 'guard' && hq && !hq.dead) guardStep(e, go);
  else if (e.role === 'siege') e.step = go('core' + e.route, { x: CORE.c * T + 16, y: CORE.r * T + 16 }, ROUTES[e.route]);
  if (!e.step && e.look < 0 && !lure) {
    // hunt: the closest of yours, and the core if there's nobody left to chase
    let best = null, bd = 1e9;
    for (const p of friends()) { const d = tileGap(p, e); if (d < bd) { bd = d; best = p; } }
    e.step = best ? go('tank' + (best.ai ? 'a' + allies.indexOf(best) : best.idx), best) : go('core1', { x: CORE.c * T + 16, y: CORE.r * T + 16 }, ROUTES[1]);
  }
}
function guardStep(e, go) {
  let who = null, bd = BRAIN.patrol;
  for (const p of friends()) { const d = tileGap(p, hq); if (d < bd) { bd = d; who = p; } }
  if (who) {
    // go for whoever is closest to the base, but don't get drawn too far away from it
    const s = go('tank' + (who.ai ? 'a' + allies.indexOf(who) : who.idx), who);
    if (s && Math.hypot(s[0] - HQ.c, s[1] - HQ.r) <= BRAIN.leash) { e.step = s; return; }
    e.look = Math.abs(who.x - e.x) > Math.abs(who.y - e.y) ? (who.x > e.x ? 1 : 3) : who.y > e.y ? 2 : 0;
    return;
  }
  // nobody about: walk the posts, watching the way in
  if (e.post < 0 || e.postT <= 0) {
    const open = POSTS.map((p, i) => i).filter(i => navCost(POSTS[i][0], POSTS[i][1], 1) < 3 && !enemies.some(o => o !== e && !o.dead && o.role === 'guard' && o.post === i));
    e.post = open.length ? open[Math.floor(Math.random() * Math.min(4, open.length))] : 0; e.postT = 3 + Math.random() * 3;
  }
  const [c, r] = POSTS[e.post];
  if (cell(e.x) === c && cell(e.y) === r) { e.look = 2; return; }
  e.step = go('post' + e.post, { x: c * T + 16, y: r * T + 16 });
  if (!e.step) e.postT = 0;      // can't get there: pick another next time, and go hunting meanwhile
}
function updateFoe(e, dt) {
  e.cool -= dt; e.think -= dt; e.postT -= dt; e.holdT = Math.max(0, e.holdT - dt);
  if (e.think <= 0) { e.think = BRAIN.think(wave) * (0.8 + Math.random() * 0.4); foeDecide(e); }
  const pace = e.speed * groundSpeed(e) * paceFor(1);
  let dir = -1, drive = false, shoot = false;
  if (e.skid > 0) {      // sliding on across the ice before the turn takes
    e.skid -= dt;
    if (!moveTank(e, pace * dt) || e.skid <= 0) { e.skid = 0; turn(e, e.skidTo); }
    return;
  }
  if (e.face >= 0) {
    dir = e.face;
    if (e.dir === dir) { e.aimT += dt; shoot = e.aimT >= e.react; }
    // don't stand and trade shots for ever: after a while, get moving again
    if ((e.stand += dt) > 2.2 && e.role !== 'siege') { e.stand = 0; e.holdT = 0.9; e.think = 0; }
  } else if (e.look >= 0) dir = e.look;
  else if (e.step) {
    const [c, r] = e.step; e.stand = 0;
    dir = steer(e, c, r); drive = dir >= 0;
    if (dir < 0) { e.step = null; e.think = 0; }
    else if (grid[r][c] === WALL || grid[r][c] === TOWER) shoot = cell(e.x + DX[dir] * (e.h + 8)) === c && cell(e.y + DY[dir] * (e.h + 8)) === r;      // shoot the way clear
  }
  if (dir >= 0) {
    if (dir !== e.dir && drive && e.blocked === 0 && tileAt(e.x, e.y) === ICE) { e.skid = slideTime(e); e.skidTo = dir; }
    else turn(e, dir);
  }
  if (drive && e.skid <= 0) {
    if (moveTank(e, pace * dt)) { e.blocked = 0; e.tread += dt * 3 * e.speed / 100; }
    else if ((e.blocked += dt) > 0.45 && !shoot) {      // someone's in the way: try another side
      const d = Math.floor(Math.random() * 4), c = clampC(cell(e.x) + DX[d]), r = clampR(cell(e.y) + DY[d]);
      e.blocked = 0; e.step = [c, r]; e.think = 0.4;
    }
  }
  if (shoot) fire(e);
}

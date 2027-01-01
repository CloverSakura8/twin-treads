// Starting levels, game over, and the per-frame update for each screen
// (lobby, controls, playing, paused, upgrade, game over).
'use strict';

// everything back to how it is before level 1
function resetGame() {
  players = [null, null]; tanks = [];
  for (let i = 0; i < 2; i++) if (slots[i]) players[i] = makePlayer(i);
  core = { hp: CORE_HP, max: CORE_HP, flash: 0, shield: 0, safe: 0 }; teamUp = noTeamUp(); allies = []; lastBox = '';
  bank = { cash: START_CASH * players.filter(Boolean).length, rp: START_RP }; unlocked = new Set();
  foeTech = noFoeTech(); foeBought = foeBonus = ''; foeExtra = []; tries = 0; acesBeaten = 0; aceAway = false; aiOrder = 'guard'; orderGiven = false; leader = players[0] ? 0 : 1;
  won = false; parts = []; shake = 0; combo = { n: 0, t: 0, best: 0 };
  thisRun = false; bench = [null, null]; startAt = 0;
}
function newGame() { resetGame(); startWave(1); }

function startWave(n) {
  wave = n; levelT = 0; twist = twistFor(n); fields.clear(); scars = []; flash = null; orderT = 0; combo.n = combo.t = 0; wonByBases = false;
  bullets = []; powerups = []; enemies = []; pending = []; empTimer = 0; parts = [];
  charges = []; decoys = []; strikes = []; bolts = []; jamT = 0; coreHurt = tankLost = false; coreCall = 0; spawnNo = 0;
  squads = []; raidNo = 0; raidFrom = null;
  boss = null; tanks = []; towers = []; foeShops(n);
  setWorld(n); genWorld(n); buildBase(); placeFinds(n); resetBoxes();
  const bv = BOSSES[n], np = players.filter(Boolean).length, count = bases.reduce((a, b) => a + b.stock, 0);
  eliteAt = planElites(n, count); chipsLeft = eliteCount(n); packT = PACK.first; layMines(n);
  for (const p of players) if (p) {
    p.hitAt = 0; p.bombT = 0; p.rocketT = 1; p.warpT = p.warpIn = 0; refillKits(p);
    if (!p.frozen) spawnPlayer(p);       // frozen partners stay frozen until rescued
  }
  placeFrozen(); thawLeft = teamUp.thaw;
  allies = teamUp.ally ? [makeAlly(teamUp.ally)] : [];
  if (!orderGiven) aiOrder = 'guard';
  maxField = Math.round(mercy() * Math.min(FIELD_CAP, DIFF.maxField(n, np) + FOE_TECH.factory.field(foeTech.factory)));
  core.shield = POWERS.coreShield[teamUp.core]; ringLost = RING.map(() => null); rockets = []; deliveries = 0;
  if (teamUp.walls >= 4) steelUs = POWERS.steelStart;
  // the first few tanks are waiting at each base; the rest are built as the level goes on
  for (const b of bases) for (let i = 0; i < DIFF.start(n) && b.stock > 0; i++) buildTank(b, 0.05);
  spawnTimer = 6; raidT = RAID.first(n); planAce(n);
  if (bv) {      // the Juggernaut comes from the far edge, away from the other bases
    const from = [[CORE.c, 1], [CORE.c, ROWS - 2], [1, CORE.r], [COLS - 2, CORE.r]].map(q => [...q, Math.hypot(q[0] - CORE.c, q[1] - CORE.r) + Math.min(14, ...bases.map(b => Math.hypot(b.c - q[0], b.r - q[1])))]).sort((a, b) => b[2] - a[2])[0];
    boss = makeEnemy('boss', mid(from[0]), mid(from[1])); crush(boss.x, boss.y, boss.h); enemies.push(boss); tanks.push(boss);
  }
  updateSight(1); updateCamera(0, true);
  banner = bv ? { text: n === MAX_LEVEL ? 'FINAL LEVEL' : 'BOSS LEVEL', sub: bv.sub + ' before it reaches your base', t: 3 }
              : { text: 'LEVEL ' + n, sub: (twist ? TWISTS[twist].name + ': ' + TWISTS[twist].desc.toLowerCase() + '.  ' : '') + 'Find and destroy ' + bases.length + ' enemy bases', t: twist ? 3.4 : 2.8 };
  state = 'playing'; sfx.go();
}
// one tank rolls out of a base's stock
function buildTank(b, wait, job) {      // job: { type, squad, slot } for a tank built to join a squad
  const s = b.spawns[b.spawnI++ % 4]; b.stock--;
  pending.push({ x: mid(s[0]), y: mid(s[1]), t: wait === undefined ? 0.9 : wait, type: (job && job.type) || uncapped(rollType(wave)), elite: eliteAt.has(spawnNo++), home: b, squad: job && job.squad, slot: job && job.slot });
}
// Which base builds next: one under attack if there is one, otherwise whoever has most left
function nextBuilder() {
  const can = liveBases().filter(b => b.stock > 0 && pending.filter(s => s.home === b && !s.pack).length < 3);
  return can.sort((p, q) => (q.alarmT > 0) - (p.alarmT > 0) || q.stock - p.stock)[0];
}
function gameOver(why, victory) {
  if (state === 'gameover') return;
  state = 'gameover'; overT = 0; overWhy = why; won = !!victory;
  keepBest(); saveAfterGame(victory);
}

function updateParts(dt) {
  for (const p of parts) { p.life -= dt; if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; } }
  parts = parts.filter(p => p.life > 0);
  shake = Math.max(0, shake - dt * 30);
  core.flash = Math.max(0, core.flash - dt); core.safe = Math.max(0, core.safe - dt); coreCall = Math.max(0, coreCall - dt);
  for (const b of bases) { b.flash = Math.max(0, b.flash - dt); b.alarmT = Math.max(0, b.alarmT - dt); }
  if (flash && (flash.t -= dt) <= 0) flash = null;
  const firm = b => (b.urgent ? 2 : b.keep ? 1 : 0);      // an attack on your base beats news of a raid or an ace, which beats everything else
  if (kept && banner && banner !== kept && kept.t > 0.6 && banner.small && firm(banner) < firm(kept)) banner = kept;
  if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
  kept = banner && firm(banner) ? banner : null;
}
// Runs fn for something at (x, y). If nobody can see it there, it makes no sound and doesn't shake the screen.
function offstage(x, y, fn) {
  if (onScreen(x, y, 40)) { fn(); return; }
  const was = [shake, flash, hold], hush = quiet; quiet = true; fn();
  if (quiet) { [shake, flash, hold] = was; } quiet = hush;      // something important, like a hit on your core, can switch quiet off
}
function gameUpdate(dt) {
  levelT += dt; fieldsLeft = 3;
  tanks = enemies.slice();
  for (const p of friends()) tanks.push(p);
  empTimer = Math.max(0, empTimer - dt); jamT = Math.max(0, jamT - dt);
  if (combo.t > 0 && (combo.t -= dt) <= 0) combo.n = 0;

  for (const p of players) {
    if (!p) continue;
    if (p.dead) { if (p.lives > 0) { p.respawn -= dt; if (p.respawn <= 0) spawnPlayer(p); } continue; }
    p.shield = Math.max(0, p.shield - dt); p.rapid = Math.max(0, p.rapid - dt); p.pierce = Math.max(0, p.pierce - dt); p.giant = Math.max(0, p.giant - dt);
    const u = p.up, rapid = p.rapid > 0;
    p.speed = TANK.speed * speedOf(u) * paceFor(0);
    p.maxBullets = POWERS.inAir[u.cannon] + (rapid ? RAPID.shells : 0);
    p.fireDelay = TANK.reload * POWERS.reload[u.cannon] * (rapid ? RAPID.reload : 1);
    p.bulletSpeed = TANK.shell * POWERS.shell[u.cannon] * (rapid ? 1.25 : 1);
    p.dmg = POWERS.dmg[u.blast];
    p.cool -= dt;
    const inp = srcInput(slots[p.idx]);
    if (inp.orderPressed && !consumed.has(slots[p.idx])) nextOrder(p);
    if (p.ice > 0) {      // frozen by a box: every press of fire cracks the ice a bit more
      p.ice -= dt;
      if (inp.firePressed) { p.ice -= BOX.mash; sfx.crack(); burst(p.x, p.y, ICECOL.lite, 5, 90, 0.3); }
      if (p.ice <= 0) { p.ice = 0; p.shield = Math.max(p.shield, 0.6); sfx.clang(); burst(p.x, p.y, ICECOL.lite, 20, 170, 0.5); ring(p.x, p.y, ICECOL.lite, 34); }
      continue;
    }
    // on ice a turn takes a moment: the tank slides on the way it was going first
    if (p.slide > 0 && p.skid <= 0 && inp.dir >= 0 && inp.dir !== p.dir && tileAt(p.x, p.y) === ICE) p.skid = slideTime(p);
    if (p.skid > 0) {
      p.skid -= dt;
      if (tileAt(p.x, p.y) !== ICE || !moveTank(p, p.speed * dt)) p.skid = 0; else p.tread += dt * 3;
      if (p.skid <= 0 && inp.dir >= 0) turn(p, inp.dir);
    } else if (inp.dir >= 0) {
      turn(p, inp.dir);
      if (moveTank(p, p.speed * groundSpeed(p) * dt)) { p.tread += dt * 3; p.slide = tileAt(p.x, p.y) === ICE ? slideTime(p) : 0; }
      else p.slide = 0;
    } else if (p.slide > 0) {
      // on ice the tank keeps going for a moment after the stick or key is let go
      p.slide -= dt;
      if (tileAt(p.x, p.y) === ICE && moveTank(p, p.speed * dt)) p.tread += dt * 3; else p.slide = 0;
    }
    if (inp.fire) fire(p);
    if (inp.bombPressed && !consumed.has(slots[p.idx])) bombButton(p);
    if (inp.swapPressed) switchKit(p);
    if (inp.kitPressed && !consumed.has(slots[p.idx]) && !tryThaw(p)) tryKit(p);
    regrowArmor(p);
    for (const pu of powerups) if (!pu.dead && canGrab(p, pu)) { pu.dead = true; applyPowerup(p, pu.type, pu.x, pu.y, pu.amt); }
  }
  updateRescue(dt);
  updateAllies(dt); updateBoxes(dt); updateDelivery(); updateMagnet(dt); updateRockets(dt); updateFinds(dt); updateSight(dt); giveOrders(dt); updateSquads(dt); updateAceTimer(dt); updateMines();

  if (state === 'playing') {
    spawnTimer -= dt;
    if (boss && !boss.dead && enemies.length + pending.length <= 3) for (const b of liveBases()) if (!b.stock) b.stock = 3;      // a boss never fights alone
    const out = enemies.filter(e => !e.truck && !e.boss && !e.ace).length + pending.length;
    if (spawnTimer <= 0 && out < maxField * DIFF.atHome) {
      const b = nextBuilder();
      if (b) { buildTank(b); spawnTimer = DIFF.gap(wave) * FOE_TECH.factory.gap(foeTech.factory) * (b.alarmT > 0 ? 1.5 : 1); }
    }
    sendTrucks(dt); updatePacks(dt);
  }
  for (const s of pending) {
    if (s.home && s.home.dead) { s.done = true; continue; }
    s.t -= dt;
    if (s.t > 0) continue;
    const free = tanks.every(o => o.dead || Math.abs(o.x - s.x) >= 26 || Math.abs(o.y - s.y) >= 26);
    if (!free && s.near) { const o = pick(s.near); s.x = o.x; s.y = o.y; s.t = 0.2; continue; }
    if (!free && s.t < -0.6) { const [c, r] = (s.home || pick(bases)).spawns[roll(0, 3)]; s.x = mid(c); s.y = mid(r); s.t = 0.3; continue; }      // someone's parked on it: warp in somewhere else
    if (free) { const e = makeEnemy(s.type, s.x, s.y, s.home); enemies.push(e); tanks.push(e); s.done = true; if (s.squad && !s.squad.over) joinSquad(s.squad, e, s.slot); orderT = Math.min(orderT, 0.2); offstage(e.x, e.y, () => { if (s.home && s.home.tech) rankUp(e, s.home.tech); if (s.elite) makeBruiser(e); }); if (s.pack) joinPack(e, s.pack); }
  }
  pending = pending.filter(s => !s.done);

  for (const e of enemies.slice()) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt);
    if (e.beam && (e.beam.t -= dt) <= 0) e.beam = null;
    offstage(e.x, e.y, () => {
      if (e.boss) { updateBoss(e, dt); return; }
      if (e.giant > 0) e.giant -= dt;
      if (empTimer > 0) return;
      if (e.ace) { updateAce(e, dt); return; }
      updateFoe(e, dt);
      if (e.dead) return;
      if (e.type === 'repair') { updateRepair(e, dt); mendRound(e, dt); }
      if (!e.truck) for (const u of powerups) if (!u.dead && !u.safe && Math.abs(u.x - e.x) < 19 && Math.abs(u.y - e.y) < 19) enemyGrab(e, u);
    });
  }
  updateTowers(dt); updateKits(dt); updateBombs(dt);
  updateWalls();

  for (const b of bullets) offstage(b.x, b.y, () => {
    let dist = b.speed * dt;
    bulletCheck(b);
    while (dist > 0 && !b.dead && state !== 'gameover') {
      const s = Math.min(dist, 6); b.x += (b.ux === undefined ? DX[b.dir] : b.ux) * s; b.y += (b.uy === undefined ? DY[b.dir] : b.uy) * s; dist -= s;
      if (b.left !== undefined && (b.left -= s) <= 0) { b.dead = true; burst(b.x, b.y, '#9fb3d1', 3, 50, 0.2); break; }   // shells fizzle out at the end of their range
      bulletCheck(b);
    }
  });
  for (let i = 0; i < bullets.length; i++) for (let j = i + 1; j < bullets.length; j++) {
    const a = bullets[i], b = bullets[j];
    if (a.dead || b.dead || a.team === b.team) continue;
    if (Math.abs(a.x - b.x) < 9 && Math.abs(a.y - b.y) < 9) { a.dead = b.dead = true; burst(a.x, a.y, '#ffffff', 5, 80, 0.25); }
  }
  bullets = bullets.filter(b => !b.dead);
  enemies = enemies.filter(e => !e.dead);
  for (const u of powerups) u.ttl -= dt;
  powerups = powerups.filter(u => !u.dead && u.ttl > 0);
  for (const t of tanks) { const k = Math.min(1, dt * 25); t.rx += (t.x - t.rx) * k; t.ry += (t.y - t.ry) * k; }
  updateParts(dt); updateCamera(dt);
  if (state === 'gameover') return;

  // frozen players have no lives, so they don't count; a pending respawn does
  const anyone = players.some(p => p && (!p.dead || p.lives > 0));
  if (!anyone) { gameOver('BOTH TANKS WERE LOST'); return; }
  // Won: every base is down, or there's no tank left to defend them. On boss levels, the Juggernaut is all that counts.
  const over = boss ? boss.dead : !liveBases().length || (!pending.length && !enemies.some(e => !e.truck) && !bases.some(b => b.stock > 0));
  if (state === 'playing' && over) {
    state = 'clear'; clearT = 3; sfx.clear(); foeKeepsPace(); tries = 0;
    pending = []; for (const e of enemies) if (!e.dead) killEnemy(e, null, true);
    for (const b of liveBases()) offstage(b.x, b.y, () => { wreckHQ(b); sfx.boom(); });      // nobody is left, so what still stands falls too (no bonus for it)
    const healed = core.hp < core.max; core.hp = core.max;
    for (const p of players) if (p) { earn(p, clearCash(wave)); if (!p.frozen) p.lives = Math.max(p.lives, Math.min(LIVES_BACK, p.lives + 2)); }
    // chips and cash that enemies dropped are collected for you; what's hidden on the map stays there
    let rp = CLEAR_RP + (coreHurt ? 0 : FLAWLESS_RP);
    for (const u of powerups) if (u.ttl !== Infinity && !u.dead) { if (u.type === 'chip') { u.dead = true; rp += CHIP_RP; } else if (u.type === 'bag') { u.dead = true; bank.cash += u.amt; } }
    boxes = []; airBombs = [];
    addResearch(rp);
    banner = { text: BOSSES[wave] ? 'JUGGERNAUT DESTROYED' : wonByBases ? 'ALL ENEMY BASES DESTROYED' : 'LEVEL ' + wave + ' CLEARED', sub: '+' + money(clearCash(wave)) + (players[0] && players[1] ? ' cash each' : ' cash') + '  ·  +' + rp + ' research' + (coreHurt ? '' : ' (core untouched)') + (healed ? '  ·  core repaired' : '') + '  ·  ' + Math.round(explored() * 100) + '% explored', t: 3.2 };
  } else if (state === 'clear') { clearT -= dt; if (clearT <= 0) { if (wave >= MAX_LEVEL) gameOver('ALL ' + MAX_LEVEL + ' LEVELS CLEARED', true); else openUpgrades(); } }
}
function update(dt) {
  pollPads(); consumed.clear(); time += dt;
  if (state === 'controls') updateControls(dt);
  else if (state === 'lobby' && wantsControls()) openControls();
  else if (state === 'lobby' || state === 'countdown') {
    handleJoins();
    if (pressed.has('Escape')) { if (!slots[0] && !slots[1]) leaveGame(); slots[0] = slots[1] = null; state = 'lobby'; }
    if (!slots[0] && !slots[1]) state = 'lobby';
    if (state === 'lobby' && saved && (slots[0] || slots[1])) pickStart();
    if (state === 'lobby') { if (joinedPress()) { state = 'countdown'; cd = 3; cdLast = 4; } }
    else {
      cd -= dt;
      const n = Math.ceil(cd);
      if (n !== cdLast && n > 0) { cdLast = n; sfx.tick(); }
      if (cd <= 0) { if (saved && startAt === 0) resumeGame(saved); else newGame(); }
    }
  } else if (state === 'playing' || state === 'clear') {
    handleJoins();
    if (pausePress()) openPause(); else gameUpdate(dt);
  } else if (state === 'paused') {
    updatePause();
  } else if (state === 'upgrade') {
    handleJoins();
    if (pausePress()) openPause(); else { updateUpgrades(dt); updateParts(dt); }
  } else if (state === 'gameover') {
    overT += dt; updateParts(dt);
    if (overT > 1.5 && joinedPress()) state = 'lobby';
  }
  pressed.clear();
}

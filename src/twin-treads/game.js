// Starting levels, game over, and the per-frame update for each screen
// (lobby, controls, playing, paused, upgrade, game over).
'use strict';

// everything back to how it is before level 1
function resetGame() {
  players = [null, null]; tanks = [];
  for (let i = 0; i < 2; i++) if (slots[i]) players[i] = makePlayer(i);
  core = { hp: 3, max: 3, flash: 0, shield: 0 }; teamUp = noTeamUp(); allies = []; lastBox = '';
  bank = { cash: START_CASH * players.filter(Boolean).length, rp: START_RP }; unlocked = new Set();
  won = false; parts = []; shake = 0; combo = { n: 0, t: 0, best: 0 };
  thisRun = false; bench = [null, null]; startAt = 0;
}
function newGame() { resetGame(); startWave(1); }

function startWave(n) {
  wave = n; levelT = 0; twist = twistFor(n); fields.clear(); scars = []; flash = null; orderT = 0; combo.n = combo.t = 0; hq = newHQ(n); genMap(n); buildBase();
  bullets = []; powerups = []; enemies = []; pending = []; empTimer = 0;
  charges = []; decoys = []; strikes = []; bolts = []; jamT = 0; coreHurt = false; spawnNo = 0;
  const bv = BOSSES[n], count = bv ? 14 : Math.min(DIFF.waveCap(n, !!(players[0] && players[1])), 8 + Math.floor(n * 1.5));
  queue = []; boss = null; resetBoxes();
  for (let i = 0; i < count; i++) queue.push(rollType(n));
  eliteAt = planElites(n, count);
  tanks = [];
  let np = 0;
  for (const p of players) if (p) {
    np++; p.hitAt = 0; p.bombT = 0; p.rocketT = 1; refillKits(p);
    if (!p.frozen) spawnPlayer(p);       // frozen partners stay frozen until rescued
  }
  placeFrozen(); thawLeft = teamUp.thaw;
  allies = teamUp.ally ? [makeAlly(teamUp.ally)] : [];
  maxField = Math.min(DIFF.maxField(n), bv ? 3 + np : 2 + np + Math.floor(n / 3));
  core.shield = POWERS.coreShield[teamUp.core]; ringLost = RING.map(() => null); rockets = []; deliveries = 0;
  if (teamUp.walls >= 4) steelUs = POWERS.steelStart;
  spawnTimer = 1.2; spawnIdx = Math.floor(Math.random() * E_SPAWN.length);
  if (bv) { boss = makeEnemy('boss', PW / 2, 32); crush(boss.x, boss.y, boss.h); enemies.push(boss); tanks.push(boss); }
  banner = bv ? { text: n === MAX_LEVEL ? 'FINAL LEVEL' : 'BOSS LEVEL', sub: bv.sub, t: 3 }
              : { text: 'LEVEL ' + n, sub: twist ? TWISTS[twist].name + ': ' + TWISTS[twist].desc.toLowerCase() : 'Destroy their base, or all ' + count + ' tanks', t: twist ? 3 : 2.4 };
  state = 'playing'; sfx.go();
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
  core.flash = Math.max(0, core.flash - dt); if (hq) { hq.flash = Math.max(0, hq.flash - dt); hq.alarmT = Math.max(0, hq.alarmT - dt); }
  if (flash && (flash.t -= dt) <= 0) flash = null;
  if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
}
function gameUpdate(dt) {
  levelT += dt;
  tanks = enemies.slice();
  for (const p of friends()) tanks.push(p);
  empTimer = Math.max(0, empTimer - dt); jamT = Math.max(0, jamT - dt);
  if (combo.t > 0 && (combo.t -= dt) <= 0) combo.n = 0;

  for (const p of players) {
    if (!p) continue;
    if (p.dead) { if (p.lives > 0) { p.respawn -= dt; if (p.respawn <= 0) spawnPlayer(p); } continue; }
    p.shield = Math.max(0, p.shield - dt); p.rapid = Math.max(0, p.rapid - dt); p.pierce = Math.max(0, p.pierce - dt); p.giant = Math.max(0, p.giant - dt);
    const u = p.up, rapid = p.rapid > 0;
    p.speed = TANK.speed * POWERS.speed[u.turbo] * paceFor(0);
    p.maxBullets = POWERS.inAir[u.cannon] + (rapid ? 2 : 0);
    p.fireDelay = TANK.reload * POWERS.reload[u.cannon] * (rapid ? 0.45 : 1);
    p.bulletSpeed = TANK.shell * POWERS.shell[u.cannon] * (rapid ? 1.25 : 1);
    p.dmg = POWERS.dmg[u.blast];
    p.cool -= dt;
    const inp = srcInput(slots[p.idx]);
    if (p.ice > 0) {      // frozen by a box: every press of fire cracks the ice a bit more
      p.ice -= dt;
      if (inp.firePressed) { p.ice -= BOX.mash; sfx.crack(); burst(p.x, p.y, ICECOL.lite, 5, 90, 0.3); }
      if (p.ice <= 0) { p.ice = 0; p.shield = Math.max(p.shield, 0.6); sfx.clang(); burst(p.x, p.y, ICECOL.lite, 20, 170, 0.5); ring(p.x, p.y, ICECOL.lite, 34); }
      continue;
    }
    if (inp.dir >= 0) {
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
  updateAllies(dt); updateBoxes(dt); updateDelivery(); updateMagnet(dt); updateRockets(dt); giveOrders(dt);

  if (state === 'playing') {
    spawnTimer -= dt;
    if (boss && !boss.dead && !queue.length && enemies.length + pending.length <= 2) for (let i = 0; i < 4; i++) queue.push(rollType(wave));
    if (queue.length && spawnTimer <= 0 && enemies.length + pending.length < maxField) {
      const sp = E_SPAWN[spawnIdx++ % E_SPAWN.length];
      pending.push({ x: sp.c * T + 16, y: sp.r * T + 16, t: 0.9, type: uncapped(queue.shift()), elite: eliteAt.has(spawnNo++) });
      spawnTimer = Math.max(DIFF.minGap(wave), 2.4 - wave * 0.08);
    }
  }
  for (const s of pending) {
    s.t -= dt;
    if (s.t > 0) continue;
    const free = tanks.every(o => o.dead || Math.abs(o.x - s.x) >= 26 || Math.abs(o.y - s.y) >= 26);
    if (!free && s.t < -0.6) {      // someone's parked on it: warp in somewhere else
      const sp = E_SPAWN[Math.floor(Math.random() * E_SPAWN.length)]; s.x = sp.c * T + 16; s.y = sp.r * T + 16; s.t = 0.3; continue;
    }
    if (free) { const e = makeEnemy(s.type, s.x, s.y); enemies.push(e); tanks.push(e); s.done = true; orderT = Math.min(orderT, 0.2); if (s.elite) makeElite(e); }
  }
  pending = pending.filter(s => !s.done);

  for (const e of enemies.slice()) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt);
    if (e.beam && (e.beam.t -= dt) <= 0) e.beam = null;
    if (e.boss) { updateBoss(e, dt); continue; }
    if (e.giant > 0) e.giant -= dt;
    if (empTimer > 0) continue;
    updateFoe(e, dt);
    if (e.type === 'repair') updateRepair(e, dt);
    for (const u of powerups) if (!u.dead && Math.abs(u.x - e.x) < 19 && Math.abs(u.y - e.y) < 19) enemyGrab(e, u);
  }
  updateTowers(dt); updateKits(dt); updateBombs(dt);
  updateWalls();

  for (const b of bullets) {
    let dist = b.speed * dt;
    bulletCheck(b);
    while (dist > 0 && !b.dead && state !== 'gameover') {
      const s = Math.min(dist, 6); b.x += (b.ux === undefined ? DX[b.dir] : b.ux) * s; b.y += (b.uy === undefined ? DY[b.dir] : b.uy) * s; dist -= s;
      if (b.left !== undefined && (b.left -= s) <= 0) { b.dead = true; burst(b.x, b.y, '#5ee0c0', 3, 50, 0.2); break; }   // turret shells fizzle out past their range
      bulletCheck(b);
    }
  }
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
  updateParts(dt);
  if (state === 'gameover') return;

  // frozen players have no lives, so they don't count; a pending respawn does
  const anyone = players.some(p => p && (!p.dead || p.lives > 0));
  if (!anyone) { gameOver('BOTH TANKS WERE LOST'); return; }
  if (state === 'playing' && !queue.length && !pending.length && !enemies.length) {
    state = 'clear'; clearT = 3; sfx.clear();
    const took = hq && hq.won;
    if (hq && !hq.dead) { wreckHQ(); sfx.boom(); }      // every tank is gone, so the base falls too (no bonus for it)
    const healed = core.hp < core.max; core.hp = Math.min(core.max, core.hp + 1);
    for (const p of players) if (p) earn(p, clearCash(wave));
    // chips still lying about are collected for you
    let rp = CLEAR_RP + (coreHurt ? 0 : FLAWLESS_RP);
    for (const u of powerups) if (u.type === 'chip' && !u.dead) { u.dead = true; rp += CHIP_RP; ring(u.x, u.y, RP_COL, 30); } else if (u.type === 'bag' && !u.dead) { u.dead = true; bank.cash += u.amt; }
    boxes = []; airBombs = [];
    addResearch(rp);
    banner = { text: (BOSSES[wave] ? 'JUGGERNAUT DESTROYED' : took ? 'ENEMY BASE DESTROYED' : 'LEVEL ' + wave + ' CLEARED'), sub: '+' + money(clearCash(wave)) + (players[0] && players[1] ? ' cash each' : ' cash') + '  ·  +' + rp + ' research' + (coreHurt ? '' : ' (core untouched)') + (healed ? '  ·  core repaired' : ''), t: 3.2 };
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

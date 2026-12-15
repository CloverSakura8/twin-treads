// Starting levels, game over, and the per-frame update for each screen
// (lobby, controls, playing, paused, upgrade, game over).
'use strict';

function newGame() {
  players = [null, null]; tanks = [];
  for (let i = 0; i < 2; i++) if (slots[i]) players[i] = makePlayer(i);
  core = { hp: 3, max: 3, flash: 0, shield: 0 }; teamUp = { core: 0, walls: 0, cshield: 0, turret: 0, maint: 0 }; supplyQ = [];
  won = false; parts = []; shake = 0;
  startWave(1);
}

function startWave(n) {
  wave = n; levelT = 0; genMap(n);
  bullets = []; powerups = []; enemies = []; pending = []; empTimer = 0;
  const bv = BOSSES[n], count = bv ? 14 : Math.min(DIFF.waveCap(n), 8 + Math.floor(n * 1.5));
  queue = []; boss = null;
  for (let i = 0; i < count; i++) queue.push(rollType(n));
  tanks = [];
  let np = 0;
  for (const p of players) if (p) {
    np++; p.fieldLeft = p.up.fieldrep; p.hitAt = 0;
    if (!p.frozen) spawnPlayer(p);       // frozen partners stay frozen until rescued
  }
  placeFrozen();
  maxField = Math.min(DIFF.maxField, bv ? 3 + np : 2 + np + Math.floor(n / 3));
  core.shield = teamUp.cshield; ringLost = RING.map(() => null); maintLeft = teamUp.maint; gun.cool = 1; gun.aim = 0;
  spawnTimer = 1.2; spawnIdx = Math.floor(Math.random() * 3);
  if (bv) { boss = makeEnemy('boss', PW / 2, 32); crush(boss.x, boss.y, boss.h); enemies.push(boss); tanks.push(boss); }
  dropSupplies();
  banner = bv ? { text: n === MAX_LEVEL ? 'FINAL LEVEL' : 'BOSS LEVEL', sub: bv.sub, t: 3 }
              : { text: 'LEVEL ' + n, sub: count + ' hostiles inbound', t: 2.2 };
  state = 'playing'; sfx.go();
}
function gameOver(why, victory) {
  if (state === 'gameover') return;
  state = 'gameover'; overT = 0; overWhy = why; won = !!victory;
  const total = players.reduce((a, p) => a + (p ? p.score : 0), 0);
  if (total > best) { best = total; try { localStorage.setItem('twinTreadsBest', String(best)); } catch (e) {} }
}

function updateParts(dt) {
  for (const p of parts) { p.life -= dt; if (!p.ring) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; } }
  parts = parts.filter(p => p.life > 0);
  shake = Math.max(0, shake - dt * 30);
  core.flash = Math.max(0, core.flash - dt);
  if (banner) { banner.t -= dt; if (banner.t <= 0) banner = null; }
}
function gameUpdate(dt) {
  levelT += dt;
  tanks = enemies.slice();
  for (const p of players) if (p && !p.dead) tanks.push(p);
  empTimer = Math.max(0, empTimer - dt);

  for (const p of players) {
    if (!p) continue;
    if (p.dead) { if (p.lives > 0) { p.respawn -= dt; if (p.respawn <= 0) spawnPlayer(p); } continue; }
    p.shield = Math.max(0, p.shield - dt); p.rapid = Math.max(0, p.rapid - dt); p.pierce = Math.max(0, p.pierce - dt);
    const u = p.up, rapid = p.rapid > 0;
    p.speed = 100 * (1 + 0.1 * u.engine);
    p.maxBullets = 1 + u.barrel + (rapid ? 2 : 0);
    p.fireDelay = 0.28 * Math.pow(0.85, u.reload) * (rapid ? 0.45 : 1);
    p.bulletSpeed = 280 * (1 + 0.2 * u.velocity) * (rapid ? 1.25 : 1);
    p.dmg = 1 + u.damage;
    p.cool -= dt;
    const inp = srcInput(slots[p.idx]);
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
    fieldRepair(p);
    for (const pu of powerups) if (!pu.dead && canGrab(p, pu)) { pu.dead = true; applyPowerup(p, pu.type); }
  }
  updateRescue(dt);

  if (state === 'playing') {
    spawnTimer -= dt;
    if (boss && !boss.dead && !queue.length && enemies.length + pending.length <= 2) for (let i = 0; i < 4; i++) queue.push(rollType(wave));
    if (queue.length && spawnTimer <= 0 && enemies.length + pending.length < maxField) {
      const sp = E_SPAWN[spawnIdx++ % 3];
      pending.push({ x: sp.c * T + 16, y: sp.r * T + 16, t: 0.9, type: uncapped(queue.shift()) });
      spawnTimer = Math.max(DIFF.minGap, 2.4 - wave * 0.08);
    }
  }
  for (const s of pending) {
    s.t -= dt;
    if (s.t > 0) continue;
    const free = tanks.every(o => o.dead || Math.abs(o.x - s.x) >= 26 || Math.abs(o.y - s.y) >= 26);
    if (free || s.t < -2) { const e = makeEnemy(s.type, s.x, s.y); enemies.push(e); tanks.push(e); s.done = true; }
  }
  pending = pending.filter(s => !s.done);

  for (const e of enemies) {
    if (e.dead) continue;
    e.flash = Math.max(0, e.flash - dt);
    if (e.beam && (e.beam.t -= dt) <= 0) e.beam = null;
    if (e.boss) { updateBoss(e, dt); continue; }
    if (empTimer > 0) continue;
    e.cool -= dt; e.think -= dt;
    const moved = moveTank(e, e.speed * groundSpeed(e) * dt);
    if (moved) { e.blocked = 0; e.tread += dt * 3 * e.speed / 100; } else e.blocked += dt;
    if (e.skid > 0) { e.skid -= dt; if (e.skid <= 0 || !moved) { e.skid = 0; turn(e, e.skidTo); e.blocked = 0; } }
    else if (e.blocked > 0.25 && wallAhead(e) && Math.random() < 0.6) { fire(e); e.blocked = 0.01; }
    else if (e.think <= 0 || e.blocked > 0.25) { chooseDir(e); e.think = 0.8 + Math.random() * 2.2; e.blocked = 0; }
    if (e.cool <= 0 && Math.random() < e.fireRate * dt) fire(e);
    if (e.type === 'repair') updateRepair(e, dt);
  }
  updateTurret(dt);
  updateMaintenance();

  for (const b of bullets) {
    let dist = b.speed * dt;
    bulletCheck(b);
    while (dist > 0 && !b.dead && state !== 'gameover') {
      const s = Math.min(dist, 6); b.x += DX[b.dir] * s; b.y += DY[b.dir] * s; dist -= s;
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
    const healed = core.hp < core.max; core.hp = Math.min(core.max, core.hp + 1);
    for (const p of players) if (p) p.score += 250 * wave;
    banner = { text: (BOSSES[wave] ? 'JUGGERNAUT DESTROYED' : 'LEVEL ' + wave + ' CLEARED'), sub: '+' + 250 * wave + ' each' + (healed ? '  ·  core repaired' : ''), t: 3.2 };
  } else if (state === 'clear') { clearT -= dt; if (clearT <= 0) { if (wave >= MAX_LEVEL) gameOver('ALL ' + MAX_LEVEL + ' LEVELS CLEARED', true); else openUpgrades(); } }
}
function update(dt) {
  pollPads(); consumed.clear(); time += dt;
  if (state === 'controls') updateControls(dt);
  else if (state === 'lobby' && wantsControls()) openControls();
  else if (state === 'lobby' || state === 'countdown') {
    handleJoins();
    if (pressed.has('Escape')) { slots[0] = slots[1] = null; state = 'lobby'; }
    if (!slots[0] && !slots[1]) state = 'lobby';
    if (state === 'lobby') { if (joinedPress()) { state = 'countdown'; cd = 3; cdLast = 4; } }
    else {
      cd -= dt;
      const n = Math.ceil(cd);
      if (n !== cdLast && n > 0) { cdLast = n; sfx.tick(); }
      if (cd <= 0) newGame();
    }
  } else if (state === 'playing' || state === 'clear') {
    handleJoins();
    if (pausePress()) { prevState = state; state = 'paused'; } else gameUpdate(dt);
  } else if (state === 'paused') {
    if (wantsControls()) openControls();
    else { handleJoins(); if (pausePress() || joinedPress()) state = prevState; }
  } else if (state === 'upgrade') {
    handleJoins(); updateUpgrades(dt); updateParts(dt);
  } else if (state === 'gameover') {
    overT += dt; updateParts(dt);
    if (overT > 1.5 && joinedPress()) state = 'lobby';
  }
  pressed.clear();
}

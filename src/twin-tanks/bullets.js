// Bullet hits against walls, the core and tanks.
'use strict';

// something that would destroy one of your tanks: shields, ice, giants and plating all take the hit first
function hitFriend(t, x, y, punch) {
  t.hitAt = levelT;
  if (t.shield > 0) { sfx.clang(); burst(x, y, '#7db8ff', 6, 100, 0.3); }
  else if (t.ice > 0) { t.ice = 0; t.shield = 0.8; sfx.clang(); burst(x, y, ICECOL.lite, 18, 160, 0.5); }
  else if (t.giant > 0) { if (--t.giantHp <= 0) t.giant = 0; t.shield = 0.35; sfx.clang(); burst(x, y, '#ffd84d', 14, 160, 0.4); if (!t.ai) rumble(t, 0.5, 120); }
  else if (t.armor > 0) { t.armor = Math.max(0, t.armor - (punch || 1)); t.shield = 0.8; sfx.clang(); burst(x, y, '#cfe0ff', 12, 140, 0.35); if (!t.ai) rumble(t, 0.5, 150); }
  else if (t.ai) killAlly(t);
  else killPlayer(t);
}

function callHome() {
  if (coreCall > 0 || core.hp <= 0 || players.some(p => p && !p.dead && tileGap(p, corePos()) < 9)) return;
  coreCall = 9; const hush = quiet; quiet = false; sfx.alarm(); quiet = hush; banner = { text: 'YOUR BASE IS UNDER ATTACK', sub: gates.length ? 'Warp gates lead straight home' : 'Get back, or put your AI tanks on guard', t: 2.4, small: true, urgent: true, col: '#ff6b6b' };
}
function damageCore() {
  if (core.hp <= 0 || core.safe > 0) return;      // a few seconds' grace after each hit
  quiet = false;                                   // you always hear this, wherever you are
  const x = CORE.c * T + 16, y = CORE.r * T + 16;
  if (core.shield > 0) {                           // Core Shield soaks up the first hit of the level
    core.shield--; core.flash = 0.8; core.safe = CORE_GRACE; sfx.clang(); ring(x, y, '#7db8ff', 46); burst(x, y, '#7db8ff', 14, 140, 0.5); callHome();
    return;
  }
  if (teamUp.walls >= 4) { steelUs = Math.max(steelUs, POWERS.steelHit); rebuildRing(RING, false); }
  core.hp--; core.flash = 0.8; core.safe = CORE_GRACE; coreHurt = true; flash = { t: 0.2, col: '#ff3b3b' }; freezeFrame(0.06); sfx.core(); shake = Math.max(shake, 10);
  burst(x, y, '#ffffff', 16, 160, 0.6);
  for (const p of players) if (p) rumble(p, 0.7, 250);
  callHome();
  if (core.hp <= 0) { burst(x, y, '#ff6b6b', 60, 260, 1.2); ring(x, y, '#ffffff', 90); sfx.bigboom(); shake = 18; gameOver('THE CORE WAS DESTROYED'); }
}
function bulletCheck(b) {
  if (b.x < 0 || b.y < 0 || b.x > PW || b.y > PH) { b.dead = true; burst(b.x, b.y, '#9fb3d1', 3, 60, 0.25); return; }
  // half the shell's width, square to the way it's flying (tower shells fly at any angle: ux, uy)
  const wide = b.ux === undefined ? 5 : 2, px = wide * -(b.uy === undefined ? DY[b.dir] : b.uy), py = wide * (b.ux === undefined ? DX[b.dir] : b.ux);
  let hit = false, hard = false, lc = -1, lr = -1;
  for (const s of [-1, 1]) {
    const c = Math.floor((b.x + px * s) / T), r = Math.floor((b.y + py * s) / T);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS || (c === lc && r === lr)) continue;
    lc = c; lr = r;
    if (c === CORE.c && r === CORE.r) { hit = hard = true; if (b.team === 1 && !b.owner.pack) damageCore(); else sfx.clang(); continue; }      // packs are after you, not the core
    const t = grid[r][c];
    if (t === HQ_TILE) { hit = hard = true; if (b.team === 0) hurtHQ(baseAt(c, r), Math.min(HQ.maxHit, b.dmg), b.owner); else sfx.clang(); continue; }
    // walls that are steel for now (from a box)
    if (t === WALL && ((steelUs > 0 && isRing(c, r)) || (steelThem > 0 && isFoeRing(c, r)))) { hit = hard = true; burst(b.x, b.y, '#cfe0ff', 4, 90, 0.25); sfx.clang(); continue; }
    if (b.team === 1 && t === WALL && isFoeRing(c, r)) { hit = hard = true; continue; }      // enemies don't knock down their own base
    if (b.team === 0 && t === WALL && isRing(c, r)) { hit = hard = true; continue; }      // you can't knock down your own walls either
    if (b.soft && (t === WALL || t === SANDBAG)) { hit = hard = true; continue; }      // tower shells never chip your own walls
    if (t === TOWER) {
      // shells pass over turrets on their own side and wreck the other side's
      const tw = towerAt(c, r);
      if (tw && tw.team === 1 - b.team) { hit = hard = true; hitTower(tw, b.team === 0 ? b.dmg : Math.max(b.wallDmg ? 2 : 1, punch() - 1), b.owner); }
    } else if (t === WALL) {
      hit = true;
      wallHp[r][c] -= b.pierce ? 9 : Math.max(b.dmg, b.wallDmg || 0);     // Siege shells hit brick for 2
      if (wallHp[r][c] <= 0) { if (b.team === 1 && isRing(c, r)) callHome(); breakWall(c, r); }
      else burst(b.x, b.y, '#e0a56b', 4, 80, 0.3);
      sfx.wall();
    } else if (t === SANDBAG) {
      // sandbags soak up a shell and fall apart (piercing shells carry on, as they do through brick)
      hit = true;
      if (--wallHp[r][c] <= 0) { grid[r][c] = EMPTY; wallHp[r][c] = 0; mapDirty = true; burst(c * T + 16, r * T + 16, '#c8b07a', 10, 100, 0.45); }
      sfx.wall();
    } else if (t === BLOCK) { hit = hard = true; burst(b.x, b.y, '#cfe0ff', 4, 90, 0.25); sfx.clang(); }
  }
  if (hit && (hard || !b.pierce)) { b.dead = true; if (b.team === 0 && !b.side && !b.owner.turret && rankOf(b.owner, 'blast') >= 2) shellPowers(b, null); return; }
  if (b.team === 1) for (const d of decoys) if (d.hp > 0 && Math.abs(b.x - d.x) < 15 && Math.abs(b.y - d.y) < 15) { d.hp--; d.hit = 0.2; b.dead = true; burst(b.x, b.y, UPG.decoy.col, 6, 90, 0.3); sfx.clang(); return; }
  for (const t of tanks) {
    if (t.dead || t.team === b.team) continue;
    if (Math.abs(b.x - t.x) < t.h + 2 && Math.abs(b.y - t.y) < t.h + 2) {
      if (b.hits && b.hits.has(t)) continue;
      if (t.team === 0) {
        b.dead = true; hitFriend(t, b.x, b.y, punch());
      } else {
        // Guardians take one less damage (at least 1) from shells hitting them head-on
        const front = t.type === 'guardian' && b.dir === (t.dir + 2) % 4;
        const did = hurtEnemy(t, front ? Math.max(1, b.dmg - 1) : b.dmg, b.owner);
        if (b.team === 0 && !b.side && !b.owner.turret && !b.owner.ai) shellPowers(b, t);
        if (did === 'guard') { b.dead = true; return; }
        if (did === 'hurt') { sfx.clang(); burst(b.x, b.y, front ? ETYPES.guardian.lite : '#ffffff', front ? 9 : 5, 90, 0.3); }
        if (b.pierce) (b.hits || (b.hits = new Set())).add(t); else b.dead = true;
      }
      if (b.dead) return;
    }
  }
}

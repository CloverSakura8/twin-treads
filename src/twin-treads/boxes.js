// Boxes that parachute into the middle of the arena. Either side can take one, and whatever is inside happens to
// the other side: freeze them and you're winning, let them get it and you're the ones in the ice.
'use strict';

function boxGap() { return (BOX.gap - Math.min(3, wave * 0.1)) * (twist === 'bonanza' ? 0.5 : 1); }
function resetBoxes() { boxes = []; airBombs = []; boxT = BOX.first * (twist === 'bonanza' ? 0.6 : 1); steelUs = steelThem = rushUs = rushThem = 0; }
// a tile in the middle rows that's about as far for you as it is for them
function boxSpot() {
  const spots = [];
  for (let r = 5; r <= 9; r++) for (let c = 3; c <= 17; c++) {
    const g = grid[r][c];
    if (g === WALL || g === BLOCK || g === WATER || g === TOWER || g === CANOPY) continue;
    if (boxes.some(b => Math.hypot(b.x / T - c, b.y / T - r) < 4)) continue;
    spots.push([c, r]);
  }
  let best = null, bk = 1e9;
  for (let i = 0; i < 14 && spots.length; i++) {
    const [c, r] = spots.splice(Math.floor(Math.random() * spots.length), 1)[0], us = makeField(c, r, 0), them = makeField(c, r, 1);
    const a = Math.min(us[P_SPAWN[0].r * COLS + P_SPAWN[0].c], us[P_SPAWN[1].r * COLS + P_SPAWN[1].c]), b = Math.min(them[3 * COLS + 7], them[3 * COLS + 13], them[5], them[15]);
    if (a >= 1e5 || b >= 1e5) continue;
    const k = Math.abs(a - b) + Math.random() * 3;
    if (k < bk) { bk = k; best = { x: c * T + 16, y: r * T + 16 }; }
  }
  return best;
}
function rollBox() {
  if (wave === 1 && !lastBox) return 'freeze';
  const keys = Object.keys(BOXES).filter(k => k !== lastBox && (k !== 'steel' || !BOSSES[wave]) && (k !== 'cash' || bank.cash > 300));
  let r = Math.random() * keys.reduce((a, k) => a + BOXES[k].w, 0), i = 0;
  while (i < keys.length - 1 && r > BOXES[keys[i]].w) r -= BOXES[keys[i++]].w;
  return keys[i];
}
function updateBoxes(dt) {
  steelUs = Math.max(0, steelUs - dt); steelThem = Math.max(0, steelThem - dt); rushUs = Math.max(0, rushUs - dt); rushThem = Math.max(0, rushThem - dt);
  if (state === 'playing') {
    if (boxes.filter(b => !b.mine).length < (twist === 'bonanza' ? 2 : 1)) boxT -= dt;
    if (boxT <= 0) {
      boxT = boxGap();
      const s = boxSpot();
      if (s) { const kind = rollBox(); lastBox = kind; boxes.push({ x: s.x, y: s.y, kind, fall: BOX.fall, ttl: BOX.ttl }); sfx.drop(); orderT = Math.min(orderT, 0.3); }
    }
  }
  for (const b of boxes) {
    if (b.fall > 0) { b.fall -= dt; if (b.fall <= 0) { sfx.place(); ring(b.x, b.y, BOXES[b.kind].col, 40); burst(b.x, b.y, '#9fb3d1', 10, 90, 0.4); } continue; }
    b.ttl -= dt;
    for (const t of b.mine ? friends() : [...friends(), ...enemies]) if (!t.dead && !t.boss && Math.abs(t.x - b.x) < 21 && Math.abs(t.y - b.y) < 21 && !(t.ice > 0) && !(t.team === 1 && empTimer > 0)) { b.ttl = 0; openBox(b.kind, t); break; }
  }
  boxes = boxes.filter(b => b.ttl > 0);
  for (const b of airBombs) if ((b.t -= dt) <= 0) { if (b.side === 0) { explode(b.x, b.y, BOX.bombR, 2, b.by); knockWalls(b.x, b.y); } else foeBlast(b.x, b.y); }
  airBombs = airBombs.filter(b => b.t > 0);
}
function knockWalls(x, y) {
  const c = cell(x), r = cell(y);
  if (grid[r] && grid[r][c] === WALL && !isRing(c, r) && !(isFoeRing(c, r) && steelThem > 0)) breakWall(c, r);
}
// an enemy bomb: hurts your tanks, chips your towers and the bricks round the core, but not the core itself
function foeBlast(x, y) {
  burst(x, y, '#ff7a5a', 24, 210, 0.5); ring(x, y, '#ffd0c4', BOX.bombR + 8); sfx.boom(); shake = Math.max(shake, 6); scorch(x, y, 15);
  for (const p of friends()) if (Math.hypot(p.x - x, p.y - y) < BOX.bombR + 5) hitFriend(p, p.x, p.y);
  for (const t of towers.slice()) if (t.team === 0 && Math.hypot(t.x - x, t.y - y) < BOX.bombR + 6) hitTower(t, 1);
  const c = cell(x), r = cell(y);
  if (grid[r] && grid[r][c] === WALL && !(isRing(c, r) && steelUs > 0) && !isFoeRing(c, r) && --wallHp[r][c] <= 0) breakWall(c, r);
}
function rebuildRing(ringTiles, foe) {
  ringTiles.forEach(([c, r], i) => {
    const x = c * T + 16, y = r * T + 16;
    if (tileTaken(x, y)) return;
    grid[r][c] = WALL; wallHp[r][c] = tileHp(WALL, c, r); if (!foe) ringLost[i] = null; ring(x, y, '#dfe7f5', 22);
  });
}
function openBox(kind, t) {
  const B = BOXES[kind], us = t.team === 0, ours = friends();
  ring(t.x, t.y, B.col, 70); burst(t.x, t.y, B.col, 26, 200, 0.6); flash = { t: 0.18, col: us ? B.col : '#ff5a4a' };
  if (us) sfx.boxUs(); else sfx.boxThem();
  let sub = us ? B.us : B.them; const more = us ? lasting() : 1;
  if (kind === 'freeze') {
    sfx.freeze();
    if (us) { empTimer = BOX.freezeThem * more; for (const e of enemies) if (!e.boss) ring(e.x, e.y, ICECOL.lite, 28); }
    else { jamT = BOX.freezeUs; for (const p of ours) { p.ice = BOX.freezeUs; ring(p.x, p.y, ICECOL.lite, 34); if (!p.ai) rumble(p, 0.6, 300); } }
  } else if (kind === 'bombs') {
    const at = [];
    if (us) {
      for (const e of enemies.filter(e => !e.dead).slice(0, 5)) at.push([e.x + DX[e.dir] * 14, e.y + DY[e.dir] * 14]);
      if (hq && !hq.dead) at.push([hq.x, hq.y + 32], [hq.x - 32, hq.y + 32], [hq.x + 32, hq.y + 32], [hq.x, hq.y]);
    } else {
      for (const p of ours) at.push([p.x, p.y], [p.x + (Math.random() - 0.5) * 90, p.y + (Math.random() - 0.5) * 90]);
      for (let i = 0; i < 4; i++) { const [c, r] = RING[Math.floor(Math.random() * RING.length)]; at.push([c * T + 16, r * T + 16]); }
    }
    at.forEach(([x, y], i) => airBombs.push({ x: Math.max(8, Math.min(PW - 8, x)), y: Math.max(8, Math.min(PH - 8, y)), t: BOX.fuse + i * 0.09, side: us ? 0 : 1, by: t }));
    sfx.jet();
  } else if (kind === 'giant') { t.giant = BOX.giant * more; if (us) t.giantHp = 3; else { t.guard = Math.max(t.guard, 3); t.hp += 1; } }
  else if (kind === 'backup') {
    if (us) allies.push(makeAlly(Math.min(3, 1 + Math.floor(wave / 15)), t));
    else for (const x of [t.x < PW / 2 ? 5 : 15, t.x < PW / 2 ? 0 : 20]) pending.push({ x: x * T + 16, y: 16, t: 0.9, type: uncapped(rollType(wave)), elite: false });
  } else if (kind === 'steel') { if (us) { steelUs = Math.max(steelUs, BOX.steel * more); rebuildRing(RING, false); } else if (hq && !hq.dead) { steelThem = BOX.steel; rebuildRing(FOE_RING, true); } }
  else if (kind === 'cash') {
    const n = 800 + 150 * wave;
    if (us) { bank.cash += n; popup(t.x, t.y - 16, '+' + money(n), CASH_COL, 16); }
    else { const got = Math.floor(Math.min(n, bank.cash * 0.3)); bank.cash -= got; t.bag = (t.bag || 0) + got; if (!t.loot.includes('bag')) t.loot.push('bag'); sub = 'They took ' + money(got) + '. Destroy that tank to get it back!'; }
  } else if (kind === 'rush') { if (us) rushUs = BOX.rush * more; else rushThem = BOX.rush; }
  banner = { text: (us ? 'YOU GOT ' : 'THEY GOT ') + B.name, sub, t: 2.2, small: true, col: us ? B.col : '#ff8a7a' };
}
// how fast a side's tanks go right now: the rush box, and the turbo twist
function paceFor(side) { return ((side === 0 ? rushUs : rushThem) > 0 ? 1.35 : 1) * (twist === 'turbo' ? 1.3 : 1); }

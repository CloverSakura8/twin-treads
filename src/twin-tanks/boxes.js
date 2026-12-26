// Boxes that parachute down somewhere near the fighting. Either side can take one, and whatever is inside happens to
// the other side: freeze them and you're winning, let them get it and you're the ones in the ice.
'use strict';

function boxGap() { return (BOX.gap - Math.min(3, wave * 0.1)) * (twist === 'bonanza' ? 0.5 : 1); }
function resetBoxes() { boxes = []; airBombs = []; boxT = BOX.first * (twist === 'bonanza' ? 0.6 : 1); steelUs = steelThem = rushUs = rushThem = 0; }
// open ground a short drive from one of you, so there's a race for it but it's never miles away
function boxSpot() {
  const p = pick(players.filter(q => q && !q.dead)); if (!p) return null;
  const m = reachMap(clampC(cell(p.x)), clampR(cell(p.y)), 15), spots = m.q.filter(([c, r]) => m.at(c, r) >= 6 && (grid[r][c] === EMPTY || grid[r][c] === ICE) && !spawnCell(c, r) && !boxes.some(b => Math.hypot(b.x / T - c, b.y / T - r) < 5) && !bases.some(b => !b.dead && Math.hypot(b.c - c, b.r - r) < 6));
  if (!spots.length) return null;
  const [c, r] = pick(spots); return { x: mid(c), y: mid(r) };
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
      if (s) { const kind = rollBox(); lastBox = kind; boxes.push({ x: s.x, y: s.y, kind, fall: BOX.fall, ttl: BOX.ttl }); sfx.drop(); orderT = Math.min(orderT, 0.3); if (wave < 3 && !(banner && banner.t > 0.6)) banner = { text: BOXES[kind].name + ' BOX', sub: 'Follow the arrow and get there first', t: 1.6, small: true, col: BOXES[kind].col }; }
    }
  }
  for (const b of boxes) {
    if (b.fall > 0) { b.fall -= dt; if (b.fall <= 0) { sfx.place(); ring(b.x, b.y, BOXES[b.kind].col, 40); burst(b.x, b.y, '#9fb3d1', 10, 90, 0.4); } continue; }
    b.ttl -= dt;
    if (b.ttl > 0) for (const t of b.mine ? friends() : [...friends(), ...enemies]) if (!t.dead && !t.boss && !t.truck && Math.abs(t.x - b.x) < 21 && Math.abs(t.y - b.y) < 21 && !(t.ice > 0) && !(t.team === 1 && empTimer > 0)) { b.ttl = 0; openBox(b.kind, t); break; }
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
    grid[r][c] = WALL; wallHp[r][c] = tileHp(WALL, c, r); mapDirty = true; if (!foe) ringLost[i] = null; ring(x, y, '#dfe7f5', 22);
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
      for (const e of enemies.filter(e => !e.dead).sort((a, b) => tileGap(a, t) - tileGap(b, t)).slice(0, 7)) at.push([e.x + DX[e.dir] * 14, e.y + DY[e.dir] * 14]);
      const h = nearestBase(t.x, t.y, 24 * T); if (h) at.push([h.x, h.y + 32], [h.x - 32, h.y], [h.x + 32, h.y], [h.x, h.y - 32], [h.x, h.y]);
    } else {
      for (const p of ours) at.push([p.x, p.y], [p.x + (Math.random() - 0.5) * 90, p.y + (Math.random() - 0.5) * 90]);
      for (let i = 0; i < 4; i++) { const [c, r] = pick(RING); at.push([mid(c), mid(r)]); }
    }
    at.forEach(([x, y], i) => airBombs.push({ x: Math.max(8, Math.min(PW - 8, x)), y: Math.max(8, Math.min(PH - 8, y)), t: BOX.fuse + i * 0.09, side: us ? 0 : 1, by: t }));
    sfx.jet();
  } else if (kind === 'giant') { t.giant = BOX.giant * more; if (us) t.giantHp = 3; else { t.guard = Math.max(t.guard, 3); t.hp += 1; } }
  else if (kind === 'backup') {
    if (us) allies.push(makeAlly(Math.min(3, 1 + Math.floor(wave / 15)), t));
    else { const h = nearestBase(t.x, t.y, 1e9); for (let i = 0; i < 3 && h; i++) { h.stock++; buildTank(h); } }
  } else if (kind === 'steel') { if (us) { steelUs = Math.max(steelUs, BOX.steel * more); rebuildRing(RING, false); } else { steelThem = BOX.steel; for (const b of liveBases()) rebuildRing([...b.ring, ...b.walls.filter(w => !w[2])], true); } }
  else if (kind === 'cash') {
    const n = 800 + 150 * wave;
    if (us) { bank.cash += n; popup(t.x, t.y - 16, '+' + money(n), CASH_COL, 16); }
    else { const got = Math.floor(Math.min(n, bank.cash * 0.3)); bank.cash -= got; t.bag = (t.bag || 0) + got; if (!t.loot.includes('bag')) t.loot.push('bag'); sub = 'They took ' + money(got) + '. Destroy that tank to get it back!'; }
  } else if (kind === 'rush') { if (us) rushUs = BOX.rush * more; else rushThem = BOX.rush; }
  banner = { text: (us ? 'YOU GOT ' : 'THEY GOT ') + B.name, sub, t: 2.2, small: true, col: us ? B.col : '#ff8a7a' };
}
// how fast a side's tanks go right now: the rush box, and the turbo twist
function paceFor(side) { return ((side === 0 ? rushUs : rushThem) > 0 ? 1.35 : 1) * (twist === 'turbo' ? 1.3 : 1); }

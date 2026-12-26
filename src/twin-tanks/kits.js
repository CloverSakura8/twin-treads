// The special kit players carry: one button uses the selected kit, another switches between the ones they own.
// Every kit's charges refill at the start of a level.
'use strict';

const KIT_KEYS = Object.keys(KITS);
function ownedKits(p) { return KIT_KEYS.filter(k => p.up[k] > 0); }
function refillKits(p) {
  p.kits = {};
  for (const k of ownedKits(p)) p.kits[k] = KITS[k].uses[p.up[k] - 1];
  if (!p.kits[p.kitSel]) p.kitSel = ownedKits(p)[0] || null;
}
function switchKit(p) {
  const own = ownedKits(p);
  if (!own.length) return;
  p.kitSel = own[(own.indexOf(p.kitSel) + 1) % own.length]; sfx.tick();
  popup(p.x, p.y - 20, UPG[p.kitSel].short + ' x' + p.kits[p.kitSel], UPG[p.kitSel].col);
}
// The first tile in front of the tank that the tank isn't standing on.
function tileAhead(p) {
  for (let k = p.h + 4; k <= p.h + 36; k += 8) {
    const c = Math.floor((p.x + DX[p.dir] * k) / T), r = Math.floor((p.y + DY[p.dir] * k) / T);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return null;
    if (Math.abs(c * T + 16 - p.x) >= 16 + p.h - 1 || Math.abs(r * T + 16 - p.y) >= 16 + p.h - 1) return { c, r, x: c * T + 16, y: r * T + 16 };
  }
  return null;
}
// open ground, away from every spawn point, with nobody standing on it
function canBuild(s) {
  if (!s || spawnCell(s.c, s.r) || (s.c === CORE.c && s.r === CORE.r)) return false;
  const g = grid[s.r][s.c];
  if (g === WALL || g === BLOCK || g === WATER || g === TOWER || g === HQ_TILE) return false;
  if (players.some(p => p && p.mark && Math.abs(p.mark.x - s.x) < 28 && Math.abs(p.mark.y - s.y) < 28)) return false;
  if (Math.hypot(s.x - homeGate().x, s.y - homeGate().y) < 40 || gates.some(o => Math.hypot(s.x - o.x, s.y - o.y) < 40)) return false;
  return !tanks.some(t => !t.dead && Math.abs(t.x - s.x) < 15 + t.h && Math.abs(t.y - s.y) < 15 + t.h);
}
const useKit = {
  sentry(p) {
    const s = tileAhead(p), old = s && towerAt(s.c, s.r);
    if (old && old.kind === 'sentry') {       // pick it back up
      removeTower(old); ring(s.x, s.y, old.col, 26); sfx.build(); p.kits.sentry++; return false;
    }
    if (p.kits.sentry <= 0 || !canBuild(s)) return null;
    addTower('sentry', s.c, s.r); ring(s.x, s.y, UPG.sentry.col, 34); burst(s.x, s.y, '#9fb0c8', 10, 90, 0.4); sfx.build();
    return true;
  },
  nova(p) {
    if (p.kits.nova <= 0) return null;
    shockwave(p); return true;
  },
  decoy(p) {
    if (p.kits.decoy <= 0) return null;
    decoys.push({ x: p.x, y: p.y, dir: p.dir, p, t: KITS.decoy.time, hp: KITS.decoy.hp, hit: 0 });
    ring(p.x, p.y, UPG.decoy.col, 40); sfx.decoy();
    return true;
  },
  strike(p) {
    if (p.kits.strike <= 0) return null;
    const K = KITS.strike, dx = DX[p.dir], dy = DY[p.dir], bombs = [];
    for (let k = 52; k < 17 * T; k += K.step) {
      const x = p.x + dx * k, y = p.y + dy * k;
      if (x < 4 || y < 4 || x > PW - 4 || y > PH - 4) break;
      bombs.push({ x, y, k, done: false });
    }
    if (!bombs.length) return null;
    // the top rank sends three planes side by side
    for (const o of p.up.strike >= 3 ? [-1, 0, 1] : [0]) {
      const sx = dy ? o * 46 : 0, sy = dx ? o * 46 : 0;
      strikes.push({ x: p.x + sx, y: p.y + sy, dir: p.dir, k: -260 - Math.abs(o) * 60, bombs: bombs.map(b => ({ ...b, x: b.x + sx, y: b.y + sy })).filter(b => b.x > 4 && b.y > 4 && b.x < PW - 4 && b.y < PH - 4), p, end: bombs[bombs.length - 1].k + 330 });
    }
    sfx.jet();
    return true;
  },
};
function tryKit(p) {
  if (!p.kitSel) return;
  const r = useKit[p.kitSel](p);
  if (r === null) { sfx.nope(); if (p.kits[p.kitSel] <= 0) popup(p.x, p.y - 20, 'NONE LEFT', '#ff8a7a'); return; }
  if (r) p.kits[p.kitSel]--;
}
function updateKits(dt) {
  for (const d of decoys) {
    d.t -= dt; d.hit = Math.max(0, d.hit - dt);
    if (d.t <= 0 || d.hp <= 0) { d.dead = true; const k = Math.max(0, d.p.up.decoy - 1); explode(d.x, d.y, KITS.decoy.r[k], KITS.decoy.dmg[k], d.p); }
  }
  decoys = decoys.filter(d => !d.dead);
  for (const s of strikes) {
    s.k += KITS.strike.speed * dt;
    for (const b of s.bombs) if (!b.done && s.k >= b.k) {
      b.done = true;
      explode(b.x, b.y, KITS.strike.r, KITS.strike.dmg[Math.max(0, s.p.up.strike - 1)], s.p);
      const c = Math.floor(b.x / T), r = Math.floor(b.y / T);
      if (grid[r] && !isRing(c, r) && (grid[r][c] === WALL || grid[r][c] === SANDBAG)) breakWall(c, r);
    }
  }
  strikes = strikes.filter(s => s.k < s.end);
}
// the decoy an enemy is falling for, if one is close enough
function decoyFor(e) {
  let best = null, bd = KITS.decoy.lure * T;
  for (const d of decoys) { const k = Math.abs(d.x - e.x) + Math.abs(d.y - e.y); if (k < bd) { bd = k; best = d; } }
  return best;
}

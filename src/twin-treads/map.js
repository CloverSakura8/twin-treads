// Level layout generation, tile collision, terrain effects, and finding reachable tiles
// (for rescue markers and Supply Drops).
'use strict';

function isRing(c, r) { return RING.some(([a, b]) => a === c && b === r); }
function tileHp(t, c, r) { return t === WALL ? (isRing(c, r) ? 2 + teamUp.walls : isFoeRing(c, r) ? hqWall(wave) : 2) : t === SANDBAG ? TERRAIN.sandbag.hp : 0; }
function pickTerrain(kinds) {
  let r = Math.random() * kinds.reduce((a, k) => a + TERRAIN[k].w, 0), i = 0;
  while (i < kinds.length - 1 && r > TERRAIN[kinds[i]].w) r -= TERRAIN[kinds[i++]].w;
  return TERRAIN[kinds[i]].tile;
}
function genMap(n) {
  const kinds = Object.keys(TERRAIN).filter(k => n >= TERRAIN[k].from), bossLvl = !!BOSSES[n];
  for (let attempt = 0; attempt < 200; attempt++) {
    const g = Array.from({ length: ROWS }, () => new Array(COLS).fill(EMPTY));
    const pieces = 15 + Math.min(n, 9);
    // a few of the usual pieces become new terrain instead; the total number of pieces doesn't change
    const special = new Set(), extra = kinds.length ? Math.floor(pieces * terrainShare(n)) : 0;
    while (special.size < extra) special.add(Math.floor(Math.random() * pieces));
    for (let i = 0; i < pieces; i++) {
      let type, len = 2 + Math.floor(Math.random() * 4), thick = 1;
      if (special.has(i)) {
        type = pickTerrain(kinds);
        if (type === SANDBAG) len = 2 + Math.floor(Math.random() * 3);
        else { thick = Math.random() < 0.55 ? 2 : 1; if (type === RUBBLE) len = 2 + Math.floor(Math.random() * 2); }
      } else {
        const r = Math.random();
        type = r < 0.58 ? WALL : r < 0.73 ? BLOCK : r < 0.85 ? WATER : CANOPY;
        thick = (type === CANOPY || type === WATER) && Math.random() < 0.5 ? 2 : 1;
      }
      const horiz = Math.random() < 0.5;
      const c0 = Math.floor(Math.random() * 11), r0 = 1 + Math.floor(Math.random() * 12);
      for (let k = 0; k < len; k++) for (let t = 0; t < thick; t++) {
        const cc = horiz ? c0 + k : c0 + t, rr = horiz ? r0 + t : r0 + k;
        if (cc < 0 || cc > 10 || rr < 1 || rr > 12) continue;
        // boss levels: steel and water in the boss's rows become brick so it can crush its way through
        const tt = bossLvl && rr < 10 && (type === BLOCK || type === WATER) ? WALL : type;
        g[rr][cc] = tt; g[rr][COLS - 1 - cc] = tt;
      }
    }
    for (const [c, r] of RING) g[r][c] = WALL;
    for (const { c, r } of basePads()) g[r][c] = TOWER;      // your base towers; players can't drive or shoot through them
    if (hq) { for (const [c, r] of FOE_RING) g[r][c] = WALL; g[HQ.r][HQ.c] = HQ_TILE; for (const [c, r] of foePads(n)) g[r][c] = TOWER; }
    // every lane the enemy needs must be reachable (walls count as passable: they can be shot out;
    // mud, sandbags, rubble and ice can be driven over)
    const seen = Array.from({ length: ROWS }, () => new Array(COLS).fill(false));
    const q = [[0, 0]]; seen[0][0] = true;
    while (q.length) {
      const [c, r] = q.pop();
      for (let d = 0; d < 4; d++) {
        const nc = c + DX[d], nr = r + DY[d];
        if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || seen[nr][nc]) continue;
        if (g[nr][nc] === BLOCK || g[nr][nc] === WATER || g[nr][nc] === TOWER || g[nr][nc] === HQ_TILE) continue;
        if (isRing(nc, nr) || isFoeRing(nc, nr)) continue;      // neither side can go through its own base walls, so no route may depend on them
        seen[nr][nc] = true; q.push([nc, nr]);
      }
    }
    let open = 0;
    for (let c = 0; c < COLS; c++) if (seen[12][c]) open++;
    if (twist === 'ice') iceOver(g);
    if (!seen[14][P_SPAWN[0].c] || !seen[14][P_SPAWN[1].c] || !seen[1][0] || !seen[0][20] || !seen[0][5] || !seen[0][15] || !seen[A_SPAWN.r][A_SPAWN.c] || !(seen[2][10] || seen[1][8] || seen[1][12]) || !(seen[12][10] || seen[12][9] || seen[12][11]) || open < 6) continue;
    grid = g;
    wallHp = g.map((row, r) => row.map((t, c) => tileHp(t, c, r)));
    return;
  }
  grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(EMPTY));
  for (const [c, r] of RING) grid[r][c] = WALL;
  if (hq) { for (const [c, r] of FOE_RING) grid[r][c] = WALL; grid[HQ.r][HQ.c] = HQ_TILE; }
  wallHp = grid.map((row, r) => row.map((t, c) => tileHp(t, c, r)));
}
function boxHitsTiles(x, y, h, hardOnly) {
  if (x - h < 0 || y - h < 0 || x + h > PW || y + h > PH) return true;
  const c0 = Math.floor((x - h) / T), c1 = Math.floor((x + h - 0.01) / T);
  const r0 = Math.floor((y - h) / T), r1 = Math.floor((y + h - 0.01) / T);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const t = grid[r][c];
    if (t === BLOCK || t === WATER || t === HQ_TILE) return true;
    if (!hardOnly && (t === WALL || t === TOWER)) return true;
    if (c === CORE.c && r === CORE.r) return true;
  }
  return false;
}
// a destroyed brick sometimes leaves rubble (never the core bricks); core bricks remember when they fell
function breakWall(c, r) {
  const ri = RING.findIndex(([a, b]) => a === c && b === r);
  grid[r][c] = ri < 0 && !isFoeRing(c, r) && wave >= TERRAIN.rubble.from && Math.random() < TERRAIN.rubble.fromBrick ? RUBBLE : EMPTY;
  wallHp[r][c] = 0;
  if (ri >= 0) ringLost[ri] = levelT;
  burst(c * T + 16, r * T + 16, '#b97a45', 10, 110, 0.45);
}

// ---- terrain under a tank ----
function tileAt(x, y) {
  const c = Math.floor(x / T), r = Math.floor(y / T);
  return c >= 0 && r >= 0 && c < COLS && r < ROWS ? grid[r][c] : EMPTY;
}
function trackEase(t) { return t.team === 0 ? POWERS.grip[t.up.turbo] : 1; }      // Turbo Tracks: how much of the ground's slowing you still feel
// speed multiplier from the ground (players and normal enemies; the boss ignores terrain)
function groundSpeed(t) {
  if (t.boss) return 1;
  const cold = t.team === 1 ? cryoSlow(t) : 1;
  const k = tileAt(t.x, t.y);
  if (k === MUD) return cold * (1 - (1 - TERRAIN.mud.speed) * trackEase(t));
  if (k === RUBBLE) return cold * (1 - (1 - TERRAIN.rubble.speed) * trackEase(t));
  return cold;
}
function slideTime(t) { return TERRAIN.ice.slide * trackEase(t); }

// ---- reachability without shooting anything ----
// path distance (in tiles) from (c0, r0) to every tile; -1 where brick, steel, water or the core cut it off
function reachMap(c0, r0) {
  const dist = grid.map(row => row.map(() => -1)), q = [[c0, r0]];
  dist[r0][c0] = 0;
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i];
    for (let d = 0; d < 4; d++) {
      const nc = c + DX[d], nr = r + DY[d];
      if (nc < 0 || nr < 0 || nc >= COLS || nr >= ROWS || dist[nr][nc] >= 0) continue;
      const t = grid[nr][nc];
      if (t === WALL || t === BLOCK || t === WATER || t === TOWER || t === HQ_TILE || (nc === CORE.c && nr === CORE.r)) continue;
      dist[nr][nc] = dist[r][c] + 1; q.push([nc, nr]);
    }
  }
  return dist;
}
function spawnCell(c, r) { return (c === A_SPAWN.c && r === A_SPAWN.r) || P_SPAWN.some(s => s.c === c && s.r === r) || (r === 0 && E_SPAWN.some(s => s.c === c)); }
// Where to put a frozen partner: a tile the survivor can drive to from their spawn, preferably 4-8 tiles
// away in the lower middle of the arena; otherwise the furthest reachable tile closer than that.
function rescueSpot(fromIdx) {
  const s = P_SPAWN[fromIdx], dist = reachMap(s.c, s.r);
  let best = null, close = null;
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const d = dist[r][c], t = grid[r][c];
    if (d < 1 || t === CANOPY || spawnCell(c, r)) continue;
    if (d >= RESCUE.near && d <= RESCUE.far) {
      const k = Math.abs(c - CORE.c) + Math.abs(r - 10.5) * 1.5 + (t === EMPTY ? 0 : 1.5) + Math.random() * 1.5;
      if (!best || k < best.k) best = { c, r, k };
    } else if (d < RESCUE.near) {
      const k = -d + (t === EMPTY ? 0 : 0.5) + Math.random() * 0.4;
      if (!close || k < close.k) close = { c, r, k };
    }
  }
  return best || close || { c: s.c, r: s.r - 1 };     // the tile above a spawn is always open
}
// a free tile near the core (reachable, empty, nobody on it) for a Supply Drop, or null
function dropSpot() {
  const a = reachMap(P_SPAWN[0].c, P_SPAWN[0].r), b = reachMap(P_SPAWN[1].c, P_SPAWN[1].r), out = [];
  for (let r = 11; r < ROWS; r++) for (let c = 5; c <= 15; c++) {
    const d = Math.abs(c - CORE.c) + Math.abs(r - CORE.r), x = c * T + 16, y = r * T + 16;
    if (d < 2 || d > 4 || grid[r][c] !== EMPTY || (a[r][c] < 0 && b[r][c] < 0) || spawnCell(c, r) || tileTaken(x, y)) continue;
    if (powerups.some(u => Math.abs(u.x - x) < 24 && Math.abs(u.y - y) < 24)) continue;
    if (players.some(p => p && p.mark && Math.abs(p.mark.x - x) < 24 && Math.abs(p.mark.y - y) < 24)) continue;
    out.push({ x, y, k: d + Math.random() * 1.5 });
  }
  out.sort((p, q) => p.k - q.k);
  return out[0] || null;
}
// nearest spot to (x, y) where a tank fits without touching walls or other tanks
function freeSpotNear(x, y, h) {
  const fits = (px, py) => !boxHitsTiles(px, py, h) && !tanks.some(o => !o.dead && Math.abs(o.x - px) < h + o.h && Math.abs(o.y - py) < h + o.h);
  if (fits(x, y)) return { x, y };
  const c0 = Math.floor(x / T), r0 = Math.floor(y / T), dist = reachMap(c0, r0), cells = [];
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (dist[r][c] > 0) cells.push({ c, r, d: dist[r][c] });
  cells.sort((p, q) => p.d - q.d);
  for (const { c, r } of cells) if (fits(c * T + 16, r * T + 16)) return { x: c * T + 16, y: r * T + 16 };
  return { x, y };
}

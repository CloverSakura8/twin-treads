// The world: how big it is, where everything goes, and what's solid. Your base sits in the middle, the enemy bases
// round the edges, with roads between them and ruins, forests, lakes and vaults to explore in the gaps.
'use strict';

// one entry per tile. own: 1 the walls round your core, 2 an enemy base's walls. road: part of a road. seen: explored
let own = new Uint8Array(0), road = new Uint8Array(0), seen = new Uint8Array(0);
const idx = (c, r) => r * COLS + c, inWorld = (c, r) => c >= 0 && r >= 0 && c < COLS && r < ROWS;
const mid = c => c * T + 16;
function isRing(c, r) { return inWorld(c, r) && own[idx(c, r)] === 1; }
function isFoeRing(c, r) { return inWorld(c, r) && own[idx(c, r)] === 2; }
function tileHp(t, c, r) { return t === WALL ? (isRing(c, r) ? 2 + teamUp.walls : isFoeRing(c, r) ? 2 + (wave >= 15 ? 1 : 0) + (wave >= 30 ? 1 : 0) : 2) : t === SANDBAG ? TERRAIN.sandbag.hp : 0; }

// size the world for level n and move your base to the middle of it
function setWorld(n) {
  COLS = WORLD.cols + 2 * Math.min(12, Math.floor(n / 3)); ROWS = WORLD.rows + 2 * Math.min(8, Math.floor(n / 4)); PW = COLS * T; PH = ROWS * T;
  const c = CORE.c = (COLS - 1) / 2, r = CORE.r = (ROWS - 1) / 2;
  RING.length = 0;
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x || y) RING.push([c + x, r + y]);
  Object.assign(P_SPAWN[0], { c: c - 3, r }); Object.assign(P_SPAWN[1], { c: c + 3, r }); Object.assign(A_SPAWN, { c: c + 2, r: r + 4 });
  PADS.towers = [[c - 3, r - 2], [c + 3, r + 2], [c + 3, r - 2], [c - 3, r + 2]]; PADS.tesla = [[c, r - 3]]; PADS.cryo = [[c, r + 3]];
}
const pick = a => a[Math.floor(Math.random() * a.length)], roll = (a, b) => a + Math.floor(Math.random() * (b - a + 1));

// where the enemy bases go: corners first, then the sides
function baseSlots(n) {
  const L = 7, R = COLS - 8, U = 6, D = ROWS - 7, c = CORE.c, r = CORE.r;
  const s = { TL: [L, U], TR: [R, U], BL: [L, D], BR: [R, D], LM: [L, r], RM: [R, r], TM: [c, U], BM: [c, D] };
  const plans = { 2: [['TL', 'BR'], ['TR', 'BL'], ['LM', 'RM']], 3: [['TL', 'TR', 'BL'], ['TR', 'BR', 'BL'], ['LM', 'TR', 'BR'], ['RM', 'TL', 'BL']], 4: [['TL', 'TR', 'BR', 'BL']],
                  5: [['TL', 'TM', 'TR', 'BR', 'BL'], ['TL', 'TR', 'BR', 'BM', 'BL']], 6: [['TL', 'TM', 'TR', 'BR', 'BM', 'BL']] };
  return pick(plans[BOSSES[n] ? 2 : WORLD.bases(n)]).map(k => ({ k, c: s[k][0], r: s[k][1] }));
}
function newBase(slot, n, id) {
  const { c, r } = slot, np = players.filter(Boolean).length;
  const hp = Math.round((HQ.hp + HQ.perLevel * n + Math.max(0, n - 15) * HQ.late) * (np > 1 ? HQ.duo : 1));
  const b = { id, c, r, x: mid(c), y: mid(r), hp, max: hp, flash: 0, alarmT: 0, dead: false, found: false, tech: 0, stock: WORLD.stock(n, np), spawnI: 0, truckT: roll(10, 24), ring: [], walls: [], gates: [], loot: [[c - 4, r - 3], [c + 4, r + 3]] };
  for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) if (x || y) b.ring.push([c + x, r + y]);
  // gates on every side that isn't against the edge of the world
  const side = { l: c > CORE.c - 3, r: c < CORE.c + 3, u: r > CORE.r - 3, d: r < CORE.r + 3 };
  if (side.l) b.gates.push({ c: c - 5, r, d: 3 }); if (side.r) b.gates.push({ c: c + 5, r, d: 1 }); if (side.u) b.gates.push({ c, r: r - 4, d: 0 }); if (side.d) b.gates.push({ c, r: r + 4, d: 2 });
  for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) if (Math.abs(x) === 5 || Math.abs(y) === 4) {
    if (b.gates.some(g => (DX[g.d] ? c + x === g.c && Math.abs(r + y - g.r) <= 1 : r + y === g.r && Math.abs(c + x - g.c) <= 1))) continue;
    b.walls.push([c + x, r + y, Math.abs(x) === 5 && Math.abs(y) === 4]);
  }
  b.pads = [[c - 3, r - 2], [c + 3, r + 2], [c + 3, r - 2], [c - 3, r + 2]].slice(0, HQ.guns.filter(l => n >= l).length);
  b.spawns = [[c - 3, r], [c + 3, r], [c, r - 3], [c, r + 3]];
  return b;
}
function genWorld(n) {
  for (let attempt = 0; attempt < 40; attempt++) {
    const g = Array.from({ length: ROWS }, () => new Array(COLS).fill(EMPTY)), area = COLS * ROWS;
    own = new Uint8Array(area); road = new Uint8Array(area); seen = new Uint8Array(area); finds = [];
    bases = baseSlots(n).map((s, i) => newBase(s, n, i));
    const kept = (c, r, pad) => (Math.abs(c - CORE.c) <= 7 + pad && Math.abs(r - CORE.r) <= 5 + pad) || bases.some(b => Math.abs(c - b.c) <= 6 + pad && Math.abs(r - b.r) <= 5 + pad);
    const put = (c, r, t) => { if (inWorld(c, r) && !kept(c, r, 0)) g[r][c] = t; };
    // lakes, forests and patches of difficult ground
    const blob = (t, lo, hi) => { const c0 = roll(0, COLS - 1), r0 = roll(0, ROWS - 1), a = lo + Math.random() * (hi - lo), b = lo + Math.random() * (hi - lo); for (let r = Math.floor(r0 - b); r <= r0 + b; r++) for (let c = Math.floor(c0 - a); c <= c0 + a; c++) if (((c - c0) / a) ** 2 + ((r - r0) / b) ** 2 < 0.75 + Math.random() * 0.4) put(c, r, t); };
    for (let i = 0; i < area / 230; i++) blob(CANOPY, 1.6, 3.8);
    for (let i = 0; i < area / 420; i++) blob(WATER, 1.6, 3.6);
    for (const k of ['mud', 'rubble', 'ice']) if (n >= TERRAIN[k].from) for (let i = 0; i < area / (k === 'rubble' ? 500 : n < 4 ? 180 : 125); i++) blob(TERRAIN[k].tile, 1.8, 3.8);
    if (twist === 'ice') for (let i = 0; i < area / 90; i++) blob(ICE, 2, 4.5);
    // walls: lines, corners, pillars and sandbags
    for (let i = 0; i < area / 26; i++) {
      const c = roll(1, COLS - 2), r = roll(1, ROWS - 2), k = Math.random(), t = Math.random() < 0.74 ? WALL : BLOCK, len = roll(2, 5), h = Math.random() < 0.5;
      if (k < 0.5) for (let j = 0; j < len; j++) put(h ? c + j : c, h ? r : r + j, t);
      else if (k < 0.72) for (let j = 0; j < len; j++) { put(c + j, r, t); put(c, r + j, t); }
      else if (k < 0.86) for (const [x, y] of [[0, 0], [2, 0], [0, 2], [2, 2]]) put(c + x, r + y, BLOCK);
      else for (let j = 0; j < len; j++) put(h ? c + j : c, h ? r : r + j, n >= TERRAIN.sandbag.from ? SANDBAG : WALL);
    }
    // ruins and vaults: little buildings with something inside. A vault is steel, with one brick door.
    for (let i = 0; i < area / 230; i++) {
      const w = roll(4, 6), h = roll(4, 5), c = roll(2, COLS - w - 2), r = roll(2, ROWS - h - 2), vault = i % 4 === 3;
      if ([[0, 0], [w, 0], [0, h], [w, h]].some(([x, y]) => kept(c + x, r + y, 1))) continue;
      const door = roll(0, 3);
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const edge = !x || !y || x === w - 1 || y === h - 1; let t = edge ? (vault ? BLOCK : Math.random() < 0.8 ? WALL : EMPTY) : EMPTY;
        if (edge && ((door === 0 && !y && x === 1) || (door === 1 && x === w - 1 && y === 1) || (door === 2 && y === h - 1 && x === 1) || (door === 3 && !x && y === 1))) t = vault ? WALL : EMPTY;
        put(c + x, r + y, t);
      }
      finds.push({ c: c + 1 + roll(0, w - 3), r: r + 1 + roll(0, h - 3), vault });
    }
    // roads: every base to your home, and each base to the next. Two tiles wide and always clear.
    const pave = (c, r) => { for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) if (inWorld(c + x, r + y) && !bases.some(b => Math.abs(c + x - b.c) <= 5 && Math.abs(r + y - b.r) <= 4)) { if (!kept(c + x, r + y, 0) || g[r + y][c + x] !== TOWER) g[r + y][c + x] = EMPTY; road[idx(c + x, r + y)] = 1; } };
    const drive = pts => { let [c, r] = pts[0]; for (const [c1, r1] of pts.slice(1)) while (true) { pave(c, r); if (c === c1 && r === r1) break; if (c !== c1) c += Math.sign(c1 - c); else r += Math.sign(r1 - r); } };
    const out = (b, d) => [b.c + DX[d] * 6, b.r + DY[d] * 5];
    for (const b of bases) {
      const gate = pick(b.gates.filter(q => q.d === 1 ? b.c < CORE.c : q.d === 3 ? b.c > CORE.c : q.d === 2 ? b.r < CORE.r : b.r > CORE.r)) || b.gates[0], [c, r] = out(b, gate.d);
      if (DX[gate.d]) { const m = Math.round(c + (CORE.c - c) * (0.35 + Math.random() * 0.4)), to = b.r === CORE.r ? CORE.r + pick([-4, 4]) : CORE.r + Math.sign(b.r - CORE.r) * 4; drive([[c, r], [m, r], [m, to], [CORE.c - Math.sign(CORE.c - c) * 6, to]]); }
      else { const m = Math.round(r + (CORE.r - r) * (0.3 + Math.random() * 0.4)), to = b.c === CORE.c ? CORE.c + pick([-5, 5]) : CORE.c + Math.sign(b.c - CORE.c) * 5; drive([[c, r], [c, m], [to, m], [to, CORE.r - Math.sign(CORE.r - r) * 5]]); }
    }
    bases.forEach((b, i) => {
      const o = bases[(i + 1) % bases.length]; if (o === b || (bases.length === 2 && i)) return;
      const d = Math.abs(o.c - b.c) > Math.abs(o.r - b.r) ? (o.c > b.c ? 1 : 3) : (o.r > b.r ? 2 : 0), a = b.gates.some(q => q.d === d) ? d : b.gates[0].d, z = (d + 2) % 4, e = o.gates.some(q => q.d === z) ? z : o.gates[0].d;
      const [c, r] = out(b, a), [c1, r1] = out(o, e);
      // stay outside your own base
      if (Math.abs(r - CORE.r) < 6 && Math.abs(r1 - CORE.r) < 6) { const y = pick([4, ROWS - 6]); drive([[c, r], [c, y], [c1, y], [c1, r1]]); } else drive(DX[a] ? [[c, r], [c1, r], [c1, r1]] : [[c, r], [c, r1], [c1, r1]]);
    });
    // puddles and frozen stretches across the roads too, so the easy way isn't always easy
    for (const k of ['mud', 'ice']) if (n >= TERRAIN[k].from) for (let i = 0; i < area / 45; i++) {
      const c0 = roll(2, COLS - 3), r0 = roll(2, ROWS - 3);
      if (road[idx(c0, r0)] && !kept(c0, r0, 1)) for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (inWorld(c0 + x, r0 + y) && !kept(c0 + x, r0 + y, 0) && g[r0 + y][c0 + x] === EMPTY && Math.random() < 0.85) g[r0 + y][c0 + x] = TERRAIN[k].tile;
    }
    // the bases themselves, then your own
    for (const b of bases) {
      for (let y = -4; y <= 4; y++) for (let x = -5; x <= 5; x++) g[b.r + y][b.c + x] = EMPTY;
      for (const [c, r, corner] of b.walls) { g[r][c] = corner ? BLOCK : WALL; own[idx(c, r)] = 2; }
      for (const [c, r] of b.ring) { g[r][c] = WALL; own[idx(c, r)] = 2; }
      g[b.r][b.c] = HQ_TILE;
      for (const [c, r] of b.pads) g[r][c] = TOWER;
    }
    for (let r = CORE.r - 4; r <= CORE.r + 4; r++) for (let c = CORE.c - 6; c <= CORE.c + 6; c++) g[r][c] = EMPTY;
    road[idx(CORE.c, CORE.r)] = 0;
    for (const [c, r] of RING) { g[r][c] = WALL; own[idx(c, r)] = 1; road[idx(c, r)] = 0; }
    for (const { c, r } of basePads()) g[r][c] = TOWER;
    grid = g; wallHp = g.map((row, r) => row.map((t, c) => tileHp(t, c, r))); towers = [];
    homeField = makeField(P_SPAWN[0].c, P_SPAWN[0].r, 0);
    if (bases.every(b => b.gates.some(q => homeField[idx(q.c, q.r)] < 1e5)) && bases.every(b => { const f = makeField(CORE.c, CORE.r, 1); return b.gates.some(q => f[idx(q.c, q.r)] < 1e5); })) return;
  }
}
let homeField = null;      // how far every tile is from your base, as it was at the start of the level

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
  const ri = isRing(c, r) ? RING.findIndex(([a, b]) => a === c && b === r) : -1;
  grid[r][c] = ri < 0 && !isFoeRing(c, r) && wave >= TERRAIN.rubble.from && Math.random() < TERRAIN.rubble.fromBrick ? RUBBLE : EMPTY;
  wallHp[r][c] = 0; mapDirty = true;
  if (ri >= 0) ringLost[ri] = levelT;
  burst(mid(c), mid(r), '#b97a45', 10, 110, 0.45);
}

// ---- terrain under a tank ----
function tileAt(x, y) { const c = Math.floor(x / T), r = Math.floor(y / T); return inWorld(c, r) ? grid[r][c] : EMPTY; }
function trackEase(t) { return t.team === 0 ? POWERS.grip[t.up.turbo] : 1; }      // Turbo Engine: how much of the ground's slowing you still feel
// speed multiplier from the ground (the boss ignores terrain). Roads are a little quicker for everyone.
function groundSpeed(t) {
  if (t.boss) return 1;
  const cold = t.team === 1 ? cryoSlow(t) : 1, c = cell(t.x), r = cell(t.y);
  if (!inWorld(c, r)) return cold;
  const k = grid[r][c];
  if (k === MUD) return cold * (1 - (1 - TERRAIN.mud.speed) * trackEase(t));
  if (k === RUBBLE) return cold * (1 - (1 - TERRAIN.rubble.speed) * trackEase(t));
  return road[idx(c, r)] ? cold * WORLD.roadSpeed : cold;
}
function slideTime(t) { return TERRAIN.ice.slide * trackEase(t); }

// ---- reachability without shooting anything ----
// path distance (in tiles) from (c0, r0), up to `far`; -1 where brick, steel, water or the core cut it off
function reachMap(c0, r0, far) {
  const dist = new Int16Array(COLS * ROWS).fill(-1), q = [[c0, r0]];
  dist[idx(c0, r0)] = 0;
  for (let i = 0; i < q.length; i++) {
    const [c, r] = q[i], d0 = dist[idx(c, r)];
    if (d0 >= (far || 1e4)) continue;
    for (let d = 0; d < 4; d++) {
      const nc = c + DX[d], nr = r + DY[d];
      if (!inWorld(nc, nr) || dist[idx(nc, nr)] >= 0) continue;
      const t = grid[nr][nc];
      if (t === WALL || t === BLOCK || t === WATER || t === TOWER || t === HQ_TILE || (nc === CORE.c && nr === CORE.r)) continue;
      dist[idx(nc, nr)] = d0 + 1; q.push([nc, nr]);
    }
  }
  return { q, at: (c, r) => dist[idx(c, r)] };
}
function spawnCell(c, r) { return (c === A_SPAWN.c && r === A_SPAWN.r) || P_SPAWN.some(s => s.c === c && s.r === r); }
// Where to put a frozen partner: 4 to 8 tiles' drive from the survivor's spawn, or the furthest place closer than that
function rescueSpot(fromIdx) {
  const s = P_SPAWN[fromIdx], m = reachMap(s.c, s.r, RESCUE.far);
  let best = null;
  for (const [c, r] of m.q) {
    const d = m.at(c, r); if (d < 1 || grid[r][c] === CANOPY || spawnCell(c, r)) continue;
    const k = (d >= RESCUE.near ? 0 : 20 - d) + (grid[r][c] === EMPTY ? 0 : 1.5) + Math.random() * 3;
    if (!best || k < best.k) best = { c, r, k };
  }
  return best || { c: s.c, r: s.r - 1 };
}
// a free tile near your core for a Box Delivery, or null
function dropSpot() {
  const m = reachMap(P_SPAWN[0].c, P_SPAWN[0].r, 12), out = [];
  for (const [c, r] of m.q) {
    const d = Math.max(Math.abs(c - CORE.c), Math.abs(r - CORE.r)), x = mid(c), y = mid(r);
    if (d < 2 || d > 5 || grid[r][c] !== EMPTY || spawnCell(c, r) || tileTaken(x, y) || boxes.some(u => Math.hypot(u.x - x, u.y - y) < 40)) continue;
    out.push({ x, y });
  }
  return out.length ? pick(out) : null;
}
// nearest spot to (x, y) where a tank fits without touching walls or other tanks
function freeSpotNear(x, y, h) {
  const fits = (px, py) => !boxHitsTiles(px, py, h) && !tanks.some(o => !o.dead && Math.abs(o.x - px) < h + o.h && Math.abs(o.y - py) < h + o.h);
  if (fits(x, y)) return { x, y };
  for (const [c, r] of reachMap(clampC(cell(x)), clampR(cell(y)), 14).q) if (fits(mid(c), mid(r))) return { x: mid(c), y: mid(r) };
  return { x, y };
}

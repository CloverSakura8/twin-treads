// Exploring: lifting the darkness as you drive, and the things there are to find. Loot in ruins and vaults, captured
// tanks to free, neutral turrets either side can take, and the warp gates that destroyed bases leave behind.
'use strict';

function reveal(x, y, tiles) {
  const c0 = cell(x), r0 = cell(y), R = tiles;
  for (let r = Math.max(0, r0 - R); r <= Math.min(ROWS - 1, r0 + R); r++) for (let c = Math.max(0, c0 - R); c <= Math.min(COLS - 1, c0 + R); c++) {
    const i = idx(c, r);
    if (!seen[i] && (c - c0) ** 2 + (r - r0) ** 2 <= R * R + 2) { seen[i] = 1; seenCount++; mapDirty = true; }
  }
}
const known = o => { const c = cell(o.x), r = cell(o.y); return inWorld(c, r) && seen[idx(c, r)] === 1; };
function explored() { return seenCount / (COLS * ROWS); }
let seeT = 0;
function updateSight(dt) {
  if ((seeT -= dt) > 0) return;
  seeT = 0.15;
  for (const p of friends()) reveal(p.x, p.y, WORLD.sight);
  for (const t of towers) if (t.team === 0) reveal(t.x, t.y, 6);
  for (const b of bases) if (!b.found && known(b)) { b.found = true; if (state === 'playing' && levelT > 1) { banner = { text: 'ENEMY BASE FOUND', sub: 'Break in and destroy the headquarters', t: 2.2, small: true, col: '#ff8a7a' }; sfx.elite(); } }
}
// put things in the world once it's built
function placeFinds(n) {
  captives = []; gates = []; seenCount = 0;
  const open = [];
  for (let r = 1; r < ROWS - 1; r++) for (let c = 1; c < COLS - 1; c++) if (grid[r][c] === EMPTY && !road[idx(c, r)] && homeField[idx(c, r)] < 1e5 && Math.hypot(c - CORE.c, r - CORE.r) > 8 && bases.every(b => Math.hypot(c - b.c, r - b.r) > 8)) open.push([c, r]);
  const taken = [];
  const spot = (near, far) => {
    for (let i = 0; i < 80 && open.length; i++) { const [c, r] = pick(open), d = Math.hypot(c - CORE.c, r - CORE.r); if (d < near || d > far || taken.some(([a, b]) => Math.hypot(a - c, b - r) < 5)) continue; taken.push([c, r]); return { c, r, x: mid(c), y: mid(r) }; }
    return null;
  };
  // safe: enemies leave it alone, so what's hidden stays there until you find it
  const lay = (type, x, y, amt, open) => powerups.push({ x, y, type, amt: amt || 0, ttl: Infinity, safe: !open });
  const cash = () => Math.round((120 + 16 * n) * (0.8 + Math.random() * 0.6) / 10) * 10;
  // inside the ruins and vaults
  for (const f of finds) {
    if (grid[f.r][f.c] !== EMPTY || homeField[idx(f.c, f.r)] >= 1e5) continue;
    const x = mid(f.c), y = mid(f.r); taken.push([f.c, f.r]);
    if (f.vault) { lay('chip', x - 7, y - 3); lay('bag', x + 7, y + 3, cash() * 3); } else lay(pick(['bag', 'bag', 'bag', 'chip', 'shield', 'pierce']), x, y, cash());
  }
  // out in the open
  for (let i = 0; i < 3 + Math.floor(n / 8); i++) { const s = spot(9, 99); if (s) lay(pick(['bag', 'pierce', 'repair', 'rapid', 'shield']), s.x, s.y, cash(), true); }
  if (Math.random() < 0.35) { const s = spot(14, 99); if (s) lay('life', s.x, s.y); }
  // in the enemy bases
  for (const b of bases) b.loot.forEach(([c, r], i) => lay(i ? pick(['pierce', 'shield', 'repair', 'shield', 'rapid']) : 'bag', mid(c), mid(r), cash() * 1.5));
  // captured tanks: the first is never far away
  for (let i = 0; i < (n < 2 ? 1 : n < 10 ? 2 : 3); i++) { const s = spot(9, i ? 99 : 15); if (s) captives.push({ x: s.x, y: s.y, t: 0 }); }
  // neutral turrets
  for (let i = 0; i < 2 + Math.floor(n / 9); i++) { const s = spot(10, 99); if (s) { const t = addTower('post', s.c, s.r); t.team = 2; } }
  // where enemy patrols call in
  patrolStops = [...towers.filter(t => t.kind === 'post'), ...captives, ...Array.from({ length: 7 }, () => spot(8, 99)).filter(Boolean)].map((s, id) => ({ id, x: s.x, y: s.y }));
}
function updateFinds(dt) {
  for (const k of captives) {
    const p = players.find(q => q && !q.dead && Math.hypot(q.x - k.x, q.y - k.y) < 40);
    k.t = Math.max(0, k.t + (p ? dt : -dt * 0.7));
    if (k.t < WORLD.freeTime) continue;
    k.done = true;
    const first = !allies.length; allies.push(makeAlly(Math.min(3, 1 + Math.floor(wave / 15)), k));
    if (first && !orderGiven) aiOrder = 'follow';
    ring(k.x, k.y, '#ffffff', 50); burst(k.x, k.y, PCOL[2].col, 24, 160, 0.6); sfx.rescue(); earn(p, 200, k.x, k.y - 12);
    banner = { text: 'TANK FREED', sub: 'It will ' + ORDERS[aiOrder].does + '. Press ' + buttonFor(slots[p.idx], 'order') + ' to change its orders', t: 3, small: true, col: PCOL[2].col };
  }
  captives = captives.filter(k => !k.done);
  // neutral turrets go to whoever sits next to one, as long as the other side isn't there too
  for (const t of towers) if (t.kind === 'post') {
    const us = friends().some(p => Math.hypot(p.x - t.x, p.y - t.y) < 46), them = enemies.some(e => !e.dead && !e.boss && Math.hypot(e.x - t.x, e.y - t.y) < 46), side = us && !them ? 0 : them && !us ? 1 : -1;
    if (side < 0 || side === t.team) { t.grab = Math.max(0, t.grab - dt); continue; }
    if ((t.grab += dt) < WORLD.takeTime) continue;
    t.grab = 0; t.team = side; t.hp = t.max; t.col = side ? '#ff6b5a' : '#5ee0c0'; ring(t.x, t.y, t.col, 44); if (onScreen(t.x, t.y)) sfx.unlock();
    if (!side) banner = { text: 'TURRET TAKEN', sub: 'It fights for you now', t: 1.6, small: true, col: '#5ee0c0' };
  }
  // warp gates: from a fallen base to home, and from home to the last one you took
  for (const p of players) {
    if (!p || p.dead || !gates.length) continue;
    p.warpT = Math.max(0, p.warpT - dt);
    const home = homeGate(), all = [home, ...gates], on = all.find(g => Math.hypot(g.x - p.x, g.y - p.y) < 15);
    if (!on || p.warpT > 0) { p.warpIn = 0; if (on) p.warpT = Math.max(p.warpT, 0.4); continue; }
    if ((p.warpIn += dt) < 0.55) continue;
    const to = on === home ? gates[gates.length - 1] : home, s = freeSpotNear(to.x, to.y, p.h);
    burst(p.x, p.y, '#9d7bff', 24, 170, 0.5); p.x = p.rx = s.x; p.y = p.ry = s.y; p.warpIn = 0; p.warpT = 1.2; p.shield = Math.max(p.shield, 1); burst(p.x, p.y, '#9d7bff', 24, 170, 0.5); ring(p.x, p.y, '#ffffff', 46); sfx.warp();
  }
}
function homeGate() { return { x: mid(CORE.c - 2), y: mid(CORE.r + 4), home: true }; }

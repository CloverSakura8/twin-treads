// Packs: the enemy's real strength is numbers. Every few seconds a crowd of light tanks closes in on one of you, from
// more than one side at once. Each one is easy to destroy; it's how many there are that matters. They come out of the
// bases' stock, so every base you destroy means fewer of them. How many and how often is PACK in config.js.
'use strict';

function packRoom() { return Math.min(FIELD_CAP, maxField) - enemies.filter(e => !e.dead && !e.truck && !e.boss && !e.ace).length - pending.length; }
function updatePacks(dt) {
  if (state !== 'playing' || (packT -= dt) > 0) return;
  packT = 1;      // nothing to send, or nowhere to come from: look again in a second
  const live = players.filter(p => p && !p.dead), from = liveBases().filter(b => b.stock > 0);
  if (!live.length || !from.length || empTimer > 0) return;
  // whoever has the fewest enemies around them gets the next pack
  const crowd = p => enemies.filter(e => !e.dead && !e.truck && tileGap(e, p) < 10).length, p = live.sort((a, b) => crowd(a) - crowd(b))[0];
  const duo = players[0] && players[1], size = Math.min(Math.round((PACK.size(wave, duo) + FOE_TECH.factory.pack(foeTech.factory)) * mercy()), packRoom());
  if (size < 2) return;
  const spots = packSpots(p, wave < PACK.sides[0] ? 1 : wave < PACK.sides[1] ? 2 : 3);
  if (!spots.length) return;
  for (let i = 0; i < size; i++) {
    const b = from.sort((a, c) => tileGap(a, p) - tileGap(c, p)).find(o => o.stock > 0), group = spots[i % spots.length], s = group[Math.floor(i / spots.length) % group.length];
    if (!b) break;
    b.stock--; pending.push({ x: s.x, y: s.y, t: 0.5 + i * 0.12, type: uncapped(rollType(wave, PACK.skip)), elite: eliteAt.has(spawnNo++), home: b, pack: p, near: group });
  }
  packT = PACK.gap(wave) * (0.8 + Math.random() * 0.4);
}
// places for a pack to come from: just out of sight, a drive away from the player, in up to `sides` different directions
function packSpots(p, sides) {
  const m = reachMap(clampC(cell(p.x)), clampR(cell(p.y)), PACK.far), open = [];
  for (const [c, r] of m.q) {
    if (m.at(c, r) < PACK.near || grid[r][c] === CANOPY) continue;
    const x = mid(c), y = mid(r);
    if (Math.hypot(c - CORE.c, r - CORE.r) < 7 || onScreen(x, y, 24) || mineAt(c, r)) continue;
    open.push({ x, y, a: Math.atan2(y - p.y, x - p.x) });
  }
  const out = [], apart = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  for (let i = 0; i < 30 && out.length < sides && open.length; i++) {
    const s = pick(open); if (out.some(g => apart(g[0].a, s.a) < 1.1)) continue;
    out.push(open.filter(o => Math.abs(o.x - s.x) < 3.2 * T && Math.abs(o.y - s.y) < 3.2 * T).sort((a, b) => Math.hypot(a.x - s.x, a.y - s.y) - Math.hypot(b.x - s.x, b.y - s.y)).filter((o, k) => k % 2 === 0).slice(0, 10));
    out[out.length - 1].unshift(s);
  }
  return out;
}
function joinPack(e, p) { e.pack = p; e.route = Math.floor(Math.random() * 4); e.fireDelay *= PACK.reload; e.react += PACK.aim; e.bulletSpeed *= PACK.shell; }
// Close to their target they spread out: each tank has its own side to come at it from, so they end up all round you
const around = (c0, r0, side) => (c, r) => { const x = c - c0, y = r - r0; if (Math.abs(x) + Math.abs(y) > 9) return 0; const s = Math.abs(x) > Math.abs(y) ? (x > 0 ? 1 : 3) : y > 0 ? 2 : 0; return s === side || (!x && !y) ? 0 : 0.9; };
function packStep(e, p) { return tileGap(e, p) < 15 && tileGap(e, p) > 2.5 ? go(e, friendKey(p) + 'side' + e.route, p, 1, around(clampC(cell(p.x)), clampR(cell(p.y)), e.route)) : go(e, friendKey(p), p); }

// ---- one in ten is a bruiser ----
// Much tougher than the rest, and it can have your sort of weapons: rapid fire first, then a shield and wall breakers
function makeBruiser(e) {
  const K = BRUISER;
  e.elite = true; e.maxHp = e.hp = Math.round(e.maxHp * K.hp + K.plus + wave * K.perLevel);
  if (wave >= K.rapid) giveBoon(e, 'rapid');
  for (let i = 0; i < eliteBoons(wave) - (wave < K.more ? 1 : 0); i++) { const b = rollBoon(e, wave); if (b) giveBoon(e, b); }
  // the first few of a level carry research, and some of the rest have a pickup on them
  if (chipsLeft > 0) { chipsLeft--; e.loot.push('chip'); } else if (Math.random() < K.loot) e.loot.push(pick(['shield', 'pierce', 'repair', 'rapid']));
  ring(e.x, e.y, '#ffd84d', 44); sfx.elite();
}

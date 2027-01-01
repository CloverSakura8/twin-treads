// Creating, spawning and killing player tanks, and the co-op rescue of a frozen partner.
'use strict';

// how fast a tank with these upgrades drives, next to a new one: the engine against everything it's carrying
function speedOf(up) { let k = 1 + POWERS.engine[up.turbo]; for (const w in WEIGHT) k -= WEIGHT[w][up[w] || 0]; return Math.max(SLOWEST, k); }
// the chassis a tank needs for the guns and armour it has
function chassisFor(up) { return Math.max(0, ...Object.keys(NEEDS).map(k => (up[k] ? NEEDS[k][up[k] - 1] : 0))); }
function makePlayer(i) {
  return { team: 0, idx: i, x: 0, y: 0, rx: 0, ry: 0, dir: 0, h: 13, speed: TANK.speed, lives: 3, score: 0, dead: true, respawn: 0,
           shield: 0, rapid: 0, pierce: 0, cool: 0, skid: 0, tread: 0, maxBullets: 1, fireDelay: TANK.reload, bulletSpeed: TANK.shell, dmg: 1, armor: 0,
           up: Object.fromEntries(Object.keys(UPG).filter(k => !UPG[k].team).map(k => [k, 0])),
           kits: {}, kitSel: null,        // special kit charges left this level, and the kit the button uses
           // frozen: out of lives in a two-player game, waiting for the partner to rescue them.
           // mark: where the frozen tank sits ({ x, y, live }); live is false on the level they fell.
           frozen: false, mark: null, rescueT: 0, slide: 0, ice: 0, giant: 0, giantHp: 0, hitAt: 0, rocketT: 1, bombT: 0, warpT: 0, warpIn: 0,
           shop: null };
}
function spawnPlayer(p, x, y) {
  const s = P_SPAWN[p.idx];
  p.x = p.rx = x === undefined ? s.c * T + 16 : x; p.y = p.ry = y === undefined ? s.r * T + 16 : y;
  p.dir = 0; p.dead = false; p.cool = 0; p.slide = p.skid = 0; p.ice = 0; p.giant = 0;
  p.shield = Math.max(p.shield, SPAWN_SHIELD + 0.5 * p.up.armor); p.armor = ARMOR_FREE + p.up.armor;
  if (!tanks.includes(p)) tanks.push(p);
  ring(p.x, p.y, PCOL[p.idx].col, 30);
}

function killPlayer(p) {
  p.dead = true; tankLost = true; p.lives--; p.respawn = TANK.respawn; p.ice = 0; p.giant = 0; scorch(p.x, p.y, 15); freezeFrame(0.09); p.rapid = p.pierce = 0; p.slide = 0;
  burst(p.x, p.y, PCOL[p.idx].col, 26, 190, 0.7); ring(p.x, p.y, '#ffffff', 40);
  sfx.boom(); shake = Math.max(shake, 8); rumble(p, 1, 350);
  // out of lives with a partner in the game: frozen until the partner rescues them on a later level
  if (p.lives <= 0 && players[1 - p.idx]) {
    p.lives = 0; p.frozen = true; p.rescueT = 0; p.mark = { x: p.x, y: p.y, live: false };
    sfx.freeze(); burst(p.x, p.y, ICECOL.lite, 14, 90, 0.6);
  }
}

// at the start of a level, put each frozen partner somewhere the survivor can drive to
function placeFrozen() {
  for (const p of players) if (p && p.frozen) {
    const s = rescueSpot(players[1 - p.idx] ? 1 - p.idx : p.idx);
    p.mark = { x: s.c * T + 16, y: s.r * T + 16, live: true }; p.rescueT = 0;
  }
}
// Defroster: whoever is still driving frees their partner at once, this level, from anywhere
function tryThaw(q) {
  const p = players[1 - q.idx];
  if (thawLeft <= 0 || !p || !p.frozen || !p.mark) return false;
  thawLeft--; bolts.push({ x0: q.x, y0: q.y, x1: p.mark.x, y1: p.mark.y, t: 0.35, col: '#ffb066' });
  revive(p, q); return true;
}
function rescueTime() { return RESCUE.time; }
// the survivor frees a frozen partner by staying close to them for a couple of seconds
function updateRescue(dt) {
  for (const p of players) {
    if (!p || !p.frozen || !p.mark || !p.mark.live) continue;
    const q = players[1 - p.idx];
    if (!q || q.dead || Math.hypot(q.x - p.mark.x, q.y - p.mark.y) > RESCUE.radius) { p.rescueT = 0; continue; }
    p.rescueT += dt;
    if (p.rescueT >= rescueTime(q)) revive(p, q);
  }
}
function revive(p, q) {
  const m = p.mark, spot = freeSpotNear(m.x, m.y, p.h);
  p.frozen = false; p.mark = null; p.rescueT = 0; p.lives = 1;
  spawnPlayer(p, spot.x, spot.y);
  if (teamUp.thaw >= 2) p.shield = q.shield = POWERS.thawShield;
  burst(p.x, p.y, ICECOL.lite, 24, 160, 0.7); ring(p.x, p.y, PCOL[q.idx].col, 50);
  sfx.rescue(); rumble(p, 0.4, 200); rumble(q, 0.4, 200);
  banner = { text: 'P' + (p.idx + 1) + ' RESCUED', sub: '', t: 1.4, small: true, col: '#9fe8ff' };
}

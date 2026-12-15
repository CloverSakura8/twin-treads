// Creating, spawning and killing player tanks, and the co-op rescue of a frozen partner.
'use strict';

function makePlayer(i) {
  return { team: 0, idx: i, x: 0, y: 0, rx: 0, ry: 0, dir: 0, h: 13, speed: 100, lives: 3, score: 0, dead: true, respawn: 0,
           shield: 0, rapid: 0, pierce: 0, cool: 0, tread: 0, maxBullets: 1, fireDelay: 0.28, bulletSpeed: 280, dmg: 1, armor: 0,
           up: { velocity: 0, reload: 0, barrel: 0, damage: 0, engine: 0, armor: 0, fuse: 0, spare: 0,
                 tracks: 0, magnet: 0, extshield: 0, fieldrep: 0, kit: 0, eshield: 0, supply: 0 },
           // frozen: out of lives in a two-player game, waiting for the partner to rescue them.
           // mark: where the frozen tank sits ({ x, y, live }); live is false on the level they fell.
           frozen: false, mark: null, rescueT: 0, slide: 0, hitAt: 0, fieldLeft: 0,
           choices: null, sel: 0, picked: false, menuPrev: -1 };
}
function spawnPlayer(p, x, y) {
  const s = P_SPAWN[p.idx];
  p.x = p.rx = x === undefined ? s.c * T + 16 : x; p.y = p.ry = y === undefined ? s.r * T + 16 : y;
  p.dir = 0; p.dead = false; p.cool = 0; p.slide = 0;
  p.shield = Math.max(p.shield, SPAWN_SHIELD + EXT_SHIELD_STEP * p.up.extshield); p.armor = p.up.armor;
  if (!tanks.includes(p)) tanks.push(p);
  ring(p.x, p.y, PCOL[p.idx].col, 30);
}

function killPlayer(p) {
  p.dead = true; p.lives--; p.respawn = 1.6; p.rapid = p.pierce = 0; p.slide = 0;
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
function rescueTime(q) { return Math.max(RESCUE.minTime, RESCUE.time - RESCUE.kitStep * q.up.kit); }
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
  if (q.up.eshield) q.shield = Math.max(q.shield, EMERGENCY_SHIELD);
  burst(p.x, p.y, ICECOL.lite, 24, 160, 0.7); ring(p.x, p.y, PCOL[q.idx].col, 50);
  sfx.rescue(); rumble(p, 0.4, 200); rumble(q, 0.4, 200);
  banner = { text: 'P' + (p.idx + 1) + ' RESCUED', sub: '', t: 1.4, small: true, col: '#9fe8ff' };
}

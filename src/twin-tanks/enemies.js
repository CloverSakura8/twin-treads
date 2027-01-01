// Enemy tanks: creation, death and pickup drops, repair tanks, and which types spawn each level. How they think is in foeai.js.
'use strict';

let foeId = 0;
function makeEnemy(type, x, y, home) {
  const d = ETYPES[type], n = Math.max(1, wave), isBoss = type === 'boss', bv = isBoss ? BOSSES[n] || BOSSES[20] : null;
  // enemies get tougher as the campaign goes on, through what they buy between levels
  const F = FOE_TECH, k = foeTech, sp = isBoss ? bv.speed : F.engine.speed(k.engine), np = players.filter(Boolean).length;
  const hp = isBoss ? Math.round((60 + 40 * np) * bv.hp * (DIFF.boss[n] || 1)) : d.hp + F.armour.hp(k.armour, np > 1);
  return { uid: ++foeId, home: home || null, rank: 0, truck: false, to: null, raiding: false, team: 1, type, x, y, rx: x, ry: y, dir: 2, h: isBoss ? 26 : 13, speed: d.speed * sp, hp, maxHp: hp,
           bulletSpeed: d.bs * (isBoss ? 1 : F.guns.shell(k.guns)),
           fireDelay: isBoss ? d.fd : (d.fd + 0.5 / d.fr) / F.loader.rate(k.loader), fireMul: isBoss ? bv.fire : 1, look: isBoss ? bv.look : '',
           boss: isBoss, aim: 2, maxBullets: isBoss ? 99 : 1, cool: 0.4 + Math.random() * 0.6, think: isBoss ? 1 : Math.random() * 0.3, blocked: 0,
           // role: its current job. route: which way round it goes to your core. react: seconds before its first shot at a new target.
           // face / look / step: what it's doing right now (shooting that way, watching that way, driving to that tile)
           role: 'hunt', route: Math.floor(Math.random() * 4), react: BRAIN.react(n) * F.lookout.react(k.lookout) * (0.8 + Math.random() * 0.5), aimT: 0, face: -1, look: -1, step: null, stand: 0, holdT: 0, post: null, postT: 0,
           pack: null, squad: null, slot: '', ace: null,      // the squad it's raiding with and its place in it; the rival it is
           prize: null, stop: null, stopT: 0, angry: 0, mendT: 4,      // what it's fetching, where it's patrolling to, how long it stays angry after seeing you
           giant: 0, bag: 0, wallDmg: d.wallDmg || 0,
           fix: REPAIR_TANK.every, beam: null,
           // boons: bonuses it has now. guard: hits its shield still soaks up. loot: what it drops when destroyed. greedy: will cross the map for a pickup
           boons: [], guard: 0, loot: [], elite: false, greedy: !isBoss && Math.random() < FOE.greedy, skid: 0, skidTo: 2, tread: 0, flash: 0, dead: false };
}

function killEnemy(e, by, noDrop) {
  if (e.ace) { if (noDrop) aceGone(e); else aceBeaten(e); return; }
  e.dead = true;
  const d = ETYPES[e.type];
  const gold = twist === 'gold' ? 2 : 1;
  if (by && (by.turret || by.ai)) {
    // turret and AI friend kills: the points are split between the joined players
    earnShared(d.score * gold, e.x, e.y - 10);
  } else if (by && by.team === 0) earn(by, Math.round(d.score * (e.elite ? 4 : 1) * gold * (e.boss ? 1 : addCombo(e.x, e.y)) / 10) * 10, e.x, e.y - 10);
  burst(e.x, e.y, d.col, e.boss ? 90 : 20, e.boss ? 320 : 170, e.boss ? 1.4 : 0.6); ring(e.x, e.y, d.lite, e.boss ? 120 : 34);
  if (e.boss) {
    addResearch(BOSS_RP, e.x, e.y + 14);
    quiet = false; sfx.bigboom(); shake = 18; for (const b of bases) b.stock = 0; pending = []; slowMotion(1.1); scorch(e.x, e.y, 46);
    for (const o of enemies) if (!o.dead) killEnemy(o, null, true);
    return;
  }
  sfx.boom(); shake = Math.max(shake, 4.5); scorch(e.x, e.y, 13 + Math.random() * 5); burst(e.x, e.y, '#ffffff', 6, 230, 0.25); burst(e.x, e.y, '#4a5263', 8, 110, 0.9);
  if (noDrop) { bank.cash += e.bag; return; }
  if (by && by.team === 0) freezeFrame(0.035);
  if (e.loot.length) { dropLoot(e); return; }
  if (Math.random() < DROP_CHANCE && powerups.filter(u => u.ttl !== Infinity && u.type !== 'chip' && u.type !== 'bag').length < 4) {
    const keys = ['rapid', 'pierce', 'shield', 'repair', 'life'], wts = [1.6, 2.5, 2.5, core.hp < core.max ? 3 : 1, 1];
    let r = Math.random() * wts.reduce((a, b) => a + b, 0), k = 0;
    while (r > wts[k]) r -= wts[k++];
    powerups.push({ x: e.x, y: e.y, type: keys[k], ttl: PICKUP_TTL });
  }
}
// Repair Tank: every few seconds, one damaged normal enemy close by gets some health back (never itself, an ace or the boss)
function updateRepair(e, dt) {
  e.fix -= dt;
  if (e.fix > 0) return;
  let best = null, bd = REPAIR_TANK.range;
  for (const o of enemies) {
    if (o === e || o.dead || o.boss || o.ace || o.hp >= o.maxHp) continue;
    const d = Math.hypot(o.x - e.x, o.y - e.y);
    if (d <= bd) { bd = d; best = o; }
  }
  if (!best) return;                 // stays ready until someone needs it
  best.hp = Math.min(best.maxHp, best.hp + Math.max(1, Math.round(best.maxHp * REPAIR_TANK.heal))); e.fix = e.squad ? REPAIR_TANK.raid : REPAIR_TANK.every; e.beam = { o: best, t: 0.5 };
  burst(best.x, best.y, ETYPES.repair.lite, 8, 70, 0.5); ring(best.x, best.y, ETYPES.repair.lite, 22); sfx.repair();
}

function foeShare(k, n) { const f = NEW_FOES[k]; return n < f.from ? 0 : Math.min(f.max, f.intro + (n - f.from) * f.step); }
function rollType(n, skip) {
  const m = Math.min(n, 30);       // the original mix stops drifting after level 30
  const w = { grunt: Math.max(1.5, 6 - m * 0.6), scout: 0.6 + m * 0.3, gunner: m > 1 ? m * 0.4 : 0,
              heavy: m > 2 ? (m - 2) * 0.45 : 0, striker: m > 10 ? (m - 10) * 0.6 : 0 };
  const base = Object.keys(w).reduce((a, k) => a + w[k], 0);
  let share = 0;
  for (const k in NEW_FOES) share += foeShare(k, n);
  for (const k in w) w[k] *= (1 - share) / base;
  for (const k in NEW_FOES) w[k] = foeShare(k, n);
  if (skip) for (const k of skip) w[k] = 0;
  const keys = Object.keys(w), total = keys.reduce((a, k) => a + w[k], 0);
  let r = Math.random() * total, k = 0;
  while (k < keys.length - 1 && r > w[keys[k]]) r -= w[keys[k++]];
  return keys[k];
}
// a type whose cap is reached (alive + warping in) is swapped for another eligible type, so the queue never stalls
function uncapped(type) {
  const skip = new Set();
  while (ETYPES[type].cap && enemies.filter(e => !e.dead && e.type === type).length + pending.filter(s => s.type === type).length >= ETYPES[type].cap) {
    skip.add(type); type = rollType(wave, skip);
  }
  return type;
}

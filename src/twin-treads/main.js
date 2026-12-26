// Starts the frame loop, so it must load last. Also adds window.__tt for debugging from the console.
'use strict';

document.addEventListener('visibilitychange', () => { if (document.hidden && (state === 'playing' || state === 'clear')) openPause(); });
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000)); last = now;
  update(bendTime(dt)); render(); updateMusic();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// small read-only window for debugging from the console
window.__tt = () => ({ state, wave, maxLevel: MAX_LEVEL, core: core.hp, enemies: enemies.length, queue: queue.length, pending: pending.length, bullets: bullets.length,
  boss: boss && !boss.dead ? { hp: boss.hp, maxHp: boss.maxHp, x: boss.x, y: boss.y } : null, coreMax: core.max, coreShield: core.shield, teamUp: { ...teamUp }, won, bank: { ...bank }, unlocked: [...unlocked],
  towers: towers.map(t => ({ kind: t.kind, c: t.c, r: t.r, hp: t.hp })), bombs: charges.map(b => ({ x: b.x, y: b.y, p: b.p.idx })), decoys: decoys.length, jamT, thawLeft, hq: hq && { hp: hq.hp, max: hq.max, dead: hq.dead }, allies: allies.map(a => ({ x: a.x, y: a.y, dead: a.dead, armor: a.armor, backup: !!a.from })), empTimer, twist, combo: { ...combo },
  boxes: boxes.map(b => ({ kind: b.kind, x: b.x, y: b.y, fall: b.fall })), roles: enemies.map(e => e.role), powerups: powerups.map(u => u.type),
  boons: enemies.filter(e => e.boons.length || e.loot.length).map(e => ({ boons: e.boons, loot: e.loot, guard: e.guard })),
  players: players.map(p => p && { x: p.x, y: p.y, dir: p.dir, lives: p.lives, score: p.score, dead: p.dead, up: p.up, shop: p.shop, bombT: p.bombT, ice: p.ice, giant: p.giant, kits: p.kits, kitSel: p.kitSel, armor: p.armor,
                                   frozen: p.frozen, mark: p.mark, rescueT: p.rescueT }),
  slots: slots.slice(), pads: livePads() });
window.__tt.goto = n => startWave(Math.max(1, Math.min(MAX_LEVEL, Math.floor(n) || 1)));
window.__tt.box = kind => { const s = boxSpot(); if (s) boxes.push({ x: s.x, y: s.y, kind, fall: BOX.fall, ttl: BOX.ttl }); };
window.__tt.give = (cash, rp) => { bank.cash += cash || 0; bank.rp += rp || 0; };
window.__tt.skip = () => { queue = []; pending = []; for (const e of enemies) if (!e.dead) killEnemy(e, null, true); };

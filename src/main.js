// Starts the frame loop, so it must load last. Also adds window.__tt for debugging from the console.
'use strict';

document.addEventListener('visibilitychange', () => { if (document.hidden && (state === 'playing' || state === 'clear')) { prevState = state; state = 'paused'; } });
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, Math.max(0, (now - last) / 1000)); last = now;
  update(dt); render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// small read-only window for debugging from the console
window.__tt = () => ({ state, wave, maxLevel: MAX_LEVEL, core: core.hp, enemies: enemies.length, queue: queue.length, pending: pending.length, bullets: bullets.length,
  boss: boss && !boss.dead ? { hp: boss.hp, maxHp: boss.maxHp, x: boss.x, y: boss.y } : null, coreMax: core.max, coreShield: core.shield, teamUp: { ...teamUp }, won,
  players: players.map(p => p && { x: p.x, y: p.y, dir: p.dir, lives: p.lives, score: p.score, dead: p.dead, up: p.up, choices: p.choices, sel: p.sel, picked: p.picked, armor: p.armor,
                                   frozen: p.frozen, mark: p.mark, rescueT: p.rescueT }),
  slots: slots.slice(), pads: livePads() });
window.__tt.goto = n => startWave(Math.max(1, Math.min(MAX_LEVEL, Math.floor(n) || 1)));
window.__tt.skip = () => { queue = []; pending = []; for (const e of enemies) if (!e.dead) killEnemy(e, null, true); };

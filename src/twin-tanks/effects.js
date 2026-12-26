// Particle bursts and rings.
'use strict';

function burst(x, y, col, n, spd, life) {
  if (!onScreen(x, y, 120)) return;
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.283, s = spd * (0.25 + Math.random() * 0.75);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.5 + Math.random() * 0.5), max: life, col, size: 1.5 + Math.random() * 3 });
  }
}
function ring(x, y, col, r) { parts.push({ x, y, ring: r, life: 0.45, max: 0.45, col }); }

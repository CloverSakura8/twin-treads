// Sound effects, generated with the Web Audio API (no sound files).
'use strict';

let ac = null, muted = false;
let quiet = false;                     // true while the game is busy with something off screen (offstage in game.js)
function audio() {
  if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; } }
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
  return ac;
}
function tone(freq, dur, type, vol, slideTo, delay) {
  if (!ac || muted || quiet || ac.state !== 'running') return;
  const t0 = ac.currentTime + (delay || 0);
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(vol || 0.06, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(ac.destination);
  o.start(t0); o.stop(t0 + dur + 0.02);
}
let noiseBuf = null;
function noise(dur, vol, cutoff) {
  if (!ac || muted || quiet || ac.state !== 'running') return;
  if (!noiseBuf) {
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.value = cutoff || 1200;
  g.gain.setValueAtTime(vol || 0.15, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  s.connect(f); f.connect(g); g.connect(ac.destination);
  s.start(0, Math.random() * 0.5, dur + 0.05);
}
const sfx = {
  shoot: team => tone(team ? 300 : 540, 0.09, 'square', 0.045, team ? 170 : 250),
  wall: () => noise(0.08, 0.08, 1800),
  clang: () => tone(950, 0.06, 'triangle', 0.06, 620),
  boom: () => { noise(0.35, 0.2, 700); tone(130, 0.3, 'sawtooth', 0.07, 40); },
  bigboom: () => { noise(0.9, 0.3, 500); tone(90, 0.8, 'sawtooth', 0.1, 30); },
  power: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.12, 'triangle', 0.08, 0, i * 0.06)),
  join: () => { tone(440, 0.1, 'triangle', 0.08); tone(660, 0.14, 'triangle', 0.08, 0, 0.09); },
  tick: () => tone(660, 0.08, 'square', 0.05),
  go: () => tone(990, 0.3, 'square', 0.06),
  core: () => { tone(200, 0.4, 'sawtooth', 0.12, 60); noise(0.3, 0.2, 900); },
  emp: () => tone(1400, 0.6, 'sine', 0.1, 80),
  clear: () => [392, 523, 659, 784].forEach((f, i) => tone(f, 0.18, 'square', 0.05, 0, i * 0.11)),
  freeze: () => { tone(880, 0.5, 'sine', 0.07, 220); noise(0.3, 0.06, 3000); },
  rescue: () => [523, 784, 1047, 1319].forEach((f, i) => tone(f, 0.16, 'triangle', 0.08, 0, i * 0.08)),
  repair: () => tone(700, 0.14, 'sine', 0.04, 1100),
  turret: () => tone(760, 0.06, 'square', 0.03, 430),
  chip: () => [988, 1319, 1760].forEach((f, i) => tone(f, 0.09, 'sine', 0.08, 0, i * 0.05)),
  steal: () => [620, 440, 294].forEach((f, i) => tone(f, 0.13, 'sawtooth', 0.05, 0, i * 0.08)),
  elite: () => { tone(220, 0.22, 'sawtooth', 0.05, 330); tone(330, 0.22, 'sawtooth', 0.04, 495, 0.12); },
  unlock: () => [440, 554, 659, 880, 1109].forEach((f, i) => tone(f, 0.14, 'triangle', 0.07, 0, i * 0.05)),
  nope: () => { tone(170, 0.09, 'square', 0.05); tone(130, 0.12, 'square', 0.05, 0, 0.09); },
  zap: () => { tone(1800, 0.12, 'sawtooth', 0.05, 300); noise(0.1, 0.06, 6000); },
  place: () => tone(260, 0.1, 'triangle', 0.09, 180),
  decoy: () => [500, 750, 500, 750].forEach((f, i) => tone(f, 0.06, 'sine', 0.07, 0, i * 0.05)),
  jet: () => { noise(1.1, 0.12, 900); tone(500, 1.0, 'sawtooth', 0.03, 120); },
  rocket: () => { noise(0.35, 0.07, 1600); tone(320, 0.3, 'sawtooth', 0.03, 760); },
  ace: () => { [196, 196, 262, 233, 311].forEach((f, i) => tone(f, i === 4 ? 0.5 : 0.13, 'sawtooth', 0.07, 0, i * 0.13)); noise(0.5, 0.06, 500); },
  aceDown: () => [523, 659, 784, 659, 1047, 1319].forEach((f, i) => tone(f, i === 5 ? 0.4 : 0.11, 'square', 0.06, 0, 0.15 + i * 0.09)),
  charge: () => tone(110, 0.95, 'sawtooth', 0.07, 880),
  nova: () => { tone(90, 0.5, 'sine', 0.22, 30); tone(700, 0.35, 'sawtooth', 0.05, 90); noise(0.4, 0.18, 2200); },
  drop: () => { tone(880, 0.5, 'sine', 0.05, 440); tone(1320, 0.12, 'triangle', 0.05, 0, 0.05); },
  boxUs: () => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.13, 'square', 0.05, 0, i * 0.05)),
  boxThem: () => [440, 349, 262, 196].forEach((f, i) => tone(f, 0.18, 'sawtooth', 0.06, 0, i * 0.08)),
  crack: () => { noise(0.05, 0.12, 5000); tone(1500, 0.04, 'triangle', 0.05, 900); },
  combo: n => { const f = 440 * Math.pow(2, Math.min(n, 14) / 12); tone(f, 0.09, 'square', 0.05); tone(f * 1.5, 0.12, 'square', 0.045, 0, 0.06); },
  hq: () => { tone(420, 0.12, 'square', 0.06, 180); noise(0.12, 0.1, 1200); },
  warp: () => { tone(260, 0.45, 'sine', 0.1, 1500); tone(390, 0.45, 'triangle', 0.05, 2200, 0.05); },
  alarm: () => [880, 660, 880, 660].forEach((f, i) => tone(f, 0.12, 'square', 0.05, 0, i * 0.13)),
  build: () => { noise(0.1, 0.08, 900); tone(330, 0.12, 'triangle', 0.06, 440); },
};

// The soundtrack: a small step sequencer playing an original chiptune loop. It adds layers as things heat up.
// M steps through everything on, sound effects only, and silent.
'use strict';

const MUSIC_VOL = 0.5;      // kept under the sound effects
let musicOn = true, song = { step: 0, next: 0, heat: 0 };
const midi = n => 440 * Math.pow(2, (n - 69) / 12);
const CHORDS = [[38, 0, 3, 7], [34, 0, 4, 7], [41, 0, 4, 7], [36, 0, 4, 7], [38, 0, 3, 7], [34, 0, 4, 7], [31, 0, 3, 7], [33, 0, 4, 7]];      // root note, then the chord above it
const BASS = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 1, 1, 0];
const TUNE = [
  [12, 0, 0, 7, 0, 0, 10, 0, 12, 0, 15, 0, 14, 0, 10, 0], [7, 0, 0, 0, 10, 0, 12, 0, 10, 0, 7, 0, 5, 0, 3, 0],
  [5, 0, 0, 5, 0, 0, 7, 0, 9, 0, 12, 0, 9, 0, 7, 0], [4, 0, 0, 7, 0, 0, 12, 0, 11, 0, 7, 0, 4, 0, 0, 0]];
function note(f, t, len, type, vol, slide) {
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + len);
  g.gain.setValueAtTime(vol * MUSIC_VOL, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + len + 0.02);
}
function hiss(t, len, vol, cutoff) {
  if (!noiseBuf) return;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'highpass'; f.frequency.value = cutoff; g.gain.setValueAtTime(vol * MUSIC_VOL, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(f); f.connect(g); g.connect(ac.destination); s.start(t, Math.random() * 0.5, len + 0.02);
}
// 0: menus and the workshop. 1: playing. 2: a base under attack, a boss, or a big combo
function musicHeat() {
  if (state === 'lobby' || state === 'countdown' || state === 'upgrade' || state === 'controls') return 0;
  return (boss && !boss.dead) || core.hp <= 1 || bases.some(b => !b.dead && b.alarmT > 0) || combo.n >= 4 ? 2 : 1;
}
function updateMusic() {
  if (!ac || ac.state !== 'running' || muted || !musicOn || state === 'paused' || state === 'gameover') { song.next = 0; return; }
  if (!noiseBuf) noise(0.01, 0.0002);
  if (!song.next || song.next < ac.currentTime - 0.3) song.next = ac.currentTime + 0.06;
  while (song.next < ac.currentTime + 0.14) {
    const s = song.step % 16, bar = Math.floor(song.step / 16), t = song.next;
    if (s === 0) song.heat = musicHeat();
    const h = song.heat, ch = CHORDS[bar % 8], len = 60 / (h === 2 ? 148 : h === 1 ? 138 : 112) / 4;
    if (BASS[s]) note(midi(ch[0] + (s === 13 || s === 14 ? 12 : 0)), t, len * 1.7, 'triangle', h ? 0.085 : 0.06);
    if (h && s % 4 === 0) note(150, t, 0.11, 'sine', 0.13, 42);
    if (h && s % 8 === 4) { hiss(t, 0.11, 0.05, 1400); note(210, t, 0.07, 'triangle', 0.035, 120); }
    if (h && s % 2 === (h === 2 ? s % 2 : 0)) hiss(t, 0.03, s % 4 === 2 ? 0.022 : 0.012, 7000);
    if (h === 2 || s % 2 === 0) note(midi(ch[0] + 24 + ch[1 + (Math.floor(s / (h === 2 ? 1 : 2)) % 3)]), t, len * 0.9, 'square', h === 2 ? 0.013 : 0.009);
    if (h && bar % 8 >= (h === 2 ? 0 : 4)) { const k = TUNE[bar % 4][s]; if (k) note(midi(62 + k), t, len * 2.2, 'square', 0.017); }
    song.step++; song.next += len;
  }
}

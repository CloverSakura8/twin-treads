// Canvas setup and drawing the arena: tiles, core, tanks, pickups, bullets, particles, banners.
'use strict';

const cv = document.getElementById('game'), ctx = cv.getContext('2d');
if (!ctx.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function (x, y, w, h) { this.rect(x, y, w, h); };
}
function resize() {
  const dpr = window.devicePixelRatio || 1;
  const s = Math.min(innerWidth / W, innerHeight / H);
  cv.style.width = Math.floor(W * s) + 'px';
  cv.style.height = Math.floor(H * s) + 'px';
  cv.width = Math.floor(W * s * dpr);
  cv.height = Math.floor(H * s * dpr);
}
addEventListener('resize', resize); resize();

function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
function hex(r) { ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 3 * i + Math.PI / 6; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); }
function txt(s, x, y, size, col, align, weight) {
  ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT; ctx.fillStyle = col; ctx.textAlign = align || 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(s, x, y);
}
function drawWall(c, r, hp) {
  const x = c * T, y = r * T, ok = hp > 1, foe = isFoeRing(c, r);      // the enemy base's bricks are red
  ctx.fillStyle = foe ? (ok ? '#a8434a' : '#6f2c35') : ok ? '#b97a45' : '#8b5c36'; rr(x + 1.5, y + 1.5, T - 3, T - 3, 4); ctx.fill();
  ctx.strokeStyle = foe ? '#5f1f29' : ok ? '#7a4a22' : '#5d3a1c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + T - 6, y + T - 6); ctx.moveTo(x + T - 6, y + 6); ctx.lineTo(x + 6, y + T - 6); ctx.stroke();
  ctx.strokeStyle = foe ? (ok ? '#e07a78' : '#a35055') : ok ? '#e2aa72' : '#a9794f'; rr(x + 4, y + 4, T - 8, T - 8, 2); ctx.stroke();
  if (!ok) {
    ctx.strokeStyle = '#1d1209'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(x + 5, y + 12); ctx.lineTo(x + 13, y + 15); ctx.lineTo(x + 11, y + 23); ctx.lineTo(x + 19, y + 28);
    ctx.moveTo(x + 27, y + 6); ctx.lineTo(x + 21, y + 13); ctx.lineTo(x + 25, y + 19); ctx.stroke();
  }
  if (hp > 2) {
    // Reinforced Walls: steel bands, one per extra hit
    ctx.fillStyle = '#9fb0c8';
    for (let k = 0; k < Math.min(2, hp - 2); k++) { ctx.fillRect(x + 2, y + 9 + k * 11, T - 4, 3); ctx.fillStyle = '#7b8aa3'; }
    ctx.fillStyle = '#2f394b'; for (const ox of [6, T - 6]) { ctx.beginPath(); ctx.arc(x + ox, y + 10.5, 1.2, 0, 6.3); ctx.fill(); }
  }
}
function drawBlock(c, r) {
  const x = c * T, y = r * T;
  ctx.fillStyle = '#4c5a72'; rr(x + 1, y + 1, T - 2, T - 2, 3); ctx.fill();
  ctx.fillStyle = '#6f80a0'; rr(x + 4, y + 4, T - 8, T - 8, 2); ctx.fill();
  ctx.fillStyle = '#8fa2c4'; ctx.fillRect(x + 4, y + 4, T - 8, 3);
  ctx.fillStyle = '#2f394b';
  for (const [ox, oy] of [[8, 9], [24, 9], [8, 24], [24, 24]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, 1.8, 0, 6.3); ctx.fill(); }
}
function drawWater(c, r) {
  const x = c * T, y = r * T;
  ctx.fillStyle = '#0f3558'; ctx.fillRect(x, y, T, T);
  ctx.strokeStyle = 'rgba(110,200,255,0.55)'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let k = 0; k < 3; k++) {
    const yy = y + 6 + k * 10;
    for (let i = 0; i <= 8; i++) { const xx = x + i * 4, o = Math.sin(time * 2.2 + (xx + k * 13) * 0.2) * 2; if (i === 0) ctx.moveTo(xx, yy + o); else ctx.lineTo(xx, yy + o); }
  }
  ctx.stroke();
}
function drawCanopy(c, r) {
  const x = c * T, y = r * T;
  ctx.fillStyle = 'rgba(38,140,84,0.93)';
  for (const [ox, oy, rad] of [[9, 9, 10], [23, 10, 10], [10, 23, 10], [23, 23, 10], [16, 16, 11]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, rad, 0, 6.3); ctx.fill(); }
  ctx.fillStyle = 'rgba(120,220,150,0.8)';
  for (const [ox, oy] of [[8, 7], [22, 9], [14, 18], [25, 23], [8, 25]]) { ctx.beginPath(); ctx.arc(x + ox, y + oy, 2.2, 0, 6.3); ctx.fill(); }
}
// small per-tile variation that stays the same every frame
function seed(c, r, k) { const v = Math.sin(c * 12.9898 + r * 78.233 + k * 37.719) * 43758.5453; return v - Math.floor(v); }
function drawMud(c, r) {
  const x = c * T, y = r * T;
  ctx.fillStyle = '#3a2a1d'; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = '#4d3826';
  for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.ellipse(x + 6 + seed(c, r, k) * 20, y + 6 + seed(c, r, k + 3) * 20, 5 + seed(c, r, k + 6) * 4, 3 + seed(c, r, k + 9) * 2, 0, 0, 6.3); ctx.fill(); }
  ctx.fillStyle = 'rgba(20,12,6,0.55)';
  for (let k = 0; k < 4; k++) { ctx.beginPath(); ctx.arc(x + 4 + seed(c, r, k + 12) * 24, y + 4 + seed(c, r, k + 16) * 24, 1.4, 0, 6.3); ctx.fill(); }
}
function drawIce(c, r) {
  const x = c * T, y = r * T;
  ctx.fillStyle = '#5d9bb8'; ctx.fillRect(x, y, T, T);
  ctx.fillStyle = 'rgba(220,245,255,0.18)'; ctx.fillRect(x, y, T, T / 2);
  ctx.strokeStyle = 'rgba(235,250,255,0.75)'; ctx.lineWidth = 1.2; ctx.beginPath();
  const o = seed(c, r, 1) * 10;
  ctx.moveTo(x + 4 + o, y + 6); ctx.lineTo(x + 14 + o, y + 2);
  ctx.moveTo(x + 6, y + 22 - o * 0.5); ctx.lineTo(x + 20, y + 14 - o * 0.5);
  ctx.moveTo(x + 18, y + 28); ctx.lineTo(x + 28, y + 22);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(40,90,120,0.5)'; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, T - 1, T - 1);
}
function drawRubble(c, r) {
  const x = c * T, y = r * T;
  ctx.fillStyle = '#2b2520'; ctx.fillRect(x + 1, y + 1, T - 2, T - 2);
  for (let k = 0; k < 6; k++) {
    const px = x + 5 + seed(c, r, k) * 22, py = y + 5 + seed(c, r, k + 7) * 22, s = 2.5 + seed(c, r, k + 14) * 3;
    ctx.fillStyle = k % 2 ? '#7a6350' : '#9a8068';
    ctx.beginPath(); ctx.moveTo(px - s, py); ctx.lineTo(px, py - s * 0.8); ctx.lineTo(px + s, py + s * 0.3); ctx.lineTo(px - s * 0.2, py + s); ctx.closePath(); ctx.fill();
  }
}
function drawSandbag(c, r) {
  const x = c * T, y = r * T;
  for (let row = 0; row < 3; row++) {
    const off = row % 2 ? 6 : 0;
    for (let k = -1; k < 3; k++) {
      const bx = x + 2 + off + k * 12, by = y + 3 + row * 9;
      if (bx + 11 < x + 2 || bx > x + T - 2) continue;
      const l = Math.max(bx, x + 2), rgt = Math.min(bx + 11, x + T - 2);
      ctx.fillStyle = '#c8b07a'; rr(l, by, rgt - l, 8, 3.5); ctx.fill();
      ctx.strokeStyle = '#7d6840'; ctx.lineWidth = 1; rr(l, by, rgt - l, 8, 3.5); ctx.stroke();
    }
  }
}
function drawCore() {
  const col = ['#4a5263', '#ff6b6b', '#ffd84d', '#6dffb0'][Math.min(3, Math.max(0, core.hp))];
  ctx.save(); ctx.translate(CORE.c * T + 16, CORE.r * T + 16);
  ctx.fillStyle = '#16213a'; rr(-15, -15, 30, 30, 7); ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 2; rr(-14, -14, 28, 28, 6); ctx.stroke();
  if (core.hp > 0) {
    const pulse = 1 + 0.1 * Math.sin(time * (8 - core.hp * 1.5));
    ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.fillStyle = col; hex(9 * pulse); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.75)'; hex(3.5); ctx.fill();
  } else {
    ctx.strokeStyle = '#2a3142'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(-8, -8); ctx.lineTo(8, 8); ctx.moveTo(8, -8); ctx.lineTo(-8, 8); ctx.stroke();
  }
  if (core.safe > 0 && core.hp > 0) { ctx.globalAlpha = 0.35 + 0.25 * Math.sin(time * 14); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.5; rr(-19, -19, 38, 38, 9); ctx.stroke(); ctx.globalAlpha = 1; }
  if (core.shield > 0) {
    ctx.strokeStyle = 'rgba(125,184,255,' + (0.55 + 0.25 * Math.sin(time * 4)) + ')'; ctx.lineWidth = 2; hex(22); ctx.stroke();
  }
  if (core.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, core.flash * 1.2) + ')'; rr(-15, -15, 30, 30, 7); ctx.fill(); }
  ctx.restore();
}
// an enemy base's headquarters: a red core with a health bar under it, and a chevron for each upgrade it has had
function drawHQ(hq) {
  const k = Math.max(0, hq.hp / hq.max), col = k > 0.6 ? '#ff5a4a' : k > 0.3 ? '#ff8a3c' : '#ffc23c', hot = hq.flash > 0;
  ctx.save(); ctx.translate(hq.x, hq.y);
  ctx.fillStyle = '#2b1119'; rr(-15, -15, 30, 30, 7); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; rr(-14, -14, 28, 28, 6); ctx.stroke();
  ctx.save(); ctx.translate(0, -2.5); ctx.rotate(time * 0.6);
  ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.fillStyle = col; ctx.beginPath();
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = (i % 2 ? 5.5 : 10) * (1 + 0.07 * Math.sin(time * 5)); ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
  ctx.fillStyle = '#2b1119'; ctx.beginPath(); ctx.arc(0, 0, 3.6, 0, 6.3); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#12060b'; rr(-13, 9.5, 26, 4.5, 2); ctx.fill(); ctx.fillStyle = col; rr(-12, 10.3, Math.max(2, 24 * k), 2.9, 1.4); ctx.fill();
  if (hot) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.85, hq.flash * 2.6) + ')'; rr(-15, -15, 30, 30, 7); ctx.fill(); }
  chevrons(0, -21, hq.tech, '#ffd84d');
  ctx.restore();
}
function chevrons(x, y, n, col) {
  if (!n) return;
  ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i < n; i++) { const x0 = x + (i - (n - 1) / 2) * 8; ctx.moveTo(x0 - 3, y + 2); ctx.lineTo(x0, y - 1.5); ctx.lineTo(x0 + 3, y + 2); }
  ctx.stroke();
}
function drawTank(t, pal, kind) {
  ctx.save(); ctx.translate(t.rx, t.ry); ctx.rotate(t.dir * Math.PI / 2);
  if (t.giant > 0) { const k = 1.45 + (t.giant < 2 ? 0.1 * Math.sin(time * 22) : 0); ctx.scale(k, k); }
  ctx.fillStyle = '#161c2b'; rr(-13, -13, 7, 26, 2.5); ctx.fill(); rr(6, -13, 7, 26, 2.5); ctx.fill();
  ctx.strokeStyle = pal.dark; ctx.lineWidth = 1.5; ctx.beginPath();
  const ph = ((t.tread % 1) + 1) % 1 * 5;
  for (let y = -11 - ph + 5; y < 12; y += 5) { ctx.moveTo(-12, y); ctx.lineTo(-7.5, y); ctx.moveTo(7.5, y); ctx.lineTo(12, y); }
  ctx.stroke();
  const flash = t.flash > 0, big = kind === 'heavy' || kind === 'guardian' || kind === 'siege';
  ctx.fillStyle = flash ? '#ffffff' : pal.col;
  if (kind === 'scout' || kind === 'interceptor') { ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(7, -5); ctx.lineTo(7, 11); ctx.lineTo(-7, 11); ctx.lineTo(-7, -5); ctx.closePath(); ctx.fill(); }
  else if (kind === 'siege') { rr(-10, -10, 20, 22, 2); ctx.fill(); }
  else if (kind === 'truck') { rr(-8, -13, 16, 8, 3); ctx.fill(); ctx.fillStyle = flash ? '#ffffff' : pal.dark; rr(-9, -4, 18, 16, 2); ctx.fill(); ctx.restore(); ctx.save(); ctx.translate(t.rx, t.ry); icon('coin', 0, 0, 0.7, pal.col); if (t.hp > 1) hpPips(t); ctx.restore(); return; }
  else { rr(-8, -11, 16, 22, kind === 'heavy' || kind === 'guardian' ? 2 : 5); ctx.fill(); }
  if (kind === 'ace') {      // racing stripes, and fins at the back
    ctx.fillStyle = flash ? '#ffffff' : pal.lite; ctx.fillRect(-5.5, -11, 2.4, 22); ctx.fillRect(3.1, -11, 2.4, 22);
    ctx.fillStyle = pal.dark; ctx.beginPath(); ctx.moveTo(-8, 6); ctx.lineTo(-13, 15); ctx.lineTo(-5, 12); ctx.closePath(); ctx.moveTo(8, 6); ctx.lineTo(13, 15); ctx.lineTo(5, 12); ctx.closePath(); ctx.fill();
  }
  if (kind === 'interceptor') {   // swept-back stripes
    ctx.strokeStyle = flash ? '#ffffff' : pal.lite; ctx.lineWidth = 1.6; ctx.beginPath();
    ctx.moveTo(-6, 11); ctx.lineTo(0, 6); ctx.lineTo(6, 11); ctx.moveTo(-6, -1); ctx.lineTo(0, -6); ctx.lineTo(6, -1); ctx.stroke();
  }
  ctx.fillStyle = pal.dark;
  const bw = kind === 'heavy' ? 6 : kind === 'siege' ? 7 : 4, bl = kind === 'gunner' ? 17 : kind === 'siege' ? 12 : 15;
  rr(-bw / 2, -bl, bw, bl + 2, 1.5); ctx.fill();
  if (kind === 'gunner') { ctx.fillRect(-3.5, -bl, 7, 3); }
  if (kind === 'siege') { ctx.fillRect(-5.5, -bl - 1, 11, 4); }                     // stubby mortar mouth
  if (kind === 'guardian') { ctx.fillStyle = flash ? '#ffffff' : pal.lite; rr(-10, -14, 20, 4.5, 2); ctx.fill(); }   // front armour plate
  ctx.fillStyle = flash ? '#ffffff' : pal.lite; ctx.beginPath(); ctx.arc(0, 2, big ? 7 : 5.5, 0, 6.3); ctx.fill();
  ctx.fillStyle = pal.dark;
  if (kind === 'repair') { ctx.fillStyle = '#ffffff'; ctx.fillRect(-1.2, -2, 2.4, 8); ctx.fillRect(-4, 0.8, 8, 2.4); }  // white cross
  else { ctx.beginPath(); ctx.arc(0, 2, big ? 3.5 : 2.2, 0, 6.3); ctx.fill(); }
  if (t.maxHp > 1 && !t.ace) hpPips(t);
  ctx.restore();
}
function drawMine(m) {
  const on = (time * 1.6 + m.c * 0.37 + m.r * 0.21) % 1 < 0.3;
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.arc(m.x, m.y + 1.5, 9, 0, 6.3); ctx.fill();
  ctx.fillStyle = '#5b3340'; for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; ctx.beginPath(); ctx.arc(m.x + Math.cos(a) * 8, m.y + Math.sin(a) * 8, 2, 0, 6.3); ctx.fill(); }
  ctx.fillStyle = '#8c4455'; ctx.beginPath(); ctx.arc(m.x, m.y, 7.5, 0, 6.3); ctx.fill(); ctx.fillStyle = on ? '#ffdf6b' : '#ff5a4a'; ctx.beginPath(); ctx.arc(m.x, m.y, 3, 0, 6.3); ctx.fill();
}
function star(x, y, r) { ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); }
// an ace: a bit bigger than the rest, in its own colours, with a glow. While its shockwave builds up, the ring shows how far it'll reach
function drawAce(e) {
  const A = e.ace;
  if (e.charge > 0) {
    const r = ACE.wave.r[e.nova - 1], k = 1 - e.charge / ACE.wave.warn;
    ctx.globalAlpha = 0.16 + 0.2 * k; ctx.fillStyle = A.col; ctx.beginPath(); ctx.arc(e.rx, e.ry, r * k, 0, 6.3); ctx.fill();
    ctx.globalAlpha = 1; ctx.strokeStyle = Math.floor(time * 12) % 2 ? '#ffffff' : A.col; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.rx, e.ry, r, 0, 6.3); ctx.stroke();
  }
  ctx.globalAlpha = 0.2 + 0.08 * Math.sin(time * 5); ctx.fillStyle = A.col; ctx.beginPath(); ctx.arc(e.rx, e.ry, 25, 0, 6.3); ctx.fill(); ctx.globalAlpha = 1;
  ctx.save(); ctx.translate(e.rx, e.ry); ctx.scale(1.18, 1.18); ctx.translate(-e.rx, -e.ry); drawTank(e, A, 'ace'); ctx.restore();
  ctx.fillStyle = '#ffffff'; star(e.rx, e.ry, 5);
}
function drawAceTag(e) {
  const w = 54, x = e.rx - w / 2, y = e.ry - 29, k = Math.max(0, e.hp / e.maxHp);
  txt(e.ace.name, e.rx + 0.8, y - 7.2, 9.5, 'rgba(5,9,18,0.9)', 'center', 800); txt(e.ace.name, e.rx, y - 8, 9.5, e.ace.lite, 'center', 800);
  ctx.fillStyle = 'rgba(7,11,20,0.85)'; rr(x - 1.5, y - 1.5, w + 3, 8, 3); ctx.fill(); ctx.fillStyle = k < 0.35 ? '#ff5a3c' : e.ace.col; rr(x, y, Math.max(3, w * k), 5, 2); ctx.fill();
}
function hpPips(t) { const n = Math.min(6, t.hp); ctx.fillStyle = '#fff'; for (let i = 0; i < n; i++) ctx.fillRect(-n * 2 + i * 4 + 0.5, 8, 3, 2); }
function drawBoss(e) {
  const d = ETYPES.boss, bv = BOSSES[wave] || BOSSES[20], rage = e.hp < e.maxHp / 2, flash = e.flash > 0;
  ctx.save(); ctx.translate(e.rx, e.ry);
  ctx.save(); ctx.rotate(e.dir * Math.PI / 2);
  ctx.fillStyle = '#161c2b'; rr(-26, -26, 11, 52, 4); ctx.fill(); rr(15, -26, 11, 52, 4); ctx.fill();
  ctx.strokeStyle = d.dark; ctx.lineWidth = 2; ctx.beginPath();
  const ph = ((e.tread % 1) + 1) % 1 * 7;
  for (let y = -23 - ph + 7; y < 25; y += 7) { ctx.moveTo(-25, y); ctx.lineTo(-16, y); ctx.moveTo(16, y); ctx.lineTo(25, y); }
  ctx.stroke();
  if (e.look === 'armored') { ctx.fillStyle = '#6f7d96'; rr(-27, -18, 5, 36, 2); ctx.fill(); rr(22, -18, 5, 36, 2); ctx.fill(); }   // track skirts
  ctx.fillStyle = flash ? '#ffffff' : (rage ? '#ff5a3c' : bv.col); rr(-17, -23, 34, 46, 6); ctx.fill();
  ctx.fillStyle = d.dark; rr(-12, -19, 24, 7, 3); ctx.fill(); rr(-12, 12, 24, 7, 3); ctx.fill();
  if (e.look === 'armored') { ctx.fillStyle = '#9fb0c8'; for (const y of [-8, 2]) ctx.fillRect(-15, y, 30, 3); }
  if (e.look === 'fast') {
    ctx.strokeStyle = flash ? '#ffffff' : '#ffd0dc'; ctx.lineWidth = 2.5; ctx.beginPath();
    for (const y of [-4, 4]) { ctx.moveTo(-11, y + 5); ctx.lineTo(0, y - 2); ctx.lineTo(11, y + 5); }
    ctx.stroke();
  }
  if (e.look === 'final') { ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 2; rr(-17, -23, 34, 46, 6); ctx.stroke(); }
  ctx.restore();
  ctx.rotate(e.aim * Math.PI / 2);
  ctx.fillStyle = d.dark; for (const x of [-15, 0, 15]) { rr(x - 3, -30, 6, 26, 2); ctx.fill(); }
  ctx.fillStyle = flash ? '#ffffff' : (e.look === 'final' ? '#ffe58a' : d.lite); hex(13); ctx.fill();
  ctx.fillStyle = rage ? '#ff5a3c' : d.dark; hex(6 + Math.sin(time * 6)); ctx.fill();
  ctx.restore();
}
// a frozen partner: an iced-over tank, and on the following levels a ring showing rescue progress
function drawMark(p) {
  const m = p.mark;
  ctx.globalAlpha = m.live ? 0.95 : 0.5;
  drawTank({ rx: m.x, ry: m.y, dir: p.dir, tread: 0 }, ICECOL);
  ctx.strokeStyle = 'rgba(230,248,255,0.85)'; ctx.lineWidth = 1.3; ctx.beginPath();
  for (let k = 0; k < 3; k++) { const a = k * Math.PI / 3; ctx.moveTo(m.x - Math.cos(a) * 7, m.y - Math.sin(a) * 7); ctx.lineTo(m.x + Math.cos(a) * 7, m.y + Math.sin(a) * 7); }
  ctx.stroke();
  ctx.globalAlpha = 1;
  txt('P' + (p.idx + 1), m.x, m.y - 24, 9, PCOL[p.idx].col, 'center', 800);
  const saver = players[1 - p.idx];
  if (thawLeft > 0 && saver && !saver.dead) {      // the Defroster is ready: show which button
    if (Math.floor(time * 3) % 3) txt('[' + kitButton(slots[saver.idx]) + '] DEFROST', m.x, m.y + 24, 9, '#ffb066', 'center', 800);
    if (!m.live) return;
  }
  if (!m.live) return;
  const q = players[1 - p.idx], k = q ? Math.min(1, p.rescueT / rescueTime(q)) : 0, qc = q ? PCOL[q.idx].col : '#9fe8ff';
  ctx.strokeStyle = 'rgba(159,232,255,' + (0.35 + 0.25 * Math.sin(time * 4)) + ')'; ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(m.x, m.y, RESCUE.radius, time * 0.8, time * 0.8 + 6.283); ctx.stroke(); ctx.setLineDash([]);
  if (k > 0) { ctx.strokeStyle = qc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(m.x, m.y, RESCUE.radius, -Math.PI / 2, -Math.PI / 2 + k * 6.283); ctx.stroke(); }
  if (thawLeft <= 0 || k > 0) txt(k > 0 ? Math.floor(k * 100) + '%' : 'RESCUE', m.x, m.y + (thawLeft > 0 ? 36 : 24), 8, k > 0 ? qc : '#9fe8ff', 'center', 800);
}

function drawPowerup(u) {
  if (u.ttl < 3 && Math.floor(u.ttl * 6) % 2 === 0) return;
  const d = PU[u.type];
  ctx.save(); ctx.translate(u.x, u.y + Math.sin(time * 4 + u.x) * 2);
  ctx.shadowColor = d.col; ctx.shadowBlur = 12; ctx.fillStyle = '#0d1524'; ctx.strokeStyle = d.col; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, 6.3); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
  puGlyph(u.type); ctx.restore();
}
// the symbol for a pickup, about 14 px wide, centred on (0, 0). Also shown over enemies that have the bonus.
function puGlyph(type) {
  if (type === 'chip') { icon('flask', 0, 0, 0.72, RP_COL); return; }
  ctx.fillStyle = PU[type].col; ctx.strokeStyle = PU[type].col; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (type === 'rapid') { for (const x of [-5, 0, 5]) rrPath(x - 1.3, -5, 2.6, 10); ctx.fill(); }
  else if (type === 'pierce') { ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(2, -4); ctx.lineTo(6, 0); ctx.lineTo(2, 4); ctx.stroke(); }
  else if (type === 'shield') { ctx.moveTo(-5, -5); ctx.lineTo(5, -5); ctx.lineTo(5, 1); ctx.lineTo(0, 6); ctx.lineTo(-5, 1); ctx.closePath(); ctx.stroke(); }
  else if (type === 'bag') { ctx.save(); ctx.scale(0.72, 0.72); ICON.coin(); ctx.restore(); }
  else if (type === 'repair') { ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke(); }
  else { ctx.moveTo(0, 6); ctx.bezierCurveTo(-9, -1, -5, -8, 0, -3); ctx.bezierCurveTo(5, -8, 9, -1, 0, 6); ctx.fill(); }
}
// a tank frozen by a box
function drawIceBlock(t) {
  const h = 18 * (t.giant > 0 ? 1.4 : 1);
  ctx.save(); ctx.translate(t.rx, t.ry);
  ctx.fillStyle = 'rgba(150,220,255,0.42)'; ctx.strokeStyle = 'rgba(230,248,255,0.95)'; ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(-h, -h * 0.6); ctx.lineTo(-h * 0.5, -h); ctx.lineTo(h * 0.7, -h * 0.9); ctx.lineTo(h, -h * 0.2); ctx.lineTo(h * 0.85, h * 0.8); ctx.lineTo(0, h); ctx.lineTo(-h * 0.9, h * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-h * 0.6, -h * 0.4); ctx.lineTo(-h * 0.1, -h * 0.7); ctx.moveTo(-h * 0.6, 0); ctx.lineTo(h * 0.2, -h * 0.6); ctx.stroke();
  ctx.restore();
}
function drawGiantGlow(t, col) {
  ctx.save(); ctx.globalAlpha = 0.28 + 0.1 * Math.sin(time * 8); ctx.fillStyle = col; ctx.beginPath(); ctx.arc(t.rx, t.ry, 29, 0, 6.3); ctx.fill(); ctx.restore();
  ctx.strokeStyle = col; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(t.rx, t.ry, 29, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, t.giant / BOX.giant)); ctx.stroke();
}
// speed lines behind a tank in overdrive
function drawRush(t, col) {
  ctx.save(); ctx.translate(t.rx, t.ry); ctx.rotate(t.dir * Math.PI / 2); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.globalAlpha = 0.75; ctx.beginPath();
  for (const x of [-8, 0, 8]) { const k = (time * 5 + x) % 1; ctx.moveTo(x, 16 + Math.abs(k) * 6); ctx.lineTo(x, 21 + Math.abs(k) * 9); } ctx.stroke(); ctx.restore();
}
// a box: it swings down on a parachute with a beam of light where it's going to land
function drawBox(b) {
  const B = BOXES[b.kind], up = Math.max(0, b.fall / BOX.fall);
  ctx.save(); ctx.translate(b.x, b.y);
  const g = ctx.createLinearGradient(0, -90, 0, 8); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, B.col);
  ctx.globalAlpha = 0.26 + 0.08 * Math.sin(time * 6); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-9, -90); ctx.lineTo(9, -90); ctx.lineTo(19, 8); ctx.lineTo(-19, 8); ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1; ctx.strokeStyle = B.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 10, 19 - 6 * up, 7 - 2 * up, 0, 0, 6.3); ctx.stroke();
  if (b.ttl < 3 && Math.floor(b.ttl * 7) % 2 === 0) { ctx.restore(); return; }
  ctx.translate(Math.sin(time * 3) * 7 * up, -up * 120 + (up ? 0 : Math.sin(time * 4) * 1.5)); ctx.rotate(Math.sin(time * 3) * 0.14 * up);
  if (up > 0) {
    ctx.strokeStyle = '#dfe7f5'; ctx.lineWidth = 1; ctx.beginPath(); for (const x of [-20, -7, 7, 20]) { ctx.moveTo(x, -32); ctx.lineTo(x * 0.5, -13); } ctx.stroke();
    for (let k = 0; k < 4; k++) { ctx.fillStyle = k % 2 ? '#f4f7ff' : B.col; ctx.beginPath(); ctx.moveTo(-22 + k * 11, -32); ctx.quadraticCurveTo(-22 + k * 11 + (k - 1.5) * -2, -52, 0, -54); ctx.quadraticCurveTo(-11 + k * 11 + (k - 1.5) * -2, -52, -11 + k * 11, -32); ctx.closePath(); ctx.fill(); }
  }
  ctx.shadowColor = B.col; ctx.shadowBlur = 16; ctx.fillStyle = '#141f36'; rr(-15, -14, 30, 28, 6); ctx.fill(); ctx.shadowBlur = 0;
  ctx.strokeStyle = B.col; ctx.lineWidth = 2.6; rr(-15, -14, 30, 28, 6); ctx.stroke();
  boxIcon(b.kind); ctx.restore();
  if (!up) { ctx.globalAlpha = 0.95; ctx.font = '800 9px ' + FONT; const w = ctx.measureText(B.name).width + 10; ctx.fillStyle = 'rgba(7,11,20,0.85)'; rr(b.x - w / 2, b.y + 18, w, 13, 4); ctx.fill(); txt(B.name, b.x, b.y + 25, 9, B.col, 'center', 800); ctx.globalAlpha = 1; }
}
function boxIcon(kind) {
  const col = BOXES[kind].col;
  if (kind === 'freeze') icon('cryo', 0, 0, 0.86, col); else if (kind === 'bombs') icon('strike', 0, 0, 0.8, col); else if (kind === 'backup') icon('ally', 0, 0, 0.8, col);
  else if (kind === 'steel') icon('walls', 0, 0, 0.8, col); else if (kind === 'cash') icon('coin', 0, 0, 0.95, col); else if (kind === 'rush') icon('engine', 0, 0, 0.85, col);
  else icon('spare', 0, 0, 0.98, col);
}
function drawAirBomb(b) {
  const col = b.side === 0 ? '255,170,90' : '255,80,70', k = Math.min(1, Math.max(0, b.t / BOX.fuse));
  ctx.strokeStyle = 'rgba(' + col + ',0.95)'; ctx.fillStyle = 'rgba(' + col + ',0.16)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(b.x, b.y, BOX.bombR * 0.85, 0, 6.3); ctx.fill(); ctx.stroke();
  ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(b.x, b.y, 4 + BOX.bombR * 0.8 * k, 0, 6.3); ctx.stroke();
  if (k < 0.45) { const y = b.y - k * 230; ctx.fillStyle = '#dfe7f5'; ctx.beginPath(); ctx.ellipse(b.x, y, 4.5, 8, 0, 0, 6.3); ctx.fill(); ctx.fillStyle = 'rgb(' + col + ')'; ctx.fillRect(b.x - 5, y - 11, 10, 4); }
}
// the night raid: everything goes dark except what has a light on it
let darkCv = null;
function drawNight(v) {
  const S = 0.5;
  if (!darkCv) { darkCv = document.createElement('canvas'); darkCv.width = Math.ceil(VW / VIEW.out * S) + 2; darkCv.height = Math.ceil(VH / VIEW.out * S) + 2; }
  const d = darkCv.getContext('2d');
  d.setTransform(S, 0, 0, S, 0, 0); d.globalCompositeOperation = 'source-over'; d.clearRect(0, 0, v.w + 4, v.h + 4); d.fillStyle = 'rgba(2,4,12,0.93)'; d.fillRect(0, 0, v.w, v.h);
  d.globalCompositeOperation = 'destination-out'; d.translate(-v.x, -v.y);
  const lamp = (x, y, r, a) => { if (x + r < v.x || y + r < v.y || x - r > v.x + v.w || y - r > v.y + v.h) return; const g = d.createRadialGradient(x, y, r * 0.25, x, y, r); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.arc(x, y, r, 0, 6.3); d.fill(); };
  const beam = (t, len, a) => { const an = (t.dir - 1) * Math.PI / 2, g = d.createRadialGradient(t.rx, t.ry, 8, t.rx, t.ry, len); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); d.fillStyle = g; d.beginPath(); d.moveTo(t.rx, t.ry); d.arc(t.rx, t.ry, len, an - 0.42, an + 0.42); d.closePath(); d.fill(); };
  for (const p of friends()) { lamp(p.rx, p.ry, 105, 0.95); beam(p, 260, 0.95); }
  for (const e of enemies) if (inView(v, e.rx, e.ry, 130)) { lamp(e.rx, e.ry, e.boss ? 90 : 34, 0.75); beam(e, 120, 0.6); }
  lamp(mid(CORE.c), mid(CORE.r), 170, 0.9); for (const b of bases) if (!b.dead) lamp(b.x, b.y, 120, 0.85);
  for (const t of towers) lamp(t.x, t.y, 52, 0.8);
  for (const b of bullets) lamp(b.x, b.y, 30, 0.8);
  for (const u of [...powerups, ...boxes, ...decoys, ...airBombs, ...charges, ...captives, ...gates]) lamp(u.x, u.y, 52, 0.9);
  for (const p of players) if (p && p.mark) lamp(p.mark.x, p.mark.y, 56, 0.9);
  for (const p of parts) if (p.ring) lamp(p.x, p.y, p.ring * 1.8, Math.max(0, p.life / p.max) * 0.9);
  ctx.drawImage(darkCv, 0, 0, v.w * S, v.h * S, v.x, v.y, v.w, v.h);
}
// Towers and sentries: a steel plate with the gun, coil or crystal on top, and pips for the hits it has left.
function drawTower(t) {
  const grow = Math.min(1, t.born * 5), flash = t.hit > 0;
  ctx.save(); ctx.translate(t.x, t.y); ctx.scale(grow, grow);
  const portable = t.kind === 'sentry';
  if (portable) {
    ctx.strokeStyle = '#7b8aa3'; ctx.lineWidth = 3; ctx.lineCap = 'round'; ctx.beginPath();
    for (const [x, y] of [[-11, 11], [11, 11], [-11, -11], [11, -11]]) { ctx.moveTo(0, 0); ctx.lineTo(x, y); } ctx.stroke();
    ctx.fillStyle = '#3a465c'; ctx.beginPath(); ctx.arc(0, 0, 9, 0, 6.3); ctx.fill();
  } else {
    const foe = t.team === 1;
    if (t.kind === 'post') { ctx.strokeStyle = t.col; ctx.lineWidth = 2.5; rr(-17, -17, 34, 34, 9); ctx.stroke(); }
    ctx.fillStyle = foe ? '#3a1820' : '#2a3448'; rr(-15, -15, 30, 30, 8); ctx.fill();
    ctx.fillStyle = foe ? '#6e3340' : '#465672'; rr(-13, -14, 26, 25, 7); ctx.fill();
    ctx.fillStyle = foe ? '#92485a' : '#5d6f90'; rr(-13, -14, 26, 5, 3); ctx.fill();
    ctx.fillStyle = '#2a3448'; for (const [x, y] of [[-9, -8], [9, -8], [-9, 7], [9, 7]]) { ctx.beginPath(); ctx.arc(x, y, 1.5, 0, 6.3); ctx.fill(); }
  }
  const foe = t.team === 1, off = foe ? empTimer > 0 : jamT > 0, col = flash ? '#ffffff' : off ? '#6c7a94' : t.col;
  if (t.kind === 'gun' || t.kind === 'post' || foe || portable) {
    ctx.save(); ctx.rotate(t.ang + Math.PI / 2);
    const kick = t.flash > 0 ? 3 : 0;
    ctx.fillStyle = '#18213a'; rr(-3.5, -17 + kick, 7, 14, 2); ctx.fill();
    ctx.fillStyle = col; rr(-2.2, -16 + kick, 4.4, 13, 1.5); ctx.fill();
    ctx.fillStyle = '#18213a'; ctx.beginPath(); ctx.arc(0, 0, 8, 0, 6.3); ctx.fill();
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 6.2, 0, 6.3); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.7)'; ctx.beginPath(); ctx.arc(-1.8, -1.8, 1.9, 0, 6.3); ctx.fill();
    ctx.restore();
  } else if (t.kind === 'tesla') {
    const charge = off ? 0 : 1 - Math.max(0, Math.min(1, t.cool / TOWERS.tesla.gap[Math.max(0, teamUp.tesla - 1)]));
    for (const [y, w] of [[7, 16], [3, 13], [-1, 10]]) { ctx.fillStyle = '#c98b4a'; rr(-w / 2, y, w, 3, 1.5); ctx.fill(); }
    if (!off) { ctx.shadowColor = t.col; ctx.shadowBlur = 4 + 12 * charge; }
    ctx.fillStyle = t.flash > 0 ? '#ffffff' : col; ctx.beginPath(); ctx.arc(0, -8, 5.5 + charge, 0, 6.3); ctx.fill(); ctx.shadowBlur = 0;
    if (charge > 0.6) { ctx.strokeStyle = 'rgba(190,230,255,0.9)'; ctx.lineWidth = 1.2; zigzag(0, -8, Math.cos(time * 13) * 12, -8 + Math.sin(time * 17) * 12, 3, 3); }
  } else {
    if (!off) { ctx.shadowColor = t.col; ctx.shadowBlur = 12; }
    ctx.fillStyle = flash ? '#ffffff' : off ? '#6c7a94' : '#8fdcff';
    ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(6, -5); ctx.lineTo(4, 8); ctx.lineTo(-4, 8); ctx.lineTo(-6, -5); ctx.closePath(); ctx.fill(); ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.65)'; ctx.beginPath(); ctx.moveTo(0, -17); ctx.lineTo(1.5, -4); ctx.lineTo(-1, 8); ctx.lineTo(-4, 8); ctx.lineTo(-6, -5); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffffff'; for (let k = 0; k < t.hp; k++) ctx.fillRect(-t.hp * 2.5 + k * 5 + 0.5, 11.5, 4, 2);
  if (t.kind === 'post') {      // how far someone has got with taking it
    if (t.grab > 0) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 25, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, t.grab / WORLD.takeTime)); ctx.stroke(); }
    if (t.team === 2) txt('TAKE ME', 0, 26, 8.5, '#dfe7f5', 'center', 800);
  }
  ctx.restore();
}
function zigzag(x0, y0, x1, y1, n, j) {
  ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let i = 1; i < n; i++) ctx.lineTo(x0 + (x1 - x0) * i / n + (Math.random() - 0.5) * j * 2, y0 + (y1 - y0) * i / n + (Math.random() - 0.5) * j * 2);
  ctx.lineTo(x1, y1); ctx.stroke();
}
function drawCryoField(t) {
  const r = TOWERS.cryo.range * T;
  ctx.save(); ctx.translate(t.x, t.y);
  ctx.fillStyle = 'rgba(143,220,255,0.055)'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.3); ctx.fill();
  ctx.strokeStyle = 'rgba(205,243,255,0.28)'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 7]); ctx.beginPath(); ctx.arc(0, 0, r, time * 0.15, time * 0.15 + 6.283); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}
function drawDecoy(d) {
  const low = d.t < 2 && Math.floor(d.t * 8) % 2, pc = PCOL[d.p.idx];
  ctx.globalAlpha = (low ? 0.4 : 0.78) + 0.12 * Math.sin(time * 9);
  drawTank({ rx: d.x, ry: d.y, dir: d.dir, tread: time, flash: d.hit }, { col: pc.col, dark: pc.dark, lite: '#ffffff' });
  ctx.globalAlpha = 1;
  ctx.save(); ctx.beginPath(); ctx.rect(d.x - 14, d.y - 16, 28, 32); ctx.clip();
  ctx.fillStyle = 'rgba(13,21,36,0.3)'; for (let y = -18 + (time * 14) % 5; y < 18; y += 5) ctx.fillRect(d.x - 14, d.y + y, 28, 1.6);
  ctx.restore();
  ctx.strokeStyle = UPG.decoy.col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(d.x, d.y, 20, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.max(0, d.t / KITS.decoy.time)); ctx.stroke();
}
function drawStrike(s) {
  for (const b of s.bombs) if (!b.done) {
    ctx.strokeStyle = 'rgba(255,157,77,' + (0.55 + 0.35 * Math.sin(time * 18)) + ')'; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.arc(b.x, b.y, 11, 0, 6.3); ctx.moveTo(b.x - 15, b.y); ctx.lineTo(b.x - 6, b.y); ctx.moveTo(b.x + 6, b.y); ctx.lineTo(b.x + 15, b.y); ctx.moveTo(b.x, b.y - 15); ctx.lineTo(b.x, b.y - 6); ctx.moveTo(b.x, b.y + 6); ctx.lineTo(b.x, b.y + 15); ctx.stroke();
  }
}
function drawPlane(s) {
  const x = s.x + DX[s.dir] * s.k, y = s.y + DY[s.dir] * s.k;
  for (const [ox, oy, col, a] of [[16, 22, '#000000', 0.35], [0, 0, '#dfe7f5', 1]]) {
    ctx.save(); ctx.globalAlpha = a; ctx.translate(x + ox, y + oy); ctx.rotate(s.dir * Math.PI / 2); icon('strike', 0, 0, 2.6, col);
    if (a === 1) { ctx.fillStyle = PCOL[s.p.idx].col; ctx.fillRect(-2, -14, 4, 20); ctx.fillStyle = 'rgba(255,170,80,0.9)'; ctx.beginPath(); ctx.moveTo(-4, 29); ctx.lineTo(0, 38 + Math.random() * 10); ctx.lineTo(4, 29); ctx.fill(); }
    ctx.restore();
  }
}
// an enemy with a bonus: a pulsing hot ring, its shield if it has one, and the symbols of what it's carrying
function drawBoons(e) {
  if (!e.boons.length && !e.loot.length) return;
  ctx.strokeStyle = 'rgba(255,90,70,' + (0.45 + 0.3 * Math.sin(time * 7)) + ')'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(e.rx, e.ry + 2, 18, 18, 0, 0, 6.3); ctx.stroke();
  if (e.guard > 0) {
    ctx.strokeStyle = 'rgba(125,184,255,0.95)'; ctx.lineWidth = 1.5 + e.guard; ctx.beginPath(); ctx.arc(e.rx, e.ry, 21, 0, 6.3); ctx.stroke();
    ctx.fillStyle = 'rgba(125,184,255,0.14)'; ctx.fill();
  }
}
function drawBoonTags(e) {
  const tags = [...new Set([...e.boons, ...e.loot])];
  if (!tags.length) return;
  const w = tags.length * 14 + 4, x0 = Math.max(2, Math.min(PW - w - 2, e.rx - w / 2)), y = e.ry < 40 ? e.ry + 29 : e.ry - 29;
  ctx.fillStyle = 'rgba(40,10,16,0.88)'; rr(x0, y - 8, w, 16, 5); ctx.fill(); ctx.strokeStyle = '#ff6b5a'; ctx.lineWidth = 1.2; ctx.stroke();
  tags.forEach((k, i) => { ctx.save(); ctx.translate(x0 + 9 + i * 14, y); ctx.scale(0.78, 0.78); puGlyph(k); ctx.restore(); });
}
function rrPath(x, y, w, h) { ctx.rect(x, y, w, h); }
// a captured tank in a cage, waiting for someone to let it out
function drawCaptive(k) {
  drawTank({ rx: k.x, ry: k.y, dir: 0, tread: 0 }, PCOL[2]);
  ctx.save(); ctx.translate(k.x, k.y); ctx.strokeStyle = '#9fb0c8'; ctx.lineWidth = 2.4; rr(-18, -18, 36, 36, 5); ctx.stroke(); ctx.lineWidth = 1.8; ctx.beginPath(); for (const x of [-9, 0, 9]) { ctx.moveTo(x, -18); ctx.lineTo(x, 18); } ctx.stroke();
  const a = 0.5 + 0.5 * Math.sin(time * 4); ctx.strokeStyle = 'rgba(91,131,255,' + (0.35 + 0.4 * a) + ')'; ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(0, 0, 40, time * 0.8, time * 0.8 + 6.283); ctx.stroke(); ctx.setLineDash([]);
  if (k.t > 0) { ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, 40, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, k.t / WORLD.freeTime)); ctx.stroke(); }
  txt(k.t > 0 ? 'FREEING...' : 'FREE ME', 0, 29, 9, '#dbe4ff', 'center', 800); ctx.restore();
}
function drawGate(g) {
  ctx.save(); ctx.translate(g.x, g.y);
  for (let i = 0; i < 3; i++) { ctx.rotate(time * (0.9 - i * 0.25)); ctx.strokeStyle = ['#9d7bff', '#c6b4ff', '#ffffff'][i]; ctx.globalAlpha = 0.85 - i * 0.15; ctx.lineWidth = 3 - i * 0.7; ctx.beginPath(); for (let k = 0; k < 3; k++) { const a = k * 2.094; ctx.moveTo(Math.cos(a) * (17 - i * 5), Math.sin(a) * (17 - i * 5)); ctx.arc(0, 0, 17 - i * 5, a, a + 1.5); } ctx.stroke(); }
  ctx.restore(); txt(g.home ? 'WARP TO THE FRONT' : 'WARP HOME', g.x, g.y + 27, 8.5, '#c6b4ff', 'center', 800);
}
// The dark over what you haven't explored: one pixel per tile, stretched so its edge is soft
let fogCv = null, fogAt = -1;
function allSeen(v) {      // nothing dark in view, or right beside it
  for (let r = clampR(cell(v.y) - 1), r1 = clampR(cell(v.y + v.h) + 1); r <= r1; r++) for (let c = clampC(cell(v.x) - 1), c1 = clampC(cell(v.x + v.w) + 1); c <= c1; c++) if (!seen[r * COLS + c]) return false;
  return true;
}
function drawFog(v) {
  if (allSeen(v)) return;
  if (!fogCv) fogCv = document.createElement('canvas');
  if (fogCv.width !== COLS || fogCv.height !== ROWS || fogAt !== seenCount) {
    if (fogCv.width !== COLS || fogCv.height !== ROWS) { fogCv.width = COLS; fogCv.height = ROWS; }
    const d = fogCv.getContext('2d'), im = d.createImageData(COLS, ROWS); fogAt = seenCount;
    for (let i = 0; i < seen.length; i++) { im.data[i * 4] = 5; im.data[i * 4 + 1] = 8; im.data[i * 4 + 2] = 16; im.data[i * 4 + 3] = seen[i] ? 0 : 255; }
    d.putImageData(im, 0, 0);
  }
  ctx.imageSmoothingEnabled = true; ctx.save(); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip(); ctx.drawImage(fogCv, 0, 0, PW, PH); ctx.restore();
}
// Draws the part of the world that view v shows. The canvas is already shifted, so everything uses world positions.
function drawWorld(v) {
  const c0 = clampC(cell(v.x)), c1 = clampC(cell(v.x + v.w)), r0 = clampR(cell(v.y)), r1 = clampR(cell(v.y + v.h)), see = (o, pad) => inView(v, o.x, o.y, pad === undefined ? 40 : pad);
  // tiles that are completely on the other side of a split aren't drawn
  const cut = v.cut, cx = cut && cut[0] * v.z, cy = cut && cut[1] * v.z, c = cut && cut[2] - v.cam.x * cx - v.cam.y * cy, off = (a, b) => cut && mid(a) * cx + mid(b) * cy + c < -26;
  ctx.fillStyle = '#101a2c'; ctx.fillRect(v.x, v.y, v.w, v.h);
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    if (off(c, r)) continue;
    const i = r * COLS + c, g = grid[r][c];
    if (road[i] && g === EMPTY) { ctx.fillStyle = '#1c2940'; ctx.fillRect(c * T, r * T, T + 0.6, T + 0.6); if (seed(c, r, 5) > 0.72) { ctx.fillStyle = 'rgba(255,255,255,0.035)'; ctx.fillRect(c * T + 6, r * T + 12, 18, 6); } }
    else if (c && r) { ctx.fillStyle = 'rgba(255,255,255,0.05)'; ctx.fillRect(c * T - 1, r * T - 1, 2, 2); }
  }
  for (const b of bases) if (see(b, 220)) { ctx.fillStyle = b.dead ? 'rgba(255,255,255,0.03)' : 'rgba(255,80,70,0.09)'; ctx.fillRect(b.x - 5.5 * T, b.y - 4.5 * T, 11 * T, 9 * T); }
  ctx.fillStyle = 'rgba(109,255,176,0.05)'; ctx.fillRect(mid(CORE.c) - 6.5 * T, mid(CORE.r) - 4.5 * T, 13 * T, 9 * T);
  for (const s of scars) if (see(s, 60)) { ctx.fillStyle = 'rgba(0,0,0,0.28)'; ctx.beginPath(); for (let i = 0; i < 10; i++) { const a = s.a + i * 0.628, q = s.r * (i % 2 ? 0.72 : 1.1); ctx.lineTo(s.x + Math.cos(a) * q, s.y + Math.sin(a) * q); } ctx.closePath(); ctx.fill(); }
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) {
    const t = grid[r][c];
    if (!t || !seen[r * COLS + c] || off(c, r)) continue;
    if (t === WATER) drawWater(c, r); else if (t === WALL) { const st = isRing(c, r) ? steelUs : isFoeRing(c, r) ? steelThem : 0; if (st > 0 && (st > 2.5 || Math.floor(st * 6) % 2)) drawBlock(c, r); else drawWall(c, r, wallHp[r][c]); } else if (t === BLOCK) drawBlock(c, r);
    else if (t === MUD) drawMud(c, r); else if (t === ICE) drawIce(c, r); else if (t === RUBBLE) drawRubble(c, r); else if (t === SANDBAG) drawSandbag(c, r);
  }
  ctx.strokeStyle = '#3a4a68'; ctx.lineWidth = 4; ctx.strokeRect(0, 0, PW, PH);
  for (const t of towers) if (t.kind === 'cryo' && jamT <= 0 && see(t, 180)) drawCryoField(t);
  for (const g of gates.length ? [homeGate(), ...gates] : []) if (see(g)) drawGate(g);
  drawCore(); for (const b of bases) if (!b.dead && see(b)) drawHQ(b);
  for (const b of charges) if (see(b, 230)) drawBomb(b);
  for (const t of towers) if (see(t)) drawTower(t);
  for (const m of mines) if (see(m, 20)) drawMine(m);
  for (const k of captives) if (see(k, 50)) drawCaptive(k);
  for (const p of players) if (p && p.frozen && p.mark) drawMark(p);
  for (const d of decoys) if (see(d)) drawDecoy(d);
  for (const s of strikes) drawStrike(s);
  for (const u of powerups) if (see(u)) drawPowerup(u);
  for (const b of airBombs) if (see(b, 250)) drawAirBomb(b);
  for (const s of pending) if (see(s)) {
    const k = 1 - Math.max(0, s.t) / 0.9, d = ETYPES[s.type];
    ctx.strokeStyle = d.col; ctx.lineWidth = 2; ctx.globalAlpha = 0.4 + 0.6 * k;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(time * 6);
    rr(-16 + 10 * k, -16 + 10 * k, 32 - 20 * k, 32 - 20 * k, 3); ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1;
  }
  for (const e of enemies) {
    if (!inView(v, e.rx, e.ry, 80)) continue;
    if (e.boss) { drawBoss(e); continue; }
    if (e.ace) { if (e.giant > 0) drawGiantGlow(e, '#ff5a4a'); drawAce(e); if (empTimer > 0) drawIceBlock(e); continue; }
    if (e.type === 'repair') {   // repair range, and a beam while healing
      ctx.strokeStyle = 'rgba(92,242,154,' + (e.fix <= 0 ? 0.28 : 0.1) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.rx, e.ry, REPAIR_TANK.range, 0, 6.3); ctx.stroke();
      if (e.beam && !e.beam.o.dead) { ctx.strokeStyle = 'rgba(92,242,154,' + Math.min(1, e.beam.t * 2) + ')'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.rx, e.ry); ctx.lineTo(e.beam.o.rx, e.beam.o.ry); ctx.stroke(); }
    }
    if (e.giant > 0) drawGiantGlow(e, '#ff5a4a');
    drawBoons(e);
    if (e.elite) { ctx.save(); ctx.translate(e.rx, e.ry); ctx.scale(BRUISER.size, BRUISER.size); ctx.translate(-e.rx, -e.ry); drawTank(e, ETYPES[e.type], e.type); ctx.restore(); ctx.strokeStyle = '#ffd84d'; ctx.lineWidth = 2; rr(e.rx - 18, e.ry - 18, 36, 36, 7); ctx.stroke(); }
    else drawTank(e, ETYPES[e.type], e.type);
    if (rushThem > 0) drawRush(e, '#ff8a7a');
    if (cryoSlow(e) < 1) { ctx.fillStyle = 'rgba(175,232,255,0.4)'; ctx.beginPath(); ctx.arc(e.rx, e.ry, 14, 0, 6.3); ctx.fill(); }
    if (empTimer > 0) drawIceBlock(e);
  }
  for (const p of friends()) {
    if (!inView(v, p.rx, p.ry, 60)) continue;
    if (p.giant > 0) drawGiantGlow(p, PCOL[p.idx].col);
    drawTank(p, PCOL[p.idx]);
    if (rushUs > 0) drawRush(p, '#6dffb0');
    if (p.shield > 0 && (p.shield > 1.5 || Math.floor(p.shield * 10) % 2)) {
      ctx.strokeStyle = 'rgba(125,184,255,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.rx, p.ry, 18 + Math.sin(time * 10) * 1.2, 0, 6.3); ctx.stroke();
    }
    txt(p.ai ? 'AI' : 'P' + (p.idx + 1), p.rx, p.ry - 24, 9, PCOL[p.idx].col, 'center', 800);
    if (p.ice > 0) { drawIceBlock(p); if (!p.ai && Math.floor(time * 6) % 2) txt('MASH FIRE!', p.rx, p.ry + 27, 10, '#ffffff', 'center', 800); }
    if (p.warpIn > 0) { ctx.strokeStyle = '#c6b4ff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(p.rx, p.ry, 24, -Math.PI / 2, -Math.PI / 2 + 6.283 * Math.min(1, p.warpIn / 0.55)); ctx.stroke(); }
    ctx.fillStyle = '#cfe0ff'; for (let k = 0; k < p.armor; k++) ctx.fillRect(p.rx - p.armor * 3 + k * 6 + 1, p.ry - 18, 4, 2);
  }
  for (const b of bullets) {
    if (!see(b, 20)) continue;
    const col = b.team === 0 ? (b.owner.turret ? '#5ee0c0' : b.pierce ? '#ffb066' : PCOL[b.owner.idx].lite) : (b.wallDmg ? '#ffc27a' : '#ffe9a8');
    const s = b.side ? 0.8 : b.big ? 2.1 : b.wallDmg ? 1.35 : 1;      // Siege shells are a bit bigger, a giant's a lot
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.ux === undefined ? b.dir * Math.PI / 2 : Math.atan2(b.uy, b.ux) + Math.PI / 2);
    ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.fillStyle = col; rr(-2.2 * s, -5 * s, 4.4 * s, 10 * s, 2.2 * s); ctx.fill(); ctx.restore();
  }
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) if (grid[r][c] === CANOPY && seen[r * COLS + c] && !off(c, r)) drawCanopy(c, r);
  for (const k of rockets) {
    if (!see(k, 80)) continue;
    ctx.lineCap = 'round'; k.trail.forEach(([x, y], i) => { const [x1, y1] = k.trail[i + 1] || [k.x, k.y]; ctx.strokeStyle = 'rgba(255,' + (120 + i * 12) + ',70,' + (i + 1) / 11 + ')'; ctx.lineWidth = 1 + i * 0.55; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x1, y1); ctx.stroke(); });
    ctx.save(); ctx.translate(k.x, k.y); ctx.rotate(k.a + Math.PI / 2); ctx.fillStyle = k.team === 1 ? k.col : PCOL[k.p.idx].col; ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(3.5, -3); ctx.lineTo(3.5, 5); ctx.lineTo(6, 8); ctx.lineTo(-6, 8); ctx.lineTo(-3.5, 5); ctx.lineTo(-3.5, -3); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-1.5, -5, 3, 6); ctx.restore();
  }
  if (twist === 'night') drawNight(v);
  drawFog(v);
  for (const b of boxes) if (see(b, 130)) drawBox(b);
  if (ace && !ace.dead && inView(v, ace.rx, ace.ry, 50) && known(ace)) drawAceTag(ace);
  for (const e of enemies) if (!e.boss && inView(v, e.rx, e.ry, 40) && known(e)) { drawBoonTags(e); if (e.rank) chevrons(e.rx, e.ry + 20, e.rank, '#ffd84d'); }
  for (const b of bolts) {
    ctx.globalAlpha = Math.min(1, b.t * 6); ctx.strokeStyle = b.col || '#8fd4ff'; ctx.lineWidth = 4; zigzag(b.x0, b.y0, b.x1, b.y1, 6, 6);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; zigzag(b.x0, b.y0, b.x1, b.y1, 6, 6); ctx.globalAlpha = 1;
  }
  for (const p of parts) {
    if (!see(p, p.ring || 60)) continue;
    const k = Math.max(0, p.life / p.max);
    ctx.globalAlpha = k;
    if (p.ring) { ctx.strokeStyle = p.col; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * (1 - k) + 4, 0, 6.3); ctx.stroke(); }
    else if (p.text) { ctx.globalAlpha = Math.min(1, k * 2); txt(p.text, p.x + 0.8, p.y + 0.8, p.size, 'rgba(5,9,18,0.9)', 'center', 800); txt(p.text, p.x, p.y, p.size, p.col, 'center', 800); }
    else { ctx.fillStyle = p.col; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
  }
  ctx.globalAlpha = 1;
  for (const s of strikes) drawPlane(s);
}
// every view, then what sits on top of the whole play area
let halfCv = null;
function drawView(v) { ctx.save(); ctx.scale(v.z, v.z); ctx.translate(-v.cam.x, -v.cam.y); ctx.beginPath(); ctx.rect(v.x, v.y, v.w, v.h); ctx.clip(); drawWorld(v); ctx.restore(); }
function drawField() {
  if (!split) drawView(viewList[0]);
  else {
    // Drawing everything through a slanted edge is slow. So: draw one half and keep a copy, draw the other over it,
    // then put the copy back in one go, cut along the line
    const [a, b] = viewList;
    if (!halfCv) halfCv = document.createElement('canvas');
    if (halfCv.width !== cv.width || halfCv.height !== cv.height) { halfCv.width = cv.width; halfCv.height = cv.height; }
    drawView(b); const h = halfCv.getContext('2d'); h.globalCompositeOperation = 'copy'; h.drawImage(cv, 0, 0);
    drawView(a);
    ctx.save(); ctx.beginPath(); b.poly.forEach(([x, y]) => ctx.lineTo(x, y)); ctx.closePath(); ctx.clip(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(halfCv, 0, 0); ctx.restore();
  }
  // the line between two halves, in the players' colours. It fades in as the halves start to differ
  if (split) {
    const [nx, ny, c] = viewList[0].cut, x = -c * nx, y = -c * ny, line = (off, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x + nx * off - ny * 2000, y + ny * off + nx * 2000); ctx.lineTo(x + nx * off + ny * 2000, y + ny * off - nx * 2000); ctx.stroke(); };
    ctx.globalAlpha = Math.min(1, viewList.gap / 50); line(0, 9, '#070b14'); line(2, 2, PCOL[viewList[0].who.idx].col); line(-2, 2, PCOL[viewList[1].who.idx].col); ctx.globalAlpha = 1;
  }
  for (const v of viewList) drawArrows(v);
}

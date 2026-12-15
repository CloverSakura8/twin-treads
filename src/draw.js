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
  const x = c * T, y = r * T, ok = hp > 1;
  ctx.fillStyle = ok ? '#b97a45' : '#8b5c36'; rr(x + 1.5, y + 1.5, T - 3, T - 3, 4); ctx.fill();
  ctx.strokeStyle = ok ? '#7a4a22' : '#5d3a1c'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x + 6, y + 6); ctx.lineTo(x + T - 6, y + T - 6); ctx.moveTo(x + T - 6, y + 6); ctx.lineTo(x + 6, y + T - 6); ctx.stroke();
  ctx.strokeStyle = ok ? '#e2aa72' : '#a9794f'; rr(x + 4, y + 4, T - 8, T - 8, 2); ctx.stroke();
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
  if (teamUp.turret > 0) {
    // the auto-turret: a small gun on the core that turns to its last target
    ctx.save(); ctx.rotate(gun.aim * Math.PI / 2);
    ctx.fillStyle = gun.flash > 0 ? '#ffffff' : '#5ee0c0'; rr(-2, -15, 4, 10, 1.5); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#5ee0c0'; for (let k = 0; k < teamUp.turret; k++) ctx.fillRect(-6 + k * 5, 10, 3, 2);
  }
  if (core.shield > 0) {
    ctx.strokeStyle = 'rgba(125,184,255,' + (0.55 + 0.25 * Math.sin(time * 4)) + ')'; ctx.lineWidth = 2; hex(22); ctx.stroke();
  }
  if (core.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(1, core.flash * 1.2) + ')'; rr(-15, -15, 30, 30, 7); ctx.fill(); }
  ctx.restore();
}
function drawTank(t, pal, kind) {
  ctx.save(); ctx.translate(t.rx, t.ry); ctx.rotate(t.dir * Math.PI / 2);
  ctx.fillStyle = '#161c2b'; rr(-13, -13, 7, 26, 2.5); ctx.fill(); rr(6, -13, 7, 26, 2.5); ctx.fill();
  ctx.strokeStyle = pal.dark; ctx.lineWidth = 1.5; ctx.beginPath();
  const ph = ((t.tread % 1) + 1) % 1 * 5;
  for (let y = -11 - ph + 5; y < 12; y += 5) { ctx.moveTo(-12, y); ctx.lineTo(-7.5, y); ctx.moveTo(7.5, y); ctx.lineTo(12, y); }
  ctx.stroke();
  const flash = t.flash > 0, big = kind === 'heavy' || kind === 'guardian' || kind === 'siege';
  ctx.fillStyle = flash ? '#ffffff' : pal.col;
  if (kind === 'scout' || kind === 'interceptor') { ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(7, -5); ctx.lineTo(7, 11); ctx.lineTo(-7, 11); ctx.lineTo(-7, -5); ctx.closePath(); ctx.fill(); }
  else if (kind === 'siege') { rr(-10, -10, 20, 22, 2); ctx.fill(); }
  else { rr(-8, -11, 16, 22, kind === 'heavy' || kind === 'guardian' ? 2 : 5); ctx.fill(); }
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
  if (t.maxHp > 1) { const n = Math.min(6, t.hp); ctx.fillStyle = '#fff'; for (let i = 0; i < n; i++) ctx.fillRect(-n * 2 + i * 4 + 0.5, 8, 3, 2); }
  ctx.restore();
}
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
  if (!m.live) return;
  const q = players[1 - p.idx], k = q ? Math.min(1, p.rescueT / rescueTime(q)) : 0, qc = q ? PCOL[q.idx].col : '#9fe8ff';
  ctx.strokeStyle = 'rgba(159,232,255,' + (0.35 + 0.25 * Math.sin(time * 4)) + ')'; ctx.lineWidth = 1.5;
  ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(m.x, m.y, RESCUE.radius, time * 0.8, time * 0.8 + 6.283); ctx.stroke(); ctx.setLineDash([]);
  if (k > 0) { ctx.strokeStyle = qc; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(m.x, m.y, RESCUE.radius, -Math.PI / 2, -Math.PI / 2 + k * 6.283); ctx.stroke(); }
  txt(k > 0 ? Math.floor(k * 100) + '%' : 'RESCUE', m.x, m.y + 24, 8, k > 0 ? qc : '#9fe8ff', 'center', 800);
}

function drawPowerup(u) {
  if (u.ttl < 3 && Math.floor(u.ttl * 6) % 2 === 0) return;
  const d = PU[u.type];
  ctx.save(); ctx.translate(u.x, u.y + Math.sin(time * 4 + u.x) * 2);
  ctx.shadowColor = d.col; ctx.shadowBlur = 12; ctx.fillStyle = '#0d1524'; ctx.strokeStyle = d.col; ctx.lineWidth = 2.5;
  ctx.beginPath(); ctx.arc(0, 0, 12, 0, 6.3); ctx.fill(); ctx.stroke(); ctx.shadowBlur = 0;
  ctx.fillStyle = d.col; ctx.strokeStyle = d.col; ctx.lineWidth = 2.2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath();
  if (u.type === 'rapid') { for (const x of [-5, 0, 5]) rrPath(x - 1.3, -5, 2.6, 10); ctx.fill(); }
  else if (u.type === 'pierce') { ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.moveTo(2, -4); ctx.lineTo(6, 0); ctx.lineTo(2, 4); ctx.stroke(); }
  else if (u.type === 'shield') { ctx.moveTo(-5, -5); ctx.lineTo(5, -5); ctx.lineTo(5, 1); ctx.lineTo(0, 6); ctx.lineTo(-5, 1); ctx.closePath(); ctx.stroke(); }
  else if (u.type === 'emp') { ctx.moveTo(2, -7); ctx.lineTo(-4, 1); ctx.lineTo(0, 1); ctx.lineTo(-2, 7); ctx.lineTo(4, -1); ctx.lineTo(0, -1); ctx.closePath(); ctx.fill(); }
  else if (u.type === 'repair') { ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke(); }
  else { ctx.moveTo(0, 6); ctx.bezierCurveTo(-9, -1, -5, -8, 0, -3); ctx.bezierCurveTo(5, -8, 9, -1, 0, 6); ctx.fill(); }
  ctx.restore();
}
function rrPath(x, y, w, h) { ctx.rect(x, y, w, h); }
function drawField() {
  ctx.fillStyle = '#101a2c'; ctx.fillRect(0, 0, PW, PH);
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let r = 1; r < ROWS; r++) for (let c = 1; c < COLS; c++) ctx.fillRect(c * T - 1, r * T - 1, 2, 2);
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const t = grid[r][c];
    if (t === WATER) drawWater(c, r); else if (t === WALL) drawWall(c, r, wallHp[r][c]); else if (t === BLOCK) drawBlock(c, r);
    else if (t === MUD) drawMud(c, r); else if (t === ICE) drawIce(c, r); else if (t === RUBBLE) drawRubble(c, r); else if (t === SANDBAG) drawSandbag(c, r);
  }
  drawCore();
  for (const p of players) if (p && p.frozen && p.mark) drawMark(p);
  for (const u of powerups) drawPowerup(u);
  for (const s of pending) {
    const k = 1 - Math.max(0, s.t) / 0.9, d = ETYPES[s.type];
    ctx.strokeStyle = d.col; ctx.lineWidth = 2; ctx.globalAlpha = 0.4 + 0.6 * k;
    ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(time * 6);
    rr(-16 + 10 * k, -16 + 10 * k, 32 - 20 * k, 32 - 20 * k, 3); ctx.stroke(); ctx.restore(); ctx.globalAlpha = 1;
  }
  for (const e of enemies) {
    if (e.boss) { drawBoss(e); continue; }
    if (e.type === 'repair') {   // repair range, and a beam while healing
      ctx.strokeStyle = 'rgba(92,242,154,' + (e.fix <= 0 ? 0.28 : 0.1) + ')'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(e.rx, e.ry, REPAIR_TANK.range, 0, 6.3); ctx.stroke();
      if (e.beam && !e.beam.o.dead) { ctx.strokeStyle = 'rgba(92,242,154,' + Math.min(1, e.beam.t * 2) + ')'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.rx, e.ry); ctx.lineTo(e.beam.o.rx, e.beam.o.ry); ctx.stroke(); }
    }
    drawTank(e, ETYPES[e.type], e.type);
    if (empTimer > 0) {
      ctx.strokeStyle = 'rgba(185,156,255,' + (0.5 + 0.4 * Math.sin(time * 20 + e.x)) + ')'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(e.rx, e.ry, 17, time * 5, time * 5 + 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(e.rx, e.ry, 17, time * 5 + 3.1, time * 5 + 5.1); ctx.stroke();
    }
  }
  for (const p of players) {
    if (!p || p.dead) continue;
    drawTank(p, PCOL[p.idx]);
    if (p.shield > 0 && (p.shield > 1.5 || Math.floor(p.shield * 10) % 2)) {
      ctx.strokeStyle = 'rgba(125,184,255,0.9)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.rx, p.ry, 18 + Math.sin(time * 10) * 1.2, 0, 6.3); ctx.stroke();
    }
    txt('P' + (p.idx + 1), p.rx, p.ry - 24, 9, PCOL[p.idx].col, 'center', 800);
    ctx.fillStyle = '#cfe0ff'; for (let k = 0; k < p.armor; k++) ctx.fillRect(p.rx - p.armor * 3 + k * 6 + 1, p.ry - 18, 4, 2);
  }
  for (const b of bullets) {
    const col = b.team === 0 ? (b.owner.turret ? '#5ee0c0' : b.pierce ? '#ffb066' : PCOL[b.owner.idx].lite) : (b.wallDmg ? '#ffc27a' : '#ffe9a8');
    const s = b.wallDmg ? 1.35 : 1;      // Siege shells are a bit bigger
    ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.dir * Math.PI / 2);
    ctx.shadowColor = col; ctx.shadowBlur = 8; ctx.fillStyle = col; rr(-2.2 * s, -5 * s, 4.4 * s, 10 * s, 2.2 * s); ctx.fill(); ctx.restore();
  }
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) if (grid[r][c] === CANOPY) drawCanopy(c, r);
  for (const p of parts) {
    const k = Math.max(0, p.life / p.max);
    ctx.globalAlpha = k;
    if (p.ring) { ctx.strokeStyle = p.col; ctx.lineWidth = 3 * k; ctx.beginPath(); ctx.arc(p.x, p.y, p.ring * (1 - k) + 4, 0, 6.3); ctx.stroke(); }
    else { ctx.fillStyle = p.col; ctx.fillRect(p.x - p.size / 2, p.y - p.size / 2, p.size, p.size); }
  }
  ctx.globalAlpha = 1;
  if (banner && state !== 'gameover') {
    const a = Math.min(1, banner.t * 2);
    ctx.globalAlpha = a;
    if (banner.small) txt(banner.text, PW / 2, 60, 18, banner.col || '#fff', 'center', 800);
    else {
      ctx.fillStyle = 'rgba(7,11,20,0.7)'; ctx.fillRect(0, PH / 2 - 44, PW, 80);
      txt(banner.text, PW / 2, PH / 2 - 12, 34, '#ffffff', 'center', 800);
      if (banner.sub) txt(banner.sub, PW / 2, PH / 2 + 18, 13, '#9fb3d1', 'center', 600);
    }
    ctx.globalAlpha = 1;
  }
}

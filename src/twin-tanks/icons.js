// Small vector icons: every workshop technology, plus cash, research and the padlock. Each is drawn in a
// box about 24 px wide, centred on (0, 0), so callers just translate and scale.
'use strict';

const ln = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) ctx.lineTo(p[i], p[i + 1]); else ctx.moveTo(p[0], p[1]); ctx.stroke(); };
const poly = (...p) => { ctx.beginPath(); for (let i = 0; i < p.length; i += 2) if (i) ctx.lineTo(p[i], p[i + 1]); else ctx.moveTo(p[0], p[1]); ctx.closePath(); };
const dot = (x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 6.3); ctx.fill(); };
const circ = (x, y, r, a, b) => { ctx.beginPath(); ctx.arc(x, y, r, a || 0, b === undefined ? 6.3 : b); ctx.stroke(); };
const box = (x, y, w, h, r) => { rr(x, y, w, h, r || 1); ctx.fill(); };
const shell = (x, y, w, h) => { ctx.beginPath(); ctx.moveTo(x - w / 2, y + h / 2); ctx.lineTo(x - w / 2, y - h * 0.1); ctx.quadraticCurveTo(x - w / 2, y - h / 2, x, y - h / 2); ctx.quadraticCurveTo(x + w / 2, y - h / 2, x + w / 2, y - h * 0.1); ctx.lineTo(x + w / 2, y + h / 2); ctx.closePath(); ctx.fill(); };
const shieldPath = s => { ctx.beginPath(); ctx.moveTo(-8 * s, -8 * s); ctx.quadraticCurveTo(0, -11 * s, 8 * s, -8 * s); ctx.lineTo(8 * s, 0); ctx.quadraticCurveTo(7 * s, 7 * s, 0, 11 * s); ctx.quadraticCurveTo(-7 * s, 7 * s, -8 * s, 0); ctx.closePath(); };
const bolt = (x, y, s) => { poly(x + 2 * s, y - 7 * s, x - 4 * s, y + 1 * s, x - 0.5 * s, y + 1 * s, x - 2 * s, y + 7 * s, x + 4 * s, y - 1.5 * s, x + 0.5 * s, y - 1.5 * s); ctx.fill(); };
const flake = r => { for (let k = 0; k < 3; k++) { ctx.save(); ctx.rotate(k * Math.PI / 3); ln(0, -r, 0, r); ln(-r * 0.3, -r * 0.75, 0, -r * 0.45, r * 0.3, -r * 0.75); ln(-r * 0.3, r * 0.75, 0, r * 0.45, r * 0.3, r * 0.75); ctx.restore(); } };
const bricks = (x, y) => { for (const [a, b, w] of [[0, 0, 9], [10, 0, 9], [-1, 6, 5], [5, 6, 9], [15, 6, 5], [0, 12, 9], [10, 12, 9]]) box(x + a, y + b, w, 5, 1); };
const gunTop = (x, y, a) => { ctx.save(); ctx.translate(x, y); ctx.rotate(a); box(-2, -11, 4, 11, 1); ctx.restore(); };

const ICON = {
  engine() { for (const x of [-7, 0, 7]) ln(x - 3, -7, x + 3, 0, x - 3, 7); },
  armor() { shieldPath(1); ctx.fill(); },
  cannon() { shell(4.5, 1, 6.5, 17); shell(-3, -1, 6.5, 13); ctx.globalAlpha *= 0.5; shell(-9.5, -2, 5, 9); },
  chassis() { ctx.fillRect(-9, -8, 4, 16); ctx.fillRect(5, -8, 4, 16); ctx.fillRect(-5, -5, 10, 3); ctx.fillRect(-5, 2, 10, 3); },
  turbo() { for (const x of [-7, 0, 7]) ln(x - 3, -7, x + 3, 0, x - 3, 7); },
  blast() { ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8, r = i % 2 ? 5.5 : 11; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); } ctx.closePath(); ctx.fill(); ctx.fillStyle = '#ffffff'; dot(0, 0, 2.6); },
  spread() { for (const a of [-0.75, 0, 0.75]) { ctx.save(); ctx.translate(0, 11); ctx.rotate(a); shell(0, -15, 5, 9); ln(0, -8, 0, -3); ctx.restore(); } },
  rockets() { ctx.save(); ctx.rotate(0.7); poly(0, -12, 4, -5, 4, 4, 8, 9, -8, 9, -4, 4, -4, -5); ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 1.6; ln(0, -5, 0, 0); ctx.restore(); ctx.lineWidth = 1.6; ln(-7, 7, -11, 11); ln(-3, 9, -5, 12); ln(-9, 3, -12, 5); },
  chain() { ln(-11, -5, -4, 2, -3, -4, 4, 4, 5, -2, 11, 6); dot(-11, -5, 2.6); dot(11, 6, 2.6); dot(1, 0.5, 2); },
  nova() { circ(0, 0, 5); circ(0, 0, 10.5); dot(0, 0, 2.4); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; ln(Math.cos(a) * 6.8, Math.sin(a) * 6.8, Math.cos(a) * 9, Math.sin(a) * 9); } },
  delivery() { ctx.beginPath(); ctx.arc(0, -3, 9, Math.PI, 0); ctx.closePath(); ctx.fill(); ln(-9, -3, -3, 5); ln(9, -3, 3, 5); box(-5, 3, 10, 9, 1.5); },
  spare() { box(-10, -8, 5, 18, 2); box(5, -8, 5, 18, 2); box(-4, -5, 8, 14, 2); box(-1.5, -11, 3, 9, 1); },
  magnet() { ctx.lineWidth = 5; ctx.lineCap = 'butt'; ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(-6, 2); ctx.arc(0, 2, 6, Math.PI, 0, true); ctx.lineTo(6, -9); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(-8.5, -10, 5, 4); ctx.fillRect(3.5, -10, 5, 4); },
  thaw() { ctx.save(); ctx.translate(0, -1.5); ctx.scale(0.62, 0.62); ctx.strokeStyle = '#9fe8ff'; flake(10); ctx.restore(); ctx.beginPath(); ctx.moveTo(-8, 3); ctx.quadraticCurveTo(-11, 11, 0, 11); ctx.quadraticCurveTo(11, 11, 8, 3); ctx.quadraticCurveTo(6, 7, 3.5, 5.5); ctx.quadraticCurveTo(0, 9, -3.5, 5.5); ctx.quadraticCurveTo(-6, 7, -8, 3); ctx.fill(); },
  core() { hex(10); ctx.stroke(); ln(-4.5, 0, 4.5, 0); ln(0, -4.5, 0, 4.5); },
  walls() { bricks(-9.5, -8.5); },
  towers() { poly(-8, 11, -5, -1, 5, -1, 8, 11); ctx.fill(); box(-7, -5, 14, 5, 1); gunTop(0, -3, 0.9); },
  cryo() { flake(10); },
  tesla() { box(-7, 7, 14, 4, 1); for (const [y, w] of [[4, 10], [0.5, 8], [-3, 6]]) box(-w / 2, y, w, 2.2, 1); dot(0, -7, 3.6); ctx.lineWidth = 1.4; ln(4, -8, 7, -6, 7, -10, 11, -8); ln(-4, -8, -7, -6, -7, -10, -11, -8); },
  bombs() { dot(-1, 2, 8.5); ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(4, -5); ctx.quadraticCurveTo(6, -11, 10, -9); ctx.stroke(); ctx.fillStyle = '#ffd84d'; dot(10.5, -9.5, 2.6); ctx.fillStyle = 'rgba(255,255,255,0.55)'; dot(-4, -1, 2.2); },
  decoy() { ctx.setLineDash([3, 2]); ctx.lineWidth = 1.7; ctx.strokeRect(-10, -7, 5, 17); ctx.strokeRect(5, -7, 5, 17); ctx.strokeRect(-4, -4, 8, 13); ln(0, -11, 0, -5); ctx.setLineDash([]); },
  sentry() { ln(-8, 11, 0, 2, 8, 11); ln(0, 2, 0, 11); box(-6, -5, 12, 7, 2); gunTop(3, -2, 1.2); },
  ally() { box(-10, -6, 5, 17, 2); box(5, -6, 5, 17, 2); box(-4, -4, 8, 14, 2); box(-1.5, -12, 3, 9, 1); ctx.fillStyle = '#0d1524'; dot(-1.8, 1.5, 1.3); dot(1.8, 1.5, 1.3); ctx.strokeStyle = '#0d1524'; ctx.lineWidth = 1.2; circ(0, 3.5, 2.4, 0.4, 2.7); },
  strike() { poly(0, -12, 2.5, -4, 11, 3, 11, 6, 2.2, 3.5, 1.8, 8, 5, 11, -5, 11, -1.8, 8, -2.2, 3.5, -11, 6, -11, 3, -2.5, -4); ctx.fill(); },
  coin() { dot(0, 0, 9); ctx.fillStyle = '#9c7413'; dot(0, 0, 6.4); ctx.fillStyle = CASH_COL; box(-1.6, -4.5, 3.2, 9, 1); },
  flask() { ln(-3.5, -10, 3.5, -10); poly(-2.4, -9, 2.4, -9, 2.4, -3, 8.5, 8, 7, 10, -7, 10, -8.5, 8, -2.4, -3); ctx.stroke(); poly(-4.4, 1.5, 4.4, 1.5, 7.2, 7.6, 6.2, 8.8, -6.2, 8.8, -7.2, 7.6); ctx.fill(); },
  sell() { ctx.save(); ctx.translate(-6, 0); ctx.scale(0.62, 0.62); ctx.strokeStyle = ctx.fillStyle = RP_COL; ctx.lineWidth = 2.6; ICON.flask(); ctx.restore(); ctx.save(); ctx.translate(7, 3); ctx.scale(0.62, 0.62); ctx.fillStyle = CASH_COL; ICON.coin(); ctx.restore(); ctx.lineWidth = 1.8; ln(-1, -9, 7, -9, 4, -12); ln(7, -9, 4, -6); },
  lock() { ctx.lineWidth = 2.6; circ(0, -3, 5, Math.PI, 6.283); ln(-5, -3, -5, 1); ln(5, -3, 5, 1); box(-8, 0, 16, 11, 2); },
};
function icon(k, x, y, s, col) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ICON[k](); ctx.restore();
}

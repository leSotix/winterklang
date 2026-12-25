// Die acht Orte der weiten Reise (Level 5 bis 12). Gleiche Bauweise wie in scenes.js:
// Standbild malen, Lichter anmelden, Bewegtes kommt über S.live(c, t, level, beat) dazu.
import { rng, clamp, lerp, smooth, TAU, hex, mixc, stamp, starPath, sky, stars, mountain, hills, fir, chalet, snowRoof, garland, flake, patch, iceSurface, crystal, rrect, ell } from './gfx.js';

const WARM = ['#ffc865', '#ff8f6b', '#ffe3a1', '#8fd7ff'];
const moon = (c, x, y, r, col = '#f6f3e4', halo = '#cfe0ff') => { stamp(c, halo, x, y, r * 5.6, 0.55); c.globalAlpha = 1; ell(c, x, y, r, r, col); c.globalAlpha = 0.28; for (const [a, b, d] of [[-0.3, -0.2, 0.24], [0.3, 0.3, 0.18], [0.2, -0.45, 0.13]]) ell(c, x + a * r, y + b * r, d * r, d * r, '#9aa0c8'); c.globalAlpha = 1; };
function ground(c, W, H, y, cols) { const g = c.createLinearGradient(0, y, 0, H); for (const [p, col] of cols) g.addColorStop(p, col); c.fillStyle = g; c.fillRect(0, y, W, H - y); }
function drifts(c, r, W, H, hy, u, col, n = 28) { for (let i = 0; i < n; i++) { const d = r(); patch(c, r() * W, hy + 14 * u + d * d * (H - hy), (50 + r() * 120) * u * (0.3 + d), (6 + r() * 14) * u * (0.3 + d), col, 0.1 + r() * 0.17); } }
const poly = (c, pts, f) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill(); };

/* ---------- 5: Zauberwald ---------- */
export function forest(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#04122c'], [0.45, '#0d3a52'], [0.8, '#2f7f7c'], [1, '#a6dcb8']]);
  stars(c, W, hy * 0.7, 90, r, '#e6fff2'); moon(c, W * 0.5, hy * 0.34, 15 * u, '#f3ffe9', '#b9ffe0');
  // Baumreihen, hinten im Nebel
  for (const [n, y, h0, h1, dark, light, snow, cover] of [[30, 0, 46, 84, '#2c6f74', '#357d7d', '#9fd0c6', 0.5], [20, 3, 70, 118, '#154a55', '#20616a', '#b4dcd6', 0.65]]) {
    for (let i = 0; i < n; i++) { const x = (i + r()) / n; if (Math.abs(x - 0.5) < (h1 > 100 ? 0.16 : 0.06)) continue; fir(c, r, W * x, hy + y * u, lerp(h0, h1, r()) * u, { dark, light, snow, cover }); }
    for (let i = 0; i < 7; i++) patch(c, W * r(), hy - 8 * u, 120 * u, 20 * u, '#bdf5dc', 0.28);
  }
  ground(c, W, H, hy, [[0, '#d5f5e6'], [0.07, '#8fcfc0'], [0.28, '#3f8b90'], [0.6, '#1b4f68'], [1, '#0a2540']]);
  drifts(c, r, W, H, hy, u, '#e8fff6');
  for (const [x, dy, h] of [[0.2, 12, 110], [0.82, 12, 118], [0.06, 26, 170], [0.95, 28, 176]]) fir(c, r, W * x, hy + dy * u, h * u, { dark: '#0a2f38', light: '#15505a', snow: '#e2f6f2' });
  // Hirsch auf der Lichtung
  c.save(); c.translate(W * 0.5, hy + 5 * u); c.scale(u * 0.95, u * 0.95); c.fillStyle = c.strokeStyle = '#163a46'; c.beginPath(); c.ellipse(0, -15, 11, 5.4, 0, 0, TAU); c.fill(); c.lineWidth = 1.9; c.lineCap = 'round'; c.beginPath(); for (const [a, b] of [[-8, -9], [-5, -5], [6, 6], [9, 10]]) { c.moveTo(a, -12); c.lineTo(b, 0); } c.stroke(); c.beginPath(); c.moveTo(6, -17); c.lineTo(11, -31); c.lineTo(15, -28); c.lineTo(12, -13); c.fill(); c.beginPath(); c.ellipse(15, -30, 5, 2.7, 0.35, 0, TAU); c.fill(); c.lineWidth = 1.2; c.beginPath(); for (const s of [-1, 1]) { c.moveTo(12, -32); c.quadraticCurveTo(12 + s * 7, -38, 12 + s * 7, -46); c.moveTo(12 + s * 5.5, -39); c.lineTo(12 + s * 11, -43); c.moveTo(12 + s * 3, -36); c.lineTo(12 + s * 3, -42); } c.stroke(); c.restore();
  S.lights.push({ k: 'gem', x: W * 0.5 + 12 * u, y: hy - 34 * u, r: 32 * u, c: '#ffe9a8' });
  // Leuchtpilze
  for (let i = 0; i < 16; i++) { const sd = i % 2 ? 1 : -1, d = (i >> 1) / 7, x = W * (0.5 + sd * (0.2 + d * 0.27 + (r() - 0.5) * 0.09)), y = hy + (14 + d * 72 + r() * 12) * u, s = (8 + d * 14 + r() * 4) * u, col = ['#7ff5d4', '#ffb3e0', '#a8c8ff'][i % 3]; c.fillStyle = '#eafff8'; c.fillRect(x - s * 0.16, y - s * 0.8, s * 0.32, s * 0.8); ell(c, x, y - s * 0.75, s * 0.62, s * 0.44, mixc(col, '#1b4f68', 0.35)); c.fillStyle = mixc(col, '#ffffff', 0.35); c.beginPath(); c.ellipse(x, y - s * 0.8, s * 0.6, s * 0.36, 0, Math.PI, TAU); c.fill(); if (i % 3 !== 1) S.lights.push({ k: 'glow', x, y: y - s * 0.3, r: s * 1.9, c: col }); }
  const fl = Array.from({ length: 22 }, () => [r(), r(), r() * TAU, 0.4 + r()]);
  S.live = (q, t, level) => { q.globalCompositeOperation = 'lighter'; fl.forEach(([x, y, p, v], i) => { if (i > 6 + level * 16) return; const a = Math.max(0, Math.sin(t * v * 1.6 + p)); stamp(q, i % 3 ? '#fff2a0' : '#9affd8', W * x + Math.sin(t * 0.5 * v + p) * 22 * u, hy * (0.45 + y * 0.6) + Math.cos(t * 0.7 * v + p) * 12 * u, 9 * u, a * 0.95); }); q.globalCompositeOperation = 'source-over'; };
}

/* ---------- 6: Gipfel mit Gondel ---------- */
export function summit(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#2a2f7e'], [0.35, '#7a5aa8'], [0.65, '#f0888f'], [0.88, '#ffbf8f'], [1, '#ffe2b0']]);
  stars(c, W, hy * 0.45, 50, r); stamp(c, '#ffe0a0', W * 0.2, hy * 0.86, 120 * u, 0.8); c.globalAlpha = 1;
  const far = { lit: '#ffd6c4', shade: '#a37cb8', rock: '#8a6aa6', haze: '#f7b3a5' }, mid = { lit: '#fff0e4', shade: '#6a6cb8', rock: '#4c4c94', haze: '#c79ac4' };
  for (const [x, w, h] of [[0.06, 0.4, 0.5], [0.42, 0.36, 0.42], [0.94, 0.42, 0.4]]) mountain(c, r, W * x, hy, W * w, hy * h, far);
  for (const [x, w, h] of [[0.74, 0.62, 0.78], [0.25, 0.44, 0.44]]) mountain(c, r, W * x, hy + 4 * u, W * w, hy * h, mid);
  // Wolkenmeer unter dem Grat
  for (let i = 0; i < 26; i++) patch(c, r() * W, hy - (2 + r() * 16) * u, (40 + r() * 60) * u, (7 + r() * 8) * u, i % 3 ? '#fff0ea' : '#ffd0c8', 0.5);
  ground(c, W, H, hy + 4 * u, [[0, '#fff1e6'], [0.07, '#e6c6dc'], [0.25, '#9a93d0'], [0.6, '#4d559f'], [1, '#232c6b']]);
  drifts(c, r, W, H, hy, u, '#fff6f2');
  // Gipfelkreuz auf der höchsten Spitze
  const px = W * 0.74, py = hy + 4 * u - hy * 0.78; c.strokeStyle = '#4a2c44'; c.lineWidth = 2.2 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(px, py + 3 * u); c.lineTo(px, py - 13 * u); c.moveTo(px - 4.6 * u, py - 8.5 * u); c.lineTo(px + 4.6 * u, py - 8.5 * u); c.stroke();
  // Hütte mit Fahne, Bergstation
  chalet(c, r, S, W * 0.18, hy + 14 * u, 74 * u, { floors: 2, wall: '#8a5a48', wood: '#5a3430', snow: '#fff8f4', shade: '#c7a8cc' });
  c.strokeStyle = '#5a3430'; c.lineWidth = 1.6 * u; c.beginPath(); c.moveTo(W * 0.32, hy + 12 * u); c.lineTo(W * 0.32, hy - 38 * u); c.stroke();
  for (const [x, h] of [[0.02, 50], [0.4, 26], [0.62, 24], [0.97, 60]]) fir(c, r, W * x, hy + 14 * u, h * u, { dark: '#3a3a78', light: '#565aa0', snow: '#fff2ee' });
  S.smoke = [[W * 0.22, hy - 56 * u]];
  // Seilbahn
  const A = [W * 0.36, hy + 2 * u], B = [W * 1.04, hy * 0.33], at = q => [lerp(A[0], B[0], q), lerp(A[1], B[1], q) + Math.sin(q * Math.PI) * 13 * u];
  c.strokeStyle = '#3c2c58'; c.lineWidth = 1.1 * u; c.beginPath(); for (let i = 0; i <= 20; i++) c[i ? 'lineTo' : 'moveTo'](...at(i / 20)); c.stroke(); c.fillStyle = '#5a3a5a'; c.fillRect(A[0] - 5 * u, A[1] - 6 * u, 10 * u, 18 * u);
  garland(c, S, W * 0.02, hy - 14 * u, W * 0.32, hy - 34 * u, 8 * u, 12, WARM, 9 * u);
  S.live = (q, t) => {
    ['#e0405d', '#ffc94d', '#2f9c86', '#5a7be0'].forEach((col, i) => { const f = (t * 0.035 + i / 4) % 1, [x, y] = at(f), k = lerp(1.15, 0.6, f) * u; q.save(); q.translate(x, y); q.rotate(Math.sin(t * 1.4 + i) * 0.05); q.scale(k, k); q.strokeStyle = '#3c2c58'; q.lineWidth = 1.4; q.beginPath(); q.moveTo(0, 0); q.lineTo(0, 9); q.stroke(); rrect(q, -9, 9, 18, 14, 4.5); q.fillStyle = col; q.fill(); q.fillStyle = '#fff0c0'; q.fillRect(-7, 12, 6, 5); q.fillRect(1, 12, 6, 5); q.fillStyle = '#ffffff'; rrect(q, -9.5, 7.6, 19, 3.4, 1.7); q.fill(); q.restore(); });
    q.fillStyle = '#d8324e'; q.beginPath(); q.moveTo(W * 0.32, hy - 38 * u); for (let i = 1; i <= 6; i++) q.lineTo(W * 0.32 + i * 3.4 * u, hy - 38 * u + Math.sin(t * 5 - i) * 1.6 * u); for (let i = 6; i >= 0; i--) q.lineTo(W * 0.32 + i * 3.4 * u, hy - 28 * u + Math.sin(t * 5 - i) * 1.6 * u); q.fill();
  };
}

/* ---------- 7: Winterzug über das Viadukt ---------- */
export function drawTrain(c, x, y, k, t, cars = 3) { // Lok fährt nach rechts, Ursprung an der Schiene unter der Lok
  c.save(); c.translate(x, y); c.scale(k, k);
  const wheel = (wx, wr) => { ell(c, wx, -wr, wr, wr, '#1b1430'); c.strokeStyle = '#e0b45a'; c.lineWidth = 0.9; c.beginPath(); for (let i = 0; i < 4; i++) { const a = t * 6 + (i * TAU) / 4; c.moveTo(wx, -wr); c.lineTo(wx + Math.cos(a) * wr * 0.75, -wr + Math.sin(a) * wr * 0.75); } c.stroke(); };
  for (let i = cars; i > 0; i--) { const cx = -36 * i - 4; c.fillStyle = '#1b1430'; c.fillRect(cx + 15, -7, 8, 2); rrect(c, cx - 16, -24, 32, 19, 3); c.fillStyle = ['#2f7f6b', '#a02c48', '#3a5aa8'][i % 3]; c.fill(); c.fillStyle = '#ffdf96'; for (let w = 0; w < 4; w++) c.fillRect(cx - 13 + w * 7, -20, 5, 7); rrect(c, cx - 17.5, -27.5, 35, 5, 2.4); c.fillStyle = '#ffffff'; c.fill(); for (const w of [-9, 9]) wheel(cx + w, 4); }
  c.fillStyle = '#7d1f38'; c.fillRect(-15, -28, 14, 22); c.fillStyle = '#ffdf96'; c.fillRect(-12, -24, 8, 8); rrect(c, -18, -31.5, 20, 5, 2.4); c.fillStyle = '#ffffff'; c.fill();
  rrect(c, -4, -21, 25, 14, 6); c.fillStyle = '#c4304c'; c.fill(); c.fillStyle = '#ffd36b'; c.fillRect(3, -21, 2.4, 14); c.fillRect(12, -21, 2.4, 14); c.fillStyle = '#1b1430'; poly(c, [[13, -21], [11.5, -32], [20, -32], [18.5, -21]], '#1b1430'); c.fillStyle = '#ffffff'; c.fillRect(11, -33.5, 9.5, 2.6); poly(c, [[20, -8], [28, -1], [18, -1]], '#ffd36b'); for (const [w, q] of [[-9, 5.5], [3, 5.5], [14, 4.2]]) wheel(w, q);
  // Kranz an der Lok
  c.strokeStyle = '#2f8f64'; c.lineWidth = 2.6; c.beginPath(); c.arc(21.5, -14, 4, 0, TAU); c.stroke(); ell(c, 21.5, -10.4, 1.5, 1.5, '#ff5f6b');
  c.globalCompositeOperation = 'lighter'; stamp(c, '#ffe9a8', 24, -19, 15, 0.9); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.restore();
}
export function steam(c, x, y, k, t, n = 7) { for (let i = 0; i < n; i++) { const f = (t * 0.55 + i / n) % 1; c.globalAlpha = 0.5 * (1 - f); ell(c, x - f * 74 * k, y - f * 22 * k + Math.sin(f * 7 + i) * 3 * k, (3 + f * 10) * k, (3 + f * 8) * k, '#f4ecff'); } c.globalAlpha = 1; }
export function railway(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#0b1240'], [0.45, '#2c3f8c'], [0.78, '#7a6cc0'], [1, '#e7a4c0']]); stars(c, W, hy * 0.7, 100, r); moon(c, W * 0.2, hy * 0.36, 11 * u);
  const m = { lit: '#cfd6ff', shade: '#4657a6', rock: '#364689', haze: '#8c80c4' }; for (const [x, w, h] of [[0.1, 0.5, 0.46], [0.5, 0.52, 0.6], [0.92, 0.5, 0.5]]) mountain(c, r, W * x, hy, W * w, hy * h, m);
  hills(c, r, W, hy - 20 * u, 7 * u, hy + 4, '#5667b4', 5); for (let i = 0; i < 44; i++) fir(c, r, r() * W, hy - 5 * u + r() * 6 * u, (12 + r() * 16) * u, { dark: '#24346f', light: '#33478a', snow: '#c6cef4', cover: 0.75 });
  for (const [x, w] of [[0.08, 24], [0.9, 28], [0.8, 20]]) chalet(c, r, S, W * x, hy + 2 * u, w * u, { floors: 1 });
  ground(c, W, H, hy, [[0, '#d9dcfb'], [0.07, '#a9b0e6'], [0.25, '#6474bf'], [0.6, '#324088'], [1, '#161f56']]); drifts(c, r, W, H, hy, u, '#f0f0ff');
  // Viadukt mit Bögen
  const ry = hy - 25 * u, n = 9, aw = W / n; c.fillStyle = '#8f86b8'; c.beginPath(); c.rect(0, ry, W, 34 * u); for (let i = 0; i < n; i++) { const x = (i + 0.5) * aw, R = aw * 0.36; c.moveTo(x + R, hy + 10 * u); c.lineTo(x + R, ry + 9 * u + R); c.arc(x, ry + 9 * u + R, R, 0, Math.PI, true); c.lineTo(x - R, hy + 10 * u); c.closePath(); } c.fill('evenodd');
  c.strokeStyle = 'rgba(50,40,100,.35)'; c.lineWidth = 0.8 * u; for (let i = 0; i < n; i++) { const x = (i + 0.5) * aw, R = aw * 0.36 + 2.2 * u; c.beginPath(); c.arc(x, ry + 9 * u + aw * 0.36, R, Math.PI, 0); c.stroke(); }
  c.fillStyle = '#ffffff'; c.fillRect(0, ry - 1.6 * u, W, 3.2 * u); c.fillStyle = '#4a4080'; c.fillRect(0, ry + 1.6 * u, W, 1.3 * u);
  for (let i = 0; i <= n; i++) S.lights.push({ k: 'bulb', x: i * aw, y: ry + 6 * u, r: 13 * u, c: '#ffc865', g: 1 });
  for (const [x, dy, h] of [[0.02, 28, 84], [0.97, 26, 90], [0.15, 16, 48], [0.86, 14, 44]]) fir(c, r, W * x, hy + dy * u, h * u, { dark: '#17285e', light: '#28407e', snow: '#e9ecff' });
  S.live = (q, t, level, beat) => { const span = W + 260 * u, x = ((t * 46 * u) % span) - 40 * u; steam(q, x + 14 * u, ry - 34 * u, u, t); drawTrain(q, x, ry - 1.5 * u - beat * 0.8 * u, u * 0.92, t, 4); };
}

/* ---------- 8: Lebkuchendorf ---------- */
export function gingerHouse(c, S, x, y, w, col = '#ff8fb8') {
  const h = w * 0.62, k = w / 60; c.fillStyle = '#a8602f'; rrect(c, x - w / 2, y - h, w, h, 4 * k); c.fill(); c.fillStyle = '#c47a42'; c.fillRect(x - w / 2 + 2 * k, y - h, w * 0.56, h - 2 * k);
  poly(c, [[x - w * 0.62, y - h + 3 * k], [x, y - h - w * 0.5], [x + w * 0.62, y - h + 3 * k]], '#8a4a24');
  // Zuckerguss-Dach mit Tropfen und Bonbons
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x - w * 0.66, y - h + 4 * k); c.lineTo(x, y - h - w * 0.58); c.lineTo(x + w * 0.66, y - h + 4 * k); for (let i = 0; i < 8; i++) { const a = x + w * 0.66 - (w * 1.32 * i) / 8, b = a - (w * 1.32) / 8, f = 1 - Math.abs(((a + b) / 2 - x) / (w * 0.66)), yy = y - h + 4 * k - f * w * 0.36; c.quadraticCurveTo((a + b) / 2, yy + (i % 2 ? 9 : 4) * k, b, i === 7 ? y - h + 4 * k : y - h + 4 * k - (1 - Math.abs((b - x) / (w * 0.66))) * w * 0.4); } c.fill();
  for (let i = 0; i < 7; i++) { const f = (i - 3) / 3.4; ell(c, x + f * w * 0.56, y - h - (1 - Math.abs(f)) * w * 0.47, 2.5 * k, 2.5 * k, ['#ff5f7f', '#ffd36b', '#6fd0b8', '#8fb8ff'][i & 3]); }
  c.fillStyle = '#5c2c16'; c.beginPath(); c.arc(x, y - h * 0.42, 6 * k, Math.PI, TAU); c.lineTo(x + 6 * k, y); c.lineTo(x - 6 * k, y); c.fill(); ell(c, x + 3.4 * k, y - h * 0.2, 1 * k, 1 * k, '#ffd36b');
  for (const s of [-1, 1]) { c.fillStyle = '#3a1a10'; rrect(c, x + s * 17 * k - 5 * k, y - h * 0.66, 10 * k, 11 * k, 2 * k); c.fill(); c.strokeStyle = '#ffffff'; c.lineWidth = 1.5 * k; c.stroke(); S && S.lights.push({ k: 'win', x: x + s * 17 * k, y: y - h * 0.66 + 5.5 * k, w: 8 * k, h: 9 * k, r: 26 * k, c: '#ffc865' }); }
  c.strokeStyle = col; c.lineWidth = 2 * k; c.lineCap = 'round'; c.beginPath(); for (let i = 0; i <= 14; i++) c[i ? 'lineTo' : 'moveTo'](x - w * 0.46 + (w * 0.92 * i) / 14, y - 3 * k + (i % 2 ? -2 : 1) * k); c.stroke();
}
export function candyCane(c, x, y, h, flip = 1) { const R = h * 0.17; c.lineCap = 'round'; const p = () => { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h + R); c.arc(x + flip * R, y - h + R, R, flip > 0 ? Math.PI : 0, flip > 0 ? TAU : Math.PI, flip < 0); }; c.strokeStyle = '#ffffff'; c.lineWidth = h * 0.12; p(); c.stroke(); c.save(); c.setLineDash([h * 0.07, h * 0.11]); c.lineCap = 'butt'; c.strokeStyle = '#ee3f5e'; p(); c.stroke(); c.restore(); }
export function lolly(c, x, y, h, a, b) { c.strokeStyle = '#fff6ee'; c.lineWidth = h * 0.06; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h * 0.7); c.stroke(); const R = h * 0.26, cy = y - h * 0.76; ell(c, x, cy, R, R, a); c.strokeStyle = b; c.lineWidth = R * 0.3; c.beginPath(); for (let i = 0; i <= 40; i++) { const w = i * 0.36, q = (R * i) / 44; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(w) * q, cy + Math.sin(w) * q); } c.stroke(); ell(c, x - R * 0.35, cy - R * 0.4, R * 0.2, R * 0.12, 'rgba(255,255,255,.7)', -0.6); }
export function candy(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#3b1c6e'], [0.4, '#8a3f9e'], [0.75, '#f07fae'], [1, '#ffd0b0']]); stars(c, W, hy * 0.6, 60, r, '#fff0fb');
  for (let i = 0; i < 9; i++) { const x = W * (0.04 + i * 0.12), y = hy * (0.4 + r() * 0.28); for (let k = 0; k < 6; k++) patch(c, x + (r() - 0.5) * 46 * u, y + (r() - 0.5) * 12 * u, (16 + r() * 18) * u, (10 + r() * 9) * u, i % 2 ? '#ffc4e4' : '#d9b8ff', 0.5); }
  hills(c, r, W, hy - 26 * u, 9 * u, hy + 4, '#d987c0', 5); hills(c, r, W, hy - 12 * u, 6 * u, hy + 4, '#f0aacb', 7);
  for (let i = 0; i < 12; i++) lolly(c, W * r(), hy - 6 * u, (22 + r() * 14) * u, ['#ff7fa6', '#ffd36b', '#8fdcc8', '#b59bff'][i & 3], '#ffffff');
  ground(c, W, H, hy, [[0, '#fff0f6'], [0.06, '#ffd0e2'], [0.22, '#d98fc4'], [0.55, '#7d4a9c'], [1, '#371f66']]); drifts(c, r, W, H, hy, u, '#ffffff');
  gingerHouse(c, S, W * 0.32, hy + 6 * u, 50 * u, '#8fdcc8'); gingerHouse(c, S, W * 0.68, hy + 6 * u, 50 * u, '#ffd36b'); gingerHouse(c, S, W * 0.5, hy + 5 * u, 38 * u);
  gingerHouse(c, S, W * 0.1, hy + 24 * u, 80 * u); gingerHouse(c, S, W * 0.9, hy + 24 * u, 80 * u, '#8fb8ff');
  for (const [x, dy, h, f] of [[0.225, 26, 56, 1], [0.775, 26, 56, -1], [0.02, 62, 92, 1], [0.98, 62, 92, -1]]) candyCane(c, W * x, hy + dy * u, h * u, f);
  lolly(c, W * 0.13, hy + 66 * u, 60 * u, '#ffd36b', '#ff7fa6'); lolly(c, W * 0.87, hy + 66 * u, 60 * u, '#8fdcc8', '#ffffff');
  for (let i = 0; i < 22; i++) { const d = r(), sd = i % 2 ? 1 : -1, x = W * (0.5 + sd * (0.2 + d * 0.3)), y = hy + (18 + d * 66) * u, s = (3 + d * 5) * u; ell(c, x, y, s, s * 0.8, ['#ff5f7f', '#6fd0b8', '#ffd36b', '#8fb8ff', '#c59bff'][i % 5]); ell(c, x - s * 0.3, y - s * 0.35, s * 0.3, s * 0.18, 'rgba(255,255,255,.8)'); }
  garland(c, S, 0, hy * 0.62, W * 0.5, hy * 0.5, 13 * u, 13, ['#ff8fb8', '#ffd36b', '#8fdcc8', '#ffffff'], 9 * u); garland(c, S, W * 0.5, hy * 0.5, W, hy * 0.62, 13 * u, 13, ['#ff8fb8', '#ffd36b', '#8fdcc8', '#ffffff'], 9 * u); S.smoke = [[W * 0.33, hy - 46 * u], [W * 0.92, hy - 58 * u]];
}

/* ---------- 9: Walfjord ---------- */
export function drawWhale(c, x, y, k, a) { // a: 0..1 Sprung über die Wasserlinie y
  const up = Math.sin(a * Math.PI), rot = lerp(-0.95, 0.95, a); c.save(); c.beginPath(); c.rect(x - 90 * k, y - 170 * k, 180 * k, 170 * k); c.clip(); c.translate(x + (a - 0.5) * 62 * k, y + 30 * k - up * 66 * k); c.rotate(rot); c.scale(k, k);
  c.fillStyle = '#1f3f78'; c.beginPath(); c.moveTo(-46, 4); c.bezierCurveTo(-30, -20, 26, -26, 44, -4); c.bezierCurveTo(46, 8, 20, 18, -10, 15); c.quadraticCurveTo(-34, 14, -46, 4); c.fill(); c.beginPath(); c.moveTo(-42, 4); c.quadraticCurveTo(-58, -4, -66, -16); c.quadraticCurveTo(-52, -14, -50, -4); c.quadraticCurveTo(-58, 2, -68, 10); c.quadraticCurveTo(-52, 14, -40, 7); c.fill();
  c.fillStyle = '#dcebff'; c.beginPath(); c.moveTo(43, 0); c.bezierCurveTo(40, 13, 14, 18, -14, 14); c.bezierCurveTo(6, 8, 26, 6, 43, 0); c.fill(); c.strokeStyle = 'rgba(31,63,120,.35)'; c.lineWidth = 1; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(36 - i * 3, 4 + i * 2.6); c.quadraticCurveTo(14, 9 + i * 2, -4, 12 + i); c.stroke(); }
  c.fillStyle = '#16305f'; c.beginPath(); c.moveTo(10, 8); c.quadraticCurveTo(4, 26, -10, 28); c.quadraticCurveTo(-6, 14, -2, 8); c.fill(); ell(c, 30, -4, 2, 2, '#0c1a3c'); ell(c, 30.6, -4.7, 0.7, 0.7, '#ffffff'); c.globalAlpha = 0.6; ell(c, 26, 1, 3.4, 2, '#ff9fb4'); c.restore();
  c.globalAlpha = up; for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, d = (i / 12) * 34 * k; ell(c, x + s * (14 * k + d) + (a - 0.5) * 40 * k, y - (1 - i / 12) * 13 * k * up, 3.6 * k, 2.6 * k, '#e9f8ff'); } c.globalAlpha = 1;
}
export function fjord(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#030a26'], [0.5, '#0a2352'], [1, '#1f6a86']]); stars(c, W, hy, 170, r, '#e2f6ff'); S.aurora = [0, 1, 0.08, 0.86];
  const m = { lit: '#a9dcec', shade: '#173a6c', rock: '#10305f', haze: '#2c6a8c' };
  for (const [x, w, h] of [[0.34, 0.3, 0.2], [0.62, 0.32, 0.24]]) mountain(c, r, W * x, hy, W * w, hy * h, m);
  for (const [x, w, h] of [[0.02, 0.62, 0.74], [0.98, 0.62, 0.68]]) mountain(c, r, W * x, hy + 4 * u, W * w, hy * h, m);
  ground(c, W, H, hy, [[0, '#7fd8dc'], [0.04, '#2f86a6'], [0.2, '#164f86'], [0.55, '#0d2f66'], [1, '#071a40']]);
  for (let i = 0; i < 60; i++) { const d = r(), y = hy + 4 * u + d * d * (H - hy); c.globalAlpha = 0.1 + r() * 0.2; c.strokeStyle = '#b9f3f2'; c.lineWidth = (0.6 + d) * u; const x = r() * W, l = (10 + d * 60) * u; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y - 2 * u, x + l, y); c.stroke(); } c.globalAlpha = 1;
  // Hafen mit roten Hütten
  for (const [x, w, col] of [[0.07, 30, '#a83246'], [0.17, 24, '#c08a3a'], [0.93, 30, '#a83246'], [0.83, 24, '#3a6a9c']]) { ell(c, W * x, hy + 5 * u, w * 0.9 * u, 5 * u, '#dff0fa'); chalet(c, r, S, W * x, hy + 4 * u, w * u, { floors: 1, wall: col, wood: mixc(col, '#1a1030', 0.4) }); }
  // Eisschollen
  for (let i = 0; i < 12; i++) { const sd = i % 2 ? 1 : -1, d = r(), x = W * (0.5 + sd * (0.16 + d * 0.38)), y = hy + (12 + d * 100) * u, w = (10 + d * 40) * u; ell(c, x, y + 3 * u * (0.5 + d), w, w * 0.2, '#4fa9c8'); ell(c, x, y, w, w * 0.19, '#eefaff'); }
  // Leuchtturm
  const lx = W * 0.27, lb = hy + 6 * u; ell(c, lx, lb, 15 * u, 5 * u, '#dff0fa'); for (let i = 0; i < 5; i++) { const y0 = lb - i * 9 * u, a = (6 - i * 0.6) * u, b = (6 - (i + 1) * 0.6) * u; poly(c, [[lx - a, y0], [lx - b, y0 - 9 * u], [lx + b, y0 - 9 * u], [lx + a, y0]], i % 2 ? '#f4f8ff' : '#d23a55'); } c.fillStyle = '#ffe9a8'; c.fillRect(lx - 2.6 * u, lb - 52 * u, 5.2 * u, 7 * u); poly(c, [[lx - 4.6 * u, lb - 52 * u], [lx, lb - 59 * u], [lx + 4.6 * u, lb - 52 * u]], '#8f1a3a');
  S.lights.push({ k: 'gem', x: lx, y: lb - 48 * u, r: 32 * u, c: '#ffe9a8' });
  S.live = (q, t, level, beat) => {
    q.globalCompositeOperation = 'lighter'; const a = t * 0.7; for (const s of [0, Math.PI]) { const w = Math.cos(a + s), g = q.createLinearGradient(lx, 0, lx + w * 150 * u, 0); g.addColorStop(0, 'rgba(255,236,170,.42)'); g.addColorStop(1, 'rgba(255,236,170,0)'); q.fillStyle = g; q.beginPath(); q.moveTo(lx, lb - 48 * u); q.lineTo(lx + w * 150 * u, lb - 62 * u); q.lineTo(lx + w * 150 * u, lb - 32 * u); q.fill(); } q.globalCompositeOperation = 'source-over';
    // Boot und Wal
    const bx = W * (0.6 + 0.1 * Math.sin(t * 0.09)), by = hy + 7 * u + Math.sin(t * 1.3) * 0.8 * u; q.fillStyle = '#6a2f3a'; q.beginPath(); q.moveTo(bx - 13 * u, by - 5 * u); q.lineTo(bx + 13 * u, by - 5 * u); q.quadraticCurveTo(bx + 9 * u, by + 2 * u, bx, by + 2 * u); q.quadraticCurveTo(bx - 9 * u, by + 2 * u, bx - 13 * u, by - 5 * u); q.fill(); q.fillStyle = '#fff4e0'; q.beginPath(); q.moveTo(bx + u, by - 7 * u); q.lineTo(bx + u, by - 31 * u); q.quadraticCurveTo(bx + 15 * u, by - 17 * u, bx + 12 * u, by - 7 * u); q.fill(); q.globalCompositeOperation = 'lighter'; stamp(q, '#ffc865', bx - 7 * u, by - 9 * u, 11 * u, 0.9); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1;
    const c0 = Math.floor(t / 7), f = (t % 7) / 1.9; if (f < 1) drawWhale(q, W * (c0 % 2 ? 0.74 : 0.42), hy + 22 * u, u * 0.95, f);
  };
}

/* ---------- 10: Wichtelwerkstatt (innen) ---------- */
export function drawElf(c, x, y, k, col, t, dir = 1) { const b = Math.abs(Math.sin(t * 3.2)); c.save(); c.translate(x, y - b * 2 * k); c.scale(k * dir, k); ell(c, -3, -1, 3.6, 2, '#5a2d27'); ell(c, 4, -1, 3.6, 2, '#5a2d27'); c.fillStyle = col; c.beginPath(); c.moveTo(-6, -3); c.quadraticCurveTo(0, -23, 7, -3); c.fill(); ell(c, 1, -18, 5.2, 4.8, '#ffdcc4'); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-4, -18); c.quadraticCurveTo(1, -3, 6, -18); c.quadraticCurveTo(1, -13, -4, -18); c.fill(); ell(c, 2, -17.5, 1.7, 1.4, '#ff9d8a'); c.fillStyle = '#d8324e'; c.beginPath(); c.moveTo(-5, -19); c.quadraticCurveTo(0, -23, 7, -19); c.quadraticCurveTo(2, -30, -6, -34 + b * 3); c.quadraticCurveTo(-3, -26, -5, -19); c.fill(); ell(c, -6, -34 + b * 3, 1.8, 1.8, '#ffe9a8'); c.strokeStyle = '#ffdcc4'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); c.moveTo(4, -11); c.lineTo(10, -13 + Math.sin(t * 6.4) * 4); c.stroke(); c.restore(); }
export function workshop(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  let g = c.createLinearGradient(0, 0, 0, hy); g.addColorStop(0, '#3a1c22'); g.addColorStop(1, '#8a4e34'); c.fillStyle = g; c.fillRect(0, 0, W, hy + 2);
  for (let i = 0; i < 15; i++) { c.fillStyle = `rgba(20,6,14,${0.14 + r() * 0.1})`; c.fillRect((i * W) / 15, 0, 1.5 * u, hy); }
  // Rundfenster mit Nacht und Nordlicht
  const wx = W / 2, wy = hy * 0.57, R = 47 * u; c.save(); c.beginPath(); c.arc(wx, wy, R, 0, TAU); c.clip(); g = c.createLinearGradient(0, wy - R, 0, wy + R); g.addColorStop(0, '#071238'); g.addColorStop(0.7, '#1f5a8c'); g.addColorStop(1, '#8fd0dc'); c.fillStyle = g; c.fillRect(wx - R, wy - R, R * 2, R * 2); c.translate(wx - R, wy - R); stars(c, R * 2, R * 1.4, 50, r); c.globalCompositeOperation = 'lighter'; for (let x = 0; x < R * 2; x += 3 * u) { const y = R * 0.8 + Math.sin(x * 0.05) * 9 * u, l = 28 * u; g = c.createLinearGradient(0, y - l, 0, y + 4 * u); g.addColorStop(0, 'rgba(120,120,255,0)'); g.addColorStop(0.8, 'rgba(90,255,200,.34)'); g.addColorStop(1, 'rgba(90,255,200,0)'); c.fillStyle = g; c.fillRect(x, y - l, 3.2 * u, l + 4 * u); } c.globalCompositeOperation = 'source-over'; for (let i = 0; i < 9; i++) fir(c, r, R * 2 * (i / 8), R * 1.95, (15 + r() * 15) * u, { dark: '#12385a', light: '#1d5072', snow: '#dff2fb' }); c.restore();
  c.strokeStyle = '#5a2f22'; c.lineWidth = 7 * u; c.beginPath(); c.arc(wx, wy, R, 0, TAU); c.stroke(); c.lineWidth = 3 * u; c.beginPath(); c.moveTo(wx, wy - R); c.lineTo(wx, wy + R); c.moveTo(wx - R, wy); c.lineTo(wx + R, wy); c.stroke(); c.fillStyle = '#f7fbff'; c.beginPath(); c.arc(wx, wy, R - 2 * u, 0.5, Math.PI - 0.5); c.quadraticCurveTo(wx, wy + R * 0.62, wx + Math.cos(0.5) * (R - 2 * u), wy + Math.sin(0.5) * (R - 2 * u)); c.fill();
  // Regale voller Spielzeug
  for (const sd of [-1, 1]) for (const [sy, n] of [[0.42, 4], [0.68, 4], [0.94, 4]]) {
    const x0 = sd < 0 ? 4 * u : W - 128 * u, y = hy * sy; c.fillStyle = '#5a2f22'; c.fillRect(x0, y, 124 * u, 4 * u); c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(x0, y + 4 * u, 124 * u, 3 * u);
    for (let i = 0; i < n; i++) { const x = x0 + (17 + i * 30) * u, col = ['#e0524a', '#4fb7da', '#ffc94d', '#5fb88a', '#b48cff', '#ff9db8'][(r() * 6) | 0], k = (r() * 5) | 0, q = u;
      if (k === 0) { ell(c, x, y - 8 * q, 8 * q, 8 * q, col); c.strokeStyle = '#fff'; c.lineWidth = 2 * q; c.beginPath(); c.ellipse(x, y - 8 * q, 8 * q, 3 * q, 0.3, 0, TAU); c.stroke(); }
      else if (k === 1) { ell(c, x, y - 6 * q, 6.5 * q, 6 * q, '#b9794a'); ell(c, x, y - 15 * q, 5.5 * q, 5 * q, '#c98a58'); for (const s of [-1, 1]) { ell(c, x + s * 4.5 * q, y - 19 * q, 2.3 * q, 2.3 * q, '#b9794a'); ell(c, x + s * 2 * q, y - 15.5 * q, 0.8 * q, 0.9 * q, '#2b1c33'); } ell(c, x, y - 13.4 * q, 2 * q, 1.5 * q, '#f0cfa8'); }
      else if (k === 2) { c.fillStyle = col; rrect(c, x - 9 * q, y - 15 * q, 18 * q, 15 * q, 2 * q); c.fill(); c.fillStyle = '#fff3c8'; c.fillRect(x - 1.6 * q, y - 15 * q, 3.2 * q, 15 * q); c.fillRect(x - 9 * q, y - 9.4 * q, 18 * q, 3 * q); }
      else if (k === 3) { c.fillStyle = col; c.fillRect(x - 3 * q, y - 18 * q, 6 * q, 11 * q); c.fillStyle = '#2b2350'; c.fillRect(x - 3 * q, y - 7 * q, 6 * q, 7 * q); ell(c, x, y - 21 * q, 3.4 * q, 3.4 * q, '#ffdcc4'); c.fillStyle = '#1b1430'; c.fillRect(x - 3.6 * q, y - 29 * q, 7.2 * q, 6.6 * q); }
      else { c.fillStyle = col; c.beginPath(); c.moveTo(x - 9 * q, y - 6 * q); c.lineTo(x + 9 * q, y - 6 * q); c.lineTo(x + 6 * q, y - 1.5 * q); c.lineTo(x - 6 * q, y - 1.5 * q); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x, y - 7 * q); c.lineTo(x, y - 21 * q); c.lineTo(x + 8 * q, y - 8 * q); c.fill(); } }
  }
  // Lampen und Girlande
  for (const x of [0.36, 0.64]) { c.strokeStyle = '#2a1218'; c.lineWidth = 1.4 * u; c.beginPath(); c.moveTo(W * x, 0); c.lineTo(W * x, hy * 0.26); c.stroke(); poly(c, [[W * x - 11 * u, hy * 0.31], [W * x - 4 * u, hy * 0.25], [W * x + 4 * u, hy * 0.25], [W * x + 11 * u, hy * 0.31]], '#2f7f6b'); S.lights.push({ k: 'glow', x: W * x, y: hy * 0.34, r: 70 * u, c: '#ffc865' }, { k: 'bulb', x: W * x, y: hy * 0.32, r: 20 * u, c: '#ffe3a1' }); }
  garland(c, S, 0, hy * 0.2, W * 0.5, hy * 0.17, 9 * u, 12, WARM, 9 * u); garland(c, S, W * 0.5, hy * 0.17, W, hy * 0.2, 9 * u, 12, WARM, 9 * u);
  // Dielenboden
  ground(c, W, H, hy, [[0, '#d9945a'], [0.07, '#a8643c'], [0.3, '#6a3a38'], [0.65, '#3a2038'], [1, '#1c1230']]); c.strokeStyle = 'rgba(30,10,20,.28)'; for (let i = -9; i <= 9; i++) { c.lineWidth = 1.2 * u; c.beginPath(); c.moveTo(W / 2 + i * 20 * u, hy); c.lineTo(W / 2 + i * 120 * u, H); c.stroke(); }
  for (let i = 0; i < 26; i++) { const sd = i % 2 ? 1 : -1, d = r(); c.globalAlpha = 0.8; c.strokeStyle = '#ffd9a0'; c.lineWidth = 1.5 * u; const x = W * (0.5 + sd * (0.22 + d * 0.3)), y = hy + (32 + d * 60) * u; c.beginPath(); c.arc(x, y, (2 + d * 3) * u, 0, 4.4); c.stroke(); } c.globalAlpha = 1;
  // Laufband
  const by = hy + 13 * u; c.fillStyle = '#3a2030'; rrect(c, -8, by, W + 16, 9 * u, 4 * u); c.fill(); c.fillStyle = '#6a4a58'; c.fillRect(0, by, W, 2.4 * u);
  S.live = (q, t, level, beat) => {
    for (let i = 0; i < 12; i++) { const x = ((i * 38 * u + t * 22 * u) % (W + 50 * u)) - 25 * u, col = ['#d23a55', '#4fb7da', '#2f8f74', '#5a63c9', '#ffb84d'][i % 5], s = (13 + (i % 3) * 3) * u, y = by - (i % 2 ? beat * 3 * u : 0); q.fillStyle = col; rrect(q, x - s / 2, y - s * 0.85, s, s * 0.85, 1.6 * u); q.fill(); q.fillStyle = '#fff1c4'; q.fillRect(x - 1.3 * u, y - s * 0.85, 2.6 * u, s * 0.85); ell(q, x - 3 * u, y - s * 0.95, 3 * u, 1.9 * u, '#fff1c4', 0.5); ell(q, x + 3 * u, y - s * 0.95, 3 * u, 1.9 * u, '#fff1c4', -0.5); q.strokeStyle = '#8a7080'; }
    for (let i = 0; i < 14; i++) { const x = (i + 0.5) * (W / 14); ell(q, x, by + 5.4 * u, 2.6 * u, 2.6 * u, '#a48a96'); q.strokeStyle = '#3a2030'; q.lineWidth = 1 * u; q.beginPath(); q.moveTo(x, by + 5.4 * u); q.lineTo(x + Math.cos(t * 5) * 2.4 * u, by + (5.4 + Math.sin(t * 5) * 2.4) * u); q.stroke(); }
    drawElf(q, W * 0.09, hy + 40 * u, 1.35 * u, '#2f8f64', t); drawElf(q, W * 0.91, hy + 40 * u, 1.35 * u, '#3f6fd1', t + 1, -1); drawElf(q, W * 0.33, by, 0.9 * u, '#b3384c', t + 2); drawElf(q, W * 0.68, by, 0.9 * u, '#e0a23c', t + 0.6, -1);
  };
}

/* ---------- 11: Wolkenschloss ---------- */
export function cloud(c, x, y, w, col, shade, r) { for (const [dy, f] of [[w * 0.06, shade], [0, col]]) for (let i = 0; i < 7; i++) { const q = (i - 3) / 3, s = w * (0.24 - Math.abs(q) * 0.1 + ((i * 7) % 3) * 0.02); ell(c, x + q * w * 0.42, y + dy - (1 - q * q) * w * 0.12, s, s * 0.78, f); } }
export function castle(c, S, x, y, k) {
  const tw = (dx, w, h, roof, col = '#f3ecff') => { const X = x + dx * k; const g = c.createLinearGradient(X - (w * k) / 2, 0, X + (w * k) / 2, 0); g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, col); g.addColorStop(1, '#a99fe0'); c.fillStyle = g; c.fillRect(X - (w * k) / 2, y - h * k, w * k, h * k); if (roof) { poly(c, [[X - w * 0.68 * k, y - h * k], [X, y - (h + roof) * k], [X + w * 0.68 * k, y - h * k]], '#6d5ad0'); poly(c, [[X - w * 0.68 * k, y - h * k], [X, y - (h + roof) * k], [X - w * 0.08 * k, y - h * k]], '#a596ff'); c.strokeStyle = '#ffe2a0'; c.lineWidth = 0.9 * k; c.beginPath(); c.moveTo(X, y - (h + roof) * k); c.lineTo(X, y - (h + roof + 7) * k); c.stroke(); poly(c, [[X, y - (h + roof + 7) * k], [X + 6 * k, y - (h + roof + 5) * k], [X, y - (h + roof + 3) * k]], '#ff8fb8'); } else for (let i = 0; i < 4; i++) { c.fillStyle = col; c.fillRect(X - (w * k) / 2 + (i * w * k) / 3.6, y - (h + 3) * k, (w * k) / 6, 3 * k); }
    for (let yy = 9; yy < h - 4; yy += 13) { c.fillStyle = '#3a2f7a'; c.fillRect(X - 1.6 * k, y - (yy + 5) * k, 3.2 * k, 5.5 * k); S && S.lights.push({ k: 'win', x: X, y: y - (yy + 2.3) * k, w: 3.2 * k, h: 5.5 * k, r: 14 * k, c: '#ffd98a' }); } };
  tw(-34, 13, 38, 20); tw(34, 13, 38, 20); tw(-17, 24, 30, 0); tw(17, 24, 30, 0); tw(-11, 11, 54, 22); tw(12, 11, 48, 20); tw(0, 17, 66, 30); c.fillStyle = '#4a3a90'; c.beginPath(); c.arc(x, y - 9 * k, 5 * k, Math.PI, TAU); c.lineTo(x + 5 * k, y); c.lineTo(x - 5 * k, y); c.fill(); S && S.lights.push({ k: 'glow', x, y: y - 8 * k, r: 30 * k, c: '#ffd98a' });
}
export function clouds(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#12104a'], [0.4, '#4a3aa8'], [0.75, '#b07fe0'], [1, '#ffc6dc']]); stars(c, W, hy * 0.9, 190, r); moon(c, W * 0.16, hy * 0.4, 13 * u, '#fff3d8', '#ffd9f0');
  c.globalAlpha = 0.5; c.lineWidth = 5 * u; ['#ff9db3', '#ffd36b', '#9ff0c8', '#8fd0ff', '#c6a8ff'].forEach((col, i) => { c.strokeStyle = col; c.globalAlpha = 0.3; c.beginPath(); c.arc(W / 2, hy + 24 * u, (176 - i * 5) * u, Math.PI, TAU); c.stroke(); }); c.globalAlpha = 1;
  for (const [x, y, w] of [[0.12, 0.84, 90], [0.88, 0.8, 96], [0.3, 0.92, 70], [0.72, 0.93, 72]]) cloud(c, W * x, hy * y, w * u, '#e6d2ff', '#b59be6');
  castle(c, S, W * 0.5, hy - 2 * u, 1.32 * u);
  ground(c, W, H, hy, [[0, '#fff0fa'], [0.06, '#e8c8f4'], [0.22, '#a48ee0'], [0.55, '#5a4db0'], [1, '#261f6b']]);
  for (let i = 0; i < 12; i++) cloud(c, W * (i / 11), hy + (3 + (i % 3) * 2) * u, (60 + r() * 30) * u, '#fff6ff', '#d8bdf0'); drifts(c, r, W, H, hy, u, '#ffffff', 40);
  for (const [x, dy, w] of [[0.03, 44, 130], [0.97, 46, 130], [0.18, 24, 70], [0.82, 24, 70]]) cloud(c, W * x, hy + dy * u, w * u, '#ffffff', '#cdb4ee');
  for (let i = 0; i < 9; i++) { const x = W * (0.06 + 0.11 * i), y = hy * (0.24 + 0.1 * Math.sin(i * 2.1)), l = 16 * u; c.strokeStyle = 'rgba(255,240,200,.45)'; c.lineWidth = 0.8 * u; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y); c.stroke(); c.fillStyle = '#ffe9a8'; starPath(c, x, y + 5 * u, 5.5 * u); c.fill(); S.lights.push({ k: 'bulb', x, y: y + 5 * u, r: l * 1.2, c: '#ffe08a', g: 1 }); }
  S.live = (q, t, level) => { // Sternschnuppen
    q.globalCompositeOperation = 'lighter'; for (let i = 0; i < 2 + Math.round(level * 2); i++) { const P = 3.1 + i * 1.3, n = Math.floor(t / P + i * 0.37), f = ((t / P + i * 0.37) % 1) * 3.4; if (f > 1) continue; const rr = rng(n * 13 + i * 7), x0 = W * (0.2 + rr() * 0.9), y0 = hy * (0.05 + rr() * 0.35), x = x0 - f * 130 * u, y = y0 + f * 52 * u, a = Math.sin(f * Math.PI), g = q.createLinearGradient(x, y, x + 52 * u, y - 21 * u); g.addColorStop(0, `rgba(255,250,220,${a})`); g.addColorStop(1, 'rgba(255,220,255,0)'); q.globalAlpha = 1; q.strokeStyle = g; q.lineWidth = 2 * u; q.beginPath(); q.moveTo(x, y); q.lineTo(x + 52 * u, y - 21 * u); q.stroke(); stamp(q, '#fff0b8', x, y, 12 * u, a); } q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; };
}

/* ---------- 12: Silvester am Haldensee ---------- */
export function firework(c, x, y, R, f, cols, n = 26, kind = 0) { // f: 0..1 Aufstieg und Blüte
  const up = 0.26; c.globalCompositeOperation = 'lighter';
  if (f < up) { const q = f / up; stamp(c, '#fff0c0', x, y + (1 - q * (2 - q)) * R * 2.2, R * 0.1, 0.9); }
  else { const q = (f - up) / (1 - up), e = 1 - Math.pow(1 - q, 3), a = Math.pow(1 - q, 0.9); stamp(c, cols[0], x, y, R * 0.9 * (1 - q), a * 0.6); for (let i = 0; i < n; i++) { const w = (i / n) * TAU, d = kind === 1 ? [16 * Math.sin(w) ** 3 / 15, -(13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w)) / 15] : [Math.cos(w) * (i % 2 ? 1 : 0.62), Math.sin(w) * (i % 2 ? 1 : 0.62)]; stamp(c, cols[i % cols.length], x + d[0] * R * e, y + d[1] * R * e + q * q * R * 0.32, R * 0.19, a); } }
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
}
export const FIRE = [['#ffd36b', '#fff4d0'], ['#ff7a9a', '#ffd0dc'], ['#8fe0ff', '#ffffff'], ['#a6f0a0', '#f0ffe8'], ['#c79bff', '#f0e2ff']];
export function newyear(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#02041a'], [0.5, '#0b1444'], [0.85, '#2a2f7a'], [1, '#5a4a94']]); stars(c, W, hy * 0.9, 130, r);
  const far = { lit: '#6f78c0', shade: '#22285f', rock: '#1b2052', haze: '#423f86' }, mid = { lit: '#8f98dc', shade: '#191f56', rock: '#141a48', haze: '#2f3274' };
  for (const [x, w, h] of [[0.02, 0.46, 0.4], [0.5, 0.4, 0.3], [0.98, 0.5, 0.36]]) mountain(c, r, W * x, hy, W * w, hy * h * 1.1, far);
  for (const [x, w, h] of [[0.24, 0.52, 0.52], [0.72, 0.5, 0.42]]) mountain(c, r, W * x, hy, W * w, hy * h * 1.1, mid);
  hills(c, r, W, hy - 12 * u, 5 * u, hy + 2, '#20265f', 7); for (let i = 0; i < 60; i++) fir(c, r, r() * W, hy - 2 * u + r() * 3 * u, (9 + r() * 10) * u, { dark: '#131a4a', light: '#1d2660', snow: '#8a94d0', cover: 0.7 }); hills(c, r, W, hy - 3 * u, 1.4 * u, hy + 4 * u, '#a7b0e6', 9);
  for (const [x, w, f] of [[0.05, 40, 2], [0.165, 31, 2], [0.355, 30, 1], [0.44, 24, 1], [0.6, 26, 1], [0.7, 32, 2], [0.82, 28, 1], [0.93, 44, 2]]) chalet(c, r, S, W * x, hy + 4 * u, w * u, { floors: f, wall: '#3a2c50', wood: '#251a3c' });
  // Kirchturm mit Uhr kurz vor zwölf
  const kx = W * 0.255, kb = hy + 4 * u; c.fillStyle = '#b9b2d8'; c.fillRect(kx - 9 * u, kb - 58 * u, 18 * u, 58 * u); c.fillStyle = 'rgba(20,16,60,.4)'; c.fillRect(kx, kb - 58 * u, 9 * u, 58 * u); poly(c, [[kx - 11 * u, kb - 58 * u], [kx, kb - 94 * u], [kx + 11 * u, kb - 58 * u]], '#4a3a70'); poly(c, [[kx - 11 * u, kb - 58 * u], [kx, kb - 94 * u], [kx - u, kb - 62 * u]], '#e9edff');
  ell(c, kx, kb - 46 * u, 7.4 * u, 7.4 * u, '#fff4d8'); c.strokeStyle = '#2b1c33'; c.lineWidth = 1.2 * u; c.beginPath(); c.moveTo(kx, kb - 46 * u); c.lineTo(kx, kb - 52 * u); c.moveTo(kx, kb - 46 * u); c.lineTo(kx - 1.7 * u, kb - 49.6 * u); c.stroke(); S.lights.push({ k: 'gem', x: kx, y: kb - 46 * u, r: 28 * u, c: '#ffe3a1' });
  ground(c, W, H, hy + 3 * u, [[0, '#8f86c8'], [0.05, '#5a5cae'], [0.2, '#2f3f8c'], [0.5, '#1a2866'], [1, '#0a1238']]); iceSurface(c, r, W, H, hy, u, '#dfe4ff');
  garland(c, S, 0, hy - 20 * u, W * 0.2, hy - 28 * u, 7 * u, 8, WARM, 9 * u); garland(c, S, W * 0.75, hy - 26 * u, W, hy - 20 * u, 7 * u, 8, WARM, 9 * u);
  const lan = Array.from({ length: 11 }, () => [r(), r(), 0.6 + r() * 0.8]);
  S.live = (q, t, level, beat) => {
    lan.forEach(([x, p, s], i) => { if (i > 3 + level * 8) return; const f = (t * 0.028 * s + p) % 1, X = W * x + Math.sin(t * 0.5 + i) * 7 * u, Y = hy * (1 - f * 1.05), k = (4.6 - f * 2) * u * s, a = Math.min(1, f * 8, (1 - f) * 5); q.globalAlpha = a; q.fillStyle = '#ffb45c'; rrect(q, X - k, Y - k * 1.5, k * 2, k * 2.5, k * 0.8); q.fill(); q.globalCompositeOperation = 'lighter'; stamp(q, '#ff9f45', X, Y, k * 5, a * 0.8); q.globalCompositeOperation = 'source-over'; });
    q.globalAlpha = 1; for (let i = 0; i < 2 + Math.round(level * 2); i++) { const P = 2.7 + i * 0.6, z = t / P + i * 0.31, n = Math.floor(z), rr = rng(n * 17 + i * 5), x = W * (0.12 + rr() * 0.76), y = hy * (0.24 + rr() * 0.3), R = (30 + rr() * 24) * u, f = z % 1, col = FIRE[(rr() * 5) | 0]; firework(q, x, y, R, f, col, 24, rr() < 0.18 ? 1 : 0); if (f > 0.26) { q.globalCompositeOperation = 'lighter'; q.save(); q.translate(x, hy + 40 * u); q.scale(0.5, 1); stamp(q, col[0], 0, 0, 60 * u, 0.32 * (1 - f)); q.restore(); q.globalCompositeOperation = 'source-over'; q.globalAlpha = 1; } }
  };
}

// Die vier Schauplätze. Jeder malt einmal ein Standbild; Fenster, Lampen, Polarlicht
// und Figuren kommen pro Bild dazu und reagieren darauf, wie gut gespielt wird.
import { rng, clamp, lerp, smooth, TAU, canvas, hex, mixc, stamp, starPath, sky, stars, mountain, hills, fir, chalet, snowRoof, garland, flake } from './gfx.js';

export const HORIZON = 0.285;
const WARM = ['#ffc865', '#ff8f6b', '#ffe3a1', '#8fd7ff'];

// weicher Schneefleck
function patch(c, x, y, rx, ry, col, a) {
  c.save(); c.translate(x, y); c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, hex(col, a)); g.addColorStop(0.55, hex(col, a * 0.6)); g.addColorStop(1, hex(col, 0));
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
}
function base(seed) { return { lights: [], r: rng(seed), extra: {} }; }

/* ---------- 1: Weissensee, Kärnten (blaue Stunde) ---------- */
function lake(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#0c1a4a'], [0.38, '#2b4389'], [0.66, '#7c6fb0'], [0.86, '#f19a92'], [1, '#ffc79a']]);
  stars(c, W, hy * 0.6, 90, r);
  // Mond
  const mx = W * 0.77, my = hy * 0.36;
  stamp(c, '#cfe0ff', mx, my, 62 * u, 0.55); c.globalAlpha = 1;
  c.fillStyle = '#f6f3e4'; c.beginPath(); c.arc(mx, my, 11 * u, 0, TAU); c.fill();
  c.fillStyle = 'rgba(150,160,200,.28)'; for (const [a, b, d] of [[-3, -2, 2.6], [3, 3, 2], [2, -5, 1.4]]) { c.beginPath(); c.arc(mx + a * u, my + b * u, d * u, 0, TAU); c.fill(); }
  const far = { lit: '#ffd2c0', shade: '#7a82bd', rock: '#5f5f97', haze: '#c99ab0' };
  for (const [x, w, h] of [[0.02, 0.46, 0.4], [0.5, 0.4, 0.3], [0.98, 0.5, 0.36]]) mountain(c, r, W * x, hy, W * w, hy * h * 1.15, far);
  const mid = { lit: '#ffe9da', shade: '#4c5da3', rock: '#39457d', haze: '#9b8dbd' };
  for (const [x, w, h] of [[0.24, 0.52, 0.56], [0.72, 0.5, 0.45], [0.47, 0.3, 0.3]]) mountain(c, r, W * x, hy, W * w, hy * h * 1.12, mid);
  // bewaldete Ufer
  hills(c, r, W, hy - 13 * u, 5 * u, hy + 2, '#3c4a7c', 7);
  for (let i = 0; i < 70; i++) { const x = r() * W; fir(c, r, x, hy - 3 * u + r() * 3 * u, (9 + r() * 9) * u, { dark: '#24386a', light: '#334a80', snow: '#a9bde4', cover: 0.7 }); }
  c.fillStyle = '#c4d6f0'; hills(c, r, W, hy - 3 * u, 1.4 * u, hy + 4 * u, '#b7cbea', 9);
  // Dorf links
  const houses = [[0.05, 40, 2], [0.165, 31, 2], [0.345, 28, 1], [0.435, 22, 1]];
  for (const [x, w, f] of houses) chalet(c, r, S, W * x, hy + 3 * u, w * u, { floors: f });
  // Kirche mit Spitzhelm
  const kx = W * 0.25, kb = hy + 3 * u, tw = 14 * u, th = 48 * u;
  c.fillStyle = '#d9cdd8'; c.fillRect(kx - tw / 2, kb - th, tw, th); c.fillStyle = 'rgba(40,40,90,.35)'; c.fillRect(kx, kb - th, tw / 2, th);
  c.fillStyle = '#c9bccb'; c.fillRect(kx + tw / 2, kb - 15 * u, 22 * u, 15 * u);
  c.fillStyle = '#e4eefa'; c.beginPath(); c.moveTo(kx + tw / 2, kb - 14 * u); c.lineTo(kx + tw / 2 + 2 * u, kb - 25 * u); c.lineTo(kx + 27 * u, kb - 25 * u); c.lineTo(kx + 32 * u, kb - 14 * u); c.fill();
  c.fillStyle = '#54375a'; c.beginPath(); c.moveTo(kx - tw * 0.62, kb - th); c.lineTo(kx, kb - th - 30 * u); c.lineTo(kx + tw * 0.62, kb - th); c.fill();
  c.fillStyle = '#eaf4fd'; c.beginPath(); c.moveTo(kx - tw * 0.62, kb - th); c.lineTo(kx, kb - th - 30 * u); c.lineTo(kx - tw * 0.05, kb - th - 4 * u); c.fill();
  c.strokeStyle = '#ffe2a0'; c.lineWidth = 1 * u; c.beginPath(); c.moveTo(kx, kb - th - 30 * u); c.lineTo(kx, kb - th - 36 * u); c.moveTo(kx - 2 * u, kb - th - 34 * u); c.lineTo(kx + 2 * u, kb - th - 34 * u); c.stroke();
  c.fillStyle = '#1c1530'; c.fillRect(kx - 1.8 * u, kb - th + 5 * u, 3.6 * u, 6 * u);
  S.lights.push({ k: 'win', x: kx, y: kb - th + 8 * u, w: 3.6 * u, h: 6 * u, r: 18 * u, c: '#ffc865' });
  for (const a of [14, 21]) { c.fillRect(kx + a * u - 6 * u, kb - 10 * u, 3 * u, 6 * u); S.lights.push({ k: 'win', x: kx + a * u - 4.5 * u, y: kb - 7 * u, w: 3 * u, h: 6 * u, r: 13 * u, c: '#ff9f6b' }); }
  // Bootshaus und Steg rechts
  chalet(c, r, S, W * 0.9, hy + 6 * u, 46 * u, { floors: 1, wall: '#5a3b3f', wood: '#3b2430' });
  chalet(c, r, S, W * 0.71, hy + 3 * u, 29 * u, { floors: 2 });
  for (const [x, h] of [[0.63, 26], [0.8, 34], [0.98, 46], [0.09, 34], [0.0, 48], [0.55, 18], [0.47, 20]]) fir(c, r, W * x, hy + 6 * u, h * u, { dark: '#12304a', light: '#1f4a66', snow: '#dcebfa' });
  // Eis
  const ice = c.createLinearGradient(0, hy, 0, H);
  for (const [p, col] of [[0, '#ffd0ae'], [0.05, '#c9b4d0'], [0.16, '#7f9ed0'], [0.42, '#3f72ad'], [1, '#123a70']]) ice.addColorStop(p, col);
  c.fillStyle = ice; c.fillRect(0, hy + 3 * u, W, H - hy);
  c.fillStyle = '#e8f1fb'; hills(c, r, W, hy + 5 * u, 1.2 * u, hy + 8 * u, 'rgba(235,243,252,.95)', 11);
  // Spiegelungen
  const L0 = S.lights.slice();
  c.globalCompositeOperation = 'lighter';
  for (const l of L0) { if (r() < 0.5) continue; const g = c.createLinearGradient(0, hy + 6 * u, 0, hy + 70 * u); g.addColorStop(0, hex('#ff9f55', 0.2)); g.addColorStop(1, hex('#ff9f55', 0)); c.fillStyle = g; c.fillRect(l.x - 1.6 * u, hy + 6 * u, 3.2 * u, 64 * u); }
  c.globalCompositeOperation = 'source-over';
  iceSurface(c, r, W, H, hy, u, '#ffffff');
  // Laternenpfähle am Ufer mit Lichterkette
  const posts = [[0.015, 40, 62], [0.12, 16, 40], [0.885, 16, 40], [0.985, 40, 62]];
  for (const [x, dy, h] of posts) { c.strokeStyle = '#2a1d33'; c.lineWidth = 2.4 * u; c.beginPath(); c.moveTo(W * x, hy + dy * u); c.lineTo(W * x, hy + dy * u - h * u); c.stroke(); c.fillStyle = '#f0f7ff'; c.beginPath(); c.ellipse(W * x, hy + dy * u, 7 * u, 2.4 * u, 0, 0, TAU); c.fill(); }
  garland(c, S, W * 0.015, hy - 22 * u, W * 0.12, hy - 24 * u, 6 * u, 5, WARM, 9 * u);
  garland(c, S, W * 0.885, hy - 24 * u, W * 0.985, hy - 22 * u, 6 * u, 5, WARM, 9 * u);
  S.skaters = Array.from({ length: 5 }, (_, i) => ({ y: hy + (13 + i * 7) * u, s: (0.62 + i * 0.16) * u, v: (i % 2 ? -1 : 1) * (9 + r() * 9) * u, p: r() * 1000, c: ['#c8314b', '#2f5fa8', '#e0a23c', '#3c8c74', '#8d4fa0'][i] }));
}
function iceSurface(c, r, W, H, hy, u, col) {
  c.save(); c.beginPath(); c.rect(0, hy + 6 * u, W, H); c.clip();
  // Risse, perspektivisch gestaucht
  for (let i = 0; i < 26; i++) {
    const d = Math.pow(r(), 1.7); let x = r() * W * 1.2 - W * 0.1, y = hy + 10 * u + d * (H - hy) * 0.95, a = r() * TAU;
    c.strokeStyle = hex(col, 0.1 + 0.2 * r()); c.lineWidth = (0.4 + d * 1.6) * u; c.beginPath(); c.moveTo(x, y);
    for (let k = 0; k < 7; k++) { a += (r() - 0.5) * 1.1; const l = (14 + r() * 40) * (0.25 + d) * u; x += Math.cos(a) * l * 1.6; y += Math.sin(a) * l * 0.45; c.lineTo(x, y); }
    c.stroke();
  }
  // Verwehter Schnee
  for (let i = 0; i < 34; i++) { const d = r(), y = hy + 12 * u + d * d * (H - hy); patch(c, r() * W, y, (50 + r() * 120) * u * (0.3 + d), (5 + r() * 12) * u * (0.3 + d), col, 0.1 + r() * 0.16); }
  c.restore();
}

/* ---------- 2: Eishöhle unter Polarlicht ---------- */
function cave(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#050a2a'], [0.5, '#0b2350'], [1, '#1f5f86']]);
  stars(c, W, hy, 150, r, '#dff4ff');
  const m = { lit: '#8fd5e6', shade: '#1d4a7c', rock: '#163a68', haze: '#2f7196' };
  for (const [x, w, h] of [[0.28, 0.36, 0.3], [0.7, 0.38, 0.36], [0.5, 0.42, 0.22]]) mountain(c, r, W * x, hy, W * w, hy * h, m);
  S.aurora = canvasMask => canvasMask;
  // Eisboden
  const g = c.createLinearGradient(0, hy, 0, H);
  for (const [p, col] of [[0, '#7fe0e6'], [0.06, '#3f9fc0'], [0.25, '#1f5f97'], [0.6, '#123a72'], [1, '#0a1d4b']]) g.addColorStop(p, col);
  c.fillStyle = g; c.fillRect(0, hy, W, H - hy);
  iceSurface(c, r, W, H, hy, u, '#d6fbff');
  // Höhlenwände: facettiertes Eis links und rechts, Bogen oben
  const facet = (pts, a, b) => { const ys = pts.map(p => p[1]), gr = c.createLinearGradient(pts[0][0], Math.min(...ys), pts[1][0], Math.max(...ys)); gr.addColorStop(0, a); gr.addColorStop(1, b); c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); c.fillStyle = gr; c.fill(); c.strokeStyle = 'rgba(200,245,255,.22)'; c.lineWidth = 0.7 * u; c.stroke(); };
  const cols = ['#0d2c63', '#123f7c', '#1c5c98', '#2a7fb4', '#0a2152', '#174b88'];
  const wall = side => {
    const X = f => (side < 0 ? f * W : W - f * W);
    // Raster aus Punkten entlang der Wand -> Dreiecke
    const rows = 11, inner = i => { const t = i / (rows - 1), y = lerp(-10 * u, hy + 62 * u, t); const ed = 0.16 + 0.2 * Math.pow(1 - t, 1.8) - 0.09 * Math.sin(t * Math.PI) * 0.4 - (t > 0.75 ? (t - 0.75) * 0.5 : 0); return [ed, y]; };
    const G = [];
    for (let i = 0; i < rows; i++) { const [e, y] = inner(i), row = []; for (let k = 0; k <= 3; k++) row.push([X((e * k) / 3 + (k && k < 3 ? (r() - 0.5) * 0.05 : k === 3 ? (r() - 0.5) * 0.035 : -0.02)), y + (r() - 0.5) * 16 * u]); G.push(row); }
    for (let i = 0; i < rows - 1; i++) for (let k = 0; k < 3; k++) {
      const a = G[i][k], b = G[i][k + 1], d = G[i + 1][k], e = G[i + 1][k + 1], ed = k / 2;
      facet([a, b, d], mixc(cols[(r() * 6) | 0], '#5fd0e0', ed * 0.35 * r()), cols[(r() * 6) | 0]);
      facet([b, e, d], mixc(cols[(r() * 6) | 0], '#8ff0f0', ed * 0.45 * r()), cols[(r() * 6) | 0]);
    }
    for (let i = 0; i < rows - 1; i++) { c.strokeStyle = 'rgba(190,250,255,.55)'; c.lineWidth = 1.3 * u; c.beginPath(); c.moveTo(...G[i][3]); c.lineTo(...G[i + 1][3]); c.stroke(); }
    // leuchtende Kristalle an den Wänden
    for (let i = 0; i < 9; i++) {
      const t = 0.32 + 0.66 * (i / 8), [e, y] = inner(t * (rows - 1)), x = X(e * (0.15 + r() * 0.75)), h = (11 + r() * 16) * u, a = side * (0.25 + r() * 0.7);
      crystal(c, x, y, h, a, ['#5fe3ea', '#a58bff', '#6fb4ff'][i % 3]);
      S.lights.push({ k: 'gem', x: x - Math.sin(-a) * h * 0.5, y: y - Math.cos(a) * h * 0.5, r: h * 2.6, c: ['#5ff0ea', '#a58bff', '#6fb4ff'][i % 3] });
    }
  };
  wall(-1); wall(1);
  // Decke mit Eiszapfen
  const arch = x => { const t = Math.abs(x / W - 0.5) * 2; return hy * (0.13 + 0.2 * t * t * t); };
  for (let i = 0; i < 46; i++) {
    const x = (i / 45) * W + (r() - 0.5) * 8 * u, y0 = arch(x), len = (12 + Math.pow(r(), 2.2) * 62) * u * (0.5 + 0.5 * Math.abs(x / W - 0.5) * 2 + 0.25), w = (2.2 + r() * 4.5) * u;
    const gr = c.createLinearGradient(0, y0, 0, y0 + len); gr.addColorStop(0, '#1b5590'); gr.addColorStop(0.6, '#5fc3dc'); gr.addColorStop(1, '#e8ffff');
    c.fillStyle = gr; c.beginPath(); c.moveTo(x - w, y0 - 14 * u); c.quadraticCurveTo(x - w * 0.5, y0 + len * 0.4, x, y0 + len); c.quadraticCurveTo(x + w * 0.4, y0 + len * 0.4, x + w, y0 - 14 * u); c.fill();
    c.strokeStyle = 'rgba(235,255,255,.5)'; c.lineWidth = 0.7 * u; c.beginPath(); c.moveTo(x - w * 0.35, y0); c.lineTo(x - w * 0.05, y0 + len * 0.75); c.stroke();
    if (i % 6 === 2) S.lights.push({ k: 'gem', x, y: y0 + len, r: 17 * u, c: '#9ff7ff' });
  }
  const top = c.createLinearGradient(0, 0, 0, hy * 0.36); top.addColorStop(0, '#07173f'); top.addColorStop(1, '#154a86');
  c.beginPath(); c.moveTo(0, 0); c.lineTo(W, 0); for (let x = W; x >= 0; x -= W / 24) c.lineTo(x, arch(x) + (r() - 0.5) * 8 * u); c.closePath(); c.fillStyle = top; c.fill();
  // Kristallgruppen am Boden, rund um den Bahnbeginn
  for (const [x, y, n, h] of [[0.1, 78, 6, 58], [0.9, 78, 6, 58], [0.27, 16, 4, 26], [0.73, 16, 4, 26], [0.02, 150, 5, 84], [0.98, 150, 5, 84]]) {
    for (let i = 0; i < n; i++) { const a = (i - (n - 1) / 2) * 0.27 + (r() - 0.5) * 0.12, hh = h * u * (1 - Math.abs(i - (n - 1) / 2) * 0.17) * (0.8 + r() * 0.3); crystal(c, W * x + (i - (n - 1) / 2) * h * 0.13 * u, hy + y * u, hh, a, i % 2 ? '#7fe9f0' : '#8fa8ff'); }
    S.lights.push({ k: 'gem', x: W * x, y: hy + y * u - h * 0.42 * u, r: h * 1.5 * u, c: '#6fe8f2' }, { k: 'gem', x: W * x + 8 * u, y: hy + y * u - h * 0.7 * u, r: h * 0.7 * u, c: '#b79bff' });
  }
}
function crystal(c, x, y, h, a, col) {
  c.save(); c.translate(x, y); c.rotate(a);
  const w = h * 0.17;
  const p = (pts, f) => { c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); c.fillStyle = f; c.fill(); };
  const g = (k1, k2) => { const q = c.createLinearGradient(0, -h, 0, 0); q.addColorStop(0, mixc(col, '#ffffff', k1)); q.addColorStop(1, mixc(col, '#0a2560', k2)); return q; };
  p([[-w, 0], [-w, -h * 0.78], [0, -h], [-w * 0.1, -h * 0.7], [-w * 0.1, 0]], g(0.55, 0.5));
  p([[w, 0], [w, -h * 0.72], [0, -h], [-w * 0.1, -h * 0.7], [-w * 0.1, 0]], g(0.1, 0.78));
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = Math.max(0.5, h * 0.014); c.beginPath(); c.moveTo(-w * 0.1, 0); c.lineTo(-w * 0.1, -h * 0.7); c.lineTo(0, -h); c.moveTo(-w, -h * 0.78); c.lineTo(-w * 0.1, -h * 0.7); c.lineTo(w, -h * 0.72); c.stroke();
  c.restore();
}

/* ---------- 3: Christkindlmarkt ---------- */
function market(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#160f3a'], [0.45, '#3a2063'], [0.8, '#83406f'], [1, '#e2835f']]);
  stars(c, W, hy * 0.7, 80, r, '#ffe9cf');
  // Festungsberg im Hintergrund (freie Silhouette)
  c.fillStyle = '#43295f'; c.beginPath(); c.moveTo(0, hy); c.lineTo(0, hy * 0.68); c.quadraticCurveTo(W * 0.2, hy * 0.6, W * 0.32, hy * 0.5); c.lineTo(W * 0.68, hy * 0.5); c.quadraticCurveTo(W * 0.8, hy * 0.64, W, hy * 0.72); c.lineTo(W, hy); c.fill();
  { const q = c.createLinearGradient(0, hy * 0.6, 0, hy); q.addColorStop(0, 'rgba(226,131,95,0)'); q.addColorStop(1, 'rgba(255,176,120,.75)'); c.fillStyle = q; c.fillRect(0, hy * 0.6, W, hy * 0.4 + 5 * u); }
  c.fillStyle = '#55346e';
  for (const [x, w, h, k] of [[0.34, 0.07, 0.12, 1], [0.4, 0.13, 0.09, 0], [0.5, 0.08, 0.16, 1], [0.57, 0.08, 0.1, 0], [0.63, 0.055, 0.13, 1]]) {
    const X = W * x, Y = hy * 0.505; c.fillStyle = '#5c3a74'; c.fillRect(X - (W * w) / 2, Y - hy * h, W * w, hy * h + 4);
    if (k) { c.fillStyle = '#efe3f4'; c.beginPath(); c.moveTo(X - W * w * 0.56, Y - hy * h); c.lineTo(X, Y - hy * h - 13 * u); c.lineTo(X + W * w * 0.56, Y - hy * h); c.fill(); }
    else { c.fillStyle = '#efe3f4'; c.fillRect(X - (W * w) / 2, Y - hy * h - 2 * u, W * w, 2.6 * u); }
    for (let i = 0; i < 3; i++) S.lights.push({ k: 'win', x: X + (i - 1) * W * w * 0.25, y: Y - hy * h * 0.5, w: 1.6 * u, h: 2.6 * u, r: 7 * u, c: '#ffc865' });
  }
  // Bürgerhäuser
  const fac = ['#8a4a52', '#9b6a4a', '#6c5a86', '#a37a55', '#7c4660', '#5f6a8c', '#96594f'];
  const row = (x0, x1, hMin, hMax, dy) => { let x = x0, i = 0; while (x < x1) { const w = (26 + r() * 12) * u, h = lerp(hMin, hMax, r()) * u, b = hy + dy * u, col = fac[(i++ + (x0 > 0 ? 3 : 0)) % fac.length];
    const g = c.createLinearGradient(0, b - h, 0, b); g.addColorStop(0, mixc(col, '#2a1846', 0.55)); g.addColorStop(1, mixc(col, '#ffb066', 0.22)); c.fillStyle = g; c.fillRect(x, b - h, w, h);
    snowRoof(c, x + w / 2, b - h, w, 15 * u, 1.5 * u, '#f3ecf8', '#a893c4');
    c.fillStyle = mixc(col, '#2a1846', 0.62); c.beginPath(); c.moveTo(x, b - h); c.lineTo(x + w / 2, b - h - 13 * u); c.lineTo(x + w, b - h); c.fill();
    for (let yy = b - h + 6 * u; yy < b - 12 * u; yy += 11 * u) for (let k = 0; k < 3; k++) { const wx = x + (w * (k + 0.5)) / 3; c.fillStyle = '#22142f'; c.fillRect(wx - 2 * u, yy - 2 * u, 4 * u, 6.4 * u); S.lights.push({ k: 'win', x: wx, y: yy + 1.2 * u, w: 4 * u, h: 6.4 * u, r: 11 * u, c: r() < 0.8 ? '#ffc865' : '#ff9f6b' }); }
    x += w; } };
  row(-6 * u, W * 0.3, 58, 84, 6); row(W * 0.7, W + 4, 58, 84, 6);
  // Boden: Kopfsteinpflaster unter Schnee
  const g = c.createLinearGradient(0, hy, 0, H);
  for (const [p, col] of [[0, '#ffd3a1'], [0.05, '#dba39c'], [0.2, '#8d6c9a'], [0.5, '#4d3f7a'], [1, '#231c52']]) g.addColorStop(p, col);
  c.fillStyle = g; c.fillRect(0, hy + 4 * u, W, H);
  for (let i = 0; i < 9; i++) { const p = 0.05 * Math.pow(1.2, i), y = hy + p * (H - hy) * 0.9; if (y > H) break; const sz = 42 * p * 1.6 * u + 3 * u; for (let x = -((i * 0.5) % 1) * sz; x < W; x += sz) { c.strokeStyle = 'rgba(255,240,230,.10)'; c.lineWidth = Math.max(0.5, sz * 0.03); c.beginPath(); c.ellipse(x, y, sz * 0.47, sz * 0.2, 0, Math.PI, TAU); c.stroke(); } }
  for (let i = 0; i < 26; i++) { const d = r(); patch(c, r() * W, hy + 14 * u + d * d * (H - hy), (50 + r() * 110) * u * (0.3 + d), (6 + r() * 12) * u * (0.3 + d), '#fff2f6', 0.1 + r() * 0.16); }
  // Großer Christbaum in der Mitte
  const tx = W * 0.5, tb = hy + 9 * u, thh = hy * 0.62;
  stamp(c, '#ffb765', tx, tb - thh * 0.45, thh * 0.75, 0.4); c.globalAlpha = 1;
  fir(c, r, tx, tb, thh, { dark: '#123c38', light: '#23645a', snow: '#e7f2f4', cover: 0.62 });
  for (let i = 0; i < 46; i++) { const t = 0.08 + 0.84 * (i / 45), a = i * 1.9, hw = thh * 0.19 * t; S.lights.push({ k: 'bulb', x: tx + Math.sin(a) * hw, y: tb - thh + thh * 0.95 * t, r: 8 * u, c: ['#ffd36b', '#ff6b6b', '#8fd7ff', '#ffe9b8'][i % 4], g: 1 }); }
  S.treeStar = [tx, tb - thh - 3 * u, 8 * u];
  // Buden
  const stall = (x, y, s, col, flip) => {
    const w = 74 * s, h = 34 * s;
    c.fillStyle = '#3a2230'; c.fillRect(x - w / 2, y - h, w, h);
    const ig = c.createLinearGradient(0, y - h, 0, y); ig.addColorStop(0, '#ffd98f'); ig.addColorStop(1, '#c86a3a'); c.fillStyle = ig; c.fillRect(x - w * 0.42, y - h * 0.92, w * 0.84, h * 0.52);
    c.fillStyle = '#5a3426'; c.fillRect(x - w * 0.5, y - h * 0.42, w, h * 0.42); c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = s; for (let k = 1; k < 7; k++) { c.beginPath(); c.moveTo(x - w / 2 + (w * k) / 7, y - h * 0.4); c.lineTo(x - w / 2 + (w * k) / 7, y); c.stroke(); }
    // Ware: Lebkuchenherzen und Kugeln
    for (let k = 0; k < 7; k++) { const gx = x - w * 0.36 + k * w * 0.12, gy = y - h * 0.78; c.fillStyle = k % 2 ? '#7a3b1e' : ['#c8314b', '#2f7f8f', '#e0a23c'][k % 3]; c.beginPath(); if (k % 2) { c.moveTo(gx, gy + 4 * s); c.bezierCurveTo(gx - 6 * s, gy - 1 * s, gx - 2 * s, gy - 5 * s, gx, gy - 2 * s); c.bezierCurveTo(gx + 2 * s, gy - 5 * s, gx + 6 * s, gy - 1 * s, gx, gy + 4 * s); } else c.arc(gx, gy, 2.8 * s, 0, TAU); c.fill(); }
    // gestreiftes Vordach mit Schnee
    const n = 8, ow = w * 1.14; for (let k = 0; k < n; k++) { c.fillStyle = k % 2 ? '#f6ece2' : col; c.beginPath(); const xa = x - ow / 2 + (ow * k) / n, xb = xa + ow / n, ta = x - w * 0.44 + (w * 0.88 * k) / n, tbb = ta + (w * 0.88) / n; c.moveTo(ta, y - h * 1.42); c.lineTo(tbb, y - h * 1.42); c.lineTo(xb, y - h * 0.94); c.quadraticCurveTo((xa + xb) / 2, y - h * 0.76, xa, y - h * 0.94); c.fill(); }
    c.fillStyle = '#f4f3fb'; c.beginPath(); c.moveTo(x - w * 0.53, y - h * 1.26); c.quadraticCurveTo(x - w * 0.4, y - h * 1.7, x, y - h * 1.66); c.quadraticCurveTo(x + w * 0.42, y - h * 1.72, x + w * 0.53, y - h * 1.24); for (let k = 6; k >= 0; k--) c.quadraticCurveTo(x - w * 0.5 + (w * (k + 0.5)) / 6.5, y - h * (1.16 + (k % 2) * 0.12), x - w * 0.53 + (w * k) / 6.6, y - h * 1.28); c.fill();
    for (let k = 0; k <= 8; k++) S.lights.push({ k: 'bulb', x: x - ow / 2 + (ow * k) / 8, y: y - h * 0.88, r: 8 * s, c: WARM[k % 4], g: 1 });
    S.lights.push({ k: 'glow', x, y: y - h * 0.62, r: 46 * s, c: '#ffb457' });
  };
  stall(W * 0.27, hy + 13 * u, 0.62 * u, '#2f7f6b'); stall(W * 0.73, hy + 13 * u, 0.62 * u, '#b3384c');
  stall(W * 0.075, hy + 40 * u, 1.18 * u, '#b3384c'); stall(W * 0.925, hy + 40 * u, 1.18 * u, '#2f6f96');
  garland(c, S, 0, hy * 0.62, W * 0.5, hy * 0.42, 13 * u, 13, WARM, 9 * u); garland(c, S, W * 0.5, hy * 0.42, W, hy * 0.62, 13 * u, 13, WARM, 9 * u);
  S.smoke = [[W * 0.27, hy - 14 * u], [W * 0.92, hy - 22 * u]];
}

/* ---------- 4: Kapelle in der Heiligen Nacht ---------- */
function chapel(c, W, H, hy, S) {
  const r = S.r, u = W / 390;
  sky(c, W, hy, [[0, '#04081f'], [0.5, '#0c1d4d'], [0.85, '#274a86'], [1, '#4d79a8']]);
  // Milchstraße
  c.save(); c.translate(W * 0.55, hy * 0.35); c.rotate(-0.55);
  for (let i = 0; i < 420; i++) { const x = (r() - 0.5) * W * 1.5, y = (r() + r() + r() - 1.5) * 34 * u; c.globalAlpha = 0.15 + r() * 0.5; c.fillStyle = r() < 0.2 ? '#ffe0c0' : '#dce8ff'; c.beginPath(); c.arc(x, y, r() * 0.75 * u, 0, TAU); c.fill(); }
  c.restore();
  for (let i = 0; i < 9; i++) stamp(c, i % 2 ? '#7d8fe0' : '#5a78c8', W * (0.05 + i * 0.12), hy * (0.72 - i * 0.09), 60 * u, 0.16);
  c.globalAlpha = 1;
  stars(c, W, hy * 1.1, 190, r);
  const m = { lit: '#a9c6e8', shade: '#22407a', rock: '#1b2f60', haze: '#3f6496' };
  for (const [x, w, h] of [[0.1, 0.5, 0.36], [0.86, 0.56, 0.42], [0.55, 0.4, 0.22]]) mountain(c, r, W * x, hy, W * w, hy * h, m);
  hills(c, r, W, hy - 9 * u, 4 * u, hy + 4, '#2a4a80', 6);
  for (let i = 0; i < 40; i++) fir(c, r, r() * W, hy + 1 * u, (10 + r() * 12) * u, { dark: '#122a55', light: '#1c3b6c', snow: '#93b4dc', cover: 0.7 });
  const g = c.createLinearGradient(0, hy - 6 * u, 0, H);
  for (const [p, col] of [[0, '#c3d9f2'], [0.07, '#8fb1dc'], [0.25, '#5178b4'], [0.6, '#28498a'], [1, '#12265c']]) g.addColorStop(p, col);
  hills(c, r, W, hy + 2 * u, 2.4 * u, H, g, 5);
  for (let i = 0; i < 36; i++) { const d = r(); patch(c, r() * W, hy + 14 * u + d * d * (H - hy), (60 + r() * 130) * u * (0.3 + d), (7 + r() * 16) * u * (0.3 + d), '#e6f2ff', 0.1 + r() * 0.17); }
  // Hügel mit achteckiger Kapelle
  const x = W * 0.5, b = hy + 3 * u, s = 1.05 * u;
  c.fillStyle = '#d6e6f7'; c.beginPath(); c.ellipse(x, b + 8 * u, 96 * u, 17 * u, 0, Math.PI, TAU); c.fill();
  const y0 = b - 5 * u, w = 46 * s, h = 34 * s;
  const face = (xa, xb, col) => { c.fillStyle = col; c.fillRect(xa, y0 - h, xb - xa, h); };
  face(x - w / 2, x - w * 0.24, '#a7adcb'); face(x - w * 0.24, x + w * 0.24, '#eee9ea'); face(x + w * 0.24, x + w / 2, '#7f88b3');
  for (const wx of [-0.37, 0.37]) { c.fillStyle = '#231b3a'; c.beginPath(); c.arc(x + w * wx, y0 - h * 0.6, 2.6 * s, Math.PI, TAU); c.lineTo(x + w * wx + 2.6 * s, y0 - h * 0.28); c.lineTo(x + w * wx - 2.6 * s, y0 - h * 0.28); c.fill(); S.lights.push({ k: 'win', x: x + w * wx, y: y0 - h * 0.48, w: 4.6 * s, h: 12 * s, r: 25 * s, c: '#ffc865' }); }
  c.fillStyle = '#4a2f2c'; c.beginPath(); c.arc(x, y0 - h * 0.46, 6 * s, Math.PI, TAU); c.lineTo(x + 6 * s, y0); c.lineTo(x - 6 * s, y0); c.fill();
  S.lights.push({ k: 'win', x, y: y0 - h * 0.8, w: 7 * s, h: 5 * s, r: 24 * s, c: '#ffd98a' }, { k: 'glow', x, y: y0 - h * 0.25, r: 44 * s, c: '#ffb457' });
  c.fillStyle = '#eef6ff'; c.beginPath(); c.moveTo(x - w * 0.62, y0 - h + 2 * s); c.quadraticCurveTo(x - w * 0.3, y0 - h - 15 * s, x - w * 0.13, y0 - h - 20 * s); c.lineTo(x + w * 0.13, y0 - h - 20 * s); c.quadraticCurveTo(x + w * 0.3, y0 - h - 15 * s, x + w * 0.62, y0 - h + 2 * s); c.quadraticCurveTo(x, y0 - h + 6 * s, x - w * 0.62, y0 - h + 2 * s); c.fill();
  c.fillStyle = 'rgba(80,110,170,.35)'; c.beginPath(); c.moveTo(x + w * 0.05, y0 - h - 20 * s); c.lineTo(x + w * 0.13, y0 - h - 20 * s); c.quadraticCurveTo(x + w * 0.3, y0 - h - 15 * s, x + w * 0.62, y0 - h + 2 * s); c.lineTo(x + w * 0.24, y0 - h + 4 * s); c.fill();
  // Laterne auf dem Dach
  c.fillStyle = '#ded9e2'; c.fillRect(x - w * 0.11, y0 - h - 31 * s, w * 0.22, 12 * s); c.fillStyle = '#231b3a'; c.fillRect(x - w * 0.05, y0 - h - 29 * s, w * 0.1, 8 * s); S.lights.push({ k: 'win', x, y: y0 - h - 25 * s, w: w * 0.1, h: 8 * s, r: 30 * s, c: '#ffd98a' });
  c.fillStyle = '#eef6ff'; c.beginPath(); c.moveTo(x - w * 0.16, y0 - h - 30 * s); c.quadraticCurveTo(x - w * 0.13, y0 - h - 39 * s, x, y0 - h - 45 * s); c.quadraticCurveTo(x + w * 0.13, y0 - h - 39 * s, x + w * 0.16, y0 - h - 30 * s); c.fill();
  c.strokeStyle = '#ffe2a0'; c.lineWidth = 1.2 * s; c.beginPath(); c.moveTo(x, y0 - h - 44 * s); c.lineTo(x, y0 - h - 54 * s); c.moveTo(x - 3 * s, y0 - h - 50.5 * s); c.lineTo(x + 3 * s, y0 - h - 50.5 * s); c.stroke();
  for (const [fx, dy, hh] of [[0.29, 9, 46], [0.2, 16, 64], [0.7, 9, 42], [0.78, 15, 60], [0.07, 34, 96], [0.94, 32, 100]]) fir(c, r, W * fx, hy + dy * u, hh * u, { dark: '#0d2748', light: '#1c4066', snow: '#d5e6f8' });
  // Kerzengläser im Schnee, sie säumen den Weg
  for (let i = 0; i < 9; i++) for (const sd of [-1, 1]) { const p = 0.05 + Math.pow(i / 8, 1.7) * 0.6, X = W / 2 + sd * W * (0.1 + p * 0.63), Y = hy + 10 * u + p * (H - hy) * 0.92, q = (0.5 + p * 1.9) * u; if (X < -8 || X > W + 8) continue; c.fillStyle = '#6f3340'; c.fillRect(X - 3 * q, Y - 8 * q, 6 * q, 9 * q); S.lights.push({ k: 'bulb', x: X, y: Y - 7 * q, r: 22 * q, c: '#ffb457', g: 1 }); }
  S.comet = true;
}

/* ---------- Laufzeit ---------- */
export const SCENES = [
  { id: 'lake', paint: lake, tint: '#8fd7ff', accent: '#ffc865', edge: ['#ffc865', '#ffe3a1'], deep: '#0c2350', tile: ['#f4fcff', '#9fdcf6', '#3f8fcb'], gold: '#ffc94d', rail: '#eaf6ff', snow: 70 },
  { id: 'cave', paint: cave, tint: '#7ff0ec', accent: '#a58bff', edge: ['#5ff0ea', '#a58bff'], deep: '#071a45', tile: ['#f0fffd', '#7fe6ea', '#2a86b4'], gold: '#d8b0ff', rail: '#b8fbff', snow: 34 },
  { id: 'market', paint: market, tint: '#ffb27a', accent: '#ff6b6b', edge: ['#ffc865', '#ff6b6b'], deep: '#2a1748', tile: ['#fffaf0', '#ffd08f', '#d06a52'], gold: '#ffe27a', rail: '#ffe9d2', snow: 60 },
  { id: 'chapel', paint: chapel, tint: '#bcd4ff', accent: '#ffc865', edge: ['#ffc865', '#ffdf9e'], deep: '#0a1a45', tile: ['#ffffff', '#c3d6ff', '#5f82cc'], gold: '#ffd76b', rail: '#dfeaff', snow: 46 },
];

export class Scene {
  constructor(index, W, H, dpr, opts = {}) {
    this.def = SCENES[index]; this.W = W; this.H = H; this.u = W / 390;
    this.hy = H * (opts.horizon || HORIZON);
    this.bg = canvas(W * dpr, H * dpr);
    const c = this.bg.getContext('2d'); c.scale(dpr, dpr);
    const S = base(101 + index * 77); this.S = S;
    this.def.paint(c, W, H, this.hy, S);
    // Reihenfolge, in der die Lichter angehen: zufällig gemischt
    const r = rng(9 + index);
    this.lights = S.lights.map(l => ({ ...l, at: r(), ph: r() * TAU, on: 0 })).sort((a, b) => a.at - b.at);
    const n = opts.snow ?? this.def.snow;
    this.snow = Array.from({ length: n }, () => ({ x: r() * W, y: r() * H, z: 0.35 + r() * 0.9, p: r() * TAU }));
  }
  // level: 0..1 wie hell das Dorf ist, heat: 0..1 aktuelle Serie
  back(c, t, level, heat = 0, beat = 0, still = false) {
    const { W, hy, S, u } = this;
    c.globalAlpha = 1;
    c.drawImage(this.bg, 0, 0, this.W, this.H);
    c.globalCompositeOperation = 'lighter';
    if (this.def.id === 'cave') this.aurora(c, t, 0.35 + 0.65 * level + heat * 0.35);
    const lim = 0.12 + level * 0.92;
    for (const l of this.lights) {
      const goal = l.at < lim ? 1 : 0;
      l.on = still ? goal : l.on + (goal - l.on) * 0.06;
      if (l.on < 0.02) continue;
      const fl = 0.84 + 0.16 * Math.sin(t * (l.g ? 2.2 : 0.9) + l.ph) + beat * 0.12;
      if (l.k === 'win') { c.globalAlpha = l.on * 0.95; c.fillStyle = l.c; c.fillRect(l.x - l.w / 2, l.y - l.h / 2, l.w, l.h); stamp(c, l.c, l.x, l.y, l.r, l.on * 0.5 * fl); }
      else if (l.k === 'bulb') stamp(c, l.c, l.x, l.y, l.r, l.on * fl);
      else if (l.k === 'gem') stamp(c, l.c, l.x, l.y, l.r, l.on * 0.62 * fl);
      else stamp(c, l.c, l.x, l.y, l.r, l.on * 0.45 * fl);
    }
    if (S.treeStar) {
      const [x, y, r] = S.treeStar; stamp(c, '#ffdf8a', x, y, r * (4 + beat), 0.4 + 0.6 * level);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.fillStyle = '#ffe9a8'; starPath(c, x, y, r); c.fill();
    }
    if (S.comet) {
      // Der Stern über der Kapelle wächst mit dem Lied
      const x = W * 0.5, y = hy * 0.36, a = 0.35 + 0.65 * level, R = (34 + 40 * level + 5 * beat) * u;
      stamp(c, '#ffe6ae', x, y, R, a); c.globalAlpha = a * 0.8;
      for (const [w, h] of [[1.1, R * 1.25], [R * 0.8, 1.1]]) { const g = c.createRadialGradient(x, y, 0, x, y, Math.max(w, h)); g.addColorStop(0, 'rgba(255,248,220,1)'); g.addColorStop(1, 'rgba(255,230,170,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(x, y, w * u, h, 0, 0, TAU); c.fill(); }
    }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    if (S.skaters) for (const s of S.skaters) skater(c, s, t, W);
    if (S.smoke) for (const [x, y] of S.smoke) for (let i = 0; i < 5; i++) { const k = (t * 0.18 + i / 5) % 1; c.globalAlpha = 0.14 * Math.sin(k * Math.PI); c.fillStyle = '#ffe9e0'; c.beginPath(); c.arc(x + Math.sin(k * 4 + i) * 6 * u, y - k * 46 * u, (3 + k * 11) * u, 0, TAU); c.fill(); }
    c.globalAlpha = 1;
  }
  aurora(c, t, a) {
    const { W, hy, u } = this;
    const cols = ['60,255,190', '80,190,255', '170,110,255'];
    c.save(); c.beginPath(); c.rect(W * 0.17, hy * 0.2, W * 0.66, hy * 0.72); c.clip();
    for (let k = 0; k < 3; k++) {
      const step = 5 * u;
      for (let x = W * 0.14; x < W * 0.86; x += step) {
        const q = x / W, y = hy * (0.62 - k * 0.1) + Math.sin(q * 7 + t * 0.35 + k * 2) * 15 * u + Math.sin(q * 17 - t * 0.5 + k) * 6 * u;
        const h = (38 + 24 * Math.sin(q * 23 + t * 0.9 + k * 1.7) + 14 * Math.sin(q * 51 - t * 1.3)) * u, al = a * (0.16 + 0.1 * Math.sin(q * 31 + t * 1.1 + k)) * Math.min(1, (q - 0.14) * 9, (0.86 - q) * 9);
        if (al <= 0) continue;
        const g = c.createLinearGradient(0, y - h, 0, y + 7 * u); g.addColorStop(0, `rgba(${cols[(k + 1) % 3]},0)`); g.addColorStop(0.75, `rgba(${cols[k]},${al})`); g.addColorStop(1, `rgba(${cols[k]},0)`);
        c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x, y - h, step + 0.6, h + 7 * u);
      }
    }
    c.restore();
  }
  flakes(c, t, dt, wind = 0) {
    const { W, H, u } = this;
    c.fillStyle = '#ffffff';
    for (const s of this.snow) {
      s.y += dt * (22 + 48 * s.z) * u; s.x += dt * (Math.sin(t * 0.7 + s.p) * 12 + wind) * s.z * u;
      if (s.y > H + 4) { s.y = -4; s.x = Math.random() * W; }
      if (s.x > W + 4) s.x = -4; else if (s.x < -4) s.x = W + 4;
      c.globalAlpha = 0.3 + 0.5 * Math.min(1, s.z);
      c.beginPath(); c.arc(s.x, s.y, s.z * 1.7 * u, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
}
function skater(c, s, t, W) {
  const span = W + 60, x = ((((s.p + s.v * t) % span) + span) % span) - 30, dir = Math.sign(s.v), k = s.s, ph = Math.sin(t * 2.4 + s.p);
  c.save(); c.translate(x, s.y); c.scale(dir * k, k);
  c.globalAlpha = 0.22; c.fillStyle = '#102050'; c.beginPath(); c.ellipse(0, 0.6, 6, 1.1, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
  c.lineCap = 'round'; c.strokeStyle = '#231c3a'; c.lineWidth = 1.9;
  c.beginPath(); c.moveTo(0, -8); c.lineTo(1.5 + ph * 1.5, -4); c.lineTo(1 + ph * 2.6, 0); c.moveTo(0, -8); c.lineTo(-1.5 - ph * 2, -4); c.lineTo(-4 - ph * 3, -1); c.stroke();
  c.strokeStyle = s.c; c.lineWidth = 4.2; c.beginPath(); c.moveTo(0, -8.4); c.lineTo(1.7, -14); c.stroke();
  c.lineWidth = 1.6; c.beginPath(); c.moveTo(1.4, -13); c.lineTo(4.6 - ph * 2, -9.6); c.moveTo(1.4, -13); c.lineTo(-2.6 + ph * 2, -10); c.stroke();
  c.fillStyle = '#ffd9bd'; c.beginPath(); c.arc(2.7, -17.4, 2.1, 0, TAU); c.fill();
  c.fillStyle = s.c; c.beginPath(); c.arc(2.6, -18, 2.3, Math.PI, TAU); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(2.6, -20.5, 0.9, 0, TAU); c.fill();
  c.strokeStyle = '#fff'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(2, -15); c.quadraticCurveTo(-1.5, -14.6 + ph, -4.6, -15.4 + ph * 1.5); c.stroke();
  c.restore();
}

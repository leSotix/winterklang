// Das große Geschenk zum Draufdrücken und die vier Überraschungen darin (alle Motive selbst gezeichnet)
import { audio } from './audio.js';
import { drawPal } from './pals.js';
import { itemOf } from './kleidung.js';
import { save } from './store.js';
import { FX } from './fx.js';
import { Scene } from './scenes.js';
import { clamp, lerp, smooth, backOut, easeOut, TAU, hex, mixc, stamp, flake, starPath, canvas, rrect, rng, mountain, fir, hills, stars, ell } from './gfx.js';

export const WRAP = [
  { a: '#d23a55', b: '#8f1a3a', rib: '#ffe08a', rib2: '#d99a2e' },
  { a: '#4fb7da', b: '#1c5f9c', rib: '#f4f8ff', rib2: '#a9bfe6' },
  { a: '#2f8f74', b: '#0f4f4a', rib: '#ff8a7a', rib2: '#c9404a' },
  { a: '#5a63c9', b: '#2a2d7d', rib: '#ffd76b', rib2: '#cf9130' },
  { a: '#ff8fb0', b: '#b03a78', rib: '#fff4f8', rib2: '#e6b0cc' },
  { a: '#f0a63a', b: '#a8541c', rib: '#c9304c', rib2: '#7f1834' },
  { a: '#8a6be0', b: '#46289a', rib: '#9ff0e0', rib2: '#4aa89c' },
  { a: '#f4f7ff', b: '#a9bce6', rib: '#d23a55', rib2: '#8f1a3a' },
];
export const TAPS = 5;

// Paket, zentriert auf (0,0), Breite s. open: 0..1 Deckel, loose: 0..1 Schleife, light: 0..1 Leuchten
export function drawGift(c, s, i, { open = 0, loose = 0, light = 0 } = {}) {
  const w = WRAP[i % 8], bw = s * 0.86, bh = s * 0.66, top = -s * 0.2, r = s * 0.035;
  if (light > 0) { c.globalCompositeOperation = 'lighter'; stamp(c, '#ffd98a', 0, top, s * (0.6 + light * 0.75), light * 0.9); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  // Korpus
  const g = c.createLinearGradient(-bw / 2, 0, bw / 2, 0); g.addColorStop(0, mixc(w.a, '#ffffff', 0.14)); g.addColorStop(0.55, w.a); g.addColorStop(1, w.b);
  rrect(c, -bw / 2, top, bw, bh, [r * 0.4, r * 0.4, r * 1.6, r * 1.6]); c.fillStyle = g; c.fill();
  c.save(); c.clip(); c.globalAlpha = 0.17;
  for (let y = 0; y < 4; y++) for (let x = 0; x < 6; x++) { const q = s * 0.105, px = -bw / 2 + (x + (y % 2 ? 0.95 : 0.4)) * s * 0.165, py = top + s * 0.1 + y * s * 0.165; c.drawImage(flake('#ffffff', (x + y) % 3), px - q / 2, py - q / 2, q, q); }
  c.globalAlpha = 1; const sh = c.createLinearGradient(0, top, 0, top + s * 0.17); sh.addColorStop(0, 'rgba(10,6,40,.5)'); sh.addColorStop(1, 'rgba(10,6,40,0)'); c.fillStyle = sh; c.fillRect(-bw / 2, top, bw, s * 0.17);
  const bt = c.createLinearGradient(0, top + bh * 0.6, 0, top + bh); bt.addColorStop(0, 'rgba(10,6,40,0)'); bt.addColorStop(1, 'rgba(10,6,40,.35)'); c.fillStyle = bt; c.fillRect(-bw / 2, top, bw, bh); c.restore();
  const rw = s * 0.15, rg = c.createLinearGradient(-rw / 2, 0, rw / 2, 0); rg.addColorStop(0, w.rib2); rg.addColorStop(0.3, w.rib); rg.addColorStop(0.7, w.rib); rg.addColorStop(1, w.rib2);
  c.fillStyle = rg; c.fillRect(-rw / 2, top, rw, bh);
  // Licht aus dem Spalt
  if (light > 0) {
    c.globalCompositeOperation = 'lighter';
    // schmaler Lichtspalt, beim Öffnen eine weiche Lichtsäule
    const el = (w, h, y, al) => { c.save(); c.translate(0, y); c.scale(w / 100, h / 100); stamp(c, '#ffd98a', 0, 0, 100, al); c.restore(); };
    el(bw * 0.62, s * 0.075, top + s * 0.004, light);
    if (open > 0) { const q = Math.min(1, open * 1.8); el(bw * 0.56, s * (0.2 + open * 0.55), top, q); el(bw * 0.4, s * (0.3 + open * 0.8), top - s * 0.05, q); el(bw * 0.52, s * 0.16, top, q); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  // Deckel mit Schleife
  c.save(); c.translate(0, top); c.translate(open * s * 0.55, -open * s * 1.5 - light * s * 0.035 * (1 - open)); c.rotate(open * 1.1 + Math.sin(light * 9) * 0.012); c.globalAlpha = 1 - smooth((open - 0.55) / 0.45);
  const lw = s * 0.96, lh = s * 0.19, lg = c.createLinearGradient(-lw / 2, 0, lw / 2, 0); lg.addColorStop(0, mixc(w.a, '#ffffff', 0.26)); lg.addColorStop(0.5, mixc(w.a, '#ffffff', 0.08)); lg.addColorStop(1, mixc(w.a, w.b, 0.75));
  rrect(c, -lw / 2, -lh, lw, lh, r); c.fillStyle = lg; c.fill(); c.fillStyle = rg; c.fillRect(-rw / 2, -lh, rw, lh);
  // Schnee auf dem Deckel
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(-lw * 0.5, -lh * 0.9); c.quadraticCurveTo(-lw * 0.47, -lh * 1.24, -lw * 0.3, -lh * 1.2); c.quadraticCurveTo(0, -lh * 1.32, lw * 0.3, -lh * 1.2); c.quadraticCurveTo(lw * 0.47, -lh * 1.24, lw * 0.5, -lh * 0.9);
  for (let k = 9; k >= 0; k--) { const x1 = lerp(-lw / 2, lw / 2, k / 10), xm = x1 + lw / 20; c.quadraticCurveTo(xm, -lh * (0.9 - [0.5, 0.25, 0.42, 0.16, 0.36][k % 5]), x1, -lh * 0.92); } c.fill();
  // Schleife
  c.translate(0, -lh * 1.12); const ls = s * 0.25 * (1 - loose * 0.25);
  for (const d of [-1, 1]) {
    c.save(); c.scale(d, 1); c.rotate(loose * 0.45);
    c.fillStyle = w.rib2; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(ls * 0.5, ls * 0.1, ls * 0.95, ls * (0.55 + loose * 0.4)); c.lineTo(ls * 0.72, ls * (0.5 + loose * 0.35)); c.lineTo(ls * 0.62, ls * (0.78 + loose * 0.4)); c.quadraticCurveTo(ls * 0.3, ls * 0.3, 0, ls * 0.1); c.fill();
    const q = c.createLinearGradient(0, -ls * 0.6, ls, ls * 0.1); q.addColorStop(0, mixc(w.rib, '#ffffff', 0.35)); q.addColorStop(1, w.rib2); c.fillStyle = q;
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(ls * 0.25, -ls * 0.95, ls * 1.25, -ls * 0.95, ls * 1.05, -ls * 0.12); c.bezierCurveTo(ls * 0.98, ls * 0.22, ls * 0.4, ls * 0.14, 0, 0); c.fill();
    c.fillStyle = hex(w.rib2, 0.75); c.beginPath(); c.moveTo(ls * 0.12, -ls * 0.05); c.bezierCurveTo(ls * 0.4, -ls * 0.55, ls * 0.95, -ls * 0.55, ls * 0.85, -ls * 0.14); c.bezierCurveTo(ls * 0.78, ls * 0.06, ls * 0.4, ls * 0.06, ls * 0.12, -ls * 0.05); c.fill(); c.restore();
  }
  c.fillStyle = w.rib; rrect(c, -ls * 0.2, -ls * 0.24, ls * 0.4, ls * 0.38, ls * 0.12); c.fill();
  c.restore(); c.globalAlpha = 1;
}

/* ---------- Auspack-Szene auf der Hauptleinwand ---------- */
export class GiftShow {
  constructor(i, W, H, onOpen) { Object.assign(this, { i, W, H, onOpen }); this.fx = new FX(); this.t = 0; this.taps = 0; this.hitT = -9; this.size = 0.5; this.openT = -1; this.drop = 0; this.landed = false; this.u = Math.min(W / 390, H / 700); audio.tone(1400, { dur: 0.75, to: 300, gain: 0.08 }); }
  resize(W, H) { this.W = W; this.H = H; this.u = Math.min(W / 390, H / 700); }
  center() { return [this.W / 2, this.H * 0.53]; }
  tap(x, y) {
    if (!this.landed || this.openT >= 0) return;
    this.taps++; this.hitT = this.t; const [cx, cy] = this.center(), u = this.u, w = WRAP[this.i % 8];
    [0, 4, 7].forEach((d, k) => audio.bell(67 + [0, 2, 4, 7, 12][Math.min(4, this.taps - 1)] + d, k * 0.045, 0.24)); audio.jingle(2 + this.taps); audio.noise({ dur: 0.12, f: 1800, gain: 0.1 });
    this.fx.burst(x, y, u, ['#ffffff', w.rib, '#ffe9b0'], 14 + this.taps * 4, 1 + this.taps * 0.15); this.fx.ring(x, y, 70 * u, '#ffffff', 0.4, 1);
    if (this.taps >= TAPS) { this.openT = this.t; audio.fanfare(); audio.noise({ dur: 1.2, f: 600, to: 9000, gain: 0.16 }); setTimeout(() => { const cs = ['#ffd36b', '#ff7a6b', '#8fe0ff', '#ffffff', '#a6f0a0']; this.fx.confetti(cx, cy - 60 * u, u, cs, 150, 1.15); }, 380); setTimeout(() => this.onOpen(), 1150); }
  }
  update(dt) {
    this.t += dt; this.fx.step(dt);
    const goal = 0.5 + (this.taps / TAPS) * 0.4; this.size = lerp(this.size, goal, 1 - Math.exp(-dt * 9));
    if (!this.landed && this.t > 0.62) { this.landed = true; audio.tone(90, { dur: 0.25, gain: 0.5, to: 45 }); audio.jingle(4); const [x, y] = this.center(); for (let k = 0; k < 26; k++) this.fx.add({ k: 'spark', x: x + (Math.random() - 0.5) * this.W * 0.6, y: y + this.W * 0.2, vx: (Math.random() - 0.5) * 520 * this.u, vy: -Math.random() * 190 * this.u, drag: 2.5, life: 0.8, r: 20 * this.u, c: '#dff1ff' }); }
  }
  draw(c) {
    const { W, H, t, u } = this, [cx, cy] = this.center(), prog = this.taps / TAPS, op = this.openT >= 0 ? clamp((t - this.openT) / 0.75) : 0;
    c.globalAlpha = smooth(t * 2.2) * 0.78; c.fillStyle = '#070d2c'; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
    // Strahlenkranz wird mit jedem Tipp stärker
    const ra = smooth((t - 0.5) * 2) * (0.1 + prog * 0.32 + op * 0.5); c.save(); c.translate(cx, cy - 20 * u); c.rotate(t * 0.14); c.globalCompositeOperation = 'lighter';
    const R = H * 0.75, rg = c.createRadialGradient(0, 0, 0, 0, 0, R); rg.addColorStop(0, `rgba(255,222,140,${ra})`); rg.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = rg; for (let k = 0; k < 14; k++) { c.beginPath(); c.moveTo(0, 0); const a = (k / 14) * TAU, wd = 0.11 + 0.035 * Math.sin(k * 5); c.lineTo(Math.cos(a - wd) * R, Math.sin(a - wd) * R); c.lineTo(Math.cos(a + wd) * R, Math.sin(a + wd) * R); c.fill(); } c.restore();
    // Fall, Aufprall, Atmen, Wackeln
    const f = clamp(t / 0.62), y = this.landed ? 0 : -(1 - f * f) * H * 0.75, sq = this.landed ? Math.exp(-(t - 0.62) * 6) * Math.cos((t - 0.62) * 22) * 0.17 : -0.05;
    const h = t - this.hitT, wob = Math.exp(-h * 5) * Math.sin(h * 34) * 0.11, kick = Math.exp(-h * 9) * 0.1, idle = this.landed && this.openT < 0 ? Math.sin(t * 3.4) * 0.014 : 0;
    const s = W * this.size * (1 + idle + kick) * (1 + op * 0.12), jit = prog > 0.5 && !op ? Math.sin(t * 46) * prog * 1.6 * u : 0;
    c.save(); c.translate(cx + jit, cy + y); c.globalAlpha = 0.4 * f; c.fillStyle = '#02061a'; c.beginPath(); c.ellipse(0, s * 0.47 - y * 0.98, s * 0.5, s * 0.06, 0, 0, TAU); c.fill(); c.globalAlpha = 1;
    c.translate(0, s * 0.45); c.scale(1 + sq, 1 - sq); c.translate(0, -s * 0.45); c.rotate(wob); drawGift(c, s, this.i, { open: easeOut(op), loose: prog, light: clamp(prog * 0.75 + op) }); c.restore();
    this.fx.draw(c);
    if (op > 0) { const fl = clamp((t - this.openT - 0.55) / 0.5); if (fl > 0) { c.globalAlpha = smooth(fl); c.fillStyle = '#fff8e2'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; } }
  }
}

/* ---------- Motive der Überraschungen ---------- */
const cv = (w, h, f) => { const c = canvas(w * 2, h * 2), x = c.getContext('2d'); x.scale(2, 2); f(x, w, h); return c; };

// Zwei Welten, ein Riss, zwei Controller, deren Kabel ein Herz bilden
export function artTwoWorlds(w = 300, h = 300) {
  return cv(w, h, c => {
    const r = rng(5), cut = [[0.6, 0], [0.5, 0.17], [0.57, 0.3], [0.46, 0.48], [0.54, 0.63], [0.42, 0.8], [0.47, 1]].map(p => [p[0] * w, p[1] * h]);
    const half = side => { c.beginPath(); c.moveTo(side ? w : 0, 0); cut.forEach(p => c.lineTo(p[0], p[1])); c.lineTo(side ? w : 0, h); c.closePath(); c.clip(); };
    // Zukunft
    c.save(); half(0); let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a0a3a'); g.addColorStop(0.55, '#4b1f8a'); g.addColorStop(0.72, '#ff5fa8'); c.fillStyle = g; c.fillRect(0, 0, w, h);
    stars(c, w * 0.6, h * 0.5, 60, r); c.fillStyle = '#ffd1f0'; c.beginPath(); c.arc(w * 0.2, h * 0.24, 25, 0, TAU); c.fill(); c.strokeStyle = '#7ff3ff'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(w * 0.2, h * 0.24, 42, 9, -0.35, 0, TAU); c.stroke();
    for (let i = 0; i < 15; i++) { const x = i * 12 - 6, bh = 34 + r() * 95, bw = 9 + r() * 8; g = c.createLinearGradient(0, h * 0.7 - bh, 0, h * 0.7); g.addColorStop(0, '#1d1660'); g.addColorStop(1, '#7a2f9c'); c.fillStyle = g; c.fillRect(x, h * 0.7 - bh, bw, bh); for (let y = h * 0.7 - bh + 5; y < h * 0.7 - 4; y += 6) if (r() < 0.6) { c.fillStyle = r() < 0.5 ? '#6ff2ff' : '#ff9be0'; c.fillRect(x + 2 + r() * (bw - 5), y, 2.2, 2.2); } }
    c.fillStyle = '#170a45'; c.fillRect(0, h * 0.7, w, h); c.strokeStyle = '#4be6ff'; c.lineWidth = 1; for (let i = 0; i < 9; i++) { const y = h * 0.7 + Math.pow(i / 8, 1.8) * h * 0.3; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } for (let i = -8; i < 14; i++) { c.beginPath(); c.moveTo(w * 0.3 + i * 11, h * 0.7); c.lineTo(w * 0.3 + i * 52, h); c.stroke(); } c.globalAlpha = 1; c.restore();
    // Zauberwald
    c.save(); half(1); g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#2c7f8c'); g.addColorStop(0.5, '#ffd58a'); g.addColorStop(0.75, '#ff9d5c'); c.fillStyle = g; c.fillRect(0, 0, w, h); stamp(c, '#fff0b8', w * 0.8, h * 0.3, 90, 0.9); c.globalAlpha = 1;
    hills(c, r, w, h * 0.55, 13, h, '#5f9f7a', 5); hills(c, r, w, h * 0.66, 12, h, '#3a7d5f', 7); for (let i = 0; i < 9; i++) fir(c, r, w * (0.48 + i * 0.065), h * (0.66 + r() * 0.06), 28 + r() * 34, { dark: '#1f5a48', light: '#3f8d63', cover: 0 }); hills(c, r, w, h * 0.77, 8, h, '#1f5a4a', 6);
    for (const [x, y, s] of [[0.84, 0.86, 30], [0.67, 0.82, 18], [0.95, 0.8, 16]]) { const X = w * x, Y = h * y; c.fillStyle = '#ffeed2'; c.beginPath(); c.moveTo(X - s * 0.18, Y + s * 0.7); c.quadraticCurveTo(X - s * 0.08, Y, X - s * 0.14, Y - s * 0.1); c.lineTo(X + s * 0.14, Y - s * 0.1); c.quadraticCurveTo(X + s * 0.08, Y, X + s * 0.18, Y + s * 0.7); c.fill(); c.fillStyle = '#e0524a'; c.beginPath(); c.ellipse(X, Y, s * 0.62, s * 0.52, 0, Math.PI, TAU); c.fill(); c.fillStyle = '#fff4e0'; for (const [a, b, d] of [[-0.3, -0.17, 0.08], [0.02, -0.33, 0.1], [0.32, -0.15, 0.07]]) { c.beginPath(); c.arc(X + a * s, Y + b * s, d * s, 0, TAU); c.fill(); } }
    c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) stamp(c, '#ffe58a', w * (0.55 + r() * 0.45), h * (0.4 + r() * 0.55), 5 + r() * 7, 0.9); c.restore(); c.globalAlpha = 1;
    // Riss
    c.lineJoin = 'round'; for (const [lw, col] of [[13, 'rgba(255,255,255,.25)'], [5, '#ffffff']]) { c.strokeStyle = col; c.lineWidth = lw; c.beginPath(); cut.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.stroke(); }
    // Controller mit Herzkabel
    const cy = h * 0.76, L = w * 0.27, R = w * 0.73; for (const [lw, col] of [[8, 'rgba(10,8,50,.6)'], [4, '#ffffff']]) { c.lineWidth = lw; c.strokeStyle = col; c.lineCap = 'round'; c.beginPath(); c.moveTo(L, cy - 14); c.bezierCurveTo(L - 12, cy - 96, w * 0.45, h * 0.24, w / 2, h * 0.43); c.bezierCurveTo(w * 0.55, h * 0.24, R + 12, cy - 96, R, cy - 14); c.stroke(); }
    const pad = (x, a, col, dk) => { c.save(); c.translate(x, cy); c.rotate(a); c.fillStyle = dk; body(3); c.fillStyle = col; body(0); c.fillStyle = dk; for (const q of [-13, 13]) { c.beginPath(); c.arc(q, 5, 6.2, 0, TAU); c.fill(); } c.fillRect(-29, -8, 11, 3.6); c.fillRect(-25.3, -11.7, 3.6, 11); for (const [q, v] of [[23, -12], [23, -2], [18, -7], [28, -7]]) { c.beginPath(); c.arc(q, v, 2.3, 0, TAU); c.fill(); } c.restore();
      function body(o) { c.beginPath(); c.moveTo(-27, -19 + o); c.quadraticCurveTo(0, -14 + o, 27, -19 + o); c.bezierCurveTo(44, -16 + o, 52, 24 + o, 40, 27 + o); c.bezierCurveTo(31, 29 + o, 27, 14 + o, 17, 14 + o); c.lineTo(-17, 14 + o); c.bezierCurveTo(-27, 14 + o, -31, 29 + o, -40, 27 + o); c.bezierCurveTo(-52, 24 + o, -44, -16 + o, -27, -19 + o); c.fill(); } };
    pad(L, -0.12, '#ff6fb5', '#5a1c78'); pad(R, 0.12, '#ffc65c', '#7a4316');
  });
}
// Winterbühne: Vorhang, Nordlicht, Eiskristalle
export function artStage(w = 300, h = 210) {
  return cv(w, h, c => {
    const r = rng(12); let g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1746'); g.addColorStop(0.7, '#2d79b8'); g.addColorStop(1, '#a5e6f2'); c.fillStyle = g; c.fillRect(0, 0, w, h); stars(c, w, h * 0.7, 110, r);
    c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 2; k++) for (let x = 30; x < w - 30; x += 3) { const y = h * (0.42 - k * 0.1) + Math.sin(x * 0.035 + k * 2) * 13, l = 34 + 18 * Math.sin(x * 0.13 + k); g = c.createLinearGradient(0, y - l, 0, y + 5); g.addColorStop(0, 'rgba(140,120,255,0)'); g.addColorStop(0.8, k ? 'rgba(150,120,255,.3)' : 'rgba(90,255,210,.32)'); g.addColorStop(1, 'rgba(90,255,210,0)'); c.fillStyle = g; c.fillRect(x, y - l, 3.4, l + 5); } c.globalCompositeOperation = 'source-over';
    const m = { lit: '#d9f3ff', shade: '#3a73b4', rock: '#2a5a9a', haze: '#8fd0e8' }; for (const [x, mw, mh] of [[0.25, 130, 62], [0.75, 140, 74], [0.5, 120, 48]]) mountain(c, r, w * x, h * 0.86, mw, mh, m);
    hills(c, r, w, h * 0.84, 3, h, '#e9f8ff', 5);
    stamp(c, '#c9f3ff', w / 2, h * 0.42, 88, 0.75); c.globalAlpha = 1; c.drawImage(flake('#ffffff', 1), w / 2 - 47, h * 0.42 - 47, 94, 94);
    // Vorhang
    for (const d of [-1, 1]) { c.save(); if (d > 0) { c.translate(w, 0); c.scale(-1, 1); } for (let i = 0; i < 6; i++) { const x0 = i * 11, x1 = x0 + 13, q = 1 - i * 0.05; g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, '#5a1038'); g.addColorStop(0.5, '#c42f56'); g.addColorStop(1, '#6d1540'); c.fillStyle = g; c.beginPath(); c.moveTo(x0 * 1.35, 0); c.lineTo(x1 * 1.35, 0); c.bezierCurveTo(x1 * 1.3, h * 0.4, x1 * 0.62, h * 0.55 * q, x1 * 0.5, h * 0.66); c.bezierCurveTo(x1 * 0.62, h * 0.8, x1 * 0.8, h * 0.9, x1 * 0.85, h); c.lineTo(x0 * 0.85, h); c.bezierCurveTo(x0 * 0.8, h * 0.9, x0 * 0.62, h * 0.8, x0 * 0.5, h * 0.66); c.bezierCurveTo(x0 * 0.62, h * 0.55, x0 * 1.3, h * 0.4, x0 * 1.35, 0); c.fill(); } c.fillStyle = '#ffd36b'; rrect(c, -2, h * 0.63, 37, 7, 3); c.fill(); c.restore(); }
    for (let i = 0; i < 7; i++) { const x = (i * w) / 7, ww = w / 7; g = c.createLinearGradient(0, 0, 0, 30); g.addColorStop(0, '#6d1540'); g.addColorStop(1, '#cf3a60'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 0); c.lineTo(x + ww, 0); c.lineTo(x + ww, 13); c.quadraticCurveTo(x + ww / 2, 39, x, 13); c.fill(); c.strokeStyle = '#ffd36b'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, 13); c.quadraticCurveTo(x + ww / 2, 39, x + ww, 13); c.stroke(); }
  });
}
export function artGift(i, s = 64, opt) { return cv(s, s, c => { c.translate(s / 2, s * 0.58); drawGift(c, s * 0.88, i, opt); }); }

/* ---------- Schneekugel zum Schütteln ---------- */
export class Globe {
  constructor(el) {
    this.el = el; const d = Math.min(2, devicePixelRatio || 1); this.S = 300; el.width = 300 * d; el.height = 340 * d; this.d = d; this.c = el.getContext('2d'); this.scene = new Scene(0, 300, 330, 2, { horizon: 0.6, snow: 0 });
    this.p = Array.from({ length: 170 }, () => ({ x: (Math.random() - 0.5) * 220, y: 60 + Math.random() * 40, vx: 0, vy: 0, r: 0.8 + Math.random() * 1.9 })); this.last = null; this.sh = 0; this.run = true;
    const kick = e => { const q = [e.clientX, e.clientY]; if (this.last) this.shake((q[0] - this.last[0]) * 5, (q[1] - this.last[1]) * 5); this.last = q; };
    el.addEventListener('pointerdown', e => { this.last = [e.clientX, e.clientY]; this.shake((Math.random() - 0.5) * 380, -420); audio.jingle(4); el.setPointerCapture(e.pointerId); }); el.addEventListener('pointermove', e => this.last && kick(e)); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => (this.last = null));
    this.shake(120, -420); let t0 = performance.now(); const loop = t => { if (!this.run) return; const dt = Math.min(0.04, (t - t0) / 1000); t0 = t; this.step(dt); this.draw(t / 1000); requestAnimationFrame(loop); }; requestAnimationFrame(loop);
  }
  shake(x, y) { this.sh = 1; for (const p of this.p) { p.vx += x * (0.4 + Math.random() * 0.9) + (Math.random() - 0.5) * 180; p.vy += y * (0.3 + Math.random()) ; } }
  step(dt) { this.sh *= Math.exp(-dt * 3); for (const p of this.p) { p.vy += 46 * dt; const k = Math.exp(-dt * 1.7); p.vx *= k; p.vy *= k; p.x += (p.vx + Math.sin(p.y * 0.05 + p.r * 9) * 6) * dt; p.y += p.vy * dt; const R = 124, l = Math.hypot(p.x, p.y); if (l > R) { p.x *= R / l; p.y *= R / l; p.vx *= -0.3; p.vy *= -0.2; } if (p.y > 84 + Math.sin(p.x * 0.04) * 4) { p.y = 84 + Math.sin(p.x * 0.04) * 4; p.vx = 0; p.vy = Math.min(0, p.vy); } } }
  draw(t) {
    const c = this.c; c.setTransform(this.d, 0, 0, this.d, 0, 0); c.clearRect(0, 0, 300, 340); c.save(); c.translate(150 + Math.sin(t * 40) * this.sh * 3, 142); c.save(); c.beginPath(); c.arc(0, 0, 130, 0, TAU); c.clip(); c.save(); c.translate(-150, -150); this.scene.back(c, t, 1, 0, 0); c.restore();
    c.globalAlpha = 1; c.fillStyle = '#f4faff'; c.beginPath(); c.moveTo(-140, 88); c.quadraticCurveTo(-40, 74, 20, 86); c.quadraticCurveTo(90, 96, 140, 82); c.lineTo(140, 140); c.lineTo(-140, 140); c.fill(); c.fillStyle = '#ffffff'; for (const p of this.p) { c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    sphere(c, 130); c.restore();
    const g = c.createLinearGradient(-100, 0, 100, 0); g.addColorStop(0, '#7a4326'); g.addColorStop(0.35, '#c98a4f'); g.addColorStop(1, '#4d2618'); c.fillStyle = g; c.beginPath(); c.moveTo(-80, 112); c.lineTo(80, 112); c.lineTo(103, 176); c.quadraticCurveTo(0, 194, -103, 176); c.fill(); c.fillStyle = '#ffd36b'; c.beginPath(); c.moveTo(-85, 122); c.quadraticCurveTo(0, 138, 85, 122); c.lineTo(88, 130); c.quadraticCurveTo(0, 147, -88, 130); c.fill(); c.restore();
  }
}
/* ---------- Modenschau: ein Kleidungsstück wird vorgeführt ---------- */
export class Modenschau {
  constructor(el, id) {
    const d = Math.min(2, devicePixelRatio || 1), c = el.getContext('2d'), W = 300, H = 250, back = artStage(W, H), it = itemOf(id), who = save.met.map((m, i) => (m ? i : -1)).filter(i => i >= 0); if (!who.length) who.push(0);
    el.width = W * d; el.height = H * d; this.run = true; const fx = new FX(); let t0 = performance.now(), T = 0, last = -1;
    el.addEventListener('pointerdown', () => { T = (Math.floor(T / 2.6) + 1) * 2.6; audio.jingle(3); });
    const loop = now => {
      if (!this.run) return; requestAnimationFrame(loop); const dt = Math.min(0.05, (now - t0) / 1000); t0 = now; T += dt; const n = Math.floor(T / 2.6), f = (T % 2.6) / 2.6, i = who[n % who.length], y = H * 0.93;
      if (n !== last) { last = n; fx.burst(W / 2, y - 60, 0.7, ['#ffe27a', '#ffffff', '#ff9db3'], 26, 1.1); }
      c.setTransform(d, 0, 0, d, 0, 0); c.drawImage(back, 0, 0, W, H); c.globalCompositeOperation = 'lighter'; stamp(c, '#ffe9b8', W / 2, y - 60, 120, 0.7); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
      ell(c, W / 2, y, 72, 12, '#ffffff'); drawPal(c, i, W / 2, y, 132, { t: T, hop: f < 0.16 ? Math.sin((f / 0.16) * Math.PI) * 0.6 : 0, happy: f > 0.5 && f < 0.85, wave: true, dir: Math.sin(T * 1.2) > 0 ? 1 : -1, wear: { [it.slot]: id } }); fx.step(dt); fx.draw(c);
    }; requestAnimationFrame(loop);
  }
}
// Glaskugel-Schattierung (auch für die Christbaumkugeln im Menü)
export function sphere(c, R) {
  let g = c.createRadialGradient(-R * 0.25, -R * 0.3, R * 0.3, 0, 0, R); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.72, 'rgba(10,20,70,.05)'); g.addColorStop(0.93, 'rgba(6,12,50,.5)'); g.addColorStop(1, 'rgba(170,215,255,.6)'); c.fillStyle = g; c.beginPath(); c.arc(0, 0, R, 0, TAU); c.fill();
  c.save(); c.rotate(-0.62); g = c.createLinearGradient(0, -R * 0.92, 0, -R * 0.5); g.addColorStop(0, 'rgba(255,255,255,.75)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(0, -R * 0.72, R * 0.42, R * 0.17, 0, 0, TAU); c.fill(); c.restore();
  c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = R * 0.035; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, R * 0.89, 0.35, 1.25); c.stroke();
}

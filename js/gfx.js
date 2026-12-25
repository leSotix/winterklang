// Zeichenhelfer: Sprites, Berge, Tannen, Häuser, Schnee
import { rng } from './synth.js';
export { rng };
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = t => { t = clamp(t); return t * t * (3 - 2 * t); };
export const easeOut = t => 1 - Math.pow(1 - clamp(t), 3);
export const backOut = t => { t = clamp(t) - 1; return 1 + 2.7 * t * t * t + 1.7 * t * t; };
export const TAU = Math.PI * 2;

export function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h));
  return c;
}
export function hex(c, a = 1) {
  const n = parseInt(c.slice(1), 16);
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
}
export function mixc(a, b, t) {
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const f = s => Math.round(lerp((x >> s) & 255, (y >> s) & 255, t));
  return '#' + ((1 << 24) | (f(16) << 16) | (f(8) << 8) | f(0)).toString(16).slice(1);
}

/* ---------- Leucht-Sprites (einmal gemalt, oft gestempelt) ---------- */
const glows = new Map();
export function glow(color) {
  let g = glows.get(color);
  if (g) return g;
  g = canvas(128, 128);
  const c = g.getContext('2d'), r = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, hex(mixc(color, '#ffffff', 0.75), 1));
  r.addColorStop(0.09, hex(mixc(color, '#ffffff', 0.4), 0.85));
  r.addColorStop(0.24, hex(color, 0.35));
  r.addColorStop(0.55, hex(color, 0.09));
  r.addColorStop(1, hex(color, 0));
  c.fillStyle = r; c.fillRect(0, 0, 128, 128);
  glows.set(color, g);
  return g;
}
export function stamp(ctx, color, x, y, r, a = 1) {
  if (a <= 0.004) return;
  ctx.globalAlpha = Math.min(1, a);
  ctx.drawImage(glow(color), x - r, y - r, r * 2, r * 2);
}
const flakes = new Map();
export function flake(color = '#ffffff', kind = 0) {
  const key = color + kind;
  let g = flakes.get(key);
  if (g) return g;
  g = canvas(128, 128);
  const c = g.getContext('2d');
  c.translate(64, 64); c.strokeStyle = color; c.lineCap = 'round'; c.lineJoin = 'round';
  for (let i = 0; i < 6; i++) {
    c.save(); c.rotate((i * TAU) / 6);
    c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -54); c.stroke();
    c.lineWidth = 4.5; c.beginPath();
    const br = kind === 0 ? [[-20, 11], [-36, 13]] : kind === 1 ? [[-15, 9], [-28, 15], [-43, 8]] : [[-30, 18]];
    for (const [y, l] of br) { c.moveTo(-l, y - l * 0.8); c.lineTo(0, y); c.lineTo(l, y - l * 0.8); }
    c.stroke();
    if (kind === 2) { c.beginPath(); c.moveTo(-9, -15); c.lineTo(9, -15); c.stroke(); }
    c.restore();
  }
  flakes.set(key, g);
  return g;
}
export function starPath(c, x, y, r, inner = 0.46, rot = -Math.PI / 2, n = 5) {
  c.beginPath();
  for (let i = 0; i < n * 2; i++) {
    const a = rot + (i * Math.PI) / n, q = i & 1 ? r * inner : r;
    c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  c.closePath();
}
export function rrect(c, x, y, w, h, r) {
  c.beginPath();
  if (c.roundRect) c.roundRect(x, y, w, h, r);
  else { if (Array.isArray(r)) r = r[2]; r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
}

/* ---------- Landschaft ---------- */
export function sky(c, W, H, stops) {
  const g = c.createLinearGradient(0, 0, 0, H);
  for (const [p, col] of stops) g.addColorStop(p, col);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
}
export function stars(c, W, H, n, r, color = '#ffffff', max = 1) {
  for (let i = 0; i < n; i++) {
    const x = r() * W, y = Math.pow(r(), 1.3) * H, s = r();
    c.globalAlpha = (0.25 + 0.75 * r()) * (1 - y / H) * max;
    c.fillStyle = color;
    c.beginPath(); c.arc(x, y, 0.35 + s * s * 1.1, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
}
function jag(r, x0, y0, x1, y1, n, amp) {
  const p = [[x0, y0]];
  for (let i = 1; i < n; i++) { const t = i / n; p.push([lerp(x0, x1, t) + (r() - 0.5) * amp, lerp(y0, y1, t) + (r() - 0.5) * amp]); }
  p.push([x1, y1]);
  return p;
}
// Facettierter Berg: beleuchtete Flanke, Schattenflanke, Schneerinnen
export function mountain(c, r, x, base, w, h, { lit, shade, rock, haze }) {
  const top = base - h, l = jag(r, x - w * (0.5 + r() * 0.08), base, x, top, 9, h * 0.07), ri = jag(r, x, top, x + w * (0.5 + r() * 0.08), base, 9, h * 0.07);
  const spine = [[x, top]];
  let sx = x;
  for (let i = 1; i <= 8; i++) { sx += (r() - 0.42) * w * 0.075; spine.push([sx, lerp(top, base, i / 8)]); }
  const poly = (pts, f) => { c.beginPath(); pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](p[0], p[1])); c.closePath(); c.fillStyle = f; c.fill(); };
  const grad = (a, b) => { const g = c.createLinearGradient(0, top, 0, base); g.addColorStop(0, a); g.addColorStop(0.45, mixc(a, b, 0.25)); g.addColorStop(1, b); return g; };
  poly([...l, ...[...spine].reverse()], grad(lit, haze));
  poly([...ri, ...[...spine].reverse()], grad(shade, haze));
  // Nebengrate
  for (let i = 0; i < 9; i++) {
    const t = 0.12 + r() * 0.6, left = r() < 0.5, hw = w * 0.5 * t;
    const px = x + (left ? -1 : 1) * hw * r() * 0.85, py = lerp(top, base, t), len = h * (0.1 + r() * 0.24), wd = w * (0.02 + r() * 0.035);
    c.globalAlpha = 0.5 * (1 - t);
    poly([[px, py], [px + wd * (left ? -1.6 : 0.5), py + len * 0.6], [px + wd * (left ? -0.6 : 1.3), py + len], [px + wd * 0.4, py + len * 0.5]], left ? shade : lit);
    c.globalAlpha = 0.6 * (1 - t);
    poly([[px + wd, py + len * 0.2], [px + wd * 1.5, py + len * 0.7], [px + wd * 0.8, py + len * 0.65]], rock);
  }
  c.globalAlpha = 1;
}
export function hills(c, r, W, y, amp, base, fill, rough = 5) {
  c.beginPath(); c.moveTo(0, base);
  const a = r() * 9, b = r() * 9;
  for (let x = 0; x <= W; x += 3) c.lineTo(x, y + Math.sin((x / W) * rough + a) * amp + Math.sin((x / W) * rough * 2.7 + b) * amp * 0.4);
  c.lineTo(W, base); c.closePath(); c.fillStyle = fill; c.fill();
}
export function fir(c, r, x, y, h, { dark = '#0d2b33', snow = '#cfe6f5', light = '#1b4650', cover = 0.8 } = {}) {
  const w = h * (0.4 + r() * 0.07), tiers = Math.max(3, Math.min(8, Math.round(h / 11)));
  c.fillStyle = '#1b1420'; c.fillRect(x - h * 0.018, y - h * 0.1, h * 0.036, h * 0.1);
  for (let i = tiers - 1; i >= 0; i--) {
    const t0 = i / tiers, yt = y - h + h * 0.9 * t0 * 0.92, yb = y - h + h * 0.9 * ((i + 1.45) / (tiers + 0.45)), hw = (w / 2) * Math.pow((i + 1) / tiers, 0.85);
    const teeth = h > 40 ? 7 : 4;
    const edge = [];
    for (let k = 0; k <= teeth; k++) { const u = k / teeth; edge.push([x - hw + 2 * hw * u, yb - (k % 2 ? hw * 0.16 : 0) - Math.abs(u - 0.5) * hw * -0.1 + (r() - 0.5) * hw * 0.08]); }
    c.beginPath(); c.moveTo(x, yt); edge.slice().reverse().forEach(p => c.lineTo(p[0], p[1])); c.closePath();
    c.fillStyle = dark; c.fill();
    c.beginPath(); c.moveTo(x, yt); c.lineTo(x - hw, yb); c.lineTo(x - hw * 0.25, yb - hw * 0.12); c.closePath(); c.fillStyle = light; c.globalAlpha = 0.55; c.fill(); c.globalAlpha = 1;
    if (cover) {
      const sy = lerp(yt, yb, 0.62), sw = hw * 0.74;
      c.beginPath(); c.moveTo(x, yt - h * 0.006);
      c.quadraticCurveTo(x - sw * 0.35, lerp(yt, sy, 0.5), x - sw, sy);
      const bumps = h > 40 ? 5 : 3;
      for (let k = 0; k < bumps; k++) { const xa = x - sw + (2 * sw * k) / bumps, xb = x - sw + (2 * sw * (k + 1)) / bumps; c.quadraticCurveTo((xa + xb) / 2, sy + (k % 2 ? -1 : 1) * hw * 0.17 * cover, xb, sy + (r() - 0.5) * hw * 0.05); }
      c.quadraticCurveTo(x + sw * 0.35, lerp(yt, sy, 0.5), x, yt - h * 0.006);
      c.fillStyle = snow; c.globalAlpha = cover; c.fill(); c.globalAlpha = 1;
    }
  }
}
export function snowRoof(c, x, y, w, h, over, snow, shade) {
  // Satteldach von vorn mit dicker Schneehaube
  c.beginPath(); c.moveTo(x - w / 2 - over, y); c.lineTo(x, y - h); c.lineTo(x + w / 2 + over, y);
  const th = Math.max(1.6, w * 0.085);
  c.lineTo(x + w / 2 + over * 0.7, y + th * 0.6); c.lineTo(x, y - h + th * 1.5); c.lineTo(x - w / 2 - over * 0.7, y + th * 0.6); c.closePath();
  c.fillStyle = shade; c.fill();
  c.beginPath(); c.moveTo(x - w / 2 - over * 1.15, y + th * 0.1); c.quadraticCurveTo(x - w * 0.2, y - h * 0.72 - th, x, y - h - th); c.quadraticCurveTo(x + w * 0.2, y - h * 0.72 - th, x + w / 2 + over * 1.15, y + th * 0.1);
  c.lineTo(x, y - h + th * 0.35); c.closePath(); c.fillStyle = snow; c.fill();
}
export function chalet(c, r, S, x, y, w, { wall = '#4a3341', wood = '#2f1f2c', snow = '#dcecf8', shade = '#8fb0cf', floors = 2, lamp = '#ffc865' } = {}) {
  const fh = w * 0.3, h = fh * floors, roof = w * 0.34;
  c.fillStyle = wall; c.fillRect(x - w / 2, y - h, w, h);
  c.fillStyle = wood; c.fillRect(x - w / 2, y - h, w, fh * (floors - 1));
  c.beginPath(); c.moveTo(x - w / 2, y - h); c.lineTo(x, y - h - roof); c.lineTo(x + w / 2, y - h); c.closePath(); c.fill();
  c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(x + w * 0.2, y - h, w * 0.3, h);
  // Balkon
  c.fillStyle = mixc(wood, '#c08a5a', 0.3); if (floors > 1) c.fillRect(x - w * 0.54, y - fh * 1.08, w * 1.08, w * 0.035);
  const cols = Math.max(2, Math.round(w / 11));
  for (let f = 0; f < floors; f++) for (let k = 0; k < cols; k++) {
    const ww = (w / cols) * 0.42, wx = x - w / 2 + (w * (k + 0.5)) / cols, wy = y - fh * (f + 0.58);
    c.fillStyle = '#1a1428'; c.fillRect(wx - ww / 2, wy - ww * 0.62, ww, ww * 1.24);
    S.lights.push({ k: 'win', x: wx, y: wy, w: ww, h: ww * 1.24, r: ww * 3.4, c: lamp });
  }
  if (w > 18) S.lights.push({ k: 'win', x, y: y - h - roof * 0.3, w: w * 0.1, h: w * 0.12, r: w * 0.4, c: lamp });
  snowRoof(c, x, y - h, w, roof, w * 0.11, snow, shade);
}
// Lichterkette zwischen zwei Punkten
export function garland(c, S, x0, y0, x1, y1, sag, n, cols, r = 5, wire = 'rgba(10,14,30,.75)') {
  c.strokeStyle = wire; c.lineWidth = 0.9; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, (y0 + y1) / 2 + sag * 2, x1, y1); c.stroke();
  for (let i = 0; i <= n; i++) {
    const t = i / n, u = 1 - t, x = u * u * x0 + 2 * u * t * ((x0 + x1) / 2) + t * t * x1, y = u * u * y0 + 2 * u * t * ((y0 + y1) / 2 + sag * 2) + t * t * y1;
    S.lights.push({ k: 'bulb', x, y: y + 1.4, r, c: cols[i % cols.length], g: 1 });
  }
}
export function drift(c, r, W, y, H, amp, top, bot) {
  const g = c.createLinearGradient(0, y - amp, 0, H); g.addColorStop(0, top); g.addColorStop(1, bot);
  hills(c, r, W, y, amp, H, g, 4);
}
// weicher Schneefleck
export function patch(c, x, y, rx, ry, col, a) {
  c.save(); c.translate(x, y); c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, hex(col, a)); g.addColorStop(0.55, hex(col, a * 0.6)); g.addColorStop(1, hex(col, 0));
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
}
export function iceSurface(c, r, W, H, hy, u, col) {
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
export function crystal(c, x, y, h, a, col) {
  c.save(); c.translate(x, y); c.rotate(a);
  const w = h * 0.17;
  const p = (pts, f) => { c.beginPath(); pts.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](q[0], q[1])); c.closePath(); c.fillStyle = f; c.fill(); };
  const g = (k1, k2) => { const q = c.createLinearGradient(0, -h, 0, 0); q.addColorStop(0, mixc(col, '#ffffff', k1)); q.addColorStop(1, mixc(col, '#0a2560', k2)); return q; };
  p([[-w, 0], [-w, -h * 0.78], [0, -h], [-w * 0.1, -h * 0.7], [-w * 0.1, 0]], g(0.55, 0.5));
  p([[w, 0], [w, -h * 0.72], [0, -h], [-w * 0.1, -h * 0.7], [-w * 0.1, 0]], g(0.1, 0.78));
  c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = Math.max(0.5, h * 0.014); c.beginPath(); c.moveTo(-w * 0.1, 0); c.lineTo(-w * 0.1, -h * 0.7); c.lineTo(0, -h); c.moveTo(-w, -h * 0.78); c.lineTo(-w * 0.1, -h * 0.7); c.lineTo(w, -h * 0.72); c.stroke();
  c.restore();
}
export function heartPath(c, x, y, r) { c.beginPath(); c.moveTo(x, y + r); c.bezierCurveTo(x - r * 1.9, y - r * 0.3, x - r * 0.8, y - r * 1.5, x, y - r * 0.5); c.bezierCurveTo(x + r * 0.8, y - r * 1.5, x + r * 1.9, y - r * 0.3, x, y + r); }
export const ell = (c, x, y, a, b, f, r = 0) => { c.fillStyle = f; c.beginPath(); c.ellipse(x, y, a, b, r, 0, TAU); c.fill(); };

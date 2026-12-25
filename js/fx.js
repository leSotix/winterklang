// Partikel: Funken, Eissplitter, Ringe, Flocken, Konfetti
import { stamp, flake, starPath, heartPath, TAU, clamp } from './gfx.js';
const MAX = 420;
export class FX {
  constructor() { this.p = []; }
  clear() { this.p.length = 0; }
  add(o) { if (this.p.length < MAX) this.p.push(Object.assign({ vx: 0, vy: 0, g: 0, drag: 0, life: 1, t: 0, r: 4, rot: 0, vr: 0, c: '#ffffff', k: 'spark' }, o)); }
  burst(x, y, u, cols, n = 14, pow = 1) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, v = (60 + Math.random() * 250) * u * pow;
      if (i % 2) this.add({ k: 'shard', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 150 * u * pow, g: 780 * u, life: 0.45 + Math.random() * 0.35, r: (3 + Math.random() * 6) * u, vr: (Math.random() - 0.5) * 16, c: cols[i % cols.length] });
      else this.add({ k: 'spark', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.6 - 60 * u, drag: 2.4, life: 0.4 + Math.random() * 0.5, r: (7 + Math.random() * 10) * u, c: cols[(i >> 1) % cols.length] });
    }
  }
  ring(x, y, r, c, life = 0.42, flat = 0.45) { this.add({ k: 'ring', x, y, r, c, life, flat }); }
  fly(x, y, tx, ty, c, r, done) { this.add({ k: 'fly', x, y, x0: x, y0: y, tx, ty, c, r, life: 0.55 + Math.random() * 0.15, done, bend: (Math.random() - 0.5) * 160 }); }
  confetti(x, y, u, cols, n, pow = 1) {
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.9, v = (260 + Math.random() * 620) * u * pow;
      const kind = ['paper', 'flake', 'spark', 'star'][i % 4];
      this.add({ k: kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, g: 470 * u, drag: 1.1, life: 1.8 + Math.random() * 1.6, r: (kind === 'spark' ? 11 : 5 + Math.random() * 6) * u, rot: Math.random() * TAU, vr: (Math.random() - 0.5) * 9, c: cols[i % cols.length] });
    }
  }
  step(dt) {
    let w = 0;
    for (const q of this.p) {
      q.t += dt;
      if (q.t >= q.life) { if (q.done) q.done(); continue; }
      if (q.k === 'fly') { const e = q.t / q.life, s = e * e * (3 - 2 * e); q.x = q.x0 + (q.tx - q.x0) * s + Math.sin(e * Math.PI) * q.bend; q.y = q.y0 + (q.ty - q.y0) * s; }
      else { q.vy += q.g * dt; if (q.drag) { const d = Math.exp(-q.drag * dt); q.vx *= d; q.vy *= d; } q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; }
      this.p[w++] = q;
    }
    this.p.length = w;
  }
  draw(c) {
    c.globalCompositeOperation = 'lighter';
    for (const q of this.p) {
      const a = 1 - q.t / q.life;
      if (q.k === 'spark') stamp(c, q.c, q.x, q.y, q.r * (0.5 + 0.5 * a), a);
      else if (q.k === 'fly') { stamp(c, q.c, q.x, q.y, q.r, 0.95); stamp(c, q.c, q.x - (q.x - q.x0) * 0.06, q.y - (q.y - q.y0) * 0.06, q.r * 0.7, 0.4); }
      else if (q.k === 'ring') { const e = 1 - a * a; c.globalAlpha = a; c.strokeStyle = q.c; c.lineWidth = 3.5 * a + 0.5; c.beginPath(); c.ellipse(q.x, q.y, q.r * (0.4 + e), q.r * (0.4 + e) * q.flat, 0, 0, TAU); c.stroke(); }
    }
    c.globalCompositeOperation = 'source-over';
    for (const q of this.p) {
      const a = clamp((1 - q.t / q.life) * 2.2);
      if (q.k === 'shard') { c.globalAlpha = a * 0.9; c.fillStyle = q.c; const s = q.r, x = Math.cos(q.rot) * s, y = Math.sin(q.rot) * s; c.beginPath(); c.moveTo(q.x + x, q.y + y); c.lineTo(q.x - y * 0.6, q.y + x * 0.6); c.lineTo(q.x - x * 0.7, q.y - y * 0.7); c.fill(); }
      else if (q.k === 'paper') { c.globalAlpha = a; c.fillStyle = q.c; c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.scale(1, Math.cos(q.rot * 2.3)); c.fillRect(-q.r, -q.r * 0.55, q.r * 2, q.r * 1.1); c.restore(); }
      else if (q.k === 'flake') { c.globalAlpha = a; c.save(); c.translate(q.x, q.y); c.rotate(q.rot); c.drawImage(flake('#ffffff', 1), -q.r * 1.3, -q.r * 1.3, q.r * 2.6, q.r * 2.6); c.restore(); }
      else if (q.k === 'heart') { c.globalAlpha = a; c.fillStyle = q.c; heartPath(c, q.x, q.y, q.r); c.fill(); }
      else if (q.k === 'star') { c.globalAlpha = a; c.fillStyle = q.c; starPath(c, q.x, q.y, q.r * 1.1, 0.46, q.rot); c.fill(); }
    }
    c.globalAlpha = 1;
  }
}

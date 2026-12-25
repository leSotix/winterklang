// Versteckte Begleiter: Nach jedem Level kommt einer dazu und läuft ab dann mit
import { audio } from './audio.js';
import { FX } from './fx.js';
import { save } from './store.js';
import { drawItem } from './kleidung.js';
import { level, hungry, drawFood, FAV } from './tiere.js';
import { clamp, lerp, smooth, backOut, TAU, rrect, stamp, ell } from './gfx.js';

export const PALS = [
  { name: 'Häschen', hello: 'Hoppla! Ein Häschen folgt dir jetzt.' },
  { name: 'Füchschen', hello: 'Tapp, tapp … ein Füchschen läuft dir nach.' },
  { name: 'Energydose', hello: 'Zisch! Eine Dose Elch Energy will auch mit.' },
  { name: 'Eisbärchen', hello: 'Alle zusammen! Das Eisbärchen bleibt bei euch.' },
];

/* ---------- Zeichnen: Ursprung zwischen den Füßen, etwa 100 Einheiten hoch ---------- */
function fluff(c, x, y, a, b, n, col, shade) {
  for (const [d, f] of [[2.5, shade], [0, col]]) { c.fillStyle = f; c.beginPath(); for (let i = 0; i < n; i++) { const w = (i / n) * TAU, q = ((a + b) / n) * 1.75; const X = x + Math.cos(w) * (a - q * 0.35), Y = y + d + Math.sin(w) * (b - q * 0.35); c.moveTo(X + q, Y); c.arc(X, Y, q, 0, TAU); } c.fill(); ell(c, x, y + d, a, b, f); }
}
function face(c, x, y, gap, r, o) {
  const ink = '#2b1c33';
  for (const s of [-1, 1]) {
    const X = x + s * gap;
    if (o.sad) { // große feuchte Augen, Kummerfalten, Tränen
      ell(c, X, y + r * 0.2, r * 1.15, r * 1.3, ink); ell(c, X + r * 0.3, y - r * 0.3, r * 0.5, r * 0.5, '#fff'); ell(c, X - r * 0.35, y + r * 0.75 + Math.sin(o.t * 9) * 0.3, r * 0.35, r * 0.25, '#bfe6ff');
      c.strokeStyle = ink; c.lineWidth = r * 0.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x + s * gap * 0.5, y - r * 2.7); c.lineTo(x + s * gap * 1.4, y - r * 1.9); c.stroke();
      const f = (o.t * 1.1 + (s > 0 ? 0.5 : 0)) % 1; c.globalAlpha = Math.min(1, (1 - f) * 2.5); ell(c, X + s * r * 0.7, y + r * 1.4 + f * f * 22, r * 0.42, r * 0.66, '#7fd0ff'); c.globalAlpha = 1;
    } else if (o.happy) { c.strokeStyle = ink; c.lineWidth = r * 0.72; c.lineCap = 'round'; c.beginPath(); c.arc(X, y + r * 0.6, r * 1.15, Math.PI + 0.25, -0.25); c.stroke(); }
    else if (o.blink) { c.strokeStyle = ink; c.lineWidth = r * 0.7; c.lineCap = 'round'; c.beginPath(); c.arc(X, y - r * 0.4, r, 0.2, Math.PI - 0.2); c.stroke(); }
    else { ell(c, X, y, r, r * 1.15, ink); ell(c, X + r * 0.3, y - r * 0.4, r * 0.38, r * 0.38, '#fff'); }
    c.globalAlpha = o.happy ? 0.8 : 0.55; ell(c, x + s * gap * 1.6, y + r * 2, r * 1.25, r * 0.8, '#ff8fa3'); c.globalAlpha = 1;
  }
}
function mouth(c, x, y, r, o) {
  if (o.chew) { ell(c, x, y + r * 0.4, r * (0.6 + 0.4 * Math.abs(Math.sin(o.t * 14))), r * (0.3 + 0.7 * Math.abs(Math.sin(o.t * 14))), '#7a2438'); return; }
  if (o.happy && !o.sad) { c.fillStyle = '#7a2438'; c.beginPath(); c.arc(x, y - r * 0.2, r * 1.15, 0, Math.PI); c.fill(); ell(c, x, y + r * 0.55, r * 0.6, r * 0.36, '#ff8fa3'); return; }
  c.strokeStyle = '#2b1c33'; c.lineWidth = r * 0.42; c.lineCap = 'round'; c.beginPath(); if (o.sad) c.arc(x, y + r * 1.2, r, Math.PI + 0.5, -0.5); else { c.arc(x - r * 0.55, y - r * 0.3, r * 0.55, 0.2, Math.PI - 0.2); c.moveTo(x + r * 1.08, y - r * 0.2); c.arc(x + r * 0.55, y - r * 0.3, r * 0.55, 0.2, Math.PI - 0.2); } c.stroke();
}
function scarf(c, x, y, w, col, dk, sway) { c.fillStyle = dk; c.beginPath(); c.moveTo(x - w * 0.7, y); c.quadraticCurveTo(x - w * 1.3, y + 8 + sway * 5, x - w * 1.75, y + 2 + sway * 10); c.lineTo(x - w * 1.6, y + 13 + sway * 10); c.quadraticCurveTo(x - w, y + 15, x - w * 0.5, y + 6); c.fill(); rrect(c, x - w, y - 5, w * 2, 11, 5.5); c.fillStyle = col; c.fill(); }

const DRAW = [
  (c, o) => { // Häschen
    o.w('ruecken', 0, -42, 24); fluff(c, -29, -20, 10, 10, 8, '#ffffff', '#c5d7ee');
    fluff(c, -4, -25, 26, 21, 13, '#fbfdff', '#c5d7ee');
    o.w('leib', -2, -24, 24, 19); ell(c, -13, -4, 13, 5.5, '#eaf2fc'); ell(c, 13, -4, 10, 5, '#ffffff');
    for (const [x, a] of [[3, -0.2], [17, 0.14]]) { c.save(); c.translate(x, -70); c.rotate(a + o.ear * 0.5 + (o.sad ? (a < 0 ? -1.5 : 1.5) : 0)); ell(c, 0, -20, 8, 24, '#f4f9ff'); ell(c, 0.5, -18, 4, 17, '#ffb9c6'); c.restore(); }
    fluff(c, 11, -53, 23, 20, 13, '#ffffff', '#c5d7ee');
    o.w('hals', 8, -34, 18, 0, () => scarf(c, 8, -34, 18, '#e0405d', '#ad2444', o.ear)); face(c, 16, -55, 9.5, 3.5, o); mouth(c, 16, -43.4, 3, o); ell(c, 16, -47.5, 3, 2.2, '#ff7f98');
    o.w('augen', 16, -55, 9.5); o.w('kopf', 11, -69, 17);
  },
  (c, o) => { // Füchschen
    c.save(); c.translate(-18, -14); c.rotate(-0.25 + o.ear * 0.45); c.fillStyle = '#e9762b'; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-44, 12, -52, -28, -34, -56); c.bezierCurveTo(-16, -44, -4, -28, 2, -8); c.fill(); c.fillStyle = '#fff8ef'; c.beginPath(); c.moveTo(-34, -56); c.bezierCurveTo(-46, -40, -45, -30, -41, -24); c.lineTo(-33, -29); c.lineTo(-27, -23); c.lineTo(-19, -31); c.bezierCurveTo(-22, -44, -28, -52, -34, -56); c.fill(); c.restore();
    o.w('ruecken', 4, -38, 22); for (const [x, d] of [[-13, 1], [-3, -1], [9, 1], [17, -1]]) { c.fillStyle = '#5a2d27'; rrect(c, x - 4 + d * o.run * 5, -13, 8, 13, 4); c.fill(); }
    fluff(c, 0, -24, 24, 16, 13, '#f28a3a', '#c75d22'); ell(c, 14, -23, 9, 11, '#fff8ef'); o.w('leib', 1, -23, 24, 15.5);
    for (const s of [-1, 1]) { const x = 12 + s * 15; c.fillStyle = '#f28a3a'; c.beginPath(); c.moveTo(x - 9, -62); c.lineTo(x + s * (o.sad ? 13 : 5), o.sad ? -72 : -89); c.lineTo(x + 9, -60); c.fill(); c.fillStyle = '#5a2d27'; c.beginPath(); c.moveTo(x - 4, -67); c.lineTo(x + s * (o.sad ? 11 : 4.4), o.sad ? -71 : -84); c.lineTo(x + 5, -66); c.fill(); }
    fluff(c, 12, -53, 24, 18, 14, '#f79444', '#c75d22');
    c.fillStyle = '#fff8ef'; c.beginPath(); c.moveTo(-11, -49); c.quadraticCurveTo(6, -55, 13, -45); c.quadraticCurveTo(21, -55, 36, -49); c.quadraticCurveTo(30, -34, 13, -33); c.quadraticCurveTo(-5, -34, -11, -49); c.fill();
    o.w('hals', 9, -32, 17, 0, () => scarf(c, 9, -32, 17, '#2f9c86', '#17695c', o.ear)); face(c, 13, -54, 10, 3.4, o); mouth(c, 13, -39.6, 2.9, o); ell(c, 13, -44.5, 3.6, 2.7, '#2b1c33'); o.w('augen', 13, -54, 10); o.w('kopf', 12, -67, 16);
  },
  (c, o) => { // Energydose mit Geweih, eigene Marke
    o.w('ruecken', 0, -52, 23); for (const s of [-1, 1]) { ell(c, s * 11 + s * o.run * 3, -4, 9, 5, '#7a3a2a'); c.save(); c.translate(s * 11, -80); c.scale(s, 1); c.rotate(o.ear * 0.12); c.strokeStyle = '#8a5a3a'; c.lineWidth = 5; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(0, 2); c.quadraticCurveTo(4, -12, 19, -16); c.moveTo(6, -9); c.lineTo(4, -21); c.moveTo(13, -14); c.lineTo(14, -25); c.stroke(); c.restore(); }
    const g = c.createLinearGradient(-22, 0, 22, 0); g.addColorStop(0, '#0f7f78'); g.addColorStop(0.28, '#5fe0c6'); g.addColorStop(0.55, '#22b5a2'); g.addColorStop(1, '#0a5a5c'); rrect(c, -22, -76, 44, 70, 7); c.fillStyle = g; c.fill();
    c.save(); c.clip(); c.fillStyle = '#ff6f91'; c.beginPath(); c.moveTo(-24, -24); for (let i = 0; i <= 6; i++) c.lineTo(-24 + i * 8, i % 2 ? -31 : -23); c.lineTo(24, 0); c.lineTo(-24, 0); c.fill(); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-15, -76, 5, 70); c.restore();
    ell(c, 0, -76, 21, 5, '#dfeaf2'); ell(c, 0, -76.5, 16, 3.3, '#a9bccb'); ell(c, 3, -77, 6, 1.6, o.open ? '#24344a' : '#eef5fa'); rrect(c, -20, -8, 40, 4, 2); c.fillStyle = '#c9d8e4'; c.fill();
    face(c, 2, -60, 9, 3.6, o); mouth(c, 2, -51, 3.2, o); const dress = o.wear.leib; o.w('leib', 0, -23, 24, 19);
    o.w('hals', 0, -43, 22); o.w('augen', 2, -60, 9); o.w('kopf', 0, -76, 18); if (dress) return;
    if (o.dir < 0) c.scale(-1, 1); // Schrift bleibt lesbar
    c.fillStyle = '#ffffff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 13px ui-rounded, "Arial Rounded MT Bold", system-ui, sans-serif'; c.fillText('ELCH', 0, -34); c.font = '800 7.5px ui-rounded, system-ui, sans-serif'; c.fillText('Energy', 0, -16);
  },
  (c, o) => { // Eisbärchen
    o.w('ruecken', 0, -48, 27); fluff(c, 0, -27, 29, 25, 14, '#ffffff', '#b9cfea'); ell(c, 2, -24, 17, 16, '#eaf3fd'); o.w('leib', 0, -27, 28, 24); ell(c, -15, -5, 13, 6.5, '#ffffff'); ell(c, 15, -5, 13, 6.5, '#ffffff'); ell(c, 17, -4, 5, 2.8, '#b8c9e2');
    for (const s of [-1, 1]) { ell(c, s * 19 + 2, -78, 9, 9, '#ffffff'); ell(c, s * 19 + 2, -77, 4.8, 4.8, '#ffc4cf'); }
    fluff(c, 2, -61, 27, 22, 15, '#ffffff', '#b9cfea'); ell(c, 4, -53, 11, 8, '#eaf3fd'); face(c, 4, -62, 11, 3.6, o); mouth(c, 4, -49.6, 3.2, o); ell(c, 4, -56, 4.6, 3.3, '#2b1c33');
    c.save(); c.translate(-25, -35); c.rotate(0.5); ell(c, 0, 5, 8, 13, '#f3f8ff'); c.restore(); c.save(); c.translate(25, -36); c.rotate(o.wave ? -2.3 + Math.sin(o.t * 13) * 0.35 : -0.5); ell(c, 0, 8, 8, 14, '#ffffff'); c.restore();
    o.w('hals', 2, -41, 20, 0, () => scarf(c, 2, -41, 20, '#3f6fd1', '#29489a', o.ear)); o.w('augen', 4, -62, 11); o.w('kopf', 3, -78, 21, 0, () => {
    c.fillStyle = '#3f6fd1'; c.beginPath(); c.moveTo(-19, -76); c.quadraticCurveTo(-14, -101, 4, -100); c.quadraticCurveTo(22, -99, 23, -76); c.fill(); rrect(c, -22, -81, 48, 10, 5); c.fillStyle = '#ffd36b'; c.fill(); fluff(c, 4, -102, 7, 7, 7, '#ffffff', '#ccdcf2'); });
  },
];
// opts: t Zeit, hop 0..1 Sprunghöhe, dir ±1, spin Drehung, run -1..1, sad, happy, chew, wave, open, wear Kleidung (sonst aus dem Spielstand)
export const isNight = () => { const h = new Date().getHours(); return h >= 22 || h < 5; };
export function drawPal(c, kind, x, y, size, o = {}) {
  const n = o.small ? 1 : level(kind).n, s = size * (n >= 3 ? 1 + (n - 2) * 0.014 : 1), t = (o.t || 0) + kind * 1.37, hop = (o.hop || 0) * (n >= 4 ? 1.15 : 1), q = o.land || 0, k = s / 100, wear = o.wear || save.pals[kind].wear;
  c.save(); c.translate(x, y); c.globalAlpha = 0.25 * (1 - Math.min(1, hop) * 0.6); ell(c, 0, 1, s * 0.3 * (1 - Math.min(1, hop) * 0.3), s * 0.055, '#0a1640'); c.globalAlpha = 1;
  c.translate(0, -hop * s * 0.55 - (o.lift || 0)); if (o.spin) { c.translate(0, -s * 0.4); c.rotate(o.spin); c.translate(0, s * 0.4); }
  c.scale(k * (o.dir || 1) * (1 + q * 0.12), k * (1 - q * 0.14 + Math.sin(t * 3) * 0.012));
  const w = (slot, ax, ay, aw, ah, def) => { const id = wear[slot] || (slot === 'kopf' && o.night ? 'schlaf' : ''); if (id) drawItem(c, id, slot, ax, ay, aw, ah, t); else if (def) def(); };
  DRAW[kind](c, { t, w, wear, ear: Math.sin(t * 2.1) * 0.18 - hop * 0.7, run: o.run || 0, blink: !o.sad && (o.night || t % 3.7 < 0.14), happy: o.happy && !o.sad, sad: o.sad, chew: o.chew, wave: o.wave, open: o.open, dir: o.dir || 1 });
  if (n >= 10) { c.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const a = t * 1.1 + (i * TAU) / 6; stamp(c, i % 2 ? '#ffd36b' : '#ffffff', Math.cos(a) * 36 + 4, -92 + Math.sin(a) * 9, 9, 0.75); } c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  c.restore();
}
const hopOf = p => { const v = ((p % 1) + 1) % 1; return Math.sin(v * Math.PI); };

/* ---------- Im Level: hüpfen im Takt neben der Bahn ---------- */
export const spotOf = (g, i) => { const [side, p, off] = SPOT[i]; return [g.cx + side * (g.half * p + g.W * off), g.y(p) - 50 * g.u]; };
const SPOT = [[-1, 0.52, 0.13], [1, 0.52, 0.13], [-1, 0.7, 0.085], [1, 0.7, 0.085]];
export function palsInGame(c, g, met) {
  met.forEach((on, i) => {
    if (!on) return; const [side, p, off] = SPOT[i], u = g.u, x = g.cx + side * (g.half * p + g.W * off), beat = (g.t - (g.song.beat0 || 0)) / g.spb, big = g.combat > 0, sad = g.cry > 0 || g.mood < -0.6, happy = !sad && (big || g.joy > 0 || g.heat > 0.6);
    const h = sad || g.paused ? 0 : hopOf(beat) * (0.32 + g.heat * 0.3) + (big ? Math.sin(Math.min(1, g.combat) * Math.PI) * 0.7 : 0);
    drawPal(c, i, x + (sad ? Math.sin(g.clockT * 16 + i) * 1.2 * u : 0), g.y(p), (i === 1 || i === 0 ? 54 : 58) * u, { t: g.clockT, hop: h, dir: -side, sad, happy, land: sad ? 0.7 : 0, run: Math.sin(beat * Math.PI), wave: i === 3 && g.heat > 0.4 && !sad, spin: big ? g.combat * TAU * side : 0 });
  });
}

/* ---------- Rudel in Menü und Startbild ---------- */
export class Pack {
  constructor() { this.a = PALS.map((_, i) => ({ i, x: -80, v: 0, act: 0, kind: '', on: false, ph: i * 0.4, dir: 1 })); this.prints = []; this.fx = new FX(); this.splat = null; this.sleigh = -1; this.parade = -1; this.pokes = []; this.onSecret = () => {}; }
  show(met, W, instant) { const n = met.filter(Boolean).length; let k = 0; this.W = W; for (const p of this.a) { const on = met[p.i]; if (on) { p.home = W * (n === 1 ? 0.5 : 0.14 + (0.72 * k) / (n - 1)); k++; if (!p.on) p.x = instant ? p.home : -60; } p.on = on; } }
  push(dx) { for (const p of this.a) if (p.on) p.x = clamp(p.x - dx * 0.55, -50, this.W + 50); }
  hit(x) { let b = null; for (const p of this.a) if (p.on && Math.abs(p.x - x) < 44 && (!b || Math.abs(p.x - x) < Math.abs(b.x - x))) b = p; return b; }
  poke(p, H, u) {
    if (p.i === 0) { const now = performance.now(); this.pokes = [...this.pokes.filter(q => now - q < 2600), now]; if (this.pokes.length >= 5 && this.parade < 0) { this.pokes = []; this.parade = 0; audio.jingle(8); [72, 74, 76, 79, 81, 84].forEach((m, k) => audio.bell(m, k * 0.09, 0.2)); this.onSecret('hasen'); } }
    if (p.act > 0) return; p.act = 1; const x = p.x, y = H;
    if (p.i === 0) { [84, 88, 91].forEach((m, k) => audio.bell(m, k * 0.07, 0.2, 0.3)); for (let k = 0; k < 7; k++) this.fx.add({ k: 'heart', x: x + (Math.random() - 0.5) * 30, y: y - 50 * u, vx: (Math.random() - 0.5) * 90, vy: -80 - Math.random() * 90, life: 1.2, r: (6 + Math.random() * 6) * u, c: '#ff7f98' }); }
    else if (p.i === 1) { audio.tone(760, { dur: 0.09, type: 'triangle', gain: 0.22, to: 1200 }); audio.tone(820, { t: 0.13, dur: 0.12, type: 'triangle', gain: 0.22, to: 1400 }); this.fx.burst(x, y - 10 * u, u, ['#ffffff', '#dcebfa'], 18, 0.8); }
    else if (p.i === 2) { audio.noise({ dur: 0.9, f: 5200, to: 9000, gain: 0.2 }); audio.tone(300, { t: 0.1, dur: 0.6, gain: 0.14, to: 1300 }); }
    else { audio.tone(210, { dur: 0.22, type: 'triangle', gain: 0.3, to: 150 }); audio.tone(900, { t: 0.25, dur: 0.35, gain: 0.08, to: 300 }); setTimeout(() => { this.splat = { t: 0, x: this.W * (0.3 + Math.random() * 0.4), y: H * (0.28 + Math.random() * 0.2), d: Array.from({ length: 15 }, (_, i) => [Math.random() * TAU, Math.random(), 0.25 + Math.random() * 0.6]) }; audio.noise({ dur: 0.18, f: 700, gain: 0.35 }); audio.noise({ t: 0.05, dur: 0.3, f: 2600, gain: 0.1 }); }, 620); this.ball = { t: 0, x, y: y - 40 * u }; }
  }
  // zeichnet auf der Schneekante bei y
  draw(c, t, dt, y, u, size = 58) {
    for (const q of this.prints) q.a -= dt * 0.35; this.prints = this.prints.filter(q => q.a > 0);
    for (const q of this.prints) { c.globalAlpha = q.a * 0.5; ell(c, q.x, q.y, 2.6 * u, 1.7 * u, '#6f8fc0'); for (const k of [-1, 0, 1]) ell(c, q.x + (2.8 * u) * q.d - Math.abs(k) * q.d * u * 0.8, q.y + k * 1.7 * u, 1 * u, 0.8 * u, '#6f8fc0'); } c.globalAlpha = 1;
    for (const p of this.a) {
      if (!p.on || (this.sleigh >= 0 && this.sleigh < 5.4)) continue;
      const d = p.home - p.x, far = Math.abs(d) > 3; if (far) { p.dir = Math.sign(d); const o = p.x; p.x += clamp(d * 3, -190 * u, 190 * u) * dt; p.ph += dt * 3.1; if (p.i === 1 && Math.floor(o / 13) !== Math.floor(p.x / 13)) this.prints.push({ x: p.x, y: y + 5 * u + (Math.floor(p.x / 13) % 2) * 3 * u, a: 1, d: p.dir }); } else { p.ph = 0; p.dir = 1; }
      p.act = Math.max(0, p.act - dt * [1.2, 1, 0.55, 0.85][p.i]); const a = p.act, e = 1 - a, idle = !far && !a && (t * 0.31 + p.i * 0.27) % 1 < 0.1 ? hopOf(((t * 0.31 + p.i * 0.27) % 1) * 10) * 0.3 : 0;
      const o = { t, dir: p.dir, hop: far ? hopOf(p.ph) * (p.i === 1 ? 0.18 : 0.42) : idle, run: far ? Math.sin(p.ph * TAU) : 0 }; if (a) { o.happy = true; if (p.i === 0) o.hop = Math.sin(e * Math.PI) * 1.5; if (p.i === 1) { o.spin = smooth(e) * TAU; o.hop = Math.sin(e * Math.PI) * 0.8; } if (p.i === 2) { o.open = true; o.lift = Math.sin(smooth(e) * Math.PI) * 330 * u; o.spin = Math.sin(e * 9) * 0.25; if (Math.random() < 0.8) this.fx.add({ k: 'spark', x: p.x + (Math.random() - 0.5) * 18, y: y - o.lift, vx: (Math.random() - 0.5) * 70, vy: 130, life: 0.7, r: (8 + Math.random() * 9) * u, c: ['#7ff3dc', '#ffffff', '#ff9db3'][(Math.random() * 3) | 0] }); } if (p.i === 3) o.wave = true; }
      if (p.i === 3 && t % (level(3).n >= 2 ? 5 : 9) < 1.4) o.wave = true; const want = !a && hungry(p.i); if (want) { o.sad = true; o.hop = far ? o.hop * 0.4 : 0; } o.night = !a && !far && this.night;
      drawPal(c, p.i, p.x, y + (p.i % 2) * 3 * u, size * u * (p.i === 3 ? 1.08 : 1), o);
      if (want && (t + p.i * 1.7) % 6 < 3.6) { const bx = p.x + 24 * u, by = y - size * u * 1.12 + Math.sin(t * 3) * 1.5 * u; ell(c, bx, by, 14 * u, 12 * u, '#fffaf0'); ell(c, bx - 11 * u, by + 13 * u, 3 * u, 3 * u, '#fffaf0'); drawFood(c, FAV[p.i], bx, by, 17 * u); }
      else if (o.night) { c.fillStyle = '#e9f0ff'; c.font = `800 ${13 * u}px ui-rounded, system-ui, sans-serif`; c.textAlign = 'center'; for (let k = 0; k < 2; k++) { const f = (t * 0.4 + k / 2 + p.i * 0.2) % 1; c.globalAlpha = Math.sin(f * Math.PI); c.fillText('z', p.x + (16 + f * 12) * u, y - size * u * 0.95 - f * 20 * u); } c.globalAlpha = 1; }
    }
  }
  // Nach der Runde: jubeln oder trösten. mood: 'jubel' | 'gut' | 'trost'
  cheer(c, t, y, u, mood, since) {
    for (const p of this.a) { if (!p.on) continue; const cry = mood === 'trost' && since < 2.4, h = mood === 'jubel' ? hopOf(t * 2.1 + p.i * 0.25) * 0.75 : mood === 'gut' ? hopOf(t * 1.3 + p.i * 0.25) * 0.3 : 0; drawPal(c, p.i, p.home, y, 66 * u, { t, hop: h, sad: cry, happy: mood === 'jubel' || (mood === 'gut' && (t + p.i) % 3 < 1.6), wave: !cry, dir: p.home > this.W / 2 ? -1 : 1 }); }
  }
  get busy() { return this.sleigh >= 0 || this.parade >= 0 || !!this.splat || !!this.ball || this.fx.p.length > 0; }
  startSleigh() { if (this.sleigh >= 0) return false; this.sleigh = 0; this.boomed = 0; audio.jingle(9); [67, 72, 76, 79, 84].forEach((m, i) => audio.bell(m, 0.25 + i * 0.12, 0.22)); return true; }
  // liegt über allem: Schlittenflug, Feuerwerk, Schneeball
  over(c, W, H, t, dt) {
    const u = Math.min(W / 390, H / 700); this.fx.step(dt);
    if (this.sleigh >= 0) {
      const s = (this.sleigh += dt), dim = smooth(s * 2) * (1 - smooth((s - 7.6) / 0.8)); c.globalAlpha = dim * 0.72; c.fillStyle = '#050b28'; c.fillRect(0, 0, W, H); c.globalAlpha = 1;
      const f = clamp((s - 0.3) / 3.6), at = q => [lerp(-210 * u, W + 260 * u, q), H * 0.5 - Math.sin(q * Math.PI) * H * 0.2 + Math.sin(q * 15) * 7 * u];
      if (f > 0 && f < 1) {
        const [x, y] = at(f), [x2, y2] = at(f + 0.01), a = Math.atan2(y2 - y, x2 - x);
        if (Math.random() < 0.75) this.fx.add({ k: 'spark', x: x - 104 * u, y: y - 6 * u + (Math.random() - 0.5) * 20 * u, vx: -60 - Math.random() * 60, vy: (Math.random() - 0.3) * 90, life: 1.4, r: (5 + Math.random() * 9) * u, c: ['#ffd36b', '#ffffff', '#8fe0ff', '#ff9db3'][(Math.random() * 4) | 0] });
        c.save(); c.translate(x, y); c.rotate(a); sled(c, u, t); c.restore();
      }
      // drei Lichterherzen und Funkenregen
      for (const [at2, hx, hy, r, col] of [[4.1, 0.3, 0.3, 0.75, ['#8fe0ff', '#ffffff']], [4.6, 0.72, 0.36, 0.75, ['#ffd36b', '#ffffff']], [5.2, 0.5, 0.32, 1.35, ['#ff5f7f', '#ffb3c2']]]) if (s > at2 && this.boomed < at2) {
        this.boomed = at2; audio.noise({ dur: 0.7, f: 900, to: 200, gain: 0.35 }); audio.noise({ t: 0.08, dur: 0.9, f: 7000, gain: 0.1 }); audio.star(2);
        for (let k = 0; k < 64; k++) { const w = (k / 64) * TAU, X = 16 * Math.sin(w) ** 3, Y = -(13 * Math.cos(w) - 5 * Math.cos(2 * w) - 2 * Math.cos(3 * w) - Math.cos(4 * w)); this.fx.add({ k: 'spark', x: W * hx, y: H * hy, vx: X * 17 * r * u, vy: Y * 17 * r * u, drag: 2.6, g: 14, life: 1.9 + Math.random() * 0.5, r: (11 + Math.random() * 5) * u, c: col[k % 2] }); }
      }
      if (s > 8.4) this.sleigh = -1;
    }
    if (this.parade >= 0) { const s = (this.parade += dt); for (let k = 0; k < 11; k++) { const x = -40 * u - k * 44 * u + s * 150 * u, big = k === 5 ? 1.7 : 1; if (x < W + 60 * u) drawPal(c, 0, x, H * 0.6 + Math.sin(k * 2.3) * 9 * u, 46 * u * big, { t: t + k, hop: hopOf(s * 2.6 + k * 0.17) * 0.8, small: true, wear: k === 5 ? { kopf: 'krone' } : k % 3 === 0 ? { hals: 'schleife' } : {}, happy: k % 2 === 0 }); } if (s > (W / u + 560) / 150) this.parade = -1; }
    this.fx.draw(c);
    if (this.ball) { const b = this.ball; b.t += dt; const e = clamp(b.t / 0.62), tx = W * 0.5, ty = H * 0.36; if (e > 0.25) { const q = (e - 0.25) / 0.75; ell(c, lerp(b.x, tx, q), lerp(b.y, ty, q) - Math.sin(q * Math.PI) * 60 * u, (6 + q * q * 60) * u, (6 + q * q * 60) * u, '#f6fbff'); } if (e >= 1) this.ball = null; }
    if (this.splat) { const s = this.splat; s.t += dt; const a = clamp((2.1 - s.t) * 1.4), g = backOut(clamp(s.t * 9)), slide = Math.max(0, s.t - 0.35) ** 2 * 34 * u; c.globalAlpha = a; c.fillStyle = '#dcebfa'; blob(5); c.fillStyle = '#ffffff'; blob(0); c.globalAlpha = 1; if (s.t > 2.1) this.splat = null;
      function blob(o) { c.beginPath(); c.arc(s.x, s.y + slide + o * u, 62 * u * g, 0, TAU); for (const [w, l, r] of s.d) { const R = (52 + l * 62) * u * g, X = s.x + Math.cos(w) * R, Y = s.y + Math.sin(w) * R * 0.95 + slide * (0.6 + l) + o * u; c.moveTo(X + 60, Y); c.moveTo(X + r * 28 * u * g, Y); c.arc(X, Y, r * 28 * u * g, 0, TAU); } c.fill(); } }
  }
}
function sled(c, u, t) {
  const s = u * 1.05, run = t * 2.6;
  c.save(); c.scale(s, s);
  c.strokeStyle = '#ffd36b'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(44, -14); c.quadraticCurveTo(80, 0, 112, -20); c.quadraticCurveTo(140, -6, 168, -20); c.stroke();
  drawPal(c, 0, 172, 6, 56, { t, hop: hopOf(run) * 0.35, run: Math.sin(run * 6) }); drawPal(c, 1, 112, 6, 56, { t, hop: hopOf(run + 0.5) * 0.25, run: Math.sin(run * 6) });
  drawPal(c, 3, 6, -2, 66, { t, wave: true, happy: Math.sin(t * 2) > 0.3 });
  const g = c.createLinearGradient(0, -34, 0, 16); g.addColorStop(0, '#ef5570'); g.addColorStop(1, '#8f1a3a'); c.fillStyle = g; c.beginPath(); c.moveTo(-44, -44); c.quadraticCurveTo(-34, -22, -12, -20); c.lineTo(28, -20); c.quadraticCurveTo(44, -22, 46, -38); c.quadraticCurveTo(60, -10, 36, 14); c.lineTo(-30, 14); c.quadraticCurveTo(-52, -4, -44, -44); c.fill(); c.strokeStyle = '#ffd36b'; c.lineWidth = 3; c.stroke();
  c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-46, 25); c.lineTo(44, 25); c.quadraticCurveTo(62, 24, 58, 8); c.moveTo(-24, 14); c.lineTo(-26, 25); c.moveTo(24, 14); c.lineTo(26, 25); c.stroke();
  // Dose als Turbo am Heck, das Geweih zeigt nach hinten
  c.save(); c.translate(-42, -2); c.rotate(-1.35); drawPal(c, 2, 0, 0, 58, { t, open: true, happy: true }); c.restore(); c.restore();
}

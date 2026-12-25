// Spielrunde: Eislichter gleiten über die Bahn auf die Spielerin zu
import { audio } from './audio.js';
import { FX } from './fx.js';
import { find } from './eggs.js';
import { spotOf } from './pals.js';
import { santa } from './karte.js';
import { clamp, lerp, smooth, backOut, TAU, hex, mixc, stamp, flake, starPath, glow } from './gfx.js';

export const FONT = 'ui-rounded, "SF Pro Rounded", "Arial Rounded MT Bold", "Nunito", system-ui, sans-serif';
export const STARS = [0.35, 0.58, 0.78];
const K = 2.4, HIT_Y = 0.79, LEN = 0.058;
const WIN = { perfect: 0.075, great: 0.13, late: 0.19, early: 0.23 };
const Q = { perfect: 1, great: 0.8, ok: 0.5 };
const WORD = { perfect: 'Perfekt!', great: 'Super', ok: 'Gut', miss: 'Vorbei' };
const COL = { perfect: '#ffe27a', great: '#9ff0ff', ok: '#d6e2ff', miss: '#ff9a9a' };

export class Game {
  // opts: { scene, song, travel, slack, mult, ease, auto, safeTop, onEnd, storm, rescue, solo, best0: Rekord als Anteil 0..1, met }
  constructor(o) {
    Object.assign(this, o); this.deck = o.deck || audio; // deck: Musikquelle
    this.fxs = o.song.tap ? audio : null; // kleine Spielgeräusche nur in den normalen Leveln, eigene Songs stören sie. Sterne klingen überall
    this.fx = new FX();
    this.notes = o.song.notes.map(n => ({ ...n, state: 0, held: 0 }));
    this.max = this.notes.reduce((s, n) => s + this.worth(n) + (n.dur ? 1 : 0), 0);
    this.spb = 60 / o.song.bpm;
    this.score = 0; this.shown = 0; this.combo = 0; this.best = 0;
    this.count = { perfect: 0, great: 0, ok: 0, miss: 0 };
    this.need = STARS.map((s, i) => (i === 2 ? Math.max(0.6, s - (o.ease || 0) * 0.045) : s));
    this.press = [0, 0, 0, 0]; this.fingers = new Map(); this.word = null; this.heat = 0; this.shake = 0; this.dim = 0;
    this.starAt = [0, 0, 0]; this.bulbPop = new Float32Array(30); this.first = 0;
    this.last = this.notes.length ? Math.max(...this.notes.map(n => n.t + n.dur)) : 0;
    this.slack = o.slack || 1; this.mult = o.mult || 1; this.met = o.met || [];
    // Gefühle der Begleiter: mood -1..1, cry und joy laufen in Sekunden ab
    this.mood = 0; this.cry = 0; this.joy = 0; this.banner = null; this.santaAt = -1; this.goldRain = 0; this.best0 = o.best0 || 0; this.passed = !(o.best0 > 0);
    // solo: ohne Begleitung. Das Vorspiel wäre dann still, also beginnt die Runde kurz vor dem ersten Stein
    this.pos = o.deck ? 0 : this.solo && this.notes.length ? Math.max(-1.6, this.notes[0].t - Math.max(this.travel, this.spb * 3.3) - 0.5) : -1.6; this.paused = true; this.over = false; this.tint = this.scene.def.tint;
    this.resize();
  }
  worth(n) { return n.gold ? 2 : 1; }
  resize(scene) {
    if (scene) this.scene = scene;
    const { W, H, hy } = this.scene;
    this.W = W; this.H = H; this.u = Math.min(W / 390, H / 700); this.vy = hy - H * 0.035; this.hit = H * HIT_Y; this.half = W * 0.452; this.cx = W / 2;
  }
  start() { this.paused = false; this.deck.play(this.song.music, this.pos, this.solo); this.open = undefined; this.gate(false); }
  pause() { if (this.paused || this.over) return false; this.paused = true; this.pos = this.now(); this.deck.stop(); for (const n of this.notes) if (n.state === 1) this.release(n, true); this.fingers.clear(); return true; }
  resume() { this.pos = Math.max(-1.2, this.pos - 1.3); this.start(); }
  now() { return this.paused ? this.pos : this.deck.position(); }

  proj(z) { return 1 / (1 + K * z); }
  y(p) { return this.vy + (this.hit - this.vy) * p; }
  x(l, p) { return this.cx + (l / 2 - 1) * this.half * p; }
  z(t) { return (t - this.t) / this.travel; }

  /* ---------- Eingabe ---------- */
  down(id, x, y, late = 0) {
    if (this.paused || this.over) return;
    const p = clamp((y - this.vy) / (this.hit - this.vy), 0.45, 1.35);
    const f = ((x - this.cx) / (this.half * p) + 1) * 2, lane = clamp(Math.floor(f), 0, 3);
    const t = this.now() - clamp(late, 0, 0.05);
    let n = this.find(lane, t);
    if (!n) {
      // Knapp neben der Bahn getippt? Dann zählt der Nachbarstein, wenn er gerade dran ist
      const fr = f - lane, side = fr < 0.24 ? lane - 1 : fr > 0.76 ? lane + 1 : -1;
      if (side >= 0 && side < 4) { const m = this.find(side, t); if (m && Math.abs(m.t - t) < 0.12) n = m; }
    }
    const L = n ? n.lane : lane;
    this.press[L] = 1; this.fingers.set(id, L);
    if (n) this.strike(n, t, id); else this.fxs?.thud();
    // Alle vier Bahnen auf einmal: ein Geheimnis
    if (!this.quad4 && new Set(this.fingers.values()).size === 4) { this.quad4 = true; [60, 64, 67, 72, 76, 84].forEach((m, k) => audio.bell(m, k * 0.03, 0.2, 1.8)); for (let i = 0; i < 4; i++) { this.fx.burst(this.x(i + 0.5, 1), this.hit, this.u, ['#ffe27a', '#ffffff', '#8fe0ff'], 16, 1.8); this.fx.ring(this.x(i + 0.5, 1), this.hit, this.half * 0.5, '#ffe27a', 0.7); } this.shout('Vierklang!', '#8fe0ff'); find('vierklang'); }
  }
  up(id) {
    if (!this.fingers.has(id)) return;
    const lane = this.fingers.get(id); this.fingers.delete(id);
    for (const n of this.notes) if (n.state === 1 && n.lane === lane && ![...this.fingers.values()].includes(lane)) this.release(n);
  }
  find(lane, t) {
    for (let i = this.first; i < this.notes.length; i++) {
      const n = this.notes[i];
      if (n.t - t > WIN.early * this.slack) return null;
      if (n.lane === lane && n.state === 0 && t - n.t <= WIN.late * this.slack) return n;
    }
    return null;
  }
  strike(n, t) {
    const d = Math.abs(t - n.t), j = d <= WIN.perfect * this.slack ? 'perfect' : d <= WIN.great * this.slack ? 'great' : 'ok', q = Q[j];
    this.count[j]++; this.combo++; this.best = Math.max(this.best, this.combo);
    const gain = q * this.worth(n); this.score += gain;
    if (n.dur) { n.state = 1; n.from = Math.max(t, n.t); n.stop = audio.holdNote(this.song, n.notes[0] && n.notes[0].m); } else n.state = 2;
    n.hitAt = t;
    if (this.song.tap) audio.tapNote(this.song, n, q); else this.gate(true);
    if (n.gold) { audio.bell(91, 0, 0.12); audio.bell(96, 0.06, 0.12); }
    this.say(j);
    const u = this.u, x = this.x(n.lane + 0.5, 1), y = this.hit, cols = n.gold ? ['#ffe27a', '#ffffff', '#ffc94d'] : [this.tint, '#ffffff', this.scene.def.accent];
    this.fx.burst(x, y, u, cols, j === 'perfect' ? 18 : j === 'great' ? 12 : 7, n.gold ? 1.4 : 1);
    this.fx.ring(x, y, this.half * 0.3, n.gold ? '#ffe27a' : COL[j], 0.4);
    this.sendLight(x, y, gain, n.gold);
    this.mood = Math.min(1, this.mood + (j === 'perfect' ? 0.14 : 0.08)); this.cry = Math.max(0, this.cry - 0.55); if (j === 'perfect') this.joy = 0.4;
    if (j === 'perfect' && this.combo % 6 === 0) this.love(2);
    if (this.combo === 50 && this.santaAt < 0) { this.santaAt = this.clockT; this.fxs?.jingle(12); find('schlitten'); }
    if (this.combo === 100) { this.goldRain = 9; this.shout('100! Goldschnee!', '#ffe27a'); this.fxs?.fanfare(); }
    if (!this.passed && this.ratio() > this.best0) { this.passed = true; this.shout('Neuer Rekord!', '#ffe27a'); audio.star(2); const [bx, by] = this.bulbXY(this.progress(this.best0)); this.fx.confetti(bx, by, this.u * 0.6, ['#ffd36b', '#ff7a6b', '#8fe0ff', '#ffffff'], 26); }
    if (this.combo && this.combo % 25 === 0) { this.joy = 1.4; this.fxs?.jingle(5); this.combat = 1; for (let i = 0; i < 4; i++) this.fx.burst(this.x(i + 0.5, 1), y, u, ['#ffe27a', '#ffffff'], 10, 1.5); }
  }
  release(n, soft) {
    const end = n.t + n.dur, t = Math.min(this.now(), end), frac = clamp((t - n.from + 0.16) / (end - n.from));
    if (n.stop) { n.stop(); n.stop = null; }
    this.score += frac; n.held = clamp((t - n.t) / n.dur); n.state = 2; n.done = frac > 0.97;
    const x = this.x(n.lane + 0.5, 1);
    if (n.done) { this.fx.burst(x, this.hit, this.u, [this.scene.def.accent, '#ffffff'], 12); this.fxs?.bell(84 + n.lane * 2, 0, 0.1, 0.5); }
    else if (!soft) { this.gate(false); this.combo = 0; this.mood = Math.max(-1, this.mood - 0.25); }
    this.sendLight(x, this.hit, frac);
  }
  // Herzen steigen von den Begleitern auf
  love(n) { this.met.forEach((on, i) => { if (!on) return; const [x, y] = spotOf(this, i), u = this.u; for (let k = 0; k < n; k++) this.fx.add({ k: 'heart', x: x + (Math.random() - 0.5) * 26 * u, y, vx: (Math.random() - 0.5) * 40 * u, vy: -(50 + Math.random() * 50) * u, life: 1, r: (4 + Math.random() * 4) * u, c: ['#ff7f98', '#ffb3c2'][k & 1] }); }); }
  shout(text, c = '#ffffff') { this.banner = { text, c, t: this.clockT }; }
  miss(n) {
    n.state = 3; this.count.miss++;
    if (this.rescue && this.combo > 9) { this.rescue = false; this.joy = 1; this.shout('Häschen rettet deine Serie!', '#ffb3c2'); [84, 88, 91].forEach((m, k) => this.fxs?.bell(m, k * 0.06, 0.2)); const [x, y] = spotOf(this, 0); for (let k = 0; k < 14; k++) this.fx.add({ k: 'heart', x, y, vx: (Math.random() - 0.3) * 260 * this.u, vy: -(60 + Math.random() * 200) * this.u, g: 160, life: 1.1, r: (6 + Math.random() * 6) * this.u, c: '#ff7f98' }); return; }
    this.mood = Math.max(-1, this.mood - 0.45); this.cry = 1.6; this.joy = 0; this.lose();
  }
  lose() { if (this.combo > 9) this.fxs?.miss(); this.combo = 0; this.dim = 1; this.shake = 1; this.say('miss'); }
  // Eigene Songs klingen nur, solange man trifft: Ein Treffer öffnet den Ton, ein verpasster Stein schließt ihn
  gate(on) { if (this.song.tap || this.open === on) return; this.open = on; this.deck.gate(on); }
  say(j) { this.word = { j, t: this.clockT }; }
  sendLight(x, y, gain, gold) {
    const b = this.bulbXY(this.progress()); 
    this.fx.fly(x, y, b[0], b[1], gold ? '#ffd36b' : this.tint, 15 * this.u, () => { const i = clamp(Math.round(this.progress() * 29), 0, 29); this.bulbPop[i] = 1; });
  }
  ratio() { return this.score / this.max; }
  // Lichterkette: der dritte Stern hängt bei 93 % der Kette
  progress(r = this.ratio()) { return clamp((r / this.need[2]) * 0.93, 0, 1); }
  bulbXY(f) { const { W, u } = this, x0 = 18 * u, x1 = W - 66 * u, y = this.safeTop + 30 * u; return [lerp(x0, x1, f), y + Math.sin(f * Math.PI) * 11 * u + Math.sin(f * Math.PI * 5) * 1.5 * u]; }

  /* ---------- Ablauf ---------- */
  update(dt, clockT) {
    this.clockT = clockT;
    if (!this.paused) { this.pos = this.now(); this.cry = Math.max(0, this.cry - dt); this.joy = Math.max(0, this.joy - dt); this.mood *= Math.exp(-dt * 0.25); }
    if (this.goldRain > 0) { this.goldRain -= dt; if (Math.random() < dt * 34) this.fx.add({ k: Math.random() < 0.4 ? 'star' : 'spark', x: Math.random() * this.W, y: -10, vx: (Math.random() - 0.5) * 40, vy: (110 + Math.random() * 120) * this.u, life: 4, r: (5 + Math.random() * 7) * this.u, vr: 2, c: Math.random() < 0.7 ? '#ffd45c' : '#fff3c4' }); }
    const t = (this.t = this.pos);
    if (!this.paused && !this.over) {
      if (this.auto) this.autoplay(t);
      for (let i = this.first; i < this.notes.length; i++) {
        const n = this.notes[i];
        if (n.t - t > 0.3) break;
        if (n.state === 0 && !n.quiet && t - n.t > WIN.great * this.slack) { n.quiet = true; this.gate(false); }
        if (n.state === 0 && t - n.t > WIN.late * this.slack) this.miss(n);
        if (n.state === 1) { if (t >= n.t + n.dur) this.release(n); else if (Math.random() < dt * 26) this.fx.add({ k: 'spark', x: this.x(n.lane + 0.5, 1) + (Math.random() - 0.5) * 60 * this.u, y: this.hit, vx: (Math.random() - 0.5) * 90, vy: -(80 + Math.random() * 190) * this.u, life: 0.5, r: 9 * this.u, c: this.scene.def.accent }); }
      }
      while (this.first < this.notes.length && this.notes[this.first].state >= 2 && this.notes[this.first].t + this.notes[this.first].dur < t - 0.6) this.first++;
      const r = this.ratio();
      this.need.forEach((s, i) => { if (!this.starAt[i] && r >= s) { this.starAt[i] = clockT; audio.star(i); const [x, y] = this.bulbXY((s / this.need[2]) * 0.93); this.fx.burst(x, y, this.u, ['#ffe27a', '#ffffff'], 20); } });
      if (t > this.last + 2.2 || t > this.song.seconds - 0.2) { this.over = true; this.deck.stop(1.2); this.onEnd(this.result()); }
    }
    this.shown = lerp(this.shown, this.progress(), 1 - Math.exp(-dt * 5));
    this.heat = lerp(this.heat, clamp(this.combo / 40), 1 - Math.exp(-dt * 3));
    for (let i = 0; i < 4; i++) { const h = [...this.fingers.values()].includes(i) || (this.auto && this.notes.some(n => n.state === 1 && n.lane === i)); this.press[i] = h ? Math.max(this.press[i] - dt * 2, 0.55) : Math.max(0, this.press[i] - dt * 5); }
    for (let i = 0; i < 30; i++) this.bulbPop[i] = Math.max(0, this.bulbPop[i] - dt * 2.5);
    this.shake = Math.max(0, this.shake - dt * 5); this.dim = Math.max(0, this.dim - dt * 2.5); this.combat = Math.max(0, (this.combat || 0) - dt * 1.2);
    this.fx.step(dt);
  }
  autoplay(t) {
    for (let i = this.first; i < this.notes.length; i++) { const n = this.notes[i]; if (n.t > t) break; if (n.state === 0 && !(this.auto < 1 && n.id % Math.round(1 / (1 - this.auto)) === 0)) { this.press[n.lane] = 1; this.strike(n, t); } }
  }
  result() {
    const r = this.ratio(), stars = this.need.filter(s => r >= s - 1e-9).length;
    return { stars, ratio: r, points: Math.round((r * 100000 * this.mult) / 10) * 10, best: this.best, count: { ...this.count }, need: this.need[2], full: this.count.miss === 0 };
  }

  /* ---------- Zeichnen ---------- */
  draw(c, dt) {
    const { W, H, scene, u, t } = this, sp = (t - (this.song.beat0 || 0)) / this.spb, beat = t > -0.5 ? Math.pow(1 - (((sp % 1) + 1) % 1), 3) : 0;
    c.save();
    if (this.shake > 0) c.translate(Math.sin(this.clockT * 70) * this.shake * 3 * u, 0);
    scene.back(c, this.clockT, this.shown, this.heat, beat);
    if (this.santaAt >= 0) { const f = (this.clockT - this.santaAt) / 6.5; if (f < 1) santa(c, lerp(-90 * u, W + 170 * u, f), this.safeTop + (175 - Math.sin(f * Math.PI) * 48) * u, 1.15 * u, this.clockT); }
    this.track(c, beat);
    if (this.pals) this.pals(c, this);
    // von hinten nach vorn zeichnen
    let e = this.first; while (e < this.notes.length && this.notes[e].t - t < this.travel * 1.45) e++;
    for (let i = e - 1; i >= this.first; i--) if (this.notes[i].dur) this.ribbon(c, this.notes[i]);
    for (let i = e - 1; i >= this.first; i--) { const n = this.notes[i]; if (n.pair !== undefined && n.notes.length && n.state === 0) this.link(c, n); }
    for (let i = e - 1; i >= this.first; i--) this.tile(c, this.notes[i]);
    scene.flakes(c, this.clockT, dt, this.heat * 26 + (this.storm ? 70 : 0)); if (this.storm) this.blizzard(c);
    this.fx.draw(c);
    c.restore();
    if (this.dim > 0) { c.globalAlpha = this.dim * 0.16; c.fillStyle = '#0a1030'; c.fillRect(0, 0, W, H); c.globalAlpha = 1; }
    this.hud(c, beat);
  }
  // Auf „Extrem schwer“ zieht ein Schneesturm durchs Bild, lässt die Bahn aber gut sichtbar
  blizzard(c) {
    const { W, H, u } = this, t = this.clockT; c.strokeStyle = '#ffffff'; c.lineCap = 'round';
    for (let i = 0; i < 34; i++) { const z = 0.5 + ((i * 37) % 10) / 12, v = 520 * z * u, x = ((i * 211 + t * v) % (W + 160)) - 80, y = ((i * 97 + t * v * 0.34) % (H + 60)) - 30, l = 22 * z * u; c.globalAlpha = 0.16 + 0.2 * (z - 0.5); c.lineWidth = 1.6 * z * u; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + l * 0.34); c.stroke(); }
    c.globalAlpha = 1;
  }
  quad(c, l0, l1, p0, p1, r = 0) {
    const xa = this.x(l0, p1), xb = this.x(l1, p1), xc = this.x(l1, p0), xd = this.x(l0, p0), ya = this.y(p1), yb = this.y(p0);
    c.beginPath();
    if (!r) { c.moveTo(xa, ya); c.lineTo(xb, ya); c.lineTo(xc, yb); c.lineTo(xd, yb); c.closePath(); return; }
    const h = yb - ya, ry = Math.min(r * 0.8, h / 2), k = ry / h, rx = Math.min(r, (xb - xa) / 2);
    const ml = (a, b, f) => a + (b - a) * f;
    c.moveTo(xa + rx, ya); c.lineTo(xb - rx, ya); c.quadraticCurveTo(xb, ya, ml(xb, xc, k), ya + ry); c.lineTo(ml(xc, xb, k), yb - ry); c.quadraticCurveTo(xc, yb, xc - rx, yb);
    c.lineTo(xd + rx, yb); c.quadraticCurveTo(xd, yb, ml(xd, xa, k), yb - ry); c.lineTo(ml(xa, xd, k), ya + ry); c.quadraticCurveTo(xa, ya, xa + rx, ya); c.closePath();
  }
  track(c, beat) {
    const { u, H, W, scene, t } = this, d = scene.def, near = (H - this.vy) / (this.hit - this.vy) + 0.02, far = (scene.hy + 9 * u - this.vy) / (this.hit - this.vy);
    const y0 = this.y(far), g = c.createLinearGradient(0, y0, 0, H);
    g.addColorStop(0, hex(d.deep, 0.05)); g.addColorStop(0.22, hex(d.deep, 0.5)); g.addColorStop(0.75, hex(d.deep, 0.74)); g.addColorStop(1, hex(d.deep, 0.84));
    c.fillStyle = g; this.quad(c, 0, 4, near, far); c.fill();
    // Lichtkegel gedrückter Bahnen
    for (let i = 0; i < 4; i++) if (this.press[i] > 0.02) { const b = c.createLinearGradient(0, y0, 0, this.hit); b.addColorStop(0, hex(this.tint, 0)); b.addColorStop(1, hex(this.tint, 0.4 * this.press[i])); c.fillStyle = b; this.quad(c, i, i + 1, 1, far); c.fill(); }
    // Taktlinien gleiten mit
    const bar = this.spb * this.song.beats; c.strokeStyle = d.rail;
    for (let k = Math.floor(t / bar); k < (t + this.travel * 2) / bar + 1; k++) { const z = this.z(k * bar + (this.song.beat0 || 0)), p = this.proj(z); if (z < -0.13 || p < far) continue; c.globalAlpha = 0.17 * smooth((p - far) * 6); c.lineWidth = 1.6 * p * u; c.beginPath(); c.moveTo(this.x(0, p), this.y(p)); c.lineTo(this.x(4, p), this.y(p)); c.stroke(); }
    for (let i = 0; i <= 4; i++) { const s = i % 4 === 0, lg = c.createLinearGradient(0, y0, 0, H); lg.addColorStop(0, hex(d.rail, 0)); lg.addColorStop(0.3, hex(d.rail, s ? 0.5 : 0.2)); lg.addColorStop(1, hex(d.rail, s ? 0.85 : 0.32)); c.globalAlpha = 1; c.fillStyle = lg; const w = s ? 0.018 : 0.008; this.quad(c, i - w, i + w, near, far); c.fill(); }
    // Lichterkette am Bahnrand
    c.globalCompositeOperation = 'lighter';
    const st = this.spb;
    for (let k = Math.floor((t - 0.2) / st); k < (t + this.travel * 1.5) / st; k++) { const z = this.z(k * st), p = this.proj(z); if (z < -0.12 || p < far) continue; const a = smooth((p - far) * 5) * (0.55 + 0.45 * beat); for (const l of [0, 4]) stamp(c, d.edge[((k % 2) + 2) % 2], this.x(l, p), this.y(p), (25 + 12 * this.heat) * p * u, a); }
    c.globalCompositeOperation = 'source-over';
    // Trefferzone: vier Schneekristalle im Eis
    for (let i = 0; i < 4; i++) {
      const pr = this.press[i], x = this.x(i + 0.5, 1), w = this.half * 0.25;
      c.globalAlpha = 1; this.quad(c, i + 0.05, i + 0.95, this.proj(-LEN), this.proj(LEN), 13 * u); c.fillStyle = hex(this.tint, 0.1 + 0.4 * pr); c.fill(); c.strokeStyle = hex(d.rail, 0.55 + 0.45 * pr); c.lineWidth = (1.8 + pr * 1.6) * u; c.stroke();
      c.globalAlpha = 0.34 + 0.5 * pr + beat * 0.14; const s = w * (0.62 + pr * 0.1); c.drawImage(flake('#ffffff', 0), x - s, this.hit - s * 0.62, s * 2, s * 1.24);
    }
    c.globalAlpha = 1;
  }
  ribbon(c, n) {
    if (n.state === 3 && this.t > n.t + n.dur) return;
    const { u, scene } = this, d = scene.def, held = n.state === 1;
    let a = n.t, b = n.t + n.dur; if (held) a = Math.max(this.t, n.t); else if (n.state === 2) { if (n.done) return; a = n.t + n.dur * n.held; }
    let z0 = Math.max(this.z(a), -0.16), z1 = Math.min(this.z(b), 1.45); if (z1 <= z0) return;
    const p0 = this.proj(z0), p1 = this.proj(z1), al = n.state >= 2 ? 0.3 : 1, col = n.gold ? d.gold : d.tile[1];
    const g = c.createLinearGradient(0, this.y(p1), 0, this.y(p0)); g.addColorStop(0, hex(col, 0.35)); g.addColorStop(1, hex(held ? '#ffffff' : col, held ? 0.85 : 0.62));
    c.globalAlpha = al * smooth((p0 - 0.22) * 12); this.quad(c, n.lane + 0.24, n.lane + 0.76, p0, p1, 9 * p1 * u); c.fillStyle = g; c.fill(); c.strokeStyle = hex('#ffffff', 0.75); c.lineWidth = 1.6 * u * p1; c.stroke();
    // Glühbirnen im Band, sie gehen beim Halten an
    c.globalCompositeOperation = 'lighter';
    const step = this.spb / 2, cols = ['#ffc865', '#ff7a6b', '#8fe0ff', '#b6ff9f'];
    for (let k = 1, q = n.t + step; q < b - 0.02; q += step, k++) { if (q < a) continue; const p = this.proj(this.z(q)); if (p < 0.24 || p > 1.4) continue; stamp(c, cols[k % 4], this.x(n.lane + 0.5, p), this.y(p), (held ? 27 : 15) * p * u, held ? 1 : 0.75); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  }
  link(c, n) {
    const z = this.z(n.t), p = this.proj(z); if (p < 0.24 || z < -0.15) return;
    const a = Math.min(n.lane, n.pair), b = Math.max(n.lane, n.pair), y = this.y(p) - 3 * p * this.u;
    c.globalAlpha = smooth((p - 0.24) * 9); c.strokeStyle = this.scene.def.accent; c.lineWidth = 6 * p * this.u; c.lineCap = 'round'; c.beginPath(); c.moveTo(this.x(a + 0.5, p), y); c.lineTo(this.x(b + 0.5, p), y); c.stroke();
    c.strokeStyle = '#ffffff'; c.lineWidth = 2 * p * this.u; c.stroke(); c.globalAlpha = 1;
  }
  tile(c, n) {
    const { u } = this, d = this.scene.def; let z = this.z(n.t);
    if (n.state === 2 || z < -0.24) return;
    if (n.state === 1) z = 0;
    const p0 = this.proj(z - LEN), p1 = this.proj(z + LEN), pm = this.proj(z); if (p1 < 0.2) return;
    const fade = smooth((pm - 0.235) * 10) * (n.state === 3 ? clamp(1 - (this.t - n.t - WIN.late * this.slack) * 5) : 1); if (fade <= 0) return;
    const [a, b, dk] = n.gold ? ['#fffbe0', '#ffd45c', '#c9822a'] : d.tile, l0 = n.lane + 0.06, l1 = n.lane + 0.94, r = 13 * pm * u, th = 11 * p0 * u;
    c.globalAlpha = fade * (n.state === 3 ? 0.35 : 1);
    const ya = this.y(p1), yb = this.y(p0), x = this.x(n.lane + 0.5, pm), w = this.half * 0.5 * pm;
    // Schein auf dem Eis
    if (n.state !== 3) { c.globalCompositeOperation = 'lighter'; const q = fade * (n.gold ? 0.75 : 0.42); c.globalAlpha = q; c.drawImage(glow(n.gold ? '#ffc94d' : this.tint), x - w * 0.95, ya - (yb - ya) * 0.55, w * 1.9, (yb - ya) * 2.2); c.globalCompositeOperation = 'source-over'; c.globalAlpha = fade; }
    // Vorderkante des Eisblocks
    c.save(); c.translate(0, th); this.quad(c, l0, l1, p0, p1, r); c.fillStyle = dk; c.fill(); c.restore();
    this.quad(c, l0, l1, p0, p1, r);
    const g = c.createLinearGradient(0, ya, 0, yb); g.addColorStop(0, b); g.addColorStop(0.55, mixc(a, b, 0.55)); g.addColorStop(1, a); c.fillStyle = g; c.fill();
    // Lichtkante und Glanzstreifen
    c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = 1.7 * pm * u; c.stroke();
    c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.4)'; const hh = yb - ya; c.beginPath(); c.moveTo(x - w * 0.42, ya); c.lineTo(x - w * 0.18, ya); c.lineTo(x - w * 0.42, yb); c.lineTo(x - w * 0.66, yb); c.fill(); c.beginPath(); c.moveTo(x - w * 0.1, ya); c.lineTo(x - w * 0.03, ya); c.lineTo(x - w * 0.27, yb); c.lineTo(x - w * 0.34, yb); c.fill(); c.restore();
    // Schneehaube vorn
    c.fillStyle = '#ffffff'; c.beginPath(); const xl = this.x(l0, p0) + r * 0.5, xr = this.x(l1, p0) - r * 0.5, sn = 6; c.moveTo(xl, yb - r * 0.35); c.quadraticCurveTo((xl + xr) / 2, yb - r * 0.55, xr, yb - r * 0.35);
    for (let k = sn; k > 0; k--) { const xa = lerp(xl, xr, k / sn), xb = lerp(xl, xr, (k - 1) / sn), dp = [0.75, 0.4, 0.95, 0.5, 0.8, 0.35][(k + n.id) % 6]; c.quadraticCurveTo((xa + xb) / 2, yb + th * dp * 1.7, xb, yb + th * 0.12); }
    c.fill();
    // Symbol
    const s = w * 0.36, cy = lerp(ya, yb, 0.44);
    if (n.gold) { c.save(); c.translate(x, cy); c.scale(1, 0.66); c.fillStyle = '#a85a12'; starPath(c, 0, s * 0.08, s * 0.95, 0.48); c.fill(); c.fillStyle = '#ffffff'; starPath(c, 0, -s * 0.06, s * 0.85, 0.48); c.fill(); c.restore(); }
    else { c.globalAlpha *= 0.9; c.drawImage(flake(dk, n.dur ? 1 : 0), x - s, cy - s * 0.66, s * 2, s * 1.32); }
    c.globalAlpha = 1;
  }
  hud(c, beat) {
    const { u, W, H } = this;
    // Lichterkette = Fortschritt
    c.strokeStyle = 'rgba(8,14,40,.8)'; c.lineWidth = 2.2 * u; c.beginPath(); for (let i = 0; i <= 40; i++) { const [x, y] = this.bulbXY(i / 40); c[i ? 'lineTo' : 'moveTo'](x, y - 3 * u); } c.stroke();
    const cols = ['#ffc865', '#ff7a6b', '#8fe0ff', '#ffe9b8', '#a6f0a0'];
    for (let i = 0; i < 30; i++) {
      const f = i / 29, [x, y] = this.bulbXY(f), on = clamp((this.shown - f) * 29 + 1), pop = this.bulbPop[i];
      c.fillStyle = on > 0.5 ? mixc(cols[i % 5], '#ffffff', 0.35) : '#3c4a74'; c.beginPath(); c.ellipse(x, y + 1.5 * u, (2.7 + pop * 1.5) * u, (3.9 + pop * 1.5) * u, 0, 0, TAU); c.fill();
      if (on > 0) { c.globalCompositeOperation = 'lighter'; stamp(c, cols[i % 5], x, y + 2 * u, (13 + pop * 14 + beat * 2) * u, on * 0.9); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    }
    this.need.forEach((s, i) => {
      const [x, y] = this.bulbXY((s / this.need[2]) * 0.93), got = this.starAt[i], k = got ? 1 + 0.7 * Math.max(0, 1 - (this.clockT - got) * 2) : 1;
      if (got) { c.globalCompositeOperation = 'lighter'; stamp(c, '#ffc94d', x, y + 3 * u, 32 * u * k, 0.8); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
      starPath(c, x, y + 3 * u, 12.5 * u * k, 0.5); c.lineJoin = 'round'; c.lineWidth = 3 * u; c.strokeStyle = got ? '#fff6d0' : '#dbe7ff'; c.stroke(); c.fillStyle = got ? '#ffc94d' : '#26345f'; c.fill();
    });
    // Fähnchen an der Stelle des bisherigen Rekords
    if (this.best0 > 0) { const [x, y] = this.bulbXY(this.progress(this.best0)), w = Math.sin(this.clockT * 5) * 1.6 * u; c.strokeStyle = '#ffffff'; c.lineWidth = 1.8 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + 2 * u); c.lineTo(x, y - 21 * u); c.stroke(); c.fillStyle = this.passed ? '#ffc94d' : '#ff5f7f'; c.beginPath(); c.moveTo(x, y - 21 * u); c.quadraticCurveTo(x + 8 * u, y - 23 * u + w, x + 15 * u, y - 16 * u + w); c.quadraticCurveTo(x + 7 * u, y - 14 * u, x, y - 10 * u); c.fill(); }
    // Serie und Urteil
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const cy = this.safeTop + 92 * u;
    if (this.combo > 4) { const pop = 1 + 0.12 * beat + (this.combat || 0) * 0.35; c.save(); c.translate(W / 2, cy); c.scale(pop, pop); c.font = `800 ${46 * u}px ${FONT}`; c.lineJoin = 'round'; c.lineWidth = 7 * u; c.strokeStyle = 'rgba(8,14,46,.55)'; c.strokeText(this.combo, 0, 0); c.fillStyle = this.heat > 0.6 ? '#ffe27a' : '#ffffff'; c.fillText(this.combo, 0, 0); c.restore(); }
    if (this.word) {
      const e = this.clockT - this.word.t; if (e < 0.6) { const j = this.word.j, s = backOut(e * 7) * (j === 'perfect' ? 1.1 : 1), y = cy + 45 * u - e * 8 * u; c.save(); c.globalAlpha = clamp((0.6 - e) * 5); c.translate(W / 2, y); c.scale(s, s); c.font = `800 ${29 * u}px ${FONT}`; c.lineJoin = 'round'; c.lineWidth = 6 * u; c.strokeStyle = 'rgba(8,14,46,.7)'; c.strokeText(WORD[j], 0, 0); c.fillStyle = COL[j]; c.fillText(WORD[j], 0, 0); c.restore(); }
    }
    c.globalAlpha = 1;
    if (this.banner) { const e = this.clockT - this.banner.t; if (e < 1.9) { const s = backOut(clamp(e * 4)); c.save(); c.globalAlpha = clamp((1.9 - e) * 3); c.translate(W / 2, cy + 88 * u); c.scale(s, s); c.font = `800 ${25 * u}px ${FONT}`; c.lineJoin = 'round'; c.lineWidth = 6 * u; c.strokeStyle = 'rgba(8,14,46,.8)'; c.strokeText(this.banner.text, 0, 0, W * 0.92); c.fillStyle = this.banner.c; c.fillText(this.banner.text, 0, 0, W * 0.92); c.restore(); } }
    // Einzählen
    const a = this.notes[0], lead = a ? a.t - this.t : 0;
    if (a && a.state === 0 && lead > 0.05 && lead < this.spb * 3.2 + 0.05 && !this.paused) { const k = Math.ceil(lead / this.spb), e = 1 - (lead / this.spb - (k - 1)); if (k <= 3) { c.save(); c.translate(W / 2, H * 0.47); const s = 1.35 - 0.35 * backOut(e * 3); c.scale(s, s); c.globalAlpha = clamp((1 - e) * 2.4); c.font = `800 ${104 * u}px ${FONT}`; c.lineWidth = 12 * u; c.strokeStyle = 'rgba(8,14,46,.5)'; c.lineJoin = 'round'; c.strokeText(k, 0, 0); c.fillStyle = '#ffffff'; c.fillText(k, 0, 0); c.restore(); } }
    c.globalAlpha = 1;
  }
}

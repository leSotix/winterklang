// Kleiner Software-Synthesizer. Rendert die komplette Musik des Spiels aus Formeln,
// deshalb braucht das Spiel keine Audiodateien. Läuft im Worker und in Node.

export const SR = 44100;
const TAU = Math.PI * 2;
export const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

/* ---------- Zufall (deterministisch, damit jeder Render gleich klingt) ---------- */
export function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------- Bandbegrenzte Wellenformen ---------- */
const TS = 2048;
const tables = {};
function sawTable(f) {
  const maxH = Math.max(1, Math.min(200, Math.floor(16000 / f)));
  let h = 1;
  while (h * 1.45 < maxH) h = Math.ceil(h * 1.45);
  const key = 'saw' + h;
  if (tables[key]) return tables[key];
  const t = new Float32Array(TS + 1);
  for (let k = 1; k <= h; k++) {
    const a = (k & 1 ? 1 : -1) * (2 / (Math.PI * k)) * (0.5 + 0.5 * Math.cos((Math.PI * k) / (h + 1)));
    for (let i = 0; i <= TS; i++) t[i] += a * Math.sin((TAU * k * i) / TS);
  }
  return (tables[key] = t);
}

/* ---------- Mischpult ---------- */
export class Mix {
  constructor(seconds) {
    this.n = Math.ceil(seconds * SR);
    this.L = new Float32Array(this.n);
    this.R = new Float32Array(this.n);
    this.S = new Float32Array(this.n); // Hall-Send
    this.shots = new Map();
  }
  shot(key, make) {
    let b = this.shots.get(key);
    if (!b) this.shots.set(key, (b = make()));
    return b;
  }
  add(buf, t, gain = 1, pan = 0, send = 0) {
    const o = Math.round(t * SR);
    const gl = gain * Math.cos(((pan + 1) * Math.PI) / 4) * 1.2;
    const gr = gain * Math.sin(((pan + 1) * Math.PI) / 4) * 1.2;
    const gs = gain * send;
    const from = Math.max(0, -o);
    const n = Math.min(buf.length, this.n - o);
    const { L, R, S } = this;
    for (let i = from; i < n; i++) {
      const v = buf[i];
      L[o + i] += v * gl;
      R[o + i] += v * gr;
      S[o + i] += v * gs;
    }
  }
  // Subtraktive Stimme: verstimmte Sägezähne -> Tiefpass -> Hüllkurve
  saw(t, dur, midi, o = {}) {
    const {
      gain = 0.2, pan = 0, send = 0.2, det = [-6, 6], a = 0.01, r = 0.15, s = 1, d = 0.2,
      fc = 2000, fcEnv = 0, fcDec = 0.2, q = 0.8, vib = 0, width = 0.3,
    } = o;
    const total = Math.ceil((dur + r) * SR);
    const start = Math.round(t * SR);
    const f0 = mtof(midi);
    const tab = sawTable(f0);
    const nOsc = det.length;
    const inc = det.map(c => (f0 * Math.pow(2, c / 1200) * TS) / SR);
    const ph = det.map((c, i) => ((i * 0.37 + midi * 0.13) % 1) * TS);
    const og = 1 / Math.sqrt(nOsc);
    const gl = [], gr = [];
    for (let i = 0; i < nOsc; i++) {
      const p = Math.max(-1, Math.min(1, pan + (nOsc > 1 ? ((i / (nOsc - 1)) * 2 - 1) * width : 0)));
      gl.push(Math.cos(((p + 1) * Math.PI) / 4) * 1.2 * gain * og);
      gr.push(Math.sin(((p + 1) * Math.PI) / 4) * 1.2 * gain * og);
    }
    let l1 = 0, l2 = 0, r1 = 0, r2 = 0, g = 0, a1 = 0, a2 = 0, a3 = 0;
    const k = 1 / q;
    const end = Math.min(total, this.n - start);
    const relAt = dur;
    let vm = 1;
    const { L, R, S } = this;
    for (let i = 0; i < end; i++) {
      const tt = i / SR;
      if ((i & 31) === 0) {
        const cut = Math.min(17000, fc + fcEnv * Math.exp(-tt / fcDec));
        g = Math.tan((Math.PI * cut) / SR);
        a1 = 1 / (1 + g * (g + k));
        a2 = g * a1;
        a3 = g * a2;
        vm = vib ? 1 + vib * Math.min(1, tt * 2) * Math.sin(TAU * 5.2 * tt + midi) : 1;
      }
      let e = tt < a ? tt / a : s + (1 - s) * Math.exp(-(tt - a) / d);
      if (tt > relAt) { const x = 1 - (tt - relAt) / r; e *= x * x; }
      let xl = 0, xr = 0;
      for (let j = 0; j < nOsc; j++) {
        let p = ph[j];
        const ip = p | 0;
        const v = tab[ip] + (tab[ip + 1] - tab[ip]) * (p - ip);
        xl += v * gl[j];
        xr += v * gr[j];
        p += inc[j] * vm;
        if (p >= TS) p -= TS;
        ph[j] = p;
      }
      let v3 = xl - l2, v1 = a1 * l1 + a2 * v3, v2 = l2 + a2 * l1 + a3 * v3;
      l1 = 2 * v1 - l1; l2 = 2 * v2 - l2;
      const ol = v2 * e;
      v3 = xr - r2; v1 = a1 * r1 + a2 * v3; v2 = r2 + a2 * r1 + a3 * v3;
      r1 = 2 * v1 - r1; r2 = 2 * v2 - r2;
      const or = v2 * e;
      const at = start + i;
      if (at < 0) continue;
      L[at] += ol;
      R[at] += or;
      S[at] += (ol + or) * 0.5 * send;
    }
  }
  // Freeverb-artiger Hall + weiche Begrenzung
  finish({ room = 0.84, damp = 0.35, wet = 0.9, peak = 0.89 } = {}) {
    const { L, R, S, n } = this;
    reverb(S, L, R, room, damp, wet);
    let m = 1e-6;
    for (let i = 0; i < n; i++) { const a = Math.abs(L[i]), b = Math.abs(R[i]); if (a > m) m = a; if (b > m) m = b; }
    // Gleitender Pegel statt nackter Normalisierung: einzelne Spitzen drücken nicht den ganzen Mix
    const block = 512, env = new Float32Array(Math.ceil(n / block) + 2);
    for (let b = 0; b < env.length; b++) {
      let p = 0;
      for (let i = b * block; i < Math.min(n, (b + 1) * block); i++) p = Math.max(p, Math.abs(L[i]), Math.abs(R[i]));
      env[b] = p;
    }
    const sorted = Float32Array.from(env).sort();
    const ref = Math.max(0.05, sorted[Math.floor(sorted.length * 0.9)]);
    const drive = 0.8 / ref;
    for (let i = 0; i < n; i++) {
      L[i] = Math.tanh(L[i] * drive) * peak;
      R[i] = Math.tanh(R[i] * drive) * peak;
    }
    return { L, R };
  }
}

function reverb(inp, L, R, room, damp, wet) {
  const combs = [1116, 1188, 1277, 1356, 1422, 1491, 1557, 1617];
  const alls = [556, 441, 341, 225];
  const n = inp.length;
  const pre = Math.round(0.018 * SR);
  for (let ch = 0; ch < 2; ch++) {
    const out = ch ? R : L;
    const spread = ch * 23;
    const acc = new Float32Array(n);
    for (const c of combs) {
      const len = c + spread, buf = new Float32Array(len);
      let p = 0, st = 0;
      for (let i = pre; i < n; i++) {
        const y = buf[p];
        st = y * (1 - damp) + st * damp;
        buf[p] = inp[i - pre] * 0.03 + st * room;
        if (++p >= len) p = 0;
        acc[i] += y;
      }
    }
    for (const c of alls) {
      const len = c + spread, buf = new Float32Array(len);
      let p = 0;
      for (let i = 0; i < n; i++) {
        const y = buf[p], x = acc[i];
        buf[p] = x + y * 0.5;
        acc[i] = y - x;
        if (++p >= len) p = 0;
      }
    }
    for (let i = 0; i < n; i++) out[i] += acc[i] * wet;
  }
}

/* ---------- Einzelklänge (mono, werden gecacht) ---------- */
function partials(sec, f, list, tick = 0) {
  const n = Math.ceil(sec * SR), out = new Float32Array(n);
  for (const [ratio, amp, tau, phase = 0] of list) {
    const w = (TAU * f * ratio) / SR;
    if (w > 2.6) continue;
    // rekursiver Sinus * Abklingfaktor
    const dec = Math.exp(-1 / (tau * SR));
    let re = Math.sin(phase), im = Math.cos(phase);
    const cr = Math.cos(w), ci = Math.sin(w);
    let g = amp;
    for (let i = 0; i < n; i++) {
      out[i] += re * g;
      const nr = re * cr + im * ci;
      im = im * cr - re * ci;
      re = nr;
      g *= dec;
    }
  }
  if (tick) {
    const r = rng(Math.round(f));
    for (let i = 0; i < 200 && i < n; i++) out[i] += (r() * 2 - 1) * tick * Math.exp(-i / 40);
  }
  fade(out);
  return out;
}
function fade(b, inS = 0.0012, outS = 0.06) {
  const a = Math.round(inS * SR), o = Math.min(b.length, Math.round(outS * SR));
  for (let i = 0; i < a && i < b.length; i++) b[i] *= i / a;
  for (let i = 0; i < o; i++) b[b.length - 1 - i] *= i / o;
}

export function musicbox(midi, sec = 2.2) {
  const f = mtof(midi), k = Math.pow(523 / f, 0.45);
  return partials(sec, f, [[1, 0.6, 0.75 * k], [2, 0.16, 0.4 * k], [3, 0.1, 0.22 * k], [4.08, 0.12, 0.12 * k], [6.7, 0.06, 0.05], [10.3, 0.03, 0.02]], 0.08);
}
export function glock(midi, sec = 2) {
  const f = mtof(midi), k = Math.pow(1046 / f, 0.4);
  return partials(sec, f, [[1, 0.55, 0.7 * k], [2.76, 0.2, 0.22 * k], [5.4, 0.1, 0.07 * k], [8.9, 0.05, 0.03]], 0.05);
}
export function epiano(midi, sec = 2) {
  const f = mtof(midi), n = Math.ceil(sec * SR), out = new Float32Array(n), k = Math.pow(330 / f, 0.35);
  const w = (TAU * f) / SR, w2 = (TAU * f * 14) / SR;
  const hi = w2 < 2.4 ? 0.12 : 0;
  for (let i = 0; i < n; i++) {
    const t = i / SR;
    const m = 1.1 * Math.exp(-t / (0.45 * k)) + 0.15;
    out[i] = (0.6 * Math.sin(w * i + m * Math.sin(w * i)) + hi * Math.exp(-t / 0.06) * Math.sin(w * i + 0.6 * Math.sin(w2 * i))) * Math.exp(-t / (0.85 * k));
  }
  fade(out, 0.002);
  return out;
}
export function pluck(midi, sec = 2.4, bright = 0.5) {
  const f = mtof(midi), n = Math.ceil(sec * SR), out = new Float32Array(n), r = rng(midi * 77);
  const period = SR / f - 0.5, len = Math.floor(period), frac = period - len;
  const buf = new Float32Array(len + 1);
  let lp = 0, mean = 0;
  for (let i = 0; i < len; i++) { lp += (r() * 2 - 1 - lp) * bright; buf[i] = lp; mean += lp; }
  mean /= len;
  for (let i = 0; i < len; i++) buf[i] -= mean;
  let p = 0, last = 0, ap = 0, prevIn = 0;
  const loss = Math.pow(0.001, 1 / (f * (2.6 * Math.pow(220 / f, 0.35) + 0.6)));
  const c = (1 - frac) / (1 + frac);
  for (let i = 0; i < n; i++) {
    const x = buf[p];
    const y = (x + last) * 0.5 * loss;
    last = x;
    ap = c * y + prevIn - c * ap; prevIn = y;
    buf[p] = ap;
    out[i] = x * 1.5;
    if (++p >= len) p = 0;
  }
  fade(out);
  return out;
}
export function piano(midi, sec = 2.2) {
  const f = mtof(midi), k = Math.pow(262 / f, 0.5), l = [];
  for (let h = 1; h <= 14; h++) {
    const st = h * Math.sqrt(1 + 0.0004 * h * h);
    l.push([st, (0.5 / Math.pow(h, 1.15)) * (h % 7 === 0 ? 0.3 : 1), (1.1 * k) / (1 + h * 0.28), h]);
    if (h < 5) l.push([st * 1.0012, 0.2 / h, (1.4 * k) / (1 + h * 0.2), h * 2]);
  }
  return partials(sec, f, l, 0.1);
}
export function churchBell(midi, sec = 5) {
  return partials(sec, mtof(midi), [[0.5, 0.3, 2.4], [1, 0.4, 1.6], [1.19, 0.3, 1.2], [1.5, 0.18, 0.9], [2, 0.35, 0.8], [2.66, 0.12, 0.4], [3.01, 0.1, 0.35], [4.1, 0.08, 0.2]], 0.05);
}
export function timpani(midi, sec = 1.4) {
  const b = partials(sec, mtof(midi), [[1, 0.8, 0.45], [1.5, 0.3, 0.3], [1.98, 0.2, 0.22], [2.44, 0.1, 0.15]], 0.3);
  return b;
}
// Gehaltener Ton für lange Noten: weiche Streicher/Chor-Mischung
export function sustain(midi, sec = 5) {
  const m = new Mix(sec);
  m.saw(0, sec - 0.4, midi, { gain: 0.5, det: [-9, 0, 8], a: 0.12, r: 0.38, fc: 1900 + mtof(midi), q: 0.7, vib: 0.004, width: 0 });
  return m.L;
}

/* ---------- Schlagzeug ---------- */
function noiseShot(sec, fn, seed) {
  const n = Math.ceil(sec * SR), out = new Float32Array(n), r = rng(seed);
  fn(out, n, () => r() * 2 - 1);
  fade(out, 0.0004, 0.01);
  return out;
}
export const drums = {
  kick: () => noiseShot(0.42, (o, n, r) => {
    let ph = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, f = 50 + 130 * Math.exp(-t / 0.028);
      ph += (TAU * f) / SR;
      o[i] = Math.tanh(1.6 * Math.sin(ph)) * Math.exp(-t / 0.13) + r() * 0.25 * Math.exp(-t / 0.003);
    }
  }, 1),
  snare: () => noiseShot(0.34, (o, n, r) => {
    let lp = 0, hp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR, x = r();
      lp += (x - lp) * 0.62; hp += (lp - hp) * 0.09;
      const gate = t < 0.17 ? 1 : Math.max(0, 1 - (t - 0.17) / 0.07);
      o[i] = (lp - hp) * (0.75 * Math.exp(-t / 0.05) + 0.3 * gate) + 0.5 * Math.sin(TAU * (185 * t + 1.4 * (1 - Math.exp(-t / 0.02)))) * Math.exp(-t / 0.06);
    }
  }, 2),
  clap: () => noiseShot(0.26, (o, n, r) => {
    let lp = 0, hp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR; lp += (r() - lp) * 0.4; hp += (lp - hp) * 0.14;
      let e = 0;
      for (const d of [0, 0.011, 0.023]) if (t >= d) e = Math.max(e, Math.exp(-(t - d) / 0.007));
      if (t > 0.03) e = Math.max(e, 0.6 * Math.exp(-(t - 0.03) / 0.055));
      o[i] = (lp - hp) * e * 1.4;
    }
  }, 3),
  hat: () => noiseShot(0.07, (o, n, r) => { let l = 0; for (let i = 0; i < n; i++) { const x = r(); l += (x - l) * 0.72; o[i] = (x - l) * Math.exp(-i / SR / 0.014); } }, 4),
  openhat: () => noiseShot(0.3, (o, n, r) => { let l = 0; for (let i = 0; i < n; i++) { const x = r(); l += (x - l) * 0.72; o[i] = (x - l) * Math.exp(-i / SR / 0.09); } }, 5),
  sleigh: () => noiseShot(0.32, (o, n, r) => {
    const fs = [4120, 5230, 6170, 7010, 8230, 9460, 10800];
    let l = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR; let v = 0;
      for (let k = 0; k < fs.length; k++) v += Math.sin(TAU * fs[k] * t + k * 2.1) * (0.6 + 0.4 * Math.sin(TAU * (31 + k * 7) * t));
      const x = r(); l += (x - l) * 0.6;
      const e = Math.exp(-t / 0.055) + 0.55 * (t > 0.045 ? Math.exp(-(t - 0.045) / 0.05) : 0);
      o[i] = (v * 0.07 + (x - l) * 0.35) * e * Math.min(1, t / 0.004);
    }
  }, 6),
  tamb: () => noiseShot(0.18, (o, n, r) => {
    let l = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, x = r(); l += (x - l) * 0.7; o[i] = ((x - l) * 0.7 + 0.12 * Math.sin(TAU * 7300 * t) + 0.1 * Math.sin(TAU * 9150 * t)) * Math.exp(-t / 0.04); }
  }, 7),
  crash: () => noiseShot(2.4, (o, n, r) => {
    let l = 0;
    for (let i = 0; i < n; i++) { const t = i / SR, x = r(); l += (x - l) * 0.5; o[i] = (x - l) * (0.6 * Math.exp(-t / 0.5) + 0.4 * Math.exp(-t / 0.05)); }
  }, 8),
  swell: () => noiseShot(2, (o, n, r) => { let l = 0; for (let i = 0; i < n; i++) { const t = i / n, x = r(); l += (x - l) * 0.55; o[i] = (x - l) * t * t * t * 0.7; } }, 9),
};

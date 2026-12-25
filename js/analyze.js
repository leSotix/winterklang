// Hört eine eigene Audiodatei ab und schreibt dazu passende Noten:
// Anschläge finden -> Tempo schätzen -> Schläge verfolgen -> Steine verteilen
import { Chart } from './noten.js';

function fft(re, im) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) {
    const a = (-2 * Math.PI) / len, wr = Math.cos(a), wi = Math.sin(a), h = len >> 1;
    for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let k = i; k < i + h; k++) { const xr = re[k + h] * cr - im[k + h] * ci, xi = re[k + h] * ci + im[k + h] * cr; re[k + h] = re[k] - xr; im[k + h] = im[k] - xi; re[k] += xr; im[k] += xi; const t = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = t; } }
  }
}
function norm(a, win) { // lokalen Mittelwert abziehen, Rest skalieren
  const n = a.length, o = new Float32Array(n), cs = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) cs[i + 1] = cs[i] + a[i];
  let v = 0;
  for (let i = 0; i < n; i++) { const l = Math.max(0, i - win), r = Math.min(n, i + win + 1); o[i] = Math.max(0, a[i] - ((cs[r] - cs[l]) / (r - l)) * 1.05); v += o[i] * o[i]; }
  const s = Math.sqrt(v / n) || 1; for (let i = 0; i < n; i++) o[i] /= s;
  return o;
}
// data: mono, sr ~22050
export function analyze(data, sr, { level = 0, dens = 0 } = {}) {
  const N = 1024, hop = 256, F = Math.floor((data.length - N) / hop), fps = sr / hop;
  if (F < fps * 15) throw new Error('Der Song ist zu kurz. Er braucht mindestens 15 Sekunden.');
  const wnd = new Float32Array(N); for (let i = 0; i < N; i++) wnd[i] = 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / N);
  const edges = []; for (let f = 60; f < Math.min(9500, sr / 2); f *= 1.26) edges.push(Math.max(1, Math.round((f * N) / sr)));
  const B = edges.length - 1, prev = new Float32Array(B), all = new Float32Array(F), mid = new Float32Array(F), low = new Float32Array(F), pitch = new Float32Array(F), en = new Float32Array(F);
  const re = new Float32Array(N), im = new Float32Array(N);
  for (let f = 0; f < F; f++) {
    for (let i = 0; i < N; i++) { re[i] = data[f * hop + i] * wnd[i]; im[i] = 0; }
    fft(re, im);
    let pk = 0, pb = 0;
    for (let b = 0; b < B; b++) {
      let e = 0; for (let k = edges[b]; k < Math.max(edges[b] + 1, edges[b + 1]); k++) e += Math.hypot(re[k], im[k]);
      const v = Math.log1p(e * 3), d = Math.max(0, v - prev[b]); prev[b] = v;
      const hz = (edges[b] * sr) / N; all[f] += d; if (hz > 280 && hz < 4200) mid[f] += d; if (hz < 160) low[f] += d; en[f] += v;
    }
    for (let k = Math.round((250 * N) / sr); k < (1400 * N) / sr; k++) { const m = Math.hypot(re[k], im[k]); if (m > pk) { pk = m; pb = k; } }
    pitch[f] = pb ? 69 + 12 * Math.log2((pb * sr) / N / 440) : 60;
  }
  const o = norm(all, Math.round(fps * 0.4)), om = norm(mid, Math.round(fps * 0.4)), ol = norm(low, Math.round(fps * 0.4));
  const env = new Float32Array(F); for (let i = 1; i < F - 1; i++) env[i] = 0.25 * o[i - 1] + 0.5 * o[i] + 0.25 * o[i + 1] + 0.5 * ol[i];

  // Tempo: Autokorrelation mit Vorliebe für tanzbare 110 bpm, zusammen mit den Vielfachen
  const ac = lag => { let s = 0; const l0 = Math.floor(lag), fr = lag - l0; for (let i = 0; i + l0 + 1 < F; i++) s += env[i] * (env[i + l0] * (1 - fr) + env[i + l0 + 1] * fr); return s / (F - lag); };
  let bpm = 120, bs = -1;
  for (let b = 66; b <= 190; b += 0.5) { const L = (60 * fps) / b, s = (ac(L) + 0.6 * ac(2 * L) + 0.35 * ac(4 * L)) * Math.exp(-0.5 * Math.pow(Math.log2(b / 112) / 0.75, 2)); if (s > bs) { bs = s; bpm = b; } }
  bs = -1; const b0 = bpm; for (let b = b0 - 1; b <= b0 + 1; b += 0.05) { const L = (60 * fps) / b; let s = 0; for (const m of [1, 2, 4, 8, 16]) s += ac(L * m); if (s > bs) { bs = s; bpm = b; } }

  // Schläge per dynamischer Programmierung verfolgen: folgt auch leichten Schwankungen
  const P = (60 * fps) / bpm, sc = new Float32Array(F), from = new Int32Array(F).fill(-1);
  for (let i = 0; i < F; i++) {
    let best = 0, bi = -1;
    for (let j = Math.max(0, Math.round(i - 1.35 * P)); j <= i - 0.7 * P; j++) { const q = Math.log((i - j) / P), v = sc[j] - 160 * q * q; if (v > best || bi < 0) { best = v; bi = j; } }
    sc[i] = env[i] + (bi >= 0 ? Math.max(0, best) : 0); from[i] = best > 0 ? bi : -1;
  }
  let e = F - 1; for (let i = Math.floor(F - 1.2 * P); i < F; i++) if (sc[i] > sc[e]) e = i;
  const beats = []; while (e >= 0) { beats.unshift(e); e = from[e]; }
  while (beats[0] - P > 0) beats.unshift(Math.round(beats[0] - P));

  // Achtel-Raster mit Anschlagstärke
  const near = (arr, i, w) => { let m = 0, a = i; for (let k = Math.max(0, i - w); k <= Math.min(F - 1, i + w); k++) if (arr[k] > m) { m = arr[k]; a = k; } return [m, a]; };
  const w = Math.max(2, Math.round(0.042 * fps)), slots = [];
  // Welcher Schlag ist die Eins? Der mit dem kräftigsten Bass
  const ph = [0, 0, 0, 0]; beats.forEach((b, i) => { ph[i % 4] += near(ol, b, w)[0]; }); const one = ph.indexOf(Math.max(...ph));
  for (let i = 0; i < beats.length - 1; i++) for (const h of [0, 1]) {
    const f = Math.round(beats[i] + (h * (beats[i + 1] - beats[i])) / 2), [m, a] = near(om, f, w), [m2] = near(o, f, w);
    slots.push({ f, t: ((f + (a - f) * (m > 0.8 ? 0.6 : 0)) * hop + N / 2) / sr, s: (0.65 * m + 0.35 * m2) * (h ? 0.72 : 1.15), h, down: !h && (i - one + 4) % 4 === 0, p: pitch[Math.min(F - 1, f + 4)] });
  }
  // Je Takt-Doppel die stärksten Anschläge wählen, so bleibt die Dichte gleichmäßig
  const nps = ([1.9, 2.35, 2.45, 2.1][level] || 2.1) * [1, 1.4, 1.85][dens], group = 16, emax = Math.max(...en), picked = [];
  const minGap = dens ? [0, 0.17, 0.13][dens] : level === 0 ? 0.3 : 0.2;
  for (let g = 0; g < slots.length; g += group) {
    const part = slots.slice(g, g + group), sec = part.length * (P / 2 / fps);
    const loud = part.reduce((s, x) => s + en[Math.min(F - 1, x.f)], 0) / part.length / emax;
    const want = Math.round(nps * sec * Math.min(1.12, 0.35 + loud * 0.85)), pick = [];
    for (const x of part.slice().sort((a, b) => b.s - a.s)) { if (pick.length >= want || x.s < 0.25) break; if (pick.every(y => Math.abs(y.t - x.t) >= minGap)) pick.push(x); }
    picked.push(...pick);
  }
  picked.sort((a, b) => a.t - b.t);
  const dur = data.length / sr, ch = new Chart(60), spb = 60 / bpm, list = picked.filter((x, i) => x.t > 1.3 && x.t < dur - 2.2 && (!i || x.t - picked[i - 1].t >= minGap * 0.85));
  let lastHold = -9;
  list.forEach((x, i) => {
    const gap = (list[i + 1] ? list[i + 1].t : x.t + 2) - x.t, tile = { b: x.t, nd: gap, m: Math.round(x.p), notes: [{ dt: 0, m: Math.round(x.p), v: 1 }], hold: 0 };
    if (gap > spb * 1.45 && gap > 0.62) tile.hold = Math.min(gap - 0.28, spb * 3);
    else if (x.down && i % 7 === 3 && x.t - lastHold > spb * 7) tile.hold = Math.max(0.55, spb * 1.6);
    if (tile.hold) lastHold = x.t;
    if (level && x.down && x.s > (dens ? 0.9 : 1.4) && !tile.hold && (dens || i % 2 === 0) && gap > 0.2) tile.double = true;
    ch.tiles.push(tile);
  });
  const notes = ch.build(77 + level, 22);
  return { bpm, beat0: (beats[one] * hop + N / 2) / sr, notes };
}

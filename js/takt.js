// Aus mitgetippten Schlägen wird ein Level: Tempo schätzen -> Schlagraster -> Steine verteilen
// (für YouTube-Videos im eingebetteten Player, deren Ton das Spiel nicht abhören darf)
import { Chart } from './noten.js';
import { rng } from './synth.js';
export const LEN = 120, MIN = 16; // längstes Level in Sekunden, so viele Tipps braucht es mindestens

const med = a => { const s = a.slice().sort((x, y) => x - y); return s[s.length >> 1]; };
function line(pts) { // Ausgleichsgerade t = a + b·k
  let s = 0, sk = 0, st = 0, kk = 0, kt = 0; for (const [k, t] of pts) { s++; sk += k; st += t; kk += k * k; kt += k * t; }
  const d = s * kk - sk * sk; if (Math.abs(d) < 1e-9) return null; const b = (s * kt - sk * st) / d; return { a: (st - b * sk) / s, b };
}
// taps: Zeiten im Song in Sekunden. Antwort: { P Schlagdauer, a, sd Streuung, pts, until } oder null
export function fit(taps) {
  const t = taps.slice().sort((x, y) => x - y); if (t.length < 4) return null;
  const gaps = t.slice(1).map((x, i) => x - t[i]).filter(g => g > 0.18); if (gaps.length < 3) return null;
  const m = med(gaps); let k = 0, pts = [[0, t[0]]];
  // Doppelte Tipps fallen weg, ausgelassene Schläge werden mitgezählt
  for (const x of t.slice(1)) { const g = x - pts[pts.length - 1][1]; if (g < 0.55 * m) continue; k += Math.max(1, Math.round(g / m)); pts.push([k, x]); }
  let l = line(pts); if (!l) return null; const off = ([i, x]) => x - l.a - l.b * i;
  const good = pts.filter(p => Math.abs(off(p)) < 0.3 * l.b); if (good.length > 5 && good.length < pts.length) { pts = good; l = line(pts); }
  const n = pts.length, sd = Math.sqrt(pts.reduce((s, p) => s + off(p) ** 2, 0) / Math.max(1, n - 2)), P = l.b;
  // So weit darf das Raster über den letzten Tipp hinaus laufen, bis der Fehler stören würde (45 ms)
  const s = Math.max(0.018, sd), mid = pts.reduce((q, p) => q + p[0], 0) / n, sp = pts.reduce((q, p) => q + (p[0] - mid) ** 2, 0), d = Math.sqrt(Math.max(0, ((0.045 / s) ** 2 - 1 / n) * sp));
  // Hängen benachbarte Abweichungen zusammen, schwankt der Song selbst und nicht nur der Finger
  let num = 0, den = 1e-9; pts.forEach((p, i) => { den += off(p) ** 2; if (i) num += off(p) * off(pts[i - 1]); }); const sway = n > 20 && sd > 0.024 && num / den > 0.4;
  const lastK = pts[n - 1][0]; return { P, a: l.a, sd, pts, sway, until: l.a + P * (sway ? lastK + 8 : Math.max(lastK + 2, mid + d)) };
}
// Schlagzeiten zwischen from und to. Schwankt das Tempo, folgt das Raster den Tipps
export function grid(f, from, to) {
  const { P, a, pts, sway } = f, last = pts[pts.length - 1][0], out = [];
  const at = k => { if (!sway) return a + P * k; const c = Math.min(last, Math.max(0, k)); let s = 0, g = 0; for (const [i, t] of pts) { const w = Math.exp(-0.5 * ((i - c) / 4) ** 2); s += w * (t - a - P * i); g += w; } return a + P * k + (g > 0.01 ? s / g : 0); };
  for (let k = Math.floor((from - a) / P) - 4; k < (to - a) / P + 8; k++) { const t = at(k); if (t >= from && t <= to && (!out.length || t - out[out.length - 1].t > P * 0.5)) out.push({ k, t }); }
  return out;
}
const W = [1, 0.3, 0.72, 0.42, 0.9, 0.34, 0.76, 0.52];
// beats aus grid(), start: Nullpunkt der Rundenzeit im Video
export function chart(beats, { start = 0, level = 0, dens = 0, seed = 1 } = {}) {
  if (beats.length < 8) return [];
  const P = (beats[beats.length - 1].t - beats[0].t) / (beats[beats.length - 1].k - beats[0].k), minGap = [0.25, 0.17, 0.13][dens], nps = 2 * [1, 1.4, 1.85][dens], bars = new Map(), tiles = [];
  beats.forEach((b, i) => {
    const n = Math.floor(b.k / 4), h = (((b.k % 4) + 4) % 4) * 2, nx = beats[i + 1]; if (!bars.has(n)) bars.set(n, []);
    bars.get(n).push({ t: b.t, h }); if (nx && nx.k === b.k + 1 && P / 2 >= minGap) bars.get(n).push({ t: (b.t + nx.t) / 2, h: h + 1 });
  });
  // Takte wiederholen sich nach dem Muster A B A C, alle acht Takte kommt ein neues
  for (const [n, slots] of bars) {
    const pos = ((n % 4) + 4) % 4, r = rng(seed * 97 + ((Math.floor(n / 8) % 3) + 3) * 13 + [1, 2, 1, 3][pos]), sc = W.map(w => w + (r() - 0.5) * 0.6), pitch = W.map(() => 60 + Math.round(r() * 16));
    const want = Math.max(2, Math.round(nps * P * 4)), hold = pos === 3, list = slots.filter(x => !hold || x.h <= 4);
    const pick = list.slice().sort((x, y) => (hold && y.h === 4) - (hold && x.h === 4) || sc[y.h] - sc[x.h]).slice(0, want).sort((x, y) => x.t - y.t);
    for (const x of pick) tiles.push({ b: x.t - start, m: pitch[x.h], notes: [{ dt: 0, m: pitch[x.h], v: 1 }], hold: hold && x.h === 4 ? P * 2.4 : 0, double: x.h === 0 && (dens > 1 || (dens ? n % 2 === 0 : level > 0 && pos === 0)) || (dens > 1 && x.h === 4 && !hold) });
  }
  tiles.sort((x, y) => x.b - y.b); tiles.forEach((x, i) => { x.nd = (tiles[i + 1] ? tiles[i + 1].b : x.b + 2) - x.b; if (x.hold) x.hold = Math.max(0, Math.min(x.hold, x.nd - 0.28)); if (x.hold < 0.4) x.hold = 0; });
  const ch = new Chart(60); ch.dens = 0; ch.tiles = tiles; return ch.build(77 + level, 22);
}

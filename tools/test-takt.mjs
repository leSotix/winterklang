// Prüft die Takterkennung mit simulierten Tippern: Tempo, Zittern, Aussetzer, Doppeltipps, Tempodrift
import { fit, grid, chart, LEN } from '../js/takt.js';
import { rng } from '../js/synth.js';
let bad = 0; const no = m => { bad++; console.log('  FEHLER', m); }, gauss = r => Math.sqrt(-2 * Math.log(r() + 1e-9)) * Math.cos(6.283 * r());
for (const [name, bpm, sd, n, drift, skip] of [['ruhig', 72, 0.02, 20, 0, 0], ['Pop', 107.6, 0.025, 32, 0, 0], ['Pop kurz', 107.6, 0.025, 16, 0, 0], ['flott', 150, 0.022, 40, 0, 0.08], ['schnell', 184, 0.02, 48, 0, 0], ['wacklig', 120, 0.045, 40, 0, 0.05], ['Schlagzeuger', 118, 0.02, 120, 0.02, 0]]) {
  let worst = [], len = [];
  for (let s = 1; s <= 200; s++) {
    const r = rng(s * 7 + n), P = 60 / bpm, truth = k => 10 + k * P + drift * Math.sin(k / 14) * P * 4, taps = [];
    for (let k = 0; k < n; k++) { if (k > 2 && r() < skip) continue; taps.push(truth(k) + gauss(r) * sd); if (r() < 0.02) taps.push(truth(k) + 0.09); }
    const f = fit(taps); if (!f) { no(name + ': nicht erkannt'); break; }
    const end = Math.min(f.until, 10 + LEN), g = grid(f, 10, end); let m = 0; for (const b of g) { let q = 1; for (let k = Math.max(0, b.k - 3); k <= b.k + 3; k++) q = Math.min(q, Math.abs(b.t - truth(k))); m = Math.max(m, q); } worst.push(m); len.push(end - 10);
  }
  worst.sort((a, b) => a - b); len.sort((a, b) => a - b); const q95 = worst[190] * 1000, md = len[100];
  console.log(`${name.padEnd(13)} ${bpm} bpm, ${n} Tipps: Level ${md.toFixed(0)} s, größter Fehler Median ${(worst[100] * 1000).toFixed(0)} ms, 95 % unter ${q95.toFixed(0)} ms`); if (q95 > 130) no(name + ': zu ungenau');
}
for (const bpm of [70, 107, 128, 160, 190]) for (const dens of [0, 1, 2]) {
  const P = 60 / bpm, beats = Array.from({ length: Math.floor(118 / P) }, (_, k) => ({ k, t: 2.5 + k * P })), notes = chart(beats, { dens, level: 2, seed: 5 }), busy = [-9, -9, -9, -9]; let clash = 0, gap = 9, pt = -9;
  for (const x of notes) { if (x.t < busy[x.lane] - 1e-6) clash++; busy[x.lane] = x.t + x.dur + 0.08; if (x.t - pt > 1e-4) { if (pt > 0) gap = Math.min(gap, x.t - pt); pt = x.t; } }
  const nps = new Set(notes.map(x => x.t)).size / 118; console.log(`${bpm} bpm, Dichte ${dens}: ${notes.length} Steine, ${nps.toFixed(2)}/s, kleinster Abstand ${(gap * 1000).toFixed(0)} ms, Halten ${notes.filter(x => x.dur).length}, Doppel ${notes.filter(x => x.pair !== undefined).length / 2}, Bahnen ${[0, 1, 2, 3].map(l => notes.filter(x => x.lane === l).length)}`);
  if (clash) no(`${clash} Konflikte`); if (gap < 0.125) no('zu dicht'); if (notes.some(x => !(x.t >= 0) || x.lane < 0 || x.lane > 3)) no('ungültige Steine');
}
console.log(bad ? `${bad} Fehler` : 'Alles in Ordnung'); process.exit(bad ? 1 : 0);

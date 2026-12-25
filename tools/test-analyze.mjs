// Prüft die Song-Analyse an den eigenen Liedern, deren Tempo bekannt ist
import { renderSong } from '../js/songs.js';
import { analyze } from '../js/analyze.js';
import { SR } from '../js/synth.js';
let bad = 0;
const only = process.argv.slice(2).filter(a => !a.startsWith('--')), dens = +(process.argv.find(a => a.startsWith('--dichte=')) || '=0').split('=')[1];
for (const id of only.length ? only : ['jingle', 'shchedryk', 'halls', 'silent']) for (const level of [0, 2]) {
  const s = renderSong(id), L = s.L.slice(), tap = new Map(s.tap);
  for (const x of s.notes) for (const y of x.notes) { const b = tap.get(y.m), o = Math.round((x.t + y.dt) * SR); for (let i = 0; i < b.length && o + i < L.length; i++) L[o + i] += b[i] * 0.5; }
  const m = new Float32Array(L.length >> 1); for (let i = 0; i < m.length; i++) m[i] = (L[2 * i] + L[2 * i + 1]) / 2;
  const t0 = performance.now(), r = analyze(m, SR / 2, { level, dens }), ms = performance.now() - t0, spb = 60 / s.bpm;
  const ratio = r.bpm / s.bpm, err = r.notes.map(n => { const g = n.t / (spb / 2); return Math.abs(g - Math.round(g)) * (spb / 2) * 1000; }).sort((a, b) => a - b);
  let clash = 0; for (let i = 0; i < r.notes.length; i++) for (let j = i + 1; j < Math.min(r.notes.length, i + 12); j++) { const a = r.notes[i], b = r.notes[j]; if (a.lane === b.lane && b.t < a.t + a.dur + 0.1) clash++; }
  if (clash) bad++;
  console.log(id, 'L' + (level + 1), `bpm ${r.bpm.toFixed(2)} (wahr ${s.bpm}, x${ratio.toFixed(3)})`, `Steine ${r.notes.length}`, `${(r.notes.length / s.seconds).toFixed(2)}/s`, `Halten ${r.notes.filter(n => n.dur).length}`, `Fehler median ${err[err.length >> 1].toFixed(0)}ms p90 ${err[Math.floor(err.length * 0.9)].toFixed(0)}ms`, `Konflikte ${clash}`, `${ms | 0}ms`);
}
process.exit(bad ? 1 : 0);

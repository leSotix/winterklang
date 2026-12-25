// Rendert alle Lieder, prüft Charts und Pegel. Mit --wav werden Vorschau-Dateien geschrieben.
import { writeFileSync, mkdirSync } from 'node:fs';
import { renderSong, SONGS } from '../js/songs.js';
import { SR } from '../js/synth.js';
const speed = +(process.argv.find(a => a.startsWith('--tempo=')) || '=1').split('=')[1];
const dens = +(process.argv.find(a => a.startsWith('--dichte=')) || '=0').split('=')[1];
const wav = process.argv.includes('--wav');
let bad = 0;
const fail = m => { bad++; console.log('  FEHLER', m); };
for (const id of Object.keys(SONGS)) {
  const t0 = performance.now(), s = renderSong(id, speed, dens), ms = performance.now() - t0;
  let pk = 0, sum = 0, nan = 0;
  for (let i = 0; i < s.L.length; i++) { const v = s.L[i]; if (v !== v) nan++; pk = Math.max(pk, Math.abs(v)); sum += v * v; }
  const n = s.notes, db = x => (20 * Math.log10(x)).toFixed(1);
  console.log(`${id}: ${s.seconds.toFixed(1)}s, Render ${ms | 0}ms, Peak ${db(pk)}dB, RMS ${db(Math.sqrt(sum / s.L.length))}dB, Steine ${n.length}, Bahnen ${[0, 1, 2, 3].map(l => n.filter(x => x.lane === l).length)}, Halten ${n.filter(x => x.dur).length}, Doppel ${n.filter(x => x.pair !== undefined).length / 2}, Gold ${n.filter(x => x.gold).length}`);
  if (nan) fail('NaN im Audio ' + nan);
  if (n.length) {
    let minGap = 9, maxDens = 0;
    for (let i = 0; i < n.length; i++) {
      const a = n[i];
      if (a.t < 1.5) fail('erster Stein zu früh ' + a.t);
      for (let j = i + 1; j < n.length; j++) {
        const b = n[j];
        if (b.lane === a.lane && b.t < a.t + a.dur + 0.1) fail(`Überlappung Bahn ${a.lane} bei ${a.t.toFixed(2)}/${b.t.toFixed(2)}`);
        if (b.t - a.t > 0.001) minGap = Math.min(minGap, b.t - a.t);
      }
      maxDens = Math.max(maxDens, n.filter(x => x.t >= a.t && x.t < a.t + 2).length / 2);
      const act = n.filter(x => x.t <= a.t + 1e-4 && x.t + x.dur >= a.t - 1e-4).length;
      if (act > 2) fail(`${act} Finger gleichzeitig bei ${a.t.toFixed(2)}`);
    }
    console.log(`  erster ${n[0].t.toFixed(2)}s, letzter ${n[n.length - 1].t.toFixed(2)}s, kleinster Abstand ${(minGap * 1000) | 0}ms, max ${maxDens}/s, Schnitt ${(n.length / (n[n.length - 1].t - n[0].t)).toFixed(2)}/s`);
  }
  if (wav) {
    // inkl. perfekt gespielter Melodie
    const N = s.L.length, L = s.L.slice(), R = s.R.slice(), tap = new Map(s.tap);
    for (const x of n) for (const y of x.notes) { const b = tap.get(y.m), o = Math.round((x.t + y.dt) * SR); for (let i = 0; i < b.length && o + i < N; i++) { L[o + i] += b[i] * 0.5 * y.v; R[o + i] += b[i] * 0.5 * y.v; } }
    const buf = Buffer.alloc(44 + N * 4);
    buf.write('RIFF', 0); buf.writeUInt32LE(36 + N * 4, 4); buf.write('WAVEfmt ', 8); buf.writeUInt32LE(16, 16); buf.writeUInt16LE(1, 20); buf.writeUInt16LE(2, 22); buf.writeUInt32LE(SR, 24); buf.writeUInt32LE(SR * 4, 28); buf.writeUInt16LE(4, 32); buf.writeUInt16LE(16, 34); buf.write('data', 36); buf.writeUInt32LE(N * 4, 40);
    const c = v => Math.max(-32768, Math.min(32767, v * 28000)) | 0;
    for (let i = 0; i < N; i++) { buf.writeInt16LE(c(L[i]), 44 + i * 4); buf.writeInt16LE(c(R[i]), 46 + i * 4); }
    const dir = process.argv[process.argv.indexOf('--wav') + 1]; mkdirSync(dir, { recursive: true });
    writeFileSync(`${dir}/${id}.wav`, buf);
  }
}
process.exit(bad ? 1 : 0);

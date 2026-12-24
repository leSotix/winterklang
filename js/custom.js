// Eigene Songs: Datei vom Gerät laden, auf Spiellänge kürzen, Noten erzeugen
import { audio, work } from './audio.js';
import { save, persist, putSong, getSong, delSong } from './store.js';
export const MAX_SEC = 125;
const ready = new Map();

function decode(buf) {
  return new Promise((ok, no) => { const p = audio.ctx.decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no); });
}
async function build(level, bytes, speed) {
  const full = await decode(bytes.slice(0)), sr = full.sampleRate, ctx = audio.ctx;
  // Stille am Anfang überspringen
  const a = full.getChannelData(0); let s0 = 0; const lim = Math.min(a.length, sr * 12);
  while (s0 < lim && Math.abs(a[s0]) < 0.008) s0++;
  s0 = s0 >= lim ? 0 : Math.max(0, s0 - Math.round(sr * 0.05));
  const n = Math.min(full.length - s0, Math.round(Math.min(MAX_SEC, 150 * speed) * sr)), cut = full.length - s0 > n, ch = Math.min(2, full.numberOfChannels); let music = ctx.createBuffer(ch, n, sr);
  let peak = 0.05;
  for (let c = 0; c < ch; c++) { const d = music.getChannelData(c); d.set(full.getChannelData(c).subarray(s0, s0 + n)); for (let i = 0; i < n; i += 7) peak = Math.max(peak, Math.abs(d[i])); }
  const fade = Math.round(sr * 3), k = Math.min(1.8, 0.82 / peak);
  for (let c = 0; c < ch; c++) { const d = music.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= k; if (cut) for (let i = 0; i < fade; i++) d[n - 1 - i] *= i / fade; }
  // Mono und halbe Abtastrate für die Analyse
  const st = Math.max(1, Math.round(sr / 22050)), m = new Float32Array(Math.floor(n / st)), L = music.getChannelData(0), R = music.getChannelData(ch - 1);
  for (let i = 0; i < m.length; i++) { let v = 0; for (let j = 0; j < st; j++) v += L[i * st + j] + R[i * st + j]; m[i] = v / (2 * st); }
  const r = await work('analyze', { data: m, sr: sr / st, opts: { level } });
  if (r.notes.length < 12) throw new Error('In dieser Datei ist kein klarer Rhythmus zu erkennen.');
  if (speed !== 1) {
    const s = await work('stretch', { L: music.getChannelData(0), R: music.getChannelData(ch - 1), sr, speed });
    music = ctx.createBuffer(2, s.L.length, sr); music.getChannelData(0).set(s.L); music.getChannelData(1).set(s.R);
    for (const x of r.notes) { x.t /= speed; x.dur /= speed; for (const y of x.notes) y.dt /= speed; }
  }
  return { id: 'eigen' + level, bpm: r.bpm * speed, beats: 4, beat0: r.beat0 / speed, seconds: music.length / sr, notes: r.notes, music };
}
export async function importSong(level, file) {
  audio.init();
  const bytes = await file.arrayBuffer();
  let song;
  try { song = await build(level, bytes, save.speed); } catch (e) {
    if (/kurz|Rhythmus/.test(String(e && e.message))) throw e;
    throw new Error('Diese Datei lässt sich nicht abspielen. MP3, M4A und WAV funktionieren, kopiergeschützte Streaming-Titel nicht.');
  }
  await putSong(level, { name: file.name, bytes });
  save.custom[level] = file.name.replace(/\.[^.]+$/, ''); persist();
  ready.clear(); ready.set(level + '@' + save.speed, song);
  return song;
}
export async function customSong(level) {
  const key = level + '@' + save.speed; if (ready.has(key)) return ready.get(key);
  const r = await getSong(level); if (!r) { delete save.custom[level]; persist(); return null; }
  ready.clear(); const s = await build(level, r.bytes, save.speed); ready.set(key, s); return s;
}
export async function removeSong(level) { ready.clear(); delete save.custom[level]; persist(); try { await delSong(level); } catch { /* war schon weg */ } }

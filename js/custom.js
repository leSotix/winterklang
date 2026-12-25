// Eigene Level: Tondatei auf Spiellänge kürzen, Noten erzeugen, auf dem Gerät speichern
import { audio, work } from './audio.js';
import { save, persist, putSong, getSong, delSong } from './store.js';
import { DIFFS } from './levels.js';
import { fit, grid, chart, LEN } from './takt.js';
export const MAX_SEC = 125;
const ready = new Map();

function decode(buf) {
  return new Promise((ok, no) => { const p = audio.ctx.decodeAudioData(buf, ok, no); if (p && p.then) p.then(ok, no); });
}
async function build(o, bytes, diff) {
  const { speed, dens } = DIFFS[diff];
  const full = await decode(bytes.slice(0)), sr = full.sampleRate, ctx = audio.ctx;
  // Stille am Anfang überspringen
  const a = full.getChannelData(0); let s0 = 0; const lim = Math.min(a.length, sr * 12);
  while (s0 < lim && Math.abs(a[s0]) < 0.008) s0++;
  s0 = s0 >= lim ? 0 : Math.max(0, s0 - Math.round(sr * 0.05));
  if (o.from) { s0 = Math.round(o.from * sr); if (s0 > full.length - sr * 15) throw new Error('Der Anfang liegt zu weit hinten. Danach müssen noch mindestens 15 Sekunden Musik kommen.'); }
  const n = Math.min(full.length - s0, Math.round(Math.min(MAX_SEC, 150 * speed) * sr)), cut = full.length - s0 > n, ch = Math.min(2, full.numberOfChannels); let music = ctx.createBuffer(ch, n, sr);
  let peak = 0.05;
  for (let c = 0; c < ch; c++) { const d = music.getChannelData(c); d.set(full.getChannelData(c).subarray(s0, s0 + n)); for (let i = 0; i < n; i += 7) peak = Math.max(peak, Math.abs(d[i])); }
  const fade = Math.round(sr * 3), k = Math.min(1.8, 0.82 / peak);
  for (let c = 0; c < ch; c++) { const d = music.getChannelData(c); for (let i = 0; i < n; i++) d[i] *= k; if (cut) for (let i = 0; i < fade; i++) d[n - 1 - i] *= i / fade; }
  // Mono und halbe Abtastrate für die Analyse
  const st = Math.max(1, Math.round(sr / 22050)), m = new Float32Array(Math.floor(n / st)), L = music.getChannelData(0), R = music.getChannelData(ch - 1);
  for (let i = 0; i < m.length; i++) { let v = 0; for (let j = 0; j < st; j++) v += L[i * st + j] + R[i * st + j]; m[i] = v / (2 * st); }
  const r = await work('analyze', { data: m, sr: sr / st, opts: { level: o.scene, dens } });
  if (r.notes.length < 12) throw new Error('In diesem Song ist kein klarer Rhythmus zu erkennen.');
  if (speed !== 1) {
    const s = await work('stretch', { L: music.getChannelData(0), R: music.getChannelData(ch - 1), sr, speed });
    music = ctx.createBuffer(2, s.L.length, sr); music.getChannelData(0).set(s.L); music.getChannelData(1).set(s.R);
    for (const x of r.notes) { x.t /= speed; x.dur /= speed; for (const y of x.notes) y.dt /= speed; }
  }
  return { id: o.id, bpm: r.bpm * speed, beats: 4, beat0: r.beat0 / speed, seconds: music.length / sr, notes: r.notes, music };
}
// Neues Level aus einer Tondatei. Erst wenn die Noten stehen, wird gespeichert
export async function addLevel({ name, scene, bytes, from = 0 }) {
  audio.init(); const id = 'e' + Date.now().toString(36), o = { id, name, scene, key: id, from, stars: 0, fails: 0 }; let song;
  try { song = await build(o, bytes, save.diff); } catch (e) {
    if (/kurz|Rhythmus|Anfang/.test(String(e && e.message))) throw e;
    throw new Error('Diese Datei lässt sich nicht abspielen. MP3, M4A und WAV funktionieren, kopiergeschützte Streaming-Titel nicht.');
  }
  try { await putSong(o.key, { name, bytes }); } catch { throw new Error('Auf dem Gerät ist kein Platz mehr für den Song. Lösch ein älteres Level und probier es noch einmal.'); }
  save.own.push(o); persist(); ready.clear(); ready.set(id + '@' + save.diff, song); return { level: o, song };
}
// Level zu einem YouTube-Video: gespeichert werden nur Link und Takt, der Ton kommt beim Spielen von YouTube
export function tubeSong(o, diff) {
  const { speed, dens } = DIFFS[diff], { id, from, end, taps } = o.tube, f = fit(taps), beats = f ? grid(f, from, end) : [], seed = [...id].reduce((s, c) => (s * 31 + c.charCodeAt(0)) % 9973, 7);
  const notes = chart(beats, { start: from, level: o.scene, dens, seed }).filter(n => n.t > 2.2 && n.t + n.dur < end - from - 0.5); if (notes.length < 12) throw new Error('Dafür war der Takt zu kurz. Tipp noch etwas länger mit.');
  const one = beats.find(b => b.k % 4 === 0) || beats[0]; for (const x of notes) { x.t /= speed; x.dur /= speed; for (const y of x.notes) y.dt /= speed; }
  return { id: o.id, bpm: (60 / f.P) * speed, beats: 4, beat0: (one.t - from) / speed, seconds: (end - from) / speed + 2, notes, music: null, tube: { id, from, speed } };
}
// span: von wo bis wo das Level im Video reicht. Lange Vorspiele fallen weg
export function span(f, taps, from, length) { const a = Math.max(from, Math.min(...taps) - 4); return { from: a, end: Math.min(f.until, a + LEN, length > 20 ? length - 2 : Infinity) }; }
export function addTube({ name, scene, id, from, end, taps }) {
  const o = { id: 'y' + Date.now().toString(36), name, scene, from: 0, stars: 0, fails: 0, tube: { id, from, end, taps: taps.map(t => Math.round(t * 1000) / 1000) } }, song = tubeSong(o, save.diff); save.own.push(o); persist(); return { level: o, song };
}
export async function ownSong(o, diff) {
  if (o.tube) { audio.init(); return tubeSong(o, diff); }
  audio.init(); const key = o.id + '@' + diff; if (ready.has(key)) return ready.get(key);
  const r = await getSong(o.key); if (!r) throw new Error('Die Tondatei zu diesem Level fehlt auf dem Gerät. Leg es bitte neu an.');
  ready.clear(); const s = await build(o, r.bytes, diff); ready.set(key, s); return s;
}
export async function removeLevel(o) { ready.clear(); save.own = save.own.filter(x => x !== o); delete save.rec[o.id]; persist(); if (o.tube) return; try { await delSong(o.key); } catch { /* war schon weg */ } }

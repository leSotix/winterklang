// Spielstand (localStorage) und eigene Songs (IndexedDB), bleibt alles auf dem Gerät
import { LEVELS, DIFFS } from './levels.js';
const KEY = 'winterklang1', N = LEVELS.length, fill = v => Array(N).fill(v);
const pal = () => ({ xp: 0, satt: 65, at: 0, wear: {} });
const blank = () => ({
  v: 3, stars: fill(0), won: fill(false), opened: fill(false), fails: fill(0), met: fill(false).slice(0, 4), tutorial: false, last: 0,
  rec: {},            // Rekorde: rec[Level][Schwierigkeit] = { p Punkte, c Serie, m Verpasst, s Sterne, r Anteil, d Datum }
  pals: [pal(), pal(), pal(), pal()], korb: { karotte: 2, beeren: 2, zucker: 2, fisch: 2, keks: 3 }, seen: [], eggs: {}, tag: '',
  own: [],            // eigene Level: { id, name, scene, key, from, stars, fails }, bei YouTube-Leveln statt key: tube { id, from, end, taps }
  diff: 'normal', music: 0.9, fx: 0.9, band: false, offset: 0, pc: { url: '', code: '' },
});
export const save = blank();
function load(old) {
  const b = blank(), num = Object.keys(old.custom || {});
  for (const k in b) if (k in old && k !== 'v') save[k] = old[k];
  // Ältere Spielstände hatten vier Level: auffüllen, nichts geht verloren
  for (const k of ['stars', 'won', 'opened', 'fails']) save[k] = b[k].map((v, i) => old[k]?.[i] ?? v);
  save.pals = b.pals.map((p, i) => ({ ...p, ...save.pals[i] })); save.korb = { ...b.korb, ...save.korb }; save.pc = { ...b.pc, ...save.pc };
  if (!DIFFS[save.diff]) save.diff = 'normal';
  // Bis Fassung 2 gab es auf Schwer und Extrem schwer Bonuspunkte. Alte Rekorde werden auf die neue Zählung umgerechnet
  if (old.v < 3) for (const k in save.rec) for (const d of ['schwer', 'extrem']) { const r = save.rec[k][d]; if (r) r.p = Math.round(r.p / (d === 'extrem' ? 2 : 1.5) / 10) * 10; }
  if (old.v) return;
  save.diff = old.wait || old.speed < 1 ? 'langsam' : 'normal';
  (old.best || []).forEach((p, i) => { if (p > 0) save.rec[i] = { normal: { p, c: 0, m: 0, s: old.stars?.[i] || 0, r: p / 100000, d: 0 } }; });
  save.own = num.map(i => ({ id: 'alt' + i, name: old.custom[i], scene: +i, key: +i, from: 0, stars: 0, fails: 0 }));
}
try { const s = localStorage.getItem(KEY); if (s) load(JSON.parse(s)); } catch { /* neuer Spielstand */ }
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privater Modus */ } }
// Eigene Level und Einstellungen bleiben, alles Erspielte wird wieder eingepackt
export function resetProgress() { const b = blank(); for (const k in b) if (!['v', 'own', 'diff', 'music', 'fx', 'band', 'offset', 'pc'].includes(k)) save[k] = b[k]; for (const o of save.own) o.stars = o.fails = 0; persist(); }

/* ---------- Rekorde ---------- */
export const total = () => save.stars.reduce((a, b) => a + b, 0) + save.own.reduce((a, o) => a + Math.min(1, o.stars), 0);
export function bestOf(key) { let b = null; for (const d in DIFFS) { const r = save.rec[key]?.[d]; if (r && (!b || r.p >= b.p)) b = { ...r, diff: d, key }; } return b; }
export function bestEver() { let b = null; for (const k in save.rec) { const r = bestOf(k); if (r && (!b || r.p > b.p)) b = r; } return b; }
// Trägt ein Ergebnis ein. Rekorde zählen je Level und Schwierigkeit. Antwort: { best: neuer Rekord, old: bisheriger }
export function record(key, diff, r) {
  const cur = save.rec[key]?.[diff], old = cur ? { ...cur } : null;
  if (!cur || r.p > cur.p) (save.rec[key] ||= {})[diff] = { p: r.p, c: Math.max(r.c, cur?.c || 0), m: r.m, s: Math.max(r.s, cur?.s || 0), r: r.r, d: Date.now() };
  else { cur.c = Math.max(cur.c, r.c); cur.s = Math.max(cur.s, r.s); }
  return { best: r.p > 0 && (!old || r.p > old.p), old };
}

/* ---------- Tondateien ---------- */
function db() {
  return new Promise((ok, no) => { const r = indexedDB.open('winterklang', 1); r.onupgradeneeded = () => r.result.createObjectStore('songs'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
}
async function tx(mode, f) {
  const d = await db();
  return new Promise((ok, no) => { const t = d.transaction('songs', mode), q = f(t.objectStore('songs')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; });
}
export const putSong = (k, v) => tx('readwrite', s => s.put(v, k));
export const getSong = k => tx('readonly', s => s.get(k));
export const delSong = k => tx('readwrite', s => s.delete(k));

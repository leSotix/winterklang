// Spielstand (localStorage) und eigene Songs (IndexedDB), bleibt alles auf dem Gerät
const KEY = 'winterklang1';
const blank = () => ({ stars: [0, 0, 0, 0], best: [0, 0, 0, 0], won: [false, false, false, false], opened: [false, false, false, false], fails: [0, 0, 0, 0], met: [false, false, false, false], tutorial: false, speed: 1, wait: false, music: 0.9, fx: 0.9, offset: 0, custom: {} });
export const save = blank();
try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { /* neuer Spielstand */ }
export function persist() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { /* privater Modus */ } }
export function resetProgress() { const b = blank(); for (const k of ['stars', 'best', 'won', 'opened', 'fails', 'met', 'tutorial']) save[k] = b[k]; persist(); }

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

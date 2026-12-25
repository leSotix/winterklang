// Holt den Ton zu einem Link. Das erledigt der mp3converter auf dem PC, angesprochen über tools/server.mjs
import { save, persist } from './store.js';
export const LENGTH = 170; // so viele Sekunden reichen für jedes Tempo
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);

// Nur das eine Video, ohne Playlist-Anhängsel. Antwort: sauberer Link oder null
export function cleanUrl(text) {
  let u; const m = String(text).match(/(?:https?:\/\/)?[\w.-]+\.[a-z]{2,}\/\S+/i); if (!m) return null;
  try { u = new URL(/^https?:/i.test(m[0]) ? m[0] : 'https://' + m[0]); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, ''), id = host === 'youtu.be' ? u.pathname.slice(1) : host === 'youtube.com' ? u.searchParams.get('v') || (u.pathname.match(/^\/(?:shorts|embed|live)\/([\w-]+)/) || [])[1] : null;
  if (/^(youtu\.be|youtube\.com)$/.test(host)) return /^[\w-]{6,20}$/.test((id || '').split('/')[0]) ? 'https://www.youtube.com/watch?v=' + id.split('/')[0] : null;
  return /^(vm\.|vt\.)?tiktok\.com$|^instagram\.com$/.test(host) ? u.href : null;
}
// "1:05" oder "65" → Sekunden, leer → 0, Unsinn → NaN
export function seconds(text) { const s = String(text).trim(); if (!s) return 0; if (!/^\d+(:[0-5]?\d){0,2}$/.test(s)) return NaN; return s.split(':').reduce((a, b) => a * 60 + +b, 0); }
// "Artist - Song (Official Video) [HD]" → "Artist - Song"
export const cleanTitle = t => String(t || '').replace(/\s*[([][^)\]]*(official|video|lyric|audio|visuali[sz]er|hd|4k|remaster)[^)\]]*[)\]]/gi, '').replace(/\s+/g, ' ').trim().slice(0, 60) || 'Mein Song';

const ask = async (pc, path, opt = {}, ms = 9000) => {
  const c = new AbortController(), t = setTimeout(() => c.abort(), ms);
  try { return await fetch(pc.url + path, { ...opt, cache: 'no-store', signal: c.signal, headers: { ...(opt.body ? { 'content-type': 'application/json' } : {}), ...(pc.code ? { 'x-code': pc.code } : {}) } }); } finally { clearTimeout(t); }
};
// Sucht den PC. Antwort: { url, code, ready, why } oder null
export async function findPc() {
  const list = []; if (location.protocol === 'http:') list.push(location.origin); if (save.pc.url) list.push(save.pc.url); if (!ios) list.push('http://localhost:8123');
  let shy = null;
  for (const url of new Set(list)) { try { const pc = { url, code: save.pc.code }, r = await ask(pc, '/api/hier', {}, 3500); if (r.status === 401) { shy ||= { ...pc, needCode: true }; continue; } const j = await r.json(); if (j.winterklang) return { ...pc, ready: j.converter, why: j.why }; } catch { /* dort läuft nichts */ } }
  return shy;
}
export function setPc(url, code) { save.pc = { url: url.trim().replace(/\/+$/, ''), code: code.trim() }; persist(); }

const json = async r => { let j; try { j = await r.json(); } catch { j = {}; } if (!r.ok) throw new Error(j.error || 'Der PC hat nicht richtig geantwortet.'); return j; };
// step({ text, part 0..1 }), stop() bricht ab
export async function fetchSong(pc, { url, from = 0 }, step = () => {}, stopped = () => false) {
  step({ text: 'Der PC sucht das Video', part: 0.03 });
  const { id } = await json(await ask(pc, '/api/jobs', { method: 'POST', body: JSON.stringify({ url, start: String(from), end: String(from + LENGTH) }) }, 40000)); let miss = 0, title = '';
  for (const t0 = Date.now(); Date.now() - t0 < 6e5; ) {
    await new Promise(r => setTimeout(r, 700)); if (stopped()) return null; let j;
    try { j = await json(await ask(pc, '/api/jobs/' + id)); miss = 0; } catch (e) { if (++miss > 5) throw e; continue; }
    title = j.title || title; if (j.status === 'error') throw new Error(j.error || 'Der Song konnte nicht geladen werden.');
    if (j.status === 'done') { step({ text: 'Der Song kommt an', part: 0.8, title }); const r = await ask(pc, `/api/jobs/${id}/file`, {}, 120000); if (!r.ok) throw new Error('Die fertige Datei ist nicht angekommen.'); return { title: cleanTitle(title), bytes: await r.arrayBuffer() }; }
    step({ text: j.status === 'converting' ? 'Wird in MP3 verwandelt' : 'Der PC lädt den Song', part: 0.05 + (j.progress || 0) * 0.0065, title });
  }
  throw new Error('Das hat zu lange gedauert. Probier es noch einmal.');
}

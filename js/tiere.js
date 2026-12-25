// Pflege der Begleiter: Hunger, Futter, Erfahrung und Stufen. Hungern ist nie schlimm, nur ein bisschen traurig.
import { save, persist } from './store.js';
import { DIFFS } from './levels.js';
import { TAU, ell, rrect, starPath } from './gfx.js';

export const FOODS = {
  karotte: { name: 'Karotte', fav: 0 }, beeren: { name: 'Waldbeeren', fav: 1 }, zucker: { name: 'Zuckerstange', fav: 2 }, fisch: { name: 'Fischlein', fav: 3 }, keks: { name: 'Lebkuchen', fav: -1 },
};
export const FAV = ['karotte', 'beeren', 'zucker', 'fisch'];
export const MAXLVL = 10, SKILL_AT = 5;
export const SKILLS = [
  ['Serienretter', 'Rettet in jeder Runde einmal deine Serie, wenn du danebentippst.'],
  ['Spürnase', 'Findet nach jedem Level zwei Leckerbissen extra.'],
  ['Flügel verliehen', 'Alle Begleiter sammeln doppelt so viel Erfahrung.'],
  ['Kuschelfell', 'Alle bleiben doppelt so lange satt.'],
];
export const TRICKS = { 2: 'winkt dir öfter zu', 3: 'wächst ein Stück', 4: 'hüpft höher', 7: 'funkelt beim Streicheln', 10: 'trägt einen Sternenkranz' };

const step = n => 20 + 15 * (n - 1);
export function level(i) { let n = 1, x = save.pals[i].xp; while (n < MAXLVL && x >= step(n)) x -= step(n++); return { n, x, of: n < MAXLVL ? step(n) : 0 }; }
export const skilled = i => save.met[i] && level(i).n >= SKILL_AT;
export function satt(i) { const p = save.pals[i], h = p.at ? Math.max(0, Date.now() - p.at) / 36e5 : 0; return Math.max(0, Math.min(100, p.satt - h * (skilled(3) ? 1.4 : 2.8))); }
export const hungry = i => satt(i) < 25;
function setSatt(i, v) { save.pals[i].satt = Math.max(0, Math.min(100, v)); save.pals[i].at = Date.now(); }
export function addXp(i, n) { const a = level(i).n; save.pals[i].xp += Math.round(n * (skilled(2) ? 2 : 1)); return level(i).n > a ? level(i).n : 0; }

// Antwort: { ok, fav, up } oder { ok: false, why }
export function feed(i, food) {
  if (!(save.korb[food] > 0)) return { ok: false, why: 'leer' }; if (satt(i) > 92) return { ok: false, why: 'satt' };
  const fav = FOODS[food].fav === i; save.korb[food]--; setSatt(i, satt(i) + (fav ? 38 : 26)); const up = addXp(i, fav ? 16 : 8); persist(); return { ok: true, fav, up };
}
// Nach jeder Runde: Futter fürs Körbchen, Erfahrung für alle satten Begleiter
export function reward({ stars, full, diff }) {
  const n = 1 + stars + (full ? 1 : 0) + ({ schwer: 1, extrem: 2 }[diff] || 0) + (skilled(1) ? 2 : 0), got = {}, ups = [], met = save.met.map((m, i) => (m ? i : -1)).filter(i => i >= 0);
  for (let k = 0; k < n; k++) { const f = Math.random() < 0.25 || !met.length ? 'keks' : FAV[met[(Math.random() * met.length) | 0]]; got[f] = (got[f] || 0) + 1; }
  for (const f in got) save.korb[f] += got[f];
  for (const i of met) { if (!hungry(i)) { const up = addXp(i, (3 + stars * 3) * Math.max(1, DIFFS[diff].mult)); if (up) ups.push([i, up]); } setSatt(i, satt(i) - 7); }
  persist(); return { got, ups };
}

/* ---------- Futter malen: zentriert, etwa s groß ---------- */
export function drawFood(c, id, x, y, s, rot = 0) {
  c.save(); c.translate(x, y); c.rotate(rot); c.scale(s / 40, s / 40); c.lineCap = 'round';
  if (id === 'karotte') { c.rotate(0.6); for (const a of [-0.5, 0, 0.5]) ell(c, Math.sin(a) * 6, -15 - Math.cos(a) * 4, 2.8, 7, '#46b07c', a); c.fillStyle = '#ff8a3a'; c.beginPath(); c.moveTo(-7.5, -10); c.quadraticCurveTo(0, -15, 7.5, -10); c.quadraticCurveTo(6, 8, 0, 19); c.quadraticCurveTo(-6, 8, -7.5, -10); c.fill(); c.strokeStyle = '#d8622a'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6, -4); c.lineTo(-1, -3); c.moveTo(5, 2); c.lineTo(1, 3); c.moveTo(-3, 8); c.lineTo(0, 8.6); c.stroke(); }
  else if (id === 'beeren') { ell(c, -6, -11, 8, 4, '#46b07c', -0.6); ell(c, 7, -12, 8, 4, '#2f8f64', 0.6); for (const [a, b, k] of [[-8, 1, '#c02a5e'], [8, 1, '#5a4ac0'], [0, 9, '#d8324e'], [0, -4, '#7a5ae0']]) { ell(c, a, b, 7.6, 7.6, k); ell(c, a - 2.4, b - 2.6, 2.2, 1.6, 'rgba(255,255,255,.75)'); } }
  else if (id === 'zucker') { const p = () => { c.beginPath(); c.moveTo(-5, 17); c.lineTo(-5, -6); c.arc(2, -6, 7, Math.PI, TAU); c.lineTo(9, -3); }; c.strokeStyle = '#ffffff'; c.lineWidth = 7.4; p(); c.stroke(); c.save(); c.setLineDash([4.4, 6.4]); c.lineCap = 'butt'; c.strokeStyle = '#ee3f5e'; p(); c.stroke(); c.restore(); }
  else if (id === 'fisch') { c.fillStyle = '#4f9ad0'; c.beginPath(); c.moveTo(9, 0); c.lineTo(19, -9); c.quadraticCurveTo(16, 0, 19, 9); c.fill(); ell(c, -2, 0, 14, 8.4, '#6fb8e6'); c.save(); c.beginPath(); c.ellipse(-2, 0, 14, 8.4, 0, 0, TAU); c.clip(); ell(c, -3, 7, 13, 6, '#d8f0ff'); c.restore(); ell(c, -9, -2, 2, 2.2, '#1b2450'); ell(c, -9.5, -2.8, 0.8, 0.8, '#ffffff'); c.strokeStyle = '#3f82b8'; c.lineWidth = 1.4; for (const q of [0, 5]) { c.beginPath(); c.arc(q - 6, 0, 6, -0.8, 0.8); c.stroke(); } }
  else { for (let k = 0; k < 2; k++) { c.fillStyle = k ? '#b9743c' : '#8a4e24'; const o = k ? 0 : 1.8; c.beginPath(); c.arc(0, -10 + o, 7, 0, TAU); c.fill(); rrect(c, -13, -5 + o, 26, 7.4, 3.7); c.fill(); rrect(c, -6.4, -5 + o, 12.8, 15, 5); c.fill(); for (const d of [-1, 1]) { c.save(); c.translate(d * 4, 7 + o); c.rotate(-d * 0.35); rrect(c, -3.6, -2, 7.2, 12, 3.6); c.fill(); c.restore(); } } for (const d of [-1, 1]) ell(c, d * 2.6, -11, 1.2, 1.4, '#ffffff'); c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath(); c.arc(0, -9.4, 3, 0.4, 2.7); c.moveTo(-11, -1.4); c.lineTo(-9, -1.4); c.moveTo(11, -1.4); c.lineTo(9, -1.4); c.stroke(); for (const q of [-1, 4]) ell(c, 0, q, 1.4, 1.4, '#ff5f7f'); }
  c.restore();
}

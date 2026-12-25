// Der Kleiderschrank: jedes Stück passt allen vier Begleitern, weil jeder eigene Ankerpunkte hat (siehe pals.js)
import { save, total } from './store.js';
import { eggCount } from './eggs.js';
import { LEVELS } from './levels.js';
import { TAU, ell, rrect, starPath, heartPath, stamp, flake } from './gfx.js';

export const SLOTS = { kopf: 'Kopf', augen: 'Brillen', hals: 'Hals', leib: 'Kleider', ruecken: 'Rücken' };
export const ITEMS = [
  { id: 'muetze', slot: 'kopf', name: 'Weihnachtsmütze', stars: 1 },
  { id: 'schleife', slot: 'hals', name: 'Große Schleife', stars: 3 },
  { id: 'bommel', slot: 'kopf', name: 'Bommelmütze', stars: 5 },
  { id: 'brille', slot: 'augen', name: 'Leseratten-Brille', stars: 7 },
  { id: 'ringel', slot: 'hals', name: 'Ringelschal', stars: 9 },
  { id: 'ohren', slot: 'kopf', name: 'Ohrenschützer', stars: 11 },
  { id: 'glocke', slot: 'hals', name: 'Bimmelband', stars: 13 },
  { id: 'pulli', slot: 'leib', name: 'Norwegerpulli', stars: 15 },
  { id: 'herz', slot: 'augen', name: 'Herzchenbrille', stars: 18 },
  { id: 'geweih', slot: 'kopf', name: 'Rentier-Reif', stars: 20 },
  { id: 'umhang', slot: 'ruecken', name: 'Heldenumhang', stars: 23 },
  { id: 'lichter', slot: 'hals', name: 'Lichterkette', stars: 26 },
  { id: 'tutu', slot: 'leib', name: 'Tütü', stars: 29 },
  { id: 'fee', slot: 'ruecken', name: 'Feenflügel', stars: 32 },
  { id: 'sterne', slot: 'ruecken', name: 'Sternenumhang', stars: 36 },
  { id: 'kranz', slot: 'kopf', name: 'Waldkranz', gift: 4 },
  { id: 'ski', slot: 'augen', name: 'Skibrille', gift: 5 },
  { id: 'lok', slot: 'kopf', name: 'Lokführermütze', gift: 6 },
  { id: 'sahne', slot: 'kopf', name: 'Sahnehäubchen', gift: 7 },
  { id: 'matrose', slot: 'kopf', name: 'Kapitänsmütze', gift: 8 },
  { id: 'schuerze', slot: 'leib', name: 'Wichtelschürze', gift: 9 },
  { id: 'fluegel', slot: 'ruecken', name: 'Engelsflügel', gift: 10 },
  { id: 'party', slot: 'kopf', name: 'Silvesterhut', gift: 11 },
  { id: 'zylinder', slot: 'kopf', name: 'Schneemann-Zylinder', egg: 'schneemann' },
  { id: 'schlaf', slot: 'kopf', name: 'Schlafmütze', egg: 'nacht' },
  { id: 'medaille', slot: 'hals', name: 'Goldmedaille', extrem: true },
  { id: 'sternbrille', slot: 'augen', name: 'Popstar-Brille', eggs: 6 },
  { id: 'krone', slot: 'kopf', name: 'Krone der Geheimnisse', eggs: 12 },
];
export const itemOf = id => ITEMS.find(i => i.id === id);
export function owned(i) {
  if (i.stars) return total() >= i.stars; if (i.gift !== undefined) return !!save.opened[i.gift]; if (i.egg) return !!save.eggs[i.egg];
  if (i.eggs) return eggCount() >= i.eggs; return Object.values(save.rec).some(r => r.extrem && r.extrem.s >= 3);
}
export function howTo(i) {
  if (i.stars) return `Ab ${i.stars} ${i.stars === 1 ? 'Stern' : 'Sternen'} (du hast ${total()})`; if (i.gift !== undefined) return `Steckt im Geschenk von „${LEVELS[i.gift].name}“`;
  if (i.egg) return 'Gehört zu einem Geheimnis'; if (i.eggs) return `Für ${i.eggs} gefundene Geheimnisse (du hast ${eggCount()})`; return 'Für drei Sterne auf „Extrem schwer“';
}
// Neu freigeschaltete Stücke seit dem letzten Blick
export function fresh() { return ITEMS.filter(i => owned(i) && !save.seen.includes(i.id)); }

/* ---------- Zeichnen ----------
   kopf: Ursprung an der Hutkrempe, w Kopfbreite. augen: Mitte zwischen den Augen, w Augenabstand.
   hals: Mitte des Halses, w halbe Breite. leib: Körpermitte, w/h Halbachsen. ruecken: Schulterhöhe, w halbe Breite. */
const line = (c, col, w, f) => { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); f(c); c.stroke(); };
const shape = (c, col, f) => { c.fillStyle = col; c.beginPath(); f(c); c.fill(); };
const puff = (c, x, y, r, col = '#ffffff') => { ell(c, x, y + r * 0.16, r, r, '#ccdcf2'); ell(c, x, y, r, r, col); for (let i = 0; i < 6; i++) ell(c, x + Math.cos((i * TAU) / 6) * r * 0.75, y + Math.sin((i * TAU) / 6) * r * 0.75, r * 0.45, r * 0.45, col); };
const HAT = { // in Einheiten von 20 = halbe Kopfbreite
  muetze(c, t) { const s = Math.sin(t * 2.3) * 2; shape(c, '#d8324e', q => { q.moveTo(-19, 0); q.quadraticCurveTo(-12, -30, 6, -32); q.quadraticCurveTo(24, -30, 29 + s, -9); q.quadraticCurveTo(18, -20, 19, 0); }); shape(c, 'rgba(110,8,40,.3)', q => { q.moveTo(6, -30); q.quadraticCurveTo(22, -28, 27 + s, -10); q.quadraticCurveTo(17, -20, 18, 0); q.lineTo(6, 0); q.quadraticCurveTo(14, -16, 6, -30); }); rrect(c, -22, -5, 44, 10, 5); c.fillStyle = '#ffffff'; c.fill(); puff(c, 29 + s, -7, 5); },
  bommel(c) { shape(c, '#ff8fb0', q => { q.moveTo(-18, 0); q.quadraticCurveTo(-17, -25, 0, -25); q.quadraticCurveTo(17, -25, 18, 0); }); c.save(); c.clip(); for (const x of [-12, -4, 4, 12]) line(c, '#ffd0de', 2.4, q => { q.moveTo(x, 0); q.lineTo(x * 0.55, -26); }); c.restore(); rrect(c, -20, -6, 40, 10, 5); c.fillStyle = '#ffffff'; c.fill(); for (let x = -15; x <= 15; x += 5) line(c, '#ffc2d2', 1.2, q => { q.moveTo(x, -3.5); q.lineTo(x, 2); }); puff(c, 0, -28, 6.6, '#fff3f7'); },
  ohren(c) { line(c, '#7a5ad0', 4, q => q.arc(0, 8, 21, Math.PI + 0.12, -0.12)); for (const s of [-1, 1]) puff(c, s * 21, 9, 7.5, '#d9c6ff'); },
  geweih(c, t) { line(c, '#5a2d27', 3, q => q.ellipse(0, 4, 18, 7, 0, Math.PI, TAU)); for (const s of [-1, 1]) { c.save(); c.translate(s * 10, -2); c.scale(s, 1); c.rotate(Math.sin(t * 3 + s) * 0.05); line(c, '#8a5a3a', 4, q => { q.moveTo(0, 0); q.quadraticCurveTo(2, -14, 13, -23); q.moveTo(3, -10); q.lineTo(-4, -18); q.moveTo(8, -18); q.lineTo(17, -17); }); ell(c, 0, 1, 3, 2.4, '#ff5f6b'); c.restore(); } },
  kranz(c) { for (const [a, b] of [[Math.PI, TAU], [0, Math.PI]]) for (let i = 0; i < 12; i++) { const w = a + ((b - a) * i) / 12, x = Math.cos(w) * 20, y = -2 + Math.sin(w) * 5.5; ell(c, x, y, 5.6, 2.6, i % 2 ? '#2f8f64' : '#46b07c', w + (i % 2 ? 0.8 : -0.8)); } for (const [x, y, k] of [[-13, 2, '#ff5f6b'], [-9.5, 4, '#ff5f6b'], [12, 3, '#ff5f6b'], [2, 4, '#ffffff'], [6, 3.4, '#ffd36b'], [-3, 3.6, '#ffd36b']]) ell(c, x, y, 2.5, 2.5, k); },
  lok(c) { shape(c, '#2f4a9c', q => { q.moveTo(-18, 0); q.lineTo(-20, -15); q.quadraticCurveTo(0, -25, 20, -15); q.lineTo(18, 0); }); c.save(); c.clip(); for (let x = -18; x < 20; x += 5) line(c, 'rgba(255,255,255,.45)', 1.2, q => { q.moveTo(x, 0); q.lineTo(x * 1.1, -24); }); c.restore(); rrect(c, -19, -6, 38, 7, 3); c.fillStyle = '#1d2f6b'; c.fill(); ell(c, 5, 2, 17, 4, '#1b2450'); ell(c, 3, -10, 4, 4, '#ffd36b'); },
  sahne(c, t) { shape(c, '#ffb06b', q => { q.moveTo(-15, 2); q.lineTo(-19, -9); q.lineTo(19, -9); q.lineTo(15, 2); }); for (let x = -12; x <= 12; x += 6) line(c, '#e08a4a', 1.4, q => { q.moveTo(x, 1); q.lineTo(x * 1.22, -8); }); for (const [y, w] of [[-10, 20], [-16, 15.5], [-21.5, 10.5], [-26, 5.5]]) { ell(c, 0, y + 1.4, w, 5.2, '#ecc8dc'); ell(c, 0, y, w, 5, '#fff7fb'); } for (const [x, y, k] of [[-11, -12, '#ff5f7f'], [-3, -14, '#6fd0b8'], [9, -13, '#ffd36b'], [4, -20, '#8fb8ff'], [-7, -19, '#c59bff']]) { c.save(); c.translate(x, y); c.rotate(x); rrect(c, -2.4, -0.9, 4.8, 1.8, 0.9); c.fillStyle = k; c.fill(); c.restore(); } ell(c, 0, -31, 4.2, 4.2, '#e0304c'); ell(c, -1.3, -32.4, 1.2, 1, '#ffffff'); line(c, '#4a7a3a', 1.2, q => { q.moveTo(0, -35); q.quadraticCurveTo(2, -39, 6, -39 + Math.sin(t * 2)); }); },
  matrose(c) { ell(c, 0, -13, 23, 9, '#e8eefb'); ell(c, 0, -14.5, 22, 8, '#ffffff'); rrect(c, -18, -11, 36, 11, 3); c.fillStyle = '#1d2f6b'; c.fill(); c.fillStyle = '#ffd36b'; c.fillRect(-18, -4, 36, 2.4); ell(c, 3, 1.6, 16, 4.2, '#141c40'); line(c, '#ffd36b', 1.5, q => { q.moveTo(0, -14); q.lineTo(0, -6); q.moveTo(-3, -11.6); q.lineTo(3, -11.6); q.moveTo(-4, -8); q.quadraticCurveTo(0, -3.8, 4, -8); }); },
  party(c, t) { shape(c, '#5a63c9', q => { q.moveTo(-15, 1); q.lineTo(0, -38); q.lineTo(15, 1); q.quadraticCurveTo(0, 6, -15, 1); }); c.save(); c.clip(); for (let i = 0; i < 4; i++) line(c, ['#ff8fb8', '#ffd36b', '#8fdcc8', '#ffffff'][i], 4, q => { q.moveTo(-18, 2 - i * 11); q.lineTo(18, -8 - i * 11); }); c.restore(); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + t; line(c, ['#ffd36b', '#ff8fb8', '#ffffff'][i % 3], 1.8, q => { q.moveTo(0, -38); q.lineTo(Math.cos(a) * 7, -38 + Math.sin(a) * 7); }); } },
  zylinder(c) { ell(c, 0, 1, 24, 5, '#141226'); c.fillStyle = '#25223f'; rrect(c, -14.5, -30, 29, 31, 3); c.fill(); c.fillStyle = 'rgba(255,255,255,.14)'; c.fillRect(-11, -29, 5, 24); ell(c, 0, -30, 14.5, 3.2, '#38345c'); c.fillStyle = '#d8324e'; c.fillRect(-14.5, -8, 29, 6); ell(c, 9, -8, 4.4, 2.4, '#2f8f64', 0.5); ell(c, 9, -5, 4.4, 2.4, '#46b07c', -0.4); ell(c, 5.6, -6, 2, 2, '#ffd36b'); },
  schlaf(c, t) { const s = Math.sin(t * 1.4) * 2; shape(c, '#6f8fe0', q => { q.moveTo(-18, 0); q.quadraticCurveTo(-14, -26, 0, -26); q.quadraticCurveTo(26, -26, 33, 6 + s); q.quadraticCurveTo(22, -8, 18, 0); }); for (const [x, y, r] of [[-8, -10, 2.6], [3, -18, 2.2], [12, -10, 2.4], [22, -10, 1.8]]) { c.fillStyle = '#ffe9a8'; starPath(c, x, y, r); c.fill(); } rrect(c, -20, -4, 40, 8, 4); c.fillStyle = '#e9f0ff'; c.fill(); puff(c, 33, 9 + s, 4.4, '#ffe9a8'); },
  krone(c, t) { const g = c.createLinearGradient(-18, 0, 18, 0); g.addColorStop(0, '#e09a2c'); g.addColorStop(0.4, '#ffe9a0'); g.addColorStop(1, '#d68a22'); shape(c, g, q => { q.moveTo(-17, 2); q.lineTo(-20, -18); q.lineTo(-10, -9); q.lineTo(0, -24); q.lineTo(10, -9); q.lineTo(20, -18); q.lineTo(17, 2); q.quadraticCurveTo(0, 7, -17, 2); }); for (const [x, y, k] of [[-20, -19, '#8fe0ff'], [0, -25, '#ff5f7f'], [20, -19, '#8fe0ff']]) ell(c, x, y, 3, 3, k); for (const [x, k] of [[-9, '#ff5f7f'], [0, '#6fd0b8'], [9, '#ff5f7f']]) ell(c, x, -2, 2.6, 2.6, k); c.globalCompositeOperation = 'lighter'; const q = Math.floor(t * 1.3) % 3; stamp(c, '#fff4c0', [-20, 0, 20][q], [-19, -25, -19][q], 15, Math.sin(((t * 1.3) % 1) * Math.PI)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; },
};
const EYE = { // Einheit 10 = Augenabstand
  brille(c) { for (const s of [-1, 1]) { ell(c, s * 10, 0, 7, 7, 'rgba(220,240,255,.28)'); line(c, '#c8872a', 1.9, q => q.arc(s * 10, 0, 7, 0, TAU)); } line(c, '#c8872a', 1.9, q => { q.moveTo(-3, -1); q.quadraticCurveTo(0, -3.4, 3, -1); }); },
  herz(c) { for (const s of [-1, 1]) { heartPath(c, s * 10, 0.6, 7.6); c.fillStyle = 'rgba(255,80,130,.82)'; c.fill(); c.strokeStyle = '#d02a5e'; c.lineWidth = 1.5; c.stroke(); ell(c, s * 10 - 3, -3, 1.8, 1.2, 'rgba(255,255,255,.9)'); } line(c, '#d02a5e', 1.8, q => { q.moveTo(-2.5, -1); q.lineTo(2.5, -1); }); },
  ski(c) { rrect(c, -19, -8, 38, 16, 7.5); c.fillStyle = '#ffffff'; c.fill(); const g = c.createLinearGradient(-16, -6, 16, 6); g.addColorStop(0, '#ff9f45'); g.addColorStop(0.5, '#ff5f91'); g.addColorStop(1, '#7a5ad0'); rrect(c, -16.5, -5.8, 33, 11.6, 5.5); c.fillStyle = g; c.fill(); shape(c, 'rgba(255,255,255,.55)', q => { q.moveTo(-11, -5.6); q.lineTo(-5, -5.6); q.lineTo(-10, 5.6); q.lineTo(-15, 4); }); },
  sternbrille(c, t) { for (const s of [-1, 1]) { c.fillStyle = '#ffc94d'; starPath(c, s * 10, 0, 10.5, 0.55); c.fill(); c.fillStyle = '#3a2c6e'; starPath(c, s * 10, 0, 7, 0.55); c.fill(); ell(c, s * 10 - 1.8, -2, 1.5, 1, 'rgba(255,255,255,.85)'); } line(c, '#ffc94d', 2, q => { q.moveTo(-2, 0); q.lineTo(2, 0); }); },
};
const NECK = { // Einheit 18 = halbe Halsbreite
  schleife(c) { rrect(c, -18, -3, 36, 6, 3); c.fillStyle = '#c02a4e'; c.fill(); for (const s of [-1, 1]) { shape(c, '#ee4a6e', q => { q.moveTo(0, 0); q.bezierCurveTo(s * 5, -12, s * 17, -11, s * 15, 0); q.bezierCurveTo(s * 17, 11, s * 5, 12, 0, 0); }); shape(c, '#b92348', q => { q.moveTo(s * 2, 0); q.bezierCurveTo(s * 6, -5, s * 11, -5, s * 11, 0); q.bezierCurveTo(s * 11, 5, s * 6, 5, s * 2, 0); }); } ell(c, 0, 0, 4, 4.4, '#ff8fa6'); },
  ringel(c, t) { const sw = Math.sin(t * 2.1) * 1.4, st = (f) => { c.save(); c.clip(); for (let i = -6; i < 7; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#2f9c86'; f(i); } c.restore(); }; c.beginPath(); c.moveTo(-12, 2); c.lineTo(-22 - sw, 20); c.lineTo(-13 - sw, 23); c.lineTo(-4, 4); st(i => c.fillRect(-30, i * 4.4 + 6, 40, 4.4)); rrect(c, -20, -6, 40, 12, 6); st(i => c.fillRect(i * 6, -8, 6, 16)); },
  glocke(c, t) { rrect(c, -18, -3.6, 36, 7, 3.5); c.fillStyle = '#b3263f'; c.fill(); c.save(); c.translate(0, 3); c.rotate(Math.sin(t * 4) * 0.16); ell(c, 0, 5, 6.4, 6.4, '#d6932a'); ell(c, -0.6, 4.2, 5.4, 5.4, '#ffd76b'); line(c, '#8a5a1a', 1.5, q => { q.moveTo(-4, 6.5); q.lineTo(4, 6.5); q.moveTo(0, 6.5); q.lineTo(0, 10); }); ell(c, -2.4, 2, 1.5, 1.1, '#ffffff'); c.restore(); },
  lichter(c, t) { line(c, '#1f3a34', 1.6, q => { q.moveTo(-19, -4); q.quadraticCurveTo(0, 12, 19, -4); }); for (let i = 0; i < 7; i++) { const f = i / 6, x = -19 + 38 * f, y = -4 + Math.sin(f * Math.PI) * 8 + 2.4, col = ['#ffd36b', '#ff6b7f', '#8fe0ff', '#a6f0a0'][i & 3]; ell(c, x, y, 2.4, 3.3, col); c.globalCompositeOperation = 'lighter'; stamp(c, col, x, y, 11, 0.45 + 0.5 * Math.sin(t * 4 + i * 1.7)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } },
  medaille(c) { shape(c, '#3f6fd1', q => { q.moveTo(-15, -4); q.lineTo(-9, -4); q.lineTo(3, 11); q.lineTo(-3, 13); }); shape(c, '#d8324e', q => { q.moveTo(15, -4); q.lineTo(9, -4); q.lineTo(-3, 11); q.lineTo(3, 13); }); ell(c, 0, 16, 7.6, 7.6, '#c8842a'); ell(c, 0, 15.6, 6.3, 6.3, '#ffd76b'); c.fillStyle = '#c8842a'; starPath(c, 0, 15.8, 4); c.fill(); },
};
const BODY = { // w, h: Halbachsen des Körpers
  pulli(c, w, h) { c.save(); c.beginPath(); c.ellipse(0, 1, w * 0.98, h * 0.96, 0, 0, TAU); c.clip(); c.fillStyle = '#c4304c'; c.fillRect(-w, -h, w * 2, h * 2); c.fillStyle = '#fff4ec'; c.fillRect(-w, -h * 0.42, w * 2, h * 0.62); for (let i = -3; i <= 3; i++) { if (i % 2) { c.fillStyle = '#2f8f74'; const x = i * w * 0.27; c.beginPath(); c.moveTo(x - w * 0.1, h * 0.12); c.lineTo(x, -h * 0.34); c.lineTo(x + w * 0.1, h * 0.12); c.fill(); } else c.drawImage(flake('#c4304c', 1), i * w * 0.27 - h * 0.24, -h * 0.35, h * 0.48, h * 0.48); } for (let i = -9; i <= 9; i++) for (const y of [-0.6, 0.38]) ell(c, i * w * 0.115, h * y, w * 0.03, h * 0.05, '#ffe0a0'); c.fillStyle = '#8f1a3a'; c.fillRect(-w, h * 0.66, w * 2, h * 0.4); c.restore(); },
  tutu(c, w, h, t) { for (const [k, col, y] of [[1.35, '#ffb3d0', 0.42], [1.2, '#ffcfe2', 0.28], [1.04, '#ffe6f0', 0.14]]) shape(c, col, q => { q.moveTo(-w * 0.7, -h * 0.1); for (let i = 0; i <= 10; i++) { const f = i / 10, x = -w * k + 2 * w * k * f; q.lineTo(x, h * (y + 0.24 * Math.sin(f * Math.PI)) + (i % 2 ? h * 0.13 : 0) + Math.sin(t * 3 + i) * h * 0.02); } q.lineTo(w * 0.7, -h * 0.1); }); rrect(c, -w * 0.84, -h * 0.24, w * 1.68, h * 0.22, h * 0.1); c.fillStyle = '#ff7fae'; c.fill(); for (let i = 0; i < 6; i++) ell(c, (-0.75 + i * 0.3) * w, h * (0.34 + (i % 2) * 0.14), 1.3, 1.3, '#ffffff'); },
  schuerze(c, w, h) { c.save(); c.beginPath(); c.ellipse(0, 1, w * 0.99, h * 0.98, 0, 0, TAU); c.clip(); c.fillStyle = '#2f8f64'; rrect(c, -w * 0.62, -h * 0.6, w * 1.24, h * 1.8, w * 0.2); c.fill(); c.fillStyle = '#c4304c'; c.fillRect(-w, -h * 0.12, w * 2, h * 0.17); c.restore(); rrect(c, -w * 0.3, h * 0.16, w * 0.6, h * 0.46, w * 0.08); c.fillStyle = '#46b07c'; c.fill(); line(c, '#ffe0a0', 1.1, q => { q.moveTo(-w * 0.3, h * 0.26); q.lineTo(w * 0.3, h * 0.26); }); line(c, '#8a5a3a', 2, q => { q.moveTo(w * 0.1, h * 0.2); q.lineTo(w * 0.1, -h * 0.02); }); rrect(c, w * 0.1 - 4, -h * 0.02 - 4, 8, 4.4, 1.2); c.fillStyle = '#b9c4d6'; c.fill(); ell(c, -w * 0.12, -h * 0.03, 2.3, 2.3, '#ffd36b'); },
};
const BACK = { // Einheit 20 = halbe Schulterbreite
  umhang(c, t) { const s = Math.sin(t * 2.4) * 4, g = c.createLinearGradient(0, 0, 0, 34); g.addColorStop(0, '#b01f48'); g.addColorStop(1, '#ee4a66'); shape(c, g, q => { q.moveTo(-14, -4); q.bezierCurveTo(-34, 4, -46 - s, 18, -44 - s, 33); q.quadraticCurveTo(-34, 27 + s, -24, 34); q.quadraticCurveTo(-12, 28, 0, 34); q.quadraticCurveTo(12, 28, 22, 34); q.quadraticCurveTo(30, 27, 37 - s * 0.6, 31); q.bezierCurveTo(38 - s, 16, 28, 4, 14, -4); }); line(c, '#ffd76b', 1.8, q => { q.moveTo(-43 - s, 31); q.quadraticCurveTo(-34, 25 + s, -24, 32); q.quadraticCurveTo(-12, 26, 0, 32); q.quadraticCurveTo(12, 26, 22, 32); q.quadraticCurveTo(30, 25, 36 - s * 0.6, 29); }); },
  sterne(c, t) { const s = Math.sin(t * 2) * 4, g = c.createLinearGradient(0, 0, 0, 34); g.addColorStop(0, '#5a48c8'); g.addColorStop(1, '#101a5c'); shape(c, g, q => { q.moveTo(-14, -4); q.bezierCurveTo(-34, 4, -46 - s, 18, -44 - s, 33); q.quadraticCurveTo(-34, 27 + s, -24, 34); q.quadraticCurveTo(-12, 28, 0, 34); q.quadraticCurveTo(12, 28, 22, 34); q.quadraticCurveTo(30, 27, 37 - s * 0.6, 31); q.bezierCurveTo(38 - s, 16, 28, 4, 14, -4); }); [[-32, 16, 3.2], [-36, 26, 2.4], [28, 18, 3], [31, 27, 2.2], [-22, 27, 2.6], [22, 29, 2]].forEach(([x, y, r], i) => { c.fillStyle = '#ffe9a8'; starPath(c, x, y, r); c.fill(); c.globalCompositeOperation = 'lighter'; stamp(c, '#ffe08a', x, y, r * 4, 0.4 + 0.5 * Math.sin(t * 3 + i * 2)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }); },
  fluegel(c, t) { const f = Math.sin(t * 3.2) * 0.13; for (const s of [-1, 1]) { c.save(); c.translate(s * 9, 2); c.scale(s, 1); c.rotate(-0.25 + f); for (const [l, a, k] of [[40, -0.5, '#dbe6fa'], [37, -0.16, '#e9f0fd'], [32, 0.18, '#f4f8ff'], [25, 0.52, '#ffffff']]) ell(c, Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.55, l * 0.55, 7, k, a); ell(c, 9, -3, 11, 7, '#ffffff', -0.4); c.restore(); } line(c, '#ffd76b', 2.4, q => q.ellipse(4, -52, 13, 4, 0, 0, TAU)); },
  fee(c, t) { const f = 1 - Math.abs(Math.sin(t * 5)) * 0.28; c.save(); c.globalAlpha = 0.86; for (const s of [-1, 1]) { c.save(); c.translate(s * 5, 0); c.scale(s * f, 1); const g = c.createLinearGradient(0, -30, 40, 20); g.addColorStop(0, '#9ff0ec'); g.addColorStop(0.5, '#c6a8ff'); g.addColorStop(1, '#ff9fd0'); shape(c, g, q => { q.moveTo(0, 4); q.bezierCurveTo(8, -34, 46, -40, 42, -14); q.bezierCurveTo(40, 0, 18, 6, 0, 4); q.bezierCurveTo(22, 6, 38, 14, 30, 28); q.bezierCurveTo(20, 34, 4, 20, 0, 4); }); line(c, 'rgba(255,255,255,.7)', 1.2, q => { q.moveTo(2, 2); q.quadraticCurveTo(18, -14, 34, -20); q.moveTo(2, 5); q.quadraticCurveTo(14, 12, 24, 22); }); for (const [x, y] of [[33, -15], [24, 21]]) ell(c, x, y, 3, 3, '#ffffff'); c.restore(); } c.restore(); },
};
export function drawItem(c, id, slot, x, y, w, h, t) {
  c.save(); c.translate(x, y); const a = c.globalAlpha;
  if (slot === 'leib') BODY[id]?.(c, w, h, t); else { const [set, unit] = { kopf: [HAT, 20], augen: [EYE, 10], hals: [NECK, 18], ruecken: [BACK, 20] }[slot]; c.scale(w / unit, w / unit); set[id]?.(c, t); }
  c.restore(); c.globalAlpha = a;
}
// Einzelbild für Kleiderschrank und Geschenk, zentriert in s × s
export function itemIcon(c, id, s, t = 1) {
  const { slot } = itemOf(id), k = s / 64; c.save(); c.translate(s / 2, s / 2); c.scale(k, k);
  if (slot === 'kopf') drawItem(c, id, slot, id === 'ohren' ? 0 : -2, id === 'ohren' ? -1 : id === 'sahne' || id === 'party' ? 17 : 12, 19, 0, t); else if (slot === 'augen') drawItem(c, id, slot, 0, 0, 12, 0, t); else if (slot === 'hals') drawItem(c, id, slot, 0, id === 'medaille' ? -8 : id === 'ringel' ? -6 : 0, 24, 0, t); else if (slot === 'leib') drawItem(c, id, slot, 0, id === 'tutu' ? -4 : 0, 22, 20, t); else drawItem(c, id, slot, /umhang|sterne/.test(id) ? 2 : 0, /umhang|sterne/.test(id) ? -11 : id === 'fluegel' ? 14 : 2, 14, 0, t);
  c.restore();
}

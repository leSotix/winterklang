// Rekordbuch: bester Rekord überhaupt, alle Level, gefundene Geheimnisse
import { $, el, nr, pic, starSvg } from './ui.js';
import { save, bestEver } from './store.js';
import { LEVELS, DIFFS, DIFF_IDS } from './levels.js';
import { EGGS, eggCount } from './eggs.js';
import { stamp, rrect, ell, starPath, TAU } from './gfx.js';

export const nameOf = key => (LEVELS[key] ? LEVELS[key].name : save.own.find(o => o.id === key)?.name || 'Eigenes Level');
const day = d => (d ? new Date(d).toLocaleDateString('de-AT', { day: 'numeric', month: 'long', year: 'numeric' }) : '');
function cup(c, s) { c.scale(s / 80, s / 80); stamp(c, '#ffd36b', 40, 36, 40, 0.6); c.globalAlpha = 1; const g = c.createLinearGradient(16, 0, 64, 0); g.addColorStop(0, '#d99a2e'); g.addColorStop(0.4, '#fff0b0'); g.addColorStop(1, '#cf8a24'); c.strokeStyle = '#e8b040'; c.lineWidth = 5; for (const d of [-1, 1]) { c.beginPath(); c.arc(40 + d * 19, 25, 10, 0, TAU); c.stroke(); } c.fillStyle = g; c.beginPath(); c.moveTo(20, 12); c.lineTo(60, 12); c.quadraticCurveTo(60, 44, 40, 48); c.quadraticCurveTo(20, 44, 20, 12); c.fill(); c.fillRect(36, 46, 8, 12); rrect(c, 25, 57, 30, 9, 3); c.fill(); c.fillStyle = '#ffffff'; starPath(c, 40, 28, 10); c.fill(); rrect(c, 17, 8, 46, 7, 3.5); c.fill(); }

export function buch(tab = 'rek') {
  const rek = tab === 'rek', out = []; for (const [id, on] of [['tabRek', rek], ['tabEgg', !rek]]) { $(id).classList.toggle('an', on); $(id).setAttribute('aria-selected', String(on)); }
  $('tabRek').onclick = () => buch('rek'); $('tabEgg').onclick = () => buch('egg');
  if (rek) {
    const b = bestEver(), top = el('div', 'pokal'), t = el('div'); top.append(pic(76, 76, c => cup(c, 76)));
    if (b) t.append(el('p', '', 'Dein bester Rekord'), el('strong', '', nr(b.p)), el('p', '', `${nameOf(b.key)}, ${DIFFS[b.diff].name}`), el('p', 'klein-t', [b.c ? `Serie ${b.c}` : '', b.c ? (b.m ? `${b.m} verpasst` : 'fehlerfrei') : '', day(b.d)].filter(Boolean).join(' · ')));
    else t.append(el('strong', '', 'Noch kein Rekord'), el('p', '', 'Nach dem ersten Level steht er hier.'));
    top.append(t); out.push(top);
    const sum = el('p', 'summe'); sum.append(el('span', '', `${save.stars.reduce((a, c) => a + c, 0)} von 36 Sternen`), el('span', '', `${save.stars.filter(Boolean).length} von 12 Orten`)); out.push(sum);
    const legend = el('div', 'viere kopf'); for (const d of DIFF_IDS) { const s = el('span', '', DIFFS[d].name.replace('Extrem schwer', 'Extrem')); s.style.color = DIFFS[d].col; legend.append(s); } out.push(legend);
    const row = (key, name, stars) => { const r = el('div', 'rek'), h = el('div', 'rekkopf'), g = el('div', 'viere'), s = el('span', 'mini'); s.innerHTML = [0, 1, 2].map(i => starSvg(stars > i)).join(''); h.append(el('b', '', name), s); for (const d of DIFF_IDS) { const x = save.rec[key]?.[d]; g.append(el('span', x ? '' : 'nix', x ? nr(x.p) : '–')); } r.append(h, g); return r; };
    LEVELS.forEach((l, i) => { if (save.rec[i] || i === 0 || save.stars[i - 1]) out.push(row(i, l.name, save.stars[i])); }); save.own.forEach(o => out.push(row(o.id, o.name, o.stars)));
  } else {
    out.push(el('p', 'summe', `${eggCount()} von 12 gefunden`)); const n = eggCount(); out.push(el('p', 'note', n >= 12 ? 'Alle gefunden! Die Krone der Geheimnisse liegt im Schrank.' : n >= 6 ? 'Für alle zwölf gibt es die Krone der Geheimnisse.' : 'Für sechs gibt es die Popstar-Brille, für alle zwölf eine Krone.'));
    for (const e of EGGS) { const got = save.eggs[e.id], d = el('div', 'egg' + (got ? ' da' : '')), t = el('div'); d.append(pic(40, 40, c => { ell(c, 20, 21, 14, 17, got ? '#ffc94d' : '#3f5aa8'); c.save(); c.beginPath(); c.ellipse(20, 21, 14, 17, 0, 0, TAU); c.clip(); c.strokeStyle = got ? '#d23a55' : '#5a76c4'; c.lineWidth = 3.4; c.beginPath(); for (let x = 4; x < 38; x += 6) c.lineTo(x, 21 + ((x / 6) & 1 ? 4 : -4)); c.stroke(); c.restore(); if (!got) { c.fillStyle = '#ffffff'; c.font = '800 17px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('?', 20, 27); } })); t.append(el('b', '', got ? e.name : 'Noch geheim'), el('p', '', got ? `Gefunden am ${day(got)}` : e.hint)); d.append(t); out.push(d); }
  }
  $('buchInhalt').replaceChildren(...out); $('buch').querySelector('.panel').scrollTop = 0;
}

// Eigene Level: Liste und Werkstatt (YouTube-Link oder Datei → fertiges Level)
import { audio } from './audio.js';
import { $, el, btn, tap, toast, twice, nr, starSvg } from './ui.js';
import { save, bestOf } from './store.js';
import { LEVELS } from './levels.js';
import { Scene } from './scenes.js';
import { addLevel, removeLevel } from './custom.js';
import { cleanUrl, seconds, cleanTitle, findPc, setPc, fetchSong } from './youtube.js';
import { find } from './eggs.js';

const imgs = [], wait = []; let painting = false;
function thumb(i, px) { // malt die Orte nacheinander, damit nichts ruckelt
  const cv = el('canvas'), d = 2, paint = () => { const c = cv.getContext('2d'); c.drawImage(imgs[i], 0, 0, cv.width, cv.height); }; cv.width = cv.height = px * d; if (imgs[i]) { paint(); return cv; }
  wait.push(() => { if (!imgs[i]) { const o = el('canvas'); o.width = o.height = 200; const c = o.getContext('2d'); c.scale(2 / 3, 2 / 3); const s = new Scene(i, 300, 330, 1, { horizon: 0.63, snow: 14 }); s.back(c, 3, 1, 0, 0, true); s.flakes(c, 0, 0); imgs[i] = o; } paint(); });
  if (!painting) { painting = true; const step = () => { const f = wait.shift(); if (!f) { painting = false; return; } f(); setTimeout(step, 16); }; setTimeout(step, 60); } return cv;
}

export class Eigene {
  // app: { go(screen), play(ownLevel) }
  constructor(app) {
    this.app = app; this.scene = 0; this.run = 0; this.bytes = null;
    tap('ownNew', () => this.form()); tap('nWeg', () => { this.run++; if (this.working) { this.working = false; this.lock(false); } this.open(); }); $('nFile').onclick = () => { audio.unlock(); $('songFile').value = ''; $('songFile').click(); };
    $('songFile').addEventListener('change', async e => { const f = e.target.files[0]; if (!f) return; this.bytes = await f.arrayBuffer(); $('nFile').textContent = `Datei: ${f.name}`; $('nUrl').value = ''; if (!$('nName').value) $('nName').value = cleanTitle(f.name.replace(/\.[^.]+$/, '')).slice(0, 40); $('nHilfe').hidden = true; });
    $('nUrl').addEventListener('input', () => { if ($('nUrl').value) { this.bytes = null; $('nFile').textContent = 'Oder Datei vom Gerät wählen'; } });
    $('nPaste').hidden = !(navigator.clipboard && navigator.clipboard.readText); $('nPaste').onclick = async () => { try { const u = cleanUrl(await navigator.clipboard.readText()); if (u) { $('nUrl').value = u; $('nUrl').dispatchEvent(new Event('input')); } else toast('In der Zwischenablage ist kein Link zu einem Video.'); } catch { $('nUrl').focus(); } };
    $('neuForm').addEventListener('submit', e => { e.preventDefault(); audio.unlock(); audio.click(); document.activeElement?.blur?.(); this.make(); });
  }
  open() { this.list(); this.app.go('eigene'); }
  list() {
    if (!save.own.length) { const d = el('div', 'leerling'); d.append(el('p', '', 'Mach aus deinem Lieblingslied ein Level: Link von YouTube einfügen, Schauplatz aussuchen, fertig. Die Blöcke entstehen von allein passend zum Rhythmus.')); $('ownList').replaceChildren(d); return; }
    $('ownList').replaceChildren(...save.own.slice().reverse().map(o => {
      const d = el('div', 'own'), t = el('div', 'ownt'), s = el('span', 'mini'), r = bestOf(o.id), k = el('div', 'ownk'); s.innerHTML = [0, 1, 2].map(i => starSvg(o.stars > i)).join('');
      t.append(el('b', '', o.name), el('span', '', LEVELS[o.scene].name), s, el('span', '', r ? `Rekord ${nr(r.p)}` : 'Noch kein Rekord')); k.append(btn('klein gold', 'Spielen', () => this.app.play(o)), twice(btn('klein', 'Löschen'), 'Wirklich?', async () => { await removeLevel(o); this.list(); toast(`„${o.name}“ ist gelöscht.`); })); d.append(thumb(o.scene, 76), t, k); return d;
    }));
  }
  form() {
    this.bytes = null; for (const i of ['nUrl', 'nName', 'nFrom']) $(i).value = ''; $('nFile').textContent = 'Oder Datei vom Gerät wählen'; $('nStand').hidden = $('nCode').hidden = $('nHilfe').hidden = true; this.scene = Math.max(0, save.stars.reduce((a, s, i) => (s ? i : a), 0)); this.orte(); this.app.go('neu'); $('neuForm').scrollTop = 0;
  }
  orte() { $('nOrt').replaceChildren(...LEVELS.map((l, i) => { const b = el('button', i === this.scene ? 'an' : ''); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(i === this.scene)); b.append(thumb(i, 84), el('span', '', l.name.replace(' am Haldensee', ''))); b.onclick = () => { audio.click(); this.scene = i; for (const [k, x] of [...$('nOrt').children].entries()) { x.classList.toggle('an', k === i); x.setAttribute('aria-checked', String(k === i)); } }; return b; })); $('nOrt').children[this.scene]?.scrollIntoView({ inline: 'center', block: 'nearest' }); }
  lock(on) { for (const i of ['nUrl', 'nName', 'nFrom', 'nFile', 'nPaste', 'nGo', 'nCodeIn']) $(i).disabled = on; $('nStand').hidden = !on; if (on) requestAnimationFrame(() => $('nStand').scrollIntoView({ block: 'nearest' })); }
  stand(s) { $('nText').textContent = s.text; $('nBar').style.width = `${Math.round(s.part * 100)}%`; if (s.title && !$('nName').value) $('nName').placeholder = cleanTitle(s.title); }
  // Ohne laufenden PC gibt es keinen Ton zu einem Link. Hier steht, wie es geht
  help() {
    const h = $('nHilfe'), ios = /iPhone|iPad|iPod/.test(navigator.userAgent), li = (...a) => { const o = el('ol'); a.forEach(x => o.append(el('li', '', x))); return o; }; h.replaceChildren(el('b', '', 'Dein PC ist gerade nicht erreichbar'), el('p', '', 'YouTube-Links verwandelt der PC in Musik, denn das kann ein Handy nicht selbst.'));
    if (ios) h.append(li('Am PC im Ordner weihnachtsspiel die Datei „Winterklang starten.bat“ öffnen', 'In Safari die Adresse eingeben, die dort bei „Songs fürs iPhone“ steht, und den Song sichern', 'Hier auf „Datei vom Gerät wählen“ tippen'));
    else h.append(li('Im Ordner weihnachtsspiel die Datei „Winterklang starten.bat“ öffnen und offen lassen', 'Hier noch einmal auf „Level anlegen“ klicken. Fragt der Browser nach dem lokalen Netzwerk, erlaube es'));
    const d = el('details'), s = el('summary', '', 'PC über eine eigene Adresse verbinden'), i = el('input'); i.type = 'url'; i.placeholder = 'https://…'; i.value = save.pc.url; i.setAttribute('aria-label', 'Adresse des PCs'); i.addEventListener('change', () => setPc(i.value, save.pc.code)); d.append(s, el('p', '', 'Für die App am iPhone muss die Adresse mit https beginnen.'), i); h.append(d); h.hidden = false; h.scrollIntoView({ block: 'nearest' });
  }
  async make() {
    if (this.working) return; const from = seconds($('nFrom').value), url = cleanUrl($('nUrl').value); if (Number.isNaN(from)) return toast('Schreib die Stelle so: 1:05');
    if (!this.bytes && !url) return toast($('nUrl').value.trim() ? 'Das ist kein Link zu einem einzelnen Video.' : 'Füg einen Link ein oder wähl eine Datei.');
    const me = ++this.run, gone = () => me !== this.run; this.working = true; $('nHilfe').hidden = true; this.lock(true); this.stand({ text: 'Einen Moment', part: 0.01 });
    try {
      let bytes = this.bytes, title = '';
      if (!bytes) {
        if (!$('nCode').hidden) setPc(save.pc.url, $('nCodeIn').value); this.stand({ text: 'Suche deinen PC', part: 0.02 }); const pc = await findPc(); if (gone()) return;
        if (!pc) { this.lock(false); this.help(); return; }
        if (pc.needCode) { this.lock(false); if (!$('nCode').hidden) toast('Der Kopplungscode stimmt noch nicht.'); $('nCode').hidden = false; $('nCode').scrollIntoView({ block: 'nearest' }); return; }
        if (!pc.ready) throw new Error(pc.why || 'Der mp3converter fehlt am PC.'); $('nCode').hidden = true;
        const r = await fetchSong(pc, { url, from }, s => !gone() && this.stand(s), gone); if (!r || gone()) return; ({ bytes, title } = r);
      }
      this.stand({ text: 'Die Wichtel schreiben die Noten', part: 0.88 }); const name = ($('nName').value.trim() || title || 'Mein Song').slice(0, 40); await new Promise(r => setTimeout(r, 60));
      const { level, song } = await addLevel({ name, scene: this.scene, bytes, from: this.bytes ? from : 0 }); this.bytes = null; if (gone()) { this.list(); return toast(`„${name}“ ist doch noch fertig geworden.`); }
      this.lock(false); audio.fanfare(); this.open(); if (/last\s*christmas|wham/i.test(`${name} ${title}`)) { find('wham'); setTimeout(() => toast('Whamageddon! Du hast verloren. Oder gewonnen?', false, 5000), 4600); } else toast(`„${level.name}“ ist fertig, mit ${song.notes.length} Blöcken.`);
    } catch (e) { if (!gone()) { this.lock(false); toast(e.name === 'AbortError' || e instanceof TypeError ? 'Die Verbindung zum PC ist abgerissen. Probier es noch einmal.' : e.message || 'Das hat nicht geklappt.', false, 6500); } }
    finally { if (!gone()) this.working = false; }
  }
}

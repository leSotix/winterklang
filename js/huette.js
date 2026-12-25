// Die Tierhütte: füttern, streicheln, anziehen
import { audio } from './audio.js';
import { save, persist } from './store.js';
import { $, el, pic, toast } from './ui.js';
import { FX } from './fx.js';
import { PALS, drawPal, isNight } from './pals.js';
import { FOODS, FAV, MAXLVL, SKILL_AT, SKILLS, TRICKS, level, satt, hungry, feed, drawFood } from './tiere.js';
import { SLOTS, ITEMS, itemOf, owned, howTo, fresh, itemIcon } from './kleidung.js';
import { FONT } from './game.js';
import { rng, clamp, lerp, smooth, backOut, TAU, canvas, mixc, stamp, fir, garland, ell, rrect, flake } from './gfx.js';

export class Huette {
  constructor() {
    this.i = 0; this.tab = 'futter'; this.fx = new FX(); this.fly = []; this.chew = 0; this.love = 0; this.no = 0; this.banner = null; this.t = 0;
    $('tabFutter').onclick = () => this.show('futter'); $('tabKleid').onclick = () => this.show('kleid');
    $('streicheln').addEventListener('pointerdown', e => { audio.unlock(); const r = $('stage').getBoundingClientRect(); this.pet(e.clientX - r.left, e.clientY - r.top); });
    $('streicheln').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') this.pet(this.W / 2, this.y - 40); });
  }
  open() { if (!save.met[this.i]) this.i = Math.max(0, save.met.findIndex(Boolean)); this.fx.clear(); this.fly = []; this.banner = null; this.chew = this.love = 0; this.show(fresh().length ? 'kleid' : 'futter'); }
  show(tab) { this.tab = tab; audio.click(); this.ui(); $('schrank').scrollTop = 0; }
  pick(i) { if (!save.met[i]) return toast(['Wer hier wohl einzieht? Hol im Haldensee deinen ersten Stern.', 'Hol in der Eishöhle einen Stern, dann schaut jemand vorbei.', 'Hol auf dem Christkindlmarkt einen Stern, dann zischt es.', 'Hol in der Heiligen Nacht einen Stern, dann ist die Hütte voll.'][i]); this.i = i; this.love = 0.7; this.chew = 0; audio.bell(76 + i * 3, 0, 0.18); this.ui(); }

  /* ---------- Tafel unten ---------- */
  ui() {
    const i = this.i, any = save.met.some(Boolean), l = level(i), f = this.tab === 'futter'; $('wohn').classList.toggle('leer', !any);
    $('tName').textContent = any ? PALS[i].name : 'Tierhütte'; $('tLvl').textContent = any ? `Stufe ${l.n}` : '';
    $('wer').replaceChildren(...PALS.map((p, k) => { const b = el('button', k === i && any ? 'an' : ''); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === i)); b.setAttribute('aria-label', save.met[k] ? p.name : 'Noch unbekannt'); b.append(pic(56, 58, c => { if (save.met[k]) drawPal(c, k, 28, 55, 46, { t: 1, sad: hungry(k) }); else { drawPal(c, k, 28, 55, 46, { t: 1, wear: {} }); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#6d86c8'; c.fillRect(0, 0, 56, 58); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#ffffff'; c.font = `800 24px ${FONT}`; c.textAlign = 'center'; c.fillText('?', 28, 43); } })); b.onclick = () => this.pick(k); return b; }));
    if (!any) { $('tKann').textContent = 'Noch ist es still in der Hütte. Hol im Haldensee deinen ersten Stern, dann zieht jemand ein.'; $('futter').replaceChildren(); $('schrank').replaceChildren(); return; }
    $('tXp').style.width = `${l.of ? (l.x / l.of) * 100 : 100}%`; const s = satt(i); $('tSatt').style.width = `${Math.max(3, s)}%`; $('tSatt').parentNode.classList.toggle('leer', s < 25);
    const [sn, st] = SKILLS[i], next = Object.keys(TRICKS).map(Number).concat(SKILL_AT).sort((a, b) => a - b).find(n => n > l.n);
    $('tKann').textContent = f ? (hungry(i) ? `Der Bauch knurrt! Am liebsten mag ${i === 2 ? 'sie' : 'es'} ${FOODS[FAV[i]].name}.` : l.n >= SKILL_AT ? `${sn}: ${st}` : `Ab Stufe ${SKILL_AT}: ${sn}. ${st}`) + (next && next !== SKILL_AT && l.n >= SKILL_AT ? ` Stufe ${next}: ${TRICKS[next]}.` : '') : 'Tipp ein Stück an. Mehr Sterne und Geschenke füllen den Schrank.';
    for (const [id, on] of [['tabFutter', f], ['tabKleid', !f]]) { $(id).classList.toggle('an', on); $(id).setAttribute('aria-selected', String(on)); } $('tabKleid').classList.toggle('neu', f && fresh().length > 0);
    $('futter').hidden = !f; $('schrank').hidden = f;
    if (f) $('futter').replaceChildren(...Object.keys(FOODS).map(id => { const n = save.korb[id] || 0, b = el('button', (n ? '' : 'aus') + (FOODS[id].fav === i ? ' lieb' : '')); b.type = 'button'; b.setAttribute('aria-label', `${FOODS[id].name}, ${n} Stück`); b.append(pic(46, 46, c => drawFood(c, id, 23, 23, 40)), el('b', '', String(n))); b.onclick = () => this.give(id, b); return b; }));
    else this.schrank();
  }
  schrank() {
    const wear = save.pals[this.i].wear, neu = new Set(fresh().map(i => i.id)), out = [];
    for (const s in SLOTS) {
      out.push(el('h3', '', SLOTS[s])); const g = el('div', 'stuecke');
      for (const it of ITEMS.filter(x => x.slot === s).sort((a, b) => owned(b) - owned(a))) { const o = owned(it), b = el('button', (o ? '' : 'zu') + (wear[s] === it.id ? ' an' : '') + (neu.has(it.id) ? ' neu' : '')); b.type = 'button'; b.setAttribute('aria-pressed', String(wear[s] === it.id)); b.setAttribute('aria-label', o ? it.name : `${it.name}, noch verschlossen. ${howTo(it)}`); b.append(pic(54, 54, c => itemIcon(c, it.id, 54))); b.onclick = () => this.dress(it); g.append(b); } out.push(g);
    }
    const y = $('schrank').scrollTop; $('schrank').replaceChildren(...out); $('schrank').scrollTop = y;
    if (neu.size) { save.seen = [...new Set([...save.seen, ...neu])]; persist(); }
  }
  dress(it) {
    audio.unlock(); if (!owned(it)) { audio.thud(); return toast(`${it.name}: ${howTo(it)}.`); }
    const w = save.pals[this.i].wear, off = w[it.slot] === it.id; if (off) delete w[it.slot]; else w[it.slot] = it.id; persist();
    if (off) audio.noise({ dur: 0.18, f: 2400, to: 900, gain: 0.12 }); else { this.love = 1.5; audio.jingle(3); [79, 84, 88].forEach((m, k) => audio.bell(m, k * 0.06, 0.18)); this.fx.burst(this.W / 2, this.y - 70 * this.u, this.u, ['#ffe27a', '#ffffff', '#ff9db3'], 22, 1); } this.schrank(); this.werNeu();
  }
  werNeu() { const b = $('wer').children[this.i]; if (b) b.replaceChildren(pic(56, 58, c => drawPal(c, this.i, 28, 55, 46, { t: 1, sad: hungry(this.i) }))); }
  give(id, b) {
    audio.unlock(); if (this.fly.length) return; const r = feed(this.i, id), n = PALS[this.i].name;
    if (!r.ok) { audio.thud(); if (r.why === 'satt') { this.no = 1; toast(`${n} ist pappsatt und will lieber kuscheln.`); } else toast(`${FOODS[id].name} ist alle. Nach jedem Level gibt es Nachschub.`); return; }
    const q = b.getBoundingClientRect(), a = $('stage').getBoundingClientRect(); b.querySelector('b').textContent = save.korb[id]; this.fly.push({ id, r, t: 0, x: q.left - a.left + q.width / 2, y: q.top - a.top + 20 }); audio.tone(520, { dur: 0.3, type: 'triangle', gain: 0.14, to: 1100 });
  }
  eaten(f) {
    this.chew = f.r.fav ? 1.7 : 1.3; for (let k = 0; k < 4; k++) audio.noise({ t: k * 0.26, dur: 0.09, f: 1500 + k * 180, gain: 0.2 }); setTimeout(() => { this.love = f.r.fav ? 2 : 1.1; this.hearts(f.r.fav ? 16 : 7); [76, 79, 84].forEach((m, k) => audio.bell(m, k * 0.07, 0.18)); }, this.chew * 1000);
    if (f.r.fav) this.banner = { text: 'Lieblingsessen!', t: 0, c: '#ffb3c2' }; if (f.r.up) setTimeout(() => this.levelUp(f.r.up), this.chew * 1000 + 350); this.ui();
  }
  levelUp(n) { audio.fanfare(); this.love = 2.5; this.banner = { text: `Stufe ${n}!`, t: 0, c: '#ffe27a', big: true }; this.fx.confetti(this.W / 2, this.y - 60 * this.u, this.u, ['#ffd36b', '#ff7a6b', '#8fe0ff', '#ffffff'], 60, 0.8); const p = PALS[this.i].name; toast(n === SKILL_AT ? `${p} kann jetzt „${SKILLS[this.i][0]}“. ${SKILLS[this.i][1]}` : TRICKS[n] ? `${p} ${TRICKS[n]}.` : `${p} ist jetzt auf Stufe ${n}.`, true); this.ui(); }
  hearts(n) { for (let k = 0; k < n; k++) this.fx.add({ k: 'heart', x: this.W / 2 + (Math.random() - 0.5) * 90 * this.u, y: this.y - (60 + Math.random() * 60) * this.u, vx: (Math.random() - 0.5) * 70, vy: -(60 + Math.random() * 90) * this.u, life: 1.1 + Math.random() * 0.5, r: (6 + Math.random() * 8) * this.u, c: ['#ff7f98', '#ffb3c2', '#ff5f7f'][k % 3] }); }
  others() { const spot = [0.15, 0.87, 0.71]; return save.met.map((m, k) => (m && k !== this.i ? k : -1)).filter(k => k >= 0).map((k, n) => [k, this.W * spot[n], this.y - (n === 2 ? 40 : 24) * this.u]); }
  pet(x, y) {
    if (!save.met.some(Boolean)) return; for (const [k, a, b] of this.others()) if (Math.hypot(x - a, y - (b - 30 * this.u)) < 40 * this.u) return this.pick(k);
    if (Math.abs(x - this.W / 2) > 95 * this.u || y < this.y - 190 * this.u) return; this.love = 1.2; this.hearts(5); audio.bell([84, 86, 88, 91][(Math.random() * 4) | 0], 0, 0.18, 0.4); if (level(this.i).n >= 7) this.fx.burst(x, y, this.u, ['#ffe27a', '#ffffff'], 16, 0.8);
  }

  /* ---------- Hütte malen ---------- */
  paint(W, H, dpr, top) {
    const u = this.u, y = this.y, f = y - 44 * u, cv = canvas(W * dpr, H * dpr), c = cv.getContext('2d'), r = rng(31); c.scale(dpr, dpr); this.lights = [];
    let g = c.createLinearGradient(0, 0, 0, f); g.addColorStop(0, '#4a2a2a'); g.addColorStop(1, '#8a5436'); c.fillStyle = g; c.fillRect(0, 0, W, f);
    for (let x = -10 * u, k = 0; x < W; x += 39 * u, k++) { c.fillStyle = k % 2 ? 'rgba(255,200,140,.07)' : 'rgba(30,8,20,.1)'; c.fillRect(x, 0, 39 * u, f); c.fillStyle = 'rgba(30,8,20,.4)'; c.fillRect(x, 0, 1.6 * u, f); for (let n = 0; n < 3; n++) { c.strokeStyle = 'rgba(40,14,16,.22)'; c.lineWidth = u; const ky = r() * f; c.beginPath(); c.ellipse(x + (10 + r() * 20) * u, ky, 3 * u, 7 * u, 0, 0, TAU); c.stroke(); } }
    g = c.createLinearGradient(0, f, 0, H); g.addColorStop(0, '#a5673c'); g.addColorStop(1, '#6a3a28'); c.fillStyle = g; c.fillRect(0, f, W, H - f); c.fillStyle = '#5a3020'; c.fillRect(0, f - 9 * u, W, 9 * u); c.fillStyle = '#b97a4a'; c.fillRect(0, f - 9 * u, W, 2 * u); c.strokeStyle = 'rgba(50,18,16,.4)'; c.lineWidth = 1.4 * u; for (let i = -7; i < 8; i++) { c.beginPath(); c.moveTo(W / 2 + i * 34 * u, f); c.lineTo(W / 2 + i * 70 * u, H); c.stroke(); }
    // Fenster in die Winternacht
    const wx = W - 78 * u, wy = f - 150 * u, a = 50 * u; this.win = [wx, wy, a]; rrect(c, wx - a - 7 * u, wy - a - 7 * u, a * 2 + 14 * u, a * 2 + 14 * u, 9 * u); c.fillStyle = '#5a3020'; c.fill(); c.save(); rrect(c, wx - a, wy - a, a * 2, a * 2, 5 * u); c.clip(); g = c.createLinearGradient(0, wy - a, 0, wy + a); g.addColorStop(0, '#0d1c55'); g.addColorStop(1, '#6a8fd0'); c.fillStyle = g; c.fillRect(wx - a, wy - a, a * 2, a * 2); stamp(c, '#ffe9c0', wx + 18 * u, wy - 24 * u, 34 * u, 0.7); c.globalAlpha = 1; ell(c, wx + 18 * u, wy - 24 * u, 9 * u, 9 * u, '#fff1cf'); ell(c, wx, wy + 52 * u, 80 * u, 26 * u, '#dbe9ff'); for (const [x, h] of [[-34, 46], [-14, 30], [32, 52]]) fir(c, r, wx + x * u, wy + 36 * u, h * u, { dark: '#1c3a70', light: '#2c5288', snow: '#f0f6ff' }); c.restore();
    // Kamin
    const kx = 68 * u, kw = 58 * u, kt = f - 128 * u; this.fire = [kx, f - 12 * u]; c.save(); c.beginPath(); c.rect(kx - kw * 0.72, 0, kw * 1.44, kt + 4 * u); c.clip(); c.fillStyle = '#463850'; c.fillRect(0, 0, W, kt + 4 * u); for (let q = 0, sy = kt - 12 * u; sy > -20 * u; q++, sy -= 18.4 * u) for (let k = -1; k < 5; k++) { c.fillStyle = mixc('#7d6c8c', '#564866', r()); rrect(c, kx - kw * 0.72 + (k * 21 + (q % 2 ? 0 : 10)) * u, sy, 19.6 * u, 17 * u, 4 * u); c.fill(); } c.restore(); c.fillStyle = '#463850'; c.fillRect(kx - kw, kt, kw * 2, f - kt);
    for (let q = 0; q < 7; q++) for (let k = 0; k < 6; k++) { c.fillStyle = mixc('#8f7d9c', '#62526f', r()); rrect(c, kx - kw + k * 19.6 * u, kt + q * 18.4 * u, 18.4 * u, 17 * u, 4 * u); c.fill(); }
    c.fillStyle = '#1c0f1c'; c.beginPath(); c.moveTo(kx - 36 * u, f); c.lineTo(kx - 36 * u, f - 58 * u); c.quadraticCurveTo(kx, f - 92 * u, kx + 36 * u, f - 58 * u); c.lineTo(kx + 36 * u, f); c.fill(); rrect(c, kx - kw - 9 * u, kt - 9 * u, kw * 2 + 18 * u, 13 * u, 3 * u); c.fillStyle = '#a5673c'; c.fill(); c.strokeStyle = '#7a4426'; c.lineWidth = 7 * u; c.lineCap = 'round'; c.beginPath(); c.moveTo(kx - 22 * u, f - 5 * u); c.lineTo(kx + 20 * u, f - 12 * u); c.moveTo(kx + 22 * u, f - 5 * u); c.lineTo(kx - 18 * u, f - 13 * u); c.stroke();
    ['#d23a55', '#2f8f74', '#4fa0da', '#f0b23a'].forEach((col, k) => { const x = kx + (k - 1.5) * 25 * u, yy = kt + 5 * u; c.fillStyle = col; c.beginPath(); c.moveTo(x - 6 * u, yy); c.lineTo(x + 6 * u, yy); c.lineTo(x + 6 * u, yy + 17 * u); c.quadraticCurveTo(x + 16 * u, yy + 19 * u, x + 14 * u, yy + 27 * u); c.quadraticCurveTo(x + 2 * u, yy + 30 * u, x - 6 * u, yy + 22 * u); c.fill(); rrect(c, x - 7.5 * u, yy - 2 * u, 15 * u, 7 * u, 3 * u); c.fillStyle = '#fffaf0'; c.fill(); });
    for (const [x, h] of [[-38, 20], [-26, 13], [40, 17]]) { c.fillStyle = '#fff1d6'; c.fillRect(kx + (x - 3.500) * u, kt - (9 + h) * u, 7 * u, h * u); this.lights.push({ x: kx + x * u, y: kt - (14 + h) * u, r: 24 * u, c: '#ffb457' }); }
    // Bild an der Wand: der Haldensee
    const px = W * 0.52, py = f - 158 * u; if (py > top + 74 * u) { rrect(c, px - 31 * u, py - 25 * u, 62 * u, 50 * u, 4 * u); c.fillStyle = '#d9a441'; c.fill(); c.save(); c.beginPath(); c.rect(px - 26 * u, py - 20 * u, 52 * u, 40 * u); c.clip(); g = c.createLinearGradient(0, py - 20 * u, 0, py + 20 * u); g.addColorStop(0, '#6f8fd8'); g.addColorStop(1, '#ffc9a8'); c.fillStyle = g; c.fillRect(px - 26 * u, py - 20 * u, 52 * u, 40 * u); c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(px - 30 * u, py + 8 * u); c.lineTo(px - 10 * u, py - 14 * u); c.lineTo(px + 2 * u, py); c.lineTo(px + 14 * u, py - 9 * u); c.lineTo(px + 32 * u, py + 8 * u); c.fill(); c.fillStyle = '#8fc4ee'; c.fillRect(px - 26 * u, py + 8 * u, 52 * u, 14 * u); c.restore(); }
    // Teppich
    for (const [k, col] of [[1, '#7f1834'], [0.94, '#c9304c'], [0.74, '#fff1d6'], [0.68, '#c9304c'], [0.4, '#a3203f']]) ell(c, W / 2, y + 2 * u, 150 * u * k, 33 * u * k, col); for (let i = 0; i < 14; i++) { const w = (i / 14) * TAU; c.save(); c.translate(W / 2 + Math.cos(w) * 126 * u, y + 2 * u + Math.sin(w) * 27.5 * u); c.scale(1, 0.55); c.drawImage(flake('#ffffff', 1), -8 * u, -8 * u, 16 * u, 16 * u); c.restore(); }
    const ls = { lights: this.lights }; garland(c, ls, -8, top + 62 * u, W / 2, top + 74 * u, 16 * u, 9, ['#ffc865', '#ff7a6b', '#8fe0ff', '#a6f0a0'], 15 * u); garland(c, ls, W / 2, top + 74 * u, W + 8, top + 62 * u, 16 * u, 9, ['#a6f0a0', '#8fe0ff', '#ff7a6b', '#ffc865'], 15 * u);
    g = c.createLinearGradient(0, 0, 0, top + 60 * u); g.addColorStop(0, 'rgba(24,8,28,.75)'); g.addColorStop(1, 'rgba(24,8,28,0)'); c.fillStyle = g; c.fillRect(0, 0, W, top + 60 * u); this.bg = cv; this.key = [W, H, dpr, y].join();
  }
  draw(c, W, H, dpr, T, dt, top) {
    const box = $('wohn').getBoundingClientRect(), s = $('stage').getBoundingClientRect(); this.W = W; this.u = W / 390; this.y = Math.round(box.top - s.top - 22 * this.u); const { u, y } = this; if (y < 100) return; if (this.key !== [W, H, dpr, y].join()) this.paint(W, H, dpr, top); this.t += dt;
    c.globalAlpha = 1; c.drawImage(this.bg, 0, 0, W, H);
    // Feuer, Schnee vor dem Fenster, Lichter
    const [fx, fy] = this.fire; c.globalCompositeOperation = 'lighter'; stamp(c, '#ff9a4a', fx, fy - 20 * u, (120 + Math.sin(T * 9) * 6) * u, 0.55); for (const [k, col, w] of [[1, '#ff6a2a', 15], [0.72, '#ffb03a', 10], [0.42, '#fff0b0', 6]]) for (let i = -1; i < 2; i++) { const h = (42 - Math.abs(i) * 14 + Math.sin(T * 11 + i * 2) * 5 + Math.sin(T * 17 + i) * 3) * k * u, x = fx + i * 13 * u + Math.sin(T * 7 + i * 3) * 2 * u; c.globalAlpha = 0.85; c.fillStyle = col; c.beginPath(); c.moveTo(x - w * u, fy + 4 * u); c.quadraticCurveTo(x - w * u, fy - h * 0.5, x, fy - h); c.quadraticCurveTo(x + w * u, fy - h * 0.5, x + w * u, fy + 4 * u); c.fill(); } for (const [i, l] of this.lights.entries()) stamp(c, l.c, l.x, l.y, l.r, 0.72 + 0.28 * Math.sin(T * 2 + i * 1.7)); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    const [wx, wy, a] = this.win; c.save(); c.beginPath(); c.rect(wx - a, wy - a, a * 2, a * 2); c.clip(); for (let i = 0; i < 16; i++) { const v = 0.3 + (i % 4) * 0.12; ell(c, wx - a + ((i * 37 * u + Math.sin(T + i) * 6 * u) % (a * 2)), wy - a + ((i * 29 * u + T * 40 * v * u) % (a * 2)), 1.7 * u, 1.7 * u, '#ffffff'); } c.restore(); c.fillStyle = '#5a3020'; c.fillRect(wx - 2.5 * u, wy - a, 5 * u, a * 2); c.fillRect(wx - a, wy - 2.5 * u, a * 2, 5 * u); rrect(c, wx - a - 11 * u, wy + a - 2 * u, a * 2 + 22 * u, 10 * u, 5 * u); c.fillStyle = '#ffffff'; c.fill();
    if (!save.met.some(Boolean)) { this.fx.step(dt); return; }
    for (const [k, x, yy] of this.others()) drawPal(c, k, x, yy, 66 * u, { t: T, dir: x < W / 2 ? 1 : -1, sad: hungry(k), night: isNight(), happy: this.love > 0 && k !== this.i });
    this.chew = Math.max(0, this.chew - dt); this.love = Math.max(0, this.love - dt); this.no = Math.max(0, this.no - dt * 1.4); const i = this.i, bite = this.fly.length > 0;
    const hop = this.love > 0 && !this.chew ? Math.abs(Math.sin(this.t * 6)) * 0.22 : 0; drawPal(c, i, W / 2 + Math.sin(this.no * 22) * this.no * 7 * u, y, 148 * u, { t: T, hop, chew: this.chew > 0, happy: this.love > 0 && !this.chew, sad: hungry(i) && !this.chew && !this.love && !bite, open: i === 2 && bite, wave: i === 3 && this.love > 0 });
    const my = y - 78 * u; if (this.chew > 0 && Math.random() < dt * 16) this.fx.add({ k: 'shard', x: W / 2 + (Math.random() - 0.5) * 20 * u, y: my, vx: (Math.random() - 0.5) * 120, vy: -60, g: 600, life: 0.5, r: 4 * u, c: '#ffcf8a' });
    for (const f of this.fly) { f.t += dt / 0.5; const e = smooth(Math.min(1, f.t)); drawFood(c, f.id, lerp(f.x, W / 2, e), lerp(f.y, my, e) - Math.sin(e * Math.PI) * 60 * u, lerp(48, 34, e) * u, e * 5); if (f.t >= 1) { this.eaten(f); f.done = true; } } this.fly = this.fly.filter(f => !f.done);
    this.fx.step(dt); this.fx.draw(c);
    if (this.banner) { const b = this.banner; b.t += dt; if (b.t > 2) this.banner = null; else { const k = backOut(clamp(b.t * 4)) * (b.big ? 1.5 : 1); c.save(); c.globalAlpha = clamp((2 - b.t) * 3); c.translate(W / 2, y - 182 * u); c.scale(k, k); c.font = `800 ${27 * u}px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 6 * u; c.strokeStyle = 'rgba(40,10,40,.75)'; c.strokeText(b.text, 0, 0); c.fillStyle = b.c; c.fillText(b.text, 0, 0); c.restore(); } }
  }
}

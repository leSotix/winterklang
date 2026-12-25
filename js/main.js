import { CONFIG } from './config.js';
import { audio } from './audio.js';
import { save, persist, resetProgress, record, bestOf } from './store.js';
import { LEVELS, DIFFS, DIFF_IDS } from './levels.js';
import { Scene, SCENES } from './scenes.js';
import { Game } from './game.js';
import { GiftShow, TAPS, artGift, artTwoWorlds, artStage, Globe, Modenschau } from './gifts.js';
import { PALS, Pack, palsInGame, isNight } from './pals.js';
import { Karte, santa } from './karte.js';
import { Huette } from './huette.js';
import { buch } from './buch.js';
import { Eigene } from './eigene.js';
import { ownSong } from './custom.js';
import { tube } from './tube.js';
import { reward, skilled, hungry, level as palLevel, drawFood, FOODS } from './tiere.js';
import { fresh, itemIcon } from './kleidung.js';
import { find, whenFound } from './eggs.js';
import { FX } from './fx.js';
import { $, el, tap, toast, busy, nr, starSvg, twice, pic } from './ui.js';
import { clamp, TAU, stamp, flake, heartPath } from './gfx.js';

const query = new URLSearchParams(location.search), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), dbg = local ? query : new URLSearchParams(), LAST = LEVELS.length - 1;
const app = $('app'), stage = $('stage'), ctx = stage.getContext('2d', { alpha: false });
// eco: weniger Bildpunkte, falls das Gerät im letzten Level nicht flüssig war
let eco = false, lag = 0.016, W = 390, H = 844, dpr = 2, level = clamp(save.last | 0, 0, LAST), own = null, screen = 'title', scene = null, sceneIx = -1, game = null, show = null, globe = null, safeTop = 0, safeBot = 0, last = performance.now(), T = 0;
const karte = new Karte(), hut = new Huette(), menuFx = new FX();

/* ---------- Begleiter ---------- */
const pack = new Pack(), over = $('over'), octx = over.getContext('2d'); let bubT, palT, ridge = 600, cheer = null;
const small = () => H <= 640, unit = () => W / 390, footY = () => ridge - 3 * unit();
function say(msg, ms = 4300) { $('bubble').textContent = msg; $('bubble').classList.add('on'); clearTimeout(bubT); bubT = setTimeout(() => $('bubble').classList.remove('on'), ms); }
function packUI() { const any = save.met.some(Boolean); $('pals').hidden = !any; pack.show(save.met, W, false); $('openTiere').classList.toggle('neu', any && (fresh().length > 0 || save.met.some((m, i) => m && hungry(i)))); }
// Wer eines der ersten vier Level geschafft hat, bekommt auf der Karte Besuch
function greet() {
  packUI(); clearTimeout(palT); const i = save.met.findIndex((m, k) => !m && save.stars[k] > 0); if (i < 0) return;
  palT = setTimeout(() => {
    if (screen !== 'menu') return; save.met[i] = true; persist(); packUI(); sizes();
    if (save.met.every(Boolean)) { pack.startSleigh(); setTimeout(() => screen === 'menu' && say(PALS[i].hello, 5200), 8500); }
    else { audio.jingle(5); [72, 76, 79].forEach((m, k) => audio.bell(m, k * 0.1, 0.2)); setTimeout(() => screen === 'menu' && say(PALS[i].hello), 900); }
    palT = setTimeout(greet, save.met.every(Boolean) ? 14000 : 6200);
  }, 1100);
}
function drawOver(dt) {
  const after = screen === 'result' && cheer && save.met.some(Boolean), on = (screen === 'menu' && pack.busy) || after; if (over.hidden === on) over.hidden = !on; if (!on) return;
  if (over.width !== stage.width || over.height !== stage.height) { over.width = stage.width; over.height = stage.height; }
  octx.setTransform(dpr, 0, 0, dpr, 0, 0); octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over'; octx.clearRect(0, 0, W, H);
  if (after) { const r = $('rpals').getBoundingClientRect(), y = r.bottom - stage.getBoundingClientRect().top - 6; if (r.height > 30) pack.cheer(octx, T, y, Math.min(unit(), r.height / 82), cheer.mood, T - cheer.t); } else pack.over(octx, W, H, T, dt);
}

/* ---------- Bildschirme ---------- */
function go(name) {
  screen = name; app.dataset.screen = name; if (!['takt', 'game', 'paused', 'diff'].includes(name)) tube.hide();
  const on = { title: ['title'], menu: ['menu'], game: ['hud'], how: ['how'], paused: ['hud', 'paused'], result: ['result'], gift: ['gift'], reveal: ['reveal'], tiere: ['tiere'], diff: [game ? 'hud' : 'menu', 'diff'] }[name] || ['menu', name];
  for (const s of document.querySelectorAll('.screen')) { const a = on.includes(s.id); s.classList.toggle('on', a); s.inert = !a || (on.length > 1 && s.id !== on[on.length - 1]); }
}
const eigene = new Eigene({ go, play: o => startLevel(o) });

/* ---------- Größe ---------- */
function layout() {
  const r = app.getBoundingClientRect(); if (r.width < 10 || r.height < 10) return;
  W = Math.round(r.width); H = Math.round(r.height); dpr = Math.min(eco ? 1.4 : 2, devicePixelRatio || 1);
  stage.width = W * dpr; stage.height = H * dpr;
  const p = document.createElement('div'); p.style.cssText = 'position:absolute;height:env(safe-area-inset-top,0px)'; app.append(p); safeTop = Math.max(8, p.offsetHeight); p.style.height = 'env(safe-area-inset-bottom,0px)'; safeBot = p.offsetHeight; p.remove(); pack.show(save.met, W, true);
  sceneIx = -1; info(); sizes(true); if (screen === 'menu') center(level, 'instant');
  if (game) { useScene(own ? own.scene : level); game.safeTop = safeTop; if (game.deck === tube) game.veil = veil(); game.resize(scene); }
  if (show) show.resize(W, H);
}
// Höhe der Tafel unten bestimmt, wo die Schneekante liegt und wie lang die Karte ist
let laid = '';
function sizes(force) {
  ridge = H - document.querySelector('.info').offsetHeight + 6; const foot = H - ridge + (save.met.some(Boolean) ? 58 * unit() : 0), key = [W, H, dpr, Math.round(foot / 24)].join(); if (key === laid && !force) return; laid = key;
  $('weg').style.height = karte.layout(W, H, dpr, foot) + 'px'; $('side').style.bottom = H - ridge + (save.met.some(Boolean) ? 70 : 18) * unit() + 'px'; $('pals').style.bottom = H - ridge - 8 + 'px'; $('bubble').style.bottom = H - ridge + 78 * unit() + 'px';
  LEVELS.forEach((_, i) => { const [x, y] = karte.at(i), u = unit(); nodes[i].style.transform = `translate(${x * u - 42}px, ${y * u - 42}px)`; });
}
const veil = () => { const r = $('tube').getBoundingClientRect(); return r.bottom - app.getBoundingClientRect().top; };
function useScene(i) { if (sceneIx !== i) { scene = new Scene(i, W, H, dpr); sceneIx = i; } return scene; }

/* ---------- Karte ---------- */
const unlocked = i => i === 0 || save.stars[i - 1] > 0 || dbg.has('all'), opened = () => { let i = 0; while (i < LAST && unlocked(i + 1)) i++; return i; };
const nodes = LEVELS.map((l, i) => { const b = el('button', 'knoten'); b.type = 'button'; b.addEventListener('click', e => { e.stopPropagation(); audio.unlock(); if (i === level) unlocked(i) ? startLevel() : wobble(); else { audio.click(); select(i); } }); $('weg').append(b); return b; });
const wobble = () => { audio.thud(); toast($('lvSong').textContent + '.'); };
function select(i) { level = i; if (unlocked(i)) { save.last = i; persist(); } info(); sizes(); center(i, 'smooth'); }
function center(i, behavior) { $('karte').scrollTo({ top: karte.at(i)[1] * unit() - (safeTop + 56 + ridge) / 2 + 10, behavior }); }
let ahead;
function info() {
  const l = LEVELS[level], open = unlocked(level), won = save.won[level], op = save.opened[level], d = DIFFS[save.diff], b = bestOf(level);
  $('lvName').textContent = l.name; $('lvSong').textContent = open ? l.title : `Hol zuerst einen Stern in „${LEVELS[level - 1].name}“`;
  $('lvStars').innerHTML = [0, 1, 2].map(i => starSvg(save.stars[level] > i)).join(''); $('lvStars').setAttribute('aria-label', `${save.stars[level]} von 3 Sternen`);
  $('lvRec').textContent = b ? `Rekord ${nr(b.p)} auf ${DIFFS[b.diff].name}` : open ? 'Noch kein Rekord' : ''; $('sum').textContent = `★ ${save.stars.reduce((a, c) => a + c, 0)}/36`;
  $('diffA').textContent = d.name; $('diffA').style.color = d.col; $('openDiff').setAttribute('aria-label', `Schwierigkeit ändern, jetzt ${d.name}`);
  $('play').disabled = !open; $('play').textContent = open ? (save.stars[level] ? 'Nochmal spielen' : 'Spielen') : 'Noch verschlossen';
  $('giftpic').replaceChildren(artGift(level, 64, op ? { open: 1, light: 0.35 } : {}));
  $('gifttext').textContent = op ? `${CONFIG.gifts[level].title} ansehen` : won ? 'Dein Geschenk wartet. Auspacken!' : 'Mit 3 Sternen darfst du dieses Geschenk auspacken';
  $('giftline').classList.toggle('ready', won && !op); $('giftline').disabled = !won;
  nodes.forEach((n, i) => n.setAttribute('aria-label', `${i + 1}. ${LEVELS[i].name}, ${unlocked(i) ? save.stars[i] + ' von 3 Sternen' : 'noch verschlossen'}`));
  // Das Lied schon vorbereiten, aber erst, wenn sie bei einem Ort stehen bleibt
  clearTimeout(ahead); if (open && screen !== 'title') ahead = setTimeout(() => screen === 'menu' && audio.ctx && audio.song(l.song, d.speed, d.dens).catch(() => {}), 700);
}
const st = { stars: save.stars, met: save.met };
function menu(next) {
  game = null; own = null; cheer = null; if (globe) globe.run = false; globe = null; show = null; const from = level; if (next && level < LAST && unlocked(level + 1)) level++; if (unlocked(level)) { save.last = level; persist(); }
  go('menu'); audio.ambient(true); pack.night = isNight() || dbg.has('nacht'); info(); greet(); sizes(); st.lead = save.met.reduce((a, m, i) => (m && (a < 0 || palLevel(i).n > palLevel(a).n) ? i : a), -1);
  if (from !== level) { center(from, 'instant'); setTimeout(() => screen === 'menu' && center(level, 'smooth'), 450); } else center(level, 'instant');
  if (pack.night && save.met.some(Boolean)) setTimeout(() => screen === 'menu' && find('nacht'), 2600); if (day) setTimeout(party, 1700);
}
/* Besondere Tage: Weihnachten, Silvester, Valentinstag und der Tag aus der Geschenk-Karte */
const day = (() => {
  if (dbg.has('tag')) return dbg.get('tag'); const d = new Date(), k = `${d.getDate()}.${d.getMonth() + 1}.`; if (/^2[456]\.12\.$/.test(k)) return 'weihnacht'; if (k === '31.12.' || k === '1.1.') return 'silvester'; if (k === '14.2.') return 'valentin';
  const g = CONFIG.gifts.findIndex(x => { const m = /(\d{1,2})\.(\d{1,2})\.(\d{4})/.exec(x.date || ''); return m && +m[1] === d.getDate() && +m[2] === d.getMonth() + 1 && +m[3] === d.getFullYear(); }); return g >= 0 && save.opened[g] ? 'musical' : '';
})();
function party() { const k = new Date().toDateString(); if (screen !== 'menu' || save.tag === k) return; save.tag = k; persist(); say({ weihnacht: 'Frohe Weihnachten! Schau mal, wer da fliegt.', silvester: 'Guten Rutsch! Heute kracht es über der ganzen Karte.', valentin: 'Heute schneit es Herzen.', musical: 'Heute ist es so weit. Vorhang auf!' }[day] || '', 5200); setTimeout(() => find('tag'), 2400); }
let quake = 0;
function shakeGlobe() { quake = 2.8; audio.jingle(10); audio.noise({ dur: 1.6, f: 500, to: 3000, gain: 0.16 }); for (let i = 0; i < 190; i++) menuFx.add({ k: i % 3 ? 'flake' : 'spark', x: Math.random() * W, y: H * (0.2 + Math.random() * 0.6), vx: (Math.random() - 0.5) * 620, vy: -Math.random() * 700, drag: 1.2, g: 130, life: 2.4 + Math.random() * 2.4, r: (4 + Math.random() * 6) * unit(), vr: 3 }); find('kugel'); }
function drawMenu(dt) {
  const u = unit(), sc = $('karte').scrollTop; quake = Math.max(0, quake - dt); st.stars = save.stars; st.met = save.met; st.won = save.won; st.opened = save.opened; st.open = opened(); st.sel = level; st.day = day;
  ctx.save(); if (quake > 0) { const q = Math.min(1, quake) * 9; ctx.translate(Math.sin(T * 31) * q, Math.cos(T * 27) * q); } karte.draw(ctx, sc, T, dt, st); ctx.restore();
  if (day === 'weihnacht') { const f = (T % 17) / 7.5; if (f < 1) santa(ctx, -120 * u + f * (W + 330 * u), safeTop + (150 - Math.sin(f * Math.PI) * 50) * u, 0.95 * u, T); }
  if (day === 'valentin' || day === 'musical') for (let i = 0; i < 22; i++) { const x = ((i * 97 + Math.sin(T * 0.7 + i) * 26) % (W + 40)) - 20, y = ((i * 131 + T * (26 + (i % 5) * 9)) % (H + 60)) - 30, r = (6 + (i % 4) * 3) * u; ctx.globalAlpha = 0.85; if (day === 'valentin') { ctx.fillStyle = i % 2 ? '#ff7f98' : '#ff5f7f'; heartPath(ctx, x, y, r); ctx.fill(); } else { ctx.save(); ctx.translate(x, y); ctx.rotate(T * 0.4 + i); ctx.drawImage(flake('#ffffff', i % 3), -r * 1.7, -r * 1.7, r * 3.4, r * 3.4); ctx.restore(); } } ctx.globalAlpha = 1;
  snowfall.flakes(ctx, T, dt);
  let g = ctx.createLinearGradient(0, 0, 0, safeTop + 84); g.addColorStop(0, 'rgba(8,16,54,.92)'); g.addColorStop(0.55, 'rgba(8,16,54,.6)'); g.addColorStop(1, 'rgba(8,16,54,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, safeTop + 84);
  // Tafel unten: Schneewehe, auf der die Begleiter stehen
  const edge = o => { ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, ridge + o * u - 7 * u + Math.sin(x * 0.021 + 1) * 4 * u + Math.sin(x * 0.05) * 1.5 * u); ctx.lineTo(W + 8, H); ctx.closePath(); };
  g = ctx.createLinearGradient(0, ridge - 40 * u, 0, ridge); g.addColorStop(0, 'rgba(30,50,110,0)'); g.addColorStop(1, 'rgba(30,50,110,.34)'); ctx.fillStyle = g; ctx.fillRect(0, ridge - 40 * u, W, 40 * u); edge(0); g = ctx.createLinearGradient(0, ridge - 10 * u, 0, ridge + 22 * u); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#b4cdef'); ctx.fillStyle = g; ctx.fill(); edge(17); g = ctx.createLinearGradient(0, ridge, 0, H); g.addColorStop(0, '#1d3c8a'); g.addColorStop(1, '#0d1f56'); ctx.fillStyle = g; ctx.fill();
  if (save.met.some(Boolean)) pack.draw(ctx, T, dt, footY(), u, small() ? 44 : 56); menuFx.step(dt); menuFx.draw(ctx);
}
const snowfall = { snow: null, flakes(c, t, dt) { if (!this.snow || this.w !== W) { this.w = W; this.snow = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, z: 0.35 + Math.random() * 1.1, p: Math.random() * TAU })); } Scene.prototype.flakes.call({ W, H, u: W / 390, snow: this.snow }, c, t, dt); } };
// Verstecktes auf der Karte antippen
$('karte').addEventListener('click', e => {
  const r = $('karte').getBoundingClientRect(), hit = karte.poke(e.clientX - r.left, e.clientY - r.top + $('karte').scrollTop); if (!hit) return; audio.unlock(); const { id, left } = hit;
  if (left) { if (id === 'mond') audio.bell(96 - left * 2, 0, 0.12); else if (id === 'eisloch') audio.tone(170, { dur: 0.12, type: 'triangle', gain: 0.4, to: 90 }); else audio.tone(500 + 90 * (5 - left), { dur: 0.09, type: 'triangle', gain: 0.18, to: 900 }); return; }
  if (id === 'mond') { audio.jingle(12); [79, 83, 86, 91].forEach((m, k) => audio.bell(m, k * 0.12, 0.2)); } else if (id === 'eisloch') { audio.tone(120, { dur: 0.7, type: 'triangle', gain: 0.4, to: 320 }); audio.noise({ dur: 0.7, f: 900, to: 3000, gain: 0.2 }); [60, 64, 67].forEach((m, k) => audio.bell(m, 0.6 + k * 0.1, 0.2)); }
  else if (id === 'schneemann') for (let k = 0; k < 7; k++) audio.tone(640 + (k % 2) * 160, { t: k * 0.1, dur: 0.09, type: 'triangle', gain: 0.18, to: 900 }); else if (id === 'zug') for (const t of [0, 0.42]) for (const f of [523, 659, 784]) audio.tone(f, { t, dur: t ? 0.8 : 0.3, type: 'sawtooth', gain: 0.06, to: f * 0.98 });
  else { audio.tone(190, { dur: 1.6, gain: 0.3, to: 520 }); audio.tone(420, { t: 1.1, dur: 1.4, gain: 0.22, to: 160 }); audio.noise({ dur: 1.1, f: 2600, gain: 0.14 }); }
  setTimeout(() => find(id), 900);
});
whenFound((e, n) => { if (screen === 'game' && game) return game.shout(`Geheimnis: ${e.name}`, '#ffe27a'); audio.star(2); toast(`Geheimnis ${n} von 12 gefunden: ${e.name}`, true, 5200); packUI(); });
pack.onSecret = id => setTimeout(() => find(id), 1200);

/* ---------- Level ---------- */
let lock = null, starting = false, wish = null, onward = false; // onward: nach der Runde geht die Reise weiter
async function wake(on) { try { if (on) lock = await navigator.wakeLock.request('screen'); else { lock && lock.release(); lock = null; } } catch { /* nicht unterstützt */ } }
// o: eigenes Level, sonst der gewählte Ort der Karte
async function startLevel(o = null) {
  if (starting || (!o && !unlocked(level))) return;
  if (!save.tutorial) { wish = o; go('how'); return; }
  starting = true; const D = DIFFS[save.diff], slow = setTimeout(() => busy(o ? 'Dein Song wird in Noten verwandelt' : 'Die Glocken werden gestimmt'), 160), key = o ? o.id : level, rec = save.rec[key]?.[save.diff];
  try {
    const song = o ? await ownSong(o, save.diff) : await audio.song(LEVELS[level].song, D.speed, D.dens), place = o ? o.scene : level, yt = song.tube;
    if (yt) { await tube.open(yt.id); tube.from = yt.from; tube.speed = yt.speed; } else tube.hide();
    own = o; cheer = null; onward = false; if (!eco && lag > 0.024) { eco = true; layout(); } lag = 0.016; audio.ambient(false); audio.offset = save.offset / 1000; useScene(place);
    game = new Game({ scene, song, deck: yt ? tube : null, travel: (LEVELS[place].travel / D.speed) * (yt ? 1.15 : 1), slack: D.slack, mult: D.mult, storm: save.diff === 'extrem', rescue: skilled(0), solo: !o && !save.band, best0: rec ? rec.r : 0, met: save.met, ease: o ? o.fails : save.fails[level], auto: +dbg.get('auto') || 0, safeTop, onEnd: finish, pals: (c, g) => palsInGame(c, g, save.met) });
    if (dbg.has('at')) { const at = +dbg.get('at'); game.notes = game.notes.filter(n => n.t > at); game.pos = at - 1; game.max = game.notes.reduce((s, n) => s + game.worth(n) + (n.dur ? 1 : 0), 0); }
    go('game'); if (yt) game.veil = veil(); game.start(); wake(true);
  } catch (e) { console.error(e); toast(o ? e.message : 'Die Musik konnte nicht geladen werden. Tipp noch einmal auf Spielen.'); if (screen === 'game' || game) menu(); else tube.hide(); }
  finally { clearTimeout(slow); busy(null); starting = false; }
}
tube.onfail = m => { toast(m, false, 6500); if (screen === 'game' || screen === 'paused') leave(); else if (screen === 'takt') eigene.back(); };
function pauseGame() { if (screen === 'game' && game && game.pause()) go('paused'); }
function finish(r) {
  wake(false); const o = own, d = save.diff, D = DIFFS[d], first3 = !o && r.stars === 3 && !save.opened[level], had = new Set(fresh().map(i => i.id)), hits = r.count.perfect + r.count.great + r.count.ok;
  if (o) { o.stars = Math.max(o.stars, r.stars); o.fails = r.stars < 3 ? Math.min(4, o.fails + 1) : o.fails; }
  else { if (r.stars < 3) save.fails[level] = Math.min(4, save.fails[level] + 1); else save.won[level] = true; save.stars[level] = Math.max(save.stars[level], r.stars); }
  const rec = record(o ? o.id : level, d, { p: r.points, c: r.best, m: r.count.miss, s: r.stars, r: r.ratio }), loot = hits > 5 ? reward({ stars: r.stars, full: r.full, diff: d }) : { got: {}, ups: [] }, neu = fresh().filter(i => !had.has(i.id)); persist();
  setTimeout(() => {
    $('rstars').innerHTML = [0, 1, 2].map(i => starSvg(r.stars > i)).join(''); [...$('rstars').children].forEach((s, i) => { s.style.animationDelay = `${0.35 + i * 0.42}s`; if (r.stars > i) setTimeout(() => screen === 'result' && audio.star(i), 420 + i * 420); });
    $('rtitle').textContent = r.full && r.stars === 3 ? 'Fehlerfrei!' : ['Gleich nochmal', 'Ein Anfang', 'Fast geschafft', 'Drei Sterne!'][r.stars];
    const left = Math.max(1, Math.ceil((1 - r.ratio / r.need) * 100));
    $('rtext').textContent = first3 ? 'Schau mal nach oben …' : r.stars === 3 ? 'Alle Lichter leuchten.' : `Dir fehlen noch ${left} % bis zum dritten Stern${o || save.won[level] ? '.' : ' und zum Geschenk. Beim nächsten Mal hilft dir das Christkind ein bisschen.'}`;
    $('rrec').classList.toggle('neu', rec.best); $('rrec').textContent = rec.best ? (rec.old ? `Neuer Rekord auf ${D.name}! Vorher ${nr(rec.old.p)}` : `Dein erster Rekord auf ${D.name}`) : rec.old ? `Dein Rekord auf ${D.name}: ${nr(rec.old.p)}` : '';
    $('rpoints').textContent = nr(r.points); $('rcombo').textContent = r.best; $('rmiss').textContent = r.count.miss;
    const lt = []; for (const f in loot.got) { const x = el('span', 'lt'); x.append(pic(34, 34, c => drawFood(c, f, 17, 17, 29)), el('b', '', '+' + loot.got[f])); x.setAttribute('aria-label', `${loot.got[f]} ${FOODS[f].name}`); lt.push(x); } for (const it of neu.slice(0, 1)) { const x = el('span', 'lt neu'); x.append(pic(34, 34, c => itemIcon(c, it.id, 34)), el('b', '', it.name)); lt.push(x); } $('rloot').replaceChildren(...lt);
    cheer = { t: T, mood: r.stars === 3 ? 'jubel' : r.stars ? 'gut' : 'trost' }; $('rpals').hidden = !save.met.some(Boolean); onward = !o && r.stars > 0 && level < LAST && !save.stars[level + 1]; $('rmenu').textContent = o ? 'Zu den eigenen Leveln' : onward ? 'Weiterreisen' : 'Zur Karte';
    $('ractions').classList.toggle('wait', first3); go('result');
    if (r.stars) game && game.fx.confetti(W / 2, H * 0.42, W / 390, ['#ffd36b', '#ff7a6b', '#8fe0ff', '#ffffff'], 30 + r.stars * 20);
    if (loot.ups.length) setTimeout(() => screen === 'result' && toast(loot.ups.map(([i, n]) => `${PALS[i].name} ist jetzt auf Stufe ${n}!`).join(' '), true), 1900);
    if (first3) setTimeout(() => screen === 'result' && openGift(), 3300);
  }, 500);
}
function leave() { const o = own; wake(false); menu(onward); if (o) eigene.open(); }

/* ---------- Geschenk ---------- */
const HINTS = ['Drück drauf!', 'Fester!', 'Es wackelt schon', 'Gleich ist es offen', 'Noch einmal!'];
function openGift() {
  audio.ambient(false); show = new GiftShow(level, W, H, () => reveal(true)); go('gift'); $('gifthint').textContent = 'Ein Geschenk für dich'; const s = show; setTimeout(() => { if (show === s && !s.taps) $('gifthint').textContent = HINTS[0]; }, 1500);
}
function reveal(isNew) {
  const g = CONFIG.gifts[level]; save.opened[level] = true; persist(); let card;
  if (globe) { globe.run = false; globe = null; }
  if (g.kind === 'splitfiction') { card = el('div', 'case'); card.append(artTwoWorlds()); const d = el('div'); d.append(el('h2', '', g.title), el('p', 'line', g.line), el('p', 'txt', g.text)); if (CONFIG.from) d.append(el('p', 'txt', `Von ${CONFIG.from}`)); card.append(d); }
  else if (g.kind === 'ticket') {
    card = el('div', 'ticket'); const a = el('div', 'a'), t = el('div', 't'), b = el('div', 'b'); a.append(artStage()); t.append(el('p', '', 'Disneys'), el('h2', '', g.title), el('p', 'line', g.line)); a.append(t);
    const dl = el('dl'); for (const v of [CONFIG.name ? `Ticket für ${CONFIG.name}` : 'Ein Ticket für dich', g.date, g.place, g.seat]) if (v) dl.append(el('dd', '', v)); b.append(dl, el('p', 'txt', g.text)); if (CONFIG.from) b.append(el('p', 'txt', `Von ${CONFIG.from}`)); card.append(a, b);
  } else if (g.kind === 'globe') { card = el('div', 'globe'); const c = el('canvas'); card.append(c, el('h2', '', g.title), el('p', '', g.line), el('p', '', g.text)); globe = new Globe(c); }
  else if (g.kind === 'outfit') { card = el('div', 'case mode'); const c = el('canvas'), d = el('div'); d.append(el('h2', '', g.title), el('p', 'txt', g.text), el('p', 'line', 'Liegt ab jetzt im Kleiderschrank der Tierhütte')); card.append(c, d); globe = new Modenschau(c, g.item); }
  else { card = el('div', 'letter'); card.append(el('h2', '', g.title), el('p', '', g.text)); if (CONFIG.from) card.append(el('p', 'sig', CONFIG.from)); }
  $('card').replaceChildren(card); show = null; go('reveal'); const on = isNew && level < LAST; $('revealDone').textContent = on ? 'Weiterreisen' : 'Zur Karte'; $('revealDone').dataset.next = on ? 1 : ''; if (isNew) { audio.star(2); audio.jingle(6); } audio.ambient(true);
}

/* ---------- Schwierigkeit ---------- */
function diffSheet() {
  const key = game ? (own ? own.id : level) : level;
  $('diffs').replaceChildren(...DIFF_IDS.map((id, n) => { const d = DIFFS[id], b = el('button'), t = el('div'), r = save.rec[key]?.[id]; b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(save.diff === id));
    b.append(pic(44, 44, c => { stamp(c, d.col, 22, 22, 26, 0.5); c.globalAlpha = 1; const k = n + 1, R = [0, 0, 9, 11, 11][k], s = [0, 34, 24, 21, 19][k]; for (let i = 0; i < k; i++) { const a = -Math.PI / 2 + (i * TAU) / k; c.drawImage(flake(d.col, 1), 22 + Math.cos(a) * R - s / 2, 22 + Math.sin(a) * R - s / 2, s, s); } })); const h = el('b', '', d.name); h.style.color = d.col; t.append(h, el('span', '', d.text)); b.append(t, el('small', '', `Punkte ×${String(d.mult).replace('.', ',')}${r ? '\n' + nr(r.p) : ''}`)); b.onclick = () => { audio.click(); save.diff = id; persist(); diffSheet(); }; return b; }));
  $('diffDone').textContent = game ? 'Level neu starten' : 'Fertig'; go('diff');
}

/* ---------- Einstellungen ---------- */
$('sBand').addEventListener('change', e => { save.band = e.target.checked; persist(); audio.click(); });
function settings() { $('sBand').checked = save.band; $('sMusic').value = save.music; $('sFx').value = save.fx; $('sOff').value = save.offset; $('sOffOut').textContent = `${save.offset} ms`; }
for (const [id, k] of [['sMusic', 'music'], ['sFx', 'fx']]) $(id).addEventListener('input', e => { save[k] = +e.target.value; audio.setVolumes({ [k]: save[k] }); persist(); });
$('sFx').addEventListener('change', () => audio.star(1));
$('sOff').addEventListener('input', e => { save.offset = +e.target.value; $('sOffOut').textContent = `${save.offset} ms`; persist(); });
twice($('reset'), 'Nochmal tippen: alles zurücksetzen', () => { resetProgress(); toast('Alles ist wieder eingepackt.'); level = 0; karte.fogOn = false; karte.pos = 0; hut.i = 0; menu(); });

/* ---------- Anleitungsbilder ---------- */
function drawHow() {
  const d = SCENES[0], tile = (c, x, y, w, h) => { const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, d.tile[1]); g.addColorStop(1, d.tile[0]); c.fillStyle = d.tile[2]; c.beginPath(); c.roundRect ? c.roundRect(x, y + 5, w, h, 8) : c.rect(x, y + 5, w, h); c.fill(); c.fillStyle = g; c.beginPath(); c.roundRect ? c.roundRect(x, y, w, h, 8) : c.rect(x, y, w, h); c.fill(); c.drawImage(flake(d.tile[2]), x + w / 2 - 12, y + h / 2 - 9, 24, 18); };
  const finger = (c, x, y, p) => { if (p > 0) { c.globalAlpha = 1 - p; c.strokeStyle = '#ffe27a'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, 14 + p * 20, 9 + p * 12, 0, 0, TAU); c.stroke(); c.globalAlpha = 1; } c.fillStyle = '#ffdcc4'; c.beginPath(); c.arc(x, y + 5, 8, Math.PI, TAU); c.lineTo(x + 8, y + 42); c.lineTo(x - 8, y + 42); c.fill(); c.fillStyle = '#fff3ea'; c.beginPath(); c.ellipse(x, y + 3, 4.6, 4, 0, 0, TAU); c.fill(); };
  for (let k = 0; k < 3; k++) {
    const c = $('how' + k).getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); const g = c.createLinearGradient(0, 0, 0, 88); g.addColorStop(0, '#6f8fd0'); g.addColorStop(1, '#173a78'); c.fillStyle = g; c.fillRect(0, 0, 132, 88); c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 1.5; for (const x of [22, 66, 110]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 88); c.stroke(); }
    const p = (T * 0.6 + k * 0.2) % 1, y = Math.min(p * 1.7, 1) * 68 - 24, hit = clamp((p - 0.59) * 3.2), xs = k === 2 ? [25, 69] : [69]; for (const x of [25, 69]) c.drawImage(flake('#ffffff'), x + 7, 47, 24, 18);
    if (k === 1) { const top = Math.max(-10, y - 62 + hit * 40); c.fillStyle = 'rgba(190,232,255,.75)'; c.fillRect(80, top, 16, y - top + 8); c.globalCompositeOperation = 'lighter'; for (let q = y - 8; q > top; q -= 13) stamp(c, ['#ffc865', '#ff7a6b', '#8fe0ff'][((q / 13) | 0) % 3 < 0 ? 0 : ((q / 13) | 0) % 3], 88, q, hit ? 13 : 9, 1); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
    if (k === 2) { c.strokeStyle = '#ffc865'; c.lineWidth = 5; c.beginPath(); c.moveTo(44, y + 11); c.lineTo(88, y + 11); c.stroke(); } for (const x of xs) { c.globalAlpha = k === 1 ? 1 : 1 - hit; tile(c, x, y, 38, 22); c.globalAlpha = 1; finger(c, x + 19, 58 + (hit > 0 ? 0 : 9), hit > 0 ? (k === 1 ? (hit * 2.5) % 1 : hit) : 0); }
  }
}

/* ---------- Knöpfe ---------- */
tap('enter', () => { karte.pos = Math.min(level, opened()); menu(); }); tap('play', () => startLevel()); tap('openSettings', () => { settings(); go('settings'); }); tap('closeSettings', () => { go('menu'); info(); }); tap('howGo', () => { save.tutorial = true; persist(); startLevel(wish); });
tap('openDiff', diffSheet); tap('pauseDiff', diffSheet); tap('diffDone', () => { if (game) startLevel(own); else { go('menu'); info(); sizes(); } });
tap('resume', () => { go('game'); game.resume(); }); tap('restart', () => startLevel(own)); tap('quit', leave); tap('ragain', () => startLevel(own)); tap('rmenu', leave);
tap('giftline', () => { if (save.opened[level]) reveal(false); else if (save.won[level]) openGift(); });
tap('revealDone', () => menu(!!$('revealDone').dataset.next));
tap('openTiere', () => { go('tiere'); hut.open(); }); tap('closeTiere', () => menu()); tap('openBuch', () => { buch(); go('buch'); }); tap('closeBuch', () => go('menu')); tap('openEigene', () => eigene.open()); tap('closeEigene', () => menu());
$('pause').addEventListener('click', pauseGame);
$('pals').addEventListener('pointerdown', e => { audio.unlock(); const p = pack.hit(e.clientX - stage.getBoundingClientRect().left); if (p) pack.poke(p, footY(), unit()); });
$('pals').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const p = pack.a.filter(q => q.on)[(Math.random() * save.met.filter(Boolean).length) | 0]; p && pack.poke(p, footY(), unit()); } });
// Schriftzug: langes Drücken schüttelt die Schneekugel, ein Tipp ruft den Schlitten, sobald alle da sind
let press, held = false;
$('marke').addEventListener('pointerdown', () => { held = false; press = setTimeout(() => { held = true; audio.unlock(); shakeGlobe(); }, 650); }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) $('marke').addEventListener(n, () => clearTimeout(press));
$('marke').addEventListener('click', () => { if (!held && save.met.every(Boolean)) { audio.unlock(); pack.startSleigh(); } });
// Paket: sofort beim Berühren reagieren
$('giftbtn').addEventListener('pointerdown', e => { if (!show) return; e.preventDefault(); const r = stage.getBoundingClientRect(); show.tap(e.clientX - r.left, e.clientY - r.top); if (show.taps) $('gifthint').textContent = show.taps >= TAPS ? '' : HINTS[show.taps]; });
$('giftbtn').addEventListener('keydown', e => { if (show && (e.key === 'Enter' || e.key === ' ') && !e.repeat) { show.tap(W / 2, H / 2); $('gifthint').textContent = show.taps >= TAPS ? '' : HINTS[show.taps]; } });

/* ---------- Eingabe im Spiel ---------- */
const lateOf = e => { const d = (performance.now() - e.timeStamp) / 1000; return d > 0 && d < 0.2 ? d : 0; };
const at = p => { const r = stage.getBoundingClientRect(); return [p.clientX - r.left, p.clientY - r.top]; };
if ('ontouchstart' in window) {
  stage.addEventListener('touchstart', e => { e.preventDefault(); if (screen === 'game' && game) for (const p of e.changedTouches) game.down(p.identifier, ...at(p), lateOf(e)); }, { passive: false });
  for (const n of ['touchend', 'touchcancel']) stage.addEventListener(n, e => { e.preventDefault(); if (game) for (const p of e.changedTouches) game.up(p.identifier); }, { passive: false });
  stage.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
}
stage.addEventListener('mousedown', e => { if (screen === 'game' && game) game.down('m', ...at(e), lateOf(e)); }); window.addEventListener('mouseup', () => game && game.up('m'));
const KEYS = { d: 0, f: 1, j: 2, k: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
addEventListener('keydown', e => { if (e.repeat || !game) return; if (screen === 'game') { if (e.key === 'Escape') return pauseGame(); const l = KEYS[e.key]; if (l !== undefined) { e.preventDefault(); game.down('k' + l, game.x(l + 0.5, 1), game.hit, lateOf(e)); } } });
addEventListener('keyup', e => { const l = KEYS[e.key]; if (l !== undefined && game) game.up('k' + l); });
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => { if (!e.target.closest('input')) e.preventDefault(); }); document.addEventListener('contextmenu', e => { if (!e.target.closest('input')) e.preventDefault(); });
document.addEventListener('touchmove', e => { if (!e.target.closest('#karte, .panel, #schrank')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseGame(); audio.ctx && audio.ctx.suspend().catch(() => {}); } else if (audio.ctx) audio.ctx.resume().catch(() => {}); });
document.addEventListener('pointerdown', () => { if (audio.ctx && audio.ctx.state !== 'running') audio.ctx.resume().catch(() => {}); }, true);

/* ---------- Bildschleife ---------- */
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (screen === 'title') { useScene(0).back(ctx, T, 1, 0.3, 0); if (save.met.some(Boolean)) pack.draw(ctx, T, dt, H * 0.62, W / 390, 74); scene.flakes(ctx, T, dt); }
  else if (screen === 'tiere') hut.draw(ctx, W, H, dpr, T, dt, safeTop);
  else if (screen === 'gift' && show) { if (game) scene.back(ctx, T, 1, 0, 0); else drawMenu(dt); show.update(dt); if (show) show.draw(ctx); }
  else if (game) { if (screen === 'game') lag += (dt - lag) * 0.01; game.update(dt, T); game.draw(ctx, dt); }
  else if (screen !== 'reveal') { drawMenu(dt); if (screen === 'how') drawHow(); }
  drawOver(dt);
  if (dbg.has('fps')) { fps.push(performance.now() - now); if (fps.length > 60) fps.shift(); ctx.fillStyle = '#fff'; ctx.font = '14px monospace'; ctx.textAlign = 'left'; ctx.fillText((fps.reduce((a, b) => a + b, 0) / fps.length).toFixed(1) + 'ms', 8, H - 12); }
}
const fps = [];

/* ---------- Start ---------- */
$('dedication').textContent = CONFIG.name ? `Für ${CONFIG.name}` : 'Für dich';
audio.vol = { music: save.music, fx: save.fx };
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
$('installHint').hidden = !(ios && !standalone); if (!unlocked(level)) level = 0;
layout(); go('title'); requestAnimationFrame(frame);
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (!document.activeElement?.matches?.('input')) layout(); }, 120); });
if ('serviceWorker' in navigator && !dbg.has('nosw') && !local) navigator.serviceWorker.register('sw.js').catch(() => {});
if (local) window.__w = { get game() { return game; }, get show() { return show; }, get screen() { return screen; }, get W() { return W; }, get H() { return H; }, save, audio, tube, pack, karte, hut, eigene, greet, startLevel, menu, openGift, reveal, finish, select, go, find, shakeGlobe, setLevel: i => { level = i; } };

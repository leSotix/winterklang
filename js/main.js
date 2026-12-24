import { CONFIG } from './config.js';
import { audio } from './audio.js';
import { save, persist, resetProgress } from './store.js';
import { Scene, SCENES } from './scenes.js';
import { Game } from './game.js';
import { GiftShow, TAPS, artGift, artTwoWorlds, artStage, Globe, sphere } from './gifts.js';
import { PALS, Pack, palsInGame } from './pals.js';
import { customSong, importSong, removeSong } from './custom.js';
import { clamp, lerp, TAU, canvas, stamp, starPath, fir, rng, flake, mixc, garland } from './gfx.js';

const $ = id => document.getElementById(id);
const LEVELS = [
  { name: 'Haldensee', song: 'jingle', title: 'Jingle Bells auf dem gefrorenen See', travel: 2.05 },
  { name: 'Eishöhle', song: 'shchedryk', title: 'Carol of the Bells unterm Nordlicht', travel: 1.85 },
  { name: 'Christkindlmarkt', song: 'halls', title: 'Deck the Halls zwischen den Buden', travel: 1.75 },
  { name: 'Heilige Nacht', song: 'silent', title: 'Stille Nacht an der kleinen Kapelle', travel: 2.1 },
];
const query = new URLSearchParams(location.search), local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), dbg = local ? query : new URLSearchParams();
const app = $('app'), stage = $('stage'), ctx = stage.getContext('2d', { alpha: false });
// eco: weniger Bildpunkte, falls das Gerät im letzten Level nicht flüssig war
let eco = false, lag = 0.016, W = 390, H = 844, dpr = 2, level = 0, screen = 'title', scene = null, sceneIx = -1, game = null, show = null, globe = null, safeTop = 0, safeBot = 0, last = performance.now(), T = 0, menuBg = null;

/* ---------- Versteckte Begleiter ---------- */
const pack = new Pack(), over = $('over'), octx = over.getContext('2d'); let bubT, palT, lastScroll = 0;
const small = () => H <= 640;
function say(msg, ms = 4300) { $('bubble').textContent = msg; $('bubble').classList.add('on'); clearTimeout(bubT); bubT = setTimeout(() => $('bubble').classList.remove('on'), ms); }
function packUI() { const any = save.met.some(Boolean); $('pals').hidden = !any; $('menu').classList.toggle('pack', any); pack.show(save.met, W, false); }
// Wer ein Level geschafft hat, bekommt im Menü Besuch
function greet() {
  packUI(); clearTimeout(palT); const i = save.stars.findIndex((s, k) => s > 0 && !save.met[k]); if (i < 0) return;
  palT = setTimeout(() => {
    if (screen !== 'menu') return; save.met[i] = true; persist(); packUI();
    if (i === 3 && save.met.every(Boolean)) { pack.startSleigh(); setTimeout(() => screen === 'menu' && say(PALS[3].hello, 5200), 8500); }
    else { audio.jingle(5); [72, 76, 79].forEach((m, k) => audio.bell(m, k * 0.1, 0.2)); setTimeout(() => screen === 'menu' && say(PALS[i].hello), 900); }
    palT = setTimeout(greet, i === 3 ? 14000 : 6200);
  }, 1100);
}
function drawOver(dt) {
  const on = screen === 'menu' && pack.busy; if (over.hidden === on) over.hidden = !on; if (!on) return;
  if (over.width !== stage.width || over.height !== stage.height) { over.width = stage.width; over.height = stage.height; }
  octx.setTransform(dpr, 0, 0, dpr, 0, 0); octx.globalAlpha = 1; octx.globalCompositeOperation = 'source-over'; octx.clearRect(0, 0, W, H); pack.over(octx, W, H, T, dt);
}

/* ---------- Bildschirme ---------- */
function go(name) {
  screen = name; app.dataset.screen = name;
  const on = { title: ['title'], menu: ['menu'], game: ['hud'], how: ['how'], paused: ['hud', 'paused'], result: ['result'], gift: ['gift'], reveal: ['reveal'], settings: ['menu', 'settings'], diff: [game ? 'hud' : 'menu', 'diff'] }[name];
  for (const s of document.querySelectorAll('.screen')) { const a = on.includes(s.id); s.classList.toggle('on', a); s.inert = !a || (on.length > 1 && s.id !== on[on.length - 1]); }
}
let toastT;
function toast(msg) { $('toast').textContent = msg; $('toast').classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => $('toast').classList.remove('on'), 4200); }
function busy(msg) { $('busy').hidden = !msg; if (msg) $('busyText').textContent = msg; }
const tap = (id, f) => $(id).addEventListener('click', e => { audio.unlock(); audio.click(); f(e); });

/* ---------- Größe ---------- */
function layout() {
  const r = app.getBoundingClientRect(); if (r.width < 10 || r.height < 10) return;
  W = Math.round(r.width); H = Math.round(r.height); dpr = Math.min(eco ? 1.4 : 2, devicePixelRatio || 1);
  stage.width = W * dpr; stage.height = H * dpr;
  const p = document.createElement('div'); p.style.cssText = 'position:absolute;height:env(safe-area-inset-top,0px)'; app.append(p); safeTop = Math.max(8, p.offsetHeight); p.style.height = 'env(safe-area-inset-bottom,0px)'; safeBot = p.offsetHeight; p.remove(); pack.show(save.met, W, true);
  menuBg = null; sceneIx = -1;
  if (game) { useScene(level); game.safeTop = safeTop; game.resize(scene); }
  if (show) show.resize(W, H);
}
function useScene(i) { if (sceneIx !== i) { scene = new Scene(i, W, H, dpr); sceneIx = i; } return scene; }

/* ---------- Menü: Christbaumkugeln mit den Schauplätzen ---------- */
const unlocked = i => i === 0 || save.stars[i - 1] > 0 || dbg.has('all');
const baubles = [];
function paintBauble(i) {
  const d = Math.min(2, devicePixelRatio || 1) * 1.15, el = baubles[i].canvas, c = el.getContext('2d'), open = unlocked(i), R = 132, cx = 150, cy = 246;
  el.width = 300 * d; el.height = 390 * d; c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, 300, 390);
  // Faden, Schleife und Kappe
  c.strokeStyle = '#e9c878'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx, 0); c.lineTo(cx, 98); c.stroke(); c.lineWidth = 3.6; c.beginPath(); c.arc(cx, 95, 9, 0, TAU); c.stroke();
  let g = c.createLinearGradient(cx - 23, 0, cx + 23, 0); g.addColorStop(0, '#a8702a'); g.addColorStop(0.35, '#ffe9a8'); g.addColorStop(1, '#a4682a'); c.fillStyle = g; c.beginPath(); c.moveTo(cx - 21, 104); c.quadraticCurveTo(cx, 98, cx + 21, 104); c.lineTo(cx + 24, 122); c.lineTo(cx - 24, 122); c.fill();
  c.save(); c.translate(cx, cy);
  c.save(); c.beginPath(); c.arc(0, 0, R, 0, TAU); c.clip(); c.save(); c.translate(-cx, -150);
  const s = (baubles[i].scene ||= new Scene(i, 300, 330, 2, { horizon: 0.63, snow: 24 })); s.back(c, 2.2, open ? 0.25 + save.stars[i] * 0.25 : 0, 0, 0, true); if (open) s.flakes(c, 0, 0); c.restore();
  if (!open) { c.fillStyle = 'rgba(176,208,240,.72)'; c.fillRect(-R, -R, R * 2, R * 2); const r = rng(i * 9 + 1); for (let k = 0; k < 13; k++) { const q = 26 + r() * 60, a = r() * TAU, l = R * (0.35 + r() * 0.65); c.globalAlpha = 0.75; c.save(); c.translate(Math.cos(a) * l, Math.sin(a) * l); c.rotate(r() * TAU); c.drawImage(flake('#ffffff', k % 3), -q / 2, -q / 2, q, q); c.restore(); } c.globalAlpha = 1; }
  c.restore(); sphere(c, R);
  if (!open) { c.fillStyle = '#1a2f6e'; c.beginPath(); c.roundRect ? c.roundRect(-27, -7, 54, 43, 10) : c.rect(-27, -7, 54, 43); c.fill(); c.strokeStyle = '#1a2f6e'; c.lineWidth = 8; c.beginPath(); c.arc(0, -8, 17, Math.PI, 0); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 11, 5.4, 0, TAU); c.fill(); c.fillRect(-2.2, 12, 4.4, 12); }
  c.restore();
}
function buildMenu() {
  LEVELS.forEach((l, i) => {
    const b = document.createElement('button'), cv = document.createElement('canvas'); b.className = 'bauble'; b.setAttribute('aria-label', l.name); b.append(cv); $('tree').append(b); baubles.push({ b, canvas: cv });
    b.addEventListener('click', () => { if (i !== level) b.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); else startLevel(); });
  });
  $('tree').addEventListener('scroll', () => { const i = clamp(Math.round($('tree').scrollLeft / (baubles[0].b.offsetWidth || 1)), 0, 3); if (i !== level) { level = i; audio.thud(); info(); } }, { passive: true });
}
const starSvg = on => `<svg viewBox="-12 -12 24 24" class="${on ? 'got' : ''}" aria-hidden="true"><path d="M0-10 2.9-3.9 9.6-3 4.7 1.7 5.9 8.3 0 5.1-5.9 8.3-4.7 1.7-9.6-3-2.9-3.9Z" fill="${on ? '#ffc94d' : 'rgba(10,22,70,.65)'}" stroke="${on ? '#fff3c4' : 'rgba(190,215,255,.6)'}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
function info() {
  const l = LEVELS[level], open = unlocked(level), won = save.won[level], op = save.opened[level];
  $('lvName').textContent = l.name; $('lvSong').textContent = open ? save.custom[level] || l.title : `Hol zuerst einen Stern in „${LEVELS[level - 1].name}“`;
  $('lvStars').innerHTML = [0, 1, 2].map(i => starSvg(save.stars[level] > i)).join(''); $('lvStars').setAttribute('aria-label', `${save.stars[level]} von 3 Sternen`);
  diffLabel(); $('play').disabled = !open; $('play').textContent = open ? (save.stars[level] ? 'Nochmal spielen' : 'Spielen') : 'Noch verschlossen';
  $('giftpic').replaceChildren(artGift(level, 64, op ? { open: 1, light: 0.35 } : {}));
  $('gifttext').textContent = op ? `${CONFIG.gifts[level].title} ansehen` : won ? 'Dein Geschenk wartet. Auspacken!' : 'Mit 3 Sternen darfst du dieses Geschenk auspacken';
  $('giftline').classList.toggle('ready', won && !op); $('giftline').disabled = !won;
  if (open && !save.custom[level]) audio.ctx && audio.song(l.song, save.speed).catch(() => {});
}
function menu() { game = null; globe && (globe.run = false); show = null; go('menu'); greet(); audio.ambient(true); baubles.forEach((_, i) => paintBauble(i)); info(); baubles[level].b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' }); }
// Hintergrund: Himmel der gewählten Szene, Tannenzweige und Lichterkette
const SKY = [['#0c1a4a', '#4a62b0', '#c98aa2'], ['#050f35', '#12528a', '#3fa3bd'], ['#1b1140', '#5e2c6c', '#c0705c'], ['#050a26', '#17346f', '#4a78b0']];
const bgCol = SKY[0].slice(); const twigs = { lights: [], r: rng(3) };
function drawMenu(dt) {
  if (!menuBg) {
    menuBg = canvas(W * dpr, H * dpr); const c = menuBg.getContext('2d'); c.scale(dpr, dpr); const r = rng(4); twigs.lights = [];
    const twig = (x, y, a, len, dark) => { c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = '#4a3040'; c.lineWidth = 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(len, 0); c.stroke(); for (let i = 0; i < len; i += 2.2) for (const s of [-1, 1]) { c.strokeStyle = mixc(dark ? '#0b2a35' : '#17524e', '#3f8d7d', r() * 0.6); c.lineWidth = 1.7; const l = (15 + r() * 8) * (1 - (i / len) * 0.55); c.beginPath(); c.moveTo(i, 0); c.lineTo(i + l * 0.75, s * l * 0.75); c.stroke(); } for (let i = 0; i < len; i += 1.6) for (const s of [-1, 1]) if (r() < 0.55) { const l = (12 + r() * 6) * (1 - (i / len) * 0.55); c.globalAlpha = 0.5 + r() * 0.4; c.strokeStyle = '#e6f4ff'; c.lineWidth = 1.2 + r(); const q = 0.35 + r() * 0.3; c.beginPath(); c.moveTo(i + l * 0.75 * q, s * l * 0.75 * q); c.lineTo(i + l * 0.75, s * l * 0.75); c.stroke(); } c.restore(); };
    const y = safeTop + 54; for (const dark of [1, 0]) for (let i = 0; i < 9; i++) { const x = (i / 8) * W, a = Math.PI / 2 + (r() - 0.5) * 1.9; twig(x, y - 32 + r() * 9 - dark * 6, a, 54 + r() * 42, dark); }
    const g = c.createLinearGradient(0, 0, 0, y); g.addColorStop(0, 'rgba(6,14,46,1)'); g.addColorStop(0.7, 'rgba(6,18,50,.94)'); g.addColorStop(1, 'rgba(6,20,50,0)'); c.fillStyle = g; c.fillRect(0, 0, W, y);
    garland(c, twigs, -8, y + 6, W / 2, y + 15, 14, 9, ['#ffc865', '#ff7a6b', '#8fe0ff', '#ffe9b8'], 15); garland(c, twigs, W / 2, y + 15, W + 8, y + 6, 14, 9, ['#ffe9b8', '#8fe0ff', '#ff7a6b', '#ffc865'], 15);
  }
  for (let i = 0; i < 3; i++) bgCol[i] = mixc(bgCol[i], SKY[level][i], Math.min(1, dt * 5 + 0.03));
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, bgCol[0]); g.addColorStop(0.55, bgCol[1]); g.addColorStop(1, bgCol[2]); ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const sh = ctx.createLinearGradient(0, H * 0.45, 0, H); sh.addColorStop(0, 'rgba(6,12,44,0)'); sh.addColorStop(1, 'rgba(6,12,44,.5)'); ctx.fillStyle = sh; ctx.fillRect(0, H * 0.45, W, H * 0.55);
  snowfall.flakes(ctx, T, dt); ctx.drawImage(menuBg, 0, 0, W, H);
  ctx.globalCompositeOperation = 'lighter'; twigs.lights.forEach((l, i) => stamp(ctx, l.c, l.x, l.y, l.r, 0.72 + 0.28 * Math.sin(T * 1.8 + i * 1.3))); ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  const tr = $('tree'), w = baubles[0].b.offsetWidth || 1; if (Math.abs(tr.scrollLeft - lastScroll) < w * 0.6) pack.push(tr.scrollLeft - lastScroll); lastScroll = tr.scrollLeft;
  if (save.met.some(Boolean)) { const u = W / 390, y = H - safeBot - (small() ? 9 : 15) * u; const s = ctx.createLinearGradient(0, y - 12 * u, 0, H); s.addColorStop(0, '#ffffff'); s.addColorStop(1, '#a9c8ec'); ctx.fillStyle = s; ctx.beginPath(); ctx.moveTo(0, H); for (let x = 0; x <= W + 8; x += 8) ctx.lineTo(x, y - 7 * u + Math.sin(x * 0.021 + 1) * 4 * u + Math.sin(x * 0.05) * 1.5 * u); ctx.lineTo(W, H); ctx.fill(); pack.draw(ctx, T, dt, y, u, small() ? 44 : 58); }
  baubles.forEach((o, i) => { const d = clamp(tr.scrollLeft / w - i, -1.5, 1.5); o.canvas.style.transform = `rotate(${(Math.sin(T * 1.1 + i * 1.7) * 1.5 + d * 6).toFixed(2)}deg) scale(${(1 - Math.min(0.2, Math.abs(d) * 0.2)).toFixed(3)})`; });
}
const snowfall = { snow: null, flakes(c, t, dt) { if (!this.snow || this.w !== W) { this.w = W; this.snow = Array.from({ length: 60 }, () => ({ x: Math.random() * W, y: Math.random() * H, z: 0.35 + Math.random() * 1.1, p: Math.random() * TAU })); } Scene.prototype.flakes.call({ W, H, u: W / 390, snow: this.snow }, c, t, dt); } };

/* ---------- Level ---------- */
let lock = null, starting = false;
async function wake(on) { try { if (on) lock = await navigator.wakeLock.request('screen'); else { lock && lock.release(); lock = null; } } catch { /* nicht unterstützt */ } }
async function startLevel() {
  if (starting || !unlocked(level)) return;
  if (!save.tutorial) { go('how'); return; }
  starting = true; const slow = setTimeout(() => busy(save.custom[level] ? 'Dein Song wird in Noten verwandelt' : 'Die Glocken werden gestimmt'), 160);
  try {
    let song = null;
    if (save.custom[level]) { try { song = await customSong(level); } catch { toast('Der eigene Song lässt sich gerade nicht laden. Du spielst mit der Musik des Spiels.'); } }
    song ||= await audio.song(LEVELS[level].song, save.speed);
    if (!eco && lag > 0.024) { eco = true; layout(); } lag = 0.016; audio.ambient(false); audio.offset = save.offset / 1000; useScene(level);
    game = new Game({ scene, song, travel: LEVELS[level].travel / save.speed, speed: save.speed, wait: save.wait, ease: save.fails[level], auto: +dbg.get('auto') || 0, safeTop, onEnd: finish, pals: (c, g) => palsInGame(c, g, save.met) });
    if (dbg.has('at')) { const at = +dbg.get('at'); game.notes = game.notes.filter(n => n.t > at); game.pos = at - 1; game.max = game.notes.reduce((s, n) => s + game.worth(n) + (n.dur ? 1 : 0), 0); }
    go('game'); game.start(); wake(true);
  } catch (e) { console.error(e); toast('Die Musik konnte nicht geladen werden. Tipp noch einmal auf Spielen.'); menu(); }
  finally { clearTimeout(slow); busy(null); starting = false; }
}
function pauseGame() { if (screen === 'game' && game && game.pause()) go('paused'); }
function finish(r) {
  wake(false); const first3 = r.stars === 3 && !save.opened[level];
  if (r.stars < 3) save.fails[level] = Math.min(4, save.fails[level] + 1); else save.won[level] = true;
  save.stars[level] = Math.max(save.stars[level], r.stars); save.best[level] = Math.max(save.best[level], r.points); persist();
  setTimeout(() => {
    $('rstars').innerHTML = [0, 1, 2].map(i => starSvg(r.stars > i)).join(''); [...$('rstars').children].forEach((s, i) => { s.style.animationDelay = `${0.35 + i * 0.42}s`; if (r.stars > i) setTimeout(() => screen === 'result' && audio.star(i), 420 + i * 420); });
    $('rtitle').textContent = r.full && r.stars === 3 ? 'Fehlerfrei!' : ['Gleich nochmal', 'Ein Anfang', 'Fast geschafft', 'Drei Sterne!'][r.stars];
    const left = Math.max(1, Math.ceil((1 - r.ratio / r.need) * 100));
    $('rtext').textContent = first3 ? 'Schau mal nach oben …' : r.stars === 3 ? 'Alle Lichter leuchten.' : `Dir fehlen noch ${left} % bis zum dritten Stern${save.won[level] ? '.' : ' und zum Geschenk. Beim nächsten Mal hilft dir das Christkind ein bisschen.'}`;
    $('rpoints').textContent = r.points.toLocaleString('de-AT'); $('rcombo').textContent = r.best; $('rmiss').textContent = r.count.miss;
    $('ractions').classList.toggle('wait', first3); go('result');
    if (r.stars) game && game.fx.confetti(W / 2, H * 0.42, W / 390, ['#ffd36b', '#ff7a6b', '#8fe0ff', '#ffffff'], 30 + r.stars * 20);
    if (first3) setTimeout(() => screen === 'result' && openGift(), 3300);
  }, 500);
}

/* ---------- Geschenk ---------- */
const HINTS = ['Drück drauf!', 'Fester!', 'Es wackelt schon', 'Gleich ist es offen', 'Noch einmal!'];
function openGift() {
  audio.ambient(false); show = new GiftShow(level, W, H, () => reveal(true)); go('gift'); $('gifthint').textContent = 'Ein Geschenk für dich'; const s = show; setTimeout(() => { if (show === s && !s.taps) $('gifthint').textContent = HINTS[0]; }, 1500);
}
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
function reveal(fresh) {
  const g = CONFIG.gifts[level]; save.opened[level] = true; persist(); let card;
  if (globe) { globe.run = false; globe = null; }
  if (g.kind === 'splitfiction') { card = el('div', 'case'); card.append(artTwoWorlds()); const d = el('div'); d.append(el('h2', '', g.title), el('p', 'line', g.line), el('p', 'txt', g.text)); if (CONFIG.from) d.append(el('p', 'txt', `Von ${CONFIG.from}`)); card.append(d); }
  else if (g.kind === 'ticket') {
    card = el('div', 'ticket'); const a = el('div', 'a'), t = el('div', 't'), b = el('div', 'b'); a.append(artStage()); t.append(el('p', '', 'Disneys'), el('h2', '', g.title), el('p', 'line', g.line)); a.append(t);
    const dl = el('dl'); for (const v of [CONFIG.name ? `Ticket für ${CONFIG.name}` : 'Ein Ticket für dich', g.date, g.place, g.seat]) if (v) dl.append(el('dd', '', v)); b.append(dl, el('p', 'txt', g.text)); if (CONFIG.from) b.append(el('p', 'txt', `Von ${CONFIG.from}`)); card.append(a, b);
  } else if (g.kind === 'globe') { card = el('div', 'globe'); const c = el('canvas'); card.append(c, el('h2', '', g.title), el('p', '', g.line), el('p', '', g.text)); globe = new Globe(c); }
  else { card = el('div', 'letter'); card.append(el('h2', '', g.title), el('p', '', g.text)); if (CONFIG.from) card.append(el('p', 'sig', CONFIG.from)); }
  $('card').replaceChildren(card); show = null; go('reveal'); $('revealDone').textContent = fresh && level < 3 ? 'Zum nächsten Level' : 'Zur Auswahl'; $('revealDone').dataset.next = fresh && level < 3 ? 1 : ''; if (fresh) { audio.star(2); audio.jingle(6); } audio.ambient(true);
}

/* ---------- Schwierigkeit ---------- */
const TEMPO = [[1, 'Normal'], [0.85, 'Gemütlich'], [0.7, 'Langsam'], [0.55, 'Sehr langsam']];
const pct = s => `${Math.round(s * 100)} %`;
function diffLabel() { $('diffA').textContent = pct(save.speed); $('diffB').textContent = save.wait ? 'wartet' : 'Tempo'; $('openDiff').setAttribute('aria-label', `Schwierigkeit ändern, Tempo ${pct(save.speed)}${save.wait ? ', wartet auf dich' : ''}`); }
function diffSheet() {
  $('tempo').replaceChildren(...TEMPO.map(([s, n]) => { const b = el('button', '', n); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', String(save.speed === s)); b.append(el('small', '', pct(s))); b.onclick = () => { audio.click(); save.speed = s; persist(); diffSheet(); }; return b; }));
  $('waitOn').checked = save.wait; $('diffDone').textContent = game ? 'Level neu starten' : 'Fertig'; go('diff');
}
$('waitOn').addEventListener('change', e => { save.wait = e.target.checked; persist(); audio.click(); });

/* ---------- Einstellungen ---------- */
let pickFor = 0;
function settings() {
  $('sMusic').value = save.music; $('sFx').value = save.fx; $('sOff').value = save.offset; $('sOffOut').textContent = `${save.offset} ms`;
  $('songs').replaceChildren(...LEVELS.map((l, i) => { const d = el('div', 'song'), own = save.custom[i], t = el('div'); t.append(el('b', '', l.name)); const b = el('button', '', own ? 'Entfernen' : 'Datei wählen'); b.setAttribute('aria-label', `${b.textContent}: ${l.name}`); b.onclick = async () => { audio.unlock(); if (own) { await removeSong(i); settings(); info(); } else { pickFor = i; $('songFile').value = ''; $('songFile').click(); } }; d.append(t, el('span', '', own || 'Musik des Spiels'), b); return d; }));
}
$('songFile').addEventListener('change', async e => {
  const f = e.target.files[0]; if (!f) return; busy('Dein Song wird in Noten verwandelt');
  try { const s = await importSong(pickFor, f); toast(`„${save.custom[pickFor]}“ ist bereit, mit ${s.notes.length} Noten.`); } catch (x) { toast(x.message || 'Die Datei konnte nicht gelesen werden.'); }
  busy(null); settings(); info();
});
for (const [id, k] of [['sMusic', 'music'], ['sFx', 'fx']]) $(id).addEventListener('input', e => { save[k] = +e.target.value; audio.setVolumes({ [k]: save[k] }); persist(); });
$('sFx').addEventListener('change', () => audio.star(1));
$('sOff').addEventListener('input', e => { save.offset = +e.target.value; $('sOffOut').textContent = `${save.offset} ms`; persist(); });
let armed = 0; $('reset').addEventListener('click', e => { if (Date.now() - armed < 4000) { resetProgress(); armed = 0; e.target.textContent = 'Alle Geschenke wieder einpacken'; toast('Alles ist wieder eingepackt.'); level = 0; menu(); } else { armed = Date.now(); e.target.textContent = 'Nochmal tippen: Sterne und Geschenke zurücksetzen'; setTimeout(() => (e.target.textContent = 'Alle Geschenke wieder einpacken'), 4000); } });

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
tap('enter', () => menu()); tap('play', startLevel); tap('openSettings', () => { settings(); go('settings'); }); tap('closeSettings', () => { go('menu'); info(); }); tap('howGo', () => { save.tutorial = true; persist(); startLevel(); });
tap('openDiff', diffSheet); tap('pauseDiff', diffSheet); tap('diffDone', () => { if (game) startLevel(); else { go('menu'); info(); } });
tap('resume', () => { go('game'); game.resume(); }); tap('restart', () => startLevel()); tap('quit', () => { wake(false); menu(); }); tap('ragain', startLevel); tap('rmenu', menu);
tap('giftline', () => { if (save.opened[level]) reveal(false); else if (save.won[level]) openGift(); });
tap('revealDone', () => { if ($('revealDone').dataset.next) level++; menu(); });
$('pause').addEventListener('click', pauseGame);
$('pals').addEventListener('pointerdown', e => { audio.unlock(); const p = pack.hit(e.clientX - stage.getBoundingClientRect().left); if (p) pack.poke(p, H - safeBot - 15, W / 390); });
$('pals').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { const p = pack.a.filter(q => q.on)[(Math.random() * save.met.filter(Boolean).length) | 0]; p && pack.poke(p, H - safeBot - 15, W / 390); } });
// Sind alle vier da, startet ein Tipp auf den Schriftzug den Schlitten noch einmal
document.querySelector('.wordmark').addEventListener('click', () => { if (save.met.every(Boolean)) { audio.unlock(); pack.startSleigh(); } });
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
document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault()); document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('touchmove', e => { if (!e.target.closest('#tree, .panel')) e.preventDefault(); }, { passive: false });
document.addEventListener('visibilitychange', () => { if (document.hidden) { pauseGame(); audio.ctx && audio.ctx.suspend().catch(() => {}); } else if (audio.ctx) audio.ctx.resume().catch(() => {}); });
document.addEventListener('pointerdown', () => { if (audio.ctx && audio.ctx.state !== 'running') audio.ctx.resume().catch(() => {}); }, true);

/* ---------- Bildschleife ---------- */
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
  if (screen === 'title') { useScene(0).back(ctx, T, 1, 0.3, 0); if (save.met.some(Boolean)) pack.draw(ctx, T, dt, H * 0.62, W / 390, 74); scene.flakes(ctx, T, dt); }
  else if (screen === 'menu' || screen === 'settings' || screen === 'how' || (screen === 'diff' && !game)) { drawMenu(dt); if (screen === 'how') drawHow(); }

  else if (screen === 'gift' && show) { if (game) scene.back(ctx, T, 1, 0, 0); else drawMenu(dt); show.update(dt); if (show) show.draw(ctx); }
  else if (game) { if (screen === 'game') lag += (dt - lag) * 0.01; game.update(dt, T); game.draw(ctx, dt); }
  drawOver(dt);
  if (dbg.has('fps')) { fps.push(performance.now() - now); if (fps.length > 60) fps.shift(); ctx.fillStyle = '#fff'; ctx.font = '14px monospace'; ctx.textAlign = 'left'; ctx.fillText((fps.reduce((a, b) => a + b, 0) / fps.length).toFixed(1) + 'ms', 8, H - 12); }
}
const fps = [];

/* ---------- Start ---------- */
$('dedication').textContent = CONFIG.name ? `Für ${CONFIG.name}` : 'Für dich';
audio.vol = { music: save.music, fx: save.fx };
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent), standalone = navigator.standalone || matchMedia('(display-mode: standalone)').matches;
$('installHint').hidden = !(ios && !standalone);
buildMenu(); layout(); go('title'); requestAnimationFrame(frame);
let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(layout, 120); });
if ('serviceWorker' in navigator && !dbg.has('nosw') && !local) navigator.serviceWorker.register('sw.js').catch(() => {});
if (local) window.__w = { get game() { return game; }, get show() { return show; }, get screen() { return screen; }, save, audio, pack, greet, startLevel, menu, openGift, reveal, finish, setLevel: i => { level = i; } };

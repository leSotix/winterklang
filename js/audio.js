// Tonausgabe: lädt gerenderte Lieder, spielt Melodietöne beim Tippen, liefert die Spieluhr
import { SR, mtof } from './synth.js';

let worker = null, jobs = new Map(), nextJob = 1;
async function direct(type, arg) {
  if (type === 'song') return (await import('./songs.js')).renderSong(arg.id, arg.speed, arg.dens);
  if (type === 'stretch') return (await import('./stretch.js')).stretch(arg.L, arg.R, arg.sr, arg.speed);
  return (await import('./analyze.js')).analyze(arg.data, arg.sr, arg.opts);
}
export function work(type, arg) {
  if (worker === null) {
    try {
      worker = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' });
      worker.onmessage = e => { const j = jobs.get(e.data.job); jobs.delete(e.data.job); if (j) e.data.err ? j.no(new Error(e.data.err)) : j.ok(e.data.res); };
      worker.onerror = () => { worker = false; const all = [...jobs.values()]; jobs.clear(); for (const j of all) direct(j.type, j.arg).then(j.ok, j.no); };
    } catch { worker = false; }
  }
  if (!worker) return direct(type, arg);
  return new Promise((ok, no) => { const job = nextJob++; jobs.set(job, { ok, no, type, arg }); worker.postMessage({ job, type, arg }); });
}

class AudioEngine {
  constructor() { this.ctx = null; this.vol = { music: 0.9, fx: 0.9 }; this.cache = new Map(); this.offset = 0; this.src = null; }
  init() {
    if (this.ctx) return;
    // Sonst verstummt das Spiel, wenn der Lautlos-Schalter am iPhone aktiv ist
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* ältere iOS-Version */ }
    const C = window.AudioContext || window.webkitAudioContext, c = (this.ctx = new C({ latencyHint: 'interactive' }));
    this.master = c.createGain();
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -7; comp.knee.value = 6; comp.ratio.value = 8; comp.attack.value = 0.002; comp.release.value = 0.14;
    this.master.connect(comp); comp.connect(c.destination);
    this.music = c.createGain(); this.duck = c.createGain(); this.lead = c.createGain(); this.fx = c.createGain(); this.amb = c.createGain(); this.amb.gain.value = 0; this.silent = c.createGain(); this.silent.gain.value = 0; this.silent.connect(this.master);
    this.music.connect(this.duck); this.duck.connect(this.master); this.lead.connect(this.master); this.fx.connect(this.master); this.amb.connect(this.master);
    // Kleiner Echo-Raum für Melodie und Effekte
    const d = c.createDelay(1), fb = c.createGain(), wet = c.createGain(), lp = c.createBiquadFilter();
    d.delayTime.value = 0.23; fb.gain.value = 0.28; wet.gain.value = 0.2; lp.type = 'lowpass'; lp.frequency.value = 3800;
    this.lead.connect(d); this.fx.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wet); wet.connect(this.master);
    this.setVolumes();
  }
  async unlock() {
    this.init();
    const s = this.ctx.createBufferSource(); s.buffer = this.ctx.createBuffer(1, 1, 22050); s.connect(this.ctx.destination); s.start();
    if (this.ctx.state !== 'running') { try { await this.ctx.resume(); } catch { /* nächster Tipp versucht es erneut */ } }
  }
  setVolumes(v = {}) {
    Object.assign(this.vol, v);
    if (!this.ctx) return;
    this.music.gain.value = this.vol.music * 0.78; this.lead.gain.value = this.vol.fx * 0.62; this.fx.gain.value = this.vol.fx * 0.5;
    if (this.ambOn) this.amb.gain.value = this.vol.music * 0.5;
  }
  buffer(L, R) {
    const b = this.ctx.createBuffer(R ? 2 : 1, L.length, SR);
    b.getChannelData(0).set(L); if (R) b.getChannelData(1).set(R);
    return b;
  }
  async song(id, speed = 1, dens = 0) {
    this.init();
    const key = `${id}@${speed}@${dens}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const p = work('song', { id, speed, dens }).then(r => ({
      id, bpm: r.bpm, beats: r.beats, seconds: r.seconds, notes: r.notes, music: this.buffer(r.L, r.R),
      tap: new Map(r.tap.map(([m, b]) => [m, this.buffer(b)])), hold: new Map(r.hold.map(([m, b]) => [m, this.buffer(b)])),
    }));
    this.cache.set(key, p);
    // höchstens zwei Lieder plus Menü im Speicher behalten
    const keys = [...this.cache.keys()].filter(k => !k.startsWith('menu')); if (keys.length > 2) this.cache.delete(keys[0]);
    p.catch(() => this.cache.delete(key));
    return p;
  }

  /* ---- Uhr ---- */
  clock() {
    const raw = this.ctx.currentTime, p = performance.now() / 1000, d = raw - p;
    if (this.off === undefined || Math.abs(d - this.off) > 0.06) this.off = d; else this.off += (d - this.off) * 0.04;
    return p + this.off;
  }
  get latency() { return Math.min(0.35, this.ctx.outputLatency || this.ctx.baseLatency || 0.01) + this.offset; }

  // mute: die Begleitung läuft lautlos mit, damit nur die angetippte Melodie klingt
  play(buffer, from, mute = false, lead = 0.08, fade = 0.25) {
    this.stop(0.02); this.ambient(false);
    const c = this.ctx, s = c.createBufferSource(), g = c.createGain(), t = c.currentTime + lead;
    s.buffer = buffer; s.connect(g); g.connect(mute ? this.silent : this.music);
    this.duck.gain.cancelScheduledValues(0); this.duck.gain.value = 1;
    if (from < 0) s.start(t - from, 0);
    else { g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + fade); s.start(t, from); }
    this.src = s; this.srcGain = g; this.startAt = t - from; this.off = undefined;
  }
  position() { return this.clock() - this.startAt - this.latency; }
  stop(fade = 0.08) {
    if (!this.src) return;
    const t = this.ctx.currentTime, g = this.srcGain, s = this.src;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.linearRampToValueAtTime(0, t + fade);
    try { s.stop(t + fade + 0.02); } catch { /* schon gestoppt */ }
    this.src = null;
  }
  dip() { const g = this.duck.gain, t = this.ctx.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(0.35, t); g.linearRampToValueAtTime(1, t + 0.5); }

  async ambient(on) {
    if (!this.ctx) return;
    this.ambOn = on;
    const g = this.amb.gain, t = this.ctx.currentTime;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(on ? this.vol.music * 0.5 : 0, t + (on ? 1.4 : 0.35));
    // Im Level wird die Menümusik ganz beendet, nicht nur leise gedreht
    if (!on && this.ambSrc) { const s = this.ambSrc; this.ambSrc = null; s.onended = () => s.disconnect(); try { s.stop(t + 0.4); } catch { s.disconnect(); } }
    if (on && !this.ambSrc) {
      const s = await this.song('menu'); if (this.ambSrc || !this.ambOn) return;
      this.ambSrc = this.ctx.createBufferSource(); this.ambSrc.buffer = s.music; this.ambSrc.loop = true; this.ambSrc.connect(this.amb); this.ambSrc.start();
    }
  }

  /* ---- Melodie ---- */
  tapNote(song, n, q) {
    const t = this.ctx.currentTime;
    for (const x of n.notes) {
      const b = song.tap && song.tap.get(x.m);
      if (b) { const s = this.ctx.createBufferSource(), g = this.ctx.createGain(); g.gain.value = x.v * (0.7 + 0.3 * q); s.buffer = b; s.connect(g); g.connect(this.lead); s.start(t + x.dt); }
    }
  }
  holdNote(song, m) {
    const b = song.hold && song.hold.get(m); if (!b) return null;
    const t = this.ctx.currentTime, s = this.ctx.createBufferSource(), g = this.ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.38, t + 0.15); s.buffer = b; s.connect(g); g.connect(this.lead); s.start(t);
    return () => { const n = this.ctx.currentTime; g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(g.gain.value, n); g.gain.linearRampToValueAtTime(0, n + 0.18); try { s.stop(n + 0.2); } catch { /* egal */ } };
  }

  /* ---- Effekte ---- */
  tone(f, { t = 0, dur = 0.4, type = 'sine', gain = 0.3, to = 0, ratio = 0 } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, at = c.currentTime + t, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.004); g.gain.exponentialRampToValueAtTime(0.0006, at + dur);
    o.connect(g); g.connect(this.fx); o.start(at); o.stop(at + dur + 0.02);
    if (ratio) this.tone(f * ratio, { t, dur: dur * 0.4, gain: gain * 0.35 });
  }
  bell(m, t = 0, gain = 0.3, dur = 1.1) { this.tone(mtof(m), { t, dur, gain, ratio: 2.76 }); }
  noise({ t = 0, dur = 0.2, f = 3000, to = 0, gain = 0.2, q = 0.8, type = 'bandpass' } = {}) {
    if (!this.ctx) return;
    const c = this.ctx, at = c.currentTime + t;
    if (!this.nb) { this.nb = c.createBuffer(1, SR, SR); const d = this.nb.getChannelData(0); for (let i = 0; i < SR; i++) d[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.nb; s.loop = true; fl.type = type; fl.Q.value = q; fl.frequency.setValueAtTime(f, at); if (to) fl.frequency.exponentialRampToValueAtTime(to, at + dur);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + 0.006); g.gain.exponentialRampToValueAtTime(0.0006, at + dur);
    s.connect(fl); fl.connect(g); g.connect(this.fx); s.start(at, Math.random() * 0.5); s.stop(at + dur + 0.02);
  }
  click() { this.bell(88, 0, 0.14, 0.35); }
  miss() { this.tone(130, { dur: 0.16, type: 'triangle', gain: 0.22, to: 80 }); }
  thud() { this.noise({ dur: 0.05, f: 900, gain: 0.08 }); }
  crack() { this.noise({ dur: 0.07, f: 5200, gain: 0.16, q: 1.4 }); }
  star(i) { [0, 4, 7, 12].forEach((d, k) => this.bell(72 + [0, 4, 7][i] + d, k * 0.055, 0.26)); this.noise({ dur: 0.5, f: 7000, gain: 0.07 }); }
  jingle(n = 4) { for (let i = 0; i < n; i++) this.noise({ t: i * 0.09, dur: 0.12, f: 8000 + (i % 2) * 1500, gain: 0.13, q: 3 }); }
  fanfare() { [[0, 67], [0.13, 72], [0.26, 76], [0.4, 79], [0.4, 84], [0.4, 76], [0.75, 84], [0.75, 88], [0.75, 91]].forEach(([t, m]) => { this.bell(m, t, 0.24, 1.8); this.tone(mtof(m - 12), { t, dur: 0.9, type: 'triangle', gain: 0.13 }); }); }
}
export const audio = new AudioEngine();

// Arrangements und Noten-Charts. Alle vier Stücke sind gemeinfreie Weihnachtslieder,
// die Begleitungen sind eigens für dieses Spiel geschrieben.
import { SR, Mix, rng, musicbox, glock, epiano, pluck, piano, churchBell, timpani, sustain, drums } from './synth.js';

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const midi = s => {
  const m = /^([A-G])([#b]*)(-?\d)$/.exec(s);
  let v = PC[m[1]] + 12 * (+m[3] + 1);
  for (const c of m[2]) v += c === '#' ? 1 : -1;
  return v;
};
// "D4:1 B4:0.5 r:1" -> [{b, d, m}]
export function parse(str, at = 0) {
  const out = [];
  for (const tok of str.trim().split(/\s+/)) {
    if (tok === '|') continue;
    const [p, d] = tok.split(':');
    const dur = +d;
    if (p !== 'r') out.push({ b: at, d: dur, m: midi(p) });
    at += dur;
  }
  out.len = at;
  return out;
}
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], sus4: [0, 5, 7], 6: [0, 4, 7, 9], dim: [0, 3, 6] };
function chord(name) {
  const [body, slash] = name.split('/');
  const m = /^([A-G][#b]?)(.*)$/.exec(body);
  const root = midi(m[1] + '0') % 12;
  return { pcs: QUAL[m[2]].map(i => (root + i) % 12), root: slash ? midi(slash + '0') % 12 : root, chordRoot: root };
}
// "G G Am:2 D7:2" mit Standarddauer pro Akkord
function chords(str, def, at = 0, tr = 0) {
  const out = [];
  for (const tok of str.trim().split(/\s+/)) {
    if (tok === '|') continue;
    const [n, d] = tok.split(':');
    const c = chord(n);
    const len = d ? +d : def;
    out.push({ b: at, d: len, pcs: c.pcs.map(p => (p + tr + 12) % 12), root: (c.root + tr + 12) % 12, fifth: (c.chordRoot + 7 + tr) % 12 });
    at += len;
  }
  out.len = at;
  return out;
}
const near = (pc, center) => { let m = center - 6 + ((((pc - center + 6) % 12) + 12) % 12); return m; };
const voicing = (c, center) => c.pcs.map(p => near(p, center)).sort((a, b) => a - b);
const shift = (notes, beats, tr = 0) => notes.map(n => ({ ...n, b: n.b + beats, m: n.m + tr }));

/* ---------- Chart-Baukasten ---------- */
export class Chart {
  constructor(bpm) { this.bpm = bpm; this.tiles = []; this.spb = 60 / bpm; }
  // merge: Noten, die dichter als so viele Schläge folgen, hängen am vorigen Stein
  melody(notes, { merge = 0.6, hold = 2, maxHold = 3, holdCut = 0.5, double = null, vel = 1, third = null } = {}) {
    let last = null;
    for (const n of notes) {
      if (last && n.b - last.b < merge - 1e-6) { last.notes.push({ dt: (n.b - last.b) * this.spb, m: n.m, v: vel * 0.9 }); last.nd = n.b + n.d - last.b; continue; }
      last = { b: n.b, nd: n.d, m: n.m, notes: [{ dt: 0, m: n.m, v: vel }], hold: 0 };
      if (n.d >= hold) last.hold = Math.min(maxHold, n.d - holdCut);
      if (third && third(n)) last.notes.push({ dt: 0, m: n.m - third(n), v: 0.6 });
      if (double && double(n)) last.double = true;
      this.tiles.push(last);
    }
    return this;
  }
  // Begleitnoten, die neben gehaltenen Tönen getippt werden
  counter(notes, vel = 0.65) {
    for (const n of notes) this.tiles.push({ b: n.b, nd: n.d, m: n.m, notes: [{ dt: 0, m: n.m, v: vel }], hold: 0, counter: true });
    return this;
  }
  build(seed = 5, goldEvery = 0) {
    const r = rng(seed), spb = this.spb;
    const tiles = this.tiles.sort((a, b) => a.b - b.b || (b.hold - a.hold));
    const free = [0, 0, 0, 0]; // Zeitpunkt, ab dem die Bahn wieder frei ist
    const out = [];
    let prev = 1, dir = 1, pm = null, pt = -9;
    let i = 0;
    for (const x of tiles) {
      const t = x.b * spb, dur = x.hold * spb;
      const gap = t - pt;
      let want;
      if (pm === null || gap > 1.6) want = 1 + Math.floor(r() * 2);
      else {
        const dp = x.m - pm;
        if (dp !== 0) dir = Math.sign(dp);
        const step = Math.abs(dp) > 4 ? 2 : 1;
        want = prev + dir * step;
        if (want > 3 || want < 0) { want = prev - dir * step; dir = -dir; }
      }
      want = Math.max(0, Math.min(3, want));
      const ok = l => free[l] <= t + 1e-4 && !(l === prev && gap < 0.42);
      if (!ok(want)) {
        const c = [0, 1, 2, 3].filter(ok).sort((a, b) => Math.abs(a - want) - Math.abs(b - want));
        if (!c.length) { // keine Bahn frei: Ton an den letzten Stein hängen
          const l = out[out.length - 1];
          if (l) for (const n of x.notes) l.notes.push({ ...n, dt: n.dt + t - l.t });
          continue;
        }
        want = c[0];
      }
      const note = { t, lane: want, dur, m: x.m, notes: x.notes };
      out.push(note);
      free[want] = t + dur + (dur ? 0.18 : 0.12);
      if (x.double) {
        const c = [0, 1, 2, 3].filter(l => l !== want && free[l] <= t + 1e-4).sort((a, b) => Math.abs(b - want) - Math.abs(a - want));
        if (c.length) {
          const l2 = c.length > 1 ? c[Math.floor(r() * 2)] : c[0];
          out.push({ t, lane: l2, dur, m: x.m, notes: [], pair: want });
          note.pair = l2;
          free[l2] = t + dur + (dur ? 0.18 : 0.12);
        }
      }
      i++;
      if (goldEvery && i % goldEvery === 0) note.gold = true;
      prev = want; pm = x.m; pt = t;
    }
    for (const n of out) if (this.mirror && this.mirror(n.t / spb)) n.lane = 3 - n.lane;
    out.forEach((n, i) => (n.id = i));
    return out;
  }
}

/* ---------- Begleit-Bausteine ---------- */
const shotKit = mix => ({
  hit(name, t, g, pan = 0, send = 0.1) { mix.add(mix.shot(name, drums[name]), t, g, pan, send); },
  note(name, fn, m, t, g, pan = 0, send = 0.3) { mix.add(mix.shot(name + m, () => fn(m)), t, g, pan, send); },
});

/* ================= LEVEL 1: Jingle Bells (J. L. Pierpont, 1857) ================= */
const JB_VERSE = `D4:1 B4:1 A4:1 G4:1 | D4:3 D4:.5 D4:.5 | D4:1 B4:1 A4:1 G4:1 | E4:4
 | E4:1 C5:1 B4:1 A4:1 | F#4:4 | D5:1 D5:1 C5:1 A4:1 | B4:4
 | D4:1 B4:1 A4:1 G4:1 | D4:4 | D4:1 B4:1 A4:1 G4:1 | E4:3 E4:1
 | E4:1 C5:1 B4:1 A4:1 | D5:1 D5:1 D5:1 D5:1 | E5:1 D5:1 C5:1 A4:1 | G4:2 D5:2`;
const JB_CHORUS = `B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4
 | C5:1 C5:1 C5:1.5 C5:.5 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | B4:1 A4:1 A4:1 B4:1 | A4:2 D5:2
 | B4:1 B4:1 B4:2 | B4:1 B4:1 B4:2 | B4:1 D5:1 G4:1.5 A4:.5 | B4:4
 | C5:1 C5:1 C5:1.5 C5:.5 | C5:1 B4:1 B4:1 B4:.5 B4:.5 | D5:1 D5:1 C5:1 A4:1 | G4:4`;
const JB_CV = 'G G G C Am D D7 G G G G C Am D D7 G';
const JB_CC = 'G G G G C G A7 D G G G G C G D7 G';

function jingle(speed = 1) {
  const bpm = 164 * speed, ch = new Chart(bpm), spb = ch.spb;
  const V = 16, C1 = V + 64, I = C1 + 64, C2 = I + 16, O = C2 + 64;
  const mel = parse(JB_VERSE), cho = parse(JB_CHORUS);
  ch.melody(shift(mel, V), { hold: 3, maxHold: 2.5 });
  ch.melody(shift(cho, C1), { hold: 2, maxHold: 2.5 });
  ch.melody(shift(parse('B4:1 G4:1 E4:1 G4:1 | C5:1 G4:1 E4:1 G4:1 | D5:1 B4:1 G4:1 B4:1 | C5:1 D5:1 E5:1 F#5:1'), I), {});
  ch.melody(shift(cho, C2, 2), { hold: 2, maxHold: 2.5, double: n => (n.b % 8 === 0 && n.d < 3) || n.d === 2 });
  ch.melody(shift(parse('E5:1 E5:1 D5:1 B4:1 | A4:1 C#5:1 E5:1 r:1 | A5:1'), O), { double: n => n.b % 4 === 0 });
  const prog = [
    ...chords('G Em C D', 4), ...chords(JB_CV, 4, V), ...chords(JB_CC, 4, C1),
    ...chords('Em C G D', 4, I), ...chords(JB_CC, 4, C2, 2), ...chords('E7 A A', 4, O),
  ];
  const total = (O + 12) * spb + 3;
  return {
    bpm, seconds: total, notes: ch.build(11, 24), lead: 'musicbox', beats: 4,
    render() {
      const mix = new Mix(total), k = shotKit(mix), T = b => b * spb;
      const end = O + 8;
      for (const c of prog) {
        if (c.b > end) continue;
        const last = c.b === end, chor = (c.b >= C1 && c.b < I) || c.b >= C2, intro = c.b < V;
        const v = voicing(c, 62);
        for (const m of v) mix.saw(T(c.b), T(c.d) - 0.04, m, { gain: chor ? 0.075 : 0.06, det: [-11, 0, 10], a: 0.05, r: 0.35, fc: chor ? 1500 : 1000, fcEnv: 700, fcDec: 0.5, q: 0.7, send: 0.4, width: 0.8 });
        if (last) { k.hit('crash', T(c.b), 0.3, 0, 0.3); k.hit('kick', T(c.b), 0.8); mix.saw(T(c.b), 1.6, near(c.root, 40), { gain: 0.3, det: [-4, 4], fc: 400, fcEnv: 1200, send: 0.05, width: 0 }); continue; }
        // Bass: federnder Wechselbass
        const lo = near(c.root, 40), hi = near(c.fifth, 43);
        const bs = intro ? [[0, lo, 1.5]] : chor ? [[0, lo, 0.8], [1.5, lo, 0.4], [2, hi, 0.8], [3, lo + 12, 0.45], [3.5, lo + 12, 0.4]] : [[0, lo, 0.9], [2, hi, 0.9], [3.5, lo, 0.4]];
        for (const [b, m, d] of bs) mix.saw(T(c.b + b), T(d), m, { gain: 0.3, det: [-5, 5], a: 0.004, r: 0.06, s: 0.65, fc: 330, fcEnv: 1500, fcDec: 0.09, q: 1.3, send: 0.02, width: 0.05 });
        // Funkelndes Arpeggio
        const ar = voicing(c, 76), pat = [0, 1, 2, 1, 0, 2, 1, 2];
        for (let i = 0; i < 8; i++) {
          if (!intro && !chor && i % 2 === 0) continue;
          k.note('ep', epiano, ar[pat[i] % ar.length], T(c.b + i * 0.5), intro ? 0.13 : 0.075, i % 2 ? 0.5 : -0.5, 0.5);
        }
        // Schlagwerk
        for (let b = 0; b < 4; b++) {
          const t = T(c.b + b);
          k.hit('sleigh', t, b % 2 ? 0.17 : 0.24, 0.25, 0.15);
          if (chor) k.hit('sleigh', T(c.b + b + 0.5), 0.08, 0.3, 0.15);
          if (intro && c.b < 8) continue;
          if (b % 2 === 0) k.hit('kick', t, 0.62, 0, 0);
          else { k.hit(chor ? 'snare' : 'clap', t, chor ? 0.42 : 0.2, 0, 0.35); if (chor) k.hit('clap', t, 0.18, 0.1, 0.35); }
          if (chor) { k.hit('hat', T(c.b + b + 0.5), 0.2, -0.3, 0.05); if (b === 3) k.hit('kick', T(c.b + 2.5), 0.4, 0, 0); }
        }
        if (chor && (c.b - C1) % 16 === 0) k.hit('crash', T(c.b), 0.2, -0.2, 0.3);
      }
      for (const b of [C1, C2]) { k.hit('swell', T(b) - 2, 0.25, 0, 0.3); for (let i = 0; i < 4; i++) k.hit('snare', T(b - 1 + i * 0.25), 0.18 + i * 0.07, 0, 0.3); }
      return mix.finish({ room: 0.82 });
    },
  };
}

/* ================= LEVEL 2: Schtschedryk (M. Leontowytsch, 1916), freie Bearbeitung ================= */
function shchedryk(speed = 1) {
  const bpm = 160 * speed, ch = new Chart(bpm), spb = ch.spb;
  const rep = (s, n) => Array(n).fill(s).join(' ');
  const M = 'Bb4:1 A4:.5 Bb4:.5 G4:1', H = 'D5:1 C5:.5 D5:.5 Bb4:1', X = 'G5:1 F5:.5 G5:.5 D5:1';
  // Eigenes Seitenthema und eigene Steigerung
  const THEME = 'D5:2 Eb5:1 | D5:1 C5:1 Bb4:1 | C5:2 D5:1 | C5:1 Bb4:1 A4:1 | Bb4:2 C5:1 | Bb4:1 A4:1 G4:1 | A4:1 Bb4:1 C5:1 | D5:3';
  const RISE = 'G4:1 A4:.5 Bb4:.5 C5:1 | A4:1 Bb4:.5 C5:.5 D5:1 | Bb4:1 C5:.5 D5:.5 Eb5:1 | C5:1 D5:.5 Eb5:.5 F5:1 | D5:1 Eb5:.5 F5:.5 G5:1 | Eb5:1 F5:.5 G5:.5 A5:1 | G5:1 F#5:1 A5:1 | D5:3';
  const secs = [], cs = [];
  let b = 0;
  const add = (name, bars, mel, prog, opt) => { secs.push({ name, b, bars }); if (mel) ch.melody(shift(parse(mel), b), opt || {}); cs.push(...chords(prog, 3, b).map(c => ({ ...c, sec: name }))); b += bars * 3; };
  const D4 = 'Gm Gm/F Ebmaj7 Gm/D', D8 = 'Gm Gm/F Ebmaj7 Gm/D Cm Gm/Bb Am7 D7';
  add('intro', 3, null, 'Gm Gm Gm');
  add('A1', 8, rep(M, 8), D4 + ' ' + D4, { merge: 0.9 });
  add('A2', 8, rep(M, 8), D8, {});
  add('B1', 8, THEME, 'Gm Gm F F Eb Cm D D', { hold: 2, holdCut: 0.4 });
  add('A3', 8, rep(H, 4) + ' ' + rep(M, 4), 'Gm Bb/F Ebmaj7 Gm/D Gm Gm/F Ebmaj7 D7', { merge: 0.4 });
  add('C', 8, RISE, 'Gm F Gm/Bb Cm Gm/D Cm D D7', { hold: 3, maxHold: 2.2, merge: 0.4 });
  add('soft', 8, THEME, 'Eb Eb F F Gm Cm D D7', { hold: 2, holdCut: 0.4 });
  add('A4', 8, rep(X, 4) + ' ' + rep(H, 4), 'Gm Bb/F Ebmaj7 Gm/D Gm Bb/F Ebmaj7 D7', { double: n => n.b % 6 === 0 });
  add('A5', 8, rep(H, 4) + ' ' + rep(M, 4), 'Gm Gm/F Ebmaj7 Gm/D Cm Gm/Bb Am7 D7', { double: n => n.b % 3 === 0 });
  add('out', 5, rep(M, 4) + ' G5:3', 'Gm Gm/F Ebmaj7 D7 Gm', { merge: 0.9, hold: 3, double: n => n.d === 3 });
  const total = b * spb + 3;
  ch.mirror = x => ['A2', 'C', 'A4'].includes((secs.findLast ? secs.findLast(s => s.b <= x + 0.01) : [...secs].reverse().find(s => s.b <= x + 0.01))?.name);
  return {
    bpm, seconds: total, notes: ch.build(23, 22), lead: 'crystal', beats: 3,
    render() {
      const mix = new Mix(total), k = shotKit(mix), T = x => x * spb;
      const lvl = { intro: 0, A1: 0, A2: 1, B1: 2, A3: 3, C: 3, soft: 1, A4: 4, A5: 4, out: 1 };
      for (const c of cs) {
        const e = lvl[c.sec], bar = Math.round(c.b / 3), t = T(c.b), end = c.b >= b - 3;
        const v = voicing(c, 60);
        for (const m of v) mix.saw(t, T(3) - 0.03 + (end ? 1 : 0), m, { gain: 0.05 + e * 0.012, det: [-10, 0, 9], a: 0.09, r: 0.4, fc: 900 + e * 450, q: 0.7, vib: 0.003, send: 0.5, width: 0.9 });
        const lo = near(c.root, 41);
        if (c.sec !== 'intro') mix.saw(t, T(e >= 3 ? 0.9 : 2.8), lo, { gain: 0.26, det: [-5, 5], a: 0.01, r: 0.12, s: 0.7, fc: 300 + e * 120, fcEnv: 700, fcDec: 0.15, q: 0.9, send: 0.12, width: 0.2 });
        if (e >= 3) for (const x of [1, 1.5, 2, 2.5]) mix.saw(T(c.b + x), T(0.32), lo + (x === 2 ? 7 : 0), { gain: 0.2, det: [-5, 5], a: 0.005, r: 0.06, s: 0.4, d: 0.08, fc: 500, fcEnv: 1400, fcDec: 0.07, q: 1, send: 0.12, width: 0.2 });
        // Streicher-Stakkato
        if (e >= 1 && !end) for (let i = 0; i < 6; i++) {
          const s = voicing(c, 67);
          mix.saw(T(c.b + i / 2), T(0.2), s[[0, 1, 2, 1, 2, 1][i] % s.length], { gain: (i === 0 ? 0.13 : 0.08) * (0.7 + e * 0.12), det: [-8, 7], a: 0.006, r: 0.1, s: 0.3, d: 0.07, fc: 1200 + e * 300, fcEnv: 1800, fcDec: 0.06, q: 0.8, send: 0.4, pan: i % 2 ? 0.35 : -0.35, width: 0.2 });
        }
        // Eisglocken
        const g = voicing(c, 86);
        if (e <= 2 || c.sec === 'A4') k.note('gl', glock, g[bar % g.length], T(c.b + (e ? 2 : 0)), 0.1, bar % 2 ? 0.6 : -0.6, 0.8);
        if (c.sec === 'intro') for (let i = 0; i < 3; i++) k.note('gl', glock, [79, 86, 82][i], T(c.b + i), 0.08, i - 1, 0.8);
        if (c.sec === 'soft') for (let i = 0; i < 6; i++) k.note('pl', pluck, voicing(c, 70)[[0, 1, 2, 2, 1, 0][i] % v.length], T(c.b + i / 2), 0.16, (i - 2.5) / 4, 0.5);
        // Trommeln
        if (e >= 2) k.note('tp', timpani, near(c.root, 43), t, 0.3 + e * 0.05, -0.1, 0.3);
        if (e >= 3) {
          k.hit('kick', t, 0.6, 0, 0.1); k.hit('snare', T(c.b + 2), 0.28, 0.1, 0.5); k.hit('snare', T(c.b + 1), 0.14, -0.1, 0.5);
          if (e === 4) { k.hit('kick', T(c.b + 1.5), 0.4, 0, 0.1); for (let i = 0; i < 6; i++) k.hit('hat', T(c.b + i / 2), i % 2 ? 0.1 : 0.18, 0.3, 0.1); }
        } else if (e >= 1) for (let i = 0; i < 3; i++) k.hit('sleigh', T(c.b + i), i ? 0.06 : 0.13, 0.3, 0.3);
        if (end) { k.hit('crash', t, 0.25, 0, 0.5); k.note('tp', timpani, 43, t, 0.6, 0, 0.4); k.note('cb', churchBell, 67, t, 0.3, 0, 0.6); }
      }
      for (const s of secs) if (['A3', 'C', 'A4', 'A5'].includes(s.name)) { k.hit('crash', T(s.b), 0.24, 0.1, 0.5); k.hit('swell', T(s.b) - 2, 0.3, 0, 0.4); }
      return mix.finish({ room: 0.89, damp: 0.25, wet: 1.1 });
    },
  };
}

/* ================= LEVEL 3: Deck the Halls (walisische Weise, 16. Jh.) ================= */
const DH_A = 'C5:1.5 Bb4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | G4:.5 A4:.5 Bb4:.5 G4:.5 A4:1.5 G4:.5 | F4:1 E4:1 F4:2';
const DH_B = 'G4:1.5 A4:.5 Bb4:1 G4:1 | A4:1.5 Bb4:.5 C5:1 G4:1 | A4:.5 B4:.5 C5:1 D5:.5 E5:.5 F5:1 | E5:1 D5:1 C5:2';
const DH_Z = 'C5:1.5 Bb4:.5 A4:1 G4:1 | F4:1 G4:1 A4:1 F4:1 | D5:.5 D5:.5 D5:.5 D5:.5 C5:1.5 Bb4:.5 | A4:1 G4:1 F4:2';
const DH_C = 'F F:2 C:2 | Dm F | C7 F:3 C:1 | F:1 C:1 F:2'.replace('F F:2 C:2', 'F:2 C:2').replace('Dm F', 'Dm:2 F:2').replace('C7 F:3 C:1', 'C7:2 F:2');
const DH_CB = 'C7:4 F:2 C:2 F:2 G7:2 C:1 G7:1 C:2';
const DH_CZ = 'F:2 C:2 Dm:2 F:2 Bb:2 F:2 C7:2 F:2';

function halls(speed = 1) {
  const bpm = 138 * speed, ch = new Chart(bpm), spb = ch.spb;
  const A = 16, I = A + 64, B2 = I + 16, O = B2 + 64;
  const full = parse([DH_A, DH_A, DH_B, DH_Z].join(' | '));
  const prog = [DH_C, DH_C, DH_CB, DH_CZ].join(' ');
  ch.melody(shift(full, A), { hold: 2, maxHold: 1.4, merge: 0.4 });
  // Bläser-Zwischenspiel mit Doppelsteinen
  ch.melody(shift(parse('F4:1 A4:1 C5:1 r:1 | D5:.5 C5:.5 A4:1 F4:1 r:1 | G4:1 B4:1 D5:1 r:1 | E5:.5 D5:.5 B4:1 E5:2'), I), { double: n => n.b % 4 === 0 || n.d === 2, hold: 2, maxHold: 1.4 });
  ch.melody(shift(full, B2, 2), { hold: 2, maxHold: 1.4, merge: 0.4, double: n => (n.b % 4 === 0 && n.d >= 1) || n.d === 2 });
  ch.melody(shift(parse('B4:1 A4:1 G4:1 D5:1 | G4:.5 A4:.5 B4:.5 C5:.5 D5:.5 E5:.5 F#5:.5 G5:.5 | G5:1'), O), { double: n => n.b === O + 8 });
  const all = [...chords('F Dm Bb C7', 4), ...chords(prog, 4, A), ...chords('F Dm G7 D7', 4, I), ...chords(prog, 4, B2, 2), ...chords('G:2 C:2 D7 G', 4, O)];
  const total = (O + 12) * spb + 3;
  return {
    bpm, seconds: total, notes: ch.build(31, 22), lead: 'piano', beats: 4,
    render() {
      const mix = new Mix(total), k = shotKit(mix), T = x => x * spb, end = O + 8;
      const at = b => { let r = all[0]; for (const c of all) if (c.b <= b + 1e-6) r = c; return r; };
      for (const c of all) {
        const fin = c.b === end;
        for (const m of voicing(c, 60)) mix.saw(T(c.b), fin ? 1.5 : T(c.d) - 0.05, m, { gain: 0.045, det: [-9, 0, 9], a: 0.04, r: 0.25, fc: 1300, q: 0.7, send: 0.4, width: 0.9 });
        if (fin) { k.hit('crash', T(c.b), 0.3, 0, 0.3); k.hit('kick', T(c.b), 0.7); for (const m of [43, 55, 59, 62, 67]) k.note('pn', piano, m, T(c.b), 0.35, 0, 0.3); }
      }
      for (let bar = 0; bar < end / 4; bar++) for (let x = 0; x < 4; x++) {
        const b = bar * 4 + x, c = at(b), t = T(b), big = b >= B2 || (b >= I), low = near(c.root, 40);
        // Walking Bass
        const nx = at(b + 1), walk = x === 0 ? low : x === 1 ? near(c.pcs[1], low + 3) : x === 2 ? near(c.fifth, low + 4) : near(nx.root, 40) + (bar % 2 ? 1 : -1);
        mix.saw(t, T(0.82), b === c.b ? low : walk, { gain: 0.3, det: [-3, 3], a: 0.005, r: 0.07, s: 0.7, fc: 380, fcEnv: 900, fcDec: 0.1, q: 0.9, send: 0.03, width: 0.03 });
        // Klavierakkorde auf jedem Schlag, wie bei alten Soul-Platten
        for (const m of voicing(c, 65)) k.note('pn', piano, m, t, x % 2 ? 0.17 : 0.13, -0.3, 0.2);
        for (const m of voicing(c, 70)) k.note('pn', piano, m, T(b + 0.5), 0.06, -0.25, 0.2);
        // Bläser-Tupfer
        if (big && (x === 1 || x === 3)) for (const m of voicing(c, 67)) mix.saw(T(b + 0.5), T(0.3), m, { gain: 0.1, det: [-7, 6], a: 0.012, r: 0.08, s: 0.7, fc: 900, fcEnv: 2600, fcDec: 0.12, q: 0.9, send: 0.3, pan: 0.35, width: 0.2 });
        k.hit('tamb', t, x % 2 ? 0.34 : 0.14, 0.4, 0.15); k.hit('tamb', T(b + 0.5), 0.12, 0.4, 0.15);
        k.hit('sleigh', t, 0.14, -0.4, 0.2);
        if (bar >= 2) {
          if (x % 2) { k.hit('snare', t, 0.36, 0, 0.3); if (big) k.hit('clap', t, 0.2, 0.1, 0.3); }
          else k.hit('kick', t, 0.58, 0, 0.02);
          if (x === 2) k.hit('kick', T(b + 0.5), 0.36, 0, 0.02);
        }
        if (bar >= 2) k.hit('hat', T(b + 0.5), 0.14, 0.2, 0.05);
      }
      for (const s of [A, I, B2, O]) { k.hit('crash', T(s), 0.2, -0.1, 0.3); for (let i = 0; i < 4; i++) k.hit('snare', T(s - 1 + i * 0.25), 0.14 + i * 0.08, 0, 0.25); }
      // Glockenspiel-Gegenstimme
      for (const c of all) if (c.b >= B2 && c.b < O) k.note('gl', glock, near(c.pcs[2], 88), T(c.b + 1), 0.09, 0.5, 0.5);
      return mix.finish({ room: 0.78 });
    },
  };
}

/* ================= LEVEL 4: Stille Nacht (F. X. Gruber, Oberndorf 1818) ================= */
const SN = `G4:1.5 A4:.5 G4:1 | E4:3 | G4:1.5 A4:.5 G4:1 | E4:3 | D5:2 D5:1 | B4:3 | C5:2 C5:1 | G4:3
 | A4:2 A4:1 | C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 | E4:3 | A4:2 A4:1 | C5:1.5 B4:.5 A4:1 | G4:1.5 A4:.5 G4:1 | E4:3
 | D5:2 D5:1 | F5:1.5 D5:.5 B4:1 | C5:3 | E5:3 | C5:1 G4:1 E4:1 | G4:1.5 F4:.5 D4:1 | C4:3 | r:3`;
const SN_C = 'C C C C G7 G7 C C F F C C F F C C G7 G7 C C C G7 C C';

function silent(speed = 1) {
  const bpm = 100 * speed, ch = new Chart(bpm), spb = ch.spb;
  const V1 = 12, V2 = V1 + 72, O = V2 + 72;
  const mel = parse(SN);
  const harm = n => (n.b % 3 === 0 ? 4 : 0);
  ch.melody(shift(mel, V1), { hold: 2, maxHold: 2.4, holdCut: 0.4, merge: 0.4 });
  ch.melody(shift(mel, V2, 2), { hold: 2, maxHold: 2.4, holdCut: 0.4, merge: 0.4, double: n => n.b % 12 === 0 });
  // Harfentöne neben den langen Noten
  const cnt = (off, tr, every, prog) => {
    const cc = chords(prog, 3, 0, tr), out = [];
    for (const n of mel) if (n.d === 3 && (n.b / 3) % every === 1 % every) {
      const c = cc[n.b / 3], v = voicing(c, 74 + tr);
      out.push({ b: off + n.b + 1, d: 1, m: v[1] }, { b: off + n.b + 2, d: 1, m: v[2 % v.length] });
    }
    return out;
  };
  ch.counter(cnt(V1, 0, 4, SN_C));
  ch.counter(cnt(V2, 2, 1, SN_C));
  ch.melody(shift(parse('A4:1 D5:1 F#5:1 | A5:1 F#5:1 D5:1 | D5:3'), O), { hold: 3, maxHold: 2.4, double: n => n.d === 3 });
  const prog = [...chords('C Am F G7', 3), ...chords(SN_C, 3, V1), ...chords(SN_C, 3, V2, 2), ...chords('D G/D D D', 3, O)];
  const total = (O + 12) * spb + 3.5;
  return {
    bpm, seconds: total, notes: ch.build(41, 16), lead: 'harp', beats: 3,
    render() {
      const mix = new Mix(total), k = shotKit(mix), T = x => x * spb;
      for (const c of prog) {
        const v2 = c.b >= V2, t = T(c.b), fin = c.b >= O + 6;
        // Gitarre wie bei der Uraufführung, sechs Zupftöne pro Takt
        const g = [near(c.root, 45), ...voicing(c, 57), near(c.root, 67)];
        const pat = [0, 1, 2, 3, 2, 1];
        for (let i = 0; i < (fin ? 1 : 6); i++) k.note('gt', m => pluck(m, 2.6, 0.45), g[pat[i] % g.length], T(c.b + i / 2) + (i % 2) * 0.008, i === 0 ? 0.42 : 0.24, (i % 3 - 1) * 0.3, 0.35);
        const pad = voicing(c, 60);
        for (const m of pad) mix.saw(t, T(3), m, { gain: v2 ? 0.07 : 0.035, det: [-10, -3, 4, 10], a: 0.4, r: 0.8, fc: v2 ? 1500 : 800, q: 0.7, vib: 0.004, send: 0.7, width: 1 });
        if (v2) {
          mix.saw(t, T(2.9), near(c.root, 41), { gain: 0.2, det: [-5, 5], a: 0.12, r: 0.3, fc: 420, q: 0.7, vib: 0.002, send: 0.3, width: 0.3 });
          const hi = voicing(c, 74);
          mix.saw(t, T(3), hi[hi.length - 1], { gain: 0.045, det: [-9, 0, 8], a: 0.6, r: 0.8, fc: 2400, q: 0.7, vib: 0.005, send: 0.8, width: 0.8 });
          k.hit('sleigh', t, 0.07, 0.3, 0.5);
        }
      }
      for (let b = 0; b < O; b += 24) k.note('cb', churchBell, b < V2 ? 60 : 62, T(b), 0.16, 0.2, 0.9);
      k.hit('swell', T(V2) - 2, 0.16, 0, 0.6);
      k.hit('crash', T(V2), 0.08, 0, 0.8);
      return mix.finish({ room: 0.9, damp: 0.3, wet: 1.2 });
    },
  };
}

/* ================= Menümusik (eigene Melodie, nahtlose Schleife) ================= */
function menu() {
  const bpm = 84, spb = 60 / bpm, loop = 16 * 3 * spb, total = loop * 2;
  return {
    bpm, seconds: loop, notes: [], lead: 'musicbox', beats: 3,
    render() {
      const mix = new Mix(total), k = shotKit(mix), T = b => b * spb;
      const mel = parse('A5:1.5 F#5:.5 D5:1 | E5:2 B4:1 | G5:1.5 E5:.5 C#5:1 | D5:3 | B5:1 A5:1 F#5:1 | G5:2 E5:1 | F#5:1 E5:1 C#5:1 | E5:3 | A5:1.5 F#5:.5 D5:1 | E5:1 F#5:1 B5:1 | A5:1.5 G5:.5 E5:1 | F#5:3 | G5:1 F#5:1 E5:1 | D5:2 B4:1 | C#5:1 E5:1 A5:1 | D5:3');
      const cs = chords('D G A D Bm Em A A D Bm A D G G A D', 3);
      for (let p = 0; p < 2; p++) {
        const o = p * 48;
        for (const n of mel) k.note('mb', musicbox, n.m, T(o + n.b), 0.3, 0.1, 0.6);
        for (const c of cs) {
          for (const m of voicing(c, 62)) mix.saw(T(o + c.b), T(3), m, { gain: 0.04, det: [-9, 0, 9], a: 0.5, r: 0.7, fc: 900, q: 0.7, send: 0.6, width: 1 });
          const g = [near(c.root, 48), ...voicing(c, 62)];
          for (let i = 0; i < 3; i++) k.note('gt', m => pluck(m, 2.4, 0.35), g[(i ? i : 0) % g.length], T(o + c.b + i), i ? 0.18 : 0.3, (i - 1) * 0.4, 0.4);
        }
      }
      const r = mix.finish({ room: 0.88, wet: 1.1 });
      // Zweiter Durchgang enthält den Nachhall des ersten: damit ist die Schleife nahtlos
      const a = Math.round(loop * SR);
      return { L: r.L.slice(a, a * 2), R: r.R.slice(a, a * 2) };
    },
  };
}

export const SONGS = { jingle, shchedryk, halls, silent, menu };

/* ---------- Melodie-Instrumente, die beim Tippen erklingen ---------- */
function layer(a, ga, b, gb) {
  const o = new Float32Array(Math.max(a.length, b.length));
  for (let i = 0; i < a.length; i++) o[i] += a[i] * ga;
  for (let i = 0; i < b.length; i++) o[i] += b[i] * gb;
  return o;
}
const LEADS = {
  musicbox: m => layer(musicbox(m + 12), 0.62, epiano(m), 0.75),
  crystal: m => layer(glock(m + 12), 0.6, piano(m), 0.6),
  piano: m => layer(piano(m), 0.85, glock(m + 12), 0.3),
  harp: m => layer(pluck(m, 2.6, 0.6), 0.75, musicbox(m), 0.45),
};
export function leadSamples(name, notes) {
  const tap = new Set(), hold = new Set();
  for (const n of notes) { for (const x of n.notes) tap.add(x.m); if (n.dur && n.notes.length) hold.add(n.notes[0].m); }
  return { tap: [...tap].map(m => [m, LEADS[name](m)]), hold: [...hold].map(m => [m, sustain(m, 4)]) };
}
export function renderSong(id, speed = 1) {
  const s = SONGS[id](speed);
  const { L, R } = s.render();
  return { id, bpm: s.bpm, beats: s.beats, seconds: s.seconds, notes: s.notes, L, R, ...leadSamples(s.lead, s.notes) };
}

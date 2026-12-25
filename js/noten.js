// Notenwerkzeug: Melodien und Akkorde als Text lesen, Steine auf vier Bahnen verteilen
import { rng, drums } from './synth.js';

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
export function chords(str, def, at = 0, tr = 0) {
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
export const near = (pc, center) => { let m = center - 6 + ((((pc - center + 6) % 12) + 12) % 12); return m; };
export const voicing = (c, center) => c.pcs.map(p => near(p, center)).sort((a, b) => a - b);
export const shift = (notes, beats, tr = 0) => notes.map(n => ({ ...n, b: n.b + beats, m: n.m + tr }));

/* ---------- Chart-Baukasten ---------- */
export class Chart {
  static dens = 0; // 0 normal, 1 schwer, 2 extrem: gilt für den nächsten Chart
  constructor(bpm) { this.dens = Chart.dens; this.bpm = bpm; this.tiles = []; this.spb = 60 / bpm; }
  // merge: Noten, die dichter als so viele Schläge folgen, hängen am vorigen Stein
  melody(notes, { merge = 0.6, hold = 2, maxHold = 3, holdCut = 0.5, double = null, vel = 1, third = null } = {}) {
    let last = null;
    // Schwerer heißt: schnelle Töne werden einzeln getippt, statt am Vorgänger zu hängen
    if (this.dens) merge = Math.min(merge, (this.dens > 1 ? 0.15 : 0.2) / this.spb);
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
  // Schwer und Extrem: Echo-Steine in den Lücken und mehr Doppelsteine
  thicken(tiles) {
    if (!this.dens) return tiles;
    const { spb } = this, top = this.dens > 1, min = top ? 0.17 : 0.24, out = [];
    let busy = -9, k = 0, prev = -9;
    tiles.forEach((x, i) => {
      out.push(x); const nx = tiles[i + 1], free = x.b >= busy - 1e-6, before = (x.b - prev) * spb; prev = x.b;
      if (x.hold) busy = Math.max(busy, x.b + x.hold);
      if (x.hold || x.counter || !free || !nx) return;
      const gap = (nx.b - x.b) * spb, beat = Math.round(x.b), on = Math.abs(x.b - beat) < 0.01;
      if (on && beat % (top ? 2 : 4) === 0 && before > 0.24 && gap > 0.24) x.double = true;
      if (gap / 2 < min || gap > 1.6 || x.notes.length > 1 || (!top && k++ % 2)) return;
      out.push({ b: (x.b + nx.b) / 2, nd: x.nd / 2, m: x.m, notes: [{ dt: 0, m: x.m + 12, v: 0.4 }], hold: 0, echo: true });
    });
    return out;
  }
  build(seed = 5, goldEvery = 0) {
    const r = rng(seed), spb = this.spb;
    const tiles = this.thicken(this.tiles.sort((a, b) => a.b - b.b || (b.hold - a.hold)));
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
export const shotKit = mix => ({
  hit(name, t, g, pan = 0, send = 0.1) { mix.add(mix.shot(name, drums[name]), t, g, pan, send); },
  note(name, fn, m, t, g, pan = 0, send = 0.3) { mix.add(mix.shot(name + m, () => fn(m)), t, g, pan, send); },
});

// Die acht Lieder der weiten Reise (Level 5 bis 12). Alle Melodien sind gemeinfrei.
// Ein gemeinsamer Arrangeur baut daraus Begleitung und Noten, jedes Lied bekommt eigene Instrumente.
import { Mix, musicbox, glock, epiano, pluck, piano, churchBell, timpani } from './synth.js';
import { Chart, parse, chords, near, voicing, shift, shotKit } from './noten.js';

const INST = { ep: epiano, gl: glock, mb: musicbox, pn: piano, pl: m => pluck(m, 2.2, 0.45), pz: m => pluck(m, 0.7, 0.3) };
const scale = (notes, k) => notes.map(n => ({ ...n, b: n.b * k, d: n.d * k }));

/* parts: { mel, prog, e: Energie 0..4, tr: Transponierung, up: Auftakt in Schlägen, x: Dehnung, opt: Noten-Optionen }
   st: { pad, fc, bass, arp: [Instrument, Muster je Schlag, Lage], kit, room, sweet } */
function lied({ bpm: base, beats, seed, gold, lead, parts, st }) {
  return (speed = 1) => {
    const bpm = base * speed, ch = new Chart(bpm), spb = ch.spb, cs = [], secs = [];
    let end = 0;
    for (const p of parts) {
      const c = chords(p.prog, beats, end, p.tr || 0); secs.push({ b: end, e: p.e }); cs.push(...c.map(x => ({ ...x, e: p.e })));
      if (p.mel) ch.melody(shift(scale(parse(p.mel), p.x || 1), end + (p.up || 0), p.tr || 0), { hold: 2, maxHold: 2.5, ...p.opt });
      end = c.len;
    }
    const total = end * spb + 3;
    return { bpm, seconds: total, notes: ch.build(seed, gold), lead, beats, render: () => render(cs, secs, end, total, spb, beats, st) };
  };
}

function render(cs, secs, end, total, spb, beats, st) {
  const mix = new Mix(total), k = shotKit(mix), T = b => b * spb, note = (id, m, t, g, pan, send) => k.note(id, INST[id], m, t, g, pan, send);
  const pick = (list, b) => { let r = list[0]; for (const x of list) if (x.b <= b + 1e-6) r = x; return r; };
  for (const c of cs) {
    const { e } = c, t = T(c.b), fin = c.b + c.d >= end - 1e-6, lo = near(c.root, 41), hi = near(c.fifth, 44);
    for (const m of voicing(c, 61)) mix.saw(t, T(c.d) - 0.03 + (fin ? 0.8 : 0), m, { gain: st.pad * (0.75 + e * 0.12), det: [-10, 0, 9], a: st.att || 0.06, r: 0.4, fc: st.fc * (0.8 + e * 0.14), q: 0.7, vib: st.vib || 0, send: 0.5, width: 0.9 });
    if (e >= 3 && st.sweet) { const v = voicing(c, 74); mix.saw(t, T(c.d), v[v.length - 1], { gain: st.sweet, det: [-9, 0, 8], a: 0.25, r: 0.5, fc: 2600, q: 0.7, vib: 0.005, send: 0.7, width: 0.8 }); }
    const bass = (b, m, d, g = 0.3) => mix.saw(T(c.b + b), T(d), m, { gain: g, det: [-5, 5], a: 0.006, r: 0.07, s: 0.65, fc: 340 + e * 40, fcEnv: 1100, fcDec: 0.1, q: 1, send: 0.04, width: 0.06 });
    if (fin) {
      bass(0, lo, c.d, 0.32); k.hit('kick', t, 0.6); k.hit('crash', t, 0.22, 0, 0.5); k.note('tp', timpani, near(c.root, 43), t, 0.4, 0, 0.4); k.note('cb', churchBell, near(c.root, 65), t, 0.22, 0.2, 0.7);
      continue;
    }
    if (e > 0) {
      if (st.bass === 'lang' || e === 1) bass(0, lo, c.d * 0.92, 0.26);
      else if (st.bass === 'zupf') { for (let b = 0; b < c.d; b += 2) note('pz', b % 4 ? hi : lo, T(c.b + b), 0.75, 0, 0.12); }
      else if (st.bass === 'oom') { bass(0, lo, 0.85); for (let b = 1; b < c.d; b++) for (const m of voicing(c, 64)) note(st.oom || 'pn', m, T(c.b + b), 0.11 + e * 0.012, 0.3, 0.2); if (c.d > 2 && e > 2) bass(2, hi, 0.7, 0.22); }
      else if (st.bass === 'lauf') { for (let b = 0; b < c.d; b++) bass(b, [lo, near(c.pcs[1], lo + 3), hi, near(c.pcs[1], lo + 3)][b % 4], 0.8); }
      else if (st.bass === 'pumpe') { for (let b = 0; b < c.d; b++) { bass(b + 0.5, lo, 0.4, 0.34); if (e > 3) bass(b + 0.75, lo + 12, 0.18, 0.2); } }
    }
    if (st.arp) { const [id, pat, center, g] = st.arp, v = voicing(c, center); for (let b = 0; b < c.d; b++) pat.forEach((p, i) => { if (p !== null) note(id, v[(p + b) % v.length] + (p > 2 ? 12 : 0), T(c.b + b + i / pat.length), g * (0.8 + e * 0.07), (i % 2 ? 0.45 : -0.45), 0.5); }); }
  }
  // Schlagwerk Schlag für Schlag
  const kit = st.kit;
  for (let b = 0; b < end - beats; b++) {
    const s = pick(secs, b), e = s.e, t = T(b), x = (b - s.b) % beats, half = T(b + 0.5);
    if (kit !== 'stille') k.hit('sleigh', t, x ? 0.08 : 0.16, 0.3, 0.25);
    if (e < 2) continue;
    if (kit === 'walzer') { if (!x) k.hit('kick', t, 0.5, 0, 0.05); else { k.hit('tamb', t, 0.13 + e * 0.02, 0.3, 0.2); if (e > 2) k.hit('snare', t, 0.12, -0.1, 0.4); } if (e > 3 && x === 2) k.hit('hat', half, 0.16, 0.2, 0.1); }
    else if (kit === 'zug') { // Besen im Takt der Räder
      if (!x) k.hit('kick', t, 0.58, 0, 0.03); else k.hit('clap', t, 0.16, 0.1, 0.25);
      for (const [d, g] of [[0, 0.2], [0.25, 0.07], [0.5, 0.16], [0.75, 0.1]]) k.hit('hat', T(b + d), g * (0.7 + e * 0.12), -0.2, 0.08);
      if (e > 2 && x === 2) k.hit('snare', half, 0.2, 0, 0.3);
    } else if (kit === 'uhrwerk') { k.hit('hat', t, 0.24, -0.4, 0.05); k.hit('hat', half, 0.12, 0.4, 0.05); if (x % 2) note('gl', 96, t, 0.07, 0.5, 0.4); if (x === 0) k.hit('kick', t, 0.5, 0, 0.02); if (x === 2) k.hit('clap', t, 0.26, 0, 0.2); if (e > 2 && x === 3) { k.hit('kick', half, 0.35, 0, 0.02); k.hit('tamb', half, 0.2, 0.3, 0.1); } }
    else if (kit === 'hymne') { if (x % 2 === 0) k.hit('kick', t, 0.55, 0, 0.1); else k.hit('snare', t, 0.26 + e * 0.03, 0, 0.45); k.hit('hat', half, 0.13, 0.25, 0.05); if (e > 3) { k.hit('tamb', t, 0.2, 0.4, 0.2); if (x === 3) k.hit('kick', half, 0.34, 0, 0.1); } }
    else if (kit === 'disco') { k.hit('kick', t, 0.66, 0, 0.02); if (x % 2) k.hit('clap', t, 0.34, 0, 0.3); k.hit('openhat', half, 0.13 + e * 0.02, 0.2, 0.08); if (e > 3) for (const d of [0.25, 0.75]) k.hit('hat', T(b + d), 0.09, -0.3, 0.05); }
  }
  secs.forEach((s, i) => { if (!i || s.e < 3) return; k.hit('swell', T(s.b) - 2, 0.22, 0, 0.35); k.hit('crash', T(s.b), 0.2, 0.1, 0.4); if (['hymne', 'disco', 'uhrwerk'].includes(kit)) for (let q = 0; q < 4; q++) k.hit('snare', T(s.b - 1 + q / 4), 0.12 + q * 0.07, 0, 0.3); });
  return mix.finish({ room: st.room || 0.84, wet: st.wet || 1 });
}

/* ---------- 5: O Tannenbaum (Volksweise, 16. Jh.; Text E. Anschütz 1824) ---------- */
const OT_A = 'C4:.5 F4:.75 F4:.25 F4:1.5 G4:.5 | A4:.75 A4:.25 A4:1.5 A4:.5 | G4:.5 A4:.5 Bb4:1 E4:1 | G4:1 F4:1 r:.5';
const OT_B = 'C5:.5 C5:.5 A4:.5 D5:1.5 C5:.5 | C5:.5 Bb4:.5 Bb4:1.5 Bb4:.5 | Bb4:.5 G4:.5 C5:1.5 Bb4:.5 | Bb4:.5 A4:.5 A4:1 r:.5';
const OT = [OT_A, OT_A, OT_B, OT_A].join(' '), OT_AC = 'F F/C C7 C7:1 F:2', OT_C = [OT_AC, OT_AC, 'F C7 C7 F', OT_AC].join(' ');
const wald = { opt: { hold: 1.5, holdCut: 0.4, merge: 0.4 }, up: -0.5 };
const tannenbaum = lied({ bpm: 98, beats: 3, seed: 53, gold: 18, lead: 'harp', st: { pad: 0.055, fc: 1100, att: 0.2, vib: 0.003, sweet: 0.04, bass: 'lang', arp: ['pl', [0, 1, 2], 65, 0.14], kit: 'walzer', room: 0.89, wet: 1.15 }, parts: [
  { prog: 'F Bb F C7', e: 0 }, { mel: OT, prog: OT_C, e: 1, ...wald }, { mel: OT, prog: OT_C, e: 3, tr: 2, up: -0.5, opt: { ...wald.opt, double: n => n.d === 1.5 && n.b % 6 < 2 } },
  { mel: 'D5:1 B4:1 G4:1 | A4:1 B4:1 C5:1 | D5:1 E5:1 F#5:1 | G5:3', prog: 'G D7 D7 G', e: 2, opt: { hold: 9 } }, { mel: OT_A, prog: OT_AC, tr: 2, e: 1, ...wald }, { prog: 'G', e: 1 }] });

/* ---------- 6: Engel auf den Feldern / Gloria (Frankreich, 18. Jh.) ---------- */
const EN_V = 'A4:1 A4:1 A4:1 C5:1 | C5:1.5 Bb4:.5 A4:2 | A4:1 G4:1 A4:1 C5:1 | A4:1.5 G4:.5 F4:2';
const EN_G = 'C5:2 D5:.5 C5:.5 Bb4:.5 A4:.5 | Bb4:2 C5:.5 Bb4:.5 A4:.5 G4:.5 | A4:2 Bb4:.5 A4:.5 G4:.5 F4:.5 | G4:1.5 C4:.5 C4:2';
const EN = [EN_V, EN_V, EN_G, 'F4:1 G4:1 A4:1 Bb4:1 | A4:2 G4:2', EN_G, 'F4:1 G4:1 A4:1 Bb4:1 | A4:3 G4:1 | F4:4'].join(' ');
const EN_VC = 'F C7:2 F:2 F F:1 C7:1 F:2', EN_GC = 'F:2 D7:2 Gm:2 C7:2 F:2 Bb:2 C', EN_C = [EN_VC, EN_VC, EN_GC, 'F:1 C7:1 F:1 Bb:1 F:2 C7:2', EN_GC, 'F:1 C7:1 F:1 Bb:1 F:3 C7:1 F'].join(' ');
const engel = lied({ bpm: 126, beats: 4, seed: 61, gold: 22, lead: 'bells', st: { pad: 0.06, fc: 1200, sweet: 0.045, bass: 'lauf', arp: ['ep', [null, 1, 2, 1], 74, 0.09], kit: 'hymne', room: 0.9, wet: 1.2 }, parts: [
  { prog: 'F Dm Bb C7', e: 1 }, { mel: EN, prog: EN_C, e: 2, opt: { maxHold: 1.5 } },
  { mel: 'F5:1 C5:1 A4:1 C5:1 | D5:1 Bb4:1 G4:1 Bb4:1 | C5:1 D5:1 E5:1 G5:1', prog: 'F Gm D7', e: 1 },
  { mel: EN, prog: EN_C, e: 4, tr: 2, opt: { maxHold: 1.5, double: n => n.b % 8 === 0 || n.d === 2 } }, { prog: 'G', e: 2 }] });

/* ---------- 7: We Wish You a Merry Christmas (England, 16. Jh.) ---------- */
const WW_A = 'D4:1 | G4:1 G4:.5 A4:.5 G4:.5 F#4:.5 | E4:1 E4:1 E4:1 | A4:1 A4:.5 B4:.5 A4:.5 G4:.5 | F#4:1 D4:1 D4:1 | B4:1 B4:.5 C5:.5 B4:.5 A4:.5 | G4:1 E4:1 D4:.5 D4:.5 | E4:1 A4:1 F#4:1 | G4:2';
const WW_B = 'D4:1 | G4:1 G4:1 G4:1 | F#4:2 F#4:1 | G4:1 F#4:1 E4:1 | D4:2 A4:1 | B4:1 A4:1 G4:1 | D5:1 D4:1 D4:.5 D4:.5 | E4:1 A4:1 F#4:1 | G4:2';
const WW_AC = 'G C A7 D B7 Em C:1 D7:2 G', WW_BC = 'G D Em:2 A7:1 D G D C:1 D7:2 G', WW = [WW_A, WW_B, WW_A].join(' '), WW_C = [WW_AC, WW_BC, WW_AC].join(' ');
const wewish = lied({ bpm: 168, beats: 3, seed: 71, gold: 22, lead: 'piano', st: { pad: 0.04, fc: 1300, bass: 'oom', arp: ['gl', [0], 88, 0.045], kit: 'zug', room: 0.78 }, parts: [
  { prog: 'G G C D7', e: 1 }, { mel: WW, prog: WW_C, e: 2, up: -1, opt: { maxHold: 1.6 } },
  { mel: 'G4:1 B4:1 D5:1 | E5:1 C5:1 G4:1 | A4:1 C#5:1 E5:1 | F#5:1 D5:1 A4:1', prog: 'G C A7 D7', e: 3 },
  { mel: WW, prog: WW_C, e: 4, tr: 2, up: -1, opt: { maxHold: 1.6, double: n => n.b % 6 === 0 && n.d === 1 } }, { mel: 'A4:1 C#5:1 E5:1 | A5:1', prog: 'A A', e: 3 }, { prog: 'A', e: 3 }] });

/* ---------- 8: Tanz der Zuckerfee (P. I. Tschaikowski, 1892), freie Bearbeitung mit eigenem Mittelteil ---------- */
const ZF_1 = 'r:1 G5:.5 E5:.5 G5:1 F#5:1 | D#5:1 E5:1 D5:.5 D5:.5 D5:1 | C#5:.5 C#5:.5 C#5:1 C5:.5 C5:.5 C5:1 | B4:.5 E5:.5 C5:.5 E5:.5 B4:1 r:1';
const ZF_2 = 'r:1 E5:.5 C5:.5 E5:1 D5:1 | B4:1 C5:1 B4:.5 B4:.5 B4:1 | A4:.5 A4:.5 A4:1 G4:.5 G4:.5 G4:1 | F#4:.5 B4:.5 D#5:.5 F#5:.5 E5:1 r:1';
const ZF_M = 'E5:1 F#5:.5 G5:.5 A5:1 G5:1 | F#5:1 D5:1 B4:2 | C5:1 D5:.5 E5:.5 F#5:1 E5:1 | D#5:1 F#5:1 B5:2 | G5:1 F#5:.5 E5:.5 D5:1 B4:1 | C5:1 E5:1 A5:2 | G5:1 F#5:1 E5:1 D#5:1 | E5:4';
const ZF = [ZF_1, ZF_2].join(' '), ZF_C = 'Em Em:2 G:2 A7:2 Am:2 Em Am Am:2 Em:2 Am:2 Em:2 B7:2 Em:2', ZF_MC = 'Em Bm Am B7 Em Am Em:2 B7:2 Em';
const zuckerfee = lied({ bpm: 136, beats: 4, seed: 83, gold: 20, lead: 'celesta', st: { pad: 0.03, fc: 900, sweet: 0.035, bass: 'zupf', arp: ['pz', [null, 1], 64, 0.2], kit: 'uhrwerk', room: 0.88, wet: 1.1 }, parts: [
  { prog: 'Em Em', e: 1 }, { mel: ZF, prog: ZF_C, e: 1 }, { mel: ZF, prog: ZF_C, e: 2 }, { mel: ZF_M, prog: ZF_MC, e: 3, opt: { maxHold: 1.5, double: n => n.d === 2 } },
  { mel: ZF, prog: ZF_C, e: 2, opt: { double: n => n.b % 8 === 1 } }, { mel: ZF_M, prog: ZF_MC, e: 4, tr: 2, opt: { maxHold: 1.5, double: n => n.b % 4 === 0 } }, { mel: 'F#5:.5 C#5:.5 A4:.5 C#5:.5 F#5:1', prog: 'F#m', e: 2 }, { prog: 'F#m', e: 2 }] });

/* ---------- 9: Greensleeves (England, um 1580) ---------- */
const GS_1 = 'C5:2 D5:1 | E5:1.5 F#5:.5 E5:1 | D5:2 B4:1 | G4:1.5 A4:.5 B4:1', GS_C = 'G5:3 | G5:1.5 F#5:.5 E5:1 | D5:2 B4:1 | G4:1.5 A4:.5 B4:1';
const GS_H = 'C5:2 A4:1 | A4:1.5 G#4:.5 A4:1 | B4:2 G#4:1 | E4:2', GS_Z = 'C5:1.5 B4:.5 A4:1 | G#4:1.5 F#4:.5 G#4:1 | A4:3';
const GS = ['A4:1', GS_1, GS_H, 'A4:1', GS_1, GS_Z, 'A4:2', 'r:1', GS_C, GS_H, 'r:1', GS_C, GS_Z, 'A4:2'].join(' ');
const GS_HC = 'F Am E E', GS_ZC = 'F E Am Am', GS_P = ['Am C G Em', GS_HC, 'Am C G Em', GS_ZC, 'C C G Em', GS_HC, 'C C G Em', GS_ZC].join(' ');
const fjord = { opt: { hold: 2, maxHold: 2.2, holdCut: 0.5, merge: 0.4 }, up: -1 };
const greensleeves = lied({ bpm: 128, beats: 3, seed: 97, gold: 18, lead: 'harp', st: { pad: 0.06, fc: 950, att: 0.25, vib: 0.004, sweet: 0.05, bass: 'lang', arp: ['pl', [0, 2], 60, 0.2], kit: 'walzer', room: 0.91, wet: 1.25 }, parts: [
  { prog: 'Am G F E', e: 0 }, { mel: GS, prog: GS_P, e: 1, ...fjord }, { mel: GS, prog: GS_P, e: 3, up: -1, opt: { ...fjord.opt, double: n => n.b % 6 === 0 && n.d < 3 } }, { mel: 'C5:1 E5:1 A5:1', prog: 'Am', e: 2 }, { prog: 'Am', e: 1 }] });

/* ---------- 10: Morgen kommt der Weihnachtsmann (Frankreich 1761), mit Variation ---------- */
const MK_A = 'C5:1 C5:1 G5:1 G5:1 | A5:1 A5:1 G5:2 | F5:1 F5:1 E5:1 E5:1 | D5:1 D5:1 C5:2', MK_B = 'G5:1 G5:1 F5:1 F5:1 | E5:1 E5:1 D5:2 | G5:1 G5:1 F5:1 F5:1 | E5:1 E5:1 D5:2';
const MK_V = 'C5:.5 G4:.5 E5:.5 C5:.5 G5:.5 E5:.5 G5:.5 E5:.5 | A5:.5 F5:.5 A5:.5 F5:.5 G5:1 G5:1 | F5:.5 D5:.5 F5:.5 D5:.5 E5:.5 C5:.5 E5:.5 C5:.5 | D5:.5 B4:.5 D5:.5 G4:.5 C5:2';
const MK_W = 'G5:.5 E5:.5 G5:.5 E5:.5 F5:.5 D5:.5 F5:.5 D5:.5 | E5:.5 C5:.5 E5:.5 C5:.5 D5:1 G4:1 | G5:.5 E5:.5 G5:.5 E5:.5 F5:.5 D5:.5 F5:.5 D5:.5 | E5:.5 C5:.5 E5:.5 G5:.5 D5:2';
const MK_AC = 'C F:2 C:2 F:2 C:2 G7:2 C:2', MK_BC = 'C:2 F:2 C:2 G7:2 C:2 F:2 C:2 G7:2', MK_C = [MK_AC, MK_BC, MK_AC].join(' ');
const morgen = lied({ bpm: 144, beats: 4, seed: 107, gold: 22, lead: 'musicbox', st: { pad: 0.035, fc: 1200, bass: 'oom', oom: 'pz', arp: ['mb', [null, 2], 79, 0.05], kit: 'uhrwerk', room: 0.76 }, parts: [
  { prog: 'C C', e: 1 }, { mel: [MK_A, MK_B, MK_A].join(' '), prog: MK_C, e: 2, opt: { maxHold: 1.5 } }, { mel: [MK_V, MK_W, MK_V].join(' '), prog: MK_C, e: 3, opt: { maxHold: 1.5 } },
  { mel: 'E5:1 C5:1 A4:1 C5:1 | F5:1 D5:1 B4:1 D5:1', prog: 'Am G7', e: 1 }, { mel: [MK_A, MK_W, MK_V].join(' '), prog: MK_C, e: 4, tr: 2, opt: { maxHold: 1.5, double: n => n.b % 4 === 0 && n.d >= 1 } }, { prog: 'D', e: 3 }] });

/* ---------- 11: Joy to the World (L. Mason 1839) ---------- */
const JW = `D5:1 C#5:.75 B4:.25 A4:1.5 G4:.5 | F#4:1 E4:1 D4:1.5 A4:.5 | B4:1.5 B4:.5 C#5:1.5 C#5:.5 | D5:1.5 D5:.5
 | D5:.5 C#5:.5 B4:.5 A4:.5 A4:.75 G4:.25 F#4:.5 D5:.5 | D5:.5 C#5:.5 B4:.5 A4:.5 A4:.75 G4:.25 F#4:.5 F#4:.5
 | F#4:.5 F#4:.5 F#4:.5 F#4:.25 G4:.25 A4:1.5 G4:.25 F#4:.25 | E4:.5 E4:.5 E4:.5 E4:.25 F#4:.25 G4:1.5 F#4:.25 E4:.25
 | D4:.5 D5:1 B4:.5 A4:.75 G4:.25 F#4:.5 G4:.5 | F#4:1 E4:1 D4:2`;
const JW_C = 'D D D:2 A7:2 D G A7 D D D D D D A7 A7 D:2 G:2 D D:2 A7:2 D D';
const joy = lied({ bpm: 160, beats: 4, seed: 113, gold: 24, lead: 'bells', st: { pad: 0.06, fc: 1500, sweet: 0.05, bass: 'lauf', arp: ['ep', [0, 1, 2, 1], 76, 0.06], kit: 'hymne', room: 0.88, wet: 1.1 }, parts: [
  { prog: 'D G A7 D', e: 1 }, { mel: JW, x: 2, prog: JW_C, e: 2, opt: { maxHold: 2 } }, { mel: 'D5:1 A4:1 F#4:1 A4:1 | G4:1 B4:1 D5:1 G5:1 | F#5:1 E5:1 D5:1 B4:1 | C#5:1 E5:1 A5:2', prog: 'D G Bm A7', e: 1 },
  { mel: JW, x: 2, prog: JW_C, e: 4, tr: 2, opt: { maxHold: 2, double: n => n.d >= 2 && n.b % 4 === 0 } }, { prog: 'E', e: 3 }] });

/* ---------- 12: Auld Lang Syne (Schottland, 18. Jh.) als Neujahrs-Finale ---------- */
const AL_1 = 'C4:1 | F4:1.5 F4:.5 F4:1 A4:1 | G4:1.5 F4:.5 G4:1 A4:1 | F4:1.5 F4:.5 A4:1 C5:1 | D5:3 D5:1 | C5:1.5 A4:.5 A4:1 F4:1 | G4:1.5 F4:.5 G4:1 A4:1 | F4:1.5 D4:.5 D4:1 C4:1 | F4:3';
const AL_2 = 'D5:1 | C5:1.5 A4:.5 A4:1 F4:1 | G4:1.5 F4:.5 G4:1 D5:1 | C5:1.5 A4:.5 A4:1 C5:1 | D5:3 D5:1 | C5:1.5 A4:.5 A4:1 F4:1 | G4:1.5 F4:.5 G4:1 A4:1 | F4:1.5 D4:.5 D4:1 C4:1 | F4:3';
const AL_C = 'F C7 F Bb F C7 Bb:2 C7:2 F', al = { up: -1 };
const auld = lied({ bpm: 124, beats: 4, seed: 127, gold: 20, lead: 'piano', st: { pad: 0.065, fc: 1500, sweet: 0.05, bass: 'pumpe', arp: ['ep', [0, 1, 2, 1], 74, 0.07], kit: 'disco', room: 0.84 }, parts: [
  { prog: 'F Bb F C7', e: 0 }, { mel: AL_1, prog: AL_C, e: 1, ...al }, { mel: AL_2, prog: AL_C, e: 3, ...al },
  { mel: 'F5:1 C5:1 A4:1 C5:1 | D5:1 Bb4:1 F4:1 Bb4:1 | A4:1 C5:1 F5:1 A5:1 | G5:1 E5:1 C5:1 E5:1', prog: 'F Bb Dm D7', e: 1 },
  { mel: AL_1, prog: AL_C, e: 3, tr: 2, ...al }, { mel: AL_2, prog: AL_C, e: 4, tr: 2, up: -1, opt: { double: n => n.b % 4 === 0 } }, { mel: 'G4:1 B4:1 D5:1 G5:1', prog: 'G', e: 4 }, { prog: 'G', e: 4 }] });

export const NEUE = { tannenbaum, engel, wewish, zuckerfee, greensleeves, morgen, joy, auld };

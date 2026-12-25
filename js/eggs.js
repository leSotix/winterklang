// Geheimnisse: zwölf versteckte Überraschungen. Im Buch steht zu jedem ein kleiner Hinweis.
import { save, persist } from './store.js';
export const EGGS = [
  { id: 'mond', name: 'Der Mond zwinkert', hint: 'Ganz oben auf der Karte schläft jemand. Dreimal wecken!' },
  { id: 'eisloch', name: 'Haldi, das Seeungeheuer', hint: 'Im Haldensee ist ein Loch im Eis. Klopf mal öfter an.' },
  { id: 'schneemann', name: 'Hut ab!', hint: 'Der Schneemann auf der Karte ist kitzlig.' },
  { id: 'zug', name: 'Tuut tuut!', hint: 'Der Lokführer freut sich, wenn ihm jemand winkt.' },
  { id: 'wal', name: 'Walgesang', hint: 'Im Fjord wohnt jemand Großes, der gern spritzt.' },
  { id: 'hasen', name: 'Hasenparade', hint: 'Stups das Häschen fünfmal ganz schnell.' },
  { id: 'kugel', name: 'Schneekugel', hint: 'Halt oben den Schriftzug „Winterklang“ fest gedrückt.' },
  { id: 'schlitten', name: 'War das der Weihnachtsmann?', hint: 'Bei einer Serie von 50 lohnt sich ein Blick in den Himmel.' },
  { id: 'vierklang', name: 'Vierklang', hint: 'Vier Bahnen, vier Finger, ein einziger Moment.' },
  { id: 'nacht', name: 'Schlafmützen', hint: 'Was machen die Tiere eigentlich nach zehn Uhr abends?' },
  { id: 'wham', name: 'Letztes Jahr zu Weihnachten', hint: 'Ein eigenes Level mit dem Lied, vor dem im Dezember alle flüchten.' },
  { id: 'tag', name: 'Ein besonderer Tag', hint: 'An manchen Tagen im Jahr ist auf der Karte mehr los.' },
];
let onFind = () => {};
export const whenFound = f => { onFind = f; };
export const eggCount = () => EGGS.filter(e => save.eggs[e.id]).length;
export function find(id) { if (save.eggs[id]) return false; save.eggs[id] = Date.now(); persist(); onFind(EGGS.find(e => e.id === id), eggCount()); return true; }

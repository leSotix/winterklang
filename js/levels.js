// Die Reise: zwölf Orte vom Haldensee bis Silvester, dazu die vier Schwierigkeiten
export const LEVELS = [
  { name: 'Haldensee', song: 'jingle', title: 'Jingle Bells auf dem gefrorenen See', travel: 2.05 },
  { name: 'Eishöhle', song: 'shchedryk', title: 'Carol of the Bells unterm Nordlicht', travel: 1.85 },
  { name: 'Christkindlmarkt', song: 'halls', title: 'Deck the Halls zwischen den Buden', travel: 1.75 },
  { name: 'Heilige Nacht', song: 'silent', title: 'Stille Nacht an der kleinen Kapelle', travel: 2.1 },
  { name: 'Zauberwald', song: 'tannenbaum', title: 'O Tannenbaum bei den Leuchtpilzen', travel: 2 },
  { name: 'Gipfelhütte', song: 'engel', title: 'Engel auf den Feldern, das Echo singt mit', travel: 1.9 },
  { name: 'Winterzug', song: 'wewish', title: 'We Wish You a Merry Christmas im Fahrtwind', travel: 1.8 },
  { name: 'Lebkuchendorf', song: 'zuckerfee', title: 'Tanz der Zuckerfee', travel: 1.8 },
  { name: 'Walfjord', song: 'greensleeves', title: 'Greensleeves für den kleinen Wal', travel: 1.95 },
  { name: 'Wichtelwerkstatt', song: 'morgen', title: 'Morgen kommt der Weihnachtsmann', travel: 1.75 },
  { name: 'Wolkenschloss', song: 'joy', title: 'Joy to the World über den Wolken', travel: 1.75 },
  { name: 'Silvester am Haldensee', song: 'auld', title: 'Auld Lang Syne unterm Feuerwerk', travel: 1.75 },
];
// speed: Liedtempo, dens: wie viele Steine dazukommen, slack: Zeit zum Treffen, mult: Punkte-Faktor (schwerer gibt keinen Bonus), xp: Erfahrung für die Tiere
export const DIFFS = {
  langsam: { name: 'Langsam', speed: 0.7, dens: 0, slack: 1.45, mult: 0.5, xp: 1, text: 'Ruhiges Tempo und viel Zeit zum Treffen', col: '#8fdcc8' },
  normal: { name: 'Normal', speed: 1, dens: 0, slack: 1, mult: 1, xp: 1, text: 'So ist das Lied gedacht', col: '#ffd36b' },
  schwer: { name: 'Schwer', speed: 1.12, dens: 1, slack: 0.86, mult: 1, xp: 1.5, text: 'Schneller, mehr Blöcke, öfter zwei auf einmal', col: '#ff9f6b' },
  extrem: { name: 'Extrem schwer', speed: 1.25, dens: 2, slack: 0.74, mult: 1, xp: 2, text: 'Schneesturm für sehr flinke Finger', col: '#ff6f91' },
};
export const DIFF_IDS = Object.keys(DIFFS);

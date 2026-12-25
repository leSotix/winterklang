// ─────────────────────────────────────────────────────────────
//  Hier kannst du alles Persönliche eintragen.
//  Leere Felder ('') werden im Spiel einfach nicht angezeigt.
// ─────────────────────────────────────────────────────────────
export const CONFIG = {
  name: '',            // Vorname deiner Freundin, z. B. 'Anna' -> "Für Anna"
  from: '',            // Dein Name, erscheint unter dem Brief und auf den Geschenken

  gifts: [
    { // Level 1
      kind: 'splitfiction',
      title: 'Split Fiction',
      line: 'Ein Koop-Abenteuer für zwei',
      text: 'Dieses Spiel kann man nur zu zweit spielen. Ich weiß auch schon, mit wem.',
    },
    { // Level 2
      kind: 'ticket',
      title: 'Die Eiskönigin',
      line: 'Das Musical',
      text: 'Pack etwas Schönes zum Anziehen aus. Wir gehen ins Theater!',
      date: 'Mi., 13.01.2027, 18:30 Uhr',
      place: 'Stuttgart',
      seat: '',        // z. B. 'Parkett, Reihe 8'
    },
    { // Level 3: Schneekugel zum Schütteln
      kind: 'globe',
      title: 'Eine Schneekugel',
      line: 'Wisch oder tippe, dann schneit es',
      text: 'Unser Dorf am See, für immer im Winter.',
    },
    { // Level 4: Weihnachtsbrief
      kind: 'letter',
      title: 'Frohe Weihnachten',
      line: '',
      text: 'Du hast jedes Licht angezündet, vom See bis zur kleinen Kapelle.\n\nDanke, dass du auch sonst alles heller machst.',
    },
    // Level 5 bis 12: Kleidung für die Begleiter. Titel und Texte darfst du ändern
    { kind: 'outfit', item: 'kranz', title: 'Ein Waldkranz', text: 'Aus Tannengrün, Beeren und einem bisschen Zauberstaub.' },
    { kind: 'outfit', item: 'ski', title: 'Die Skibrille', text: 'Für die schnellste Abfahrt von der Gipfelhütte.' },
    { kind: 'outfit', item: 'lok', title: 'Die Lokführermütze', text: 'Bitte einsteigen! Nächster Halt: Lebkuchendorf.' },
    { kind: 'outfit', item: 'sahne', title: 'Ein Sahnehäubchen', text: 'Mit Kirsche obendrauf. Bitte nicht anknabbern.' },
    { kind: 'outfit', item: 'matrose', title: 'Die Kapitänsmütze', text: 'Der kleine Wal hat sie im Fjord gefunden und poliert.' },
    { kind: 'outfit', item: 'schuerze', title: 'Die Wichtelschürze', text: 'Wer sie trägt, darf offiziell Geschenke einpacken.' },
    { kind: 'outfit', item: 'fluegel', title: 'Engelsflügel', text: 'Direkt aus dem Wolkenschloss, federleicht.' },
    { kind: 'outfit', item: 'party', title: 'Der Silvesterhut', text: 'Einmal um die ganze Winterwelt und wieder zurück an den Haldensee. Auf ein neues Jahr mit dir!' },
  ],
};

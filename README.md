# Winterklang

Ein weihnachtliches Musikspiel fürs iPhone. Eisblöcke gleiten im Takt auf vier Bahnen heran, jeder Treffer spielt einen Ton der Melodie und zündet ein Licht in der Landschaft an. Die Reise führt über eine Karte mit zwölf Orten, vom Haldensee bis Silvester.

| Nr. | Ort | Musik | Geschenk bei 3 Sternen |
|---|---|---|---|
| 1 | Haldensee, Tirol | Jingle Bells | Split Fiction |
| 2 | Eishöhle | Carol of the Bells (freie Bearbeitung) | Ticket für Disneys Die Eiskönigin – Das Musical |
| 3 | Christkindlmarkt | Deck the Halls | Schneekugel zum Schütteln |
| 4 | Heilige Nacht | Stille Nacht | Weihnachtsbrief |
| 5 | Zauberwald | O Tannenbaum | Waldkranz |
| 6 | Gipfelhütte | Engel auf den Feldern | Skibrille |
| 7 | Winterzug | We Wish You a Merry Christmas | Lokführermütze |
| 8 | Lebkuchendorf | Tanz der Zuckerfee | Sahnehäubchen |
| 9 | Walfjord | Greensleeves | Kapitänsmütze |
| 10 | Wichtelwerkstatt | Morgen kommt der Weihnachtsmann | Wichtelschürze |
| 11 | Wolkenschloss | Joy to the World | Engelsflügel |
| 12 | Silvester am Haldensee | Auld Lang Syne | Silvesterhut |

Ein Stern öffnet den nächsten Ort. Die Lichter am Weg zeigen, wie weit man schon ist, der Rest liegt im Nebel.

## Schwierigkeit und Rekorde
Langsam, Normal, Schwer und Extrem schwer. Schwerer heißt schneller, mehr Blöcke und weniger Zeit. Einen Punktebonus gibt es dafür nicht: Punkte zählen nur, was man wirklich trifft, höchstens 100 000 (auf Langsam die Hälfte). Sterne und Geschenke gibt es überall. Das **Rekordbuch** zeigt den besten Rekord überhaupt und jeden Rekord je Level und Schwierigkeit. Im Spiel steht ein Fähnchen dort, wo der alte Rekord liegt.

Im Level klingt nur die Melodie, die man antippt. Wer die Begleitung dazu hören will, schaltet sie unter Einstellungen → **Begleitmusik im Level** ein. In eigenen Leveln kommt der Ton aus dem Song: Ein Treffer lässt ihn klingen, ein verpasster Block macht ihn still.

## Tiere
In den ersten vier Orten kommt je ein Begleiter dazu: Häschen, Füchschen, eine Dose „Elch Energy“ und das Eisbärchen. Im Spiel freuen sie sich über Treffer und weinen, wenn etwas danebengeht.

- **Füttern**: Nach jeder Runde gibt es Futter, mehr bei mehr Sternen. Lieblingsessen zählt doppelt. Hunger macht nur traurig, es geht nichts verloren.
- **Stufen 1 bis 10**: durch Füttern und Spielen. Ab Stufe 5 hat jedes Tier eine Fähigkeit, das Häschen rettet zum Beispiel einmal pro Runde die Serie.
- **Kleiderschrank**: 28 Stücke für Sterne, Geschenke, Geheimnisse und drei Sterne auf „Extrem schwer“.

## Geheimnisse
Zwölf Easter Eggs mit Hinweisen im Rekordbuch. Wer spicken will: `js/eggs.js`.

## Eigene Level mit YouTube-Link
Auf der Karte **Eigene** → **Neues Level anlegen**: Link einfügen, Schauplatz wählen, **Level anlegen**. Name und Startstelle (etwa 1:05) sind freiwillig.

### Am Handy, ohne PC
Das Video öffnet sich im Spiel. Auf **Start** drücken und mindestens 16 Schläge lang im Takt auf die Trommel tippen. Je länger man mittippt, desto länger wird das Level, höchstens zwei Minuten. Beim Spielen läuft das Video unsichtbar hinter der Landschaft und liefert die Musik. Sie klingt nur, solange man trifft.

- Es braucht Internet, weil der Song jedes Mal direkt von YouTube kommt. Gespeichert werden nur Link und Takt.
- Startet das Video nicht von allein, einmal darauf tippen. Vor manchen Videos läuft Werbung, die Blöcke warten so lange.
- Manche Videos dürfen nur bei YouTube selbst laufen. Dann hilft eine andere Version vom selben Lied.
- Bei Songs, die ihr Tempo deutlich wechseln, die Startstelle hinter das langsame Vorspiel legen.

### Mit PC, ganz automatisch und offline
Läuft der PC mit, entstehen die Blöcke ohne Mittippen, und der Song wird auf dem Gerät gespeichert. Den Ton holt der mp3converter, er muss im Nachbarordner liegen und startet von selbst.

- **Am PC**: `Winterklang starten.bat` öffnen und den Link im Browser einfügen.
- **Für das iPhone**: In Safari die im PC-Fenster angezeigte Adresse mit `/youtube` am Ende öffnen, Song holen, in Dateien sichern und in der App **Datei vom Gerät wählen**.

Andere Geräte brauchen einmal den sechsstelligen Kopplungscode aus dem PC-Fenster. Dateien und Level bleiben auf dem Gerät und werden nirgends hochgeladen.

## Persönlich machen
In `js/config.js` stehen Name, Absender, alle Geschenktexte sowie Datum, Ort und Sitzplatz fürs Musical. Leere Felder werden nicht angezeigt.

## Auf das iPhone bringen
Das Spiel ist ein Ordner mit statischen Dateien und braucht nur eine Internetadresse mit https (GitHub Pages, Netlify, Cloudflare Pages …). Danach:

1. Adresse auf dem iPhone in **Safari** öffnen.
2. Teilen-Symbol antippen, **Zum Home-Bildschirm** wählen, **Hinzufügen**.
3. Das Spiel über das neue Icon starten. Nach dem ersten Start läuft es auch ohne Internet.

Safari und die App haben getrennte Speicher: Spielstand und eigene Level immer in der App anlegen.

## Vor dem Verschenken
- Nach dem Testen: Einstellungen → **Alle Geschenke wieder einpacken**. Eigene Level bleiben dabei erhalten.
- Bei Bluetooth-Kopfhörern **Verzögerung ausgleichen** nach rechts schieben.
- Nach jedem verfehlten dritten Stern sinkt die Hürde etwas (von 78 % auf mindestens 60 %), damit das Geschenk sicher erreichbar ist.

## Für Entwickler
Kein Build, keine Abhängigkeiten. Musik: `js/synth.js`, `js/songs.js`, `js/lieder.js`. Orte: `js/scenes.js`, `js/orte.js`. Karte: `js/karte.js`. Spiel: `js/game.js`. Tiere: `js/pals.js`, `js/tiere.js`, `js/kleidung.js`, `js/huette.js`. Song-Analyse: `js/analyze.js`. YouTube-Player und Mittippen: `js/tube.js`, `js/takt.js`. PC-Brücke: `tools/server.mjs`.

Tests: `node tools/test-audio.mjs`, `node tools/test-analyze.mjs`, `node tools/test-takt.mjs`, zum Ansehen `tools/szenen.html` und `tools/tiere.html`. Lokal helfen die Adresszusätze `?all` (alles offen), `?auto=1` (spielt allein) und `?tag=silvester`. Bei Änderungen die Versionsnummer in `sw.js` erhöhen.

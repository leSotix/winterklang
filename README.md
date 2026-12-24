# Winterklang

Ein weihnachtliches Musikspiel fürs iPhone. Eisblöcke gleiten im Takt auf vier Bahnen heran, jeder Treffer spielt einen Ton der Melodie und zündet ein Licht in der Landschaft an. Mit drei Sternen darf das Geschenk des Levels ausgepackt werden.

| Level | Ort | Musik | Geschenk |
|---|---|---|---|
| 1 | Haldensee, Tirol | Jingle Bells | Split Fiction |
| 2 | Eishöhle unterm Nordlicht | Carol of the Bells (freie Bearbeitung) | Ticket für Disneys Die Eiskönigin – Das Musical |
| 3 | Christkindlmarkt | Deck the Halls | Schneekugel zum Schütteln |
| 4 | Kapelle in der Heiligen Nacht | Stille Nacht | Weihnachtsbrief |

## Versteckte Begleiter
Nach jedem geschafften Level (ab einem Stern) kommt im Menü jemand dazu und läuft ab dann überall mit: Häschen, Füchschen, eine Dose „Elch Energy“ und zum Schluss das Eisbärchen, das alle im Schlitten abholt. Im Menü reagiert jeder anders auf Antippen. Sind alle vier da, startet ein Tipp auf den Schriftzug „Winterklang“ den Schlitten noch einmal.

## Schwierigkeit
Neben „Spielen“ öffnet der Knopf mit der Prozentzahl die Schwierigkeit. Das Tempo geht von 100 % bis 55 %, ohne dass die Musik tiefer klingt, auch bei eigenen Songs. „Auf mich warten“ hält das Lied an, bis der richtige Block angetippt ist. Sterne und Geschenke gibt es in jeder Einstellung.

## Persönlich machen
In `js/config.js` stehen Name, Absender, alle Geschenktexte sowie Datum, Ort und Sitzplatz fürs Musical. Leere Felder werden nicht angezeigt.

## Auf das iPhone bringen
Das Spiel ist ein Ordner mit statischen Dateien und braucht nur eine Internetadresse mit https (GitHub Pages, Netlify, Cloudflare Pages …). Danach:

1. Adresse auf dem iPhone in **Safari** öffnen.
2. Teilen-Symbol antippen, **Zum Home-Bildschirm** wählen, **Hinzufügen**.
3. Das Spiel über das neue Icon starten. Nach dem ersten Start läuft es auch ohne Internet.

Zum Ausprobieren im eigenen WLAN: `npm start` und die angezeigte Adresse auf dem iPhone öffnen. Der PC muss dabei laufen, der Offline-Modus geht nur mit https.

## Eigene Songs
Im Spiel unter Einstellungen → **Eigene Songs** lässt sich für jedes Level eine Audiodatei vom iPhone wählen (MP3, M4A, WAV). Das Spiel erkennt Tempo und Anschläge und schreibt die Noten selbst. Gespielt werden die ersten gut zwei Minuten. Die Datei bleibt auf dem Gerät. Kopiergeschützte Titel aus Streaming-Abos funktionieren nicht.

Wichtig: Erst zum Home-Bildschirm hinzufügen, dann **in der App** den Song wählen. Safari und die App haben getrennte Speicher.

## Vor dem Verschenken
- Nach dem Testen: Einstellungen → **Alle Geschenke wieder einpacken**.
- Bei Bluetooth-Kopfhörern **Verzögerung ausgleichen** nach rechts schieben.
- Nach jedem verfehlten dritten Stern sinkt die Hürde etwas (von 78 % auf mindestens 60 %), damit das Geschenk sicher erreichbar ist.

## Für Entwickler
Kein Build, keine Abhängigkeiten. `js/synth.js` und `js/songs.js` erzeugen die Musik, `js/scenes.js` malt die Orte, `js/game.js` ist das Spiel, `js/analyze.js` die Song-Analyse. Tests: `node tools/test-audio.mjs`, `node tools/test-analyze.mjs`. Bei Änderungen die Versionsnummer in `sw.js` erhöhen.

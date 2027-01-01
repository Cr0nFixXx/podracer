# Halbe und schwebende Berge auf allen 17 Strecken

01.01.2027, Schritt 2NY, Sitzung 66 (Agent 9D). [Stand](../../STATE.md) · Anlass: „halbe, durchsichtige Berge“, viermal gemeldet in den Issues #33 und #48.

## Ergebnis

![Vorher und nachher](2027-01-01-halbe-berge/vorher_nachher.jpg)

| Neun Strecken, 6.288 Ansichten | Vorher | Nachher |
|---|---:|---:|
| Bildpunkte, an denen hinter einer fehlenden Fläche der **Himmel** steht | 331.263 | **28.218** |
| Bildpunkte, an denen dort weit entferntes Land steht | 1.154.541 | **63.835** |

Zusätzliche Bildzeit: keine messbare (Boonta-Kessel 60,6 → 60,5 ms, Kronendach-Ring 65,8 → 62,5 ms, Ultra, 720p, Radeon Pro VII, im Wechsel gemessen).

## Ursachen und Änderungen

1. **Die Vulkane auf Mustafar und Malastare hatten keinen Fuß.** Sie waren unten offene Kegel mit waagerechter Kante. Über fallendem Land hing sie hoch in der Luft, sichtbar in 175 von 753 Ansichten auf Magma-Inferno. Der Lavastrom war ein gerader Leuchtbalken daneben. Neu in [volcano.ts](../../src/game/volcano.ts): Der Fuß folgt dem Land und steckt 16 m darin, dazu Erosionsrinnen, ein Krater mit Scharte und Lava in eigenen Rinnen. Eigener Entwurf.
2. **Brücken, Brüstungen und der Wachturm auf Oovo IV** sind aus Platten ohne Rückseite gebaut. Wer auf der Brücke stand, sah durch die Brüstung (Flussbrücke: 170 von 726 Ansichten, Wachturm: 364 von 717). Sie haben jetzt ein beidseitiges Material.
3. **Fahrbahn und Steilwände** ebenso: Am Kronendach-Ring sah man von unten den Himmel zwischen den Balken statt des Stegs, am Methan-Derby endete eine Felskante als dünnes Blatt.

## Wie gefunden

Bisher gab es Rundfahrten mit vier Blicken je Strecke. Das neue Werkzeug [rueckseiten.ts](../../tools/harness/rueckseiten.ts) fährt jede Bahn ab, alle 50 bis 100 m drei Blicke, und zeichnet jede Ansicht zweimal ohne Farbe: einmal die Seiten, die das Spiel zeichnet, einmal die, die es weglässt. Es zählt nur, wenn hinter der weggelassenen Fläche der Himmel oder etwas weit Entferntes erscheint. Zusammen 11.721 Ansichten auf allen 17 Strecken, rund 90 s je Strecke.

## Was ich verworfen habe

- **Rückseiten für alles:** Die Sonnensegel der Arena verloren ihre Farben, am Fahrbahnrand entstanden schwarze Linien. Naturböden bleiben deshalb einseitig.
- **Zwei Fehlalarme:** Der feine Boden um die Kamera (`nearGround`) und ausgeschnittene Tunnelwände. Beide sind in echten Spielbildern geprüft und einwandfrei.

## Offen

1. Kleinere Reste auf Magma-Inferno (Rührwerk, Schmelzrinne) und am Blasenturm des Methan-Derbys, je unter 1 % des Bildes.
2. An Gabelungen sieht man von unten durch den Naturboden der höheren Bahn, zum Beispiel Heulerschlucht, Pfad 3.
3. Acht Strecken habe ich nach der Änderung nicht noch einmal gemessen: Boonta-Kessel, Arena, Dünenpass, Frostspalt-Ring, Heulerschlucht, beide auf Aquilaris, Kristallschlucht. Ihr größter Posten waren die Brücken, die überall dasselbe Material bekommen haben.

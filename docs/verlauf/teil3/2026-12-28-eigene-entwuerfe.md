# Eigene Entwürfe, Beschriftung, weit offene Klappen (3S, 3T)

28.12.2026, Sitzung 12. Vorher: [neue Triebwerkszellen](2026-12-28-zellen.md). Regeln: [Racer](../../regeln/pods.md).

![Neun Racer von hinten mit voller Luftbremse, Quartett von vorn](2026-12-28-eigene-entwuerfe/bogen.jpg)

## Eigene Namen und Formen

Neun Racer und zehn Fahrer trugen leicht abgewandelte Namen von Filmfiguren. Sie heißen jetzt anders, die IDs bleiben (Spielstände, Netz, Prüfwerte).

| ID | Racer | Fahrer, Volk | Neu an der Form |
|---|---|---|---|
| `brute` | Gabbro TB-4 | Torvik Hask, Morrak | Bohrkopf mit sechs Speichen und Schneidrollen, Schildring mit Räumern, Ruderblatt mit Lampenbalken, Granitgrau und Kalkweiß |
| `gasvaro` | Sextant S-6 | Ilvo Sestri, Quorri | Flache Scheibe am Bug statt Dorn |
| `bomquad` | Quartett V-4 | Pell Omari, Tunnuk | Schalltrichter aus Messing, zwei runde Klappen je Triebwerk (1,5 m), Klappenstangen, schwarzer Lack |
| `mavik` | Stiletto N-2 | Sanna Irvo, Lirrin | Behält als Einziger die Nadel am Bug |
| `rattis` | Cicada C-5 | Pico Adaru, Mirmidi | Facettierte Kuppel statt Dorn |
| `aldo` | Boreas B-8 | Jorun Tesk, Fennari | Gestufter Kühlkegel statt Dorn |
| `teemo` | Ironclad M-4 | Grum Othar, Dorvani | Nur der Name |
| `elana` | Starling F-2 | Linnea Hale, Mensch | Kurzer Schnabel statt Dorn |
| `odo` | Widder W-3 | Bruno Kessik, Kettari | Nur der Name |

Dazu: Corin Halden (Fahrer ohne eigenen Racer), Aurora ohne langen Dorn. Ältere Berichte nennen die alten Namen.

## Beschriftung

- **Je Racer ein Blatt** (2048 × 1024) mit eigenem Emblem, Namen in zwei Zeilen, Warnhinweisen, Typenschild, Pfeilen und Zierstreifen, vom Fahrtwind zerkratzt.
- **Die Plätze sucht das Programm:** nichts über Luken, Griffen, Leitungen, abreißbaren Blechen. Über erhabene Felder läuft die Schrift hinweg.
- **Bei Treffern** biegt sie sich mit der Haut. Staub, Reif und Nässe liegen darauf wie auf dem Lack.
- **Kosten:** ein Zeichenaufruf je Triebwerksbank, nur am eigenen Racer, ab Geometriestufe 2. Beim Sextant und beim Quartett einer je Triebwerk, weil diese einzeln federn.

## Klappen

Im Rennbild ist ein Racer rund ein Siebtel so breit wie das Bild. Die Klappen öffneten meist 30 bis 50 Grad, von hinten blieb kaum Fläche. Für jede Klappe aller 26 Racer gemessen, wie weit sie ohne Berührung aufgeht. Jetzt: rund 40 % weiter, höchstens 75 Grad, das Ende höchstens 2,4 m von der Haut. Elf Racer haben einzelne Klappen mit engerer Grenze (`TIGHT` in `podCells.ts`).

## Geprüft

- Pod-Audit aller 26, Hüllen neu gemessen, Kollisionsformen unverändert.
- Neue Tests: `Beschriftung:` (Name und Emblem überall, nichts verdeckt, nichts gespiegelt, Blech darunter) und `Schalltrichter:` (ersetzt den Test des alten Spulenrings).
- Bilder auf WebGPU: alle 26 von hinten, bei 25 % Zustand, im Rennen auf `boonta`. WebGL2: sechs Racer.
- Alle 26 Werksbilder neu aufgenommen.

## Nicht geprüft

- Bildrate im Rennen mit Beschriftung. Erwartet: zwei Zeichenaufrufe mehr, nicht gemessen.
- Alte Bauteile (`podRings`, `podGills`, `podFans`, `podSlats`, `refit`) sind noch im Code, kein Racer benutzt sie.

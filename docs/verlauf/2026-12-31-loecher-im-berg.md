# Löcher im Berg: ganze Bergflanken fehlten

31.12.2026, Schritt 4BC, Sitzung 60 (Agent 9D). [Stand](../../STATE.md) · Anlass: Rückmeldungen „teils durchsichtig“ in den Issues #33 und #48.

## Ergebnis

Bergflanken, durch die man den Himmel sah, sind wieder geschlossen. Gleiche Stelle und Blickrichtung, Heulerschlucht bei Sample 2240, links vorher, rechts nachher.

![Vorher und nachher](2026-12-31-loecher-im-berg/vorher_nachher.jpg)

## Ursache

Zwei Einsparungen vertrugen sich nicht:

1. [courseView.ts](../../src/game/courseView.ts) lässt am Anfang und Ende eines Geländenetzes die Streifen weg, die nicht im Bild sind. Dafür steht in `trackTiles`, wo jeder Streifen im Netz liegt.
2. [pieces.ts](../../src/game/render/pieces.ts) (4BB, 30.12.2026) zerschneidet Netze ab 260.000 Dreiecken und stellt die Dreiecke dabei um. Der erste Abschnitt behielt das alte Objekt **samt der alten Streifenliste**.

Die Liste zeigte danach auf falsche Dreiecke. Im gemessenen Netz wurden 77.580 von 195.084 Einträgen gezeichnet, ab Eintrag 117.504. Was fehlte, hing von der Blickrichtung ab.

## Was geändert ist

- `trackTiles` kennt jetzt `cut`. `pieces.ts` setzt es, `courseView.ts` kürzt solche Netze nicht mehr. Ihre Abschnitte haben eigene Grenzen, wer nicht im Bild ist, fällt weiter weg.
- Neuer Modultest `view: a land that was cut into pieces is drawn whole`: großes Gelände aus acht Streifen, zwölf Blickrichtungen. Ohne die Korrektur fehlten 1.184 von 72.861 sichtbaren Ecken, mit ihr keine.

## Wie gefunden

Die Messwerkzeuge für Fels (`splitter.ts`, `schweben.ts`) meldeten auf Ando Prime nichts, sie prüfen das Netz und nicht das Bild. Erst eine Runde mit Blick zur Seite zeigte das Loch. Dann in der offenen Sitzung: Strahl durch das Loch trifft Gelände, das Netz allein eingeschaltet bleibt leer, die Karte bekommt einen verschobenen Zeichenbereich.

## Offen

1. Geprüft im Bild sind Heulerschlucht und Frostspalt-Ring mit je 22 Blicken. Betroffen sein konnte jede Strecke mit einem Geländenetz über 260.000 Dreiecken, die übrigen habe ich nicht einzeln verglichen.
2. Die Fassung von Agent 9E ist ein eigener Branch. Ob dort derselbe Fehler steckt, habe ich nicht geprüft.

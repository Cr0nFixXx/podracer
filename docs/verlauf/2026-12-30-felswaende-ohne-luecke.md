# Felswände ohne Lücke

30.12.2026, Sitzung 56. [Stand](../../STATE.md) · [Rückmeldung des Auftraggebers in #33](https://github.com/Cr0nFixXx/podracer/issues/33) · [Vorheriger Bericht](2026-12-30-leistung-und-ladezeit.md)

Anlass: „Berge, Felsen und Hänge neben der Strecke sitzen immer noch nicht korrekt auf dem Boden.“

![Mos-Espa-Arena bei 64, 46 und 16 %, links vorher, rechts jetzt](2026-12-30-felswaende-ohne-luecke/vorher_nachher.jpg)

## Was falsch war

1. **Bergnasen standen nackt da.** Wo ein Berg schmal ausläuft, endeten zwei Wände links und rechts davon. Ihre letzten 30 m verwittern absichtlich und decken nichts ab. Dazwischen stand das grobe Geländenetz, bis 90 m hoch und wie mit dem Lineal gezogen (Mos-Espa-Arena bei 64 %).
2. **Glatte Scheiben unter Hochwegen.** Jede Reihe einer Wand entschied allein, wie weit sie unter einer Straße zurücktritt. Von einer Reihe zur nächsten sprang der Fels 20 m, dazwischen hing eine einzige flache Fläche mit verzerrter Textur (Arena bei 46 %).
3. **Doppelt gebaute Wände.** Ein Raster merkte sich, wo schon Fels steht, übersah aber vieles. Auf den Eisstrecken standen Wände mehrfach hintereinander.

## Was jetzt gilt (`cliffFace.ts`)

- **`covered`:** Ob ein Hang schon Fels vor sich hat, wird an den Wänden selbst abgefragt: in dieser Höhe, aus dieser Richtung, und nur wo die Wand noch ganz ist.
- **`follow`:** Der Weg entlang eines Hangs geht um Ecken herum statt dort abzubrechen. An einer Bergnase wird der Fels so hoch wie der Grat dahinter.
- **`bones`:** Erst werden alle Reihen einer Wand vermessen, dann stimmen sich Nachbarn ab, dann wird gebaut.
- **`mendJoins`:** Ein Wandende gilt nur als fortgesetzt, wenn davor wirklich eine gleich hohe Wand steht. Sonst verwittert es.
- **Kein Fels über einer Straße:** Ein langes Dreieck, das einen Hochweg kreuzt, wird nicht gebaut.

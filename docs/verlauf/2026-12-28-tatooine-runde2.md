# Tatooine, zweite Runde: Boden, Wandfuß, Bauten

28.12.2026, Sitzung 38, Schritt 2KR. [Stand](../../STATE.md) · [erste Runde](2026-12-28-tatooine-remake.md) · [Regeln für Strecken](../regeln/strecken.md)

**Anlass:** Vor dem Go des Auftraggebers noch einmal kritisch angesehen, an 30 Stellen auf der Radeon Pro VII. **Das Go steht weiter aus.**

## Ergebnis

1. **Flugsand statt Einheitsboden.** Sandzungen mit Rippeln ziehen über Piste, Land und Salzpfanne bis an den Fels. Das Muster hängt nur vom Ort in der Welt ab, deshalb gibt es an der Pistenkante keine Naht.
2. **Weicher Wandfuß.** Wo die Wand an der Piste steht, liegen Sandkeile und halb verschüttete Blöcke. Vorher trafen sich Boden und Fels in einer geraden Linie.
3. **Fels ohne gezogene Textur.** Das Feinkorn steiler Wände wurde von oben abgetastet und lief als Streifen die Wand hinunter. Es folgt jetzt der Wand. Dazu kommen Klüfte und Schichtfugen.
4. **Eigene Bauweise.** Tore, Schleusen, Brückenpfeiler und Portale bestehen aus Lehmtürmen um einen Stahlmast, Rohrträgern und Rippentoren statt aus bunten Kistenstapeln. Die Hochbahn hat unten ein Tragwerk.
5. **Farben passen zusammen.** Der Dünenpass war im Schatten violettgrau und ist jetzt rostfarben. Die Salzpfanne ist nicht mehr bläulich.

![Obere zwei Zeilen vorher, untere zwei nachher, dieselben Stellen](2026-12-28-tatooine-runde2/vorher_nachher.jpg)

## Wo es steckt

| Teil | Datei |
|---|---|
| Flugsand (`blownSand`) | `src/game/render/desertFloor.ts` |
| Sandfarbe je Strecke (`COURSE_TONES.sand`) | `src/game/surfaces.ts` |
| Sandkeile und Blöcke am Wandfuß | `src/game/wallDrifts.ts` |
| Feinkorn, Klüfte, Schichtfugen der Wände | `src/game/terrainMaterial.ts` |
| Formensprache der Wüste (`desert`), Tragwerk (`buildSoffit`) | `src/game/buildings/pieces.ts` |

Verlauf, Kollision und Fahrwerte sind unverändert, alles Neue ist Optik. Die Sandkeile reichen höchstens 4,2 m über den Pistenrand. Das Feinkorn auf Fels gilt auch für die anderen Welten der neuen Kette, dort nicht einzeln angesehen.

## Was dabei auffiel

- **Pfeiler in der Durchfahrt:** Der erste Lehmturm war am Fuß zu breit. Der Test `pieces along the road` hat es gefunden, der Turm ist zur Fahrbahn hin jetzt gerade abgeschnitten.
- **Untergurt zu lang:** Gestreckte Rohre ragen seitlich heraus. Bauteile, die nur in einer Richtung gestreckt werden, brauchen gerade Flächen.
- **Hochbahn bei Nacht (alter Punkt):** Die Unterseite spiegelte den Sternenhimmel heller als der Himmel. Sie ist jetzt alter Anstrich, bei Nacht nachgesehen.
- **Spalt in der Wandkrone (Boonta-Kessel, 50 %):** auf den neuen Bildern nicht mehr zu sehen, gezielt behoben wurde er nicht.

- **Bau an der Speichergrenze:** `npm run build` brach auf `6828ee1` ab, das feste Limit von 1.100 MB war erreicht. [tools/build.mjs](../../tools/build.mjs) schreibt jetzt nur ASCII in das Skript, damit Node nicht jede Kopie der 34 MB doppelt so breit ablegt, und gibt größeren Maschinen mehr Speicher. Auf der 2-GB-Maschine bleiben mindestens 133 statt 65 MB frei.

## Messung

Radeon Pro VII, 1280 × 720, Stufe „Hoch“, 1K-Texturen, Zeitstempel der Karte (`kosten.mjs`, 40 Bilder je Stelle). Millisekunden je Bild:

| Stelle | vorher (`fb626cb`) | nachher (`6828ee1`) |
|---|---:|---:|
| Boonta-Kessel, Stützstelle 734 (11 %) | 33,5 | 35,2 |
| Boonta-Kessel, Stützstelle 5400 (81 %) | 34,2 | 38,0 |

Also 5 bis 11 % mehr. In der ersten Fassung waren es 37,8 und 40,5 ms, seitdem liest jede Wandstelle nur noch eine Ebene. Mos-Espa lag an Stützstelle 1700 mit 26,6 und 26,3 ms gleichauf, gemessen vor dem Tragwerk der Hochbahn. Je Stelle ein Durchgang, der Rechner war dabei mit anderen Aufgaben belegt.

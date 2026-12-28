# Tatooine neu: Schluchtlandschaft

28.12.2026, Schritt 2KR. [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · [früherer Weltsatz](2026-12-27-tatooine.md)

**Auftrag:** Die drei Wüstenstrecken wirkten gezeichnet, zu flach und einander zu ähnlich. Gewünscht war ein Remake mit echter Canyon-Landschaft. **Das Go des Auftraggebers steht aus**, erst danach folgen die übrigen Welten.

## Ergebnis

1. **Echte Schluchten statt flacher Ebene.** Das Land ist ein Plateau, in das jede Strecke eingeschnitten ist. Die Wände sind im Mittel 61 bis 64 m hoch, vorher wenige Meter.
2. **Drei Charaktere.** Boonta-Kessel: goldener Sandstein, breite Flussschlucht mit Terrassen und Salzbecken. Arena: heller Kalk, Straße auf einer Felsleiste über dem Abgrund. Dünenpass: roter Fels, enge Klammen, unten Dünen.
3. **Kein Bauteil doppelt.** Wrackriegel (Frachterheck klemmt quer über der Piste), Schattenmarkt (geflickte Sonnensegel zwischen den Wänden), Klammräder (senkrechte Windrotoren im Fels). Auch Starttor und Tunnelauskleidung gibt es je Strecke nur einmal.
4. **Ränder aus Land statt Steinreihen.** Wo die Wand nah steht, ist sie die Grenze, sonst Bänke, Sand und Geröll.

![Je Strecke zwei Zeilen: vorher, darunter nachher, dieselben Stellen. Radeon Pro VII, mittags](2026-12-28-tatooine-remake/vorher_nachher.jpg)

## Wie es gebaut ist

| Teil | Datei |
|---|---|
| Schluchtplan je Strecke und Seite (`PLANS`), feines Wandnetz (`canyonWalls`) | `src/game/canyon.ts` |
| Plateau und Schnitt im Gelände, Freiflächen vor und auf der Wand (`onWall`) | `src/game/terrain.ts` |
| Naher Rand der Piste | `src/game/landRim.ts` |
| Siedlungen, Wahrzeichen (`hangers`), Auskleidungen | `src/game/courses/tatooine.ts` |
| 29 Bauteile, in Blender erzeugt | `tools/blender/tatooine.py`, `src/assets/kits/tatooine.json` |
| Gesteins- und Bodenfarben je Strecke (`COURSE_TONES`) | `src/game/surfaces.ts` |

**Geändert an der Fahrphysik:** Arena und Dünenpass sind rund ein Drittel schmaler als vorher (halbe Breite im Entwurf 26 auf 17, vor dem Stollen der Arena 22). Der Boonta-Kessel behält seine Breite. Verlauf, Höhen, Rampen und Nebenstrecken sind gleich, Wände und Bauten sind reine Optik. Alle Formen und Namen der Bauteile sind eigene Entwürfe.

## Was dabei auffiel

- **Umgeschlagenes Netz:** Beginnt der Abschluss einer Wand vor ihrer zurückgesetzten Oberkante, klaffen von unten Löcher. Krone und Simse folgen jetzt dem Relief der Wand.
- **Zu schnelles Zurückweichen:** Öffnet sich eine Wand um mehr als 45°, steht ihr Netz in Blickrichtung. Der Fuß weicht höchstens 1,9 m je Stützstelle zurück.
- **Schutt unter der Piste:** Bei schmalem Talboden hob der Schuttfuß das Gelände über die Fahrbahn. Der Test `forks` hat es gefunden.
- **Schmalere Piste:** Die Verengung kam aus dem geretteten Zwischenstand und fiel erst im vollständigen Testlauf auf: Sprungweite und Bogen im Boonta-Kessel, Einfahrt in den Stollen, Dünen am Dünenpass. `gates.txt` nennt je Lauf nur den ersten Fehler, die ganze Liste gibt `node tools/ci/parallel.mjs`.
- **Speicher beim Bau:** Mit dem Bausatz brauchte `npm run build` 1.974 von 1.982 MB und brach auf der kleinen Maschine ab. [tools/build.mjs](../../tools/build.mjs) lässt esbuild früher aufräumen, jetzt 1.753 MB.
- **Einzelnetze:** 339 Wandstücke kosteten am Start 17 ms je Bild, weil jedes in Vorpass, Hauptbild und allen Schattenstufen gezeichnet wird. Jetzt ein Netz je 300 m.

## Messung

Radeon Pro VII, 1280 × 720, Ultra-Texturen, erste von zwei Runden (in der zweiten lief Fremdlast mit). Millisekunden je Bild im Boonta-Kessel:

| Stelle | vorher | nachher |
|---|---:|---:|
| Start | 45,4 | 55,6 |
| 11 % der Runde | 41,8 | 51,1 |
| 36 % | 35,9 | 41,8 |
| 49 % | 44,2 | 54,1 |
| 82 % | 52,2 | 56,7 |

Also 9 bis 22 % mehr. Gemessen mit der schmaleren Piste im Boonta-Kessel, danach ist nur die Breite zurückgestellt worden. Der Vergleichsstand ist `3057374`, er enthält auch die neuen Bauten des Vorgängers noch nicht. Weitere Einsparungen gehören in 4B (Fernstufen der Wände).

## Abnahme

- Neuer Modultest `canyons`: Gelände bleibt unter der Piste, kein Wandpunkt steht auf einer Fahrbahn, mindestens 60 % jeder Strecke liegen zwischen Wänden, drei verschiedene Farbsätze.
- Bildproben an 47 Stellen aus Fahrersicht, dazu 18 Bilder des Einführungsflugs.
- Pflichtprüfungen: Ergebnis und Commit stehen in [STATE.md](../../STATE.md).

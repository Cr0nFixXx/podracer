# 3ZC, zweiter Entwurf: Maschinen statt Motive (29.12.2026, Sitzung 19)

**Offen:** dein Urteil in [Issue 32](https://github.com/Cr0nFixXx/podracer/issues/32). Bei Go folgen die übrigen 22 Racer in Blöcken von vier.

## Anlass

Der erste Entwurf der vier Muster wurde abgelehnt: „Die Pods sehen nun aus wie Karikaturen.“ Die Ursache waren fünf Dinge: Formen, die den Namen nachzeichneten (Hörner, Schneckenhaus, Schnabel, Spirale), Spielzeugfarben, zu grobe Teile, gedrungene Verhältnisse und zu saubere Oberflächen.

Das Beispielbild im Issue diente als Maß für Realismus, Detailtiefe und Alterung. Die vier Bauarten sind eigene Entwürfe.

![Links erster Entwurf, rechts zweiter](2026-12-29-maschinen-statt-motive/vorher-nachher.jpg)

## Die vier Maschinen

| Racer | Was es für eine Maschine ist | Bremsklappen | Lenkung |
|---|---|---|---|
| **Widder W-3** | Offener Zehnzylinder. Zwei Turbolader zwischen den Bänken, darunter ein verrippter Luftsammler mit einem Rohr je Zylinder, vorn ein geschweißter Rohrkäfig | Zwei Seitenschilde, eine Nackenplatte | Zwei Lenkklappen, zwei Ruder, dazu arbeitende Kipphebel |
| **Nautil IX** | Radialverdichter hinter einem Drahtkorb. Neun Krümmer führen in neun frei hängende Brennkammern | Drei Deckel über den Lücken: Rundlöcher, Langlöcher, Kiemen. Sie öffnen nacheinander | Zwei Lenkklappen, drei Ruder |
| **Kestrel VX-9** | Strahltriebwerk mit Stoßkegel in einem kantigen, dünnen Ring. In der Mitte liegen drei Turbinenstufen zwischen sechs Trägern frei | Sechs gelochte Federbleche, das mittlere zuerst | Zwei Trimmflügel, zwei Ruder |
| **Helix Q-7** | Gitterträger aus vier Holmen und sechs Spanten mit fünf offenen Rädern, vier davon mit Spulenring | Sechs geschlitzte Blätter über den Diagonalen, als Welle | Vier Ruder im Kreuz |

![Bremsklappen offen](2026-12-29-maschinen-statt-motive/klappen.jpg)

Von links: Ruhe, halbe Bremse, volle Bremse, links lenken, rechts lenken.

![Bewegung](2026-12-29-maschinen-statt-motive/bewegung.jpg)

## Oberfläche, Leinen, Binder

- **Arbeitslack:** matt, in Platten abgeplatzt bis auf rostiges Blech. Metall trägt Schmutz nach Lage, Kanten sind blank.
- **Leinen:** Gebrauchsfarben statt bunter Streifen, unter Last fast gerade.
- **Energie-Binder:** Kern und Stränge haarfein statt armdick.

![Nahansicht](2026-12-29-maschinen-statt-motive/nah.jpg)

![Im Rennen](2026-12-29-maschinen-statt-motive/rennen.jpg)

## Gefunden und behoben

1. **Heller Schleier über dem ganzen Motor**, schon im ersten Entwurf: Der Bewegungsschleier hielt alle Räder einer Welle für eines und spannte einen Kegel vom ersten zum letzten. Jedes Rad hat jetzt seine eigene Scheibe, ein Test wacht darüber.
2. **Lack blieb glatt:** `podParts.ts` überschrieb ihn am Ende für jedes Triebwerk. Auch dafür gibt es einen Test.
3. **Splitter an gebohrten Löchern** kippten beim Runden um. Der Packer entfernt sie.

## Unverändert

Fahrwerte, Kollisionsformen, IDs, Reihenfolge und die drei Farben je Racer. Die Gondeln haben ein neues Heck, ihr Rumpf ist geblieben.

## Grenzen

- Auf „Extrem“ haben die Teile dasselbe Modell wie auf „Ultra“.
- Alle Räder eines Triebwerks drehen in dieselbe Richtung, sie sind ein Mesh.
- Für 22 weitere Racer reicht der Platz in der Einzeldatei nicht, die Lösung liegt bei Agent 9E ([Issue 36](https://github.com/Cr0nFixXx/podracer/issues/36)).

## Prüfungen

| Was | Ergebnis |
|---|---|
| Pflichtprüfung `f0629b1` | alle fünf grün, 583 Modultests |
| Audit der vier Racer | 4 von 4. Spieler auf „Hoch“ 56.246 bis 68.466 Dreiecke (Grenze 70.000), auf „Ultra“ 324.804 bis 382.020 |
| Rennen auf `boonta`, WebGPU | 8 Bilder, keine Meldung |
| WebGL2 | alle vier wie auf WebGPU |
| Absturz aus drei Richtungen | 12 von 12 |
| Bildrate mit dem Nautil, „Hoch“, 20 s | neu 43,21 und 44,14 ms, alt 43,40 und 43,41 ms je Bild, gleicher Zielpunkt: kein messbarer Verlust |
| Einzeldatei-Build unter Node 20 | 2 von 2, 29,3 MB (vorher 30,3 MB) |

# Ando Prime: feiner Pulverschnee, eigene Weiser, zwei Gabelungen

29.12.2026, Schritte 2LT, 2LV, 2LZA, 2LZB und 2KZE, Sitzung 45 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Auftrag: Issue #37 mit Nachtrag. Davor: [Hochgebirge](2026-12-29-ando-prime-hochgebirge.md).

## Pulverschnee (2LZA)

![Links vorher, rechts nachher. Reihe 1 und 2 Frostspalt-Ring, 3 und 4 Heulerschlucht, mit gefahrener Spur](2026-12-29-ando-prime-feinschliff/schnee.jpg)

Der Nachtrag „Pulverschnee sieht noch zu grob aus“ stand in keinem Schritt und war deshalb liegen geblieben.

| Was man sah | Ursache | Jetzt |
|---|---|---|
| Dreieckige Zacken in den Spurwänden | Netz mit 1-m-Zellen, direkt gezeichnet | Bis zu drei Punkte je Meter und Richtung, Höhen über eine B-Spline, Kante mit Bruch |
| Verschmierte Beulen | Feinste Struktur 1,7 m groß | Körnung von 5 cm bis wenige Millimeter, in drei Weiten gelesen |
| Blaue Flecken auf der Piste | `deposits` färbte Schnee wie Schlick | Eigenes Material `freshSnow`, dasselbe auf Pulverfeld und Piste |
| Dunkle Punkte | Schatten eines Bildes, das unter dem Schnee liegt | Parallaxe für Schnee aus |

Flugverhalten und Spurtiefe sind unverändert: `snowField.ts` wurde nicht angefasst.

## Eigene Weiser statt schwarzer Tafeln (2LV)

![Oben die Teile aus Blender, darunter Tag und Nacht aus Fahrersicht](2026-12-29-ando-prime-feinschliff/weiser.jpg)

- **Frostspalt-Ring:** fünf geneigte Schiefertafeln mit Leuchtwinkeln und Heizrohren, 19.700 Dreiecke.
- **Heulerschlucht:** eine Schwinge aus sechs Hornrippen mit Segeltuch, 16.000 Dreiecke.
- Sie stehen an Kurven und an Gabelungen. Auf Seen stehen sie auf dem Eis.
- Die Werbetore aus Fachwerk sind auf beiden Strecken weg.

## Gletscherwände und Seilkabine (2LZB)

![Links vorher, rechts nachher: Wand am Frostspalt-Ring](2026-12-29-ando-prime-feinschliff/gletscher.jpg)

- **Wände:** Bruchflächen in zwei Größen, waagerechte Jahresschichten und wenige lange Spalten. Vorher standen Höhenlinien aus Rauschen für Risse und wirkten wie aufgemalt.
- **Kabine am Seil:** Am Frostspalt-Ring hing noch ein alter Erzählort, der wie eine Gondel aussah. Dort hängt jetzt eine Fahnenleine.

## Zwei Gabelungen in der Heulerschlucht (2LT)

![Neue Wege aus Fahrersicht](2026-12-29-ando-prime-feinschliff/gabelungen.jpg)

| Ort | Wege | Neu | Kürzer als die Bahn | Vorsprung eines Gegners |
|---|---|---|---|---|
| Hinter dem Eissee, 950 bis 2350 | 3 | zwei Brücken | je 14 % | 4,5 und 3,5 s |
| Pulverschneefeld, 5378 bis 6502 | 3 | Schieferschlucht, dazu der alte Kristallstollen | 18 % | 4,2 s, Stollen 4,2 s |

Alle neuen Wege sind 17 m zu jeder Seite breit, vorher waren es 13 m. Die alte Hochbahn ist ersetzt.

**Verworfen:** vier Wege am Pulverschneefeld. Die Brücke dafür war nur 4 % kürzer als die Bahn, die Regel verlangt 8 %. `gabeln.ts` kennt jetzt `ratio=`, damit solche Wege gar nicht erst vorgeschlagen werden.

## Dazu: Dünen der Mos-Espa-Arena (2KZE)

![Links vorher, rechts nachher](2026-12-29-ando-prime-feinschliff/duenen.jpg)

Der Schritt war offen, weil niemand die Rippel aus der Nähe gesehen hatte. Aus Cockpithöhe sah die Fahrbahn wie Fell aus: Büschel von einem halben Meter, durch den flachen Blick gestreckt. Jetzt liegt dort derselbe Rippelsand wie auf den Dünen daneben (`dunePan`), mit Korn von wenigen Millimetern. Er gilt auch für den Dünenpass, Farben je Strecke.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md). Vier neue Modultests, einer berichtigt (er verlangte noch die entfernte Eiszunge).
- **Gesehen, GPU-Sandbox, Ultra:** acht Schneeblicke vorher und nachher, neun Blicke auf die neuen Wege, zwölf auf die Weiser, davon sechs bei Nacht, vier auf die Gletscherwände.
- **Ebenfalls gesehen:** WebGL2 mit sechs Blicken (gleiches Bild), Schneesturm und Gabelungen bei Nacht, vier Blicke auf die Dünen.
- **Nicht gesehen:** Dünenpass mit dem neuen Sand, Morgen und Abend.
- **Nicht gemessen:** Bild- und Ladezeit. Die Schneedecke hat in Ultra neunmal so viele Punkte. Gehört in 4B.

## Offen

- **Klammen am Frostspalt-Ring:** Fünf Stellen mit hohen Wänden dicht an der Bahn. Das Eis ist neu, die Form der Wände ist geblieben.
- **Kristallstollen:** weiter 13 m zu jeder Seite.

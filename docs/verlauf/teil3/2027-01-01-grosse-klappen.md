# 3ZZE: Große, eigene Klappen, mehr Karosserie, mehr Innenleben

**Anlass:** Urteil des Auftraggebers in [Issue 53](https://github.com/Cr0nFixXx/podracer/issues/53) (01.01.2027, 02:20): mehr Innenleben, Karosserieteile zu klein, Zusatzteile für nackte Pods wie den Nautil, Klappen zu klein und einander zu ähnlich. Alle Teile sind eigene Entwürfe.

## Klappen

![Klappen, je Paar links vorher, rechts jetzt](2027-01-01-grosse-klappen/klappen.jpg)

| Pod | Idee | Breite vorher | Breite jetzt |
|---|---|---:|---:|
| Nautil | Haube über zwei Brennkammern, innen Kupferreflektor | 70 bis 77 cm | 127 bis 134 cm |
| Boreas | eine Tür je Flanke mit Kühler auf der Innenseite, statt zwei schmaler Klappen | 62 und 66 cm | 126 cm |
| Helix | Blatt, schräg wie die Kühlleitung, Kühlschlange auf dem Rücken | 70 cm | 97 cm |
| Aurora | Schwinge aus zwei Teilen, Luft strömt durch den Spalt | 54 cm | 78 cm |
| Kestrel | drei gestufte Panzerschuppen, die mittlere Klappe liegt obenauf | 48 cm | 67 und 72 cm |
| Starling | breitere Federn, die mittlere liegt obenauf | 47 cm | 60 cm |
| Stiletto | Keil mit Zähnen an der freien Seite | 46 cm | 55 und 57 cm |

Widder, Gabbro, Cicada, Ironclad und Cinder behalten ihre Klappen. Sie waren schon 96 bis 116 cm breit und unterscheiden sich.

## Karosserie

![Ab Werk, je Paar links vorher, rechts jetzt](2027-01-01-grosse-klappen/bleche.jpg)

Mehr Blech ab Werk tragen Nautil, Helix, Kestrel, Widder, Gabbro und Ironclad. Dazu gibt es im Hangar unter „Teile“ die neue Wahl **„Vollverkleidung“**:

| Pod | Steckplatz | Zusatzbleche |
|---|---|---:|
| Nautil | Bug, Rumpf, Heck | 6 |
| Widder | Rumpf | 4 |
| Cinder | Heck | 4 |
| Helix | Rumpf | 2 |
| Kestrel | Rumpf | 1 |

![Vollverkleidung: Helix, Kestrel, Widder, Cinder, Nautil, dazu Starling nackt](2027-01-01-grosse-klappen/voll.jpg)

Die Zusatzbleche zerkratzen, verbeulen und fliegen ab wie alle anderen.

## Innenleben

Alle zwölf umgebauten Pods tragen ein neues Teil `<name>_innen`: Kraftstoffpumpen mit Filter, Druckflaschen, Zündspulen mit Kerzen, Stellzylinder, Steuergeräte und Leitungen dazwischen. 2.300 bis 32.400 Dreiecke je Triebwerk auf „Ultra“. Auf „Hoch“ nur dort, wo Dreiecke frei sind: Boreas, Stiletto, Starling und Cicada.

## Kosten

- Kein Zeichenaufruf mehr, der Boreas braucht vier weniger.
- Dreiecke des Spielers: „Hoch“ 0 bis 18 % mehr (am meisten Starling, 75.584 auf 89.192), „Ultra“ 2 bis 20 % mehr (am meisten Stiletto, 356.730 auf 429.738).
- Grenzen für Racer mit eigener Bauart angehoben: 96.000 statt 92.000 Dreiecke auf „Hoch“, 650.000 statt 600.000 auf „Ultra“. Höchster Stand auf „Hoch“ ist der Ironclad mit 93.986, auf „Ultra“ mit allen Anbauteilen liegen alle unter 650.000.
- `triebwerk.json` wächst von 9,2 auf 11,4 MB.
- Kollisionsformen und Fahrwerte sind unverändert, die gemessenen Hüllen neu.

## Geprüft

- Vier neue Modultests (`Große Klappen`, `Vollverkleidung`, `Innenleben`, `Rennlampen`), vier erweitert (`Zellen`, `Anbauten`, `Karosserie`, `Eigene Bauart`).
- Audit der zwölf Racer, Suche nach losen Teilen auf „Hoch“ und „Ultra“, Prüfhalle auf WebGPU und WebGL2, Hangar im gebauten Spiel ohne Meldung.
- `gates.sh` für `8a98945`: bestanden, 634 Modultests. Davor fiel `3d8aa13` durch: Die Rückenplatte des Widders schwebte 6 cm über dem Triebwerk, seitdem stehen alle Zusatzbleche auf Füßen.

## Was du wissen solltest

- **Die Bildrate ist nicht gemessen.** Die Testkarte ist geteilt.
- Am Stiletto wuchsen die Klappen nur um 9 bis 11 cm. Sein Rumpf ist 1,2 m breit, mehr passt zwischen Flanke und Rücken nicht.
- Die übrigen 14 Pods haben noch ihre alten Klappen. Sie kommen mit ihrem Umbau.

## Nachtrag aus Sitzung 36: Bildrate auf „Hoch“

Derselbe Messlauf auf `boonta` mit sieben Gegnern, 1280 × 720, Radeon Pro VII, abwechselnd alt (`6cacf66`) und neu (`8a98945`), derselbe Zielpunkt. Die Karte ist mit anderen Agenten geteilt.

| Lauf | Fremdlast | Bildzeit | Zeichnen (CPU) | Pods (CPU) | Hauptbild (GPU) |
|---|---:|---:|---:|---:|---:|
| alt | 9 | 31,8 ms | 25,6 ms | 0,93 ms | 21,4 ms |
| neu | 33 | 36,3 ms | 26,2 ms | 0,94 ms | 21,6 ms |
| alt | 32 | 53,2 ms | 28,0 ms | 1,01 ms | 24,1 ms |
| neu | 11 | 36,4 ms | 29,2 ms | 1,03 ms | 23,0 ms |

**Ergebnis:** Kein Rückschritt nachweisbar. Der alte Stand schwankt mit der Fremdlast zwischen 31,8 und 53,2 ms, das ist weit mehr als jeder Unterschied zwischen den Ständen. Die Pods selbst kosten den Prozessor gleich viel. „Ultra“ ist nicht gemessen, andere belegten bis zu 8,8 GB Grafikspeicher.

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
- Grenzen für Racer mit eigener Bauart angehoben: 96.000 statt 92.000 Dreiecke auf „Hoch“, 650.000 statt 600.000 auf „Ultra“. Höchster Stand ist der Ironclad mit 93.986 und der Helix mit rund 646.000 mit allen Anbauteilen.
- `triebwerk.json` wächst von 9,2 auf 11,4 MB.
- Kollisionsformen und Fahrwerte sind unverändert, die gemessenen Hüllen neu.

## Was du wissen solltest

- **Die Bildrate ist nicht gemessen.** Die Testkarte ist geteilt.
- Am Stiletto wuchsen die Klappen nur um 9 bis 11 cm. Sein Rumpf ist 1,2 m breit, mehr passt zwischen Flanke und Rücken nicht.
- Die übrigen 14 Pods haben noch ihre alten Klappen. Sie kommen mit ihrem Umbau.

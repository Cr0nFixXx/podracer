# Austauschbare Klappen neu entworfen (3ZZN, 01.01.2027)

Rückmeldung des Auftraggebers in Issue 53 (01.01., 17:09): „sehr gut bin nur noch nicht mit den klappen zufrieden. die austauschbaren klappen sehen noch nicht gut aus, besonders Siebblech und Lamellen.“

**Je Paar links vorher, rechts jetzt.** Erst Siebblech und Wabengitter, dann Lamellen und Pfeillamellen. Zeilen: Nautil, Vanta, Quartett, Starling

![Vergleich](2027-01-01-tauschklappen/vergleich.jpg)

## Was nicht stimmte

| Fehler | Ursache |
|---|---|
| Siebblech sah aus wie eine Küchenreibe | helle Platte mit lauter gleichen runden Löchern, innen nur ein Leitergerüst |
| Lamellen wirkten wie gestreifte Wülste | dicke Flügelprofile, abwechselnd in zwei Farben |
| Löcher zu Eiern gezogen | eine Vorlage von 0,9 × 1,8 m für alle. Die Werksklappen sind aber 0,35- bis 5,1-mal so lang wie breit |

## Jetzt

1. **Wabengitter:** lackierter Rahmen mit pfeilförmigen Fenstern, dahinter ein dunkler Wabenkern. Jeder Steg hat einen Grat und zwei Flanken, die Waben werden zur Mitte hin größer. Von hinten ist die ganze Klappe ein Gitter mit Kühlleitung und gebohrten Stegen.
2. **Pfeillamellen:** wenige, breite, dünne Bleche, in der Mitte gepfeilt und schräg gestellt. Die letzten beiden tragen die Zweitfarbe. Innen drehen sie zwei Schubstangen mit Kurbeln.
3. **Krallen:** hohl geschliffene Sichelklingen mit Mittelgrat und Schneiden aus Stahl, deren Spitzen zueinander ziehen.

![Krallen, links vorher, rechts jetzt](2027-01-01-tauschklappen/krallen.jpg)

Im Rennen sieht man offene Klappen von hinten, deshalb ist die Innenseite genauso ausgearbeitet:

![Innenseite am Nautil](2027-01-01-tauschklappen/innen.jpg)

**Vier Zuschnitte je Bauart** (`breit`, `kurz`, `mitte`, `lang`). `cutFor` in [podTrim.ts](../../../src/game/podTrim.ts) nimmt für jede Klappe den, dessen Verhältnis am nächsten liegt. Modelliert in [klappen.py](../../../src/assets/pods/blender/klappen.py), alles eigene Entwürfe.

## Geprüft

- Test `Klappen: one from the shelf`: Ränder, Höhe, Länge und umgestülpte Dreiecke aller drei Bauarten an allen 26 Racern, links und rechts.
- Pod-Audit aller 26 Racer.
- Bilder auf „Hoch“ und „Ultra“, von außen und von hinten.

**Kosten:** höchstens 143.520 Dreiecke für alle Klappen eines Pods auf „Ultra“ (Voltspire mit 16 Klappen, Wabengitter), vorher 65.728. Die Grenze im Test liegt bei 160.000. Auf „Hoch“ 812 bis 2.350 Dreiecke je Klappe.

## Falle

Bohrungen in dünnen Stegen nicht per Boolescher Operation schneiden. Das Blech zerfällt in lange Splitter, und die stülpen sich um, sobald die Klappe auf einen runden Rumpf gelegt wird. `holm_` legt deshalb einen Ring aus Vierecken um jede Bohrung.

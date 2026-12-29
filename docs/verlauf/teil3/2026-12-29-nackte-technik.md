# 3ZC, vierter Entwurf: nackte Technik vor geschlossenem Kern (29.12.2026, Sitzung 21)

**Offen:** dein Urteil in [Issue 32](https://github.com/Cr0nFixXx/podracer/issues/32). Bei Go folgen die übrigen 22 Racer in Blöcken von vier, die Planung steht unten.

## Anlass

| Dein Urteil zum dritten Entwurf | Was jetzt anders ist |
|---|---|
| „Der letzte Entwurf der Nautil mit den offenen Rohren war besser“ | Die neun Rohre sind zurück, dazu Bleche in den Farben des Racers und ein dichter Kern dahinter |
| „Im Inneren nur aus Rädern, das sieht nicht gut aus“ | Statt 5 bis 10 Schaufelrädern je Triebwerk noch 2: der Fan und eine offene Reihe dahinter |
| „Teils nackte Strukturen, ohne Durchsichtigkeit“ | Jeder Racer hat eine eigene Maschine, davor nackte Teile, dahinter ein geschlossener Kern |
| „Mehrere Auslässe, unterschiedlich je Pod“ | Widder drei, Nautil einer und neun kleine, Helix einer und vier kleine, Kestrel ein langer |
| „Mehr am alten Ausgangs-Pod“ | Mehr lackierte Bleche, die Helix trägt wieder ihre gewundenen Streifen |

Alle vier sind eigene Entwürfe. Vorbild ist der Aufbau echter Strahltriebwerke, nicht ein bestimmter Filmpod.

![Links dritter Entwurf, rechts vierter](2026-12-29-nackte-technik/vorher-nachher.jpg)

## Die vier Maschinen

| Racer | Was offen liegt | Auslässe |
|---|---|---|
| **Widder W-3** | Druckgehäuse mit zwei Stellringen, dahinter drei dicke Brennerrohre mit Faltenbälgen, Kraftstoffringen und Lochreihen. Tanks, Pumpen und Leitungen liegen in den Tälern dazwischen | drei gleiche, hinter jedem Brennerrohr einer |
| **Nautil IX** | neun Krümmer und neun Brennkammern hängen frei um einen heißen Kern, jede dritte ist lackiert | ein großer im Kranz von neun kleinen |
| **Kestrel VX-9** | vier Luftkanäle treten aus der offenen Schulter und führen außen am gerippten Kern vorbei, dahinter liegt der bauchige Brenner frei. Das hintere Feld der Verkleidung ist an beiden Flanken weg, die Federbleche sind ein Drittel kürzer | ein langer Nachbrenner |
| **Helix Q-7** | geschlossenes Rohr mit drei Bündeln Kühlleitung, zwei Spulenstufen aus Kupfer. Bleche und Leitungen winden sich mit derselben Steigung | ein schmaler, vier kleine in den Diagonalen |

![Mitte, links vorher, rechts nachher](2026-12-29-nackte-technik/mitte.jpg)

![Düsen, links vorher, rechts nachher](2026-12-29-nackte-technik/duesen.jpg)

Klappen, Lenkklappen und Ruder arbeiten wie zuvor. Von links: Ruhe, halbe Bremse, volle Bremse, links lenken, rechts lenken.

![Bewegung](2026-12-29-nackte-technik/bewegung.jpg)

## Im Rennen, volle Bremse

![Rennen](2026-12-29-nackte-technik/rennen.jpg)

## Gemessen: Wie viel sieht man hindurch?

520 Sehstrahlen quer durch die Mitte, „Hoch“ und „Ultra“. Ein Test hält die Grenze bei 15 % und lässt höchstens drei Räder zu.

| Racer | dritter Entwurf | vierter, Hoch | vierter, Ultra |
|---|---|---|---|
| Widder | 2 % | 0 % | 0 % |
| Nautil | 4 bis 8 % | 1,3 % | 1,0 % |
| Kestrel | 7 bis 11 % | 0,8 % | 0,8 % |
| Helix | 8 bis 12 % | 0 % | 0 % |

## Gefunden und behoben

1. **Eine Flamme für drei Düsen:** Der Strahl kam beim Widder aus der Mitte zwischen den Auslässen. Jetzt steht hinter jedem Auslass eine eigene Flamme, beim Spieler und bei Gegnern (`splitFlame`, `SplitJet`). Beim Spieler bleibt es ein Zeichenaufruf: Der Shader dreht jeden Punkt in den Sektor der nächsten Düse.
2. **Kufe des Widders hing in der Luft:** Ihre Streben endeten unter dem alten Rahmen. Sie reichen jetzt bis an die Brennerrohre.
3. **Datenmenge:** Der erste Stand war mit 1.983 KB zu groß für den Einzeldatei-Build. Brennerrohr und Brennkammer stehen jetzt je einmal in der Datei, das Spiel setzt sie drei- und neunmal ein. Damit sind es 1.757 KB.
4. **Kestrel änderte sich zu wenig:** Im ersten Stand verdeckte die Schulter noch die halbe Länge. Deshalb das offene Feld.
5. **Düsentest maß am falschen Ort:** Er prüfte jede Klappe gegen die Mitte des Triebwerks. Bei drei Düsen hat jede ihre eigene Achse.

## Planung für die übrigen 22

Je Racer eine eigene Maschine aus seiner Aufgabe. Farben, Umriss, Triebwerkszahl und Fahrwerte bleiben.

| Block | Racer | Was offen liegt | Auslässe |
|---|---|---|---|
| A | Cinder CX-32 | gestufte Hochdruckwelle, offene Stellzylinder ringsum | ein Lamellenkranz |
| A | Aurora XR-7 | Mantelstrom-Triebwerk: Kern in einem halb offenen Luftkanal | zwei ineinander |
| A | Gabbro TB-4 | Getriebeblock mit Planetenstufen hinter dem Bohrkopf | sechs auf einer Platte |
| A | Ironclad M-4 | gegossene Druckkessel mit Zugankern, Platten nur vorn | zwei übereinander |
| B | Boreas B-8 | Kühlschleifen über dem Kern, außen Rippenkühler | breiter Schlitzrost |
| B | Stiletto N-2 | nackte Nadelwelle, zwei Seitenkanäle | einer mit Dorn |
| B | Starling F-2 | geteilter Kern mit Klappengestänge auf dem Rücken | zwei auseinander |
| B | Cicada C-5 | vier Ölbeine tragen einen kurzen Kern | einer mit vier Krallen |
| C | Sextant S-6 | sechs kurze Gasgeneratoren mit gemeinsamer Sammelleitung | je einer |
| C | Quartett V-4 | lange Resonanzrohre mit Ventilen | vier Trichter |
| C | Tarn Cyclone | Riesenrotor, dahinter offenes Umlenkgetriebe | drei Ringe |
| C | Lyss Halo-9 | schlanker Kern, Speichenlager im Ringflügel | einer im Ring |
| D | Dorn Manta | flache Brennkammern nebeneinander | breiter Schlitz |
| D | Quill Voltspire | Plasmakammer hinter Isolatoren und Stromschienen | Käfig aus Stäben |
| D | Vanta Rift | geteilter Kern, dazwischen Magnetjoche | gezackter Spalt |
| D | Vesper K-6 | zwei Feldspulen auf einem Joch | Stern mit fünf Falten |
| E | CODEX-01 | zwei Verdichter auf gemeinsamem Rahmen, Leitungsbaum | Wabenrost |
| E | Bastion R-4 | zwei Schächte nebeneinander, Ventilblöcke außen | Tor mit zwei Flügeln |
| E | GPT-01 | Kryotanks um den Kern, Kupferkühler | einer, weit |
| E | Silex V3 | drei Induktionsschienen mit Klammern | drei Klingen |
| F | VORTEX-09 | Zuleitungen in Bündeln um einen kurzen Kern | gedrehte Schaufeln |
| F | Khepra S6 | Panzerschalen, darunter offene Pumpen | zwei Halbschalen |

## Grenzen

- Die Gondeln sind unverändert.
- Auf „Extrem“ haben die Blender-Teile dasselbe Modell wie auf „Ultra“.
- Die kleinen Auslässe von Nautil und Helix glühen, haben aber keine eigene Flamme.
- Der Einzeldatei-Build steht genau auf seiner Speichergrenze, 13 KB mehr Bilder ließen ihn abbrechen. Für weitere Racer reicht der Platz nicht. Die Lösung von Agent 9E (`2619f38`, [Issue 36](https://github.com/Cr0nFixXx/podracer/issues/36)) kommt mit dem nächsten Merge und muss vor Block A drin sein.

## Prüfungen

Ergebnisse mit Uhrzeit und Commit stehen in [STATE.PART3.md](../../../STATE.PART3.md).

| Was | Ergebnis |
|---|---|
| Audit aller 26 Racer | 26 von 26. Die vier: „Hoch“ 65.006 bis 69.534 Dreiecke (Grenze 70.000), „Ultra“ 368.004 bis 414.108 (Grenze 520.000) |
| WebGL2 und „Hoch“ | alle vier wie WebGPU auf „Ultra“ |
| Gegner nah, auf „Hoch“ und fern | drei Flammen beim Widder, die Fernstufe übernimmt die neuen Formen von selbst |
| Pflichtprüfung `f59203f` | alle fünf grün, 589 Modultests |
| Rennen auf `boonta`, WebGPU | 8 Bilder, keine Meldung |
| Absturz aus drei Richtungen | 12 von 12 |
| Bildrate mit dem Nautil, „Hoch“, 20 s | neu 44,33 und 43,79 ms, alt 45,08 und 44,41 ms je Bild, gleicher Zielpunkt: kein Verlust |
| Einzeldatei-Build unter Node 20 mit 2 GB | läuft, 29,5 MB |

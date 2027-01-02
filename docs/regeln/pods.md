# Racer: Aufbau, Teile und Schaden

Stand 30.12.2026. Pfade ohne Ordner liegen in [src/game](../../src/game/). [Begriffe](../../CONTEXT.md) · [Design](../../DESIGN.md) · [ältere Konstruktionsnotizen](../verlauf/archiv/handbuch/regeln/pods.md)

## Einen Racer ergänzen

1. **Identität:** `PILOTS` und `PODS` in [data.ts](../../src/game/data.ts) ergänzen, bestehende IDs, Reihenfolge und Werte bewahren. Ein Racer hat einen eigenen Piloten, ein Layout und ein Schadensmodell. Profile beider Spieler und Netzplätze müssen die ID verstehen.
2. **Geometrie:** `podLayouts.ts` legt Motorpositionen, Cockpit, Binderpaare und zusätzliche Kollisionskreise fest. Ein eigener Triebwerkstyp braucht Geometrie und passende Ausdehnung. Den gleichen Aufbau in `podCockpits.ts`, `podEngines.ts` und der Fernsilhouette in `podAssembly.ts` berücksichtigen. Keine Nummerntafeln.
3. **Bewegung:** Haltepunkte für Einlass, Motorkabel, Binder und Auslass im Modell definieren. `podFlaps.ts`, `podNozzles.ts`, `lights.ts`, `podMaterials.ts` und `soundDesign.ts` mit der Konstruktion abstimmen. Öffnungen nicht mit Bauteilen verdecken.
4. **Schaden:** Die IDs der Bruchteile an der Geometrie und in `podDamage.ts` müssen übereinstimmen. Werk, montierte Teile und beschädigte Modelle aus Spieler- und Gegnersicht prüfen.
5. **Abnahme:** Modellwerte, Kollisionsform und Hülle bewusst übernehmen. Das Werksbild mit `factoryFrame(id)` aus dem [Lineup-Harness](../../tools/harness/lineup.ts) erzeugen, als AVIF (Qualität 64, 4:4:4) unter `src/assets/lineup/<id>.avif` ablegen und gegen die Live-Ansicht abgleichen. Beide Spielerprofile, Auswahlgrenzen und alle Detailstufen abdecken.

**Referenz Cinder:** `PODS[25]`, ID `cinder`, Yara Venn (`yra`), [Axialtriebwerk](../../src/game/cinder.ts). Nicht mit `PODS[16]` (`codex`, Sena Ryde) verknüpfen. Beide Verdichter haben je 32 Schaufeln. Die Werksdüse glüht orange, der Werksbinder violett (`#ad67ff`). Eine geänderte Leuchtfarbe muss beim Gegner in Nah- und Fernansicht ankommen. [Regressionsfälle](../../tools/ci/unit.ts): `ONLY='new racers: Cinder' npm run check:unit`.

## Baugruppen und Detailstufen

`assembleHero` und `assembleRival` in [podAssembly.ts](../../src/game/podAssembly.ts) bauen Geometrie ohne Browser und Rendermaterial. `podModel.ts` bindet Meshes, Material und Animation. Die CI verwendet dieselben Baugruppen. Eigene Geometrie entsorgen, geteilte Bestände nicht pro Pod freigeben.

Entwurfsgrenzen für neue Modelle: maximal 4,6 m halbe Breite, tiefster Punkt höchstens 1,9 m unter dem Ursprung, Ringradius maximal 1,85 m. Die Bodengrenze aus der echten Unterkante des Cockpits ableiten, keinen künstlichen Kiel hinzufügen. Eine bestehende Kollisionsform bleibt auch beim Auswechseln sichtbarer Teile verbindlich.

| Bauart | Segmente | Cockpitdetail |
|---|---|---|
| Spieler, Geometrie 1 / 2 / 3 | 20 / 28 / 40 | 1 / 1 / 2 |
| Gegner nah, unterhalb Stufe 3 / auf Stufe 3 | 14 / 28 | 0 / 1 |
| Gegner fern | Vereinfachte Kontur | Teil des Fernmodells |

- Nur Geometrie mit passenden Attributen und Schattenflags zusammenfassen. Fehlgeschlagene Zusammenführungen sind Fehler. `aLiv` enthält auch Markierungen für Pilotengelenke. Nicht vor dem Binden in `pilotMotion.ts` entfernen.
- Bei Gegnern Stahl/Dunkel und Kupfer/Chrom nur innerhalb einer Bank mit gleichen Schattenregeln kombinieren. `aFinish` erhält die Legierung, `PartRange.finish` den Werkstoff des abgerissenen Teils. Pivot und Indexbereiche erhalten.
- Die Montage legt pro Motorpaar die Kopplung fest. Mehrere Bögen desselben Paars können zusammengefasst werden. Für bewegte Enden die vollständigen Banktransformationen verwenden, nicht die gesamte Verbindung um den Ursprung drehen. Die vier Motoren der Quartett V-4 schweben einzeln, ohne Stützstreben.
- **Heck:** Die Hülle der Turbine steht je Racer in `SHROUDS` ([podCellShop.ts](../../src/game/podCellShop.ts)). Neuer Racer: eigene Hülle eintragen, höchstens drei dürfen dieselbe Art mit demselben Material teilen. Nur Materialien verwenden, die am Triebwerk schon vorkommen (`hull`, `steel`, `dark`, `chrome`, `copper`), sonst kostet sie einen Zeichenaufruf. Aurora, Gabbro, Sextant, Ironclad und Quartett liegen auf „Ultra“ mit Tuning-Teilen über 500.000 Dreiecken (Budget seit 3Y 520.000): dort vor jedem Commit das ganze Audit lesen, nicht nur die Zeile des Racers.
- **Düsen (28.12.2026, 3Y):** Welche Düse ein Racer trägt, steht in `POD_NOZZLES` ([podNozzles.ts](../../src/game/podNozzles.ts)), gebaut wird sie in [podNozzleForms.ts](../../src/game/podNozzleForms.ts): 28 Bauarten, dazu der Lamellenkranz für Cinder und GPT-01 und der Schlitz der Manta. **Neue Düsen wie am Kampfjet** (Issue 32): `jet`, `ejector`, `teeth` und `lance` stehen aus flachen Klappen mit Dichtblechen (`flaps`), innen verengt sich die Düse zur Kehle und öffnet wieder (`throat`). Neuer Racer: Bauart nach seiner Idee wählen, höchstens drei dürfen dieselbe tragen. Der Test `Düsen:` vergleicht alle paarweise an der gemessenen Form.
  0. **Mehrere Auslässe** (Issue 32): `battery` stellt `n` gleiche Düsen auf eine Platte, `organ` eine große in einen Kranz von `n` kleinen. Anzahl und Art sollen zum Triebwerk passen: hinter jedem Brenner einer. `battery` meldet seine Auslässe über `userData.jets`, `splitFlame` stellt dann hinter jeden eine Flamme, für Spieler und Gegner.
  1. Alles landet im Düsen-Mesh (`petalMaterial`), nichts kostet einen Zeichenaufruf. Nur Feuerscheiben und Brenner gehen in die festen Teile (`glow`, `burner`).
  2. Innenseiten so wickeln, dass man ihre **Rückseite** sieht (`LINING`, macht `wall` von selbst). Nur dann glühen sie, zur Lippe hin schwächer.
  3. `STIFF` an der Legierung sagt dem Shader: dickes Bauteil. Es kippt nach seinem wirklichen Weg, trägt Ruß und Drehspuren und glüht nur von der Lippe her rot.
  4. Offen bleibt alles unter `hard.nozzle.open`, sonst stößt die Düse an Anbauteile.
- **Leinen (28.12.2026, 3Z):** Woran die Triebwerke ziehen, steht in `LINES` ([podLines.ts](../../src/game/podLines.ts)): acht Arten (Schlauch, Kette, Gelenkstangen, Rippenschlauch, Seil, Flachband, Lichtleitung, Halm) mit zwei Farben je Racer. Weg, Muffen und Bewegung bleiben in `buildFlexCables`.
  1. Alles ist ein Mesh mit einem Material. Farbe und Metall trägt der Eckpunkt (`aCab`), `LIGHT` leuchtet selbst und pulst zum Triebwerk.
  2. Zahl der Glieder, Rippen und Reihen nie aus der Länge berechnen: Einzeln schwebende Triebwerke (`ride`) teilen die Eckpunkte gleichmäßig auf.
  3. Gegner tragen eine einfache Form ohne eigene Farbe (`rivalLine`), ihre Zahl der Eckpunkte steht in `lineSize`.
- **Energie-Binder (28.12.2026, 3ZA):** Der Shader kennt sechs Schichten (Kern, Schleier, Stränge, Ringe, Korona, Funken). Welche ein Racer hat und wie stark, steht in `BINDERS` ([podBinder.ts](../../src/game/podBinder.ts)). Alles bleibt innerhalb von 0,36 m um die Achse. Die Farbe kommt weiter aus der Lackierung.
- Der Spinner dreht mit dem Verdichter. `shaftAdvance` begrenzt den Winkelschritt relativ zur Schaufelzahl. `flapTarget` öffnet die innere Seite beim Lenken, beide Seiten beim Bremsen und legt die Klappen unter Boost an. Nickt der Pod, schließt eine Hälfte ein Stück: unten, wenn die Nase sinkt, oben, wenn sie steigt (`FlapServos.share`, im Shader `flapShare`). Der Versatz öffnet nie weiter als der gemessene Anschlag. Wer `userData.flapAngle` setzt, muss auch `flapTilt` setzen. `nozzleAperture` verengt die Düse bei Last. Die Austrittsgeometrie, das Abgas und die Lichtquelle müssen dieselbe Position verwenden.

## Teile aus Blender

**Modelliert wird in Blender (29.12.2026, Vorgabe des Auftraggebers).** Quelle ist [gondel.py](../../src/assets/pods/blender/gondel.py), Produkt `gondel.json` daneben, Lader [cast.ts](../../src/game/forge/cast.ts). [ADR 0031](../adr/0031-pod-parts-from-blender.md)

```sh
blender -b -P src/assets/pods/blender/gondel.py -- src/assets/pods/blender/gondel.json [--only cinder_heck,cinder_flosse]
```

1. **Neues Teil:** Funktion schreiben, in `PARTS` eintragen, backen, im Entwurf mit `castIn(pb, name, step, matrix)` einsetzen. `castStep(k)` ist `null` unter „Hoch“ und bei fernen Gegnern: Dort muss die einfache Form bleiben.
2. **Raum:** x rechts, y hoch, z nach vorn, Meter. Bei einem Heck liegt die hintere Ebene auf z = 0.
3. **Stern offen lassen:** `k.tail = step !== null` vor `shell` setzen, dann entfällt die Kappe. Der Test `Blender: a stern …` sucht nach Löchern, neue Racer dort eintragen.
4. **Schlüssel:** dieselben wie in `podKit.ts`, dazu `hull2` für Lack in der Zweitfarbe. Nur Schlüssel verwenden, die das Cockpit schon hat, sonst kostet das Teil einen Zeichenaufruf.
5. **Kanten:** Eine Fase wird von selbst blank. Wo auf „Ultra“ keine Fase ist, die Streifen mit `worn` nennen.
6. **Verschattung** wird gegen das ganze Teil gerechnet. Zwei Teile, die ineinander sitzen, gehören deshalb in eine Funktion.
7. Gusseisen heißt `graphite`. `iron` nur für kleine Teile, auf großen Flächen wirkt es wie Beton.
8. Nach jeder Änderung `pod.sh <id>`: Das Teil darf nicht aus der Hülle ragen, auch keine zwei Zentimeter.
9. **Buchten unter Klappen:** x quer, y = Abstand von der Triebwerksachse, z ab Mitte der Bucht, `drum()` zuerst (nimmt nur Licht weg). Einsetzen mit `b.cast(name, b.at(winkel, 0, mitte))`. Frei bleiben 9 cm unter der Haut und die Streifen der Stellzylinder. (Bis Block A trug der Cinder solche Einsätze.)
10. Auf „Hoch“ keinen Werkstoff verwenden, den die Bank dort noch nicht hat (`rubber`): kostet je Triebwerk einen Zeichenaufruf.

### Abgasstrahl und Düse (29.12.2026)

Der Strahl beginnt an der Lippe der Düse, nie an der Flamme dahinter. `markOutlet` ([podEngineKit.ts](../../src/game/podEngineKit.ts)) misst an jeder Düse Abstand, Weite und Neigung der Lippe und wie weit ihre Klappen sich öffnen. `march` ([exhaust.ts](../../src/game/render/exhaust.ts)) rechnet in Metern ab dieser Kante, ab „Hoch“ und bei nahen Gegnern. Vor der Lippe ist der Strahl nur durch die Öffnung zu sehen.

- **Neue Düse:** nichts einzutragen, sie braucht nur eine Innenwand (`LINING`) oder eine Außenhaut aus einem Stück.
- **Neuer Racer oder neue Düsenform:** Zeile in [podJets.ts](../../src/game/podJets.ts) anpassen (Weite, Stoßzellen, Wirbel, Falten, Länge, Weißanteil). Keine zwei Racer mit denselben Werten.
- **Netz nie skalieren:** Länge und Weite kommen über `userData` (`reach`, `open`), sonst löst sich der Strahl wieder von der Lippe.
- **Kein `pow` mit negativer Basis im Shader:** Das ergibt keine Zahl und löscht das Bild. Quadrate ausschreiben.
- Der Test `Abgasstrahl:` prüft alle 26. Ansehen mit `/root/bin/strahl.sh <name>` (GPU-Maschine).

### Triebwerk mit eigener Bauart (29.12.2026, 3ZC)

Muster: Widder, Nautil, Kestrel, Helix (fünfter Entwurf vom 29.12.2026), Block A: Cinder, Aurora, Gabbro, Ironclad. Form in [bauart.py](../../src/assets/pods/blender/bauart.py), [block_a.py](../../src/assets/pods/blender/block_a.py) und [gabbro.py](../../src/assets/pods/blender/gabbro.py), Kleintechnik in [bausatz.py](../../src/assets/pods/blender/bausatz.py), Klappen des Widders und Backliste in [triebwerk.py](../../src/assets/pods/blender/triebwerk.py), Montage in [podCells3.ts](../../src/game/podCells3.ts), gemeinsame Werkzeuge in `werkbank.py`. [ADR 0032](../adr/0032-engines-with-an-architecture-of-their-own.md)

0. **Form aus der Aufgabe, nie aus dem Namen.** Ein Kestrel bekommt keinen Schnabel und ein Widder keine Hörner: Der erste Entwurf wurde deshalb als Karikatur abgelehnt (Issue 32). **Pods fliegen mit Turbinen:** keine Zylinder, Krümmer, Kipphebel, Turbolader oder Spiralgehäuse (Issue 32, 29.12.). Zuerst festlegen, welche Turbine es ist (Zweiwellen-, Radial-, Strahl-, lange Axialturbine), dann ihre echten Teile bauen: Flansche mit Schrauben, Rohrschellen, Nieten, Leitungen mit Anfang und Ende. Lack höchstens auf einem Drittel der Fläche. Jeder Entwurf ist ein eigener.
1. **Raum:** Triebwerk mit z nach vorn und Ursprung auf der Achse. Klappe mit Ursprung auf dem Scharnier, x am Scharnier entlang, y vom Triebwerk weg, sie liegt in z < 0. Ruder mit x am Pfosten entlang nach außen.
2. **Antrieb je Klappe:** ohne Angabe Luftbremse · `lag` 0 bis 0,5 in Schritten von 0,05: öffnet später · `drive: 'lenk'` innen in der Kurve · `drive: 'ruder'` in beide Richtungen. `levers` sind die Stellhebel der Leitschaufeln, sie folgen dem Schub (`FlapServos.vanes`), jeder weitere Ring (`ring`) macht 30 % weniger Weg. Die Kennung steckt im Winkel (`markOf`), Shader (`flapDrive`) und Prozessor (`FlapServos.drive`) müssen gleich bleiben.
3. **Richtung:** Stehende Ruder brauchen `dir: 1`, Querruder außen `-1` und innen `1`. Den Winkel 0 vermeiden (`+1e-6`), sonst fehlt am linken Triebwerk die Spiegelung.
4. **Vierte Stufe:** Jeden neuen Körper in `FAR` eintragen, rund 4.500 Dreiecke. Gegner unter „Ultra“ dürfen als ganzer Racer 26.000 haben.
5. **Pflicht je Triebwerk:** `vent±` mit mindestens 1,06 m Diagonale, die Bruchteile aus `podDamage.ts`, wandernde Hülsen (`jacks`), Stellzylinder an den Klappen (`struts`), Name, Emblem und ein weiteres Schild (`plates`).
6. **Körper gelten für beide Seiten (30.12.2026):** Das linke und das rechte Triebwerk teilen sich jeden Körper aus Blender, gespiegelt werden nur Klappen und Schilder. Schilderbleche und Scharnierböcke müssen deshalb auch am gespiegelten Winkel sitzen. Schilder folgen der Verjüngung (`n` mit z-Anteil) und bleiben ganz auf ihrem Blech. Sitzt die Lampe nicht im Einlass, bekommt sie einen gemessenen Platz (`lampSeats` in `lights.ts`), nie einen Anteil von `R` oder `L`.
   - **Gewundene Körper (01.01.2027, VORTEX-09):** Ein Drall passt nie zu gespiegelten Klappen. Klappen dann mit `same: true` anlegen, sie sitzen auf beiden Triebwerken am selben Winkel. Ruder bleiben gespiegelt. Eigene Spanten im Kern mit `framed: true` melden, sonst legt `bones` gerade Rippen darüber.
7. **Nackte Technik vor geschlossenem Kern** (Issue 32, 29.12.): Hinter dem Kragen liegen große einzelne Teile offen (Brennerrohre, Brennkammern, Luftkanäle, Spulen), dahinter schließt ein Kern den Blick. Von der Seite darf höchstens 15 % der Sicht hindurchgehen. **Räder sind die Ausnahme:** der Fan, dahinter höchstens zwei offene Reihen (`stages`, `guides`). Ein Entwurf nur aus Schaufelringen wurde abgelehnt. Beides misst der Test `Eigene Bauart: the middle …`, die Mitte eines neuen Racers dort in `MIDDLE` eintragen. Unter „Ultra“ und bei Gegnern `sheet` nehmen, nie `vane` mit einem Feld in der Tiefe: Ohne Dicke wird die Schaufel schwarz. Jeden Entwurf auch auf „Hoch“ und als Gegner ansehen.
   - **Was sich um die Achse wiederholt, nur einmal backen** (`widder_brenner`, `nautil_rohr`) und mit `b.body(name, b.at(winkel, 0, 0), {…})` einsetzen, der dritte Wert tauscht die Legierung. Seine Nachbarn als `ghost` dazustellen, sonst fehlt die Verschattung.
   - **Alles, was sich windet, mit einer Steigung** (`PITCH` in `bauart.py`): Kreuzende Leitungen und Bleche wirken wie Unordnung.
8. **Kabelöse** (`towLug`) immer auf dem Gehäuse, nie auf einer Finne. Oben bleibt dafür frei, die Finnen stehen schräg.
9. **Räder** auf einer Welle sind ein Mesh (`wheels`), sie drehen in dieselbe Richtung. Wo jedes sitzt, steht in `userData.wheels`: Ohne diese Angabe spannt der Bewegungsschleier einen hellen Kegel über den ganzen Motor. Liegt ein Rad quer, `fanTurn` und `fanY` setzen.
10. **Größe:** `triebwerk.json` liegt seit 31.12.2026 in `src/assets/kits/` und ist im Bau eine eigene Datei (Issue 49). [castData.ts](../../src/game/forge/castData.ts) meldet sie an, `loadCasts()` muss fertig sein, bevor der erste Pod entsteht (`Game.ts`, `showroom.ts`). `cast.ts` darf keine Daten importieren: Der Fels-Worker erreicht es. Einzeldatei-Builds entfallen vorerst (Issue 42). Früher galt: `triebwerk.json` steckt in der Einzeldatei. Mit 1,62 MB läuft `npm run build`, mit 1,88 MB scheiterte er am 29.12. unter Node 20 am Speicher. Vor jedem Commit unter Node 20 bauen.
11. Keine zwei Racer teilen sich ein Klappenteil, das prüft der Test `Eigene Bauart:`.
12. **Offene Technik ist Pflicht** (Issue 32, 29.12.): Jeder Racer hat ein Teil `<name>_technik` aus dem Bausatz (`loom`, `hose`, `board`, `louvre`, `grid`, `comb`, `cooler`, `valve`, `junction`). Jedes Stück hat einen Grund: Kabel laufen von Kasten zu Kasten, Gitter liegen über Heißem. An den Klappen vorbei planen, Leitungen auf „Hoch“ dünn lassen.
13. **Front:** Nichts steht vor dem Einlass (Issue 32, 30.12.): keine Speichen, Leitschaufeln, Visiere, Ringe oder Halterungen vor dem ersten Laufrad, das prüft der Test `Einlässe:`. Leitschaufeln stehen hinter dem Fan. Ein Kegel sitzt auf der Nabe, nie auf Streben. Kein Rohrkäfig, kein Drahtkorb, keine blanken Rahmen. Der Spinner bleibt unter 40 % des Fans (Test). Scheinwerfer sind flache Leisten (`lampPlans` in `lights.ts`), höchstens 10 cm hoch. Der zweite Test `Einlässe:` prüft auch Kufen, Träger und Schürzen aus `podLayouts.ts` (31.12.2026).
14. **Klappen vergrößern** (nur noch Widder und Steuerklappen, sonst siehe 3ZZE) mit `grown(teil, breite, länge)` in `triebwerk.py`, danach Breite, Länge und Stangenauge in `podCells3.ts` anpassen. Grenzen setzen die Tests `Zellen:` (Pod-Mitte, feste Teile) und `Anbauteile:` (tiefere Ruder schieben das Düsen-Zubehör in die Klappen).
15. **Lack:** Racer in `FRAMES` tragen `PAINT.worn` (matt, abgeplatzt, `enamel` in `podMaterials.ts`), alle anderen Zellen `PAINT.smooth`. **Abplatzer entscheidet die Beanspruchung** (`stress`: Kante, Anströmung, Schaden), das Rauschen zeichnet nur den Umriss (31.12.2026). Vorher entschied das gröbste Rauschen mit 43 cm Wellenlänge, weiße Bleche sahen dadurch aus wie Tarnmuster. Die Bruchkante des Lacks macht `chipped` ohne weitere Textur. Gesetzt wird er in `podParts.ts`, `podAssembly.ts` und `flapShell`. Grundschmutz auf Metall: `SOIL` in `triebwerk.py`.
16. Zum Nachbartriebwerk hin (innere 40 Grad) hält eine Klappe 20 cm Abstand zu den Elektroden des Binders.

### Leitwerke und Schwebewerk der Gondeln (31.12.2026, 3ZR)

- Finnen und Schwingen entstehen in [leitwerk.py](../../src/assets/pods/blender/leitwerk.py): `plan` nimmt den Umriss, `bay` baut daraus Felder mit Profil. **Der Umriss aus `podCockpits.ts` bleibt**, daran hängt die gemessene Hülle (Test `Leitwerk:`).
- `belly` setzt das Schwebewerk aus vier Bausteinen zusammen. Es steht nie frei: Die Streben messen den Rumpf mit `PartBuilder.underside`.
- **Ab „Hoch“ trägt jede Gondel das offene Tragwerk** (31.12.2026, 3ZU), nur Gegner unter „Ultra“ behalten die Platte. Wer keine Dreiecke frei hat, kommt in `LEAN` und bekommt dieselbe Bauart aus einfachen Körpern (`leanCarrier`, rund 300 Dreiecke).
- **`underside` immer mit unterer und oberer Grenze aufrufen.** Ohne Grenze findet sie Flügel und Finnen statt des Rumpfs. Neue Streben in `Kit.struts` eintragen, dann prüft der Test `Schwebewerk:`, ob sie im Rumpf enden.
- Liegende Sitze unter geschlossener Kanzel mit `low` bauen, sonst steht die Kopfstütze im Freien.
- **Jede Gondel auch von hinten und unten ansehen**, das ist der Blick der Verfolgerkamera.
- **Neue Blender-Teile vor der Pflichtprüfung mit der Gruppe `Blender` testen** (30 s): ab „Ultra“ mindestens 2 % abgenutzte Ecken, also irgendwo eine Fase, und unter 1 % umgeklappte Dreiecke. Fase und Bohrung am selben dünnen Feld vertragen sich nicht.

### Lose Teile (31.12.2026, 3ZV)

- **Nach jedem Umbau die Suche fahren**, auf „Hoch“ (`SEG=28`) und „Ultra“ (`SEG=40`), je Racer rund 3 bis 10 s. Ein schmaleres Triebwerk lässt Kiele, Kufen und Flügel in der Luft stehen.

```sh
npx esbuild tools/ci/podsLoose.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/podsLoose.mjs
POD=mavik SEG=28 node tools/ci/out/podsLoose.mjs
```

`POLAR=1` nennt Winkel, Radius und Station im Triebwerk, so wie die Blender-Dateien sie schreiben. **Kein Kasten, Kühler oder Kabelbaum ohne Halter:** `stand` (Füße), `saddle` (Träger über zwei Rohre) und `clip` (Klammer) stehen in `bausatz.py`, die Elektrode bekommt ihren Fuß über `foot`. In der Prüfhalle zeigt `look(…, { bare: true })` das Triebwerk ohne Bleche.

- Bis etwa 2 cm Luft gelten als Berührung. Glasrahmen, Düsenkerne und Klappen meldet die Suche nicht, Köpfe und Sitze können auftauchen.
- Der Test `Anbauten:` hält alle Racer mit eigener Bauart frei von losen Teilen ab 1 m Länge.

### Nackter Unterbau und Karosserie (30.12.2026, 3ZJ)

Gilt für alle neuen Racer ([ADR 0034](../adr/0034-bare-engine-and-forged-bodywork.md)). Vorbilder: [block_b.py](../../src/assets/pods/blender/block_b.py), [block_c.py](../../src/assets/pods/blender/block_c.py).

1. **Außenform zuerst:** `Skin` (rund, glatt) oder `Facets` (flach zwischen Graten) in [karosserie.py](../../src/assets/pods/blender/karosserie.py). Bleche und Klappen werden aus ihr geschnitten und schließen deshalb bündig.
2. **Unterbau:** `<name>_kern` und `<name>_technik`. Er endet mindestens 35 mm unter der Außenform und sieht ohne ein Blech fertig aus. `<name>_technik` braucht auf „Hoch“ über 3.000 Dreiecke.
3. **Bleche:** `sheet(…)`, je Triebwerk sieben bis elf. Im Bauplan `b.sheet('<teil>', hold)`, `hold` = Festigkeit der Schrauben (1 = normal, lange Kanten an der Flanke eher 1,4).
4. **Klappen:** `hinged(…)` rechnet die Klappe in ihr Scharnier um und schreibt dessen Ort als `HINGE` ins Protokoll. Den Wert in den Bauplan übernehmen. Jede Klappe braucht ein lackiertes Teil (`hull`), reiner Stahl gilt nicht als Klappe.
5. **Aufschriften** nennen ihr Blech: `on: [rechts, links]`. Verjüngt sich der Rumpf, muss `n` mitkippen.
6. **Ruder nie an die Düse:** Die letzten 30 cm vor der Düsenebene gehören den Teilen des Spielers. Sonst weichen sie nach hinten aus und stehen in den Düsenklappen.

- **Bestehenden Racer umrüsten (31.12.2026, 3ZM):** Lackierte Teile in `<name>_motor` in `with blech('<name>_<blech>'):` stellen und in `MUSTER` ([muster.py](../../src/assets/pods/blender/muster.py)) eintragen. Die Form bleibt gleich. Danach nackt ansehen (`kit: { nose: 1, mid: 1, stern: 1 }`) und ergänzen, was fehlt. Teilen sich mehrere Felder ein Blech, brauchen sie einen Bügel oder Laschen.
- **Festigkeit messen:** `halt.ts` (CPU-Maschine) zählt die Bleche je Schlag. Richtwert bei 34: ein Viertel bis die Hälfte der getroffenen Seite, bei 3 keines.
- **Ab wann ein Blech geht:** `GIVE` in [podShell.ts](../../src/game/podShell.ts). Neu messen, wenn sich `softBody.ts` ändert.
- **Bilder mit Treffer:** `look(…, { hit: ['side', 34, 8] })` in der Prüfseite. `health` allein verformt nichts, dann fällt auch kein Blech.
- **Kratzer ohne Delle (31.12.2026):** [podScuffs.ts](../../src/game/podScuffs.ts). Beim Spieler vier Streifen je Triebwerksseite als Uniform (`uRubs`), dazu zwei je Flanke der Gondel (`Tub`). Der Shader zeichnet sie auf alles Lackierte (`ALLOY.polished`), das nach außen zeigt, und auf die breiteste Kante (Triebwerk: `skin.r` bei 90°, Gondel: `outline` misst sie am Netz). Neue Racer bekommen sie von selbst, sobald ihr Bauplan `skin` hat. Gegner heben die Verschleißmaske ihrer Ecken an. Unter `SOFT` (9 m/s) gibt es an Racern mit Schmiedelack keinen Rußfleck mehr, dieser Wert gehört zu `vt - 9` in `physics.ts`. Triebwerke und Gondel eines Racers sind entweder beide geschmiedet oder beide nicht (Test).
- **Riefen (`grooves` in `podMaterials.ts`):** waagerecht in Flugrichtung, aus Rauschen im Raum des Teils. Nie wieder aus der Maskentextur, an gewölbten Blechen wurden daraus braune Flecken. Was mehr als `RUB_DEPTH` (45 cm) hinter der breitesten Stelle liegt, bleibt heil.
- **Kontakt Pod gegen Pod:** `touchPoint` in `physics.ts` legt den Punkt auf die Triebwerke. Die Kollision kennt nur Kreise um die Pod-Mitte, und dort ist die Lücke vor der Gondel.
- **Bilder mit Streifer:** `look(…, { rub: [[z, -1, 0, 8]] })`, z = Stelle in Fahrtrichtung, -1 = Bande rechts, 8 = m/s. Mehrere Einträge sind mehrere Berührungen.
- **Stil-Teile auf Blechen (31.12.2026):** `kitHome` nennt das Blech, auf dem die meisten Füße stehen, `bankSkins` braucht dafür die Nummer des Triebwerks (`index`). Ihre Dreiecke liegen im selben Bruchstück wie das Blech, Ausblenden und Abflug folgen von selbst.
- **Klappen beim Knall:** Der Spieler-Pod gibt sie der `Shell` als `flapId(k)` mit, sie gehen nur bei `burst()`. Eine neue Klappenart braucht dafür nichts.

### Kufen, Träger, Schürzen (31.12.2026, 3ZO)

1. **Keine Kästen.** Was zwischen und unter den Triebwerken hängt, kommt aus Blender ([tragwerk.py](../../src/assets/pods/blender/tragwerk.py)) und wird mit `forged(pb, name, hi, m)` gesetzt. `rbox` nur noch für Kleinteile und Warnstreifen.
2. **Für entfernte Gegner** im Teil einen Zweig `if COARSE:` mit wenigen Quadern anlegen. `thin` kann Teile aus vielen kleinen Körpern nicht weiter ausdünnen.
3. **Jeden Pod auch von unten und von oben ansehen**, bevor er als fertig gilt. Berichtsbilder von schräg vorn haben diese Stellen verdeckt.
4. **Was kostet ein Teil?** `blender -b -P /root/vorlagen/zaehl.py -- <teil> …` auf der GPU-Maschine zählt Dreiecke je Baustein.

### Große Klappen, Vollverkleidung, Innenleben (01.01.2027, 3ZZE, Issue 53)

Entwürfe in [schwingen.py](../../src/assets/pods/blender/schwingen.py) und [innenleben.py](../../src/assets/pods/blender/innenleben.py), Bericht [2027-01-01-grosse-klappen.md](../verlauf/teil3/2027-01-01-grosse-klappen.md).

- **Jede Klappe folgt aus der Maschine unter ihr** und hat eine eigene Innenseite (Kupferreflektor, Kühlschlange, Kühler). Gelochte Streifen wurden abgelehnt. Mindestens 54 cm breit, zusammen mindestens 4,5 m² je Triebwerk (Test `Große Klappen:`).
- **Breite finden:** `karte.ts` (CPU-Maschine, `/root/bin`) zeigt je Winkel und Station, wie weit feste Teile herausragen. Breite Klappen vorn mit `bow` zurücknehmen: Das Scharnier ist gerade, die Ecken schwenken sonst nach vorn in den Kragen.
- **Überlappen** sich Klappen, liegt die oberste 3 cm höher und öffnet zuerst (`lag` 0), siehe Kestrel und Starling.
- **Zusatzbleche** heißen `<name>_voll1` … und entstehen mit `voll`. Ab Werk montiert sie `b.sheet`, wählbar `b.cover` (Variante 4, „Vollverkleidung“). Wo sie angeboten wird, steht in `COVERED` (`styleChoices.ts`): nur Steckplätze eintragen, die wirklich ein Blech bekommen.
- **Nach neuen Blechen die Gruppen `Beschriftung` und `Zellen` fahren:** Beide Bänke teilen sich die Bleche, Klappen und Schilder sind gespiegelt. Ein Blech darf nur liegen, wo auf keiner der beiden Bänke eine Klappe oder ein Schild sitzt (Grund für zwei Fehler am Helix).
- **Erst messen, dann zeichnen (3ZZI):** [`podsCover.ts`](../../tools/ci/podsCover.ts) nennt den geschlossenen Anteil und zeigt mit `MAP=1`, wo Blech fehlt und wie tief die Technik dort liegt. Danach nennt es jede Stelle, an der etwas durchstößt. Der Test `Vollverkleidung:` verlangt 64 % und lässt höchstens 2 cm durch. [Bericht](../verlauf/teil3/2027-01-01-vollverkleidung.md)
- **Rippen auf einem Blech** brauchen Punkte daneben (`grid`, Reihen höchstens 12 cm auseinander), sonst verwischt ihre Verschattung zu Flecken.
- **Zusatzbleche stehen auf Füßen** (`fuss`), die bis ins Triebwerk reichen. Der Test `Anbauten:` prüft auch die Vollverkleidung auf schwebende Teile.
- **Klappen hängen in Lagerböcken, Anbauten stehen auf Stützen (3ZZJ).** Beide misst [`podsHinges.ts`](../../tools/ci/podsHinges.ts) am nackten Triebwerk. Nach jeder Änderung an Triebwerk, Scharnier oder Anbau neu laufen lassen: zuerst `HINGES=write` für alle Klappen, dann `HINGES=write POD=<id>` je umgebautem Racer für die Stützen. Der Test `Lagerböcke:` meldet veraltete Daten, `Ohne Karosserie:` freie Teile. **Jeden Pod auch ohne Karosserie ansehen.** [Bericht](../verlauf/teil3/2027-01-01-lager.md)
- **Gegner unter „Ultra“** brauchen dieselben Bruchteile wie die nahe Fassung. Bleche dort nie weglassen, sondern mit `COARSE` vereinfachen (ohne Rand, wenige Felder).
- **Innenleben** heißt `<name>_innen` und setzt sich selbst: `Boden` sucht die Oberfläche unter jedem Fuß und das Blech oder die Klappe darüber. Findet eine Gruppe keinen Platz, entfällt sie, das Protokoll nennt sie. Den freien Raum zeigt `FREI=1 blender … --only <name>_innen`. [ADR 0035](../adr/0035-innards-find-their-own-place.md)
- Hilfsnamen in neuen Blender-Skripten vorher suchen: Alle laufen in einem Namensraum, ein doppelter Name verändert ältere Teile ohne Meldung.

### Looks, Bleche und Klappen zum Tauschen (30.12.2026, 3ZH)

**Klappen zum Tauschen (31.12.2026, 3ZP):** Vorlagen bleiben flach und rechteckig (`klappen.py`), `drape.ts` legt sie auf Umriss, Länge und Wölbung der Werksklappe. Ändert sich eine Werksklappe, passen die Varianten von selbst. Neue Steckplätze immer in `lookKey` (`podKitParts.ts`) aufnehmen, sonst baut die Vorschau im Hangar nicht neu.

Aufbau in [podTrim.ts](../../src/game/podTrim.ts), Auswahl in `trimChoices` ([styleChoices.ts](../../src/game/styleChoices.ts)), Entscheidung in [ADR 0033](../adr/0033-variants-travel-with-the-racer-id.md).

1. **Neue Varianten anhängen, nie umsortieren.** Speicherstand und Netz schicken die Nummer.
2. **IDs mit Schlüssel** (`brute~01200`) nur an Funktionen geben, die einen Bauplan lesen (`cellOf`, `marksOf`, `assembleBankFlaps`). Für Tabellen je Racer (`TIGHT`, `POD_NOZZLES`, `lampPlans`) die reine ID benutzen (`splitTrim`).
3. **Umbau eines Racers:** seinen alten Bauplan samt gelöschter Helfer nach [podClassics.ts](../../src/game/podClassics.ts) legen und die ID in `CLASSIC_LOOKS` eintragen. Verlangt sind noch GPT und VORTEX.
4. **Bleche** gehören zu Bug, Rumpf oder Heck nach der Lage zu den Bremsklappen. Damit ein Mantel sich abnehmen lässt, darf er nicht rundum geschlossen sein, und darunter braucht es einen dunklen Träger.
5. **Klappen** in [klappen.py](../../src/assets/pods/blender/klappen.py) flach bauen, 0,90 m breit und 1,80 m lang, ohne Kreise, die beim Strecken auffallen. Der Querbalken bei 45 % der Länge nimmt die Stangen aller Racer auf.

## Cockpit, Teile und Auswahl

Für die Innenansicht das Cockpit um den Augenpunkt skalieren, nicht die Nahgrenze der gesamten Szene verschieben. Kopf und störende Körperteile über die Zeichenbereiche ausblenden, Instrumente und Hände erhalten. `seatCamera` folgt dem unskalierten Rahmen. Für die Kabel die Winde im skalierten Cockpit und den Motorsattel im unskalierten Triebwerk verbinden. Die Projektion der freien Strecke und der Sitz beider Hülsen dürfen beim Wechsel nicht springen. [ADR 0003](../adr/0003-cockpit-camera-enlarges-the-cockpit.md)

**Instrumente (27.12.2026, alle 26):** Jeder Racer hat ein eigenes Pult in [podConsoles.ts](../../src/game/podConsoles.ts), gebaut aus Bausteinen mit Tiefe (`can`, `display`, `crt`, `brow`, `flanks`). Seine Anzeigen zeichnet es über `GaugeSheet` ([gauges.ts](../../src/game/gauges.ts), 15 Arten). Alle Flächen landen in einem Mesh mit einem Material ([gaugesMaterial.ts](../../src/game/gaugesMaterial.ts)), die Werte stehen in `GaugeRig.v`.

1. **Pultraum:** vom Auge aus gesehen, x nach rechts, y hoch, z voraus. `u` schiebt das ganze Pult zum Auge, das Bild bleibt gleich. So passt es in enge Wannen und in die feste Hülle.
2. **+X liegt für den Piloten links.** Kanäle mit 0 am Ende gehören zu seiner linken Seite, im Code ist das die rechte Bank (`hpR`).
3. **Zu nah am Auge schneidet die Kamera ab** (Nahgrenze 0,8 m). Reicht `u` allein nicht, `viewScale` im Layout erhöhen, Beispiel `rattis`.
4. Trägerplatten, Haltestangen und Rohre hinter die Anzeigen legen: tiefer als `deep` der Dose, sonst stehen sie vor den Ziffern. Kein Test findet das, nur das Bild vom Sitz (`/root/bin/zoom.sh` auf der GPU-Maschine).
5. Schrift wächst von selbst auf 15 Pixel (`LEAST_PX`), gemessen quer zur Blickrichtung auf einem 1080er-Bild. Die Tests `Instrumente:` prüfen alle 26 auf Vollständigkeit, Lesbarkeit, Nahgrenze und Eigenständigkeit.
6. Bild vom Sitz: `await seat(25, 3, { kmh: 640, hpR: 0.2 })` in `pods.html`. `probe(x, y)` nennt danach das Bauteil unter einem Bildpunkt.

**Nichts Analoges (28.12.2026, Wunsch des Auftraggebers):** Zeiger, gedruckte Karten und Rollzählwerke gibt es in keinem Pult mehr, ihre Bausteine und ihr Shaderzweig sind gelöscht. Runde Anzeigen baut `display`: ein Ring füllt sich, die Zahl steht in der Mitte. Damit sich die Pulte unterscheiden, hat jeder Racer ein eigenes Bild: `lamps` (Lampen statt Segmenten: rund, sechseckig, Raute), `inner` (zweiter Ring für einen anderen Wert), `sea` (Wellen unter der Zahl). Eine Lampe oder Kante nie vor eine Warnung setzen.

**Licht und Projektion (27.12.2026, Wunsch des Auftraggebers: futuristisch):** Keine gedruckten Zifferblätter, kein blankes Blech, keine sichtbaren Schrauben an Anzeigen. `crt` und `can` machen ihre Rahmen selbst schwarz und schmal, Metall- und Kupferschlüssel werden dort ignoriert, nur `hull` bleibt. `cabinMaterials` macht Kupfer in der eigenen Kabine zu glimmendem Titan und Leder zu Verbundstoff.

1. **Projektionen:** Paar, Größe und Farbe stehen in `HOLO` ([podHolo.ts](../../src/game/podHolo.ts)). `HOLO_FREE` hält die Mitte frei. Neuer Racer: eigenes Paar eintragen, der Test `Projektion:` verlangt es.
2. **Helligkeit:** Vor hellem Himmel bleicht reines Aufaddieren aus. Die Flächen dunkeln deshalb den Hintergrund ab (`opacity`) und starten mit satter Farbe (`rich`).
3. **Lichtkanten:** `strip_` im Pult, gezeichnet als `FACE.line` im Instrumenten-Mesh, kein zusätzlicher Aufruf.

**Kabinenlicht:** `cabinMaterials` kopiert die geteilten Materialien für das eigene Cockpit und gibt ihnen eine Lampe. Kein Szenenlicht dafür anlegen. Die Scheibe (`weatherGlass`) liest `COAT`.

**Fahrer (26.12.2026):** `rider` baut die Figur mit eigenem Helm aus [pilotForge.ts](../../src/game/pilotForge.ts) (Cinder), `pilot` ab Ultra denselben Körper mit dem Kopf des Volkes, darunter die einfache Figur. Beide benutzen dieselben acht Gelenke. Auf „Hoch“ gilt die leichte Ausführung, sonst reißt das Budget von 70.000 Dreiecken.

**Köpfe und Porträts (28.12.2026, 3J):** Die neun Kopftypen stehen in [pilotHeads.ts](../../src/game/pilotHeads.ts), die ID des Racers wählt darin die Merkmale des einzelnen Fahrers (Hörner, Kämme, Fächer, Frisur, Narben). Der Test `Fahrer:` verlangt für jeden ohne Vollhelm einen eigenen Umriss und zwei Augen. Porträts nimmt `driverFrame(id)` im Lineup-Harness aus demselben Modell auf, abgelegt als `src/assets/pods/fahrer/<pilot>.avif` (256 Pixel, durchsichtig), gezeigt von `PilotFace` ([pilotFace.tsx](../../src/game/pilotFace.tsx)). Nach jeder Änderung am Kopf neu aufnehmen. Mit `repairing` pumpt die linke Hand am Seitenpult (`pilotMotion`).

**Fernstufe (28.12.2026):** `farHull` in [podFar.ts](../../src/game/podFar.ts) misst Umriss, Farben und Fahrer am Nahmodell. Für einen neuen Racer ist dort nichts einzutragen. Freistehende Ringe erkennt es an der Lücke in der Sicht entlang der Achse, Drähte und Fühler lässt es weg. Vergleich nah gegen fern: `fern26.sh <name> [Indizes]` auf der GPU-Maschine. Budget 1.800 Dreiecke, drei Zeichenaufrufe.

**Hallenboden im Hangar (28.12.2026, 3N):** [podHangar.ts](../../src/game/podHangar.ts) legt geschliffenen Beton mit Stellplatzmarkierung und weichem Spiegelbild unter den Racer, aufgerufen von `showroom.ts`. Er entfällt im Startmenü, in Nahansichten und ohne Grafikkarte. Der Spiegel braucht so viele Abtastungen wie das Hauptbild (`samples: 4`): Sonst verwirft WebGPU die Materialien, die in beiden Bildern vorkommen.

**Beschläge an der Scheibe** in Metern bauen, nicht mit der Matrix der Scheibe: Sie streckt jedes Teil ein zweites Mal.

`styleChoices.ts` ist eine gespeicherte und übertragene Reihenfolge: nur hinten ergänzen. Die vier Plätze haben je zwölf Ausführungen. `tuneTiers` bildet Schritte 0/1, 2/3 und 4/5 auf die drei sichtbaren Stufen ab. Reine Farbwechsel dürfen die Geometrie nicht verändern. Für Bau- und Vorschau-Caches alle geometriewirksamen Varianten berücksichtigen.

**Anbauteile bauen (27.12.2026, 3L):** Tuning-Teile stehen in [podKitParts.ts](../../src/game/podKitParts.ts), Style-Teile in [podStyleParts.ts](../../src/game/podStyleParts.ts), beide aus den Bausteinen der `Bench` in [podKitForge.ts](../../src/game/podKitForge.ts) (`foot`, `line`, `ram`, `bottle`, `core`, `scoop`, `snail`, `fin`).

1. **Jedes Teil ist ein `set`** mit seinen Füßen (`seats`: Punkt auf der Haut und Richtung). `kitHome` in `podAssembly.ts` schaut nach, worauf es steht: Auf einem Bruchteil fliegt es mit ihm ab. `flank` und `step` lassen es außen mit dem nächsten Bruchteil dieser Stufe abreißen.
2. **Platz suchen:** `room` findet eine Stelle, durch die keine Klappe schwingt ([podKeepOut.ts](../../src/game/podKeepOut.ts)). `fits` hält das Teil in der Breite, `over` setzt ein Teil vom Kamm an eine andere Stelle. `null` heißt: kein Platz, Teil dort weglassen.
3. **Budget:** `kitGrade` legt die Feinheit je Racer fest (2 alles, 1 ohne Kleinteile, 0 schlichte Gehäuse). `rich` und `ul` fragen sie ab. Unter Ultra bleiben die Dreiecke der Style-Teile wie bisher.
4. **Prüfen:** Tests `Anbauteile:` (Klappen, Einlass, Düse, Füße, Bruch). Ragt ein Teil aus der Hülle, nennt `WHERE=1 POD=cinder npm run check:pods` die Stelle. Bild: `look(25, 3, [-7,2.6,7.4], [-2.7,0.3,2.6], { tune: 5, kit: { fins: 5, intake: 10, nozzle: 4, canopy: 0 }, airbrake: 1 })` in `pods.html`.

`pickRivals` in [roster.ts](../../src/game/roster.ts) zieht unterschiedliche Gegner ohne die von Menschen gewählten IDs. Menschen dürfen denselben Racer wählen. `rivalKit` bestimmt den Stil aus einem Startplatz-Seed. Bei Online-Rennen bestimmt der Host das Feld.

**Beschriftung (28.12.2026, 3T):** Plätze in [podMarks.ts](../../src/game/podMarks.ts), Druck in [podMarkArt.ts](../../src/game/podMarkArt.ts).

1. **Neuer Racer:** eigenes Emblem in `EMBLEM` eintragen (Zeichnung in Einheiten von 1/100 des Radius). Namen, Schilder und Farben entstehen aus `PODS` und `PILOTS`.
2. **Was absteht, muss im Buch stehen:** Luken, Griffe, Leitungen und angehobene Bleche tragen sich in `Bau.busy` selbst ein. Teile, die direkt mit `put` gebaut sind, mit `b.block(winkel, halbe Breite, z0, z1)` anmelden, sonst läuft Schrift darunter.
3. **Lackfeld:** Vorgabe ist die Haut vor und hinter den Klappen. Passt das nicht (Ring, Kupferbänder, Rammring), `paint` in der Zelle setzen. `paint.skin` legt die Schrift auf einen zweiten Körper, Beispiel `halo`.
4. **Prüfen:** Test `Beschriftung:` und ein Bild. Racer mit `zone` prüft der Test nicht auf Blech unter der Schrift.

**Klappenöffnung (28.12.2026, 3T):** `gain` in der Zelle ist der Entwurf, `standUp` öffnet weiter (höchstens 75 Grad, Ende höchstens 2,4 m von der Haut). Stößt eine Klappe an, ihren gemessenen Höchstwert in `TIGHT` eintragen. Klappen immer von hinten ansehen, von dort sieht sie der Spieler.

**Namen (28.12.2026, 3S):** Racer, Fahrer und Völker heißen nach eigenen Einfällen, keine Abwandlung bekannter Figuren. IDs sind alt und bleiben (`teemo` ist der Ironclad M-4).

## Schaden

`applyDamage` verarbeitet Treffer nach Seite und Panzerzone. Ein mittiger Treffer wird geteilt, `'both'` trifft beide Seiten in voller Höhe. Die Schwellen 50, 35 und 20 % beziehen sich auf den Zustand der jeweiligen Bank, bei Mittelteilen auf den niedrigeren Wert. Die Teilemaske bleibt trotz Reparatur und manuellem Reset bestehen. Die Auswirkung auf einen Fahrwert ist pro Wert begrenzt (`FX_CAP`). [ADR 0001](../adr/0001-bruchteile-follow-health-steps.md)

Die intakten Indexbereiche vor dem Ausblenden sichern. Verformungen über `softBody.ts` und `softSkin.ts` auf die Baugruppe übertragen. `wreckage.ts` braucht die tatsächlich gelöste Form und den ursprünglichen Werkstoff. Für Treffermarken die Pose des aktuellen Simulationsschritts (`worldToBody` / `bodyToWorld`) nutzen, nicht die noch veraltete Weltmatrix. Der Binder ist kein abwerfbares Triebwerksteil. `dmgL` und `dmgR` der Darstellung sind Zustandsanteile: 1 bedeutet intakt.

**Bruchstellen (27.12.2026):** [podWounds.ts](../../src/game/podWounds.ts) sucht die Naht zwischen Bruchteil und Rumpf selbst (Rumpf näher als 15 cm) und baut Narbe, Blechzungen, Stümpfe und Notklammern in ein Mesh je Seite. Neue Bruchteile brauchen nichts weiter als ihre ID.

1. Nähte kosten 0,05 bis 0,5 s je Racer. Das Rennen ruft `sewSeams` beim Laden, Hangar und Gegner rechnen erst bei Bedarf.
2. Alles, was auf einem Bruchteil sitzt, mit `pb.brk(id, …)` an dieses Bruchteil hängen. Sonst schwebt es nach dem Abriss (Gabbro, Voltspire).
3. Bildprobe: `await wounds(25)` und `await wounds(25, { held: true })` in `pods.html`.

**Ausfall (27.12.2026):** `crash.ts` rechnet die Wrackteile (ohne Browser), `crashBlast.ts` zeichnet Feuer, Druckwelle und Lichtschein, `crashShow.ts` führt den Ablauf und die Schadenskamera.

1. `kill()` setzt das Tempo auf null, bevor das Bild den Ausfall sieht. `CrashShow.track` merkt es sich, `physics.ts` bleibt ohne Bezug zur Darstellung.
2. Das Wrack entsteht aus dem lebenden Modell (`PodVisual.wreck`), eine Seite je Bild. Es kopiert nur Ecken, Normalen, Maske und Index. Geteilte Attribute vor `dispose` abhängen, sonst verliert der Racer seine Puffer.
3. Der Pilot ist nicht im Wrack (`PILOT`, `pilotRuns`). `trimCockpit` entfernt auch seine Unterarme und alles, was am fernen Ende der Kabel hängt. Nach Änderungen an Cockpits: `await wrecks()` in `pods.html`, das zerlegt alle 26 und nennt jeden Fehler.
4. Feuer vor hellem Himmel nie rein additiv zeichnen: Es wäscht aus. `fireMaterial` deckt ab und leuchtet zugleich.
5. Trümmer müssen nur die Ideallinie frei machen (`LINE`, `restingLane`, `lanePull`), nie die ganze Straße: Auf der 84 m breiten Startgeraden der Arena krochen sie sonst neun Sekunden seitwärts. Test `Crash: on a wide road`.
6. Crash-Probe nach jeder Änderung an Wrack oder Cockpit: `await crash(25, 'left')` in `pods.html` (auch `'front'`, `'right'`), alle 26 mit `/root/bin/crashprobe.sh <name> ""` auf der GPU-Maschine (rund 75 s). Sie meldet fehlende Teile, Teile im Boden und Teile, die nicht zur Ruhe kommen.

**Überlast (26.12.2026):** [render/heat.ts](../../src/game/render/heat.ts) wirft Funken, Rauch und Flammen aus Lager, Binder, Düsenrand und Leitung (`hotSpots`, aus den Haltepunkten des Triebwerks). `signs` legt die Stufen fest. Abpraller sind zweite Partikel mit späterer Geburtszeit. Beim Cinder verdeckt die Gondel im Verfolger die Innenseite der Triebwerke, deshalb fliegen Funken bevorzugt nach außen und oben.

**Start und Ziel (27.12.2026):** [podStart.ts](../../src/game/podStart.ts) liefert je Bild einen Zustand `Wake`, das Modell übernimmt ihn mit `PodVisual.wake`. Alles ist Darstellung, `AWAKE` ist der Normalfall. Die Handschuhe haben die Gelenke 9 und 10 (`GLOVE`), die Hebel behalten 5 und 8: So kann eine Hand loslassen.

**Lichtkästen (27.12.2026):** Alles, was in einem Kasten nur Licht addiert, bekommt sein Material über `lightOnly` ([render/exhaust.ts](../../src/game/render/exhaust.ts)). `AdditiveBlending` addiert auch die Deckkraft: Auf dem durchsichtigen Grund der Menü-Vorschau wurde daraus ein schwarzer Block.

**Antrieb im Bild (27.12.2026):** Vier Bausteine, alle ab Ultra außer dem Flimmern:

1. **Strahl:** `march` in [render/exhaust.ts](../../src/game/render/exhaust.ts) rechnet Spieler und nahe Gegner. Gegner haben eine Hülle je Düse in einem Mesh (`jetBoxes`), `JET_INDEX` Indizes je Düse in der Reihenfolge von `jetRuns`. Die Hülle ist ein Kegelstumpf, der in der Kehle schmal beginnt: Als Kasten ragten ihre Ecken durch jede Düse, die sich verjüngt. Flache Schlitzdüsen behalten ihre Kegel.
2. **Hitzeflimmern:** `HeatColumns` ([podHaze.ts](../../src/game/podHaze.ts)) beugt Sehstrahlen an Gassäulen im Raum. Zehn Plätze: sechs eigene Düsen, je zwei für zwei Gegner. Was vor dem Gas steht, bleibt ruhig.
3. **Schleier:** [podVeil.ts](../../src/game/podVeil.ts) misst die Deckung an den echten Schaufeln. `veilAmount` rechnet mit 60 Bildern je Sekunde, damit jeder Rechner dasselbe zeigt.
4. **Binderlicht am Boden:** [podBinderLight.ts](../../src/game/podBinderLight.ts) liest die Szenentiefe. Kein Szenenlicht dafür: Es kostet jedes Material der Welt Texturplätze.

**Schweben (27.12.2026):** [podHover.ts](../../src/game/podHover.ts) bewegt nur das Bild. `physics.ts` darf es nicht kennen (Test). Jeder Hubpunkt sitzt auf seinem Fleck Boden (`unevenness`, fest am Ort), die Nase hebt sich deshalb vor dem Heck. Wege stehen in `HOVER_LIMIT`, deutlich unter den 0,68 m Bodenluft der Physik. Neue Einflüsse über `Air`, nicht über den `PodState`.

**Schaden im Bild (27.12.2026):**

1. **Lose Teile:** [podLoose.ts](../../src/game/podLoose.ts) zeichnet den Indexbereich eines Bruchteils als eigenes Mesh mit geteilten Vertices. Eigene Normalen behalten: Eine Delle rechnet sie nur aus gezeichneten Dreiecken neu.
2. **Dellen:** `softSkin` legt Falten in die Haut und schreibt `aMask.x`, daran platzt der Lack.
3. **Zustände je Bank:** `woundSigns` in `render/heat.ts`. Partikel erst nach `updateWorldMatrix` auswerfen, sonst sitzen sie bei 300 km/h 1,4 m zu weit hinten.
4. **Bildproben mit Partikeln:** je Schritt `g.update` **und** `g.render` aufrufen. Ohne Zeichnen bleiben die Matrizen stehen.

**Triebwerkszellen (28.12.2026, alle 26):** Jedes Triebwerk ist eine Zelle: eine Haut mit freiem Querschnitt, daraus Paneele und Klappen. Werkstatt und Kerne liegen in [podCellShop.ts](../../src/game/podCellShop.ts), die Racer in [podCells.ts](../../src/game/podCells.ts) und [podCells2.ts](../../src/game/podCells2.ts), die Schmiede in [forge/cell.ts](../../src/game/forge/cell.ts).

1. **Haut:** `new Cell([[z, halbe Breite, halbe Höhe, Exponent], …])` von hinten nach vorn. Exponent 2 ist rund, 7 fast kantig.
2. **Feld:** `{ at, half, z0, z1 }`, Winkel ab oben, positiv nach außen. `z0` und `z1` dürfen Funktionen sein, so entstehen Blätter und Zacken. `edges` schneidet beliebige Umrisse (Sicheln), `x` misst auf flachen Körpern in Metern quer statt in Grad (Manta), `twist` wickelt.
3. **Klappe:** `dir: -1` öffnet nach hinten, `1` gegen den Wind. `foot`, `lug` und `rams` setzen die Zylinder, `core` ist der Radius, auf dem sie stehen. `inside` wählt die Innenseite.
4. **Was je Seite verschieden ist** (Spiralen, gewundene Bahnen), gehört in `zone`, sonst spiegelt das linke Triebwerk falsch.
5. **Binder:** Eine Klappe darf nur dort zum anderen Triebwerk zeigen, wo kein Bogen läuft, 20 cm Abstand zu jeder Elektrode (Test `servos:`).
6. **Wartungsdeckel** (`vent-`, `vent+`) mindestens 1,06 m in der Diagonale, sonst fehlt beim zweiten Schaden ein großes Teil.
7. **Breite:** `bankSpacing` in `podAssembly.ts` rückt die Triebwerke bis 33 cm nach außen. Seitliches (Flügel, Sicheln) darauf abstimmen, erlaubt sind 55 cm über der Kollisionsform.
8. **Immer von hinten ansehen:** `airbrake: 1` und eine Kamera hinter dem Triebwerk. Fehlende Innenseiten findet kein Test. Nahansichten: `/root/bin/nah.sh <name> ""` auf der GPU-Maschine.

**Cockpit-Rümpfe (28.12.2026):** Ab „Ultra“ baut `shell` die Außenseite aus geschmiedeten Paneelen (`panelled` in [podCockpits.ts](../../src/game/podCockpits.ts)), Scheibe und Trommel über `turnedPanels`. Jedes Paneel liegt bündig im bisherigen Umriss: Hülle, Sichtlinien und Scheibe ändern sich nicht. Fugen und Reliefs folgen aus der ID des Racers. `thrift` spart Dreiecke bei mehr als zwei Triebwerken, sechs Triebwerke behalten auf „Ultra“ die glatte Schale.

**Was aus den Bauweisen vor den Zellen weiter gilt** (Segmentring, Spreizkiemen, Schuppenfächer, Schwenkflügel und Lamellenfeld sind seit dem 28.12.2026 gelöscht):

1. Angeschraubtes endet bei `HardPoints.body.front`. Neue Teile am Rumpf müssen das lesen, sonst stehen sie im Schwenkbereich.
2. Eigene Flächen immer auf Umlaufsinn testen, nicht nur auf Normalen. Eine nach innen gedrehte Fläche fehlt im Bild ohne jede Meldung.
3. Außen dunkel, innen hell: Beim Bremsen sieht man von hinten die Innenseite.
4. `hum` im Layout lässt offene Klappen zittern (nur Cicada).

**Spulen und Gelenke (27.12.2026, Quartett V-4):** [podCoils.ts](../../src/game/podCoils.ts) liefert `winding` (Wicklung um eine Achse) und `jointArm` (Ausleger mit Ellbogen). Für einen Gegner `winding` mit einem Schlüssel aufrufen, den sein Cockpit schon hat, sonst kommt ein Zeichenaufruf dazu. Bei vier und mehr Triebwerken im Segmentring `lean: 2` setzen.

**Einzeln schwebende Triebwerke (27.12.2026, Sextant und Quartett V-4):** [podRide.ts](../../src/game/podRide.ts) verschiebt jedes Triebwerk im gemeinsamen Mesh über ein Morph-Ziel.

1. Im Layout `ride: { <Triebwerk>: <Weg in m, + nach oben> }` eintragen. Der Weg führt immer **zur Mitte des Pods**, dann bleiben Hülle und Kollisionsform gültig. Ohne `floatingStack` hängt jedes Triebwerk an einer eigenen Feder.
2. `Tagged.who` sagt, wem die nächsten Teile gehören: einem Triebwerk, einem Federbein oder `null` (Rohre dazwischen biegen sich mit). Eigene Meshes bekommen `userData.rides`.
3. `struts` beschreibt Federbeine der rechten Seite, die linke entsteht gespiegelt. `near: true` baut sie nur am eigenen Racer.
4. Position eines Austritts immer über `bindExhaust` holen, sie enthält den Federweg.
5. Hülle und Vergleichswerte **eines** Racers neu messen: `POD=<id> HULL=write UPDATE=write npm run check:pods`, danach ohne Schalter prüfen.
5. Dampf ohne Schaden: `valves` im Layout, geworfen von `blowOff` in [render/heat.ts](../../src/game/render/heat.ts). `wounds` läuft erst unter 76 % Zustand. Ein Ventil nie in einen Abgasstrahl setzen, dort sieht man den Dampf nicht.

**Polierte Flächen:** `pb.alloy = ALLOY.polished`, danach zurück auf `ALLOY.own`. Ohne sie zeigt Chrom auf „Ultra“ Oxidflecken und wirkt wie Elfenbein.

## Leistung der Pods

- **Zeichenaufrufe zählen, nicht Dreiecke** (gemessen 30.12.2026, „Ultra“): eigener Pod rund 170 je Bild, sieben Gegner rund 370, in sechs bis sieben Durchgängen.
- **Vor dem Start muss jede Stufe jedes Gegners durch jeden Durchgang.** Was `setDistance(…, true)` nicht erfasst, baut Three.js erst im Rennen, 1,6 ms je Netz und Durchgang. Neue Netze an `body` hängen, dann sind sie dabei.
- **Beim Messen im Harness** läuft die Spielschleife mit: Zwischen zwei eigenen Bildern zählt sonst ein fremdes mit.

## Audit und Grenzen

Maßgeblich ist [tools/ci/pods.ts](../../tools/ci/pods.ts). Die Vergleichsdaten in [pods-baseline.json](../../tools/ci/pods-baseline.json) sind keine Zielwerte zum Auffüllen. `budgetRef` bleibt unverändert. Die Kollisionskreise und Bodengrenzen bestehender Racer in [pods-shapes.json](../../tools/ci/pods-shapes.json) nicht mit einer optischen Änderung verschieben.

| Prüfung | Grenze |
|---|---|
| Modell mit `budgetRef` | Spieler Geometrie 1 und 2 höchstens 120 % der Referenzdreiecke, Gegner nah auf Stufe 2 höchstens 100 % |
| Modell ohne `budgetRef` | Spieler auf Stufe 2 höchstens 70.000 Dreiecke, Gegner nah auf Stufe 2 höchstens 26.000 |
| Racer mit eigener Bauart (`FRAMES`) | Spieler höchstens 96.000 auf Stufe 2 und 650.000 auf Ultra (seit 3ZZE, 01.01.2027, vorher 92.000 und 600.000: mehr Karosserie und Innenleben, kein Zeichenaufruf mehr), Gegner wie alle |
| Ultra (3) und Extrem (4) | Spieler höchstens 520.000 und 1.200.000 Dreiecke, 110 Meshes. Gegner nah 150.000 und 250.000, Mitte 40.000 auf beiden Stufen, höchstens 60 Meshes |
| Fernmodell | Höchstens 1.100 Dreiecke und 3 Meshes |
| Gemessene Hülle | Höchstens 2 cm Überstand und 9 cm überschüssige Hülle |

Der Audit enthält das Werk und elf kombinierte Anbausätze, nicht das kartesische Produkt aller Teile. Für die Hülle gelten die festen Vertices der Spielermodelle, nicht die Abgasflammen. Ein bestandener Audit ist keine Messung jeder ausgefahrenen Animation.

`POD=cinder npm run check:pods` grenzt die Prüfung ein. Der volle Lauf braucht rund 75 s, deshalb im Hintergrund starten. `UPDATE=1` gibt Kandidaten aus, **ohne** den normalen Vergleich. Nur nach bewusster Modelländerung und ohne `POD` schreibt `UPDATE=write npm run check:pods` die Referenztabellen; `HULL=write npm run check:pods` misst [podHulls.json](../../src/game/podHulls.json) neu. Den Diff begründen und danach ohne Schalter vollständig prüfen.
### Körper, die nicht rund sind (02.01.2027, 3ZZR bis 3ZZT)

1. **Zellform im Plan gleich der Form in Blender.** `skin` in `podCells3.ts` bestimmt, wo Anbauteile und Schilder sitzen. Weicht sie ab, schweben sie: Die abgefasten Ecken des Bastion lagen 20 cm unter dem Plan. Dreieck: `DeltaCell` (`forge/cell.ts`) und `Dreikant` (`block_d.py`) rechnen dieselbe Formel. Abstand messen mit `/root/work/tools/ci/abstand7e.ts <id>` auf der CPU-Maschine.
2. **Scharniere folgen der Haut, nicht dem Radius.** Auf einem flachen Körper unterscheiden sich beide um bis zu 15 Grad: in Blender `hinged_on` statt `hinged`, im Plan Winkel und Ort so eintragen, wie Blender sie ausgibt (`HINGE`).
3. **Schilder** mit `signOn(skin, …)` setzen: echte Flächennormale und Krümmung an dieser Stelle.
4. **Eigene Düsenform ohne `flaps()`** muss ihren Kranz selbst melden (`s.rings.push`), sonst fällt `Eigene Bauart` durch.
5. **Nackter Kern bis zum Bug:** Ragt ein Racer mit abreißbaren Teilen weit vor den Einlauf (Schienen des Silex), braucht der Kern selbst dort etwas, das stehen bleibt (Führungsstäbe).
6. **Vierte Stufe** jedes `*_technik` unter 700 Dreiecken, Gitter unter 400: in `COARSE` die Kleinteile weglassen, `thin` kann einzelne Kästen nicht verkleinern.
7. **Dunkle Höfe neben Auflagen:** Auflage an den Rasterlinien des Blechs ausrichten und einen Finger schmaler machen, dann liegt kein Netzpunkt halb darunter (`row` in `blatt_v`).
8. **Zweite Klappenreihe** (Halo-9, 3ZZV): `own: true` an der Klappe, dann ersetzt die Teileauswahl sie nicht. Ein Racer mit Ring und Nadel nennt die innere Haut in `paint.skin`, die Tests messen dann an beiden.
9. **Flacher Körper** (Dorn Manta, 3ZZW): Klappen neben der Mitte hängen im Rahmen der Haut. `at` ist der Winkel, den Blender als `HINGE` druckt, und wenn linkes und rechtes Teil verschieden sind, gehört `same: true` dazu. `lag` nie an einer Lenkklappe. Breite Bleche lackieren: `steel` und `dark` tragen eine gebürstete Maserung, die auf Schuppen wie Holz aussieht.
9. **Klappe im Scheitel** (Tarn, 3ZZU): `spineA` und `spineB` auf einen festen Streifen davor oder dahinter legen, Ruder mit 30 cm Abstand zum Düsenhals.

# Racer: Aufbau, Teile und Schaden

Stand 23.12.2026. Pfade ohne Ordner liegen in [src/game](../../src/game/). [Begriffe](../../CONTEXT.md) · [Design](../../DESIGN.md) · [ältere Konstruktionsnotizen](../verlauf/archiv/handbuch/regeln/pods.md)

## Einen Racer ergänzen

1. **Identität:** `PILOTS` und `PODS` in [data.ts](../../src/game/data.ts) ergänzen, bestehende IDs, Reihenfolge und Werte bewahren. Ein Racer hat einen eigenen Piloten, ein Layout und ein Schadensmodell. Profile beider Spieler und Netzplätze müssen die ID verstehen.
2. **Geometrie:** `podLayouts.ts` legt Motorpositionen, Cockpit, Binderpaare und zusätzliche Kollisionskreise fest. Ein eigener Triebwerkstyp braucht Geometrie und passende Ausdehnung. Den gleichen Aufbau in `podCockpits.ts`, `podEngines.ts` und der Fernsilhouette in `podAssembly.ts` berücksichtigen. Keine Nummerntafeln.
3. **Bewegung:** Haltepunkte für Einlass, Motorkabel, Binder und Auslass im Modell definieren. `podFlaps.ts`, `podNozzles.ts`, `lights.ts`, `podMaterials.ts` und `soundDesign.ts` mit der Konstruktion abstimmen. Öffnungen nicht mit Bauteilen verdecken.
4. **Schaden:** Die IDs der Bruchteile an der Geometrie und in `podDamage.ts` müssen übereinstimmen. Werk, montierte Teile und beschädigte Modelle aus Spieler- und Gegnersicht prüfen.
5. **Abnahme:** Modellwerte, Kollisionsform und Hülle bewusst übernehmen. Das Werksbild mit `factoryFrame(id)` aus dem [Lineup-Harness](../../tools/harness/lineup.ts) erzeugen, unter `src/assets/lineup/<id>.webp` ablegen und gegen die Live-Ansicht abgleichen. Beide Spielerprofile, Auswahlgrenzen und alle Detailstufen abdecken.

**Referenz Cinder:** `PODS[25]`, ID `cinder`, Yara Venn (`yra`), [Axialtriebwerk](../../src/game/cinder.ts). Nicht mit `PODS[16]` (`codex`, Sena Ryde) verknüpfen. Beide Verdichter haben je 32 Schaufeln. Die Werksdüse glüht orange, der Werksbinder violett (`#ad67ff`). Eine geänderte Leuchtfarbe muss beim Gegner in Nah- und Fernansicht ankommen. [Regressionsfälle](../../tools/ci/unit.ts): `ONLY='new racers: Cinder' npm run check:unit`.

## Baugruppen und Detailstufen

`assembleHero` und `assembleRival` in [podAssembly.ts](../../src/game/podAssembly.ts) bauen Geometrie ohne Browser und Rendermaterial. `podModel.ts` bindet Meshes, Material und Animation. Die CI verwendet dieselben Baugruppen. Eigene Geometrie entsorgen, geteilte Bestände nicht pro Pod freigeben.

Entwurfsgrenzen für neue Modelle: maximal 4,6 m halbe Breite, tiefster Punkt höchstens 1,9 m unter dem Ursprung, Ringradius maximal 1,85 m. Die Bodengrenze aus der echten Unterkante des Cockpits ableiten, keinen künstlichen Kiel hinzufügen. Eine bestehende Kollisionsform bleibt auch beim Auswechseln sichtbarer Teile verbindlich.

| Bauart | Segmente | Cockpitdetail |
|---|---|---|
| Spieler, Geometrie 1 / 2 / 3 | 20 / 28 / 40 | 1 / 1 / 2 |
| Spieler, Stufe 4 (Geometrie 3 und `podGeoExtra` 1, Ultra und Extrem) | 64 | 2 |
| Gegner nah, unterhalb Stufe 3 / auf Stufe 3 | 14 / 28 | 0 / 1 |
| Gegner mittel (3A-4, nur auf Anfrage gebaut) | immer 14 (`MID_SEG`) | wie Gegner nah, Stufe 2 |

Stufe 4 wählt `podQuality(gfx)` in `podAssembly.ts`. Runde Bauteile bekommen dort den feineren Umfang nicht über die festen Ultra-Zähler der Baugruppen, sondern zentral in `podKit.ts` (`withTess`): `cyl`, `torus`, `tube`, `lathe` und `loft` vervielfachen ihre Umfangszahl mit seg/40, nach Radius gewichtet (unter 3 cm gar nicht, ab 15 cm voll). Bis Stufe 3 ist der Faktor 1 und nichts ändert sich. Neue Baugruppen schreiben keine eigenen Zähler für Stufe 4, sie bauen wie für Stufe 3.

**Mittelstufe der Gegner (3A-4, 2026-12-26).** `assembleRival(…, kit, withMid = true)` liefert zusätzlich `RivalAssembly.mid`: das Nahmodell in Neutralstellung, eingefroren und zu drei Zeichenaufrufen zusammengefasst, mit den Materialien der Fernstufe (`hull` mit Vertexfarben, `dark`, `glow` als Klon des Fern-Glühens). Sie trägt dieselben Attribute wie die Fern-Geometrien (`uv`, `aLiv`, `color`), weil deren geteilte Materialien sie lesen: ein fehlendes `uv` ist im Browser nur eine Warnung (`Vertex attribute "uv" not found`), kein Fehler, und fällt im Audit nur durch den Attributvergleich auf. Sie enthält Hülle, Stahl, Kupfer, Chrom, Karbon, Dunkles, Rotoren, Cockpit und Pilot; Flammen, Düsenblätter, Lampen und den Glow-Eimer enthält sie nicht, dafür stehen die Abgaskegel und Binderglieder des Fern-Glühens. Sie wird immer aus 14 Segmenten gebaut (`MID_SEG`), auch wenn das Nahmodell auf Stufe 3 steht, damit sie auf jeder Einstellung gleich viel kostet, und **beim Zusammenbau** eingefroren, nicht später: `moveCables` verschiebt sonst die Kabel im `dark`-Eimer des Cockpits. `buildPodModel` baut Gegner mit `withMid`; `podModel.ts` zeigt die Mittelstufe von 48 bis 80 m (mal `podLodScale`), davor das Nahmodell, danach die Fernstufe. Auf ihr gibt es keine Animation (Klappen, Blätter, Binder, Triebwerksschwenk), keine Schadensteile (`partsSwitch`) und keinen Ruß; die Fernstufe hatte das auch nie. **Bekannte Grenzen (Bild, `docs/verlauf/teil3/3A-4b.md`):** (1) Die Mittelstufe steht in Neutralstellung: ausgefahrene Bremsklappen und Lenkausschläge des Nahmodells verschwinden bei 48 m. (2) Hülle und Dunkles nutzen die Materialien der Fernstufe und sind heller und flacher als der Nahmodell-Shader (Farbsprung bei 48 m, kleiner als der zur Fernstufe: 19 bis 24 % weniger abweichende Pixel als bei der Fernstufe). Nur Cinder ist im Bild geprüft. Das behebt erst ein gemeinsames Hüllenmaterial (3B). **Reichweite:** bis 80 m, weil die Mittelstufe bei 105 m flimmert (winzige Details, wenige Pixel) und die Fernstufe dort ruhiger ist. Gemessen mit `lodView` (tools/harness/pods.ts) auf der Radeon Pro VII, WebGPU.
| Gegner fern | Vereinfachte Kontur | Teil des Fernmodells |

- Nur Geometrie mit passenden Attributen und Schattenflags zusammenfassen. Fehlgeschlagene Zusammenführungen sind Fehler. `aLiv` enthält auch Markierungen für Pilotengelenke. Nicht vor dem Binden in `pilotMotion.ts` entfernen.
- Bei Gegnern Stahl/Dunkel und Kupfer/Chrom nur innerhalb einer Bank mit gleichen Schattenregeln kombinieren. `aFinish` erhält die Legierung, `PartRange.finish` den Werkstoff des abgerissenen Teils. Pivot und Indexbereiche erhalten.
- Die Montage legt pro Motorpaar die Kopplung fest. Mehrere Bögen desselben Paars können zusammengefasst werden. Für bewegte Enden die vollständigen Banktransformationen verwenden, nicht die gesamte Verbindung um den Ursprung drehen. Die vier Motoren der Quadra Lumber schweben einzeln, ohne Stützstreben.
- Der Spinner dreht mit dem Verdichter. `shaftAdvance` begrenzt den Winkelschritt relativ zur Schaufelzahl. `flapTarget` öffnet die innere Seite beim Lenken, beide Seiten beim Bremsen und legt die Klappen unter Boost an. `nozzleAperture` verengt die Düse bei Last. Die Austrittsgeometrie, das Abgas und die Lichtquelle müssen dieselbe Position verwenden.

**Schmiede im Triebwerksbau (3A-5, ab 2026-12-27).** `podEngineKit.ts` stellt Teil für Teil von `rbox` und den Drehkörpern auf die Schmiede (`src/game/forge/`) um, über `pb.addForge(key, geometry, matrix, modus)` (Brücke, ADR 0030). Regeln: Der Teil bleibt im selben Eimer (`dark`, `glow`, …) und hat dieselben Außenmaße, die Hülle ändert sich nicht. Er baut nach `seg` wie die Builder (`hi` ab 24, `ultra` ab 40): unter 24 das alte Teil **bit-gleich**, ab 24 Schmiede mit einfacher Fase (etwa gleich viele Dreiecke), ab 40 feine Fase und Schrauben. Kleine Teile bekommen kleine Puffer (`new MB(q, cap)`). Mit jedem Teil ändert sich `pods-baseline.json` nur in den Zeilen der Racer, die es benutzen (`UPDATE=write`, Grund im Bericht `docs/verlauf/teil3/`). Erledigt: `bellyStrip` (3A-5a, [Bericht](../verlauf/teil3/3A-5a.md)), `couplers` (3A-5b, [Bericht](../verlauf/teil3/3A-5b.md)), `cablePylon` (3A-5c, [Bericht](../verlauf/teil3/3A-5c.md)), `roundNozzle` (3A-5d, [Bericht](../verlauf/teil3/3A-5d.md)). `couplers(pb, x, y, z, s, seg = 40)` hat als einziges Teil **mehrere Eimer** (`dark` Gehäuse und Schrauben, `copper` Ring, `glow` Kuppel) und bleibt **in der alten Außenform** (Kegel `r(a) = 0,19 s − 0,4 (a + 0,03 s)` entlang der Flankenachse `a`, Ring bis `a` = 0,084 s, Kuppelspitze bei 0,15 s). Beide Flanken entstehen durch eine reine Drehung um −sd · 90° (kein Spiegeln, die Achse zeigt nach außen). Alle 13 Aufrufer geben ihr `seg` weiter. `cablePylon(pb, topR, z, seg = 40)` (3A-5c, [Bericht](../verlauf/teil3/3A-5c.md)) baut ab 24 Sockel (`dark`), Hülse (`steel`), Kragen (`chrome`) und Schwanz (`dark`) auf der Schmiede, ab 40 mit doppelter Seitenzahl; **Backen und Stifte bleiben die alten schlichten Teile, es gibt keine Schrauben**, weil das Budget es nicht hergibt (je Pylon +86 Dreiecke auf Hoch, +292 auf Ultra; Gasvaro trägt sechs und hat auf Ultra mit Anbausatz nur noch 664 Dreiecke Reserve). Rückgabe `py` und `pylon` in jeder Stufe unverändert. Alle 17 Aufrufer in 8 Dateien geben `seg` weiter. `roundNozzle(pb, rN, z0, L, seg, hi)` (3A-5d, [Bericht](../verlauf/teil3/3A-5d.md)) baut ab 24 Drosselschlund (`dark`, drei Drehkörper: Scheibe, glatter Kegel, Stufe), Glühring (`glow`), Rand (`steel`) und mit `hi` den Kupferring (`copper`) auf der Schmiede mit **genau der alten Dreieckszahl** je Eimer und Stufe (die Baseline bleibt bit-gleich, Gasvaro trägt sechs Düsen und hat auf Ultra nur 664 Dreiecke Reserve); Glühscheibe und Injektorring bleiben die alten schlichten Teile. Die 15 Aufrufer brauchten keine Änderung (`seg` und `hi` waren schon Parameter).

## Cockpit, Teile und Auswahl

Für die Innenansicht das Cockpit um den Augenpunkt skalieren, nicht die Nahgrenze der gesamten Szene verschieben. Kopf und störende Körperteile über die Zeichenbereiche ausblenden, Instrumente und Hände erhalten. `seatCamera` folgt dem unskalierten Rahmen. Für die Kabel die Winde im skalierten Cockpit und den Motorsattel im unskalierten Triebwerk verbinden. Die Projektion der freien Strecke und der Sitz beider Hülsen dürfen beim Wechsel nicht springen. [ADR 0003](../adr/0003-cockpit-camera-enlarges-the-cockpit.md)

`styleChoices.ts` ist eine gespeicherte und übertragene Reihenfolge: nur hinten ergänzen. Die vier Plätze haben je zwölf Ausführungen. `tuneTiers` bildet Schritte 0/1, 2/3 und 4/5 auf die drei sichtbaren Stufen ab. Reine Farbwechsel dürfen die Geometrie nicht verändern. Für Bau- und Vorschau-Caches alle geometriewirksamen Varianten berücksichtigen.

`pickRivals` in [roster.ts](../../src/game/roster.ts) zieht unterschiedliche Gegner ohne die von Menschen gewählten IDs. Menschen dürfen denselben Racer wählen. `rivalKit` bestimmt den Stil aus einem Startplatz-Seed. Bei Online-Rennen bestimmt der Host das Feld.

## Schaden

`applyDamage` verarbeitet Treffer nach Seite und Panzerzone. Ein mittiger Treffer wird geteilt, `'both'` trifft beide Seiten in voller Höhe. Die Schwellen 50, 35 und 20 % beziehen sich auf den Zustand der jeweiligen Bank, bei Mittelteilen auf den niedrigeren Wert. Die Teilemaske bleibt trotz Reparatur und manuellem Reset bestehen. Die Auswirkung auf einen Fahrwert ist pro Wert begrenzt (`FX_CAP`). [ADR 0001](../adr/0001-bruchteile-follow-health-steps.md)

Die intakten Indexbereiche vor dem Ausblenden sichern. Verformungen über `softBody.ts` und `softSkin.ts` auf die Baugruppe übertragen. `wreckage.ts` braucht die tatsächlich gelöste Form und den ursprünglichen Werkstoff. Für Treffermarken die Pose des aktuellen Simulationsschritts (`worldToBody` / `bodyToWorld`) nutzen, nicht die noch veraltete Weltmatrix. Der Binder ist kein abwerfbares Triebwerksteil. `dmgL` und `dmgR` der Darstellung sind Zustandsanteile: 1 bedeutet intakt.

## Audit und Grenzen

Maßgeblich ist [tools/ci/pods.ts](../../tools/ci/pods.ts). Die Vergleichsdaten in [pods-baseline.json](../../tools/ci/pods-baseline.json) sind keine Zielwerte zum Auffüllen. `budgetRef` bleibt unverändert. Die Kollisionskreise und Bodengrenzen bestehender Racer in [pods-shapes.json](../../tools/ci/pods-shapes.json) nicht mit einer optischen Änderung verschieben.

| Prüfung | Grenze |
|---|---|
| Modell mit `budgetRef` | Spieler Geometrie 1 und 2 höchstens 120 % der Referenzdreiecke, Gegner nah auf Stufe 2 höchstens 100 % |
| Modell ohne `budgetRef` | Spieler auf Stufe 2 höchstens 70.000 Dreiecke, Gegner nah auf Stufe 2 höchstens 26.000 |
| Stufe 3 | Spieler höchstens 250.000 Dreiecke / 110 Meshes, Gegner nah höchstens 100.000 Dreiecke. Für nahe Gegner höchstens 60 Meshes. |
| Stufe 4 | Spieler höchstens 500.000 Dreiecke / 110 Meshes, Werk und jeder der elf Anbausätze. Die Hülle gilt auch für Stufe 4. Die Spalte `hero q4` steht nicht in `pods-baseline.json`, nur das Budget wacht darüber. |
| Fernmodell | Höchstens 1.100 Dreiecke und 3 Meshes |
| Mittelstufe (Gegner) | Höchstens 40.000 Dreiecke und 8 Meshes (heute 3), auf Gegnerstufe 2 und 3 gleich, reicher als die Fernstufe, liegt im Kasten des Nahmodells (2 cm Spielraum, mindestens 85 % seiner Ausdehnung je Achse) und trägt nur die Attribute der Fernmaterialien. Spalte `rival mid`, nicht in `pods-baseline.json`. |
| Gemessene Hülle | Höchstens 2 cm Überstand und 9 cm überschüssige Hülle |

Der Audit enthält das Werk und elf kombinierte Anbausätze, nicht das kartesische Produkt aller Teile. Für die Hülle gelten die festen Vertices der Spielermodelle, nicht die Abgasflammen. Ein bestandener Audit ist keine Messung jeder ausgefahrenen Animation.

`POD=cinder npm run check:pods` grenzt die Prüfung ein. `UPDATE=1` gibt Kandidaten aus, **ohne** den normalen Vergleich. Nur nach bewusster Modelländerung und ohne `POD` schreibt `UPDATE=write npm run check:pods` die Referenztabellen; `HULL=write npm run check:pods` misst [podHulls.json](../../src/game/podHulls.json) neu. Den Diff begründen und danach ohne Schalter vollständig prüfen.
# Welten: Spezifikation und Designreferenz

**Nächste Aktion:** Vor jedem Weltsatz (2K bis 2R in [Teil 2](PLAN.PART2.md)) den passenden Abschnitt lesen und daraus drei Lichtproben rendern.

**Zweck:** Eine verbindliche Vorgabe je Planet für Licht, Farbe, Stoffe, Formen, Bauten und Orte. Weicht ein Bild davon ab, gilt diese Datei.

## So sind die Vorgaben zu lesen

- **Himmel:** IDs aus dem Poly-Haven-Katalog (CC0), geprüft am 24.12.2026. Aufbereitung nach Schritt 1F, endgültige Wahl nach Sichtprobe.
- **Tageszeit im Spiel:** Morgen = `dawn`, `sunrise` · Tag = `day` · Abend = `sunset`, `dusk` · Nacht = `night`.
- **Farben:** Albedo (linear) der trockenen Fläche ohne Licht. Erlaubt ist 0,03 (Obsidian) bis 0,85 (Neuschnee), nie reines Schwarz oder Weiß.
- **Dunst:** Dichte je Meter am Boden und die Höhe, in der er auf ein Drittel fällt.
- **Eigene Entwürfe:** Bauten, Wracks, Tiere und Zeichen sind Erfindungen dieses Spiels, mit eigenen Formen und Namen. Ortsnamen aus dem Auftrag beschreiben nur die Aufgabe des Ortes, keine Filmkulisse.
- **Erzählort:** Eine Szene, die ohne Text erklärt, was hier passiert ist.

**Gemeinsame Regeln für alle Welten:**

1. Kein Starttor, keine Tribüne und kein Fels wird zwischen Planeten geteilt.
2. Jede Fläche trägt drei Maßstäbe: Form (Meter), Struktur (Zentimeter), Korn (Millimeter).
3. Alter ist sichtbar: Was unten liegt, ist verschüttet, was oben steht, ist ausgebleicht.
4. Jede Welt hat einen ruhigen, einen dramatischen und einen gefährlichen Lichtzustand.
5. Leuchtfarben gehören Signalen und Gefahren. Landschaft leuchtet nur auf Mustafar und Ilum.

---

## 1. Tatooine

**Leitbild:** Ein ausgeglühter Handelsplanet, auf dem alles zweimal verwendet wird.
**Strecken:** Boonta-Kessel, Mos-Espa-Arena, Dünenpass-Sprint. Themen `desert` und `mesa`.
**Heute:** Orangefarbene Säulen wie aus einer Form, braune Plattenstraße, silberne Tortürme.

| Licht | Himmel | Sonnenhöhe | Stimmung |
|---|---|---:|---|
| Morgen | `syferfontein_6d_clear_puresky` | 6° | Lange Doppelschatten, kühle Senken |
| Tag | `syferfontein_18d_clear_puresky` | 18° bis 40° | Hart, flirrend, ausgebleicht |
| Abend | `qwantani_sunset_puresky` | 4° | Kupferlicht, Staub glüht |
| Nacht | `qwantani_night_puresky` | – | Klar, Lagerfeuer als Marken |
| Sandsturm | `kloofendal_28d_misty_puresky` | 28° | Sicht 80 bis 200 m, orange Wand |

Die Tafelberge (`mesa`) nutzen am Abend `kloppenheim_06_puresky` und `belfast_sunset_puresky`. Beide bereitet das Skript der Demo schon auf.

**Zwei Sonnen:** Hauptsonne warm, zweite Sonne 9° versetzt mit 35 % Leistung und rötlicher. Den zweiten Schatten gibt es nur in der nahen Kaskade.

| Stoff | Albedo | Rauheit | Quelle |
|---|---|---|---|
| Heller Dünensand | 0,42 / 0,33 / 0,22 | 0,95 | `gravelly_sand` (Demo) |
| Salzkruste | 0,62 / 0,58 / 0,52 | 0,80 | `mud_cracked_dry_03` |
| Gebänderter Sandstein | 0,38 / 0,25 / 0,16 | 0,90 | `rock_face_03` (Demo), `sandstone_cracks` |
| Dunkler Tafelberg | 0,22 / 0,12 / 0,08 | 0,88 | `cliff_side` |

**Formen:** Geschichtete Plateaus mit Überhang, windgeschliffene Pilze, Schuttkegel, Sicheldünen mit Rippeln, Trockentäler, ausgetretene Pfade.
**Bausprache:** Gestapelte Frachtmodule und Rumpfsegmente, gegen die Hitze mit Lehm verputzt. Darüber Windtürme, Kühlrippen, Stoffsegel und Kabel. Alles geflickt.
**Startanlage:** Zwei ungleiche Windtürme, dazwischen ein Tragwerk aus dem Rückgrat eines alten Frachters, Sonnensegel, Boxengasse im Schatten.

**Erzählorte:**

- Ausgeschlachteter Frachter, bewohnt, Wäsche zwischen den Spanten.
- Bohrturm, bis zur Hälfte von einer Düne verschluckt.
- Unfallstelle mit frischer Schleifspur und Gedenkpfählen aus Turbinenschaufeln.
- Händlerkarawane mit Zugtieren am Rand der Salzpfanne.

**Pflanzen:** Keine (Vorgabe des Auftraggebers, 26.12.2026).
**Tiere (eigene):** *Dromak*, hochbeiniges Lasttier mit Kühlsegel am Rücken. *Glasläufer*, Schwarm kleiner Echsen, die über Salz huschen.
**Wetter:** Hitzeflimmern ab Mittag, Luftspiegelung auf Salz, Staubteufel (`vortex.ts`), Sandsturm als Front.
**Dunst:** 0,0009 je m, 28 m hoch. Im Sturm 0,02.
**Zerstörbar:** Tonkrüge, Kisten, Zeltstangen, morsche Verkleidung, Sandsteinnadeln.
**Vermeiden:** Kakteen, Westernoptik, Asphalt, sattes Orange.

---

## 2. Ando Prime

**Leitbild:** Hochgebirgskloster am Ende der Welt, still, hell, lebensgefährlich.
**Strecken:** Frostspalt-Ring, Heulerschlucht-Sprint. Thema `ice`.
**Heute:** Blaue, glatte Fläche mit Wolkenflecken, dünne schwarze Nadelbäume, dieselben Tortürme.

| Licht | Himmel | Sonnenhöhe | Stimmung |
|---|---|---:|---|
| Morgen | `snow_field_2_puresky` | 8° | Rosa Gipfel, blaue Schatten |
| Tag | `snow_field_puresky` | 14° bis 25° | Blendend, klare Luft |
| Abend | `qwantani_dusk_1_puresky` | 2° | Kaltes Nachglühen |
| Nacht | `qwantani_moon_noon_puresky` | – | Mondlicht auf Schnee |
| Schneesturm | `kloofendal_overcast_puresky` | – | Weiß in Weiß, Stangenlichter führen |

| Stoff | Albedo | Rauheit | Quelle |
|---|---|---|---|
| Neuschnee | 0,82 / 0,85 / 0,88 | 0,75 mit Glitzern | `snow_02`, vorhandenes `powder` |
| Windkruste | 0,72 / 0,76 / 0,80 | 0,50 | `snow_field_aerial` |
| Gletschereis | 0,35 / 0,52 / 0,62, durchscheinend | 0,08 bis 0,30 | vorhandenes `ice` |
| Schiefer | 0,14 / 0,14 / 0,15 | 0,80 | `dark_rock_02` (Demo) |

**Formen:** Scharfe Grate, Hängegletscher, Schneewechten, Eistürme, vereiste Wasserfälle, Moränen, zugefrorene Seen mit Rissmuster.
**Bausprache:** Gestufte Steinterrassen mit auskragenden Dächern, Metallklammern, Heizrohren und Seilzügen. Alt gebaut, technisch nachgerüstet.
**Startanlage:** Steinportal mit zwei ungleich hohen Türmen, Seile mit klingenden Metallplättchen, Feuerkörbe, dampfende Heizmatten in der Boxengasse.

**Erzählorte:**

- Seilbahngondel, im Eis festgefroren, das Licht brennt noch.
- Lawinenkegel mit herausragendem Triebwerk.
- Meditationsnische mit Steinfigur, frisch vom Schnee befreit.
- Forschungsfunkmast, vom Wind verbogen.

**Pflanzen:** Knorrige Zwergkiefern mit Schneelast, Flechten auf Südseiten.
**Tiere (eigene):** *Firnhorn*, zottiger Kletterer auf Felsbändern. *Schneelerche*, Schwarm, der aus Wechten aufstiebt.
**Wetter:** Leichter bis mäßiger Schneefall mit Glitzern, Böen mit Schneefahnen, Eisnebel, Sturm, dazwischen klare Sonne.
**Dunst:** 0,0008 je m, 60 m hoch. Eisnebel 0,006 in Senken.
**Schneespuren:** Bis 60 cm tief mit Randwulst, vom Wind langsam verfüllt (2I).
**Zerstörbar:** Eiszapfen, Schneebrücken, Holzgeländer, Eisfälle.
**Vermeiden:** Blaues Plastikeis, gleichmäßige Tannenreihen, Weihnachtsstimmung.

---

## 3. Malastare

**Leitbild:** Eine Raffinerie, die über ihre Landschaft hinausgewuchert ist.
**Strecken:** Malastare-100-Sprint, Methan-Derby. Thema `malastare`.
**Heute:** Landstraße mit gelber Mittellinie, olivgrüne Hügel, große grüne Tropfen auf der Linse.

| Licht | Himmel | Sonnenhöhe | Stimmung |
|---|---|---:|---|
| Tag | `overcast_soil_puresky` (Demo) | 35° | Gelbgrau, drückend heiß |
| Abend | `industrial_sunset_02_puresky` | 5° | Schwefelgelb, Fackeln dominieren |
| Nacht | `kloppenheim_02_puresky` | – | Flammen und Positionslichter |
| Gewitter | `mud_road_puresky` | – | Dunkelgrün, Blitze im Gas |

| Stoff | Albedo | Rauheit | Quelle |
|---|---|---|---|
| Öliger Fels | 0,09 / 0,09 / 0,07 | 0,25 bis 0,85 | `dark_rock_02` (Demo) |
| Verkrusteter Boden | 0,16 / 0,14 / 0,08 | 0,85 | `brown_mud_dry` |
| Rostiges Blech | 0,28 / 0,14 / 0,08 | 0,70 | `rusty_metal_04`, `rust_coarse_01` |
| Gitterrost | Stahl | 0,45 | `metal_grate_rusty` |

**Formen:** Schwefelterrassen, schroffe Berge mit ausgewaschenen Rinnen, Methanseen und -flüsse mit Reifrand.
**Methanschleier:** Grüner Dampf steigt in Schlieren von jeder Methanfläche auf, sammelt sich in Senken und fängt Licht. Kräftig grün nur dort, zur Landschaft hin entsättigt.
**Bausprache:** Kugeltanks, Kolonnen, Rohrbrücken, Fackeln. Runde Druckkörper mit Flanschen, dazwischen Leitern und Laufstege in glaubwürdiger Größe.
**Startanlage:** Doppelte Druckschleuse zwischen zwei Kolonnen, Ventile öffnen beim Start, Zuschauer in Druckkapseln.

**Erzählorte:**

- Gesunkener Methantanker, dessen Fackel weiterbrennt.
- Aufgegebenes Arbeiterdorf mit Schutzanzügen an Haken.
- Leck in einer Hauptleitung, erstarrte Kaskade aus Kondensat.
- Pumpstation, von Kristallausblühungen überwachsen.

**Pflanzen:** Bleiche Schwämme, Bakterienmatten in Gelb und Ocker.
**Tiere (eigene):** *Gasblase*, treibendes Schwebetier in Ketten. *Röhrenkrabbe*, putzt Leitungen.
**Wetter:** Giftiger Methanregen mit öligem Film, Nebelbänke, Gewitter mit entzündeten Gasfahnen.
**Dunst:** 0,004 je m, 14 m hoch, über Methan 0,02.
**Zerstörbar:** Fässer (brennen), Ventilköpfe (blasen ab), Laufstege, Glasanzeigen.
**Vermeiden:** Giftgrün auf Fels und Himmel, Straßenmarkierung, Regentour-Optik.

---

## 4. Mustafar

**Leitbild:** Ein Planet, der noch im Bau ist. Boden auf Zeit.
**Strecken:** Magma-Inferno, Aschefall-Sprint. Thema `lava`.
**Heute:** Fast schwarze Fläche mit roten Strichlinien, einheitlich roter Himmel.

| Licht | Himmel | Sonnenhöhe | Stimmung |
|---|---|---:|---|
| Tag | `wasteland_clouds_puresky` | 10° | Rauchgrau mit warmem Riss |
| Abend | `industrial_sunset_puresky` | 3° | Tiefrot hinter Asche |
| Nacht | `kloppenheim_07_puresky` | – | Lava ist die einzige Lichtquelle |
| Aschesturm | `overcast_soil_puresky` (Demo) | – | Dunkelgrau, Glutpunkte, Blitze |

**Lichtregel:** Lava beleuchtet Umgebung, Dunst und Pod-Bauch wirklich (1D, 1G). Kein roter Filter über allem.

| Stoff | Albedo | Rauheit | Quelle |
|---|---|---|---|
| Frischer Basalt | 0,05 / 0,05 / 0,05 | 0,75 | `dark_rock_02` (Demo), `burned_ground_01` |
| Obsidian | 0,03 / 0,03 / 0,035 | 0,05 bis 0,20 | eigene Karte aus Bruchflächen |
| Asche | 0,20 / 0,19 / 0,18 | 0,98 | vorhandenes `ash` |
| Lava | leuchtend, 900 bis 1.250 °C | – | vorhandenes `lava`, neue Strömung (2E) |

**Formen:** Aktive und erloschene Vulkane, Lavaseen mit Krustenschollen, sprudelnde Fontänen, Basaltsäulen, Schluchten, Lavaröhren, Spalten mit Glut in der Tiefe.
**Bausprache:** Hitzeschilde, Keramikkacheln, Kühltürme, Greifer auf Schienen. Automatisch betrieben, keine Fenster. Wenige Bauten, dafür groß.
**Startanlage:** Zwei Kühltürme auf Stelzen, die Strecke hängt als Brücke über erkaltender Schmelze.

**Erzählorte:**

- **Automatenwerk** (die Droidenfabrik des Auftrags, eigener Entwurf): Fließbänder arbeiten seit Jahrzehnten ohne Aufsicht weiter.
- Erkalteter Lavastrom, in dem ein Racer bis zur Kanzel steckt.
- Abgestürzte Erntemaschine, durch deren Rumpf Lava fließt.
- Erloschener Krater mit Schwefelausblühung.

**Pflanzen:** Keine (Vorgabe des Auftraggebers, 26.12.2026).
**Tiere (eigene):** *Glutfloh*, springt in Schwärmen vor Erdstößen aus Spalten.
**Wetter:** Hitzeflimmern überall, Ascheregen, Feuersturm, Erdstöße mit Kamerawackeln.
**Dunst:** 0,003 je m, 40 m hoch, dunkel statt hell.
**Zerstörbar:** Schlackekrusten, Kühlrohre, Obsidiannadeln (splittern spiegelnd).
**Vermeiden:** Leuchtende Linien als Muster, Vollrot, Teufelsoptik.

---

## 5. Baroonda

**Leitbild:** Der Wald hat gewonnen. Alles Gebaute gehört ihm.
**Strecken:** Dschungelfluss-Sprint, Kronendach-Ring. Thema `jungle`.
**Heute:** Baumkronen als gleichförmige grüne Wand, Schlammstraße ohne Übergang.

| Licht | Himmel | Sonnenhöhe | Stimmung |
|---|---|---:|---|
| Morgen | `kloofendal_misty_morning_puresky` | 10° | Nebel in Schichten, Lichtschächte |
| Tag | `kloofendal_48d_partly_cloudy_puresky` (Demo) | 48° | Lichtflecken durch Blätter |
| Abend | `evening_road_01_puresky` | 5° | Bernstein zwischen Stämmen |
| Regen | `mud_road_puresky` | – | Dunkelgrün, dampfend |
| Nacht | `qwantani_moonrise_puresky` | – | Leuchtpilze, Glühschwärme |

| Stoff | Albedo | Rauheit | Quelle |
|---|---|---|---|
| Waldboden | 0,10 / 0,08 / 0,05 | 0,90 | `forest_floor`, `forest_leaves_02` |
| Schlamm | 0,09 / 0,06 / 0,04 | 0,15 nass bis 0,85 | `brown_mud_leaves_01` |
| Bemooster Stein | 0,12 / 0,15 / 0,07 | 0,85 | `mossy_rock`, `rock_pitted_mossy` |
| Ruinenquader | 0,26 / 0,24 / 0,19 | 0,85 | `sandstone_blocks_08` |
| Rinde | 0,13 / 0,10 / 0,07 | 0,90 | `bark_brown_02` |

**Aufbau des Waldes:** Riesenbäume 60 bis 90 m, geschlossenes Dach 25 bis 40 m, Unterwuchs bis 6 m, Bodendecke. Lücken lassen Licht bis zum Boden.
**Formen:** Kalkfelsen mit Höhlen, Flussschleifen, Kiesbänke, Strand, Sumpf, kleine Schwarzwassertümpel, Einsturztrichter, Brettwurzeln.
**Bausprache:** Stufenbauten aus Riesenquadern mit abstrakten, spiralförmigen Reliefs. Darauf Pfahlbauten der heutigen Bewohner mit Seilbrücken und Lampen.
**Startanlage:** Holzplattformen zwischen zwei Riesenbäumen, Lianenseile, Steinstufen als Tribüne.

**Erzählorte:**

- Steinkopf mit Moosbart, halb im Sumpf, ein Baum wächst aus der Stirn.
- Überwucherter Racer, in der Kanzel nistet ein Vogelpaar.
- Eingestürzte Tempelhalle, Regen fällt durch das Dach auf einen Altar.
- Verlassene Vermessungsstation, der Bildschirm flackert noch.

**Tiere (eigene):** *Blattgleiter*, Schwarm segelnder Tiere. *Moosrücken*, ruhiger Riese im Sumpf, trägt eigenes Unterholz.
**Wetter:** Tropenregen mit Dampf danach, Gewitter, Bodennebel.
**Dunst:** 0,003 je m, 12 m hoch, nach Regen 0,008.
**Zerstörbar:** Lianen, Äste, morsche Stege, Tonfiguren.
**Vermeiden:** Palmenallee, einheitliches Grün, Nachbau eines realen Tempels.

---

## 6. Aquilaris

**Leitbild:** Eine Stadt, die mit den Gezeiten atmet, über einer, die unterging.
**Strecken:** Aquilaris-Küstenlauf, Hufeisenriff-Sprint. Thema `aquilaris`.
**Heute:** Asphalt mit gelber Mittellinie und Palmen, wirkt wie eine Küstenstraße.

| Licht | Himmel | Sonnenhöhe | Stimmung |
|---|---|---:|---|
| Tag | `table_mountain_2_puresky` | 12° bis 35° | Türkis, wandernde Wolkenschatten |
| Abend | `rosendal_park_sunset_puresky` | 3° | Perlmutt, Stadtlichter an |
| Regen | `kloofendal_overcast_puresky` | – | Schiefergrau, hoher Seegang |
| Seenebel | `kloofendal_28d_misty_puresky` | – | Baken und Hörner |
| Nacht | `qwantani_moonrise_puresky` | – | Leuchtplankton im Kielwasser |

| Stoff | Albedo | Rauheit | Quelle |
|---|---|---|---|
| Wasser | Tiefenfarbe Blaugrün, Schaum 0,75 | 0,02 bis 0,30 | FFT-Ozean (2E) |
| Strand | 0,30 / 0,26 / 0,19 | 0,10 nass, 0,95 trocken | `coast_sand_01` |
| Riffstein | 0,24 / 0,22 / 0,18 | 0,80 | `coral_ground_02`, vorhandenes `reef` |
| Salzverkrustetes Metall | 0,40 / 0,42 / 0,40 | 0,55 | `green_metal_rust` |

**Seegang:** Wind 5 m/s ruhig, 11 m/s Standard, 19 m/s Sturm. Kämme brechen ab 11 m/s.
**Formen:** Kreideklippen mit Brandungstoren, Riffplatten, Lagunen, Tangwälder, Basaltinseln.
**Bausprache:** Schalenförmige Schwimmkörper mit Segeldächern, Muschelkalk über Metallrippen, Gelenkbrücken. Alles bewegt sich leicht.
**Startanlage:** Hafenbecken zwischen zwei Wellenbrechern, Pontonfahrbahn mit Fugen, durch die Wasser spritzt.

**Erzählorte:**

- **Versunkene Stadt:** Kuppeln unter der Seeröhre, in einigen brennt noch Licht.
- **Grand Arena als Brandungsarena:** Ränge auf Pfählen, Zuschauer auf Booten.
- Gestrandetes Forschungstauchboot in einer Felsspalte.
- Fischmarkt auf Flößen, Netze trocknen an Masten.

**Unterwasser:** Lichtnetze auf Boden und Röhre, Schwebteilchen, Tangwälder, Fischschwärme, große Schatten in der Ferne. Rot verschwindet nach 8 m Tiefe.
**Tiere (eigene):** *Segelrochen*, springt neben der Strecke. *Laternenqualle*, Ketten in der Tiefe.
**Wetter:** Schauer, Gewitterfront, volumetrischer Seenebel.
**Dunst:** 0,0012 je m, 18 m hoch, dazu Gischt an Klippen.
**Zerstörbar:** Bojen, Netze, Glasdächer, Pontonkanten.
**Vermeiden:** Straße, Palmenboulevard, Badeinsel.

---

## 7. Oovo IV

**Leitbild:** Ein Mond, der Gefangene aufbewahrt. Kein Laut, kein Schutz.
**Strecken:** Oovo-IV-Gefängnis, Henker-Sprint. Thema `oovo`.
**Heute:** Asphaltpiste mit farbigen Strichen, Sterne als große runde Punkte.

| Licht | Himmel | Sonnenhöhe | Stimmung |
|---|---|---:|---|
| Standard | Eigener Sternenhimmel mit Asteroidenband und Nachbarplanet | 19° | Hart weiß gegen Schwarz |
| Sonnensturm | wie oben, dazu Leuchten am Boden | 19° | Flackernd, Funken an Metall |
| Schattenseite | Planetenschein | – | Tiefblau, Suchscheinwerfer |

**Lichtregel:** Kein Streulicht, kein Dunst. Schattenkanten hart, Aufhellung nur durch Bodenrückstrahlung und Lampen. Sterne kleiner als ein Pixel, dafür unterschiedlich hell.

| Stoff | Albedo | Rauheit | Quelle |
|---|---|---|---|
| Regolith | 0,12 / 0,12 / 0,115 | 0,97, Rückstrahlung zur Sonne | `moon_01`, `moon_dusted_01` |
| Fels im Krater | 0,09 / 0,09 / 0,09 | 0,90 | `moon_macro_01` |
| Stationsblech | 0,34 / 0,35 / 0,36 | 0,40 bis 0,70 | `metal_plate_02`, Demo-Metalle |
| Sicherheitsglas | dunkel getönt | 0,05 | eigenes Material |

**Formen:** Kraterränder mit Terrassen, Auswurfstrahlen, Rillen, Zentralberge, Findlinge.
**Bausprache:** Wabenförmige Zellentürme, Druckschleusen, Andockarme, Kabelbahnen. Nummern statt Namen, wenige warme Lichter.
**Startanlage:** Hangarschott mit rotierenden Warnleuchten, die Startplätze sind Lastaufzüge.

**Erzählorte:**

- Block 12, aufgerissen, Betten und Tabletts schweben im Trümmerfeld.
- Fluchtspur zu Fuß, die nach 200 m endet.
- Bergbaufahrzeug, von einem Einschlag halbiert.
- Wrack eines Gefangenentransporters mit offener Schleuse.

**Bewegung:** Staub fliegt in Wurfbahnen und fällt ohne Wirbel. In den Schwerelosröhren driften Teile und stoßen an.
**Wetter:** Sonnenstürme und Mikroeinschläge statt Regen und Wind. Weiterhin nicht wählbar, sondern Teil der Welt.
**Zerstörbar:** Sonnenpaneele, Glasgänge, Container, Antennen.
**Vermeiden:** Nebel, wabernder Rauch im Vakuum, bunte Fahrbahnstriche.

---

## 8. Ilum

**Leitbild:** Ein Heiligtum aus Eis, das keinen Besuch erwartet.
**Strecken:** Kristallschlucht-Sprint, Prismen-Ring. Thema `crystal`.
**Heute:** Himmel, Fels und Boden sind lila, Kristalle wachsen wie Zäune. Größte Abweichung vom Auftrag.

| Licht | Himmel | Sonnenhöhe | Stimmung |
|---|---|---:|---|
| Tag | `snow_field_2_puresky` | 9° | Bleich, fern, still |
| Abend | `qwantani_dusk_2_puresky` | 1° | Stahlblau mit schmalem Lichtband |
| Morgen | `qwantani_dawn_puresky` | 3° | Eisnebel, goldene Kante |
| Nacht | `qwantani_night_puresky`, eigenes Polarlicht | – | Grün und Violett nur am Himmel |
| Blizzard | `kloofendal_overcast_puresky` | – | Sicht 40 bis 120 m |

| Stoff | Albedo | Rauheit | Quelle |
|---|---|---|---|
| Gletschereis | 0,40 / 0,58 / 0,66, tief durchscheinend | 0,06 bis 0,35 | vorhandenes `ice`, `snow_04` |
| Harsch | 0,75 / 0,79 / 0,83 | 0,55 | `snow_03` |
| Dunkler Fels | 0,08 / 0,085 / 0,10 | 0,80 | `dark_rock_02` (Demo), kühl abgestimmt |
| Kristall | klar bis milchig, Lichtbrechung | 0,02 | eigenes Material |

**Kristallregel:** Selten und bedeutend. In Höhlen als Adern und Dome, draußen einzeln als Wegmarken. Innenlicht schwach, Farbe wandert zwischen Weiß, Blau und wenig Violett.
**Formen:** Gletscherbrüche, Eisfelder mit Pressrücken, Eisriffe, Spalten, windgeformte Schneezungen, Felsnadeln.
**Bausprache:** In den Berg geschnittene Hallen mit hohen, schmalen Schlitzen. Schlichte Pfeiler, eingelegte Kristallfugen, Türen ohne Griffe. Sehr alt.
**Startanlage:** Windschutz aus Eisblöcken, provisorische Masten, Expeditionszelte mit Wärmelicht. Einzige Anlage, die nur zu Besuch ist.

**Erzählorte:**

- **Hallen der Stille** (der Tempel des Auftrags, eigener Entwurf): Portal, halb zugeweht, Fußspuren führen nur hinein.
- **Holenesh-Schlucht:** engste Stelle der Kristallschlucht, Wände aus durchscheinendem Eis, Wind singt in den Kanten.
- Expeditionslager, vom Sturm verlassen, der Teekessel gefroren.
- Gletscherspalte mit einem Schiff, dessen Umriss durchs Eis schimmert.

**Tiere (eigene):** *Reifmotte*, sammelt sich an Kristallen und stiebt beim Vorbeiflug auf.
**Wetter:** Schneefegen, Eisnebel, Blizzard, klare Kälte. **Regen und Gewitter entfallen** für `crystal` in `environment.ts`. Gespeicherte Auswahl fällt über `sanitizeEnv` auf den Standard der Welt zurück.
**Dunst:** 0,0014 je m, 20 m hoch, Blizzard 0,03.
**Zerstörbar:** Eisnadeln, Kristallspitzen, Zelte, Schneebrücken.
**Vermeiden:** Lila Grundton, leuchtender Fels, Kristallzäune, Fantasy-Glanz.

---

## Abgleich mit dem Auftrag

| Planet | Verlangt | Wo es vorkommt |
|---|---|---|
| Tatooine | Salzseen, Canyons, Plateaus, Trampelpfade, Wracks, zwei Sonnen, Fata Morgana, Staubteufel | Formen, Zwei Sonnen, Wetter, 2K bis 2KC |
| Ando Prime | Eistunnel, Eisseen, Schneewehen, verschneite Bäume, Steintempel, Pulverschnee mit Spuren | Formen, Bausprache, Pflanzen, 2I, 2L bis 2LB |
| Malastare | Methanseen und -flüsse, grüne Schleier, Raffinerien, Giftregen, Gewitter | Methanschleier, Bausprache, 2E, 2M bis 2MB |
| Mustafar | Vulkane, fließende Lava, Obsidian, Asche, Droidenfabrik, Erdbeben, Feuersturm | Formen, Automatenwerk, 2E, 2N bis 2NB |
| Baroonda | Urwald, Sumpf, Tümpel, Strand, alte Tempel, Statuenköpfe, überwucherte Pods, Licht durchs Dach | Aufbau des Waldes, Erzählorte, 2F, 2O bis 2OB |
| Aquilaris | Ozean, Unterwassertunnel, schwimmende Städte, Grand Arena, versunkene Stadt, Seenebel, Unterwasserleben | Seegang, Unterwasser, Erzählorte, 2E, 2P bis 2PB |
| Oovo IV | Krater, Regolith, Gefängnisstation, Schwerelostunnel, Asteroidengürtel, Sonnensturm, Vakuum | Lichtregel, Bewegung, 2Q bis 2QB |
| Ilum | Kristallhöhlen, Gletscher, Eiswüste, Holenesh Canyon, Tempel, Blizzard | Kristallregel, Erzählorte, Wetter, 2R bis 2RB |

## Abnahme je Welt

Eine Welt ist fertig, wenn alle fünf Punkte zutreffen:

1. Startbild ohne Himmel zugeschnitten: Der Planet ist eindeutig erkennbar.
2. Alle Lichtzustände der Tabelle bestehen den Bewertungsbogen aus 1A.
3. Mindestens vier Erzählorte sind aus Fahrersicht sichtbar.
4. Kein Eintrag unter „Vermeiden" findet sich im Kontaktbogen.
5. Albedo-Probe: Gerenderte Flächen ohne Licht weichen höchstens 15 % von der Tabelle ab.

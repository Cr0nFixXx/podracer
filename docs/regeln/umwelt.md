# Umwelt, Licht und Ton

Stand 26.12.2026, neu gefasst mit Schritt 1P. [Grafikkette](grafik.md) · [Fahrphysik](physik-steuerung.md) · [frühere Licht- und Klangabstimmungen](../verlauf/archiv/handbuch/regeln/umwelt.md)

**Fluide (2E):** `lavaCrust.ts` (Schollen, Blasen), `streams.ts` (Bäche aus der Erosionskarte), `liquidVents.ts` (Fontänen, Flammen), `waterfalls.ts` folgt der gezeichneten Wand über `faceOf`. Ändert sich die Wand, folgen die Fälle von selbst. In WGSL sind `pow` mit negativer Basis und `smoothstep` mit vertauschten Kanten undefiniert.

## Zeit, Klima und Wetter

[environment.ts](../../src/game/environment.ts) ist die einzige Quelle für Auswahl, gültige Kombinationen, Beschriftung und Laufzeitwerte. Die Oberfläche fragt `timeOptionsFor` und `weatherOptionsFor` mit der **Themen-ID** ab. `sanitizeEnv` ersetzt Unpassendes durch „Standard der Welt“. Oovo IV hat weder Tagesverlauf noch Wetter.

| Thema | Wetter neben klarem Himmel |
|---|---|
| `desert`, `mesa` | Sandsturm |
| `ice` | Schneeböen, Eisnebel |
| `lava` | Smog, Aschesturm mit Vulkanblitzen |
| `jungle`, `aquilaris`, `crystal` | Regen, Gewitter, Nebel oder Seenebel |
| `malastare` | Methanregen, Methangewitter, Methannebel |

1. `resolveEnvironment` liefert Ausgangszustand, `build` (Bedarf aller erreichbaren Zustände) und `timeline`. Auch später sichtbare Effekte beim Aufbau berücksichtigen.
2. Neue interpolierte Werte an vier Stellen ergänzen: `EnvSnap`, Initialisierung, Übernahme, Mischung. Sonnen- und Mondrichtung nicht bei voller Lichtleistung umschalten.
3. `Game.applyEnv` stimmt Himmel, Nebel, Licht, Sicht, Nässe und Fahrwerte auf die Rennzeit ab. Nässe baut sich schneller auf, als sie abtrocknet.
4. `engineHeat` fasst Klima, Wetter und Dunkelheit zu einem Faktor von 0,75 bis 1,25 zusammen. Der Untergrund kommt in `stepPod` **zusätzlich** dazu. Methanregen heizt, Wasserregen kühlt. Eine niedrige Wetterstufe darf diesen Vorteil nicht entfernen.

## Wetter im Bild

- **Nebelkörper** ([localFog.ts](../../src/game/render/localFog.ts)) stehen an Merkmalen der Strecke, nie zufällig. Neue Arten über `MIST` und `fogBodies`. `FOG_CAP` nicht erhöhen: Ein Gegner im dichtesten Nebel bleibt sichtbar.
- **Sturmfront:** `frontAt` hält 330 m Abstand. Nie über die Fahrbahn ziehen lassen.
- **Belag** ([coat.ts](../../src/game/render/coat.ts)) gilt für das ganze Feld und ist reine Optik. Neue Pod-Materialien über `coated()` führen, sonst glänzt ein Teil im Sandsturm wie gewaschen.
- **Linse:** feine Tropfen aus `visorTile(…, true)`, der größte misst 2,2 % der Bildhöhe. Unter Dächern keinen neuen Eintrag, Restwasser abfließen lassen. Auch Seen und Pfützen benetzen die Linse.
- **Blitze** erhellen Himmel, Boden, Dunst (`AirVolume.flash`) und Staub (`CloudLight.flash`), örtlich und kurz. Keine bildfüllende weiße Blende.
- **Unter einem Dach** gibt es zwei Fragen: Ist der Pod dem Niederschlag ausgesetzt (`cover`)? Wie viel Luft vor der Kamera liegt unter Dach (`cameraShelter`)? Das obere Tunneldeck ist im Freien.
- **Seegang** ([SeaState](../../src/game/seaState.ts)): Wind, Regen und Böen einmal je Simulationsbild. Dünung, Schaum und Spritzwasser folgen derselben Richtung.
- Prüfansichten: `nebel_<dip|canyon|mouth|lake|spray>_<nr>_<abstand>_<höhe>` und `front_<höhe>`. Regen steht in der angehaltenen Prüfseite am Weltursprung, bis `g.particles.update(…)` ihn zur Kamera holt.

## Zwei Sonnen (2K, nur `desert` und `mesa`)

- Alles, was nur diese Welten haben, speist [hotLand.ts](../../src/game/render/hotLand.ts): Nebensonne, Scheibe am Himmel, Licht auf den Staubteufeln. **Keine Luftspiegelung am Boden** (31.12.2026, Issue #33): Aus dem Racer sah sie aus wie ein weißer Schimmer, den man vor sich herschiebt. `isHot(theme)` fragt die Welt ab, `HOT` ist auf allen anderen null.
- Der zweite Schatten ist die **vierte Lage** der Sonnenschatten-Textur. Weitere Schatten ebenso anlegen, nie als eigene Karte.
- Farben auf Tatooine: linearer Albedo nach [PLAN.WORLDS.md](../../PLAN.WORLDS.md). `STRATA` multipliziert auf die Felsfarbe, beide zusammen ergeben den Zielwert. Kein sattes Orange.
- [Staubteufel](../../src/game/dustDevils.ts) halten 55 m Abstand zu jeder Fahrbahn, ein Test prüft es.

## Lesbarkeit

Boden, Hindernisse und Fahrbahnränder bleiben auch nachts, im Unwetter und außerhalb der Lichtkegel erkennbar. Nacht und Unwetter dunkeln nicht doppelt ab. Weiße Welten brauchen Zeichnung: Auf Ando Prime lag die Spanne der Tempoansicht am 26.12. bei 0,9 Blendenstufen, Ziel sind 1,5.

## Lichtquellen

- **Die Nacht im Wald hat eigenes Fülllicht** (31.12.2026, 2OG): `base.id === 'jungle'` in `environment.ts`. Unter Kronen kommt kein Mondlicht an. Ob eine Fahrbahn bei Nacht zu lesen ist, zeigt nur die echte Verfolgerkamera mit Scheinwerfer (`chase_<Sample>` im Prüfstand), nicht die freie Ansicht.
| Aufgabe | Umsetzung |
|---|---|
| Himmel | Fotos je Welt, Stunde und Wetter, siehe [Grafikregeln](grafik.md). `hdrAssets.ts` und `SKY_GRADE` gelten nur für `classic`, Hangar und Dämmerung. |
| Einlass und Positionslichter | [lampSockets und Headlights](../../src/game/lights.ts) passen die Projektoren ans Triebwerk an. Im Nahmodell den bewegten Bänken folgen. Gehäuse pro Szene instanzieren. |
| Licht auf Fahrbahn und im Dunst | Kegel und beleuchtete Stelle am tatsächlichen Ursprung ausrichten. Ausgefallene Seiten liefern keines von beiden. |
| Lokale Schattenlichter | [RaceLights](../../src/game/raceLights.ts) hält zwei Spots vor: Deckenleuchten oder Auslässe. Keine eigene Schattenkarte je Dekolampe. |
| Orientierung | `World.setLight` vor dem Aufwärmen und im Betrieb setzen. Suchscheinwerfer und Flutlicht der Abzweige in `prison.ts` sind eigene Systeme. `turnGuides.ts` liest den Kurvenverlauf. |

## Ton

1. Prüfstand und Rennen nutzen dieselbe Antriebsstimme aus [soundDesign.ts](../../src/game/soundDesign.ts). `testStand` läuft 4,2 s. `driveLoad.ts` liefert die Seitenlast für Klang und Modell.
2. Je lokaler Ansicht ein `AudioFX`. `makeRaceMix` trennt eigene Motoren, Treffer und Warnungen von gemeinsamen Ereignissen. Donner erklingt nur einmal.
3. `boostAlarmLevel` berücksichtigt Hitze und laufenden Boost. Alarm, Temperatur und Motorschaden nicht aus derselben Anzeige ableiten. Keine neuen Audioknoten je Bild.
4. [audio.ts](../../src/game/audio.ts) verträgt Pause, Lautstärke und ausstehende `resume`-Aufrufe beim Beenden. Lokale Pause schaltet stumm, online läuft der Ton weiter. Fehlende Audiofreigabe verhindert keinen Start. [Audio- und Portalproben](tests.md)

## Felsen (seit 26.12.2026, Schritt 2B)

[rockField.ts](../../src/game/rockField.ts) enthält die Formen als reine Rechnung, [rockKit.ts](../../src/game/rockKit.ts) macht daraus Netze und zeichnet sie. `ROCK_WORLDS` ist die Tabelle je Welt: Eigenschaften des Gesteins, acht Türme, acht Steine, vier Tafelberge.

1. **Formen ansehen ohne Browser:** `npx esbuild tools/ci/rocksheet.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/rocksheet.mjs --log-level=error`, dann `node tools/ci/out/rocksheet.mjs lava /tmp/lava.ppm tower,stone`.
2. **Neue Bauart:** Eintrag in `FORMS` mit Körper, Breite und Höhe. Dünne Hälse brauchen `heart`, sonst fehlt nah die obere Hälfte und erscheint in der Ferne wieder.
3. **Form und Drehung immer über `Variety.pick` holen**, nie würfeln. Felsreihen und Steine teilen sich dieselbe Instanz.
4. **Neue Felsen als `RockSpot` in `kit.spots` legen**, keine eigenen Objekte anlegen. `seat` ist der Boden unter dem Stein als Ebene, daran richtet sich die Ablagerung.
5. Das Material trägt `userData.world`: Ein Stein wechselt mit der Stufe seinen Platz im Puffer, steht aber fest in der Welt. Ohne die Kennung flackert die zeitliche Glättung.

## Pflanzen (seit 26.12.2026, Schritt 2F)

- `flora/species.ts` ist die einzige Liste: Eine Welt ohne Eintrag in `FLORA` und `SPREAD` ist kahl.
- **Tatooine (`desert`, `mesa`) und Mustafar (`lava`) bleiben kahl**, Vorgabe des Auftraggebers. Keine Flechten, dürren Zweige oder Kakteen, auch nicht als Teil von Bauten, Streu oder Erzählorten. Oovo IV hat keine Luft.
- Fällt ein Objekt weg, die Würfe behalten (`place` mit `nothing`). Sonst rückt alles, was danach gesetzt wird, an andere Stellen.
- Jede Art muss in einer Welt vorkommen. Beides prüft `ONLY='plants:' npm run check:unit`.

## Bauten

Stand 26.12.2026. Was an der Strecke gebaut ist, entsteht im Baukasten [buildings/](../../src/game/buildings/).

- **Neue Bauteile** in `pieces.ts` aus den Funktionen der Bausprache zusammensetzen (`tongue(theme)`: `pier`, `girder`, `wall`, `leaf`, `beam`, `stone`, `column`), nie eine Form für alle Planeten.
- **Maße** gibt das Rennen vor: Überkopfbauten nur zwischen den Höhen aus `td.overheads`, Arme und Schranken genau so lang wie `armLen`. Der Test „pieces along the road“ prüft beides.
- **Material:** ein Satz je Welt (`buildingSet`), sechs Stoffarten in einem Shader. Farbe und Art stehen im Eckpunkt, neue Texturen sind nicht nötig.
- **Die Waldwelt hat eigene Stoffe** (2OI, 01.01.2027): dort ist 2 Kalkstein, 7 Moos und 8 Holz (`forestStuff` in `skin.ts`). **Art 0 ist lackiertes Blech** und bekommt aus der Nähe Stöße und Nieten, 6 zeigt abgeplatzte Ziegel. Gewachsenes nie als 0 oder 6. Was lebt und leuchtet: Art 4 mit Kanal 4, sonst wird es eine weiße Scheibe.
- **Neue Stoffe im Shader teilen sich die Texturzugriffe**, mit `mix` auf die Koordinate statt einem Zugriff je Stoff. Acht eigene kosteten 5 ms je Bild.
- **Aufschriften** nur mit `strokeText` oder dem Schilderatlas (`signs.ts`) und den erfundenen Marken aus `BRANDS`. Das Alphabet hat keine Umlaute.
- **Bilder ohne Strecke:** `/root/bin/bauten.sh start` auf der GPU-Sandbox. Im Spiel zeigt die Ansicht `vor_<Name>_<Nummer>_<Meter>` das n-te Bauteil eines Namens (`Werbetor`, `Streckenbogen`, `Tunnelportal`, `Pfeiler`).

## Leben (2J)

- **Tiere** stehen in [fauna.ts](../../src/game/fauna.ts), Verteilung und Bewegung in [wildlife.ts](../../src/game/wildlife.ts), **Leute** in [onlookers.ts](../../src/game/onlookers.ts), **Kamerasonden** in [raceEyes.ts](../../src/game/raceEyes.ts), **Fluggeräte** in [flyerGeo.ts](../../src/game/flyerGeo.ts). Nur eigene Entwürfe mit eigenen Namen.
- Höhe immer aus der gezeichneten Fläche (`drawn` in `world.ts`), nie aus `field.heightAt`. Mit `standing(["Dromak", …])` in der Prüfseite nachmessen.
- Bewegung im Shader einer Instanz: `positionLocal` ist schon ein Ort in der Welt. Drehen und Höhenmaße aus `positionGeometry`.
- Prüfseite `fauna.html?view=gross|klein|luft|maschinen|himmel|leute` zeigt die Modelle in 0,4 s. Im Spiel: `tier_<Name>_<n>`, `leute_<n>_<Meter>_<1 = Pod kommt>`, `flyer_porter|ferry|saddler`.

## Dünen, Putz, Energiezaun (2KC)

- **Loser Sand auf dem Gelände** kommt als Lage ins Geländematerial (`duneMap`, `duneLayer` in [duneSand.ts](../../src/game/duneSand.ts)), nie als Fläche darüber. Karte 4 m je Texel, eine Textur. Ab 35° Neigung bleibt der Fels frei.
- **Höhen einer Strecke** ändert `courseLand` nach der Erosion. Immer mit `edgeDist` ausblenden, damit im Umkreis der Straßen nichts wechselt.
- **Lehmputz:** `stuff(farbe, rauheit, 6)`. Für Holz und Stein bleibt 2.
- **Durchscheinende Flächen am Rand** nie füllen: Sie färben den Boden dahinter und lesen sich als Streifen auf der Bahn.
- `bash /root/bin/wer.sh <port> <strecke> <ansicht> <BxH+X+Y>` auf der GPU-Sandbox blendet jedes Bodenmaterial einmal aus und zeigt, welches eine Farbe verursacht.

## Höhlenwände, Raffinerieland (2LB, 2M)

- **An einer Höhlenwand** sitzt alles über `seatOf` in [howler.ts](../../src/game/courses/howler.ts): dieselben Eckpunkte und Beulen wie die gezeichnete Wand (`arc`, `swell`). Eine angenommene Rundung steht bis zu einem Meter daneben.
- **Licht auf der Piste** folgt ihrer Wölbung, `(1 - e²) * 0,2 m` über der Ebene, sonst taucht es zur Mitte hin unter.
- **Raffinerie-Anlagen** hält `PLANT_OFF` 41 m vom Fahrbahnrand fern, breiter als 30 m um ihre Mitte darf keine werden. Neue Anlagentypen in [refineryLand.ts](../../src/game/refineryLand.ts) ergänzen, der Test prüft beides.
- **Giftgrün** auf Malastare nur in Methan, Regen und Blitz. Fels, Boden, Dunst und Lampen prüft der Test `Malastare: rock, ground and light`.

## Dampf, Feuer, Lampenlicht, Fahrkorridor (2MA)

- **Dampf, Rauch, Staub, fallendes Feuer:** `spoutGeometry` und `plumeSkin` in [plumes.ts](../../src/game/render/plumes.ts). Orte im Bezug des Bauabschnitts angeben, der Shader rechnet dessen Lage ein. Mit `beat` bläst eine Quelle im Takt eines Hindernisses (`RACE` läuft mit der Rennuhr).
- **Lampen in Tunneln** über `bakeLamps` und `lampLit`, nie als echte Lichtquelle: Jede Lampe mit Schatten kostet jedes beleuchtete Material eine Textur. Lichtflecken auf der Straße macht `poolSkin`.
- **Wandprofil einer Schlucht** (`faceOf`) kommt in Welthöhen. Für Höhen über der Straße `overRoad(o.faceOf)` nehmen.
- **Fahrkorridor:** Bauteile stehen neben der Straße oder mindestens 15 m darüber, im Tunnel höchstens 2,6 m unter dem Gewölbe. Steigung und Querneigung unter breiten Bauteilen mitrechnen. `clearOfRoads` in `unit.ts` prüft alle Fahrwege, auch die Nebenstrecken.

## Fels unter und neben Straßen

- **Straßen übereinander:** Was Fels zwischen zwei Straßen baut, fragt [wallLid.ts](../../src/game/wallLid.ts), wie hoch er dort stehen darf. Schluchtwände lehnen sich mit der Höhe bis 24 m zurück, Hauben über Unterführungen kippen mit der Neigung der Straße.
- **Flüssigkeit neben Tunneln:** Ein See liegt flach bis zum Ufer. Verläuft ein Tunnel tiefer im Fels daneben, schneidet `dryTunnels.ts` ihn aus.
- **Drehkörper im Baukasten:** `turn` legt die Textur auf Kappen flach auf. Für Lehm nicht, dort laufen die Ziegelreihen um die Kuppel.
- **Dampf unter Tage:** `plumeSkin` mit `inside`, sonst leuchtet er im Tageslicht.

## Lavawelt (2N)

- **Rot kommt nur aus Licht.** Fels, Asche, Kruste und die Schmelze selbst haben keine rote Eigenfarbe. Farbe der Schmelze: `MELT` in `lavaCrust.ts`, sie wird dunkel, bevor sie rot wird. Der Test `lava world` prüft Farbtabellen, Nacht und Sturm.
- **Keine Leuchtlinien.** Lichtbänder entlang der Strecke auf dieser Welt mit `footLamps` (`render/lavaGround.ts`) in einzelne Lampen auflösen. Betroffen waren Leitplanken, Schluchtwände (`scifi.ts`), Tunneldecks und Brückenkanten.
- **Automatenwerke** (`foundryLand.ts`): wenige, große, fensterlose Anlagen. Bewegung folgt allein aus der Weltzeit (`carAt`, `hoist`), nie aus gezählten Bildern.
- **Düster und bedrohlich** (02.01.2027, 2NZB, Issue #43): Der Himmel ist eine Decke aus Rauch (`render/smokeDeck.ts`), kein Foto. Schwarz überwiegt, Orange gibt es nur über den Kratern. Licht je Tageszeit in `UNDER_SMOKE` (`environment.ts`). Wer den Himmel dunkler macht, hebt das Grundlicht der Piste (`sky`) mit an, sonst ist schwarzer Kies nicht mehr lesbar.
- **Asche ballt sich:** `abs(2n − 1)` für runde Körper mit schmalen dunklen Nähten. Glut gehört in die Nähte und erlischt nach 50 bis 150 m. Fallende Asche ist dunkler als der Rauch dahinter.
- **Lampen in Höhlen** haben eine feste Helligkeit. Steigt `exposure`, müssen sie sinken (`hearth`, `coldLining` in `world.ts`).
- **Helligkeit des Dunstes** je Welt über `hazeLevel` in `atmosphere.ts`. `SkyPhotos` nimmt denselben Wert für die Fernkulisse.

## Baroonda (2O)

- **Grün gehört den Pflanzen,** nicht dem Fels und nicht dem Boden. Fels ist Kalkstein, Moos liegt über `mossRock` darauf (`mossy` am Fels, `wooded` am Gelände).
- **Laubtöne** stehen in `FLORA.jungle.hues` und hängen nur vom Standort ab. Rinde wird nicht mitgefärbt.
- **Was am Pistenrand sichtbar sein soll, steht auf der Steinreihe:** `addBorderRocks` liefert die Köpfe (`Perch`). Das Land dahinter liegt oft mehrere Meter tiefer.
- **Muster aus Zellen** (Blätter, Kiesel) nie mit einem einzigen Raster zeichnen: mindestens drei Lagen mit verschiedenen Winkeln, Zellen nicht ganz füllen.
- **Ruinen** nur aus den eigenen Formen in `forestRuins.ts`, Zeichen ist die Spiralscheibe.

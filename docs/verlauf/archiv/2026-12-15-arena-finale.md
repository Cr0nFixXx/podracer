# Arena: drei Racer, Style-Teile und Oberflaechen

## Stand und Wiederaufnahme

Arbeitszweig: `01a279d0-a348-7f10-b551-298310457dbd_Codex-03`, Basis `arena` (`28ef436`). Nach den Resets zuerst [STATE.md](2026-12-17-state.md) und [HANDOFF.md](handbuch/uebergabe.md) lesen. Der Stand des Arbeitszweigs enthaelt die vorigen Codex-Sicherungen; sie nicht erneut importieren. Kein Push auf `arena`.

1. `a487df9` und `5444aa4`: GPT-01 und Silex V3. `1fcc99e` und `3fc3f8d`: Nautil IX und Style-Teile.
2. `84393bb`, `69ce123`, `3ad9e12`: Wetter, Wasser und Gischt. `58a3ef6`, `25383bc`: Schmelze und Kruste. PR #7 brachte diese Aenderungen in `_Codex` (`f790910`).
3. `_Codex-03` enthaelt diesen Merge und `4a51bcc` (Doppelklappen). Nach dem letzten Reset wurde das Spiel erneut im Projektstamm geklont, der vorhandene Stand mit GitHub verglichen und ohne Neuentwicklung fortgesetzt (`7d9a1f4`).
4. `9bc378b` ist die letzte Codeaenderung. `206c072` und `a6f652c` dokumentieren die Tests. Die Abschlussrevision enthaelt nur Dokumentation.

## Erledigt

Der GPT-01 des Viewers wurde als Spielmodell gebaut, nicht als starre Vorschau. Dadurch funktionieren Rotoren, Pilot, Seile, Energiebruecke, Bruchteile, Lackierung und Detailstufen im Rennen. `podFoundry.ts`, `podCockpits.ts`, `podLayouts.ts` und `podDamage.ts` definieren die drei zusaetzlichen Entwuerfe. Die Werksbilder stammen aus dem Showroom. Die alten Racer und ihre IDs bleiben bestehen, insbesondere ist CODEX-01 nicht GPT-01.

| Racer / Pilot | Silhouette und Fahrverhalten | Dreiecke Ultra, Werk | Maximum im Teile-Audit |
|---|---|---:|---:|
| GPT-01 / Iri Kaan | Kryoturbinen, blaue Einlassringe, Kupferleitungen, gute Kuehlung | 80 432 | 96 248 |
| Silex V3 / Zenn Vael | Drei Induktionsschienen, Steuersegel, schnell, knappes Bremsfenster | 69 988 | 85 036 |
| Nautil IX / Tala Ruun | Senkrechte Feldringe, breite Bremskufen, viel Grip und Bremskraft | 91 096 | 107 296 |

Im Hangar unter **Teile** stehen pro Steckplatz 12 Optionen einschliesslich Werk bzw. Klar. Neu sind Gleiter, Radiator, Orbit; Visier, Wabe, Klammer; Schubgabel, Kuehlrohre, Helix; sowie Kupfer, Tiefsee, Opal. Die neun Anbauten koennen lackiert werden. Die drei Glastoenungen sind Materialvarianten. Alle bleiben rein optisch. `styleKey` trennt zweistellige Indizes, damit 1/11/0 und 11/1/0 nicht dasselbe Mesh laden. Bei grossen Luftbremsen hat jede Klappe eine eigene feste Scharnierachse. Geschlossener Abstand: 12 mm.

## Wasser und Schmelze

- `SeaState` glaettet Wind und Regen schneller als die Duenung. Acht Wellenbaender mit zweiter Harmonischer liefern in `terrainMaterial.ts` zusammenpassende Hoehen und Normalen. `liquidDetail.ts` erzeugt zwei getrennte, kachelbare Texturen fuer Kapillarwellen und Basalt. Wind und Regen bleiben auch ohne lokales Feld im Material sichtbar.
- `WaveField` modelliert Druck, seitliche Stroemung, Regenimpulse und mitgefuehrten Schaum. Die beiden Triebwerksbaenke praegen das Kielwasser nach Tempo, Boost und Abstand. `Particles.bowSpray` trennt Schwall, fallende Tropfen und verwehenden Spruehnebel. Feuchte Strasse, Methan und Lava werden nicht gleich behandelt.
- `LavaField` transportiert Impuls, Hitze und die aufgerissene Kruste. Druck, Scherung und Wind beeinflussen Verfluessigung und Abkuehlung. Schollen, Glutadern und ausgeworfene Brocken folgen der lokalen Schmelze. Der feste Lavaboden, Hitzeschild und die Fahrregeln bleiben eigenstaendig.
- **Dynamik: Sand, Wasser, Lava**: Ein und Fein bewegen die lokale Oberflaeche (57 bzw. 97 Spalten, auf Fein zusaetzliche Zwischenzeilen). Aus und Splitscreen verzichten auf lokale Felder. Das Bildfeld ist keine neue Kollisionsflaeche. Grafikoptionen aendern nicht die Fahrwerte.

## Gezielter Eisfilter

Die eingebauten Strahlen allein sehen keine Pod-Unterseiten ausserhalb des Kamerabilds. Deshalb betrifft die Aenderung sowohl die SSR-Aufloesung in `post.ts` als auch das Bild von `LakeMirror`. Die Kennung der reflektierenden Flaeche liegt im blauen Kanal des bereits vorhandenen Materialpuffers. Natuerliche und gebaute Eisfahrbahnen, weiche Uebergaenge und gefrorene Becken werden getrennt von nassen Strassen, Fluessigkeiten und Fahrzeugen markiert.

Vier vorhandene Nachbarstrahlen werden auf Eis nach Treffervertrauen gewichtet. Strahldistanz ist keine Transparenz. Der separate Seespiegel fuer nahe Racer und Baken liefert dagegen vormultiplizierte Farbe und Deckung. Hier werden beide gemeinsam mit vier bilinearen Nachbarproben geglaettet. Keine Aenderung der eingestellten Aufloesung, kein zusaetzlicher Vollbildpass. Nur die Eiswelt baut diese Filter ein. Start und Neuaufbau im Pausenmenue teilen dieselbe Umgebungswahl.

## Geprueft

1. `npm ci`, `npm run harness:build`, `npm run build:web` (89 Dateien, 19 836 661 Bytes), `npm run build` (Einzeldatei mit 25 658 114 Bytes). Einzeldatei offline in Chromium gestartet. Web-Build lokal mit HTTP 200 ausgeliefert.
2. `npm run check`: Typen, 292 Unit-Checks, Audit aller 22 Racer, Simulation aller 17 Strecken und Relay inklusive HTTP 200. Vor dem Filter waren es 291 Tests. Der neue Test `ice reflections:` scheiterte zuerst an der fehlenden Eiskennung. Die Reihe enthaelt u.a. 14 `water:`, vier `melt:` und drei `lava:`-Checks.
3. Web-Build 1280 x 720: neues Profil startet mit GPT-01. Wechsel zu Silex V3, dann Nautil IX. 22 Racer; je 12 Varianten und vier Lackoptionen. Radiator, Wabe, Helix, Opal und Farbe 1 nach Neuladen wieder vorhanden. Frostspalt-Ring im Rennmenue ausgewaehlt.
4. Im kompilierten Harness mit kleinen Texturen, ohne Gegner und mit reduzierter Grafiklast: GPT-01 auf dem Eissee in WebGL2 und WebGPU (Spiegel 0,72), Eisfahrbahn in WebGL2 (kein ebener Seespiegel). Auf Fein mit Boost: Silex V3 im Magma-Inferno, `plough_990_0_92_0.8_0_0_1` unter WebGL2, und Nautil IX auf Aquilaris im Gewitter, `plough_1108_0_96_0.8_0_0_1` unter WebGPU. Keine Shaderfehler.
5. WebGL2-Bildvergleich gegen `4a51bcc` im lokalen Harness. Gleiche Startfolge, Shaderzeit auf 2,125 s fixiert, Tag und klares Wetter, SSR 100 %, Shaderdetail 1, Kamerafilter aus, Renderfaktor 0,78 bei 752 x 422. Ohne fixe Zeit waeren die bewegten Wasserbilder nicht vergleichbar.

| Probe | Geaenderte Pixel |
|---|---:|
| Frostspalt-Ring, `chase_3860_0_45` (Eissee) | 2109 |
| Frostspalt-Ring, `chase_195_0_45` (Eispiste) | 949 |
| Aquilaris, `chase_1125_0_45` (fluessiges Wasser) | 0 |

Der zentrale Ausschnitt des Racers (258 x 107 ab 247/227) war bei beiden Eisproben pixelgleich. Die Zahlen beziehen sich auf diese Stichproben, nicht auf alle Blickwinkel. Die Vergleichsaufnahmen und die Zeitfixierung gehoeren nicht zum Spiel.

## Nicht geprueft

Die Browser liefen auf einem Softwareadapter. Keine Hardware-Bildzeiten oder Sichtpruefung eines kompletten Rennens mit echtem Gamepad. Kein Mehrrechnertest. Die offenen Hardwareproben stehen in [TODO.md](handbuch/aufgaben.md).

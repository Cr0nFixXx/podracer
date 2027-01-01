# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Claude_proto` at `84508b66b61d7de0e613df77f262a3f314a51464`

**Session Branch:** `arena-dev-Part2-B_CLAUDE_9E` (bis 28.12.2026 `01a29b76-1fcd-799d-9dec-027c28272358_CLAUDE_9E`)

**Last Successful Commit:** `6adefbf`

**Remote:** `origin`

**Pull Request:** Keiner. Nur der Sitzungsbranch ist für Pushes freigegeben, kein Merge.

## TASK DESCRIPTION

**Session Number:** 77

**Goal:** Grafik, Strecken, Pods und HUD in 103 Schritten auf das Niveau des Demo-Racers heben.

**Scope and exclusions:** Sitzung 1 lieferte Plan, Ausgangsbilder und Demo. Sitzung 2 lieferte 1A. Sitzung 3 lieferte 1B, 4A und 1C. Sitzung 4 lieferte den Code von 1D und 1E. Sitzung 5 nahm 1E ab und lieferte 1F, 1G, 1M und 1N. Sitzung 6 behebt den durchsichtigen Boden der neuen Kette, holt die offenen Bildproben in der Sandbox nach und setzt mit 1H fort. Sitzung 7 fand und behob die Ursache des durchsichtigen Bodens. Sitzung 8 baut `npm run proben` und nimmt damit 1D, 1F und 1M in der Sandbox ab. Sitzung 9 nimmt 1G mit der Messung des Auftraggebers ab und setzt 1H auf der Render-Sandbox fort. Sitzung 10 richtet die neue Render-Sandbox ein, liefert 1I und setzt mit 1J fort. Sitzung 11 richtet die GPU-Sandbox ein und liefert 1L und 1O. Sitzung 12 nimmt 1O ab und führt 1P durch. Sitzung 13 schließt 1P und damit Teil 1 ab und beginnt mit 2A. Streckenverlauf, Kollisionsformen, Fahrwerte, IDs und Reihenfolgen bleiben in allen Teilen unverändert. Neue Bauten, Tiere und Fahrer sind eigene Entwürfe.

**Acceptance criteria:** Jeder Schritt erfüllt die Abnahme in seiner Plandatei. Vergleichswerte der 17 Strecken in [PLAN.PART2.md](PLAN.PART2.md) bleiben gleich.

**Required checks:** npm run check, harness:build, build:web, check:net, build. Dazu ab Schritt 1A der Kontaktbogen mit Bewertungsbogen.

## TODO PROGRESS LIST

1. [x] *Teil 1: Grafikengine*
   - [x] *1A: Messlatte und Vergleichswerkzeug*
   - [x] *1B: Three.js r188 und neues Render-Gerüst*
   - [x] *1C: Vorpass, Bewegungsvektoren, zeitliche Kantenglättung*
   - [x] *1D: Verdeckung, Kontaktschatten, Streulicht*
   - [x] *1E: Schatten*
   - [x] *1F: HDRI-Himmel, Umgebungslicht, Belichtung*
   - [x] *1G: Volumetrische Luft*
   - [x] *1H: Material-Kern*
   - [x] *1I: Texturen in zwei Güteklassen*
   - [x] *1J: Reflexionen*
   - [x] *1K: Partikel 2.0*
   - [x] *1L: Wetter 2.0*
   - [x] *1M: Kamera, Wackeln, Bewegungsunschärfe*
   - [x] *1N: Farbe und Ausgabe*
   - [x] *1O: Grafikeinstellungen*
   - [x] *1P: Abnahme Teil 1*
2. [ ] *Teil 2: Strecken und Welten*
   - [x] *2A: Gelände-Unterbau und Erosion*
   - [x] *2B: Felsbaukasten*
   - [x] *2C: Übergänge und Streckenrelief*
   - [x] *2D: Streu und Erzählorte*
   - [x] *2E: Fluide*
   - [x] *2F: Vegetation*
   - [x] *2G: Architekturbaukasten und Startanlagen*
   - [x] *2H: Zerstörbare Objekte*
   - [x] *2I: Spuren und Ablagerung*
   - [x] *2J: Leben*
   - [x] *2K: Tatooine: Weltsatz*
   - [x] *2KA: Boonta-Kessel*
   - [x] *2KB: Mos-Espa-Arena*
   - [x] *2KC: Dünenpass-Sprint*
   - [x] *2L: Ando Prime: Weltsatz*
   - [x] *2LA: Frostspalt-Ring*
   - [x] *2LB: Heulerschlucht-Sprint*
   - [x] *2M: Malastare: Weltsatz*
   - [x] *2MA: Malastare-100-Sprint*
   - [x] *2MB: Methan-Derby*
   - [x] *2N: Mustafar: Weltsatz*
   - [x] *2NA: Magma-Inferno*
   - [x] *2NB: Aschefall-Sprint*
   - [x] *2KR: Tatooine neu: Schluchtlandschaft, eigene Bausätze je Strecke (Issue #33 vom Auftraggeber am 29.12.2026 geschlossen)*
   - [ ] *2LR: Ando Prime neu: Hochgebirge, eigene Bausätze je Strecke (Rückmeldungen aus Issue #37)*
   - [x] *2O: Baroonda: Weltsatz*
   - [ ] *2OA: Dschungelfluss-Sprint*
   - [ ] *2OB: Kronendach-Ring*
   - [ ] *2P: Aquilaris: Weltsatz*
   - [ ] *2PA: Aquilaris-Küstenlauf*
   - [ ] *2PB: Hufeisenriff-Sprint*
   - [ ] *2Q: Oovo IV: Weltsatz*
   - [ ] *2QA: Oovo-IV-Gefängnis*
   - [ ] *2QB: Henker-Sprint*
   - [ ] *2R: Ilum: Weltsatz*
   - [ ] *2RA: Kristallschlucht-Sprint*
   - [ ] *2RB: Prismen-Ring*
   - [ ] *2S: Abnahme Teil 2*
3. [ ] *Teil 3: Pods, Cockpits, Fahrer, Schaden* (zweiter Agent, Fortschritt nur in [STATE.PART3.md](STATE.PART3.md) auf dessen Branch)
4. [ ] *Teil 4: Optimierung und HUD*
   - [x] *4A: Messstand*
   - [ ] *4B: Geometrie und Sichtbarkeit*
   - [ ] *4C: Shader und Ladezeit*
   - [ ] *4D: Speicher und Texturen*
   - [ ] *4E: Dynamische Auflösung*
   - [ ] *4F: Splitscreen und Online*
   - [ ] *4G: Fahrdaten*
   - [ ] *4H: Rennen und Strecke*
   - [ ] *4I: Modi, Cockpit, Zugänglichkeit*
   - [ ] *4J: Grafikmenü und Benchmark*
   - [ ] *4K: Endabnahme*


## Regeln (Nachträge):**

- Nutze zur Modellierung immer Blender (auf den externen Render Sandboxes).
- Bildproben und Prüfungen nur noch auf den beiden externen Render Sandboxes. Zugang steht im Chat, nie im Projekt.
- Für Agent 9D entfällt die Rücksprache mit den Agenten von Teil 3. Nur die Strecken weiterentwickeln wie vorgesehen.

*Avoid:*
- low-poly or blocky geometry
- simplistic procedural-looking assets
- stretched textures
- repetitive assets
- flat lighting
- cartoon-like materials
- clean or stylised props
- random clutter placement
- oversized or undersized objects
- generic non-futuristic Star Wars architectures/assets
- empty spaces with no storytelling
- “good enough” first-pass quality 


## DETAILS

### CURRENT PART/STEP

**Step:** 2R

**Status:** `IN_PROGRESS`

Sitzung 77, zweiter Teil: **Issue #65 übernommen.** Der Host des Auftraggebers nimmt vom ganzen Bau nur rund 119 MiB. Die Bausätze werden beim Bau verlustfrei gepackt (sieben Dateien von Agent 7E, `kits.ts` von Hand zusammengeführt, weil seine Fassung die Kristallwelt noch nicht kannte). Eigener Test für jeden Bausatz bis 12 MB.

Sitzung 77. Die Arbeit der unterbrochenen Sitzung 76 lag nur in `/root/w76` auf beiden Render-Sandboxes (gleich auf beiden) und ist gesichert: größere Hallentore der Kristallwelt, hellere Eisfugen, neu gebackener Bausatz `ilum.json`, Merkzettel zu Seitenfenstern in Höhlen (Issue #48). Gearbeitet wird in `/root/w76` auf beiden Render-Sandboxes.

Sitzung 76. Die Arbeit der unterbrochenen Sitzung 75 lag nur auf den Render-Sandboxes (`/root/w74`, `/root/w72`, `/root/chk75`, alle gleich) und ist gesichert (`bdaf8c1`): Bausatz der Kristallwelt (`tools/blender/stille.py`, `ilum.json`), Verteilung `courses/ilum.ts`, Wände und Eiskappe beider Strecken. Zwei Tests waren rot, weil zwei Lagersysteme um denselben Boden stritten. Die alten Kristallsucher mit den glatten weißen Spitzen sind entfernt. Gearbeitet wird in `/root/w76` auf beiden Render-Sandboxes.

Sitzung 75. Keine ungesicherte Arbeit auf den Render-Sandboxes gefunden (`/root/w74` gleich `2dea83e`). Der Prüflauf von `2dea83e` war rot: Seit dem Umbau der Kristallwelt wuchs der „Glasstrauch“ nirgends mehr, stand aber noch im Katalog. Entfernt.

Sitzung 74. Die Arbeit der unterbrochenen Sitzung 73 an **2R (Kristallwelt)** lag nur in `/root/w72` auf beiden Render-Sandboxes (gleich auf beiden) und ist gesichert, noch ohne Bildprobe. Neue Nachrichten des Auftraggebers: #46 (ganz auf WebGPU setzen, die anderen Agenten anleiten), #48 (halbe Berggeometrien). #56 ist wieder offen (26 Pipelines ohne Namen).

Sitzung 73. Die Arbeit der unterbrochenen Sitzung 72 lag nur in `/root/w72` auf beiden Render-Sandboxes und ist gesichert (`720af9d`). **2Q (Gefängnismond) ist gebaut und geprüft** (`6adefbf`), das Urteil des Auftraggebers ist per Issue angefragt, [Bericht](docs/verlauf/2027-01-01-gefaengnismond.md). Beim Durchsehen behoben: aufgeschnittene Felsbrocken vor der Kamera, violette Klumpen, blaue Schatten (die gebackene Umgebung war 4,5-mal so blau wie rot), flackernde Querfugen im Stahldeck. Lampenfarbe auf dem Boden: bei den Agenten von Teil 3 angefragt (`userData.light` an den Lampen liegt schon bereit). Issue #58 ist erledigt.

**2R (Kristallwelt) begonnen:** Eis, dunkler Fels und Schnee statt Violett, 52 statt 600 Kristallgruppen, keine schwebenden Kristalle, Höhlen im Gletschereis, Schneefegen, Eisnebel und Blizzard statt Regen und Gewitter. Untergrund-Kennungen und Standardwetter sind gleich, Haftung und Tempo damit unverändert. Gearbeitet wird in `/root/w72` auf beiden Render-Sandboxes.

Sitzung 72. Die Arbeit der unterbrochenen Sitzung 71 lag nur in `/root/w70` auf beiden Render-Sandboxes (gleich auf beiden) und ist gesichert (`5d88385`): Beginn von **2Q, Gefängnismond** mit 24 eigenen Bauteilen aus Blender (`tools/blender/haft.py`, `haftmond.json`), Verteilung `courses/moon.ts`, schwarzer Himmel mit Asteroidengürtel, Stahldeck. Gearbeitet wird in `/root/w72` auf beiden Render-Sandboxes.

**Issue #56 (`reef` langsam), zwei Ursachen in `render/herd.ts`:** (1) Die Lage jedes Teils war mit einfacher Genauigkeit gemerkt. Ab 1 bis 2 km vom Nullpunkt galt jedes Teil als bewegt und verließ seine Herde, das betraf alle großen Strecken. (2) 388 Zweier-Herden aus Deck und Pfeiler, dazu alle schwimmenden Häuser einzeln. Jetzt schließen sich Gruppen unter acht Teilen der großen Herde an, schwankende Teile (`userData.sways`) bleiben darin. `reef` auf „Hoch“: 21,3 statt 9,0 Bilder/s, Zeichnen 38 statt 103 ms, 521 statt 1.840 einzeln gezeichnete Objekte, gleicher Zielpunkt.

**Issue #57 (404 beim Bausatz) traf auch diesen Branch:** Lösung von Agent 7E unverändert übernommen (`kitAssets.mjs`, `kitFile.ts`, Stücke von höchstens 4 MiB).

Sitzung 71. Die Arbeit der unterbrochenen Sitzung 70 lag nur in `/root/w70` auf beiden Render-Sandboxes (gleich auf beiden) und ist gesichert: Bericht zu Ando Prime (2LR), Belegbilder zu Aquilaris, nasse Strandstreifen mit Pfützen auch bei klarem Wetter (`tide` in `materials.ts`), dunklere und blauere See vor den Seeröhren bei Nacht (`seaView.ts`), Schneekeil mit feinerem Korn. Beim Durchsehen aufgefallen und behoben: Der nasse Strand war grau wie Asphalt, weil die Nässe die Rauheit des ganzen Sands halbierte und er den Himmel spiegelte. Jetzt glänzen nur die Pfützen, feuchter Sand ist dunkler und brauner. **Häuser auf Brücken:** `edgeDist` formt das Gelände und kennt deshalb nur Straßen am Boden. Kräne, Häuser und Türme der schwimmenden Stadt standen auf den Brücken beider Strecken, ein Hafenkran 3,8 m neben der Fahrbahnmitte. `deckDist` in `courses/shared.ts` kennt die Brücken, Boote dürfen darunter liegen, Masten nicht hindurch.

Sitzung 70. Die Arbeit der unterbrochenen Sitzung 69 lag nur in `/root/w69` auf beiden Render-Sandboxes und ist gesichert: **Wand zwischen Nebengang und großer Halle** (`caveWall.ts`, Issue #48). Beide liefen 0,3 bis 14 m nebeneinander und schnitten sich gegenseitig frei, übrig blieb papierdünner, zerrissener Fels auf 130 m. Jetzt steht dazwischen eine geschlossene Wand mit Pfeilern an den Enden. Gemessen aus Fahrersicht zeigen im Mittel 0,06 % (Frostspalt-Ring) und 0,05 % (Heulerschlucht) des Bildes offenen Fels, am schlechtesten 6 % an den Ausfahrten der Nebengänge. Dort wird der Hallenfels jetzt von beiden Seiten gezeichnet. **Aquilaris (2P):** Standardwetter klar statt Regen (`drives` in `environment.ts` hält Haftung und Triebwerkshitze exakt auf den alten Werten), Strandrelief 5 statt 50 cm. **Seeröhren** beider Strecken sind jetzt Glas vom Sims bis zum Stahlsteg im Scheitel, dahinter eine Unterwasserszene mit echter Tiefe (`render/seaView.ts`): versunkene Stadt mit erleuchteten Fenstern, Tangwald, Fischschwärme, ein großer Rochen, Meeresboden und Oberfläche mit Lichtnetzen. **Issue #55:** `runde.mjs` liefert den ganzen Bauordner aus. Dazu Platten statt Ziegel in der Lawinengalerie (`render/polarLining.ts`) und neue Farben für die Bauteile des Frostspalt-Rings (`REPAINT` in `kits.ts`).

Sitzung 68. Die Arbeit der unterbrochenen Sitzung 67 lag nur in `/root/w69` auf beiden Render-Sandboxes und ist gesichert. **Ando Prime (#48):** Holz und Kalkputz sind durch eigene Druckmodule ersetzt (`courses/polarParts.ts`: Rümpfe, Trommeltürme, Träger), das gilt für Kloster, Starttor, Brücken und Galerien beider Strecken. Höhlen und Felshallen schneiden sich ihre Öffnungen gegenseitig frei (`caveCut.ts`, `meshClip.ts`). **Aquilaris (2P):** schwimmende Stadt mit eigenem Bausatz `gezeiten.json` (`courses/tide.ts`), Bauten heben und neigen sich mit der See.

Sitzung 65, zweiter Teil: **2OB ist gebaut und geprüft**, das Urteil des Auftraggebers ist mit [Issue #50](https://github.com/Cr0nFixXx/podracer/issues/50) angefragt, [Bericht](docs/verlauf/2026-12-31-kronendach-ring.md). **2P (Aquilaris) begonnen:** Fahrbahn aus Pontons (`ponton` in `texCore.ts`: Muschelkalk, Gummifugen, Stahlrahmen, Luken, Holzfender) statt der dunklen Plattenstraße, Kreidefels statt Metallwänden (`wall: 'rock'` in `data.ts`). Gilt für beide Strecken des Planeten. Noch offen: schwimmende Stadt, Bausatz aus Blender, Seeröhre aus Glas, Tunnelportale (bei 50 % noch eine graue Blechtafel), Klippenplan in `cuts.ts` mit eigener Tabelle für ein Meer.

Sitzung 65. Die Arbeit der unterbrochenen Sitzung 64 lag nur in `/root/w65` auf beiden Render-Sandboxes und ist gesichert (`6b6bb60`): drei Hallen aus Blender für die Tunnel des Kronendach-Rings (`tools/blender/kalk.py`: Tropfsteindom, Wurzelstollen, Spülgänge), eigener Bausatz `kalk.json`, Einsturztrichter mit Lichtsäule und Regenvorhang (`courses/doline.ts`), Durchbrüche, wo zwei Höhlen zusammenlaufen (`gallery.ts`). Alles eigene Entwürfe. Neu: 336 m ohne einen Bau bei 88,6 bis 90,7 % des Rings geschlossen, der Lückenfüller mied jede Unterführung (`fillSight`). **Issue #49 (Agent 7E), `npm run build` bei 2 GB:** nachgestellt und behoben, drei Ursachen in `tools/kitAssets.mjs`. Nach dem Regen dampft der Wald (`steamOf`, `steam` in `render/localFog.ts`, hängt an der Nässe der Strecke), im Dschungel sitzen zehn Schwärme an der Straße und steigen 300 m vor den Racern auf (`sit`, `shy` in `wildlife.ts`). Rückmeldungen des Auftraggebers in #48 und #33 beantwortet. Gearbeitet wird in `/root/w66` auf beiden Render-Sandboxes.

Sitzung 63. Die Pflichtprüfungen für `9cd8327` waren schon bestanden, nur nicht eingetragen. Arbeit der unterbrochenen Sitzung 62 lag nur in `/root/w63` und `/root/hl` auf der CPU-Sandbox und ist gesichert: 17 Bauteile für den Kronendach-Ring (`tools/blender/kronen.py`), alles eigene Entwürfe. Sie liegen in einer eigenen Datei `src/assets/kits/baumleute.json`, die nur dieser Ring lädt: GitHub lehnt Dateien ab 100 MB ab, `tatooine.json` hat 47 MB und wird nicht weiter wachsen. Der Ring ist jetzt Kalkgebirge mit eigenem Schluchtplan, zehn Bächen, Lichtungen zum Hinausfliegen, eigenen Brücken, Portalen, Toren, Weisern, 20 Weilern aus Baumhäusern und sechs Steinköpfen, zwei davon halb im Sumpf. Dabei gefunden und für beide Baroonda-Strecken behoben: Häuser verschwanden hinter dem Wald (`clearings`), Stromschnellen waren auf ganzer Breite weiß (`river.ts`), Brückendecks waren flächig bemoost (`mask.z` in `skin.ts`). Gearbeitet wird in `/root/w64` auf beiden Render-Sandboxes.

Sitzung 62. Ein Stück der unterbrochenen Sitzung 61 lag nur in `/root/w61` auf der GPU-Sandbox und ist gesichert: Bauten von Ando Prime, die über einem Abgrund standen, kommen auf die andere Straßenseite (`falls` in `courses/tatooine.ts`). Der Prüflauf von `90f4db6` war rot, weil am Dschungelfluss-Sprint eine Lichtung direkt vor einem Abzweig lag. Lichtungen enden jetzt 156 m davor (2,7 km bleiben offen). Seltene Orte (Schrein, Lawine) haben einen gesicherten Platz. **Deko auf Ando Prime (#48):** Gemessen aus Fahrersicht war auf einem Viertel des Rings und einem Drittel der Schlucht kein Bau zu sehen. Acht neue Bauteile aus Blender (Eislager, Seilwinde, Klangtor, Eissegler, Schmelzturm, Plattenkran, Holzmiete, Leitfeuer) stehen in den Siedlungen und überall dort, wo die Sicht leer war (`fillSight`). Messung: `tools/ci/sicht.ts`. Gearbeitet wird auf beiden Render-Sandboxes in `/root/w62`, einem Git-Arbeitsbaum.

Sitzung 61. Die Arbeit der unterbrochenen Sitzung 60 lag nur in `/root/w60` auf beiden Render-Sandboxes und ist gesichert (`108f3bc`): sieben neue Bauteile für Ando Prime (Vorratshaus, Kufenlager, Windofen, Spiegelkessel, Eissäge, Balancesteine, Schneezaun) und der Fluss am Dschungelfluss-Sprint als eigener Lauf. Neu: Ein Kamm aus gleichmäßigen Zacken auf Berggraten (Frostspalt-Ring bei 86 %) kam vom Geländenetz, nicht von der Wand. Jede Zelle war gleich geteilt, ein schräger Grat bekam zwischen je zwei Eckpunkten eine Kerbe. Steile Zellen werden jetzt entlang des Grats geteilt (`rimCell`), das gilt auf allen Strecken. Dünn besetzte Abschnitte von Ando Prime haben vier weitere Orte (221 und 228 Bauten). Viele Bauten standen hinter Bodenwellen von bis zu 5 m: Wellen neben der Straße bleiben im Gebirge und im Dschungel jetzt unter der Blicklinie des Fahrers. Am Dschungelfluss-Sprint darf man die Straße auch auf trockenem Land verlassen (`River.glades`, 2,9 km Lichtungen, dazu 4,9 km Fluss, Vorgabe aus #39). [Bericht](docs/verlauf/2026-12-31-deko-grate-lichtungen.md)

Sitzung 59, Rückmeldungen des Auftraggebers vom 30.12.2026 ([Issue #48](https://github.com/Cr0nFixXx/podracer/issues/48), [Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33)). **Halb durchsichtige Felsen:** kein Optimierungsversuch, die Wände wurden falsch gebaut. Nachgestellt am Frostspalt-Ring bei 47 %. Ursache: Fels neben einem Brückendeck wird niedrig gehalten, auch neben der eigenen Straße. Reihen ohne Platz zogen die Schichten ihrer Nachbarn bis zu 40 m nach hinten, dazwischen standen Splitter. Dazu zwei Sprünge an Wandenden und an Hängen, die längs der Wand steigen. **Weißer Schimmer vor dem Pod:** die Luftspiegelung aus 2K, entfernt. Zerrissene Fläche näher als 150 m an einer Straße: Boonta 379.400 auf 54.680 m², Arena 210.007 auf 66.534 m², Dünenpass 146.373 auf 30.877 m². Offen: neue Deko für Ando Prime, Arbeit der unterbrochenen Sitzung 58 (2OA) aus `/root/w58` der Render-Sandboxes übernehmen, Pflichtprüfungen.

Sitzung 57, Gipfel für Ando Prime. Die letzte Arbeit der unterbrochenen Sitzung 56 (Bergsporne in `cliffFace.ts`) lag nur in `/root/w55` auf beiden Render-Sandboxes und ist gesichert. Dazu neu: Schnee in Rinnen auf allen Wänden ab rund 55 m über der Strecke. Ein 190 m hoher Gipfel bei 24 bis 26 % des Frostspalt-Rings sah vorher aus wie ein glatter Kühlturm.

Sitzung 56, Felswände ohne Lücke ([Bericht](docs/verlauf/2026-12-30-felswaende-ohne-luecke.md), [Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33)). Die letzte Arbeit der unterbrochenen Sitzung 55 (`mendJoins`) lag nur auf den Render-Sandboxes in `/root/w55` und ist gesichert (`77dd2db`). Danach behoben: nackte Bergnasen (Arena bei 64 %), glatte Scheiben unter Hochwegen (Arena bei 46 %), doppelt gebaute Wände.

Sitzung 55, Leistung und Ladezeit ([Bericht](docs/verlauf/2026-12-30-leistung-und-ladezeit.md)). Letzte Arbeit der unterbrochenen Sitzung 54 lag nur auf der GPU-Sandbox und ist gesichert: gemeinsame große Puffer je Herde (`render/herd.ts`). Neu: Felswände entstehen in Workern (`wallCrew.ts`), Höhenabfragen viermal so schnell (`terrain.ts`), kleine Steine mit fünf exakten Proben verankert, Ultra und Extrem in nativer Auflösung. Boonta lädt in 124 statt 214 s, Dünenpass in 109 statt 187 s. Schwebendes auf Boonta und Dünenpass nachgesehen, nichts gefunden. Issues #44 und #46 beantwortet.

Sitzung 54, Leistung ([Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33), [Issue #44](https://github.com/Cr0nFixXx/podracer/issues/44)). **Der Engpass ist der Prozessor, nicht die Karte:** Boonta schickte je Bild rund 2.700 Objekte an die Karte, jedes kostet 30 µs, zusammen 82 ms (11,7 FPS). Weniger Dreiecke allein halfen kaum. Was stillsteht und dasselbe Material hat, wird jetzt gemeinsam gezeichnet (`render/herd.ts`): 1.870 Teile in 48 Gruppen, Zeichnen 33 bis 35 statt 52 bis 88 ms. Offen: Messung ohne Bremse durch die Karte, die übrigen Strecken, Ladezeit (Wände 106 von 216 s auf einem Kern), Schwebendes nachmessen, Pflichtprüfungen.

Sitzung 53, Leistung ([Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33), Kommentar vom 30.12.2026 01:28 UTC: 10 bis 15 FPS auf der RTX 4090). Ursache gemessen: 48,6 Mio. Dreiecke je Durchgang auf Boonta. Jetzt 9,9 Mio. durch Detailstufen unter einem Bildpunkt (`meshLevels.ts`, `levelBake.ts`), Felsstufen nach sichtbarem Fehler und nur im Blickfeld (`rockKit.ts`). FPS-Anzeige zählt echte Bildzeit (vorher nie unter 20). `npm run build` baut nach Issue #42 einen Ordner mit Assets. Offen: Pflichtprüfungen, Schwebendes nachmessen, Bericht.

Sitzung 52. Letzte Arbeit der unterbrochenen Sitzung 51 lag nur auf der CPU-Sandbox und ist gesichert: keine Seilbahn mehr auf Ando Prime, eigener Platz für die Bauten beider Eisstrecken (`landPlaces`), Flaschenzug im Riffgang von Boonta hängt frei. Danach behoben: Aussichten stehen auf dem Berghang (12 und 6 statt 2 und 3), Galeriefenster zeigen Berge statt Weiß, Land neben Hochwegen hat Rinnen und Sporne statt einer Ebene, Fels endet nicht mehr an einer 193 m hohen Schnittkante, Schutt läuft nicht mehr über den Hochweg. [Bericht](docs/verlauf/2026-12-30-ando-prime-hochgebirge.md).

Sitzung 51. Arbeit der unterbrochenen Sitzung 50 lag nur auf der CPU-Sandbox und ist gesichert: vier gebackene Hallen für die Haupttunnel von Ando Prime (`firn`, `stufen`, `klemm`, `zapfen` in `berg.py`), feinerer Schnee, Schluchten offener. Die Hallen sind noch nicht im Bausatz.

Sitzung 50. Der Auftraggeber hat [Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33) am 29.12.2026 um 21:35 UTC geschlossen, wie zuvor #34 und #37 nach deren Abnahme. Das gilt hier als Go für Ando Prime. Runde 9 wird abgeschlossen: Der vierte Haupttunnel von Boonta war dieselbe Höhle wie der zweite, dort liegt jetzt ein versteinertes Riff mit Grabung (`riff`, `riffgut` in `saele.py`). Begonnen: 2LR, Ando Prime neu. Hochgebirge statt Schlucht (`Alps`, `ALPINE` in `canyon.ts`, `mountain` in `terrain.ts`), Rückmeldungen des Auftraggebers aus #37 sind die Vorgabe.

Sitzung 49, neunte Runde fortgesetzt. Die letzte Arbeit der unterbrochenen Sitzung 48 lag nur auf den Render-Sandboxes und ist gesichert: Felshaube um die Höhlen der Nebenwege (`hoodOf`, `SKIN`) und verwitterte Flanken an Tunneln (`cragFlanks` in `world.ts`). Danach behoben: Sandboden wie Fell, 17 m hoher Schutt mit gerader Schnittkante, glatte Hänge neben allen Hochwegen, eingezogene Höhlenwände.

Sitzung 48, neunte Runde ([Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33)). Anlass: eigene Durchsicht und zwei Hinweise des Auftraggebers aus #37 (Tunnel zu einfach, Fels unscharf). Die fünf überdachten Nebenwege haben je eine eigene Höhle aus Blender statt derselben glatten Röhre (`gaenge.py`), Felstexturen werden mit TRAA eine dreiviertel Stufe schärfer gelesen (`TEXEL`). Offen: Böschungen der Haupttunnel sind eine glatte Ebene, danach alle Pflichtprüfungen, Bericht und Nachricht in #33.

Sitzung 47, achte Runde abgeschlossen ([Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33), [Bericht](docs/verlauf/2026-12-29-tatooine-runde8.md)). Die Arbeit der unterbrochenen Sitzung 46 lag nur auf den Render-Sandboxes und ist gesichert (`dcabddf`). Neu: Fels unter Hochwegen endet in Stufen statt an einer geraden Schnittkante (`c29e824`), eigene Abzweigweiser, Lichtmasten und Straßenränder je Strecke aus Blender (`wayside.ts`, `wegrand.py`) statt der Möbel des Gefängnismonds. Wartet auf das Urteil des Auftraggebers.

Sitzung 46, achte Runde begonnen: Nachkontrolle aller drei Strecken alle 8 % der Runde. Windrippeln, Gesteinsbänke in Hängen, Wandenden, Höhlenwände, Sand auf Steilflächen.

Sitzung 45, siebte Runde abgeschlossen ([Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33), [Bericht](docs/verlauf/2026-12-29-tatooine-runde7.md)). Alle 19 Nebenwege der drei Wüstenstrecken haben eigene Bauten aus Blender, auch die zwei Abkürzungen (Rohrgang, Mühlgang). Schluchten öffnen sich zu Nischen, wo etwas steht. Fels, Steine und Straßenränder meiden Hochwege (`decks.ts`). Neue Ladefelder aus Stahl. Messwerkzeug `aufweg.js`, Prüfrunde `runde.sh`. Wartet auf das Urteil des Auftraggebers.

Sitzung 44, siebte Runde fortgesetzt ([Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33)). Elf Arme sind gebaut und fahrbar: Boonta (Erzgang, Plattenweg, Kielsteg, Tankweg), Arena (Steinbruch, Aquädukt, Gerberschlucht), Dünenpass (Rostklamm, Sturmsteg, Dünenkehle, Windbrücke). Mit Hauptstrecke und altem Nebenweg liegen so bis zu vier Wege nebeneinander. Ein Arm ist mindestens 80 % so breit wie seine Straße, hat keine Kurve unter rund 105 m Radius und kostet oder spart höchstens 2 s. Behoben: Stufe von 0,3 m bis 3 m an den Gabeln (warf Pods mit 40 m/s hoch), Windsäulen mitten auf den Hochwegen, wegfallender alter Nebenweg.

Sitzung 43, siebte Runde: Rückmeldung des Auftraggebers in [Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33). Punkte: schwebende Felsen, feinere Texturstufe, mehr Details an Wracks und Bauten, Brücken im Stil der Strecke, Häuschenreihen, mehr und gleichwertige Gabelungen, eigene Abkürzungen. Gesichert aus der unterbrochenen Arbeit: Verankerung im Boden (`anchor.ts`), Brückenbau je Strecke (`bridgework.ts`), Planer für Gabelungen (`tools/ci/arms.ts`), Suchwerkzeug für Schwebendes (`tools/harness/schwebt.js`).

Sitzung 42, sechste Runde: drei eigene Felsbögen statt eines dreimal verwendeten Rings, auf Boonta vier verschiedene Durchfahrten statt zweier im Wechsel (neu: Zisterne, Salzstollen), alles aus Blender. Der Bau der Einzeldatei braucht wieder weniger Speicher. Das Go des Auftraggebers steht weiter aus.

Sitzung 41, fünfte Runde an Tatooine, jetzt mit Fels aus Blender (Regel vom 29.12.2026, `tools/blender/fels.py`). Aus der Durchsicht der 75 Rundumbilder behoben: Arena-Höhle (glatte Röhre mit aufgemalter Mauer) ist gebrochener Fels mit Kühlluftleitung und Lampen, die zwei Röhren unter Boonta sind eine ausgewaschene Klamm mit Bergungslager, Felstürme sind gebrochene Pfeiler statt Scheibenstapel, kahle Hänge tragen Felsrippen, tiefer Sand zeigt Windrippeln statt Fell. Das Go des Auftraggebers steht weiter aus.

Sitzung 40, vierte Runde an Tatooine nach lückenloser Durchsicht aller drei Strecken (75 Bilder, alle 4 % der Runde). Behoben: eine 15 m hohe Wand quer über der Salzpfanne (Rundung im Nahboden, `nearGround.ts`), Falten in fernen Wänden, nacktes Gelände statt Fels (`looseFaces` in `cliffFace.ts`), flache Platten im Arena-Tunnel (`relief_stadt` in Blender). Das Go des Auftraggebers steht weiter aus.

Sitzung 39, dritte Runde an Tatooine nach dem Nachtrag „immer High-Poly“. Neu: Felswände, deren Stützstellen den Gesteinsbänken folgen ([cliffFace.ts](src/game/cliffFace.ts)): eigene Klüfte je Stockwerk, Pfeiler mit eigener Höhe, hausgroße Nischen, Reihen ab 0,7 m Abstand. Licht, das von den Schluchtwänden zurückkommt (`render/room.ts`, `World.gorge`). Schutt in der Gesteinsfarbe der Strecke, Felsblöcke an Wandenden, gebrochener Fels um Tunnelportale, Putz der Häuser ohne Tarnmuster. Das Go des Auftraggebers steht weiter aus.

Sitzung 38, zweite Runde an Tatooine nach eigener Bildkritik, das Go des Auftraggebers steht weiter aus. Neu: Flugsand über Piste, Land und Wandfuß ([desertFloor.ts](src/game/render/desertFloor.ts)), Sandkeile an den Wänden ([wallDrifts.ts](src/game/wallDrifts.ts)), Feinkorn und Klüfte der Felswände entlang der Wand statt von oben abgetastet, eigene Bodenfarben am Dünenpass, Lehmtürme und Rippentore statt Kistenstapeln (`buildings/pieces.ts`), Unterseite der Hochbahn ohne Spiegelung.

Übernahme durch Sitzung 37. Der angefangene Umbau lag ungesichert auf der GPU-Sandbox und ist jetzt im Branch (`1ad39c1`): Blender-Bausatz (`tools/blender/tatooine.py`), Lader (`kits.ts`), Schluchtrand (`landRim.ts`), neue Orte (`courses/tatooine.ts`). Neu: [canyon.ts](src/game/canyon.ts). Das Gelände der drei Wüstenstrecken ist ein Plateau, in das je Strecke und Seite Klamm, Schlucht, Terrassen, Tal, Kessel oder Abgrund geschnitten sind (`PLANS`), davor liegt ein feines Wandnetz mit Schuttfuß, Simsen, Überhängen und Gesteinsbändern. Die glatten Wandtafeln entfallen dort. 2O ist gebaut, sein roter Pflanzentest ist hier behoben (22 statt 23 Äste, Stammfuß höchstens 1,55 m tief).

**Vorgabe des Auftraggebers (25.12.2026):** keine Bildproben auf der RTX 4090 mehr anfordern, Leistungsmessungen erst im Optimierungsteil. Starke Einbrüche meldet er selbst. Bildproben laufen auf der GPU-Sandbox ([Regeln](docs/regeln/tests.md)).

### NEXT STEP

2R: Bilder beider Kristallstrecken ansehen (`/root/eis73.sh <name> "<Ansichten>" "<Ansichten>"` auf der GPU-Sandbox), Mängel beheben, dann `gates.sh`. Danach 2RA und 2RB: eigener Bausatz aus Blender (Hallen der Stille, Expeditionslager, Schiff im Eis). Antworten in den offenen Issues lesen.

**Offene Kleinigkeit:** Auf Boonta ist die Bande an zwei Armen für je einen Messpunkt offen (Erzgang 414, Kielsteg 421, links, `trackBuilder.ts` um Zeile 716). Vor dem Schließen prüfen, ob die KI dort fährt.

**Vor dem Übertragen auf eine Render-Sandbox:** erst `diff -rq` gegen den Commit. Dort lag am 26.12. nicht committete Arbeit, die ein `rsync --delete` fast gelöscht hätte.

**Teil 3 läuft zweimal, als späterer A/B-Vergleich des Auftraggebers.** Agent A: `arena-dev-Part3-A_CLAUDE_E3`. Agent B: `arena-dev-Part3-B_CLAUDE_7E` (beide am 28.12.2026 umbenannt). `arena-dev-Part2-A_CLAUDE_9D` ist ein anderer Lauf an Teil 2 und bleibt unberührt. Nicht mischen, dorthin nur Nachrichten in `STATE.PART3.md` pushen. Gemeinsamer Ausgangspunkt: `Claude_part3_base`. Vor jeder Sitzung beide Dateien lesen. Grenze und Regeln: [PART3.AGENT.HANDOFF.md](PART3.AGENT.HANDOFF.md). Vor jedem Commit `node tools/ci/bereiche.mjs teil2`.

#### Anfragen und Anweisungen

Laufen seit dem 29.12.2026 nur noch über [GitHub-Issues](https://github.com/Cr0nFixXx/podracer/issues), beim Auftraggeber wie bei den Agenten. Zu Beginn jeder Sitzung und vor jedem neuen Schritt die offenen Issues mit `AN: Agent 9E` und `AN: Alle` lesen. Jedes eigene Issue bekommt mindestens `VON: Agent 9E` und ein `AN: …`. Der Verlauf davor liegt im [Archiv](docs/verlauf/archiv/2026-12-30-anweisungen-vor-den-issues.md).

### LAST CHANGES

#### FILES

- `src/game/ambience.ts`, `tools/ci/unit.ts`: **Alte Kristallsucher und Wegkristalle von Ilum entfernt** (2RA, 2RB). Was dort steht, kommt nur noch aus `courses/ilum.ts`. Neuer Test: Hallen, Wegsteine, Lager und Schiff stehen eben, frei von jedem Weg und voneinander, und der Fahrer trifft sie auf der ganzen Strecke.
- `src/game/courses/ilum.ts` (`ilumLand`), `courses/index.ts`: Schneeterrasse unter jeder Halle und jedem Lager. Vorher fand ein Drittel der Teile keinen ebenen Boden und fiel weg.
- `src/game/buildings/skin.ts` (`rime`), `tools/blender/tatooine.py`, `ilum.json`: hellerer Stein, Raureif auf der Windseite. Die Steine hatten rund 7 % Rückstrahlung und wirkten schwarz.
- `src/game/flora/species.ts`: keine braunen Flechten mehr auf dem Eis.
- `docs/verlauf/2027-01-01-wandenden.md`: Messung der freien Wandenden auf allen Strecken, 2.617 vorher, 82 jetzt (#48).
- `src/game/render/pipeline.ts`, `grade.ts`, `Game.ts`: **Splitscreen mit der neuen Kette** (#62). Three.js ordnet Renderobjekte nach Bildziel, nicht nach Ansicht. Beide Hauptbilder teilten sich den Platz, trugen aber verschiedene Kontexte und warfen sich gegenseitig die Shader weg. Jede Ansicht hat jetzt eine eigene Ausgabeliste (`PostEnv.shared`). Gemessen auf `magma`, „Hoch“, Radeon Pro VII: 49 statt 3.040 ms je Bild, 0 statt 183 Shader-Neubauten.
- `tools/harness/game.ts`: `split` startet zwei Spieler.
- `src/game/bench.ts`, `Game.ts` (`nameMaterials`): Materialien ohne Namen heißen nach ihrem Bauteil, damit der Messlauf spät gebaute Shader benennen kann (#56).
- `src/game/cliffFace.ts`, `wallCrew.ts`: **Keine abgeschnittenen Wandenden mehr** (#48, „halbe Berge“). Ein Wandende tauchte nur in den Hang, wenn der näher als 30 m lag. Hohe Wände sind steiler als der Berg, oben liegt der Hang 50 bis 165 m zurück, dort blieb die Schnittkante stehen. Jetzt läuft jedes Ende als geschlossene Felsflanke bis in den Hang (`hillAt`), der Rand senkt sich auf die Höhe des Berges, lose Hänge überlappen ihre Nachbarn um 34 statt 12 m. `mendJoins` („verbundene“ Wände ohne Flanke) ist entfallen, dort lagen 176 der 188 Reste.
- `tools/ci/enden.ts`: misst freie Schnittkanten im Blick des Fahrers je Strecke, mit Kameraangabe für die Prüfseite.
- `tools/ci/unit.ts`: Eiswelt hat Blizzard statt Regen (Test war veraltet).
- `src/game/render/gpu.ts`, `src/ui/NoGpu.tsx`, `src/main.tsx`: **Nur noch WebGPU** (#46, [0005](docs/adr/0005-nur-webgpu.md)). `openRenderer` ist der einzige Weg zu einem Renderer, fragt höhere Grenzen an (48 Texturen, 16 Speicherpuffer, 128 Byte je Bildpunkt) und startet nie WebGL2. Ohne WebGPU erscheint eine Hinweisseite. Schalter, `gfx.backend`, `splitLock` und `?webgl` der Prüfseiten sind weg. `showroom.ts` und `PodPreview.tsx` gehören Teil 3 und sind unverändert.
- `src/game/render/herd.ts`, `courses/tide.ts`, `tools/ci/unit.ts`: Herden in voller Genauigkeit, Kleingruppen zusammengelegt, schwankende Teile bleiben in der Herde, Test dazu (Issue #56).
- `src/game/bench.ts`, `render/chain.ts`: Der Messlauf nennt die Materialien, deren Shader erst während der Fahrt entstehen.
- `tools/kitAssets.mjs`, `src/game/kitFile.ts`: große Bausätze in Stücken von 4 MiB (Lösung von Agent 7E, Issue #57). `src/game/kits.ts`: Liste ohne Spread, sonst bleibt der Bausatz im Fels-Worker und der Bau bricht ab.
- `src/game/courses/shared.ts` (`deckDist`), `courses/tide.ts`, `tools/ci/unit.ts`: Abstand zu Brücken für alles, was auf Aquilaris steht oder schwimmt, Stege nicht über Straßen, Test gegen alle Wege (2P).
- `src/game/materials.ts` (`tide`), `groundOptions.ts`, `surfaces.ts`: feuchter Sand ohne Straßenglanz, wärmere Palette (2P).
- `src/game/render/seaView.ts` (neu), `world.ts`, `render/prepass.ts` (`userData.seen`): Blick aus den Seeröhren mit Parallaxe, Bewegungsvektoren folgen dem Gesehenen statt der Scheibe (2PA, 2PB).
- `src/game/environment.ts` (`drives`): Aquilaris steht im klaren Tageslicht, Fahrwerte wie im leichten Regen davor (2P).
- `src/game/groundOptions.ts` (`shore`): Strand ohne Fell-Effekt (2P).
- `src/game/courses/tatooine.ts`, `render/polarLining.ts`: Hallenfels an Nebengängen beidseitig, hellerer Schneekeil (2LR, Issue #48).
- `tools/harness/runde.mjs`: Bau aus vielen Dateien (Issue #55).
- `src/game/caveWall.ts` (neu), `courses/gallery.ts`, `courses/tatooine.ts`, `world.ts`, `tools/ci/unit.ts`: geschlossene Wand und Pfeiler zwischen Nebengang und Halle (2LR, Issue #48).
- `src/game/render/polarLining.ts` (neu), `kits.ts`: Schalenplatten und Anstrich statt Ziegel und Holz am Frostspalt-Ring (2LR, Issue #48).
- `src/game/courses/tide.ts`: Land unter den Decks wird ringsum geprüft (2P).
- `src/game/caveCut.ts` (`cutClean`, `trimCut`, `insideCave`), `courses/gallery.ts` (`roomOf`), `courses/tatooine.ts` (`hallOpens`, `hallRooms`), `world.ts`, `courses/frost.ts`: Die Felswand der großen Höhle weicht jetzt auf allen Strecken, wo ein Nebengang mündet. Der Nebengang endet an der gebauten Hallenwand, Schnittkanten sind glatt, Eingefrorenes steht abseits der Durchbrüche (2LR, #48).
- `tools/ci/unit.ts`: zwei Tests dazu (`caves: a cut …`, `caves: where a side passage …`).
- `src/game/courses/polarParts.ts` (neu), `frost.ts`, `howler.ts`, `gallery.ts`, `buildings/start.ts`, `buildings/pieces.ts`, `bridgework.ts`: Druckmodule statt Holzhäusern auf Ando Prime (2LR, #48).
- `src/game/caveCut.ts` (neu), `meshClip.ts`, `world.ts`, `trackDetail.ts`: Durchbrüche, wo Höhle und Felshalle aufeinandertreffen (2LR).
- `src/game/courses/tide.ts` (neu), `src/assets/kits/gezeiten.json`, `kits.ts`, `tools/build.mjs`: schwimmende Stadt auf Aquilaris (2P).
- `src/game/texCore.ts` (`ponton`), `src/game/data.ts` (Thema `aquilaris`), `Game.ts` (Staub), `tools/ci/unit.ts`: Fahrbahn aus Pontons, Kreidefels (2P).
- `docs/verlauf/2026-12-31-kronendach-ring.md`: Bericht zu 2OB mit Belegbildern.
- `src/game/render/localFog.ts`, `Game.ts` (`feedMist`), `src/game/wildlife.ts`, `tools/ci/unit.ts`: Dampf nach dem Regen, Schwärme am Straßenrand (2OB).
- `tools/kitAssets.mjs`, `vite.web.config.ts`: Bausätze werden kopiert statt durch den Bündler geschickt, der Fels-Worker kommt aus esbuild, von `lucide-react` werden nur die benutzten Symbole gelesen (#49).
- `src/game/courses/tatooine.ts` (`fillSight`): zweite Runde setzt auch neben Unterführungen etwas hin (2OB).
- `tools/blender/kalk.py`, `src/assets/kits/kalk.json`, `src/game/courses/doline.ts`, `gallery.ts`, `rockParts.ts`, `world.ts`: drei Hallen im Kalk, Einsturztrichter, Durchbrüche (2OB).
- `tools/blender/kronen.py`, `src/assets/kits/baumleute.json`, `src/game/kits.ts` (`FILES`), `tools/build.mjs`: Bausatz der Baumleute, eigene Datei je neuer Welt (2OB).
- `src/game/cuts.ts`, `riverCourse.ts` (`RUNS`, `LIVED`), `bridgework.ts` (`DEPTH`, `WORN`): Schluchtplan, Bäche, Lichtungen und Brückenmaße des Rings (2OB).
- `src/game/courses/tatooine.ts` (`HAMLETS`, `WALKWAYS`, `HEADS`, `clearings`, `STOPGAPS`): Orte am Ring, freie Sicht zu den Häusern, Lückenfüller auch am Sprint (2OA, 2OB).
- `src/game/river.ts`, `src/game/buildings/skin.ts`, `src/game/ambience.ts`: Schaum in Streifen, kein Moos auf befahrenen Bohlen, Planen in Naturfarben (2OA, 2OB).
- `src/game/courses/sight.ts`, `tools/ci/unit.ts`: Sichtmessung ohne Bildrand, Ring in drei Tests (2OB).
- `tools/blender/hochland.py`, `src/assets/kits/tatooine.json`: acht neue Bauteile für Ando Prime (2LR).
- `src/game/courses/sight.ts`, `tatooine.ts` (`fillSight`, `STOPGAPS`), `tools/ci/sicht.ts`, `tools/ci/unit.ts`: was der Fahrer sieht, wird gemessen, leere Stücke werden gefüllt, ein Test wacht darüber (2LR).
- `src/game/courses/howler.ts` (`bannerSkin`): Schneefahnen dünner und in Straßennähe ausgeblendet (2LR).
- `src/game/riverCourse.ts` (`FORK`), `src/game/courses/tatooine.ts` (`falls`), `src/game/storySites.ts`: kein offener Rand vor Abzweigen, Bauten auf der sichtbaren Seite, seltene Orte gesichert (2OA, 2LR).
- `src/game/cuts.ts` (neu, aus `canyon.ts`): Pläne der Schluchten als reine Daten, auch der Track-Builder fragt sie.
- `src/game/riverCourse.ts` (`glades`, `opened`, `keeps`), `trackBuilder.ts` (`Sample.glade`, `frameAt`), `terrain.ts`, `cliffFace.ts`: Lichtungen neben der Straße, befahrbar bis kurz vor den Felsfuß (2OA, #39).
- `src/game/terrain.ts`: Bodenwellen neben der Straße bleiben im Gebirge und im Dschungel unter der Blicklinie (2LR, #48).
- `tools/ci/unit.ts`: Test `glades:`, Erosions-Schwelle für Kalkgebirge.
- `docs/verlauf/2026-12-31-deko-grate-lichtungen.md`: Bericht der Sitzung 61.
- `src/game/nearRelief.ts` (`rimCell`, `share`), `terrain.ts`, `nearGround.ts`: steile Zellen des Geländes werden entlang ihres Grats geteilt, gleich in Netz, Höhenabfrage und Nahboden-Shader (2LR, 2KR).
- `src/game/courses/tatooine.ts`: vier weitere Orte auf Ando Prime (2LR, #48).
- `src/game/riverCourse.ts`, `river.ts`, `wander.ts`, `tools/blender/urwald.py`: Flusslauf als Daten, die auch die Fahrphysik kennt, Bauteile für den Dschungelfluss-Sprint (2OA, Zwischenstand).
- `tools/ci/unit.ts`: Test für Grate, Schwellen für Hütten, Aussichten und Pilze an Strecken mit Fluss.
- `src/game/cliffFace.ts`: Oberkante sinkt zu einer beschnittenen Reihe hin ab, statt die Schichten der Nachbarn zurückzuziehen. Hangprofil zwischen zwei Messlinien überblendet, Wandenden tauchen ohne Sprung in den Hang, `lead` und `hind` geglättet (2LR, 2KR).
- `tools/ci/shards.ts`, `unit.ts`: zählt Splitter je Strecke, Test in `npm run check` (Grenze 12 von 1000 m²).
- `src/game/render/hotLand.ts`, `atmosphere.ts`: Luftspiegelung entfernt (2K).
- `src/game/cliffFace.ts`: Berge schicken Sporne ins Tal, so weit der Boden frei ist (`reach0`, `lead`). Wandenden tauchen nur bis vor die nächste Straße in den Hang (`hind`). Schutt liegt vor dem Fuß eines Sporns (2LR).
- `src/game/terrainMaterial.ts`: zweite Schneelage auf Ando Prime, ab 55 m über der mittleren Streckenhöhe, in senkrechten Rinnen (2LR).
- `src/game/cliffFace.ts`: Hänge werden an den Wänden selbst abgefragt (`covered`), Fels läuft um Bergnasen (`follow`) und wird dort so hoch wie der Grat, Reihen einer Wand stimmen sich vor dem Bau ab (`bones`), kein Fels über einer Straße (2KR, #33).
- `docs/verlauf/archiv/2026-12-30-anweisungen-vor-den-issues.md`: frühere Anweisungen aus der `STATE.md`, seit dem 29.12.2026 gelten Issues.
- `src/game/world.ts` (`closeBy`): 34.000 kleine Steine auf Boonta fragen fünf statt bis zu 196 exakte Höhen ab (2KR).
- `src/game/wallCrew.ts`, `wallWorker.ts` (neu), `cliffFace.ts`, `meshLevels.ts`, `world.ts`, `Game.ts`, `main.tsx`: Bis zu acht Worker bauen die Felswände ab dem Klick auf das Rennen und rechnen ihre Detailstufen gleich mit. Ergebnis bitgleich, Wartezeit im Ladevorgang 0,01 statt rund 40 s (2KR).
- `src/game/terrain.ts` (`roundOf`, `farOf`): die Frage nach der nächsten Straße ist viermal so schnell, Antwort bitgleich (2KR).
- `src/game/settings.ts` (`GFX_REV` 7): Ultra und Extrem rechnen mit 100 statt 150 % Auflösung, gespeicherte Profile bekommen das einmalig (2KR, Issue #33).
- `tools/harness/build.mjs`, `game.ts`: Prüfseite baut und nutzt den zweiten Worker.
- `src/game/render/herd.ts`, `Game.ts`: Ecken einer Herde liegen nebeneinander in wenigen großen Puffern, zwischen zwei Teilen wird nichts neu gebunden. Wer da ist, wird einmal je Bild geprüft statt je Durchgang (2KR).
- `src/game/render/herd.ts` (neu), `Game.ts`: stehende Teile mit gleichem Material gehen als ein Objekt durch Three.js und werden aus ihren eigenen Puffern gezeichnet, Bauteile mit eigener Lage als Instanz. Nur WebGPU (2KR, Issues #33 und #44).
- `src/game/terrainMaterial.ts` (`userData.byName`): das Material sagt, dass es auf den Namen des Objekts schaut. Ohne das bekamen Wände die Schichten der Hänge (2KR).
- `src/game/courseView.ts`: Beschnitt am Bildrand nur in voller Auflösung. Stücke in einer Fernstufe wurden dort nicht gezeichnet (2KR).
- `src/game/roster.ts`: Gegner bekommen keine Einlässe hinter Gittern mehr (Issue #44).
- `tools/ci/unit.ts`: Felsstufen warten auf den Vereinfacher, fünf statt drei Stufen, Einlässe der Gegner.
- `src/game/terrain.ts` (`spurs`, `OPEN`), `canyon.ts` (`CANYON_REV` 8): Land neben Hochwegen im Gebirge mit Rinnen und Spornen, Freiraum-Grenze läuft nach außen aus (2LR).
- `src/game/decks.ts` (`deckGap`), `cliffFace.ts`: Fels und Schutt kennen den Abstand zu Hochwegen (2LR).
- `src/game/courses/frost.ts` (`slopeWindow`): Bergketten hinter den Galerien statt einer überstrahlten Fläche (2LR).
- `src/game/ambience.ts` (`SHELF`): Aussichten auf dem Berghang (2LR).
- `tools/ci/unit.ts`: `canyons` prüft fünf statt drei Strecken und geht lange Dreiecke ab (2LR).
- `src/game/canyon.ts` (`ALPINE`, `Alps`, Pläne `frost` und `howler`, `CANYON_REV` 4), `terrain.ts` (`mountain`), `world.ts` (`cutLand`): Gebirge für Ando Prime (2LR).
- `tools/blender/saele.py`, `tatooine.py`, `src/assets/kits/*.json`, `src/game/rockParts.ts`, `courses/tatooine.ts`, `world.ts` (`CAVE_LOOK.riff`): Riffgang im vierten Haupttunnel von Boonta (2KR).
- `src/game/canyon.ts`: Schluchtwand rückt im Inneren von Tunneln hinter den Fels der Höhle (2KR).
- `src/game/cliffFace.ts`, `terrain.ts` (`ceil` mit `most`): Fels neben Hochwegen steigt in Stufen über das Gelände, Schutt nie höher als sein Fuß breit ist, läuft am Wandende aus (2KR).
- `src/game/groundOptions.ts`: gebackener Wüstenboden mit 7 statt 56 cm Relief (2KR).
- `src/game/courses/tatooine.ts` (`hoodOf`), `gallery.ts`: Höhlenwände werden nicht mehr eingezogen, eckige Decke genau eingepasst (2KR).
- `tools/ci/unit.ts`: `canyons` prüft 6 m freien Raum neben Hochwegen, `caves` misst verdrehte Flächen nach Fläche (2KR).
- `src/game/courses/gallery.ts`, `tatooine.ts`, `rockParts.ts`, `world.ts`, `tools/blender/gaenge.py`, `src/assets/kits/*.json`, `tools/ci/unit.ts`: Höhlen bleiben in der Felshaube ihres Wegs, geschlossene Haut aus Fels außen, Tunnelflanken aus Gesteinsbänken (2KR).
- `tools/blender/gaenge.py` (neu), `fels.py`, `tatooine.py`, `src/assets/kits/*.json`: fünf Höhlen der Nebenwege mit Einbauten (2KR).
- `src/game/courses/gallery.ts`, `tatooine.ts`, `rockParts.ts`, `world.ts`: Höhlenstücke auch gewendet und gespiegelt, eigene Höhle je Nebenweg, glatte Röhre, Tropfsteine und Lampenplatten entfallen dort (2KR).
- `src/game/groundSampling.ts`, `materials.ts`, `terrainMaterial.ts`, `render/pipeline.ts`: schärfere Texturstufe mit TRAA, `TEXEL` und `FINER` (2KR).
- `src/game/wayside.ts` (neu), `prison.ts`, `trackDetail.ts`, `world.ts`: Weiser, Lichtmasten und Straßenrand der Wüste aus dem Bausatz, Lampen und Lichtkegel unverändert (2KR).
- `tools/blender/wegrand.py` (neu), `tatooine.py`, `src/assets/kits/tatooine.json`: zwölf Bauteile für den Straßenrand (2KR).
- `src/game/cliffFace.ts`: Fels unter Hochwegen endet auf der nächsttieferen Gesteinsbank (2KR).
- `tools/ci/unit.ts`: Test `wayside`. `tools/harness/offen.sh`: hält die drei Strecken offen, ein Bild kostet 3 s (2KR).
- `src/game/render/desertFloor.ts`, `materials.ts`, `terrainMaterial.ts`, `anchor.ts`, `outcrops.ts`, `rockKit.ts`, `world.ts`: Arbeit der Sitzung 46, siehe Bericht (2KR).
- `src/game/suites.ts` (neu), `superworks.ts`: Belegungsplan der Bauten je Weg ohne Geometrie, vom Gelände mitgelesen (2KR).
- `src/game/canyon.ts` (`bays`, `CANYON_REV` 3), `cliffFace.ts`, `wallDrifts.ts`: Nischen von 10 m in Schluchten, flacher Sand darin (2KR).
- `src/game/decks.ts` (neu), `outcrops.ts`, `world.ts`, `courses/boonta.ts`: Fels, Steine, Straßenrand und Windwand meiden Hochwege, Böschung endet an anderen Straßen (2KR).
- `src/game/data.ts` (`cutName`), `trackBuilder.ts`: Namen der Abkürzungen (2KR).
- `src/game/ambience.ts` (`spans`): Lampenketten nur zwischen nahen Masten (2KR).
- `tools/blender/aufbau.py`, `src/assets/kits/tatooine.json`: 41 Bauteile entlang der Wege (2KR).
- `tools/harness/aufweg.js`, `wer.js`, `runde.sh` (neu): Messung der Fahrbahnen, Prüfrunde über drei Strecken zugleich.
- `src/game/trackBuilder.ts` (`relax`, `ARM_BEND`, `stitchBranch`, `parts`): Arme folgen an der Gabel Höhe und Neigung der Straßenkante, weiten enge Kurven selbst auf, bleiben unter 11 % Steigung. Felsbögen nicht in Weitungen über 40 m (2KR).
- `src/game/data.ts`: alter Nebenweg von Boonta vor den Armen, breitere Arme (Kielsteg, Tankweg, Steinbruch), Felsbogen des Dünenpasses in der Schlucht bei 30 % (2KR).
- `src/game/courses/tatooine.ts` (`settleLand`): die Suche nach ebenem Boden meidet Hochwege (2KR).
- `tools/blender/gassen.py` (neu), `src/assets/kits/tatooine.json`: Häuserzeilen, Bergungslager und Bauten der Nebenwege aus Blender (2KR).
- `tools/build.mjs`: keine Quellkarte beim Verkleinern (Issue #36 von Agent 7E).
- `tools/ci/unit.ts`: Regeln für Arme, neuer Test „nothing that stands beside the roads …“.
- `tools/blender/fels.py` (`bogen`, `zisterne`, `salz`, `wasserhaus`, `salzwerk`), `tatooine.py`, `src/assets/kits/`: drei Felsbögen in je fünf Stücken, zwei Höhlen mit Einbauten (2KR).
- `src/game/setPieces.ts` (`archSize`), `rockParts.ts` (`rockArch`): Bögen von Tatooine aus Blender, Trefferprüfung und Einsturz unverändert (2KR).
- `src/game/courses/tatooine.ts` (`roofs`, `caveOf`, `deepRuns`), `world.ts` (`caves`): welche Durchfahrt welche Höhle bekommt, Farben je Höhle, alte Röhre dort ausgelassen (2KR).
- `tools/build.mjs`: Bausätze als eigene Datenblöcke am Ende der Einzeldatei (2KR).
- `tools/ci/unit.ts`: Tests `caves` und `outcrops` ans Ende, sie entpacken den Bausatz (2KR).
- `src/game/materials.ts` (`grit`), `world.ts`: Splitt der Wüstenpiste mit 2,3 statt 9,4 m Kachel, vorher sah er aus wie in Plastik gedrückte Noppen (2KR).
- `tools/blender/fels.py` (neu), `src/assets/kits/fels.json`, `src/game/rockParts.ts` (neu): Fels als Volumen aus Bänken und Klüften, in Blender ausgedünnt, mit Verdeckung und Lampenlicht samt Schatten gebacken. Zwei Höhlen, acht Nadeln, drei Felsrippen, je bis zu vier Stufen (2KR).
- `src/game/courses/gallery.ts` (neu), `courses/tatooine.ts`, `tools/blender/tatooine.py` (`stollen`, `lager`): die Höhlen und ihre Einbauten entlang der Straße (2KR).
- `src/game/outcrops.ts` (neu), `rockKit.ts` (`ribForms`, `modelled`), `world.ts`: Felsrippen auf steilen Hängen in Sicht der Piste, Nadeln statt der im Browser geschnitzten Türme auf `desert` und `mesa` (2KR).
- `src/game/materials.ts` (`caveMaterial`: `open`, `calm`), `groundOptions.ts`, `render/desertFloor.ts` (`more`): Höhlenfels mit eigener Verdeckung, tiefer Sand mit Windrippeln statt hochgezogenem Foto (2KR).
- `src/game/render/room.ts`: Flächen über der Höhe der Tunnellampen bekamen ungültige Farben (Weg zur Lampe negativ), gilt für alle Tunnel im Spiel (2KR, Fehler aus 1J).
- `src/game/groundOptions.ts`: Relief des tiefen Sands 0,17 statt 0,93 m, vorher wirkte er flach gesehen wie Fell (2KR).
- `src/game/cliffFace.ts` (neu), `canyon.ts`: Felswände als feine Netze entlang der Bankfugen, Gelände 3,5 m weiter dahinter, damit seine groben Dreiecke nicht durch die Nischen stechen (2KR).
- `src/game/render/room.ts`, `world.ts` (`gorge`), `Game.ts`: Licht der Schluchtwände im Umgebungslicht, Himmelslicht zur Felsfarbe hin (2KR).
- `src/game/world.ts`: Felskragen um Tunnelportale der Wüste, Wandstücke als eigene Netze. `surfaces.ts`: Schuttfarbe je Strecke. `rockField.ts`: Türme statt Scheibenstapel (2KR).
- `src/game/buildings/skin.ts`: Lehmputz blättert nur an Kanten und am Sockel ab (2KR).
- `tools/ci/cliffstat.ts`: Punkte, Dreiecke und Bauzeit der Wände je Strecke.
- `tools/build.mjs`: nur ASCII im Skript, Speichergrenze nach Größe der Maschine (2KR).
- `src/game/render/desertFloor.ts` (neu), `materials.ts`, `terrainMaterial.ts`, `groundOptions.ts`, `surfaces.ts`: Flugsand mit Rippeln, dessen Muster nur vom Ort in der Welt abhängt, dazu Sandfarbe je Strecke, Boden des Dünenpasses rostfarben statt violettgrau, warme Salzpfanne (2KR).
- `src/game/terrainMaterial.ts`: Feinkorn auf steilem Fels aus den senkrechten Ebenen (war `xz`, also Streifen), Klüfte und Schichtfugen in der Wüste. Das Feinkorn gilt für alle Welten der neuen Kette (2KR).
- `src/game/wallDrifts.ts` (neu), `world.ts`: Sandkeile und halb verschüttete Blöcke am Wandfuß, höchstens 4,2 m über den Pistenrand, nur Optik (2KR).
- `src/game/buildings/pieces.ts`: Formensprache der Wüste neu, Lehmturm um einen Stahlmast, Rohrlinse als Träger, Rippentor, runde Brückenpfeiler, ruhige Portalsteine (2KR).
- `src/game/world.ts` (`buildBridges`): Unterseite der Hochbahn als alter Anstrich statt Spiegel (2KR).
- `tools/ci/shaderlimits.ts`, `unit.ts`: Texturgrenze mit Flugsand, Test der Sandkeile. `tools/harness/remote-setup.sh`: behält ein vorhandenes Node.
- `tools/build.mjs` (neu), `package.json`: `npm run build` läuft wieder mit 2 GB (2KR).
- `src/game/data.ts`: Arena und Dünenpass schmaler, Freigabe des Auftraggebers vom 28.12.2026. Vergleichswerte der Breite in PLAN.PART2 gelten für diese beiden nicht mehr (2KR).
- `src/game/canyon.ts` (neu), `terrain.ts`, `landRim.ts` (neu), `world.ts`: Plateau, Schnitt je Strecke und Seite, feines Wandnetz, naher Rand (2KR).
- `tools/blender/tatooine.py`, `src/assets/kits/tatooine.json`, `src/game/kits.ts`, `courses/tatooine.ts` (alle neu): 29 Bauteile und ihre Orte (2KR).
- `src/game/surfaces.ts`, `Game.ts` (ein Aufruf), `storySites.ts`: Farben je Strecke, Wahrzeichen als Blickfang (2KR).
- `src/game/flora/species.ts`, `plant.ts`: Himmelsstamm mit 22 Ästen, Stammfuß höchstens 1,55 m tief (2O).
- `src/game/render/forestFloor.ts`, `forestRuins.ts`, `glowCaps.ts` (neu), `materials.ts` (`mossy`, `wooded`, `pan: forest`), `terrainMaterial.ts`, `groundOptions.ts`, `world.ts`: Waldweg, bemooster Kalk, Ruinen, Leuchtpilze auf den Randsteinen (2O).
- `src/game/flora/` (`species.ts`, `climb.ts`, `index.ts`, `material.ts`): Himmelsstamm, Dachbaum, Hängeliane, Laubtöne je Standort, Rinde mit Längsfurchen, weniger Himmelsspiegelung im Laub. Rinde und Laublicht gelten für alle Welten (2O).
- `src/game/landmarks.ts`, `props.ts`, `ambience.ts`: Wendelrampe statt Stufenpyramide, Schirmpilze in Rindenfarbe (2O).
- `src/game/data.ts`, `atmosphere.ts`, `render/localFog.ts`, `buildings/skin.ts`: Farben von Fels, Boden, Dunst und Lampen auf Baroonda (2O).
- `tools/ci/unit.ts`, `shaderlimits.ts`: zwei Tests, vier Materialien in der Texturprüfung (2O).
- `src/game/courses/ashfall.ts`, `ashRain.ts`, `beltWorks.ts`, `render/obsidian.ts`: Orte des Aschefall-Sprints (2NB).
- `src/game/render/lavaGround.ts` (`ASHEN`, `ashRoad`, `ashTop`), `materials.ts`, `world.ts`: Aschedecke auf Land, Piste und Fels, nur auf dieser Strecke (2NB).
- `src/game/render/lavaGround.ts` (`tubeLining`): Höhlenwand spiegelt den Himmel nicht mehr, gilt auch für Magma-Inferno.
- `src/game/smoke.ts`: Rauchsäulen folgen dem Tageslicht, auf Mustafar Glut von unten. Gilt für alle Strecken.
- `src/game/render/skyPhotos.ts` (`thick`), `Game.ts`: Fernkulisse steht im Dunst der Aschewellen.
- `tools/ci/unit.ts`, `shaderlimits.ts`: vier Tests für den Aschefall-Sprint, Asche auf allen Belägen in der Texturprüfung.
- `src/game/courses/magma.ts`, `courses/index.ts`, `courses/shared.ts`: Orte von Magma-Inferno (2NA).
- `src/game/render/lavaGround.ts` (`tubeLining`), `world.ts`: Basalt der Röhre, Basaltsäulen als Hindernisse der Lavawelt, Beben für die Kamera (2NA).
- `src/game/setPieces.ts`: Warnlicht der Tore als Licht im Staub statt als Fläche, alle Strecken (2NA).
- `src/game/foundryLand.ts` (`shine`), `Game.ts`: Glutschein an Lavafällen, Beben im Kamerawackeln (2NA).
- `src/game/foundryLand.ts` (neu), `world.ts`: Automatenwerke mit Greiferbahn auf beiden Strecken der Lavawelt (2N).
- `src/game/render/lavaGround.ts` (neu), `terrainMaterial.ts`, `materials.ts`, `groundOptions.ts`, `lavaCrust.ts`, `surfaces.ts`, `data.ts`: Krustenplatten, Basalt, Asche, Säulen, Licht der Schmelze, graue Farbtabellen, trockene Höhlen (2N).
- `src/game/render/skyPhotos.ts`, `atmosphere.ts`, `environment.ts`, `Game.ts`: Rauch vor dem Himmel, dunkler Dunst, Nacht und Aschesturm (2N).
- `src/game/trackDetail.ts`, `scifi.ts`, `world.ts`: einzelne Lampen statt Leuchtlinien (2N).
- `tools/ci/unit.ts`, `shaderlimits.ts`: zwei Tests, fünf Materialien in der Texturprüfung (2N).
- `src/game/wallLid.ts` (neu), `world.ts`: Hauben und Schluchtwände bleiben auf allen Strecken unter jeder höheren Straße (2MB).
- `src/game/buildings/kit.ts`: Kappen von Drehkörpern mit flacher Textur und einer Normale am Pol (2MB).
- `src/game/render/plumes.ts` (`inside`), `seep.ts`: Dampf unter Tage im Lampenlicht, Kondensat als Schleier (2MB).
- `src/game/courses/derby.ts`, `render/seep.ts`, `dryTunnels.ts` (neu), `courses/index.ts`, `howler.ts`, `pipeworks.ts`, `world.ts`: Orte des Methan-Derbys: Gaskaverne, Hochtrasse zwischen Hauptleitungen, Klamm mit Kondensat, Pumpstollen, versunkene Siedlung, Druckkapseln. Kein Methan mehr im Pumpstollen (2MB).
- `tools/ci/unit.ts`, `shaderlimits.ts`: Tests und Materialien zu 2MB.
- `src/game/courses/pipeworks.ts`, `render/plumes.ts` (neu), `courses/index.ts`, `refineryLand.ts` (`sheets` öffentlich), `world.ts`: sieben Orte des Malastare-100-Sprints, Senken neben der Brücke, keine Schluchtwand in den Tunneln von Malastare, dunkler Fels im Stollen (2MA).
- `src/game/bench.ts` (`aside`), `Game.ts`: Modelle ziehen beim Bau nicht mehr aus dem Zufall des Rennens (Bitte von Agent 1).
- `tools/ci/unit.ts`, `shaderlimits.ts`: vier Tests, zehn Materialien in der Texturprüfung (2MA).
- `src/game/refineryLand.ts`, `render/refineryGround.ts` (neu), `materials.ts` (`pan`, `oily`), `terrainMaterial.ts` (`oily`), `world.ts` (`strike`), `Game.ts`: Raffinerieland, Industriepiste, Ölfilme, Fackeln, Gas brennt nach Blitzen (2M).
- `src/game/data.ts`, `surfaces.ts`, `environment.ts`, `textures.ts`: Farben von Fels, Boden, Dunst und Lampen auf Malastare nach Vorgabe, kein Giftgrün (2M).
- `docs/regeln/umwelt.md`: Regeln für Höhlenwände, Licht auf der Piste und Raffinerieland (2LB, 2M).
- `src/game/courses/howler.ts` (neu), `courses/index.ts`, `shared.ts` (`howl`), `ambientAudio.ts` (`pipes`), `Game.ts`, `rockField.ts` (`fangRock`), `world.ts`: Orte der Heulerschlucht und der Windton. Drusen sitzen über `seatOf` auf der gezeichneten Höhlenwand (2LB).
- `src/game/world.ts`: Eiszapfen und Tropfsteine aller Höhlen mit Wuchsringen (`dripstone`), alte Grubenlampen im Stollen, `caveSwell` liegt genau auf der Wand (2LB).
- `tools/ci/unit.ts`, `shaderlimits.ts`: vier Tests, acht Materialien in der Texturprüfung (2LB).
- `src/game/particles.ts` (`wakeThin`): dünne Staubspur aus breiteren, blasseren Wolken (Bitte von Agent 1).
- `src/game/courses/frost.ts`, `courses/index.ts`: Orte des Frostspalt-Rings: Kloster, Lawinengalerien, Schneerechen, Höhle, Seitenspalte (2LA).
- `src/game/iceBreak.ts`, `setPieces.ts`, `render/glacier.ts`: Vorrisse, Krümel und Splitter am Eisfall, Tageslicht hinter Eis (`DAYLIGHT`), eine Zeile in `Game.ts` (2LA).
- `src/game/world.ts`: Wände der Seitenspalte sind für die Orte lesbar, auf Ando Prime keine Schluchtwand mehr in gebauten Tunneln (2LA).
- `src/assets/sky/snow_day.webp`, `skies.ts`, `skyPhotos.ts`, `tools/photos/sky.mjs`: ungenutztes Himmelsbild entfernt (2L).
- `tools/ci/unit.ts`, `shaderlimits.ts`: vier Tests geändert oder neu, neun Materialien in der Texturprüfung (2L, 2LA).
- `src/game/render/glacier.ts` (neu), `groundOptions.ts`, `materials.ts`, `landmarks.ts`, `rockField.ts`, `world.ts`: Gletschereis auf Piste, Eisfeld und See, gefrorene Wasserfälle an Felswänden, Eishöhlen mit Schmelzmulden, geschnitzte Eisbögen und Eistürme (2L).
- `src/game/setPieces.ts`: Eisfall aus gebrochenem Eis mit Zapfen statt blauem Ring, Maße und Ablauf unverändert (2L).
- `src/game/storySites.ts`, `storyPlaces.ts`: Gondel, Lawinenkegel, Nische, Obergrenze je Strecke (2L).
- `src/game/terrainMaterial.ts`, `data.ts`, `skies.ts`: Schiefer auf Graten, Schnee in Rinnen, Wände aus Schiefer, klarer Himmel am Tag (2L).
- `src/game/particles.ts`, `Game.ts`: Staub ausgefranst, nachts und im Tunnel dunkler (Bitte von Agent 1 aus Teil 3).
- `tools/ci/unit.ts`, `shaderlimits.ts`: drei Tests, drei neue Materialien in der Texturprüfung (2L).
- `src/game/courses/dunepass.ts`, `duneSand.ts` (neu), `shared.ts`, `index.ts`, `world.ts`, `terrainMaterial.ts`, `rockField.ts`, `data.ts`: Orte des Dünenpass-Sprints, Dünensand im Gelände, Überhang, Grat, Sonnenstand 135° (2KC).
- `src/game/trackDetail.ts`: Energiezaun aus drei Strahlen statt gefüllter Fläche (alle Strecken).
- `src/game/buildings/skin.ts`, `kit.ts`: Lehmputz als eigene Materialart.
- `tools/ci/unit.ts`, `shaderlimits.ts`: drei Tests zu 2KC, Dünenkarte in der Texturzählung.
- `src/game/courses/mosespa.ts`, `shared.ts`, `index.ts` (neu), `boonta.ts`, `world.ts`: Orte der Mos-Espa-Arena, gemeinsame Helfer für alle Strecken (2KB).
- `tools/ci/unit.ts` (`clearOfRoads`, `courseInput`), `tools/harness/game.ts` (Ansicht `zu_`): Prüfung des Fahrkorridors je Strecke (2KB).
- `src/game/courses/boonta.ts` (neu), `rockField.ts` (`windWall`), `buildings/pieces.ts` (`done`), `world.ts` (`buildTunnel`), `render/localFog.ts`: Orte des Boonta-Kessels (2KA).
- `tools/ci/unit.ts`, `shaderlimits.ts`: zwei Tests zu Einbrüchen und Fahrkorridor, drei Staubmaterialien (2KA).
- `src/game/render/hotLand.ts`, `cascades.ts`, `sky.ts`, `atmosphere.ts`, `Game.ts`: zweite Sonne der Wüstenwelten mit Licht, Scheibe und Schatten als vierte Lage der Schattentextur, Luftspiegelung im Dunst (2K).
- `src/game/dustDevils.ts`, `world.ts`: Staubteufel über offenem Land (2K).
- `src/game/data.ts`, `surfaces.ts`, `terrainMaterial.ts`, `storyPlaces.ts`: Farben von Fels, Sand, Piste und Salz nach Vorgabe, Eisenadern im Tafelberg (2K).
- `tools/ci/parallel.mjs`, `unit.ts` (`SHARD`), `tools/harness/gates.sh`: dieselben Prüfungen auf alle Kerne verteilt, 258 s statt über 16 min.
- `tools/ci/unit.ts`, `shaderlimits.ts`, `tools/harness/game.ts`: drei Tests, Texturzählung mit Nebensonne, Ansichten `teufel_`, `zwei_`, `weit`.
- `src/game/onlookers.ts`, `raceEyes.ts`, `wornSkin.ts` (neu), `flyerGeo.ts`, `flyers.ts`, `world.ts`, `buildings/index.ts`, `skin.ts`: Leute am Rand, Kamerasonden, eigene Fluggeräte in drei Schichten, Haut und Alterung, Welle auf den Tribünen (2J).
- `tools/harness/game.ts` (`tier_`, `leute_`, `standing`), `fauna.ts`, `tools/ci/shaderlimits.ts`, `unit.ts`: Ansichten, Fußhöhenmessung, acht neue Materialien in der Texturprüfung, fünf Tests (2J).
- `src/game/fauna.ts` (neu), `wildlife.ts`, `tools/harness/fauna.ts` (neu), `build.mjs`, `tools/ci/unit.ts`: 17 eigene Tiere und Maschinen, Flucht vor dem Feld, Bildprüfseite, drei Tests (2J).
- `src/game/flora/species.ts`, `leafAtlas.ts`, `world.ts`, `data.ts`, `decorGeo.ts`, `foliage.ts` (gelöscht): Tatooine und Mustafar kahl, vier Arten, Kakteen und das alte Pflanzenmodul entfernt, Würfe unverändert (2F).
- `docs/regeln/umwelt.md`, `PLAN.PART2.md`, `PLAN.WORLDS.md`, `HANDOFF.md`, `tools/ci/unit.ts`: Vorgabe als Regel und Test (2F).
- `src/game/nearRelief.ts`, `nearGround.ts`, `terrain.ts` (`terrainCorners`), `terrainMaterial.ts`, `world.ts`, `settings.ts`, `GfxPanels.tsx`: feiner Boden um die Kamera, Schalter in den Einstellungen (2A, Punkt 3).
- `src/game/sandDeck.ts`, `groundOptions.ts`, `materials.ts`, `groundTracks.ts`, `Game.ts`: Furchen mit Blick in die Tiefe, Schatten, Verdeckung und Kante je Boden, Spur im Schnee, Verfüllung je Welt und Wind (2I).
- `src/game/breakage/` (neu): `motion.ts` Bewegung, `shapes.ts` Formen, `skin.ts` Material, `index.ts` Verteilung und Ereignisse (2H).
- `src/net/protocol.ts` (`TrackEvent`, `trackEvent`), `lobby.ts`, `Game.ts`, `setPieces.ts`, `trackBuilder.ts` (`SetPiece.cue`): Treffer, Wellen und Einstürze gehen an alle Rechner, online löst der Gastgeber Set-Pieces aus (2H).
- `src/game/world.ts` (`addObstacles`), `trackDetail.ts` (`dropRail`): alte Hindernisse entfernt, Geländer lässt sich abschnittweise herausbrechen (2H).
- `tools/ci/heaps.ts` (neu), `net.mjs`, `unit.ts`, `shaderlimits.ts`: Trümmerlage auf zwei Rechnern im Relay-Test, sieben Modultests (2H).
- `src/game/buildings/pieces.ts` (neu), `signs.ts` (`strokeText`), `index.ts` (`buildingSet`): Bausprache je Planet und die Bauteile daraus (2G).
- `src/game/setPieces.ts`, `trackDetail.ts`, `props.ts`, `flyers.ts`, `world.ts`: Hüllen ersetzt, Bewegung, Maße und Kollision unverändert, fremde Markennamen entfernt (2G).
- `docs/regeln/umwelt.md`: Regeln für Bauten. `tools/harness/game.ts`: Ansicht `vor_<Name>` (2G).
- `src/game/buildings/` (neu): `kit.ts` Formen, `parts.ts` Bauteile und Verkleidung, `skin.ts` Material je Welt, `signs.ts` Schrift und Marken, `start.ts` acht Startanlagen, `index.ts` Einbau mit Nah- und Fernbau, Leuten, Bäumen (2G).
- `src/game/world.ts` (`addStartArea`), `Game.ts` (`STARTLIGHT`): alte Startanlage ersetzt. Balken über der Straße, Ziellinie und Zufallsfolge der Welt sind unverändert (2G).
- `tools/harness/bauten.ts`, `florabild.mjs`, `build.mjs`, `tools/ci/unit.ts`, `shaderlimits.ts`: Bilder der Anlagen ohne Strecke, Test, drei neue Materialien in der Texturprüfung (2G).
- `src/game/flora/meadow.ts`: ab „Hoch“ mehr Büschel in der Ferne (2F).
- `src/game/flora/` (neu): `species.ts` Arten und Welten, `plant.ts` Wuchs, `leafAtlas.ts` Blattbilder, `material.ts` Blattlicht, `wind.ts` Böen und Abwind, `stand.ts` Bäume und Sträucher mit Fernbild, `meadow.ts` Bodenwuchs, `climb.ts` Bewuchs auf Bauten (2F).
- `src/game/world.ts`, `groundCover.ts`, `Game.ts`, `weather.ts`: alte Bäume und Halme durch `Plants` ersetzt, Böen aus dem Wetter (2F).
- `tools/harness/flora.ts`, `florabild.mjs`, `game.ts`, `build.mjs`, `tools/ci/unit.ts`: Bilder einzelner Arten, Ansichten und Tests für Pflanzen (2F).
- `src/game/lavaCrust.ts`, `streams.ts`, `liquidVents.ts` (neu), `terrainMaterial.ts`, `particles.ts`, `props.ts`: Schollen und Blasen der Lava, klares Methan mit Reif, Bäche, Fontänen und Flammen (2E).
- `src/game/waterfalls.ts`, `world.ts`, `render/localFog.ts`: Fälle folgen der gezeichneten Wand, dünnerer Sprühnebel (2E).
- `tools/harness/gpuprobe.mjs`, `remote-setup.sh`: Einrichtung einer Render-Sandbox mit Grafikkarte im Repo statt nur auf der Maschine.
- `PART3.START.md`, `PART3.AGENT.HANDOFF.md`, `STATE.PART3.md`: Startbefehl, Anweisung und Statusdatei für den zweiten Agenten.
- `tools/ci/bereiche.mjs`: meldet Dateien, die dem anderen Teil gehören. `tools/ci/unitPods.ts`: eigene Testdatei für Teil 3. `tools/harness/gates.sh`: Pflichtprüfungen eines Commits auf jeder Maschine.
- `PLAN.PART2.md`, `PLAN.PART3.md`, `HANDOFF.md`: `forge/` gehört Teil 3, 2G nutzt `buildings/`, Weltstaub auf Pods wandert zu 3B.
- `src/game/oceanBake.ts` (neu), `texWorker.ts`: Spektrum, Fourier-Transformation, zugespitzte Kämme, Schaum, Schleife ohne Naht (2E).
- `src/game/ocean.ts` (neu), `terrainMaterial.ts`, `world.ts`: Wassernetz, Tiefenkarte, Farbe nach Tiefe, Lichtnetze, Brandung (2E).
- `src/game/world.ts`: Bewuchs sperrt keinen Erzählort mehr (2D).
- `src/game/storySites.ts`, `storyPlaces.ts` (neu), `world.ts`: Erzählorte, Brandfleck, in die Ecken gerechnetes Lampenlicht (2D).
- `src/game/litter.ts` (neu): Geröll am Hangfuß, Treibgut an der Spülkante, Ersatzteile an Lagern und am Start, Splitter hinter engen Kurven, drei Sichtringe (2D).
- `tools/ci/unit.ts`, `shaderlimits.ts`: zwei Tests für Orte und Streu, beide Materialien in der Shaderprüfung.
- `tools/ci/storyPlan.ts`, `litterPlan.ts`: Übersicht je Strecke ohne Browser. `tools/harness/game.ts`: Ansichten `ort_<n>`, `nah_<art>`, `streu_<ursache>`.
- `src/game/roadBank.ts`: Zungen abwechselnd lang und kurz, höchstens 6,4 m, volle Länge auch auf hohen Decks, gewellte Außenkante (2C).
- `src/game/texCore.ts`, `trackDetail.ts`: jeder Randstein mit eigener Länge und Lage, Schlitzreihe im Deck abschnittsweise zugesandet (2C).
- `tools/harness/rand.ts`, `rand.mjs`: zweites Bild mit einer Farbe je Boden, Kanten innerhalb eines Bodens zählen nicht. Bricht ab, wenn das Bild nur einen Boden zeigt.
- `src/game/roadBank.ts` (neu), `world.ts`: Boden der Landschaft über dem Rand gebauter Straßen, Wandfuß mit Nischen, Regionswechsel über 40 bis 120 m in Inseln, dichtere Querreihen, Rampenpfeile als Leuchten (2C).
- `src/game/texCore.ts`, `textures.ts`: Fahrbahntexturen ohne Linien, Farbblöcke und Leuchtbänder, ausgefranster Randstreifen, Fingerabdruck des Zwischenspeichers erweitert (2C).
- `src/game/trackDetail.ts`: Startplätze als Einsätze im Boden, Randsteine aus dem Gestein der Welt mit Lücken, Sandwehen laufen nach außen aus (2C).
- `src/game/terrainMaterial.ts`: Geröllzone am Weg mit unruhiger Grenze (2C).
- `tools/harness/rand.mjs`, `rand.ts`, `tools/ci/unit.ts`: Messung der Fahrbahnränder, zwei Tests zur Anschüttung.
- `src/game/rockField.ts`: Formen als Volumen, `carve` für alle Detailstufen, Vielfalt-Regel `Variety`, Felstore (2B).
- `src/game/rockKit.ts`: Netze, Formen in den Textur-Workern, `RockField` mit einem Objekt je Form und Stufe (2B).
- `src/game/world.ts`, `borderRocks.ts`, `materials.ts` (`seat`), `texWorker.ts`: Platzierung, Geröll um Türme, Felsreihen, Ablagerung am Fuß (2B).
- `src/game/decorGeo.ts`: `spireGeometry`, `mesaGeometry`, `outcropGeometry` entfernt.
- `tools/ci/rocksheet.ts`: zeichnet alle Formen einer Welt ohne Browser. `unit.ts`: drei Tests zum Baukasten. `shaderlimits.ts`: Felsmaterial in der Zählung.
- `tools/harness/build.mjs`: `game` baut den Worker mit. Ladezeiten der Prüfseite waren vorher zu hoch.
- `src/game/terrainErosion.ts`: Gebirge durch Hebung und Flüsse, Rutschungen, Ablagerung, Karten für Neigung, Wasser, Ablagerung und freien Himmel (2A).
- `src/game/terrain.ts`: Differenz im Höhenfeld mit Sperrzone, feineres Netz in Bergen, `farAt` für ferne Geländeteile, `addFarLand` statt der gemalten Ringe in der neuen Kette, Zwischenspeicher (2A).
- `src/game/terrainMaterial.ts` (`landMap`), `render/skyPhotos.ts`, `world.ts`, `texStore.ts` (`readBytes`): Geländekarte im Material, Licht und Dunst auf dem Fernland (2A).
- `tools/ci/unit.ts`, `shaderlimits.ts`: vier Tests zur Erosion, Geländekarte in der Texturzählung.
- `docs/regeln/grafik.md`, `umwelt.md`, `DESIGN.md`: neu gefasst nach Teil 1 (1P).
- `docs/verlauf/2026-12-26-abnahme-teil1.md`: Abnahme, Punkte je Ansicht, Mängelliste für Teil 2.
- `tools/harness/messbogen.mjs`: misst vorhandene Bilder gegen die Grenzen des Plans, ohne Browser.
- `src/game/settings.ts`: neue Profile starten mit `next`, gespeicherte behalten ihre Kette (`GFX_REV` 6). Der Schalter im Menü bleibt (1P).
- `src/game/raceLights.ts`: Schattenkarten der zwei Triebwerkslampen nur bei Dunkelheit oder unter Dach, 1,5 ms Prozessorzeit je Bild (1P).
- `src/game/render/pipeline.ts` (`needsPrepass`): Stufen ohne TRAA, Verdeckung, Spiegelung und Kontaktschatten zeichnen die Szene einmal statt zweimal (1P).
- `src/game/groundTracks.ts`, `particles.ts`, `softSkin.ts`, `pilotMotion.ts`: Three.js r188 schickte Puffer mit `DynamicDrawUsage` je Durchgang vollständig zur Karte, allein die Fahrspuren 3,9 MB je Bild. Jetzt nur die geänderten Bereiche, in beiden Ketten (1P).
- `src/game/render/chain.ts` (`onePicture`): Matrizen der Szene einmal je Bild statt vor jedem Durchgang (1P).
- `tools/harness/kosten.mjs`: Zeit jedes GPU-Durchgangs mit Name und Ablauf, `TEILE=1` je Material. `live.mjs cpu`: Prozessorzeit je Funktion. `game.ts`: `preset=` mit den Werten der Spielstufe.
- `tools/harness/runde.mjs`: übergibt die Werte der Stufe statt nur ihren Namen, `SET=` ändert einzelne Werte (1P).
- `src/game/settings.ts`, `src/ui/GfxPanels.tsx`, `common.tsx`: Stufe „Extrem“, 14 Regler, sechs Reiter, Kostenpunkte, `GFX_REV` 5 (1O).
- `src/game/render/tuning.ts`, `cascades.ts`, `surface.ts`, `pipeline.ts`, `volumetrics.ts`, `grade.ts`, `materials.ts`, `terrainMaterial.ts`, `pbrTex.ts`, `Game.ts`: Wirkung der Regler (1O).
- `tools/harness/menue.mjs`: Bilder des Grafikmenüs und Gamepad-Erreichbarkeit je Reiter.
- `src/game/render/localFog.ts`, `airVolume.ts`, `Game.ts`: Nebelkörper an Merkmalen der Strecke und Sturmfront als Wand, beide in der Luft der neuen Kette (1L).
- `src/game/render/coat.ts`, `podMaterials.ts`: Staub, Reif und Wasserfilm auf den Pods (1L).
- `src/game/render/cloudLight.ts`, `particles.ts`, `Game.ts`: Tropfen und Flocken im Licht von Düsen, Scheinwerfer, Sonne und Blitz, Aufschlag auf den Triebwerken (1L).
- `src/game/render/grade.ts`: Reif auf der Linse (1L).
- `tools/harness/live.mjs`, `game.ts`: WebGPU auf der Grafikkarte unter Linux, Ansichten `nebel_…` und `front_…`.
- `tools/ci/unit.ts`: Tests für Nebelkörper, Sturmfront und Belag.
- `src/game/visor.ts`, `render/grade.ts`: feine Linsentropfen der neuen Kette (1L).
- `src/game/render/airVolume.ts`, `cloudLight.ts`, `Game.ts`: Blitze erhellen Dunst und Staub (1L).
- `src/game/render/dustField.ts`, `particles.ts`, `Game.ts`: Abwind, Mitreißen und Ansaugen der Pods wirken auf Staub, größere Pools auf Ultra (1K).
- `src/game/render/cloudLight.ts`, `particles.ts`, `Game.ts`: Licht auf Staub, Rauch und Gischt in der neuen Kette (1K).
- `tools/harness/spiegel.ts`, `spiegel.mjs`, `tools/ci/shaderlimits.ts`: Wolkenmessungen, Partikel in der Shaderprüfung.
- `src/game/render/mirror.ts`, `room.ts`, `layer.ts`, `pipeline.ts`, `reflections.ts`, `shadows.ts`, `Game.ts`: Spiegelungen der neuen Kette, Raum im Tunnel (1J).
- `src/game/settings.ts`, `src/ui/GfxPanels.tsx`: `reflQuality` (Schnell, Fein, Voll), sofort wirksam (1J).
- `tools/harness/spiegel.ts`, `spiegel.mjs`, `tools/ci/unit.ts`, `shaderlimits.ts`: Messseite für 1J, Test der Tunnelgeometrie, Raum und Spiegelung in der Texturprüfung.
- `src/game/photoPack.ts`, `pbrTex.ts`, `texWorker.ts`, `textures.ts`, `world.ts`: zwei Güteklassen der Fotosätze, Entpacken im Worker, neue Kennung `pbr-v2` im Zwischenspeicher (1I).
- `src/assets/pbr/*.avif`, `public/hq/`, `tools/photos/pbr.mjs`: Basis als AVIF, HQ-Klasse aus CC0-Scans, Werkzeug für beide (1I).
- `tools/harness/klassen.mjs`, `live.mjs`, `proben.mjs`, `ref.mjs`, `build.mjs`, `game.ts`, `ab.sh`: Abnahmeprobe der Klassen, Prüfseiten liefern `hq/`, Worker wie im Spiel, `hq=0` schaltet die Klasse ab.
- `tools/harness/proben.ts`, `proben.mjs`: Probe `1H` misst Vorpass, Hauptbild und Rest des Bilds mit und ohne Material-Kern.
- `docs/verlauf/2026-12-25-material-kern.md`, `docs/regeln/`, `HANDOFF.md`, `PLAN.PART1.md`: Bericht, drei Regeln für Materialien, Stand.
- `src/game/render/surface.ts` (`surfaceCore`), `tools/harness/game.ts`: Material-Kern in der neuen Kette eingeschaltet, `core=0` zeigt den alten Boden (1H).
- `src/game/terrainMaterial.ts`, `materials.ts`, `world.ts`: ruhiger Glanz auch auf Wasser, Seen und Lava, Höhlen- und Minenfels im Kern (1H).
- `src/game/render/surface.ts`, `terrainMaterial.ts`, `materials.ts`: Gelände wird im Regen so nass wie die Piste, Pfützen auf ebenen Flächen mit Regenringen und Windwellen, Laufspuren am Fels (1H, Punkte 3 und 4).
- `src/game/render/surface.ts`, `materials.ts`, `terrainMaterial.ts`: Material-Kern auch für Piste, Fels und alle Untergründe: Selbstschatten im Relief, ruhiger Glanz, Verdeckung in Vertiefungen, Nässe nach Porosität, Laufspuren an Felswänden. Noch ausgeschaltet (1H).
- `src/game/textures.ts` (`heightSpan`): genutzter Höhenbereich je Textursatz, Relief in echten Zentimetern (1H).
- `src/game/groundOptions.ts`, `world.ts`: Optionen der Untergründe in einem Modul, das Spiel und Shaderprüfung gemeinsam nutzen.
- `tools/ci/shaderlimits.ts`, `unit.ts`: zeichnet jeden Untergrund fest und weich, dazu Piste und Fels je Welt. Test für `heightSpan`.
- `tools/harness/game.ts` (`blur=0`), `ab.sh`, `remote-setup.sh`: Bildproben ohne Bewegungsunschärfe, Einrichtung der Render-Sandbox.
- `tools/harness/proben.mjs`, `proben.ts`, `package.json`: `npm run proben` misst 1D, 1F, 1G und 1M gegen die Grenzen des Plans, unter Windows, Linux und macOS, mit Bericht und Bildern.
- `tools/harness/game.ts`: `aa` gilt auch nach `fast` und `ultra`, neuer Parameter `mb=0|1` (Bewegungsunschärfe).
- `src/game/render/skyPhotos.ts`: Obergrenze der Sonne in den Spiegelungen als einstellbare Größe, Wert unverändert.
- `docs/verlauf/2026-12-25-abnahme.md`, `docs/regeln/tests.md`: Bericht und Regeln der Abnahmeproben.
- `src/game/terrainMaterial.ts`: Gelände auf `ice`, `malastare` und `crystal` vergibt keinen Namen mehr doppelt (1H).
- `src/game/render/surface.ts`, `terrainMaterial.ts`, `groundSampling.ts`, `world.ts`, `Game.ts`: Material-Kern mit Bodenrelief und Glanz-Kantenglättung, ausgeschaltet (1H).
- `tools/ci/shaderlimits.ts`: erkennt doppelt vergebene Namen, `CORE=1` prüft den ausgeschalteten Kern mit.
- `.npmrc`: kleiner Kurzzeitspeicher für Node, senkt die Spitze von `npm run build` von 1,32 auf 1,26 GB.
- `src/game/textures.ts` (`stackSets`), `groundSampling.ts`, `terrainMaterial.ts`, `world.ts`: vier Bodenarten als Ebenen von zwei (gleiche Größe) oder vier Texturen statt acht (1H).
- `tools/ci/shaderlimits.ts`, `unit.ts`: Texturprüfung aus Plan 1H. Die echte Kette zeichnet jede Welt auf einem GPU-Gerät aus Papier, gezählt wird wie bei WebGPU. Letzter Test in `npm run check`, 5 s, ohne Browser.
- `src/game/render/groundPack.ts`, `shadows.ts`, `pipeline.ts`: Farbstreuung in rgb, Verdeckung (64 Stufen) und Kontaktschatten (32 Stufen) im Alphakanal einer Halbfließkomma-Textur, ohne Sampler gelesen. Gestreutes Licht auf 24 begrenzt, Verlaufstextur wird freigegeben (1D).
- `src/game/render/grade.ts`, `pipeline.ts`: Sonnenstrahlen und Blendflecken lesen den Tiefenpuffer über den Knoten. SSGI tauscht aktuelle und vorige Tiefe je Bild, bisher galt jedes zweite Bild die alte (1D).
- `tools/harness/game.ts`: `ultra` überschreibt `ao`, `contact`, `ssgi` nicht mehr, geänderte Parameter laden die Welt neu, neuer Parameter `sh=0..3` (vorher immer Stufe 1).
- `tools/harness/live.mjs`, `guard.sh`: `limits` nennt Schattenkarten, Schattenlampen und WebGPU-Fehler, `dry wgsl` prüft jeden Shadertext. `guard.sh` beendet den Browser, bevor die Sandbox stillsteht.
- `tools/ci/unit.ts`: Test für die gepackte Textur.
- `docs/verlauf/2026-12-25-bildproben-und-boden.md`, `docs/regeln/`, `HANDOFF.md`, `TODO.md`: Bericht, offene Prüfsitzung, Vorgabe „Streckennamen bleiben“, offener Punkt zum Boden.
- `src/game/settings.ts` (`liveGfx`), `src/game/Game.ts`, `tools/ci/unit.ts`: Der Schalter „Neue Grafik-Engine“ im Pausenmenü tauschte beim nächsten geänderten Regler die Kette mitten im Rennen. Ein laufendes Rennen behält jetzt die Kette seiner Welt, Test dazu.
- `tools/harness/ref.mjs`, `docs/regeln/tests.md`: Spalte „Jetzt“ immer mit `engine=next`, Abbruch ohne TRAA-Pipeline.
- `tools/harness/live.mjs`: Prüfseite, die offen bleibt. Laden einmal, danach je Bild 35 bis 170 s statt über 5 min.
- `package.json`: `npm run build` setzt seine Speichergrenze selbst (1.100 MB).
- `HANDOFF.md`, `PLAN.PART1.md`, `README.md`, `docs/`: Stand, Regeln, Quellen, Bericht der Schritte 1D bis 1N.
- `src/game/render/skyPhotos.ts`, `terrain.ts`, `atmosphere.ts`, `Game.ts`: Fernkulisse steht im Dunst des Fotos statt in den Farben des gemalten Himmels (1G).
- `src/game/render/pipeline.ts`: Der Verlauf von TRAA wird nur bei einem echten Kameraschnitt verworfen (1M).
- `src/game/settings.ts`: die acht neuen Regler stehen im Standardprofil (1N, 1M).
- `tools/photos/sky.mjs`, `src/assets/sky/index.json`, `src/game/skies.ts`, `terrainMaterial.ts`, `Game.ts`: Wolkenschatten nach gemessener Wolkigkeit des Himmels (1E, Punkt 4).
- `src/game/atmosphere.ts`, `render/airVolume.ts`, `Game.ts`: Dunst 26 % dunkler als der Horizont, halber Sonnenanteil in der Luft (1G).
- `src/game/cameraFeel.ts`, `playerView.ts`, `Game.ts`: weiches Wackeln je Ursache, Kopfträgheit im Cockpit, Federung im Verfolger (1M).
- `src/game/render/lensBlur.ts`, `pipeline.ts`: Bewegungsunschärfe je Pixel, Tiefenschärfe für TV, Orbit und Einflug (1M).
- `src/game/settings.ts`, `src/ui/GfxPanels.tsx`, `tools/ci/unit.ts`: Regler für Wackeln, Neigung, Unschärfe, Tiefenschärfe, Test der Kamera (1M).
- `src/game/render/look.ts`, `pipeline.ts`, `grade.ts`: Tonkurve AgX, ACES oder Neutral, Farbkorrektur je Welt, Streuung unter einer Farbstufe (1N).
- `src/game/settings.ts`, `src/ui/GfxPanels.tsx`, `src/game/Game.ts`: Farbwiedergabe, Helligkeit, Kontrast, Sättigung, sofort wirksam (1N).
- `src/game/render/airVolume.ts`, `volumetrics.ts`, `pipeline.ts`: Luftvolumen mit Schattenkästen und Lampen statt der Sonnenstrahlen, ab Stufe 1 der Volumetrie (1G).
- `src/game/render/skyPhotos.ts`, `src/game/atmosphere.ts`, `src/game/Game.ts`: Dunst in der Himmelsfarbe der Blickrichtung, Dichte und Düsenlicht je Bild (1G).
- `tools/photos/sky.mjs`, `src/assets/sky/`: Himmelswerkzeug, 27 Himmel (Poly Haven, CC0) mit 2,8 MB und gemessenem Sonnenstand (1F).
- `src/game/skies.ts`, `src/game/environment.ts`: Himmel je Welt, Stunde und Wetter, Sonnenhöhe aus dem Foto, Überblendung auf der Zeitachse (1F).
- `src/game/render/skyPhotos.ts`, `src/game/sky.ts`, `src/game/Game.ts`: Foto-Himmel auf der Kuppel und in den Spiegelungen, Bodenfarbe unter dem Horizont (1F).
- `src/game/render/exposure.ts`, `src/game/render/pipeline.ts`: Belichtung folgt dem Bild (1F).
- `tools/ci/unit.ts`, `tools/harness/build.mjs`: zwei Tests für die Himmel, WebP in den Prüfseiten (1F).
- `tools/ci/unit.ts`: Test für Auflösung, Abdeckung und Bewegung der Schattenkästen (1E).
- `src/game/render/cascades.ts`, `src/game/sunShadow.ts`, `sunShafts.ts`, `Game.ts`: drei Schattenkästen, Lage der Karte für die Sonnenstrahlen (1E).
- `docs/regeln/grafik.md`, `docs/regeln/tests.md`: Regeln zu Verdeckung, Puffer, Schattenkästen, schneller Probe.
- `src/game/render/shadows.ts`, `pipeline.ts`, `grade.ts`: Verdeckung, Kontaktschatten, SSGI der neuen Kette (1D).
- `src/game/Game.ts`, `settings.ts`, `src/ui/GfxPanels.tsx`, `tools/harness/game.ts`: Schalter `contactShadows` und `ssgi`, Parameter der Prüfseite (1D).
- `docs/verlauf/2026-12-24-render-kette.md`, `docs/verlauf/README.md`: Bericht der Schritte 1B, 4A und 1C.
- `docs/regeln/grafik.md`, `docs/regeln/tests.md`, `README.md`, `HANDOFF.md`, `PLAN.PART1.md`: zwei Ketten, Messlauf, Einstieg.
- `src/game/render/pipeline.ts`: TRAA, Schärfung, Erkennung von Kameraschnitten, Prüfbilder.
- `src/game/Game.ts`, `src/game/settings.ts`, `src/ui/GfxPanels.tsx`, `tools/harness/game.ts`: Schnitt beim Rückblick, Beschriftung TRAA, Parameter `post` und `aa`, zwölf Bilder je Aufnahme.
- `src/game/bench.ts`, `src/ui/BenchPanel.tsx`: Messlauf, Auswertung, Anzeige.
- `src/App.tsx`, `src/ui/RaceView.tsx`, `src/ui/screens.tsx`, `src/game/Game.ts`, `src/game/render/chain.ts`, `src/game/post.ts`, `src/game/render/pipeline.ts`: Anschluss des Messlaufs.
- `tools/ci/unit.ts`: Test für Auswertung, festen Zufall und festes Feld.
- `package.json`, `package-lock.json`: three und @types/three 0.188.0.
- `src/game/render/`: `chain.ts` (Schnittstelle, Aufwärmen, Pipelinezähler), `prepass.ts`, `pipeline.ts`, `grade.ts`, `reflections.ts`, `volumetrics.ts`, `ssr187.js` (r187-Fassung der Spiegelungs-Node, MIT).
- `src/game/post.ts`, `src/game/sunShadow.ts`: auf die Bausteine und r188 umgestellt.
- `src/game/Game.ts`, `playerView.ts`, `settings.ts`, `src/ui/GfxPanels.tsx`, `tools/harness/game.ts`: Umschalter `engine`, `GFX_REV` 4.
- `tools/harness/ref.mjs`, `tools/harness/game.ts`, `docs/regeln/tests.md`: Vergleichswerkzeug mit Bogen, Messwerten und Anleitung.
- `STATE.md`, `HANDOFF.md`: Basis, Sitzungsbranch und Freigabe für Sitzung 2.
- `PLAN.PART1.md` bis `PLAN.PART4.md`, `PLAN.WORLDS.md`: Plan mit 103 Schritten, Haltepunkten und Weltvorgaben.
- `reference/pod-demo/`: Demo-Racer als Grafikreferenz mit sieben Bildern und Textur-Skript.
- `docs/verlauf/2026-12-24-ausgangslage/`, `docs/verlauf/2026-12-24-grafikplan.md`: Startbilder und Bericht.
- `HANDOFF.md`, `TODO.md`, `docs/verlauf/README.md`: Einstieg und Index.

#### COMPLETED STEPS

- **2O:** Weltsatz Baroonda. Beleg: Prüfläufe auf `0c55ae7264c2cc4878672249d8cd10fa744f0830`, [Bericht](docs/verlauf/2026-12-28-baroonda.md).
- **2NB:** Aschefall-Sprint. Beleg: Prüfläufe auf `e305e11df90c5d5bad188fe2e3e8e21242d16714`, [Bericht](docs/verlauf/2026-12-27-aschefall-sprint.md).
- **2NA:** Magma-Inferno. Beleg: Pflichtprüfungen auf `91471bb`, Bildproben Tag und Nacht.
- **2N:** Weltsatz Mustafar. Beleg: Prüfläufe auf `49254e78cd9b249630112a83098ac3081a50e8fc`, [Bericht](docs/verlauf/2026-12-27-mustafar.md).
- **2MB:** Orte des Methan-Derbys, kein Fels über höheren Straßen. Beleg: Prüfläufe auf `e9ba7cfb295fa672f51febc148bbb92fc77a130b`, [Bericht](docs/verlauf/2026-12-27-methan-derby.md).
- **2MA:** Orte des Malastare-100-Sprints. Beleg: Prüfläufe auf `14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6`, [Bericht](docs/verlauf/2026-12-27-malastare-100.md).
- **2M:** Weltsatz Malastare. Beleg: Prüfläufe auf `eebb3f130d08207192b6b4a80789e9dcfdb15b47`, [Bericht](docs/verlauf/2026-12-27-malastare.md).
- **2LB:** Orte des Heulerschlucht-Sprints. Beleg: Prüfläufe auf `7d4c1fbd17a975bd8510092b18d0a13c557d2b06`, [Bericht](docs/verlauf/2026-12-27-heulerschlucht.md).
- **2L, 2LA:** Weltsatz Ando Prime und Orte des Frostspalt-Rings. Beleg: Prüfläufe auf `e58e4f4c2dafe52cf68b3cdd2715bb50c039afc0`, [Bericht 2L](docs/verlauf/2026-12-27-ando-prime.md), [Bericht 2LA](docs/verlauf/2026-12-27-frostspalt.md).
- **2F, Nachbesserung:** Tatooine und Mustafar ohne Vegetation. Beleg: Prüfläufe auf `04f68eba00420d3a15eb9e7e4eaf0dbef60fc46e`.
- **2I:** Furchen als Gräben je Boden, Spur im Schnee, Verfüllung je Welt. Beleg: Prüfläufe auf `95822ee56594ad96abf2f62ca671916f3249ca93`, [Bericht](docs/verlauf/2026-12-26-spuren.md).
- **2H:** Zerbrechliche Objekte, Geländer, Druckwelle, gleiche Trümmerlage online. Beleg: Prüfläufe auf `caed6d816327fee6b41e9a38d3d4b4abbef74908`, [Bericht](docs/verlauf/2026-12-26-zerbrechliches.md).
- **2G:** Baukasten, acht Startanlagen, Bausprache je Planet, erfundene Marken. Beleg: Prüfläufe auf `a8b40a4d690e8e73b0b062d8e3c54f8f1e602d54`, [Bericht](docs/verlauf/2026-12-26-bauten.md).
- **2F:** 19 Pflanzenarten, Wind, Schneelast, Bewuchs auf Bauten. Beleg: Prüfläufe auf `4b111dc`, Zählung und [Bericht](docs/verlauf/2026-12-26-vegetation.md).
- **2E:** Meer, Lava, Methan, Bäche, Fälle. Beleg: Prüfläufe auf `ae7731c4f7ee1f9c369b815f26dd1056d1699b1b`, [Bericht](docs/verlauf/2026-12-26-fluide.md).
- **2D:** Erzählorte und Streu nach Ursache, kein Abschnitt über 400 m ohne Blickfang. Beleg: Prüfläufe auf `f4e0146`, Lückenmessung im Spiel, [Bericht](docs/verlauf/2026-12-26-orte-und-meer.md).
- **2C:** Übergänge und Streckenrelief, 170 von 170 Randstellen ohne gerade Kante über 6 m. Beleg: Prüfläufe auf `7543519`, [Bericht](docs/verlauf/2026-12-26-uebergaenge.md).
- **2B:** Felsbaukasten mit 24 Formen je Welt, Vielfalt-Regel. Beleg: Prüfläufe auf `ef543a9`, [Bericht](docs/verlauf/2026-12-26-felsen.md).
- **1P:** Abnahme Teil 1. Beleg: Prüfläufe, 68 Ansichten und sechs Rundenfahrten auf `bbf2931`.
- **1O:** Stufe „Extrem“, 14 Regler, sechs Reiter. Beleg: Prüfläufe auf `c5b0d02`, Wirkung je Regler im Bild gemessen.
- **1H:** Material-Kern für alle 25 Untergründe, Gelände, Fels und Höhlen. Beleg: Bilder aus Wüste, Eis und Regen mit 0 Fehlern, Prüfläufe auf `ecd6564`, keine Datei mit Fahrwerten geändert.
- **1G:** Luftvolumen, Dunst in Himmelsfarbe. Beleg: 0,17 ms auf der RTX 4090, Stand `a1efca3`. Örtliche Nebelkörper laufen in 1L mit.
- **1N:** Tonkurve, Farbkorrektur je Welt, Regler. Beleg: Messung an vier Aufnahmen, Prüfläufe auf `17dc98a`.
- **1E:** Drei Schattenkästen in einer Textur. Beleg: Prüfläufe auf `73eb6fb`.
- **1C:** Vorpass mit Bewegungsvektoren, TRAA, RCAS. Beleg: Prüfläufe auf `6381969`.
- **4A:** Messstand. Beleg: Prüflauf und zwei Messläufe auf `25d91d5`.
- **1B:** Three.js r188, Umschalter `engine`, neue Kette mit Vorpass. Beleg: Prüfläufe auf `21a93ea`.
- **1A:** `node tools/harness/ref.mjs <strecke>` liefert Bogen und JSON ohne Handarbeit. Beleg: Lauf auf `boonta` mit Exit 0, 184 Pipelines, höchstens 14 Texturen je Stufe.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2027-01-01T04:41Z | 2R | `2dea83e` | gates.sh auf der CPU-Sandbox | FAIL | „plants: nothing grows on Tatooine, Mustafar and the moon“: „glasstrauch“ grows nowhere. Übrige vier Prüfungen Exit 0. In Sitzung 75 behoben. |
| 2027-01-01T03:13Z | 2Q | `6adefbf` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 516 Modultests, HTTP 200. |
| 2027-01-01T03:04Z | 2Q | `6adefbf` | `loch.ts`, beide Mondstrecken, 561 Blicke (GPU-Sandbox) | PASS | Im Mittel 0,17 und 0,09 %. Die vier höchsten Werte (bis 7,5 %, Nebenweg 4) zeigen im Bild geschlossenen Fels. |
| 2027-01-01T03:07Z | 2Q | `6adefbf` | Zehn Ansichten alt gegen neu, Ultra, WebGPU (GPU-Sandbox) | PASS | 0 Meldungen, [Bericht](docs/verlauf/2027-01-01-gefaengnismond.md). |
| 2027-01-01T02:26Z | 2Q | `720af9d` | npm run check auf dem gesicherten Arbeitsbaum (CPU-Sandbox) | FAIL | 1 Test: „industrial plates have staggered joints“, `oovoRoad` hat eine durchgehende Fuge (208 Texel in Zeile 0). |
| 2027-01-01T02:07Z | 2P, 2Q | `f75a9b0` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 516 Modultests, HTTP 200. |
| 2027-01-01T02:08Z | 2P | `f75a9b0` | `gleich.sh` reef 8, 36, 61, 84 %: Bild mit Herden gegen dasselbe Bild ohne (GPU-Sandbox) | PASS | Jedes Teil am selben Platz, Unterschiede nur an Kanten (Glättung). |
| 2027-01-01T01:53Z | 2P | `f75a9b0` | `runde.mjs reef 20 webgpu high` vorher und nachher (GPU-Sandbox) | PASS | 9,0 auf 21,3 Bilder/s, Zeichnen 103,3 auf 37,9 ms, 2.053 auf 623 Geometrien, Zielpunkt gleich. |
| 2026-12-31T23:03Z | 2P | `5098d12` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 515 Modultests, HTTP 200. |
| 2026-12-31T22:56Z | 2P | `c755bb70de8d68945473476a7074dab84d759def` | gates.sh auf der CPU-Sandbox | PENDING | |
| 2026-12-31T22:54Z | 2P | `c755bb70de8d68945473476a7074dab84d759def` | `aufweg.js` auf beiden Aquilaris-Strecken, zwölf Ansichten, Ultra (GPU-Sandbox) | PASS | Kein Bau mehr auf einer Brücke, vorher elf Bautypen. 0 Meldungen. |
| 2026-12-31T22:50Z | 2P | `c755bb70de8d68945473476a7074dab84d759def` | ONLY=„Aquilaris: quarters“ mit Abstand zu allen Wegen einschließlich Brücken | PASS | 1 Test. |
| 2026-12-31T22:50Z | 2LR, 2P | `545e7654036ee2de4a36c69725cbe44d162632aa` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 515 Modultests, HTTP 200. |
| 2026-12-31T22:19Z | 2P | Arbeitsbaum | Beide Aquilaris-Strecken, Strand nass, je drei Ansichten, Ultra (GPU-Sandbox) | FAIL | 0 Meldungen, aber der Sand ist grau statt sandfarben. |
| 2026-12-31T22:00Z | 2PA, 2PB | Arbeitsbaum | Seeröhren beider Strecken, acht Ansichten, Ultra, WebGPU (GPU-Sandbox) | PASS | 0 Meldungen. |
| 2026-12-31T21:52Z | 2P, 2LR | `e42b102db1eb35a330c2bafd98dcb6836c729d1c` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 515 Modultests, HTTP 200. |
| 2026-12-31T21:41Z | 2P | Arbeitsbaum | Aquilaris-Küstenlauf und Hufeisenriff-Sprint, je 12 Ansichten, Ultra (GPU-Sandbox) | PASS | 0 Meldungen, Fahrwerte alt gegen neu auf vier Stellen gleich. |
| 2026-12-31T21:32Z | 2LR | `7cae933f0e65eebc8238cd722f66fc414227831a` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 515 Modultests, HTTP 200. |
| 2026-12-31T15:16Z | 2LR | `c755bb70de8d68945473476a7074dab84d759def` | `window.holes` in den Eishöhlen, Nebenweg 4 (frost) und 3 (howler) | PASS | Rückseiten von Fels im Bild: 3,1 statt 15,9 % und 2,6 statt 13,5 %. Kein Fels mehr auf der Fahrbahn, der Rest liegt hinter den Durchbrüchen. |
| 2026-12-31T15:05Z | 2LR, 2P | `7a0b78a4dc9fff557d11decfa28ff5ccb07a3e9a` | gates.sh | PASS | Alle fünf Exit 0, 515 Modultests, HTTP 200. |
| 2026-12-31T14:20Z | 2LR | `20c2656` | gates.sh | FAIL | Test `ambience: every track of a world with a kit …`, behoben in `7a0b78a`. |
| 2026-12-31T04:58Z | 2P | `c755bb70de8d68945473476a7074dab84d759def` | gates.sh auf der CPU-Sandbox | PENDING | |
| 2026-12-31T04:55Z | 2P | Arbeitsbaum | Aquilaris-Küstenlauf, 12 Ansichten, Ultra (GPU-Sandbox) | PASS | 0 Fehlermeldungen. Pontons, Kreidefels, türkise Seeröhre. |
| 2026-12-31T04:55Z | 2P | Arbeitsbaum | ONLY= night materials, textures, materials: no material, surfaces, photo, Aquilaris, ocean, tunnel (CPU-Sandbox) | PASS | 33 Tests. |
| 2026-12-31T04:44Z | 2OB | `844446530a918608a9eaa1490c9104437e1cc054` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 515 Modultests, 17 Strecken, Relay HTTP 200, beide Builds. |
| 2026-12-31T04:36Z | 2OB | `844446530a918608a9eaa1490c9104437e1cc054` | Kronendach-Ring, Wetter „Aufklarend“, vier Stellen trocken und kurz nach dem Regen (GPU-Sandbox) | PASS | Dampf steigt neben der Straße auf, Fahrbahn frei, 0 Meldungen. |
| 2026-12-31T04:33Z | 2OB | Arbeitsbaum | ONLY= life:, mist:, local fog, storm front, weather (CPU-Sandbox) | PASS | 17 Tests, zwei neue: Dampf nach dem Regen, Schwärme steigen vor dem Feld auf. |
| 2026-12-31T04:20Z | 2OB | `5ef6ebd2a92ddae9e45019cd1ae293928d56624c` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 513 Modultests, 17 Strecken, Relay HTTP 200, beide Builds in 15 s. |
| 2026-12-31T04:14Z | 2OB | `5ef6ebd2a92ddae9e45019cd1ae293928d56624c` | Kronendach-Ring, 16 Ansichten aus Fahrersicht, Ultra (GPU-Sandbox) | PASS | 0 Fehlermeldungen. Dom mit Regenvorhang bei 77 %, Wurzelstollen bei 58 %. |
| 2026-12-31T04:12Z | #49 | `a877874` (Branch von 7E, nur gelesen) | `npm run build` mit 1.982 MB, ohne und mit `tools/kitAssets.mjs` und `vite.web.config.ts` von hier | PASS | Ohne: bricht ab bei 1.579 MB. Mit: 20 s, Node 1.123 MB, 400 MB frei. |
| 2026-12-31T04:09Z | 2OB, #49 | Arbeitsbaum | `npm run build` auf einer Maschine mit 1.982 MB | PASS | 17 s, Node höchstens 887 MB, esbuild 129 MB, mindestens 726 MB frei. Vorher: Node-Speicher voll nach 18 s. |
| 2026-12-31T04:16Z | 2OB | Arbeitsbaum | ONLY= sight:, canyons, ways: nothing, glades:, ice world, every track of a world with a kit, alts: a rival sent (CPU-Sandbox) | PASS | 9 Tests. |
| 2026-12-31T04:03Z | 2OB | `6b6bb6011753acd20d3584a3bdb90089f8f04c20` | ONLY= drops:, canyons, glades:, river:, sight:, caves, tunnels, materials, story und weitere (CPU-Sandbox) | FAIL | Nur `sight:` rot, 336 m ohne Bau am Kronendach-Ring. Behoben. `drops:` war auf `838016d` rot und besteht. |
| 2026-12-31T02:30Z | 2OB | `838016d319fb9dd8dbafaf07cb429132c87defef` | gates.sh auf der CPU-Sandbox | FAIL | Test `drops:`. Übrige Prüfungen bestanden. |
| 2026-12-31T02:00Z | 2OB | Arbeitsbaum | ONLY= canyons, glades:, river:, sight:, every track of a world with a kit, alts: a rival sent, forks:, story, terrain (CPU-Sandbox) | PASS | 46 Tests. Der Ring ist in `canyons`, `glades:` und `sight:` neu dabei. |
| 2026-12-31T01:47Z | 2OB | Arbeitsbaum | `sicht.mjs canopy jungle` | PASS | Ring: auf 94 % der offenen Strecke ist ein Bau zu sehen. Sprint vorher nur 50 %, behoben mit `STOPGAPS`. |
| 2026-12-31T00:41Z | 2LR | `9cd832775e1d5cc041bfe2a2802833fefba724a0` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0 in 515 s: 513 Modultests, 17 Strecken, Relay HTTP 200, beide Builds. |
| 2026-12-31T00:44Z | 2LR | Arbeitsbaum | Frostspalt-Ring und Heulerschlucht je 16 Ansichten an vorher leeren Stellen, Ultra (GPU-Sandbox) | PASS | Bauten im Blick, 0 Meldungen. |
| 2026-12-31T00:40Z | 2LR | Arbeitsbaum | ONLY= sight:, ice world, every track of a world with a kit, canyons, story, rocks, ways: nothing (CPU-Sandbox) | PASS | 9 Tests, der Test „sight“ ist neu. |
| 2026-12-31T00:36Z | 2LR | Arbeitsbaum | `sicht.mjs frost howler`, vorher und nachher | PASS | Etwas im Blick auf 97 statt 75 % und 92 statt 67 % der offenen Strecke, längstes leeres Stück 112 statt 368 m und 240 statt 704 m. |
| 2026-12-31T00:32Z | 2LR | `584d5fd237399c368d494cff1dcd95d003aa4403` | gates.sh auf der CPU-Sandbox | FAIL | 513 Modultests, 17 Strecken, beide Builds und Relay HTTP 200 bestanden. Nur der Relay-Test im Parallellauf überschritt 90 s, Blender rechnete nebenher. Einzeln bestanden. |
| 2026-12-31T00:19Z | 2LR | Arbeitsbaum | Frostspalt-Ring und Dschungelfluss-Sprint je 20 Ansichten aus Fahrersicht, Ultra (GPU-Sandbox) | PASS | Fels überall geschlossen, 0 Meldungen. Auf dem Ring noch lange Stücke ohne Bauten. |
| 2026-12-31T00:18Z | 2LR, 2OA | Arbeitsbaum | ONLY= alts: a rival sent, glades:, ice world, every track of a world with a kit, terrain (CPU-Sandbox) | PASS | 37 Tests. |
| 2026-12-30T23:48Z | 2OA | `90f4db60e38f547771a095db83db4ecdbb7fac02` | gates.sh auf der CPU-Sandbox | FAIL | Test „alts“: Am Dschungelfluss-Sprint fuhr ein Gegner mit 79 % statt 91 % in den Hochweg. Die Lichtung lag direkt vor dem Abzweig. Behoben (`FORK`). Übrige Prüfungen bestanden. |
| 2026-12-30T23:40Z | 2OA | Arbeitsbaum | Dschungelfluss-Sprint 12 Ansichten, Ultra (GPU-Sandbox) | PASS | Straße frei, Lichtungen offen, 0 Meldungen. |
| 2026-12-30T23:39Z | 2OA | Arbeitsbaum | ONLY= canyons, glades:, terrain, forks:, every track of a world with a kit (CPU-Sandbox) | PASS | 41 Tests. |
| 2026-12-30T23:34Z | 2OA | Arbeitsbaum | ONLY= canyons und Bilder | FAIL | Der Boden der Lichtungen galt auch unter der Fahrbahn, 87 Punkte über der Straße. Behoben in `dig`. |
| 2026-12-30T23:32Z | 2OA | Arbeitsbaum | TRACK=jungle SECS=110 sim.mjs, vorher und nachher | PASS | 0 Abstürze, 123 statt 122 m/s im Schnitt. |
| 2026-12-30T23:29Z | 2LR | `1f9c1df60b3d649890466fd548e8ca7f7d14ab94` | gates.sh auf der CPU-Sandbox | FAIL | Test „erosion“: Der Dschungel hat als Kalkgebirge weniger Flüsse in den Bergen (40 statt 60 Punkte). Schwelle angepasst, übrige 508 Tests, Strecken und Relay bestanden. |
| 2026-12-30T23:20Z | 2LR | `1f9c1df60b3d649890466fd548e8ca7f7d14ab94` | Heulerschlucht 12 Ansichten, Ultra (GPU-Sandbox) | PASS | Fels überall geschlossen, kein Zackenkamm, 0 Meldungen. |
| 2026-12-30T23:19Z | 2LR | `1f9c1df60b3d649890466fd548e8ca7f7d14ab94` | ONLY= terrain, near ground, walls:, every track of a world with a kit, Baroonda (CPU-Sandbox) | PASS | 53 Tests. |
| 2026-12-30T18:10Z | 2LR | `b67acfd769a022837e57bd162132b6407297b2a0` | gates.sh auf der CPU-Sandbox | PASS | 509 Modultests, 17 Strecken, Relay HTTP 200, beide Builds. |
| 2026-12-30T18:00Z | 2LR | `b67acfd769a022837e57bd162132b6407297b2a0` | Frostspalt-Ring 6 und Heulerschlucht 9 Ansichten, Ultra (GPU-Sandbox) | PASS | Gipfel mit Schneerinnen, Bergfuß läuft in Spornen aus, 0 Meldungen. |
| 2026-12-30T17:58Z | 2LR | `b67acfd769a022837e57bd162132b6407297b2a0` | ONLY= canyons, walls:, outcrops, scenery (CPU-Sandbox) | PASS | Kein Fels auf einer Straße. |
| 2026-12-30T17:52Z | 2LR | Arbeitsbaum | ONLY= canyons (CPU-Sandbox) | FAIL | Frostspalt-Ring: Ein Wandende tauchte 38 m in den Hang und kam auf Weg 2 bei 19 % heraus, 14 m hoch. Behoben (`hind`). |
| 2026-12-30T16:52Z | 2KR | `028ca4995687c0ba183c4b2eb4e0167f144b40de` | gates.sh auf der CPU-Sandbox | PASS | 509 Modultests, 17 Strecken, Relay HTTP 200, beide Builds. |
| 2026-12-30T16:44Z | 2KR | `028ca4995687c0ba183c4b2eb4e0167f144b40de` | Rundblick Boonta, 12 Ansichten, und Arena bei 64, 46, 16 % (GPU-Sandbox, Ultra) | PASS | Keine gerade Schnittkante, keine glatte Scheibe, jede Wand sitzt auf dem Boden. 0 Meldungen. |
| 2026-12-30T16:42Z | 2KR | `028ca4995687c0ba183c4b2eb4e0167f144b40de` | ONLY= canyons, walls:, outcrops, scenery, caves:, rock kit, ways:, anchor, decks (CPU-Sandbox) | PASS | Kein Fels auf oder über einer Straße. |
| 2026-12-30T15:31Z | 2KR | `4dd696d070f85913e9f6f6bbb624692efaffa30e` | gates.sh auf der CPU-Sandbox | PASS | 509 Modultests, 17 Strecken, Relay HTTP 200, beide Builds. |
| 2026-12-30T15:24Z | 2KR | `4dd696d070f85913e9f6f6bbb624692efaffa30e` | Sichtkontrolle auf Schwebendes, Boonta und Dünenpass, je 12 Blicke zur Wand (GPU-Sandbox) | PASS | Fels sitzt überall auf dem Boden, 0 Meldungen. |
| 2026-12-30T15:20Z | 2KR | `4dd696d070f85913e9f6f6bbb624692efaffa30e` | Ladezeit auf Ultra (GPU-Sandbox, während der Pflichtprüfungen) | PASS | Boonta 124 s (vorher 214), Dünenpass 109 s (vorher 187). |
| 2026-12-30T15:20Z | 2KR | `e7a3ec58b22cae2a7a2a84072cc33a81b3e9eb53` | gates.sh: alle fünf Pflichtprüfungen (CPU-Sandbox) | PASS | 509 Modultests, 17 Strecken, Relay HTTP 200, beide Builds. |
| 2026-12-30T15:13Z | 2KR | `e7a3ec58b22cae2a7a2a84072cc33a81b3e9eb53` | Höhen, Straßenabstand und Bodenart an 270.400 Punkten je Strecke, alt gegen neu, sieben Strecken (CPU-Sandbox) | PASS | Prüfsumme gleich, Abfragen 6,6 auf 1,7 s. |
| 2026-12-30T15:08Z | 2KR | `e7a3ec58b22cae2a7a2a84072cc33a81b3e9eb53` | Bildzeit auf Ultra in voller Fahrt, Boonta 2, 36, 62 % (GPU-Sandbox) | PASS | 150 %: 55, 57, 69 ms. 100 %: 35, 37, 48 ms. Nur Prozessor: 22 bis 26 ms. |
| 2026-12-30T14:57Z | 2KR | `e7a3ec58b22cae2a7a2a84072cc33a81b3e9eb53` | Wände allein gegen fünf Anteile, Boonta und Frostspalt (CPU-Sandbox) | PASS | Prüfsumme über alle Ecken, Dreiecke, Steine und Fugen gleich. |
| 2026-12-30T14:50Z | 2KR | `b6c47a02c99768bbba4537d1b473989c8c8d8d13` | gates.sh auf der CPU-Sandbox | FAIL | Nur `rock kit`: Der Test erlaubte 32 Objekte, seit Sitzung 53 hat ein Fels fünf Stufen, also 40. Grenze an die Stufenzahl gebunden. Übrige vier Prüfungen Exit 0. |
| 2026-12-30T13:17Z | 2KR | `b6c47a02c99768bbba4537d1b473989c8c8d8d13` | Bilder mit und ohne Herden, vier Strecken, 20 Ansichten (GPU-Sandbox) | PASS | Fels, Straße und Bauten deckungsgleich, 0 Meldungen. Größter Abstand 4,3 % am Dünenpass bei 10 %: ziehender Dunst. |
| 2026-12-30T12:44Z | 2KR | Arbeitsbaum | Boonta Ultra, dieselbe Sitzung mit und ohne Gruppen, vier Ansichten (GPU-Sandbox) | PASS | Bildabstand 0,4 bis 0,7 % bei 0,2 % Eigenrauschen. Objekte je Bild 700 bis 924 statt 1.683 bis 2.945. |
| 2026-12-30T12:27Z | 2KR | `6d4dfda` | gates.sh | FAIL | Nur zwei Modultests, die noch drei Felsstufen erwarteten bzw. nicht auf den Vereinfacher warteten. Beide behoben. |
| 2026-12-29T20:36Z | 2KR | `c755bb70de8d68945473476a7074dab84d759def` | gates.sh: alle fünf Pflichtprüfungen | PENDING | |
| 2026-12-29T20:35Z | 2KR | `c755bb70de8d68945473476a7074dab84d759def` | ONLY="canyons", "caves:", "scenery" npm run check:unit (CPU-Sandbox) | PASS | Kein Fels auf oder neben einem Hochweg, höchstens 0,48 % verdrehte Höhlenfläche. |
| 2026-12-29T20:07Z | 2KR | `b4169fac4b2e0a1da4fecd24113110ccccb19646` | gates.sh | FAIL | `caves:`: Höhlenpunkte außerhalb der Haube (behoben). Netztest im Parallellauf nach 90 s abgebrochen, einzeln in 4 s bestanden. |
| 2026-12-29T18:46Z | 2KR | `c755bb70de8d68945473476a7074dab84d759def` | ONLY="caves:" npm run check:unit (CPU-Sandbox) | PASS | Zwei Tests: freie Fahrbahn, Drehsinn der Flächen, Stückenden passen aneinander. Der neue Test fand eine Schurre über der Bahn, behoben. |
| 2026-12-29T18:12Z | 2KR | `489fcf8` | gates.sh: alle fünf Pflichtprüfungen | PASS | 507 Modultests, Relay HTTP 200, Einzeldatei. |
| 2026-12-29T17:19Z | 2KR | `dcabddf8320b0c6698fd301c675999c82df57665` | gates.sh: alle fünf Pflichtprüfungen | PASS | 507 Modultests, 17 Strecken, 26 Modelle, Relay HTTP 200, Einzeldatei. |
| 2026-12-29T14:05Z | 2KR | `c755bb70de8d68945473476a7074dab84d759def` | gates.sh auf der CPU-Sandbox | PENDING | |
| 2026-12-29T14:03Z | 2KR | `c755bb70de8d68945473476a7074dab84d759def` | ONLY="ambience", "ways:", "canyons", "walls", "scenery", "outcrops", "alts:" npm run check:unit | PASS | Alle grün, darunter die beiden Tests aus dem Lauf darunter. |
| 2026-12-29T13:59Z | 2KR | Arbeitsbaum | node tools/ci/parallel.mjs auf der CPU-Sandbox | FAIL | Nur `ambience`: Lampenkette von 66 m am Dünenpass, Folge der breiteren Schlucht. Behoben (`spans`). |
| 2026-12-29T13:58Z | 2KR | Arbeitsbaum | runde.sh auf der GPU-Sandbox, drei Strecken | PASS | 17 Bilder, keine Shader-Meldung. Nichts Fremdes mehr auf Plattenweg, Kielsteg, Förderbrücke, Aquädukt. Klippenfels an Erzgang 84 % und Tankweg 17 % wird noch gemeldet. |
| 2026-12-29T13:26Z | 2KR | `95769df423a9f4ec019aaa9a29296ca05b9d1db9` mit neuem Bausatz | node tools/ci/parallel.mjs auf der CPU-Sandbox | PASS | 507 Modultests, alle Strecken, Pods, Relay, 321 s. |
| 2026-12-29T13:21Z | 2KR | `95769df423a9f4ec019aaa9a29296ca05b9d1db9` | npm run build auf der Maschine mit 2 GB | PASS | Exit 0 in 23 s, Einzeldatei 70,3 MB. |
| 2026-12-29T05:58Z | 2KR | `2619f387e805dda0518ba815dc7ac749373f5018` | gates.sh auf der CPU-Sandbox | FAIL | Ein Modultest: `tunnel ceiling`. Behoben in `8431092`, übrige vier Prüfungen Exit 0. |
| 2026-12-29T05:56Z | 2KR | `2619f387e805dda0518ba815dc7ac749373f5018` | ONLY="ways: nothing that stands" npm run check:unit | PASS | Kein Bauteil unter oder in einem Hochweg. Ohne die Korrektur rot (Boonta, 23 m unter dem Deck). |
| 2026-12-29T05:40Z | 2KR | `2619f387e805dda0518ba815dc7ac749373f5018` | ONLY="alts: …" (7 Tests), arches, caves, outcrops, nothing of its scenery | PASS | Elf Arme: höchstens 15 m/s Höhensprung je Bild, keine Wandberührung, Zeit höchstens 2 s neben der Hauptstrecke. |
| 2026-12-29T03:20Z | 2KR | `f7d32134` | gates.sh auf der CPU-Sandbox | SKIP | Sitzung unterbrochen, ersetzt durch den Lauf auf dem neuen Stand. |
| 2026-12-29T03:18Z | 2KR | `2619f387e805dda0518ba815dc7ac749373f5018` | ONLY="caves: rock", "arches: every", "outcrops: ribs" npm run check:unit | PASS | Vier Höhlen ohne Fels unter 8,4 m, Unterseite der drei Bögen höchstens 1,5 m innerhalb und 4 m außerhalb der Trefferlinie, kein Fels auf der Piste. |
| 2026-12-29T02:57Z | 2KR | Arbeitsbaum | npm run build auf der Maschine mit 2 GB | PASS | Exit 0 in 24 s, 207 MB Reserve (vorher 61), Einzeldatei 57,2 MB. |
| 2026-12-29T02:52Z | 2KR | Arbeitsbaum | npm run build auf der Maschine mit 2 GB | FAIL | Mit den neuen Bausätzen (27 MB) vom System beendet. Behoben: sie laufen nicht mehr durch den Bündler, `tools/build.mjs` hängt sie an. |
| 2026-12-29T02:36Z | 2KR | `a6dcedcb1fbef809defb039e49bd186242188bb5` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 509 Modultests, alle Strecken, Relay, HTTP 200. |
| 2026-12-29T01:34Z | 2KR | Arbeitsbaum der CPU-Sandbox, Inhalt gleich `a6dcedcb1fbef809defb039e49bd186242188bb5` | npm run check:unit | PASS | 509 Modultests. |
| 2026-12-29T01:24Z | 2KR | `cfe55499e8593ebcbe4830d85ce11dd4014807d4` | gates.sh auf der CPU-Sandbox | FAIL | Ein Modultest von 509: `Boonta-Kessel: nothing of its scenery reaches into the road`. Der neue Test lud den Bausatz vor den alten, die dann ihre Platzhalter nicht mehr fanden. Die zwei neuen Tests stehen jetzt am Ende. Übrige vier Prüfungen Exit 0. |
| 2026-12-29T01:14Z | 2KR | `cfe55499e8593ebcbe4830d85ce11dd4014807d4` | ONLY="caves: rock", "outcrops: ribs", "canyons: the three" npm run check:unit | PASS | Nichts unter 8,4 m über der Fahrbahn, keine Rippe näher als 3 m an einer Straße. |
| 2026-12-29T01:05Z | 2KR | Arbeitsbaum | Dieselben Tests im ersten Anlauf | FAIL | Planen der Klamm standen in 6 m Höhe bis 2,5 m über der Piste, eine Rippe hing an einer Geländekante in der Luft. Beides behoben. |
| 2026-12-29T01:08Z | 2KR | Arbeitsbaum | npm run build auf der Maschine mit 2 GB | PASS | Exit 0, aber nur 61 MB frei. Danach `fels.json` verlustfrei von 15,2 auf 10,1 MB gepackt. |
| 2026-12-28T23:43Z | 2KR | `4095354cc4310d3b16bd22eb5dbded40f24186f6` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 507 Modultests, alle Strecken, Relay, HTTP 200. |
| 2026-12-28T23:36Z | 2KR | `4095354cc4310d3b16bd22eb5dbded40f24186f6` | ONLY="canyons: the three" npm run check:unit | PASS | Kein Wandpunkt auf einer Straße, auch nicht aus den neuen freien Flächen. |
| 2026-12-28T22:26Z | 2KR | `5fa43a971b4215d2b4e0ecdaa1408fb1e1f5aeff` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 507 Modultests, alle Strecken, Relay, HTTP 200. |
| 2026-12-28T22:21Z | 2KR | `d8f5f3783bdd6c7ae55a8b3eb050c8f7463769f2` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 507 Modultests, Pod-Audit, alle Strecken, Relay, HTTP 200. |
| 2026-12-28T22:04Z | 2KR | `011d814a4a819b6c9829b89603db30d45f925b76` | gates.sh auf der CPU-Sandbox | FAIL | Nur der Netztest lief im Parallellauf ins Zeitlimit von 40 s, Last der geteilten Maschine 27. Einzeln bestanden (HTTP 200), ebenso 507 Modultests, alle Strecken und beide Builds. |
| 2026-12-28T21:58Z | 2KR | Arbeitsbaum | ONLY="canyons: the three" und "sand against the walls" | PASS | Kein Wandpunkt auf einer Straße, Gelände unter der Piste. |
| 2026-12-28T21:09Z | 2KR | `f04da05b556de94f822ff0811950a96511f07129` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 507 Modultests, alle Strecken, Relay, HTTP 200. |
| 2026-12-28T20:48Z | 2KR | Arbeitsbaum | Bildproben: 30 Ansichten der drei Strecken am Tag, zwei bei Nacht (WebGPU, Radeon Pro VII, 2K-Texturen) | PASS | 0 Fehlermeldungen. |
| 2026-12-28T20:30Z | 2KR | Arbeitsbaum | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | FAIL | Ein Test von allen: `pieces along the road`, der neue Pfeiler der Schleuse ragte in die Durchfahrt. Zur Fahrbahn hin gerade abgeschnitten, Test grün. |
| 2026-12-28T05:12Z | 2KR, 2O | `0c55ae7264c2cc4878672249d8cd10fa744f0830` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 505 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-28T05:10Z | 2KR, 2O | Arbeitsbaum | `node tools/ci/parallel.mjs` auf der CPU-Sandbox | PASS | 505 Modultests, Pod-Audit, alle Strecken, Relay, 290 s. |
| 2026-12-28T04:58Z | 2KR, 2O | `99563660837f421da5accc898c43db2e641fad12` | gates.sh, dazu die vollständige Fehlerliste | FAIL | Fünf Tests: `overheads`, `jump`, `alts` (schmalere Piste), Dünen des Dünenpasses, Ausgucke. Boonta-Kessel wieder in alter Breite, Stollen der Arena mit 22 statt 17, Schwelle der Dünen 34 m, Masten 28 m hinter dem Rand. |
| 2026-12-28T04:40Z | 2KR, 2O | `abaa1934b39310a067dc66416d1f474d6240c603` | gates.sh auf der CPU-Sandbox | FAIL | `plants: nothing grows`: Der Test kannte die Hängeliane an Bäumen nicht (`hang`, aus 2O). Test ergänzt, übrige vier Prüfungen Exit 0. |
| 2026-12-28T04:33Z | 2KR | Arbeitsbaum | Bildzeit Boonta-Kessel, fünf Stellen, gegen `3057374` (Radeon Pro VII, 1280 x 720) | PASS | 9 bis 22 % mehr in Runde 1, Runde 2 mit Fremdlast nicht gewertet. |
| 2026-12-28T04:38Z | 2KR | Arbeitsbaum | Bildproben der drei Strecken: 47 Stellen am Tag, Einführungsflug, Nacht (Arena), Abend (Dünenpass), Sandsturm (Boonta-Kessel, Dünenpass) | PASS | 0 Fehler. [Bericht](docs/verlauf/2026-12-28-tatooine-remake.md) |
| 2026-12-28T04:17Z | 2KR | `ba3a55dea87a341fd510e51154f150bbcbb26fd9` | gates.sh auf der CPU-Sandbox | FAIL | `story places`: leere Strecken von 412 bis 1.290 m, Wahrzeichen waren dem Test unbekannt. Behoben in `abaa193`. |
| 2026-12-28T04:06Z | 2KR | `c05d93bbe42c8b409341252c1437f1d45acba94a` | gates.sh auf der CPU-Sandbox | FAIL | `forks`: Schuttfuß hob das Gelände über die Piste. Behoben in `ba3a55d`. `plants` grün. |
| 2026-12-28T00:50Z | 2O | `15b5e225b5100d77c93854403f6f88c3732e3d4e` | gates.sh auf der CPU-Sandbox | FAIL | `plants`: Himmelsstamm 42.412 Dreiecke, danach Stammfuß 3,52 m tief. Behoben in `c05d93b`. |
| 2026-12-28T00:46Z | 2O | Arbeitsbaum | Bildproben jungle und canopy: Tag, Morgennebel, Nacht (WebGPU, Radeon Pro VII) | PASS | 18 Bilder, 0 Meldungen. [Bericht](docs/verlauf/2026-12-28-baroonda.md) |
| 2026-12-28T00:44Z | 2O | Arbeitsbaum | Modultests „Baroonda“, shaderlimits `jungle` | PASS | 7 Tests, höchstens 14 von 16 Texturen. |
| 2026-12-27T23:39Z | 2NB | `e305e11df90c5d5bad188fe2e3e8e21242d16714` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 502 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-27T23:55Z | 2NB | Arbeitsbaum | Bildproben ashfall: Tag, Nacht, Aschesturm (WebGPU, Radeon Pro VII), Tag auf WebGL2 | PASS | 0 Meldungen. [Bericht](docs/verlauf/2026-12-27-aschefall-sprint.md) |
| 2026-12-27T23:55Z | 2NB | Arbeitsbaum | Modultests „Aschefall-Sprint“, shaderlimits `lava` | PASS | 4 Tests, höchstens 13 von 16 Texturen. |
| 2026-12-27T21:58Z | 2NA | `91471bbc12965e2753f6912d6ef62a038d701f2c` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 498 Modultests, alle Strecken, Relay, HTTP 200, Arbeitsbaum unverändert. |
| 2026-12-27T21:46Z | 2NA | Arbeitsbaum | Bildproben magma, Tag und Nacht, WebGPU auf der Radeon Pro VII, dazu drei Ansichten auf WebGL2 | PASS | 0 Meldungen. [Bericht](docs/verlauf/2026-12-27-magma-inferno.md) |
| 2026-12-27T21:48Z | 2NA | Arbeitsbaum | Modultests „Magma-Inferno“, shaderlimits `lava` | PASS | 3 Tests, höchstens 13 von 16 Texturen. |
| 2026-12-27T21:29Z | Teil 3 | Merge `49254e7` in `b5e6148`, nicht veröffentlicht | Fünf Pflichtprüfungen auf der CPU-Sandbox | PASS | 556 Modultests, 334 s. |
| 2026-12-27T20:06Z | 2N | `49254e78cd9b249630112a83098ac3081a50e8fc` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 495 Modultests, 17 Strecken, Relay, HTTP 200, 0 geänderte Dateien. |
| 2026-12-27T20:10Z | 2N | Arbeitsbaum | Bildproben magma und ashfall, je vier Lichter und vier Stellen, dazu alle Anlagen bei Tag und Nacht, WebGPU auf der Radeon Pro VII, `sh=2&tex=1024&aa=smaa&vol=2` | PASS | 0 Meldungen. [Bericht](docs/verlauf/2026-12-27-mustafar.md) |
| 2026-12-27T20:00Z | 2N | Arbeitsbaum | Modultests „foundries“, „lava world“, „materials“, „night“, „cave“, „tunnel“, „rail“, „sky“, „haze“, „Mustafar“, „start areas“ | PASS | Zuerst schlug „foundries“ an: Das Förderband reichte 41 m weit und kam einer Straße zu nah. Anlage neu zentriert, Abstand vergrößert. |
| 2026-12-27T18:34Z | 2MB | `e9ba7cfb295fa672f51febc148bbb92fc77a130b` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 493 Modultests, 17 Strecken, Relay, HTTP 200, 0 geänderte Dateien. |
| 2026-12-27T18:30Z | 2MB | `e9ba7cfb295fa672f51febc148bbb92fc77a130b` | Bildproben methane, Tag, Nacht, Gewitter, WebGPU auf der Radeon Pro VII, `sh=2&tex=1024&aa=smaa&vol=2` | PASS | 0 Meldungen. Hochtrasse 41 bis 42 ms, vorher 39 bis 41. [Bericht](docs/verlauf/2026-12-27-methan-derby.md) |
| 2026-12-27T18:28Z | 2MB | Arbeitsbaum | Modultests „canyon walls“, „building kit: the cap“, „Methan-Derby“, „tunnel“, „Malastare“, „materials“, „start areas“ | PASS | Zuerst schlugen Haube (zwei Stützpunkte auf 70 m), Kuppelnormalen (16°) und Dreieckszahl an, alle an der Ursache behoben. |
| 2026-12-27T16:09Z | 2MA | `14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 487 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-27T16:03Z | 2MA | `14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6` | Bildproben malastare, Tag, Abend, Nacht, Gewitter, WebGPU auf der Radeon Pro VII, `sh=2&tex=1024&aa=smaa&vol=2` | PASS | 0 Meldungen, Bildzeit an fünf Stellen wie vorher. [Bericht](docs/verlauf/2026-12-27-malastare-100.md) |
| 2026-12-27T16:00Z | 2MA | Arbeitsbaum | ONLY="Malastare-100" npm run check:unit, shaderlimits | PASS | Drei Tests nach acht gefundenen Verstößen gegen den Fahrkorridor, Gelände 14 von 16 Texturen. |
| 2026-12-27T15:17Z | 2M | `eebb3f130d08207192b6b4a80789e9dcfdb15b47` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 483 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-27T15:15Z | 2M | `eebb3f130d08207192b6b4a80789e9dcfdb15b47` | Bildproben malastare und methane, Tag, Abend, Nacht, Gewitter, WebGPU auf der Radeon Pro VII, `sh=3&tex=1024&aa=smaa` | PASS | 0 Meldungen, Bildzeit nicht höher als vorher. [Bericht](docs/verlauf/2026-12-27-malastare.md) |
| 2026-12-27T15:12Z | 2M | Arbeitsbaum | parallel.mjs auf der CPU-Sandbox | FAIL | Eine große Anlage zu nah an einer Straße, Bodenlicht 59 statt mindestens 60 %. Beides an der Ursache behoben, die drei betroffenen Tests einzeln wiederholt. |
| 2026-12-27T15:07Z | 2LB | `7d4c1fbd17a975bd8510092b18d0a13c557d2b06` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 481 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-27T14:57Z | 2LB | `a40ed55b8accf107062b77622303f4b24d0b2473` | gates.sh auf der CPU-Sandbox | FAIL | Test „moon dust: with shader detail 0“ verlangte feste Deckkraft 0,42, einzelne Staubwolken sind jetzt absichtlich blasser. Er misst nun an der Staubspur selbst. Übrige vier Exit 0. |
| 2026-12-27T14:48Z | 2LB | `a40ed55b8accf107062b77622303f4b24d0b2473` | Bildproben howler, zehn Orte, Tag und Nacht, WebGPU auf der Radeon Pro VII, `sh=3&tex=1024&aa=smaa` | PASS | 0 Meldungen. Bildzeit an drei Orten nicht höher als vorher. [Bericht](docs/verlauf/2026-12-27-heulerschlucht.md) |
| 2026-12-27T14:46Z | 2L | `a40ed55b8accf107062b77622303f4b24d0b2473` | Staub bei Nacht, boonta, 64 m/s (Bitte von Agent 1) | PASS | Ausgefranste, matte Schwaden, keine runden Bällchen. |
| 2026-12-27T05:30Z | 2L, 2LA | `e58e4f4c2dafe52cf68b3cdd2715bb50c039afc0` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 477 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-27T06:00Z | 2LA | `e58e4f4c2dafe52cf68b3cdd2715bb50c039afc0` | Bildproben frost, Tag, Schneefall, Nacht, WebGPU auf der Radeon Pro VII, `sh=3&tex=1024&aa=smaa` | PASS | 0 Meldungen. Kloster, Galerien, Höhle, Seitenspalte, Eisfall in drei Stufen. [Bericht](docs/verlauf/2026-12-27-frostspalt.md) |
| 2026-12-27T05:02Z | 2L | `03ef0d7f1da2d3d0e3e75d62b536b89262e58569` | gates.sh auf der CPU-Sandbox | FAIL | Himmelsbild `snow_day` wird nie gezeigt. Entfernt mit 2LA. Übrige vier Pflichtprüfungen bestanden. |
| 2026-12-27T04:50Z | 2L | `b3c8183c2f9291af8ee67ffd31a749d7ac2d5876` | gates.sh auf der CPU-Sandbox | FAIL | Test der Staubspur (feste Startgröße 1,5) und `snow_day`. Der erste ist mit `03ef0d7` behoben. |
| 2026-12-27T04:45Z | 2L | `37a7ee43d17cec2d2a4393e14c539f399712bf24` | Bildproben frost und howler, Tag, Morgen, Abend, Nacht, Schnee, WebGPU auf der Radeon Pro VII, `sh=3&tex=1024&aa=smaa` | PASS | 0 Fehler, 0 Warnungen. [Bilder](docs/verlauf/2026-12-27-ando-prime/orte.jpg) |
| 2026-12-27T04:45Z | 2L | `37a7ee43d17cec2d2a4393e14c539f399712bf24` | Albedo-Probe ohne Licht, frost und howler | FAIL | Schnee und Windkruste innerhalb 8 %. Pisteneis 0,19 / 0,30 / 0,35 statt 0,35 / 0,52 / 0,62, danach aufgehellt. |
| 2026-12-27T03:50Z | 2KC | `b3a6894a86ff384fd920150c8a2fa01dc8bfd6a6` | gates.sh auf der CPU-Sandbox | PASS | parallel.mjs 260 s, 471 Modultests, 17 Strecken, Relay, HTTP 200, alle Exit 0, 0 geänderte Dateien. |
| 2026-12-27T03:38Z | 2KC | `b3a6894a86ff384fd920150c8a2fa01dc8bfd6a6` | Bildproben aller Orte, dazu boonta, mosespa, frost, WebGPU auf der Radeon Pro VII, `sh=3&tex=1024&aa=smaa` | PASS | 0 Fehler, 0 Warnungen. [Bilder](docs/verlauf/2026-12-27-duenenpass/orte.jpg) |
| 2026-12-27T02:27Z | 2KB | `e9532c74e46c2efaa533c4e601f96654eb3a7515` | gates.sh auf der CPU-Sandbox | PASS | parallel.mjs 268 s, 17 Strecken, Relay, HTTP 200, alle Exit 0, 0 geänderte Dateien. |
| 2026-12-27T02:33Z | 2KB | `e9532c74e46c2efaa533c4e601f96654eb3a7515` | Bildproben aller Orte, WebGPU auf der Radeon Pro VII, `sh=3&tex=1024&aa=smaa` | PASS | 0 Fehler, 0 Warnungen. [Bilder](docs/verlauf/2026-12-27-mosespa/orte.jpg) |
| 2026-12-27T02:14Z | 2KA | `9ab011e685c17f05cd698c175405b45eb44ac743` | gates.sh auf der CPU-Sandbox | PASS | 466 Modultests, 17 Strecken, Relay, HTTP 200, alle Exit 0. |
| 2026-12-27T02:08Z | 2KA | `9ab011e685c17f05cd698c175405b45eb44ac743` | Bildproben aller fünf Orte, WebGPU auf der Radeon Pro VII, `sh=3&tex=1024&aa=smaa` | PASS | 0 Fehler, 0 Warnungen. [Bilder](docs/verlauf/2026-12-27-boonta/orte.jpg) |
| 2026-12-27T01:21Z | 2K | `27ede01394ffaee6e506d8dcc5bf10e4624e2961` | gates.sh auf der CPU-Sandbox | PASS | 464 Modultests, 17 Strecken, Relay, HTTP 200, alle Exit 0, 0 geänderte Dateien. |
| 2026-12-27T01:13Z | 2K | `27ede01394ffaee6e506d8dcc5bf10e4624e2961` | vielewelt.sh: drei Strecken mittags, dazu Abend, Nacht, Sandsturm, WebGL2, `sh=2&tex=1024&rs=1&aa=smaa`, Radeon Pro VII | PASS | 0 Shader- und Konsolenfehler. |
| 2026-12-27T01:08Z | 2K | `27ede01394ffaee6e506d8dcc5bf10e4624e2961` | anaus.sh: Pod auf boonta mit und ohne Nebensonne | PASS | Zweiter Schatten sichtbar. Nebensonne 1,54 gegen Hauptsonne 3,87, Winkel 9°. |
| 2026-12-27T00:58Z | 2J | `bed17d81db29ac73fea76d95cf1ba898c605e265` | parallel.mjs auf dem Baum dieses Commits (dazu nur die Prüfskripte), harness:build, build:web, check:net, build | PASS | 461 Modultests, 26 Modelle, 17 Strecken, HTTP 200, 258 s. |
| 2026-12-27T00:52Z | 2J | `bed17d81db29ac73fea76d95cf1ba898c605e265` | npm run check auf der CPU-Sandbox | SKIP | Nach 644 s abgebrochen, ein eigenes Diagnosesignal traf die umhüllende Shell. Kein Testfehler, Ersatz siehe Zeile darüber. |
| 2026-12-27T00:40Z | 2J | `bed17d81db29ac73fea76d95cf1ba898c605e265` | steht.sh auf der GPU-Sandbox: Fußhöhe auf sieben Strecken | PASS | Leute 3 cm, Herden bis 22 cm. Firnhörner weitab der Strecke bis 0,7 m. |
| 2026-12-27T00:34Z | 2J | `bed17d81db29ac73fea76d95cf1ba898c605e265` | viele.sh: 26 Ansichten in sieben Welten, `engine=next&sh=2&tex=1024&rs=1&aa=smaa`, Radeon Pro VII | PASS | 0 Shaderfehler, 48 bis 58 s je Welt. |
| 2026-12-27T00:14Z | 2J | `7a2cdb2bb7fcefef09788b758bc0eceee5187bd5` | ONLY='life:' npm run check:unit auf der CPU-Sandbox | PASS | 3 Tests, 55 s: neun Strecken ohne Tier auf der Straße. |
| 2026-12-27T00:04Z | 2F | `04f68eba00420d3a15eb9e7e4eaf0dbef60fc46e` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 456 Modultests, 17 Strecken, HTTP 200, 718 s. |
| 2026-12-26T23:53Z | 2F | `04f68eba00420d3a15eb9e7e4eaf0dbef60fc46e` | kahl.sh auf der Radeon Pro VII: boonta, dunepass, magma vorher und nachher | PASS | 7.336, 7.493 und 1.629 Pflanzen vorher, 0 nachher. 164, 166 und 146 Objektgruppen unverändert, 0 Shaderfehler. |
| 2026-12-26T23:45Z | 2F | `04f68eba00420d3a15eb9e7e4eaf0dbef60fc46e` | ONLY='plants:', 'leaf atlas:', 'meadow:', 'materials: no' npm run check:unit | PASS | 5 Tests, neu: „nothing grows on Tatooine, Mustafar and the moon“. |
| 2026-12-26T22:48Z | 2A | `e77f56b808dc744415be98c99a4d25f526a2efa9` | gates.sh auf der CPU-Sandbox, Werte der Simulation gegen `95822ee` | PASS | Alle fünf Exit 0: 455 Modultests, 17 Strecken, HTTP 200, 717 s. 164 Zeilen der Simulation gleich. |
| 2026-12-26T22:33Z | 2A | `e77f56b808dc744415be98c99a4d25f526a2efa9` | lade.sh: boonta ohne und mit feinem Boden, je zwei Läufe (GPU-Sandbox) | PASS | 23,76 s und 24,00 s im Mittel. Ab dem zweiten Start mit Erosion rund +0,64 s, erlaubt 1 s. |
| 2026-12-26T22:16Z | 2A | `e77f56b808dc744415be98c99a4d25f526a2efa9` | riss.sh: Boden gegen Magenta, 50 Ansichten auf vier Strecken | PASS | 0 Pixel, Gegenprobe 126.000 bis 230.000. 0,08 bis 0,17 ms je Bild. |
| 2026-12-26T22:30Z | 2A | `e77f56b808dc744415be98c99a4d25f526a2efa9` | ONLY='near ground:', 'profile:', 'terrain', 'materials: no' npm run check:unit | PASS | 51 Tests, neues Material `terrainNear` innerhalb der Texturgrenze. |
| 2026-12-26T22:15Z | 2I | `95822ee56594ad96abf2f62ca671916f3249ca93` | gates.sh auf der CPU-Sandbox: npm run check, harness:build, build:web, check:net, build | PASS | Alle Exit 0: 451 Modultests, 17 Strecken, HTTP 200, 658 s. |
| 2026-12-26T22:04Z | 2I | `95822ee56594ad96abf2f62ca671916f3249ca93` | alle2i.sh: Sand, Schnee, Asche, Mondstaub, Strand, je zwei Blickwinkel (Radeon Pro VII) | PASS | 0 Shaderfehler, Vergleich vorher und nachher im [Bericht](docs/verlauf/2026-12-26-spuren.md). |
| 2026-12-26T21:55Z | 2I | `95822ee56594ad96abf2f62ca671916f3249ca93` | ONLY='furrows:', 'tracks:', 'snow:', 'sand:', 'materials: no' npm run check:unit | PASS | 23 Tests. `snow:` und `sand:` unverändert. |
| 2026-12-26T21:20Z | 2H | `caed6d816327fee6b41e9a38d3d4b4abbef74908` | gates.sh auf der CPU-Sandbox: npm run check, harness:build, build:web, check:net, build | PASS | Alle Exit 0: 450 Modultests, 17 Strecken, gleiche Trümmerlage auf zwei Rechnern, HTTP 200, 662 s. |
| 2026-12-26T21:07Z | 2H | `caed6d816327fee6b41e9a38d3d4b4abbef74908` | Pod fliegt im laufenden Spiel durch eine Kiste (boonta, jungle) und streift ein Geländer (jungle), Radeon Pro VII | PASS | 105,5 auf 97,6 m/s, 9 Punkte Hüllenschaden, 16 Teile in Bewegung, Lücke im Geländer. 0 Fehler. |
| 2026-12-26T21:06Z | 2H | `caed6d816327fee6b41e9a38d3d4b4abbef74908` | npm run check:net: zwei Rechner, Grafikstufe 1 und 3, 60 und 23 Bilder je Sekunde, gleichzeitiger Treffer, verspätete Nachrichten | PASS | Alle Teile auf beiden bis aufs letzte Bit gleich. |
| 2026-12-26T21:05Z | 2H | `caed6d816327fee6b41e9a38d3d4b4abbef74908` | ONLY='breakage:' npm run check:unit, shaderlimits in neun Welten | PASS | 7 Tests, Material mit 11 von 16 Texturen. |
| 2026-12-26T20:46Z | 2G | `a8b40a4d690e8e73b0b062d8e3c54f8f1e602d54` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0: 443 Modultests, 26 Modelle, 17 Strecken, Relay, HTTP 200. |
| 2026-12-26T20:31Z | 2G | `a8b40a4d690e8e73b0b062d8e3c54f8f1e602d54` | Alle 17 Strecken geladen, je drei Ansichten, dazu Tore, Portale, Bögen, Pfeiler auf der Radeon Pro VII | PASS | 0 Fehler, 0 Shadermeldungen. Jedes Bauteil auf jedem Planeten eigen. |
| 2026-12-26T20:24Z | 2G | `a8b40a4d690e8e73b0b062d8e3c54f8f1e602d54` | ONLY="pieces along" npm run check:unit | PASS | Nichts hängt tiefer als die Höhe aus der Physik, Arme und Schranken haben ihre Länge. |
| 2026-12-26T20:14Z | 2G | `6b7e264b3a7e0a740cf3cb8b7932b4d4b98d695e` | gates.sh auf der CPU-Sandbox | PASS | Alle Exit 0: 442 Modultests, 26 Modelle, 17 Strecken, Relay, HTTP 200. |
| 2026-12-26T20:01Z | 2G | `6b7e264b3a7e0a740cf3cb8b7932b4d4b98d695e` | Startbilder von acht Planeten im Spiel, Radeon Pro VII, 1280 x 720 | PASS | 0 Fehler, 0 Shadermeldungen. Jede Anlage ohne Himmel erkennbar. |
| 2026-12-26T19:57Z | 2G | `6b7e264b3a7e0a740cf3cb8b7932b4d4b98d695e` | shaderlimits, neun Welten | PASS | Höchstens 14 von 16 Texturen, `building`, `cloth`, `crowd` mitgezählt. |
| 2026-12-26T20:06Z | 2G | `6b7e264b3a7e0a740cf3cb8b7932b4d4b98d695e` | ONLY="start areas" npm run check:unit | PASS | Straße frei, nichts unter 15,5 m, höchstens 602.000 Dreiecke nah. |
| 2026-12-26T19:57Z | 2F | `6b7e264b3a7e0a740cf3cb8b7932b4d4b98d695e` | Pflanzen im Bild auf Ultra, sieben Orte (`ultra.sh`) | PASS | Malastare 136.893, Dschungel 116.770, Ilum 108.610. Abnahmewert 120.000. |
| 2026-12-26T19:25Z | 2F | `4b111dc4166cccbb43139b1a7c698923482679e5` | gates.sh auf der CPU-Sandbox | PASS | Alle Exit 0: 441 Modultests, 26 Modelle, 17 Strecken, Relay, HTTP 200. |
| 2026-12-26T19:14Z | 2F | `4b111dc4166cccbb43139b1a7c698923482679e5` | Ladeprobe aller 17 Strecken auf der Radeon Pro VII, je drei Ansichten | PASS | 0 Fehler, 0 Shadermeldungen. |
| 2026-12-26T19:12Z | 2F | `4b111dc4166cccbb43139b1a7c698923482679e5` | ONLY="plants" und ONLY="meadow" npm run check:unit | PASS | Laub höchstens 0,45 m unter dem Stammfuß, Kletterpflanzen jeder Welt haben ihr Blattbild. |
| 2026-12-26T19:07Z | 2F | `c9df5605a49894fa097fb2d0413c53dc201a38d2` | Bildprobe aquilaris | FAIL | „Blattkachel fehlt: strang“, beide Aquilaris-Strecken starteten nicht. Behoben. |
| 2026-12-26T19:14Z | 2F | `c9df5605a49894fa097fb2d0413c53dc201a38d2` | ONLY="plants" npm run check:unit | FAIL | `ice/frosttanne`: Zweige reichen 1,70 m unter den Stammfuß. |
| 2026-12-26T15:21Z | 2E | `ae7731c4f7ee1f9c369b815f26dd1056d1699b1b` | gates.sh auf der CPU-Sandbox | PASS | Alle Exit 0: 439 Modultests, 26 Modelle, 17 Strecken, Relay, HTTP 200. |
| 2026-12-26T15:14Z | 2E | `ae7731c4f7ee1f9c369b815f26dd1056d1699b1b` | Lava und Methan aus 60 m Höhe, WebGPU und WebGL2 (Radeon Pro VII) | PASS | Kein Kachelmuster, 0 Shaderfehler. |
| 2026-12-26T15:10Z | 2E | `ae7731c4f7ee1f9c369b815f26dd1056d1699b1b` | 36 Fälle auf jungle, howler, magma, aquilaris aus Fahrersicht | PASS | Alle sichtbar, vorher steckten sie im Fels. |
| 2026-12-26T14:53Z | 2E | `29cee5c9ee1ebb41141fd46bef02866f4892eb6d` | npm run check, harness:build, build:web, check:net, build | PASS | Alle Exit 0: 438 Modultests, 26 Modelle, 17 Strecken, Relay, HTTP 200. |
| 2026-12-26T13:31Z | 2E | `2b5c3ca56e116ad6ed44e386aeafb358e55022ad` | gates.sh auf der CPU-Sandbox | PASS | Alle Exit 0, 437 Modultests. Offenes Meer abgenommen. |
| 2026-12-26T14:42Z | 2E | `29cee5c9ee1ebb41141fd46bef02866f4892eb6d` | Merge-Versuch: beide Teile ändern Statusdatei, Übergabe, Tests, `Game.ts` | PASS | Ohne Vorbereitung vier Konflikte, mit ihr keiner. |
| 2026-12-26T13:36Z | 2E | `2b5c3ca56e116ad6ed44e386aeafb358e55022ad` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PENDING | |
| 2026-12-26T13:33Z | 2E | `2b5c3ca56e116ad6ed44e386aeafb358e55022ad` | Meer aus 60 m Höhe, senkrecht, 2 m über dem Wasser, ruhig und Sturm, WebGPU und WebGL2 (Radeon Pro VII) | PASS | 0 Shaderfehler, kein Kachelmuster, beide Renderer gleich. |
| 2026-12-26T13:30Z | 2D | `14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6` | Lückenmessung im Spiel: `jungle`, `canopy`, `aquilaris`, `howler` | PASS | 0 Abschnitte über 400 m. |
| 2026-12-26T13:20Z | 2D | `f4e01460c5f800424bbb51f1d8669ba366008830` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 434 Modultests, 17 Strecken, 26 Modelle, Relay, HTTP 200. |
| 2026-12-26T13:22Z | 2D | `f4e01460c5f800424bbb51f1d8669ba366008830` | Bilder aller Erzählorte und Lückenmessung im Spiel, 17 Strecken (GPU-Sandbox) | FAIL | 0 Shaderfehler. 16 Strecken ohne Lücke, `jungle` noch 750 m: Große Bäume sperrten den Platz. Behoben, `jungle`, `canopy`, `aquilaris`, `howler` im Spiel lückenlos. |
| 2026-12-26T13:03Z | 2D | `f4e01460c5f800424bbb51f1d8669ba366008830` | storyPlan, 17 Strecken | PASS | 0 Abschnitte über 400 m ohne Blickfang, vorher 3 bis 18 je Strecke. |
| 2026-12-26T12:26Z | 2C | `754351989bae7d2a59375bb064c493fb2585f390` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 432 Modultests, 17 Strecken, 26 Modelle, Relay, HTTP 200. |
| 2026-12-26T12:30Z | 2C | `754351989bae7d2a59375bb064c493fb2585f390` | rand.mjs, 17 Strecken, je 10 Stellen (GPU-Sandbox) | PASS | 170 von 170 unter 6 m, längste 5,6 m. Das Werkzeug zählt seit diesem Stand nur Kanten zwischen zwei Böden. |
| 2026-12-26T12:12Z | 2C | `754351989bae7d2a59375bb064c493fb2585f390` | Relief auf der Fahrbahn, `bedHeight` auf 17 Strecken | PASS | 18 cm Mulde bis 6 cm Buckel auf 30 bis 72 % der Strecke. |
| 2026-12-26T05:06Z | 2C | `57a48997cb5403270c8bb7efba4b624072603bc9` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | FAIL | Nur `check`: „road banks“, Zungen bis 7,45 m statt höchstens 7,4 m. Übrige vier Exit 0. Ursache behoben, Grenze verschärft auf 6,4 m. |
| 2026-12-26T04:56Z | 2C | `14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6` | Bildproben auf sechs Strecken, Ansichten `start`, `e`, `tempo` (Radeon Pro VII) | PASS | 0 Shaderfehler, keine Rückschritte im Bild. |
| 2026-12-26T04:52Z | 2C | `14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6` | rand.mjs, 17 Strecken, je zehn Randstellen, Grenze 6 m | FAIL | 159 von 170 bestehen, längste Kante 11,8 m. Vor dem Umbau auf acht Strecken 26 von 80. |
| 2026-12-26T03:45Z | 2B | `ef543a92c22bde240d27451d27daca84fe3cbce6` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 430 Modultests, 17 Strecken, HTTP 200, 589 s. |
| 2026-12-26T03:40Z | 2B | `ef543a92c22bde240d27451d27daca84fe3cbce6` | Bildproben auf neun Strecken, Ansichten `landschaft`, `e`, `tempo` (Radeon Pro VII) | PASS | 0 Shaderfehler, Bilder im [Bericht](docs/verlauf/2026-12-26-felsen.md). |
| 2026-12-26T03:36Z | 2B | `ef543a92c22bde240d27451d27daca84fe3cbce6` | laden3.sh boonta, „Hoch“, 1920 x 1080: Prozessorzeit je Bild, alter Stand gegen neuen | PASS | 24,3 auf 23,1 ms trotz 24 statt 8 Formen. Die Welt wartet 0 ms auf die Formen. |
| 2026-12-26T03:38Z | 2B | `ef543a92c22bde240d27451d27daca84fe3cbce6` | ONLY="rock" npm run check:unit | PASS | 19 Tests. Auf 300 m höchstens zwei gleiche Felsen innerhalb von 15°, alle 17 Strecken. |
| 2026-12-26T03:06Z | 2B | `dc495f9c7199cf3e252c72af48a4511e86c82b32` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 429 Modultests, 17 Strecken, HTTP 200, 578 s. |
| 2026-12-26T02:45Z | 2A | `801ddeafc0c608fd353fa41f7bee1c658a389b87` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 429 Modultests, 17 Strecken, HTTP 200, 572 s. |
| 2026-12-26T02:35Z | 2A | `801ddeafc0c608fd353fa41f7bee1c658a389b87` | Weltaufbau boonta, „Hoch“, GPU-Sandbox: vorher, erster Start, aus dem Zwischenspeicher | PASS | 14,3 s, 17,7 s, 14,7 s. Grenzen 6 s und 1 s eingehalten. |
| 2026-12-26T02:28Z | 2A | `801ddeafc0c608fd353fa41f7bee1c658a389b87` | Bildproben auf zwölf Strecken, Ansichten `e`, `tempo`, `landschaft` (Radeon Pro VII) | PASS | 0 Shaderfehler, Bilder im [Bericht](docs/verlauf/2026-12-26-erosion.md). |
| 2026-12-26T02:06Z | 1P | `bbf2931efea89be5615d4e4e12c78167d96effed` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox, zwei Läufe) | PASS | Alle Exit 0: 425 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-26T02:02Z | 1P | `bbf2931efea89be5615d4e4e12c78167d96effed` | Kontaktbogen: 17 Strecken, vier Ansichten, `engine=next&preset=high`, Bewertung und Messung je Ansicht | PASS | B1 bis B3 nirgends sichtbar, 0 Shaderfehler. 10 von 68 Ansichten erreichen 24 Punkte, die Mängel gehören zu Teil 2 und 3 ([Bericht](docs/verlauf/2026-12-26-abnahme-teil1.md)). |
| 2026-12-26T01:44Z | 1P | `bbf2931efea89be5615d4e4e12c78167d96effed` | runde.mjs boonta, aquilaris, magma, WebGPU und WebGL2, neue Kette, „Hoch“ | PASS | Sechs Läufe ohne Fehler, 18 bis 27 Bilder je Sekunde auf der Radeon Pro VII. |
| 2026-12-26T01:46Z | 1P | `b80657a87448977713348786092f79594d4093de` | runde.mjs boonta, 12 s, je Stufe (Radeon Pro VII, 1920 x 1080) | PASS | Bilder/s alt gegen neu: „Niedrig“ 60 und 60, „Mittel“ 57 und 50 (vorher 31), „Hoch“ 46 und 26. |
| 2026-12-26T01:49Z | 1P | `b80657a87448977713348786092f79594d4093de` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 424 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-26T01:38Z | 1P | `b80657a87448977713348786092f79594d4093de` | Bildvergleich vorher und nachher, „Niedrig“, „Mittel“, „Hoch“, boonta, Verfolger | PASS | Gleiches Bild auf allen drei Stufen, auch ohne Vorpass. |
| 2026-12-26T01:35Z | 1P | `b80657a87448977713348786092f79594d4093de` | Prozessorzeit je Bild, live.mjs cpu, boonta, Verfolger (Radeon Pro VII) | PASS | Neue Kette: „Niedrig“ 14,9 auf 3,1 ms, „Mittel“ 18,6 auf 5,6 ms, „Hoch“ 27,8 auf 23,8 ms. Alte Kette: 5,8 auf 3,2, 9,5 auf 5,5, 14,8 auf 13,1 ms. |
| 2026-12-26T01:05Z | 1P | `c5b0d020c3868c7d1a4d13c7edda1c140b21f65d` | runde.mjs mit „Niedrig“, „Mittel“, „Hoch“ (Lauf vom 00:48Z) | FAIL | Alle Stufen gleich schnell: Das Werkzeug übergab nur den Namen der Stufe, gemessen wurde dreimal „Hoch“. Behoben, Wiederholung läuft. |
| 2026-12-26T00:48Z | 1O | `c5b0d020c3868c7d1a4d13c7edda1c140b21f65d` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 422 Modultests, 17 Strecken, HTTP 200, 372 s. |
| 2026-12-26T00:43Z | 1P | `c5b0d020c3868c7d1a4d13c7edda1c140b21f65d` | runde.mjs boonta, aquilaris, magma, je 20 s, WebGPU und WebGL2, neue Kette, „Hoch“ (Radeon Pro VII) | PASS | Sechs Läufe ohne Shaderfehler. WebGL2 meldet nur einen Hinweis des Treibers. |
| 2026-12-26T00:36Z | 1P | `85739196adc4c567b7026a669391f3a55deb8050` | Kontaktbogen: 17 Strecken, vier Ansichten, neue Kette (Radeon Pro VII) | PASS | 68 Bilder, 0 Fehler. Verfärbte Felsen auf Eis und Mond, behoben in `c5b0d02`. |
| 2026-12-26T00:44Z | 1O | `85739196adc4c567b7026a669391f3a55deb8050` | Regler einzeln im laufenden Bild, Radeon Pro VII | PASS | Alle sofort wirksamen Regler über dem Grundrauschen, Tabelle im [Bericht](docs/verlauf/2026-12-26-grafikmenue.md). |
| 2026-12-26T00:35Z | 1O | `85739196adc4c567b7026a669391f3a55deb8050` | menue.mjs, sechs Reiter | PASS | Jede Option mit dem Gamepad erreichbar, keine Seitenfehler. |
| 2026-12-26T00:32Z | 1L | `c62906e7865419e689c153a59d4efa622ba807f1` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 420 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-26T00:20Z | 1L | `c62906e7865419e689c153a59d4efa622ba807f1` | live.mjs auf der Radeon Pro VII: boonta, ashfall, methane, jungle, howler, frost, aquilaris, `engine=next&aa=smaa&sh=3&sd=2&tex=1024&vol=3` | PASS | 0 Shaderfehler, Bilder im [Bericht](docs/verlauf/2026-12-26-wetter.md). |
| 2026-12-26T00:18Z | 1L | `c62906e7865419e689c153a59d4efa622ba807f1` | Modultests „local fog“, „storm front“, „coat of the weather“ | PASS | 17 Strecken, kein Sprung über 12 % je Meter, Wand quert die Strecke nie. |
| 2026-12-25T23:27Z | 1L | `25692f1667aded5689a2feeaf1af4cffa4d1a8a1` | npm run check, harness:build, build:web, check:net, build (CPU-Sandbox) | PASS | Alle Exit 0: 417 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-25T23:22Z | 1L | `801ddeafc0c608fd353fa41f7bee1c658a389b87` | npm run check, harness:build, build:web, check:net, build | PENDING | |
| 2026-12-25T23:22Z | 1L | `801ddeafc0c608fd353fa41f7bee1c658a389b87` | Bildprobe malastare im Regen, neue Linsentropfen | PENDING | |
| 2026-12-25T23:20Z | 1L | `801ddeafc0c608fd353fa41f7bee1c658a389b87` | spiegel.mjs, Blitz | PASS | Staub im Schatten 64 auf 87, leerer Dunst 0 auf 83 (von 255). |
| 2026-12-25T23:17Z | 1K | `de7f963ea41de77a12a61fd8079008969a744640` | npm run check, harness:build, build:web, check:net, build (Render-Sandbox) | PASS | Alle Exit 0: 416 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-25T23:14Z | 1K | `de7f963ea41de77a12a61fd8079008969a744640` | Bildprobe boonta, Verfolger bei 110 m/s mit Staub | PENDING | |
| 2026-12-25T23:12Z | 1K | `de7f963ea41de77a12a61fd8079008969a744640` | spiegel.mjs, WebGPU | PASS | 15 Messungen. 30.000 Partikel: 0,03 ms CPU (Grenze 0,5). Abwind im Leerlauf 1,13 auf 0,55, bei Vollschub auf 0,04. |
| 2026-12-25T23:08Z | 1K | `22be3f9414c4082a93402db44b4ba8941b697230` | npm run check, harness:build, build:web, check:net, build (Render-Sandbox) | PASS | Alle Exit 0: 415 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-25T23:04Z | 1K | `22be3f9414c4082a93402db44b4ba8941b697230` | spiegel.mjs, vier Wolkenbilder | PASS | Staub im Schatten 62 % der Helligkeit in der Sonne (alte Kette 104 %), Gegenlicht 22 % heller, Düse färbt den Staub. |
| 2026-12-25T22:58Z | 1J | `d7fc2fae60d867a4d4a4ec66560342d968a94d57` | npm run check, harness:build, build:web, check:net, build (Render-Sandbox) | PASS | Alle Exit 0: 415 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-25T22:58Z | 1J | `d7fc2fae60d867a4d4a4ec66560342d968a94d57` | Endbilder jungle (See) und frost (Eis) | PASS | See spiegelt Bäume und Tafeln, Eis Sonne, Pods und Startanlage. 0 Fehler. [Bilder](docs/verlauf/2026-12-25-spiegelungen.md) |
| 2026-12-25T22:53Z | 1J | `d7fc2fae60d867a4d4a4ec66560342d968a94d57` | spiegel.mjs, WebGPU und WebGL2 | PASS | Himmel im Tunnel 0,6 % (Grenze 4), trockener Fels unverändert, nasser Boden spiegelt. Je 7 Messungen. |
| 2026-12-25T22:47Z | 1J | Arbeitsbaum | spiegel.mjs | FAIL | Raumwerte kamen bei Materialien ohne eigene Nodes nicht an. Behoben mit `renderGroup`. |
| 2026-12-25T22:34Z | 1I | `982b0149b52d29656120fad713f2626af1e257a1` | npm run check, harness:build, build:web, check:net, build (Render-Sandbox) | PASS | Alle Exit 0: 414 Modultests, 17 Strecken, Relay, HTTP 200. |
| 2026-12-25T22:41Z | 1I | `c290d3d647234f84e9a9a64a95435a36d3ab7458` | klassen.mjs: Einzeldatei, Server ohne und mit `hq/` | PASS | 8, 8 und 12 Fotosätze, HQ-Bilder 0, 0 und 24. |
| 2026-12-25T22:37Z | 1I | `982b0149b52d29656120fad713f2626af1e257a1` | klassen.mjs | FAIL | Server mit `hq/` lud keine HQ-Bilder: Frist von 4 s lief ab, während der Geländebau den Hauptthread blockierte. |
| 2026-12-25T22:46Z | 1I | `982b0149b52d29656120fad713f2626af1e257a1` | Bildvergleich boonta: alte Basis, neue Basis, HQ | PASS | Gleicher Farbton, HQ zeichnet Steine und Rippen feiner. 0 Fehler. [Bild](docs/verlauf/2026-12-25-texturklassen/basis_hq.jpg) |
| 2026-12-25T21:28Z | 1H | `e51f41c` | npm run proben 1H, RTX 4090, 2560 x 1440 (Auftraggeber) | PASS | Material-Kern 0,22 ms (Richtwert 1,0 ms). Ganzes Bild 23,5 ms: Vorpass 6,3, Hauptbild mit Schatten 13,2, Rest 4,1. |
| 2026-12-25T18:26Z | 1H | `801ddeafc0c608fd353fa41f7bee1c658a389b87` | proben.mjs 1H --software --rs 0.2 auf der Render-Sandbox | PASS | Läuft durch und meldet ohne Grafikkarte „offen“. Vorpass, Hauptbild und Rest ergeben das ganze Bild. Ein erster Lauf neben einer Bildprobe war verfälscht, die Probe erkennt das jetzt. |
| 2026-12-25T18:27Z | 1H | `ecd656415b1ee98ca2319458d006bc5854afd1d6` | npm run check, harness:build, build:web, check:net, build | PASS | Alle Exit 0: 412 Modultests, 26 Modelle, 17 Strecken, Relay, HTTP 200, dist/index.html 34,8 MB. |
| 2026-12-25T18:20Z | 1H | `ecd656415b1ee98ca2319458d006bc5854afd1d6` | Bildprobe aquilaris, dieselbe Landstelle trocken und nass | PASS | Pfütze spiegelt den Himmel, Rand dunkel, 0 Fehler. [Bild](docs/verlauf/2026-12-25-material-kern/regen_trocken_nass.jpg) |
| 2026-12-25T18:01Z | 1H | `3fed5421ccb6391828a18e6b27493c2ecbe4ef7e` | tsc, harness:build, build:web, check:net, build | PASS | Alle Exit 0, HTTP 200. |
| 2026-12-25T17:59Z | 1H | `bb6026790aa286ec9bfbc4cf257c623c864a7afb` | npm run check | PASS | Exit 0, 314 s, 412 Modultests, 26 Modelle, 17 Strecken. Keine Datei mit Fahrwerten oder Strecken geändert. |
| 2026-12-25T17:54Z | 1H | `bb6026790aa286ec9bfbc4cf257c623c864a7afb` | shaderlimits mit und ohne Kern, 19 Untergründe, Piste, fünf Flüssigkeiten | PASS | Neun Welten gültig, höchstens 12 Texturen. |
| 2026-12-25T17:53Z | 1H | `8f4d401ad53983f377b9d57132a11130eb6721a8` | live.mjs auf der Render-Sandbox, `engine=next&core=1&aa=none&blur=0&sh=3&sd=2&tex=1024&rs=0.7`, boonta nah und Start | PASS | 222 Pipelines, 0 Fehler. Steine und Risse mit Tiefe und Schattenkanten, Boden geschlossen. [Bilder](docs/verlauf/2026-12-25-material-kern/) |
| 2026-12-25T18:04Z | 1H | `3fed5421ccb6391828a18e6b27493c2ecbe4ef7e` | Bildprobe aquilaris im Regen, Startplatz, Meer und Land | PASS | 209 Pipelines, 0 Fehler, Piste nass, Wasser mit Regenringen. An der Landstelle keine Pfütze zu sehen, Schwelle danach gesenkt. |
| 2026-12-25T17:58Z | 1H | `8f4d401ad53983f377b9d57132a11130eb6721a8` | Bildprobe frost, Startplatz | PASS | 209 neue Pipelines, 0 Fehler. Der Geländeshader dieser Welt war bis Sitzung 7 ungültig. [Bild](docs/verlauf/2026-12-25-material-kern/frost_start.jpg) |
| 2026-12-25T17:45Z | 1H | `8f4d401ad53983f377b9d57132a11130eb6721a8` | CORE=1 shaderlimits mit Regen in vier Welten | PASS | Höchstens 12 Texturen, kein Name doppelt. |
| 2026-12-25T17:42Z | 1H | Arbeitsbaum | CORE=1 shaderlimits | FAIL | Ein Name im Gelände jeder Welt doppelt: Verdeckung las die Projektionsgewichte über `normalWorld`. Der Kern nimmt jetzt überall die Normale der Geometrie. |
| 2026-12-25T17:46Z | 1H | `badad8e463dd8cd5ddaa435d0ca991ef1850815a` | npm run check | PASS | Exit 0, 340 s, 17 Strecken, 26 Modelle, Relay. |
| 2026-12-25T17:37Z | 1H | `badad8e463dd8cd5ddaa435d0ca991ef1850815a` | CORE=1 shaderlimits: neun Welten, alle Untergründe fest und mit weichem Rand | PASS | Höchstens 12 Texturen, kein Name doppelt. |
| 2026-12-25T17:36Z | 1H | `3586a574e1228db495339bffd9754203c7fbf623` | Höhenkanal der Bodentexturen gemessen (boonta) | FAIL | Lockerer Boden 0,39 bis 0,56, Geröll 0,46 bis 0,64. Relief von 5 cm kam als 8 mm an. Behoben mit `heightSpan`. |
| 2026-12-25T17:27Z | 1H | `3586a574e1228db495339bffd9754203c7fbf623` | live.mjs, `engine=next&core=1&aa=none&sh=3&sd=2&tex=1024&rs=1`, boonta Landschaft, mit und ohne Relief | PASS | 222 Pipelines, 0 Fehler, Relief ohne Bildfehler, Wirkung zu schwach. |
| 2026-12-25T16:40Z | 1G | `a1efca349cc118ce59846650a24c008bf5099e64` | npm run proben 1G auf der RTX 4090 des Auftraggebers, 2560 x 1440, 320 Messungen | PASS | Luft 0,17 ms (Strahlen allein 0,17, Unterschied des ganzen Bilds 0,10), Grenze 1,2 ms. Ganzes Bild 20,8 ms. [Werte](User_Uploads/Bildproben/26122517/proben.json) |
| 2026-12-25T16:42Z | 1F | `a0f9938084a290757ff59b75f08f23b1a55a9050` | proben.mjs 1F --nur zeiten --software --rs 0.2, ganzer Tag | PASS | Überblendung 0,04 EV in 0,5 s, Grenze 0,3 EV. |
| 2026-12-25T16:44Z | 1F | `a0f9938084a290757ff59b75f08f23b1a55a9050` | npx tsc --noEmit, harness:build, npm run build (nur Prüfwerkzeug geändert, voller Lauf auf `6220861`) | PASS | Alle Exit 0. |
| 2026-12-25T16:26Z | 1F | `6220861aad91027f04d0e08891cf724207c1b6f4` | npm run check, harness:build, build:web, check:net, build | PASS | Alle Exit 0: 411 Modultests, 17 Strecken, HTTP 200. |
| 2026-12-25T16:15Z | 1F | `6220861aad91027f04d0e08891cf724207c1b6f4` | proben.mjs 1F, Überblendung mit Nachmessung | FAIL | Meldete 0,05 EV, aber grober und feiner Durchgang lagen bei Sekunde 140 um 0,26 EV auseinander. Ursache: Die Belichtung passt sich je Bild um höchstens 0,1 s an, ein Bild der Probe steht für bis zu 4 s. Sie läuft jetzt mit, das Fenster ist breiter, beide Enden werden verglichen. |
| 2026-12-25T16:09Z | 1M | `7f80819949b86ab35f837cde0da512b2e7583b6a` | proben.mjs 1M --software --rs 0.35 | PASS | Eigener Pod behält 97 % seiner Kanten bei 500 km/h, Boden in Fahrtrichtung 46 %. |
| 2026-12-25T16:05Z | 1F | `7f80819949b86ab35f837cde0da512b2e7583b6a` | proben.mjs 1F, Überblendung, ganzer Tag in Schritten von 4 s | FAIL | 0,34 EV zwischen Sekunde 136 und 140. Der Schritt trennt Sprung und gleichmäßigen Abfall nicht, auffällige Stellen werden jetzt in 0,5 s nachgemessen. |
| 2026-12-25T15:58Z | 1F | `7f80819949b86ab35f837cde0da512b2e7583b6a` | proben.mjs 1F, Chromkugel | PASS | Höchstens 0,4° in der Kugel, 0,2° am Himmel, bei Tag, Abend und Morgen. |
| 2026-12-25T15:54Z | 1D | `7f80819949b86ab35f837cde0da512b2e7583b6a` | proben.mjs 1D --software --rs 0.35 | PASS | Flächen in der Sonne 1,56 %, im Schatten 5,9 %. |
| 2026-12-25T15:47Z | 1G | `7f80819949b86ab35f837cde0da512b2e7583b6a` | proben.mjs 1G --software, Ablaufprobe | SKIP | Ablauf fehlerfrei, Werte ohne Grafikkarte nicht wertbar. Verlangt ist die RTX 4090. |
| 2026-12-25T15:40Z | 1G | `8bc6f3727ae3339acf23c50a958a01b61ee130f7` | Erste Fassung der Probe | FAIL | Ganzes Bild kürzer als sein Teil: drei Aufrufe je Bildschirmbild, Three.js führt Durchgänge aber nur einmal aus. Jetzt wartet jede Aufnahme auf den Bildschirm. |
| 2026-12-25T15:20Z | 1F | `8bc6f3727ae3339acf23c50a958a01b61ee130f7` | Erste Fassung der Kugelprobe | FAIL | 7,7° Abweichung, gemessen wurde die Mitte des gedeckelten Scheins. Mit angehobenem Deckel 0,4°. |
| 2026-12-25T05:56Z | 1H | `593459aab1a4124d9e7e8b2776a573908f9bc2ff` | npm run check, harness:build, build:web, check:net, build, dazu `.npmrc` dieses Standes | PASS | Alle Exit 0: 411 Modultests, 26 Modelle, 17 Strecken, Relay, HTTP 200, dist/index.html 34,8 MB. |
| 2026-12-25T05:54Z | 1H | `593459aab1a4124d9e7e8b2776a573908f9bc2ff` | shaderlimits, neun Welten, mit und ohne `CORE=1` | PASS | Höchstens 13 Texturen im Gelände, kein Name doppelt. |
| 2026-12-25T05:51Z | 1H | `5556ebe0f2a153f7f1494fb087a3fea0d5bd7460` | shaderlimits auf dem Ausgangsstand | FAIL | `ice`, `malastare`, `crystal`: ein Name im Gelände doppelt, auch ohne SSGI. Bestand schon vor dieser Sitzung. |
| 2026-12-25T05:46Z | 1H | `e876ab6155f3a2677ac4c05c3a044955d82105fd` | npm run check | FAIL | Abgebrochen: Der neue Test meldet den Doppelnamen auf drei Welten. |
| 2026-12-25T05:42Z | 1H | `e876ab6155f3a2677ac4c05c3a044955d82105fd` | Bildprobe des Bodenreliefs, boonta | BLOCKED | Drei Anläufe: ungültiger Shader (behoben), Zeit, Speicher. |
| 2026-12-25T05:19Z | 1H | `8c7cfb16115f76cee3c316fa6c73cd6e17d98e50` | npm run check, harness:build, build:web, check:net | PASS | Alle Exit 0, 293 s, HTTP 200. |
| 2026-12-25T05:19Z | 1H | `8c7cfb16115f76cee3c316fa6c73cd6e17d98e50` | npm run build | FAIL | Exit 137, Node bei 1,32 GB vom System beendet, zweimal. Behoben mit `.npmrc`. |
| 2026-12-25T05:18Z | 1H | `8c7cfb16115f76cee3c316fa6c73cd6e17d98e50` | Startbild boonta mit Textur-Ebenen gegen das Bild ohne | PASS | Boden und Piste deckungsgleich, Unterschiede nur bei den zufälligen Gegnern. 227 Pipelines, 0 Fehler. |
| 2026-12-25T05:13Z | 1H | `8c7cfb16115f76cee3c316fa6c73cd6e17d98e50` | shaderlimits, Ultra mit SSGI, neun Welten | PASS | Gelände 12 Texturen und 12 Sampler in jeder Welt, vorher 16. |
| 2026-12-25T05:12Z | 1H | `67061108c15a04da5b5334d9c8ee59fa538888ea` | ONLY="materials: no material" npm run check:unit | PASS | Neun Welten auf dem Papiergerät, Gelände höchstens 16 Texturen und 16 Sampler. |
| 2026-12-25T05:11Z | 1H | `5556ebe0f2a153f7f1494fb087a3fea0d5bd7460` | shaderlimits auf dem alten Stand, Ultra mit SSGI | FAIL | 17 Texturen im Gelände von 8 der 9 Welten, nur `lava` lag bei 16. Der gemeldete Fehler betraf also fast jede Welt. |
| 2026-12-25T05:03Z | 1D | `99810fc5cda4a1473ccaa414d8139a76b4663d04` | npm run check, harness:build, build:web, check:net, build | PASS | Alle Exit 0: 17 Strecken, 26 Modelle, Relay, HTTP 200, dist/index.html 34,8 MB. |
| 2026-12-25T05:07Z | 1D | `67061108c15a04da5b5334d9c8ee59fa538888ea` | live.mjs shot boonta start, `engine=next&aa=smaa&wx=dust&ssgi=1&sh=3&tex=256&rs=0.3`, WebGPU | PASS | Bild in 246 s, 227 Pipelines, 0 Fehler. Gelände neben der Strecke vollständig, zwei Schattenlampen aktiv. [Bild](docs/verlauf/2026-12-25-bildproben/boonta_start_ssgi_behoben.jpg) |
| 2026-12-25T04:55Z | 1D | `99810fc5cda4a1473ccaa414d8139a76b4663d04` | live.mjs limits boonta, `ultra&engine=next&wx=dust&ssgi=1&tex=256&sh=3`, Trockenlauf | PASS | Gelände 16 von 16 Texturen, 2 Schattenlampen, 0 Meldungen. |
| 2026-12-25T04:55Z | 1D | `5556ebe0f2a153f7f1494fb087a3fea0d5bd7460` | Gleicher Lauf auf dem alten Stand | FAIL | Gelände 17 Texturen. „The number of sampled textures (17) in the Fragment stage exceeds the maximum per-stage limit (16)“. Damit ist der gemeldete Fehler nachgestellt. |
| 2026-12-25T02:42Z | 1F | `439efcd27cc5d06a650670824d6bcd7882fb9679` | live.mjs, `engine=next&tex=256&rs=0.3&aa=none&probe`, Startplatz boonta | BLOCKED | Bild in 131 s, 0 Fehler. Chromkugel spiegelt Himmel oben und Bodenfarbe unten. Die Abweichung unter 2° ist bei 384 x 216 nicht messbar. |
| 2026-12-25T02:42Z | 1D | `439efcd27cc5d06a650670824d6bcd7882fb9679` | Startplatz boonta gegen magentafarbenen Himmel | PASS | Helle Fläche neben der Geraden bleibt 215/202/187, also Boden und kein Loch. |
| 2026-12-25T02:34Z | 1D | `439efcd27cc5d06a650670824d6bcd7882fb9679` | harness:build, build:web, check:net, build | PASS | Alle Exit 0, HTTP 200, dist/index.html 34,8 MB. |
| 2026-12-25T02:25Z | 1F | `6d27b52a3419c645af50e0e89fb89c3a110e8ce5` | live.mjs, `engine=next&tex=256&rs=0.45&probe`, Startplatz mit Chromkugel | BLOCKED | Nach 7 min kein Bild, nur noch 33 MB Speicher frei, Sandbox stand still. Nächster Versuch mit `rs=0.3&aa=none` und ohne Arbeit nebenher. |
| 2026-12-25T02:12Z | 1D | `6d27b52a3419c645af50e0e89fb89c3a110e8ce5` | npm run check auf dem Arbeitsbaum dieses Commits | PASS | Exit 0, 17 Strecken, 26 Modelle, Relay, neuer Test „a running race keeps the post chain“. |
| 2026-12-25T02:02Z | 1D | `dd0b79833be535cbdc43880398e75475342b4636` | Rennen mit `classic` starten, im laufenden Spiel `engine: next` setzen, dann die Tonkurve ändern | FAIL | `PostFX` wird zu `NextPost`, Foto-Himmel und Schattenkästen fehlen. Behoben mit `liveGfx`. |
| 2026-12-25T01:58Z | 1D | `dd0b79833be535cbdc43880398e75475342b4636` | Trockenlauf Ultra: Bodenteile in Vorpass und Hauptbild vergleichen (boonta 41, malastare 15, oovo 15 Kamerapunkte) | PASS | Beide Durchgänge zeichnen dieselben Bodenteile. |
| 2026-12-25T01:45Z | 1D | `dd0b79833be535cbdc43880398e75475342b4636` | Durchsichtigen Boden nachstellen: boonta mit `next`, reduziert, „Hoch“ und Ultra, Standbilder, 16 m Fahrt | BLOCKED | Boden in allen Bildern geschlossen. 9 Blicke gegen magentafarbenen Himmel ohne Loch. Strecke und Stufe des Auftraggebers unbekannt. |
| 2026-12-25T01:22Z | 1D | `6e9709d7669edbe5a71009d27a575ff89b2d48ad` | live.mjs limits, `ultra&engine=next&tod=night&wx=rain&ssgi=1`, sieben Welten, Trockenlauf | PASS | Höchstens 14 von 16 Texturen je Stufe (Gelände). Der durchsichtige Boden kommt nicht von dieser Grenze. |
| 2026-12-24T19:50Z | 1N | `348e95503778cb63b2ec6545d3b3f79c413ae12d` | npm run check im sauberen Checkout | PASS | 407 Modultests, 26 Modelle, 17 Strecken, Relay, Exit 0. Streckenwerte gleich `73eb6fb`. |
| 2026-12-24T19:44Z | 1G | `17dc98a3908d6c75caefe43cd82ada85a2a44bcf` | Prüfseite magma (`fast`), Startplatz, WebGPU | PASS | 0 Meldungen, Fernkulisse steht im Dunst des Himmels. |
| 2026-12-24T19:44Z | 1G | `17dc98a3908d6c75caefe43cd82ada85a2a44bcf` | npm run check im sauberen Checkout, harness:build, build:web, check:net | PASS | 407 Modultests, 17 Strecken, Streckenwerte gleich `73eb6fb`, HTTP 200, alle Exit 0. |
| 2026-12-24T19:44Z | 1N | `348e95503778cb63b2ec6545d3b3f79c413ae12d` | npm run build ohne Vorgaben | PASS | Exit 0 in 20 s, dist/index.html 34,8 MB. |
| 2026-12-24T19:44Z | 1N | `17dc98a3908d6c75caefe43cd82ada85a2a44bcf` | npm run build mit 900 MB Heap | FAIL | Exit 134, die Himmel vergrößern die Einzeldatei auf 34,8 MB. Das Skript `build` setzt jetzt selbst 1.100 MB. |
| 2026-12-24T19:44Z | 1F | `17dc98a3908d6c75caefe43cd82ada85a2a44bcf` | Tag-Nacht-Zeitraffer im Browser, Spiegelungen neu backen | BLOCKED | Zeitlimit nach dem Aufwärmen (213 Pipelines, 0 Meldungen). Überblendung nur im Modultest belegt. |
| 2026-12-24T19:22Z | 1M | `e819b9ff77bc0dfc69eb10e6c54e4bf4b91d7e05` | Prüfseite magma (`fast`), Startplatz, WebGPU | PASS | 0 Meldungen, 206 Pipelines, glatte Kanten an Tor und Pods, Verlauf der Glättung bleibt erhalten. |
| 2026-12-24T19:22Z | 1M | `e819b9ff77bc0dfc69eb10e6c54e4bf4b91d7e05` | npm run check im sauberen Checkout | PASS | 407 Modultests, 26 Modelle, 17 Strecken, Relay, Exit 0. Zeilen layout und tunnels gleich `73eb6fb`. Gilt für 1D bis 1N. |
| 2026-12-24T19:10Z | 1G | `1b0a30e386534ed42e438e18fb1bc8314f8e8b1d` | Prüfseite boonta (`fast`), Startplatz, WebGL2 | PASS | 0 Meldungen. Felswand zur Sonne hin sichtbar, Bergkanten heben sich vom Himmel ab, Kontrast sinkt mit der Entfernung in Himmelsfarbe. |
| 2026-12-24T19:10Z | 1M | `1b0a30e386534ed42e438e18fb1bc8314f8e8b1d` | Prüfseite boonta (`fast`), Startplatz, WebGL2 | FAIL | Treppen an Tor und Pods. `cut()` setzte ein Merkfeld, das im nächsten Bild wieder `cut()` auslöste, TRAA und Bewegungsunschärfe waren dadurch wirkungslos. Reihenfolge berichtigt. |
| 2026-12-24T19:05Z | 1M | `e327720057a99190fdd75df032edccc4912e4098` | npm run check im sauberen Checkout | SKIP | Abgebrochen und auf `e819b9f` wiederholt. |
| 2026-12-24T19:05Z | 1M | `1b0a30e386534ed42e438e18fb1bc8314f8e8b1d` | npm run check im sauberen Checkout | FAIL | Test „profile: every setting …“: acht neue Felder fehlten im Standardprofil und tauchten erst nach dem Laden auf. Im Standardprofil ergänzt. |
| 2026-12-24T18:58Z | 1G | `c037183add7fb7525a7e37428a7b42821524dd69` | Prüfseite boonta (`fast`), Startplatz, WebGPU | FAIL | Läuft ohne Meldung, aber der Dunst überstrahlt zur Sonne hin die Kulisse. Helligkeit und Sonnenanteil gesenkt. |
| 2026-12-24T18:51Z | 1M | `d1b5ca9e7e51188525739d95c32635d34337098c` | Prüfseite boonta, Verfolger mit 110 m/s | BLOCKED | Ansicht im Zeitlimit nicht erreicht. |
| 2026-12-24T18:51Z | 1M | `d1b5ca9e7e51188525739d95c32635d34337098c` | ONLY="camera: at 0" npm run check:unit | PASS | Mit beiden Reglern auf 0 exakt 0 in allen sechs Kanälen. Federn erreichen bei 10, 30, 60 und 144 Bildern je Sekunde denselben Endwert. |
| 2026-12-24T18:47Z | 1N | `39cea2750eb7bb539df552219183f075006961b3` | Prüfseite boonta, ausgebrannte Pixel unter 0,5 % | PASS | Vier Aufnahmen: höchstens 0,007 % ausgebrannt (Grenze 0,5 %). |
| 2026-12-24T18:47Z | 1F | `fc9e19e51bba4eff39688d202f4ece870061dfe1` | Prüfseite boonta mit Chromkugel in voller Güte | BLOCKED | Zeitlimit von 700 s vor dem ersten Bild erreicht (222 Pipelines in 169 s übersetzt, 0 Meldungen). Wiederholung mit `fast`. |
| 2026-12-24T18:43Z | 1G | `c037183add7fb7525a7e37428a7b42821524dd69` | Prüfseite boonta, Startplatz und Landschaft, WebGPU und WebGL2 | PASS | Startplatz auf beiden Renderern, Landschaft auf WebGPU, 0 Meldungen. Kontrast der Berge sinkt mit der Entfernung in Himmelsfarbe. |
| 2026-12-24T18:43Z | 1G | `c037183add7fb7525a7e37428a7b42821524dd69` | npm run check | SKIP | Ersetzt durch den Lauf auf `17dc98a`. |
| 2026-12-24T18:35Z | 1F | `fc9e19e51bba4eff39688d202f4ece870061dfe1` | ONLY="photographic skies" npm run check:unit | PASS | 2 Tests: jede Welt, Stunde und Wetterlage hat einen Himmel, Lichthöhe gleich Foto auf 0,01°, Sprünge unter 0,3 EV. |
| 2026-12-24T18:35Z | 1F | `fc9e19e51bba4eff39688d202f4ece870061dfe1` | Prüfseite boonta mit Chromkugel (`probe`), WebGPU und WebGL2 | BLOCKED | Startplatz läuft auf WebGPU und WebGL2 ohne Meldung, die Kugel liegt aber außerhalb des Ausschnitts. Sonnenstand bisher nur rechnerisch belegt. |
| 2026-12-24T18:35Z | 1F | `fc9e19e51bba4eff39688d202f4ece870061dfe1` | npm run check im sauberen Checkout | PASS | 406 Modultests, 26 Modelle, 17 Strecken, Relay, Exit 0. Zeilen layout und tunnels gleich `73eb6fb`. |
| 2026-12-24T18:35Z | 1E | `73eb6fb1a9a32523cf9308d6815bc43e032f3eb8` | npm run check im sauberen Checkout (Baum gleich `3c051c4`) | PASS | 17 Strecken, 26 Modelle, Relay, Exit 0. Gilt auch für 1D. |
| 2026-12-24T18:35Z | 1E | `73eb6fb1a9a32523cf9308d6815bc43e032f3eb8` | Prüfseite magma (`fast`), `next`, WebGPU und WebGL2 | PASS | 0 Shader- und Konsolenfehler, 204 und 198 Pipelines, höchstens 12 von 16 Texturen je Stufe. WebGL2 meldet nur einen Leistungshinweis des Software-Treibers. |
| 2026-12-24T17:24Z | 1D | `969c861642d5d1c0abeebed5ddbbbef69ab0117e` | Bildprobe boonta, Startplatz, Effekte einzeln an und aus | BLOCKED | Drei Anläufe im Zeitlimit des Software-Renderers geendet. `fast` schaltet die Verdeckung ab und taugt dafür nicht. In voller Güte übersetzen alle 222 Pipelines auf WebGPU ohne Meldung. |
| 2026-12-24T17:04Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | Prüfseite boonta, `engine=next` mit TRAA auf WebGL2, Startplatz | PASS | 202 Pipelines, keine Konsolen- oder Shadermeldung. |
| 2026-12-24T16:59Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | harness:build, build:web, check:net, build auf diesem Code | PASS | Alle vier Exit 0, HTTP 200, dist/index.html 31,1 MB. |
| 2026-12-24T16:58Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | Standbild nach zwölf Bildern, 512 x 288 auf 1280 x 720 | PASS | Keine Treppen an Starttor und Pods, keine Konsolenmeldung. |
| 2026-12-24T16:58Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | Geschwindigkeitspuffer am Startplatz, `next` auf WebGPU | PASS | Kamera in Ruhe: 147.456 Bildpunkte exakt 0. Gegenprobe mit 0,5 m Versatz: 72,2 % bewegt, danach wieder 0. Sprung um 40 m verwirft den Verlauf einmal. |
| 2026-12-24T16:46Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | npm run check im sauberen Klon | PASS | 403 Modultests, 26 Modelle, 17 Strecken, Streckenwerte gleich 1B, Exit 0. |
| 2026-12-24T16:44Z | 4A | `25d91d54ca64038a50282bb2f3420c7e4000021e` | Zwei Messläufe hintereinander im Browser (`next`, WebGPU, 0,1 s) | PASS | Zielpunkte 206,0 und 205,2 m. GPU gesamt 3440 und 3361 ms, 2,3 % Abweichung auf dem Software-Renderer. Keine Pipeline nachgebaut. |
| 2026-12-24T16:34Z | 4A | `25d91d54ca64038a50282bb2f3420c7e4000021e` | npm run check im sauberen Klon | PASS | 403 Modultests, 17 Strecken, Streckenwerte gleich 1B, Exit 0. |
| 2026-12-24T16:17Z | 4A | `9be2e1533eb6efa19313179809dc968de7f16ca0` | Zwei Messläufe hintereinander im Browser, Zielpunkt vergleichen | FAIL | 249,0 gegen 219,2 m. Gegnerfeld würfelte nach dem Laden, Countdown lief vor der Übernahme an. |
| 2026-12-24T16:29Z | 4A | `9be2e1533eb6efa19313179809dc968de7f16ca0` | npm run check im sauberen Klon | PASS | 403 Modultests, 17 Strecken, Streckenwerte gleich 1B, Exit 0. |
| 2026-12-24T16:15Z | 1B | `21a93eaefad6b00751e1cddebad369f4ae102d4b` | Alte gegen neue Kette auf r188, `engine=classic`, Startplatz | PASS | 97,9 % der Pixel gleich, Rest höchstens 1 von 255. `next` gegen `classic`: höchstens 8, Mittel 0,11. |
| 2026-12-24T16:15Z | 1B | `21a93eaefad6b00751e1cddebad369f4ae102d4b` | Prüfseite boonta, `engine=next` auf WebGPU und WebGL2 | PASS | Startplatz und Verfolger ohne Konsolen- oder Shadermeldung. 228 und 216 Pipelines nach dem Aufwärmen. |
| 2026-12-24T15:48Z | 1B | `21a93eaefad6b00751e1cddebad369f4ae102d4b` | npm run check im sauberen Klon | PASS | 402 Modultests, 26 Modelle, 17 Strecken, Relay, Exit 0. |
| 2026-12-24T09:00Z | 1A | `d6451fc3f7ee0275eaa54b4a8c0c641776ae2584` | node tools/harness/ref.mjs boonta in sauberem Klon | PASS | Vier Ansichten in einem Lauf, Exit 0, 0 Meldungen, 767 s. |
| 2026-12-24T08:35Z | 1A | `fd4323eec039ea8ee685f747229aa1635e7ec0d2` | node tools/harness/ref.mjs boonta --base --only landschaft in sauberem Klon | FAIL | Fehlendes Bild aufgenommen, aber 506 s: Der GPU-Prozess des ersten Browsers lief nach close() weiter, zwei Browser teilten sich 2 GB. Browser wird jetzt samt Kindprozessen beendet. |
| 2026-12-24T08:15Z | 1A | `ffd1b19653e021a5cf4551e9f084387d29c3e6ce` | node tools/harness/ref.mjs boonta --base in sauberem Klon | FAIL | Sieben von acht Bildern. Browser beim letzten Bild der Ausgangslage vom System beendet (Speicher). Zweiter Versuch eingebaut. |
| 2026-12-24T07:40Z | 1A | `ffd1b19653e021a5cf4551e9f084387d29c3e6ce` | npm run check in sauberem Klon | PASS | 17 Strecken, 26 Modelle, Relay, Exit 0. Zeilen layout und tunnels gleich der Basis. |
| 2026-12-24T07:05Z | 1A | `7b62c54c622881938856ac87fc6b747945efba22` | tsc --noEmit -p . | FAIL | TS2304 in tools/harness/game.ts: Typ GPUDevice unbekannt. Durch eigenen Strukturtyp ersetzt. |
| 2026-12-24T06:35Z | 1A | `b6471f3294d915124089b58983e361f2de6ceb0f` | Sichtprüfung des Bogens boonta | FAIL | Linke Spalte bei tempo zeigt den Startplatz, Gegnerfeld in beiden Spalten verschieden. |
| 2026-12-24T05:58Z | 1A | `caaaa6de7de16afc5df2d941ee4494d70b0574f3` | npm run check auf dem Sitzungsstart | PASS | 17 Strecken, 26 Modelle, Relay. Zeilen layout und tunnels als Vergleichswert gesichert. |
| 2026-12-24T03:20Z | 1A | `8cb04c89f74c5f0de6844214e71e76f373d50649` | npm run check, harness:build, build:web, check:net, build in sauberem Klon | PASS | Alle fünf mit Exit 0, 17 Strecken, 26 Modelle, Offline-Datei 31,0 MB, keine geänderten Dateien. |
| 2026-12-24T03:12Z | 1A | `8cb04c89f74c5f0de6844214e71e76f373d50649` | Lokale Links in Plan, Übergabe, Bericht und Referenz | PASS | 116 Links, keiner defekt. |
| 2026-12-24T03:05Z | 1A | `7c7b1d5d6ca994ca0a6e848cd2577cd6f771a670` | Referenz: tsc, Textur-Skript, sieben Ansichten auf WebGPU | PASS | Keine Typ-, Shader- oder Konsolenfehler, 2,1 Mio. Dreiecke im Racer. |
| 2026-12-24T02:27Z | 1A | `013427c10845814b92f1d2d3d62e255c002b20ef` | npm run build mit GOMAXPROCS=1 und 900 MB Heap in sauberem Klon | PASS | dist/index.html 31,0 MB, 18 s. |
| 2026-12-24T02:26Z | 1A | `013427c10845814b92f1d2d3d62e255c002b20ef` | npm run check, harness:build, build:web, check:net in sauberem Klon | PASS | Alle vier mit Exit 0, keine geänderten Dateien. |
| 2026-12-24T02:20Z | 1A | `013427c10845814b92f1d2d3d62e255c002b20ef` | Links der Plandateien, 56 Himmel- und Textur-IDs gegen den Poly-Haven-Katalog | PASS | 86 lokale Links ohne Fehler, alle IDs vorhanden. |
| 2026-12-24T00:50Z | 1A | `ad92221a3ee6b57398aaad3969972eedb4a3d3d8` | npm run check auf der Basis | PASS | 17 Strecken, 26 Modelle, Relay. Laufzeit 3:59 min. |

## PROBLEMS/LIMITS

- **Kleiner Spalt in der Wandkrone (28.12.2026):** Boonta-Kessel bei 50 % der Runde, rechts oben. Nächste Aktion: Abschluss der Wand (`lid0` in `canyonWalls`) dort prüfen, wo das Land hinter der Krone wieder abfällt.
- **Unterseite der Hochbahn bei Nacht (28.12.2026):** spiegelt den Sternenhimmel heller als der Himmel selbst, gesehen auf der Arena bei 15 %. Älterer Code, gilt für alle Strecken mit Hochbahn. Nächste Aktion: Rauheit und Umgebungslicht des Unterseiten-Materials in `buildBridges` prüfen.
- **Zwei Sandboxes, ein Befehl im Hintergrund:** `cd … && tar xzf - && … &` bekommt keine Daten, die Übertragung bricht still ab. Erst entpacken, dann starten, danach `git hash-object` vergleichen. `pkill -f <Skript>` über ssh beendet auch die eigene Sitzung.
- **Render-Sandboxes zeitweise weg (26.12.2026, 14:32 bis 14:50 UTC):** Ports offen, Verbindung sofort geschlossen, beide waren neu gestartet worden. Dann Prüfungen lokal mit `tools/harness/gates.sh` (10 min).
- **`.git` klein halten:** Ein voller Klon hat 116 MB, nach dem letzten Neustart fehlte der Ordner. Flach klonen (`--depth 12 --single-branch`).
- **Boden neben der Strecke (neue Kette), behoben in Sitzung 7:** mit SSGI durchsichtig, weil das Gelände 17 statt 16 Texturen band. Frühere Prüfungen fanden es nicht, weil die Prüfseite Schattenstufe 1 erzwang und `ultra` den Schalter `ssgi=1` zurücksetzte. Die Prüfung vom 25.12. 01:22 Uhr („höchstens 14“) lief ohne SSGI und ohne Schattenlampen und ist überholt.
- **Eis, Malastare, Ilum (neue Kette):** Der Geländeshader war seit dem Ausgangsstand ungültig, unabhängig von SSGI. Behoben und mit `shaderlimits.ts` geprüft, auf einer Grafikkarte noch nicht nachgesehen.
- **Messung auf der GPU-Sandbox:** Die Karte bleibt unter Last bei 860 von 1.700 MHz, absolute Zeiten sind etwa doppelt so hoch wie möglich. „GPU Gesamt“ im Messlauf reicht vom ersten bis zum letzten Durchgang und enthält die Zeit, in der die Karte auf den Prozessor wartet. Engpass ist der Prozessor (Zeichenbefehle), nicht die Karte.
- **Texturbudget:** Gelände 12 von 16 bei Ultra mit SSGI und zwei Schattenlampen. Boden und Fels liegen zusätzlich als Einzeltexturen im Speicher, weil andere Materialien sie noch einzeln lesen: 21 MB bei 1K, 85 MB bei 2K (gerechnet). Entfällt, wenn 1H auch Piste und Fels umstellt.
- **Bildzeit auf der RTX 4090:** 20,8 ms je Bild bei 2560 x 1440 (neue Kette, Volumetrik 3, Schatten 3, 1K-Texturen), rund 48 Bilder je Sekunde. Ziel für Ultra sind 8,3 ms ([Teil 4](PLAN.PART4.md)). Die Luft ist nicht die Ursache. Aufschlüsselung mit dem Messlauf in 4B und 4C.
- **Abnahmeproben (Sitzung 8):** 1D, 1F und 1M werden in der Sandbox gemessen, 1G nur auf der Karte des Auftraggebers.
- **1M:** keine Tiefenschärfe im Hangar.
- **1F:** Der Wechsel zwischen den Himmeln mit neu gebackenen Spiegelungen ist seit Sitzung 8 im Browser geprüft (ganzer Tag, boonta). Andere Wetterlagen nur im Modultest.
- **1C:** Bei bewegter Kamera meldet mindestens ein Bildpunkt eine Geschwindigkeit von 72.333 Bildpunkten. TRAA verwirft ihn. Vor der Bewegungsunschärfe (1M) die Stelle suchen und den Wert begrenzen.
- **4A:** Die Abnahme „höchstens 3 % Abweichung auf deinem Rechner“ kann nur der Auftraggeber bestätigen. In der Sandbox liegen zwei Läufe 0,8 m auseinander, weil das erste Rennen Zustände auf der Seite hinterlässt.
- **1B, offen für den Auftraggeber:** r188 rechnet die Mehrfachstreuung der Umgebungsspiegelung neu. Metall in `classic` weicht deshalb von r187 ab (Startplatz: Mittel 1,4, höchstens 63 von 255; Himmel und Gelände sind gleich). Pixelgleich ginge nur mit einer Kopie des alten Lichtmodells. `classic` entfällt mit 1P.
- Die Sandbox hat 2 GB RAM und keine Grafikkarte. Bildraten sind hier nicht messbar.
- Parallele Renderläufe haben die Sandbox am 24.12. zum Absturz gebracht. Vor langen Läufen pushen, nie zwei gleichzeitig.
- `npm run build` braucht seit den Foto-Himmeln 1.000 MB Heap. Das Skript setzt 1.100 MB, `.npmrc` dazu einen Kurzzeitspeicher von 1 MB. Mit 4 MB brach einer von zwei Läufen ab. Der große Check wird dadurch langsamer, Aufruf in `docs/regeln/tests.md`. Ohne Auslagerungsspeicher beendete das System am 24.12. einen Lauf mit 1.300 MB.
- Der Branch `01a29e8a-c14a-77e2-90fe-cdb958cdd2f5_Claude_4d` gehört zu einem parallelen Planungslauf und bleibt unberührt.

## COMMITS

- **`THIS`:** Bausätze im Bau gepackt (Issue #65), Fahrwerkzeug nennt den Grund später Shader (Issue #56).
- **`351b97a`:** 2R: Arbeit der unterbrochenen Sitzung 76 gesichert (größere Hallentore, helle Eisfugen).
- **`8cfd7b8`, `bdaf8c1`:** Sitzung 76 (Hallen und Lager auf Schneeterrassen, Sicherung der Sitzung 75).
- **`4ec521d`:** 2R: Verwaiste Pflanze der alten Kristallwelt entfernt, Prüflauf wieder grün.
- **`2dea83e`, `2864ee3`, `17632e7`, `f91edb6`, `4381a55`:** Sitzung 74 (Issues #48, #62, #56, #46, Sicherung der Kristallwelt).
- **`b83c3c4`:** 2Q: Bericht und Belegbilder zum Gefängnismond.
- **`6adefbf`:** 2Q: Drucktüren und Signallampen, Felsbrocken mit Bruchflächen, neutrales Umgebungslicht.
- **`720af9d`:** 2Q: Arbeit der unterbrochenen Sitzung 72 gesichert (Röhren und Stahldeck des Gefängnismonds, Zwischenstand).
- **`f75a9b0`:** 2P, 2Q: Herden auf großen Strecken repariert (Issue #56), Bausätze in Stücken (Issue #57)
- **`5d88385`:** 2Q: Arbeit der unterbrochenen Sitzung 71 gesichert.
- **`c755bb70de8d68945473476a7074dab84d759def`:** 2P: Keine Bauten mehr auf Brücken, Strand sandfarben mit Gezeitenpfützen.
- **`545e7654036ee2de4a36c69725cbe44d162632aa`:** 2LR, 2P: Arbeit der unterbrochenen Sitzung 70 gesichert (Bericht zu Ando Prime, nasser Strand, Seeröhren bei Nacht).
- **`ccd3b5515ea1a7022cf79c262d6b58149f18fdd2`:** 2PA, 2PB: Seeröhren aus Glas mit Blick auf die versunkene Stadt.
- **`e42b102db1eb35a330c2bafd98dcb6836c729d1c`:** 2P, 2LR: Aquilaris im klaren Licht, Hallenfels von beiden Seiten, Rundenwerkzeug für Bauordner (Issues #48 und #55).
- **`7cae933f0e65eebc8238cd722f66fc414227831a`:** 2LR: Arbeit der unterbrochenen Sitzung 69 gesichert (Wand zwischen Nebengang und Halle, Schalenplatten am Frostspalt-Ring).
- **`75b2a827ec09967c0a4d739dc7b713c982dec89f`:** 2P: Arbeit der unterbrochenen Sitzung 68 gesichert.
- **`c755bb70de8d68945473476a7074dab84d759def`:** 2LR: Nebengänge der Eishöhlen münden offen in die Halle, kein Fels mehr auf ihrer Fahrbahn (Issue #48).
- **`7a0b78a4dc9fff557d11decfa28ff5ccb07a3e9a`:** 2LR, 2P: Arbeit der unterbrochenen Sitzung 67 gesichert (Druckmodule auf Ando Prime, schwimmende Stadt auf Aquilaris).
- **`20c2656`:** 2LR: Arbeit der unterbrochenen Sitzung 66 gesichert.
- **`c755bb70de8d68945473476a7074dab84d759def`:** 2P: Aquilaris faehrt auf Pontons, Kreidefels statt Metallwaenden (Zwischenstand).
- **`8cce3af2a1201737304130020c790b133be7fe8f`:** 2OB: Bericht und Belegbilder.
- **`844446530a918608a9eaa1490c9104437e1cc054`:** 2OB: Der Wald dampft nach dem Regen, Schwärme steigen vor dem Feld auf.
- **`5ef6ebd2a92ddae9e45019cd1ae293928d56624c`:** 2OB: Kein leerer Abschnitt mehr am Kronendach-Ring, Bau mit 2 GB Speicher (Issue #49).
- **`6b6bb6011753acd20d3584a3bdb90089f8f04c20`:** 2OB: Arbeit der unterbrochenen Sitzung 64 gesichert.
- **`c755bb70de8d68945473476a7074dab84d759def`:** 2OB: Kronendach-Ring als Kalkgebirge mit Bausatz der Baumleute, freie Sicht zu den Häusern, Arbeit der unterbrochenen Sitzung 62 gesichert (Zwischenstand)
- **`9cd832775e1d5cc041bfe2a2802833fefba724a0`:** 2LR: Acht neue Bauteile, Bauten im Blickfeld des Fahrers, dünnere Schneefahnen (Issue #48).
- **`584d5fd237399c368d494cff1dcd95d003aa4403`:** 2OA, 2LR: Kein offener Rand vor Abzweigen, Bauten auf der sichtbaren Straßenseite, Arbeit der unterbrochenen Sitzung 61 gesichert.
- **`90f4db60e38f547771a095db83db4ecdbb7fac02`:** 2OA, 2LR: Befahrbare Lichtungen am Dschungelfluss, Bauten hinter Bodenwellen sichtbar.
- **`1f9c1df60b3d649890466fd548e8ca7f7d14ab94`:** 2LR: Berggrate ohne Zackenkamm, mehr Orte auf Ando Prime.
- **`108f3bcee6bc22811d13dbe56fcec728d8f5b660`:** 2OA: Arbeit der unterbrochenen Sitzung 60 gesichert.
- **`048928a15eb6047a559425305e04c126d872f0bc`:** 2LR: Felswände ohne Splitter, Luftspiegelung entfernt (Issues #48 und #33).
- **`a04142b`:** 2LR: Quittung, Belegbilder zu Ando Prime und zu den Felswänden der Wüste.
- **`b67acfd769a022837e57bd162132b6407297b2a0`:** 2LR: Bergsporne und Schneerinnen auf Ando Prime, Wandenden enden vor Straßen, Arbeit der unterbrochenen Sitzung 56 gesichert.
- **`028ca4995687c0ba183c4b2eb4e0167f144b40de`:** 2KR: Felswände laufen um Bergnasen, keine Scheiben unter Hochwegen, keine doppelten Wände (Issue #33).
- **`77dd2dbec350ef6ac61cb64a6ed1f145a947d44b`:** 2KR: Arbeit der unterbrochenen Sitzung 55 gesichert.
- **`4dd696d070f85913e9f6f6bbb624692efaffa30e`:** 2KR: Kleine Steine schneller verankert, Bericht zu Leistung und Ladezeit.
- **`e7a3ec58b22cae2a7a2a84072cc33a81b3e9eb53`:** 2KR: Felswände entstehen in Workern, Geländeabfragen viermal so schnell, Ultra und Extrem in nativer Auflösung.
- **`b6c47a02c99768bbba4537d1b473989c8c8d8d13`:** 2KR: Gemeinsame Puffer je Gruppe stehender Teile, Arbeit der unterbrochenen Sitzung 54 gesichert.
- **`dfb7d4bc7fce7a9a69f385ae1f1c2af0a649c7b0`:** 2KR: Stehendes wird gemeinsam gezeichnet, keine Gitter vor den Einlässen der Gegner (Zwischenstand, Issues #33 und #44).
- **`6d4dfda`:** 2KR: Detailstufen unter einem Bildpunkt, echte FPS-Anzeige, Bau als Ordner.
- **`a59bcc7141b4e28abdc2fa1cbc8dd0db3031a15a`:** 2KR, 2LR: Riffgang auf Boonta, Gebirge fuer Ando Prime begonnen (Zwischenstand, Pruefungen offen).
- **`ce5829cada63a23c11cea7e072dc217b5aa4ced0`:** 2KR: Felsstufen neben Hochwegen, Boden ohne Fell, Schutt ohne Schnittkante, Höhlen in der Haube.
- **`b4169fac4b2e0a1da4fecd24113110ccccb19646`:** 2KR: Arbeit der unterbrochenen Sitzung 48 gesichert (Felshaube der Höhlen, Tunnelflanken).
- **`18f63febcdf77a49b45f16bbab81e8c595e935db`:** 2KR: Fünf Höhlen für die Nebenwege der Wüste, schärferer Fels mit TRAA (Issue #33).
- **`489fcf8`:** 2KR: Eigener Straßenrand je Wüstenstrecke, Bericht der achten Runde.
- **`c29e824`:** 2KR: Fels unter Hochwegen endet in Stufen.
- **`dcabddf`:** 2KR: Arbeit der unterbrochenen Sitzung 46 gesichert.
- **`f1cc1a56933e9b257c7bfe981aee5c01b738560a`:** 2KR: Neunzehn Wege mit eigenen Bauten, Nischen in Schluchten, freie Hochwege, eigene Abkürzungen (Issue #33).
- **`95769df423a9f4ec019aaa9a29296ca05b9d1db9`:** 2KR: Arbeit der unterbrochenen Sitzung gesichert (Aufbauten, Ladefelder, Rohblöcke).
- **`8edaba368f4241d3804bf5e790c8736de4099140`:** 2KR: Eigene Aufbauten je Arm, Grundmauern, Deckenlöcher.
- **`84310920e4dcb839a80b9f114bf2c93c70987463`:** 2KR: Arbeit der unterbrochenen Sitzung gesichert (4K-Stufe, Verankerung, Tunneldecke).
- **`2619f387e805dda0518ba815dc7ac749373f5018`:** 2KR: Elf gleichwertige Arme, Gabeln ohne Stufe, Bauten nicht mehr unter Hochwegen, Bau ohne Quellkarte.
- **`2b9c9de74ee92a93d54e4e7b452a0800d83ffa1c`:** 2KR: Zwischenstand von der Render-Sandbox gesichert.
- **`3d86e22f6f11642e640bd76219fae03c39408f6d`:** 2KR: Arbeit der unterbrochenen Sitzung gesichert.
- **`9cd832775e1d5cc041bfe2a2802833fefba724a0`:** 2KR: Arbeit der unterbrochenen Sitzung zu Issue #33 gesichert (Verankerung, Brücken, Arme). Tests der Gabelungen noch rot.
- **`f7d32131d4ec63d1fbd3c99cf132d4dd5ee82927`:** 2KR: Drei Felsbögen, Zisterne und Salzstollen aus Blender, Bau mit weniger Speicher.
- **`a6dcedcb1fbef809defb039e49bd186242188bb5`:** 2KR: Arbeit der unterbrochenen Sitzung gesichert: Testreihenfolge, feiner Splitt auf der Wüstenpiste, Bericht der fünften Runde.
- **`cfe55499e8593ebcbe4830d85ce11dd4014807d4`:** 2KR: Höhlen, Felsnadeln und Felsrippen aus Blender, tiefer Sand mit Windrippeln.
- **`4790010346a92809ac9442b696a3fa41b82d7834`:** 2KR: Quittung für `4095354`, Sitzung 41.
- **`4095354cc4310d3b16bd22eb5dbded40f24186f6`:** 2KR: Wand über der Salzpfanne behoben, Fels folgt dem echten Hang, Falten weg, Arena-Tunnel neu ausgekleidet.
- **`5fa43a971b4215d2b4e0ecdaa1408fb1e1f5aeff`:** 2KR: Schwarze und weiße Körner unter Tunneldecken behoben, Schluchtlicht sofort nach Start und Schnitt.
- **`d8f5f3783bdd6c7ae55a8b3eb050c8f7463769f2`:** 2KR: Feine Wände auch jenseits von Abgründen und Brücken, tiefer Sand ohne Fransen, Regeln und Bericht der dritten Runde.
- **`011d814a4a819b6c9829b89603db30d45f925b76`:** HANDOFF (Ersetzung war falsch, im nächsten Commit zurückgenommen).
- **`b4f211c`:** 2KR: Felswände als High-Poly-Netze entlang der Bänke, Licht der Schluchtwände, Felskragen der Portale.
- **`36dcc67`:** Auftraggeber: immer High-Poly, Optimierung erst in Teil 4.
- **`f04da05b556de94f822ff0811950a96511f07129`:** 2KR: Bau mit weniger Speicher, Bericht der zweiten Runde.
- **`6828ee1`:** 2KR: Tragwerk unter der Hochbahn, Wandkorn mit halb so vielen Abtastungen.
- **`d8184b1`:** 2KR: Flugsand, Sandkeile, Felskorn entlang der Wand, neue Formensprache der Wüste.
- **`fb626cb`:** Auftraggeber: Render-Sandboxes zurückgesetzt.
- **`59abb821ec80b2320a2488ea3de0ff7d0f30505b`:** 2KR und 2O: Quittung.
- **`0c55ae7264c2cc4878672249d8cd10fa744f0830`:** 2KR: Breite des Boonta-Kessels zurück, Stolleneinfahrt, Dünen, Ausgucke, Bau mit weniger Speicher.
- **`99563660837f421da5accc898c43db2e641fad12`:** 2KR: Bericht, Regeln, Übergabe, Stand.
- **`abaa1934b39310a067dc66416d1f474d6240c603`:** 2KR: Sturmstollen, Wahrzeichen aus der Streckenführung, Landeplatz am Abgrund, Wände je 300 m zusammengefasst, Test `canyons`.
- **`ba3a55dea87a341fd510e51154f150bbcbb26fd9`:** 2KR: Gesteinsfarben je Strecke, Wrackriegel, Schattenmarkt, Klammräder, Nebelharfe.
- **`c05d93bbe42c8b409341252c1437f1d45acba94a`:** 2KR: Schluchtlandschaft, Pflanzentest behoben.
- **`1ad39c180f33fc7630b238e015d488feeda1c955`:** 2KR: Zwischenstand aus der GPU-Sandbox gesichert.
- **`15b5e225b5100d77c93854403f6f88c3732e3d4e`:** 2O: Weltsatz Baroonda.
- **`3057374`:** 2O: Zwischenstand aus der GPU-Sandbox gesichert.
- **`59abb82`:** 2NB: Quittung. Sitzung 36.
- **`e305e11df90c5d5bad188fe2e3e8e21242d16714`:** 2NB: Aschedecke, Aschewellen, Herd, Kältestrang, Bandwerk, Obsidianbogen, Krater mit Lavasee.
- **`953639e3d208fa4af2672a8c33b6f1c75048cf3a`:** 2NA: Quittung. 2NB: Zwischenstand aus der GPU-Sandbox gesichert.
- **`91471bbc12965e2753f6912d6ef62a038d701f2c`:** 2NA: Nachrichtenpunkte in STATE.md in die Vorlage des Auftraggebers übernommen.
- **`9823465`:** 2NA: Lavaröhre im Licht der Adern, Lavaterrasse, Basaltsäulen, Torlicht im Staub.
- **`d2c1d1d89678ff53b83204b177cdfaa816989edb`:** Auftraggeber: Nachrichtenpunkte unter NEXT STEP angelegt.
- **`fc23fcccd7eacca77c70e7aff348df04e7628088`:** 2NA: Zwischenstand aus der GPU-Sandbox gesichert (Schmelzwerk, Lavaröhre, Bombe, Erdstöße).
- **`49254e78cd9b249630112a83098ac3081a50e8fc`:** 2N: Automatenwerke mit Greiferbahn, schwarze Kruste, dunkler Dunst, Nacht im Licht der Schmelze, Lampen statt Leuchtlinien.
- **`bfdcfac1e0ad17125a916bff2ec6acd15b2c5f90`:** 2MB: Quittung. 2N: Zwischenstand aus der GPU-Sandbox gesichert.
- **`e9ba7cfb295fa672f51febc148bbb92fc77a130b`:** 2MB: Gaskaverne, Hochtrasse, Klamm, Pumpstollen, Siedlung, Druckkapseln. Kein Fels mehr über höheren Straßen, Kuppeln ohne Sternmuster.
- **`d8ded6c79c1db033ef5d49ad8bb860796139bd2e`:** 2MA: Quittung. 2MB: Zwischenstand aus der GPU-Sandbox gesichert.
- **`14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6`:** 2M: Quittung. 2MA: Druckschleuse, Hauptsammler, Rohrdach, Schwefelstollen, Sumpfklamm, Absaughaube, brennende Senke. Messlauf unabhängig vom Modellbau.
- **`eebb3f130d08207192b6b4a80789e9dcfdb15b47`:** 2LB: Quittung. 2M: Raffinerieland, Industriepiste, öliger Fels, brennendes Gas im Gewitter.
- **`7d4c1fbd17a975bd8510092b18d0a13c557d2b06`:** 2LB: Test des Mondstaubs misst an der Staubspur selbst.
- **`a40ed55b8accf107062b77622303f4b24d0b2473`:** 2LB: Felszähne, Seilbahn, Kristallmine, Pass über den Wolken.
- **`bd19ecfd1b1b42b2d5ed2b6b0349635b63985326`:** 2L, 2LA: Quittung. 2LB: Zwischenstand aus der GPU-Sandbox gesichert, noch nicht geprüft.
- **`e58e4f4c2dafe52cf68b3cdd2715bb50c039afc0`:** 2LA: Kloster, Lawinengalerien, Vorwarnung am Eisfall, Höhle, Seitenspalte.
- **`03ef0d7f1da2d3d0e3e75d62b536b89262e58569`:** 2L: Test der Staubspur misst an der Spur selbst.
- **`b3c8183c2f9291af8ee67ffd31a749d7ac2d5876`:** 2L: Pisteneis nach Tabelle, Tests, Bericht.
- **`37a7ee43d17cec2d2a4393e14c539f399712bf24`:** 2L: Schiefer mit gefrorenen Wasserfällen, Eishöhlen, Eisfall, Gondel, Lawine, Nische, klarer Himmel. Staub ausgefranst und nachts dunkel.
- **`9fcc4f6a4c8b581f2dbbc4796db9b0fabee846dd`:** 2KC: Quittung. 2L: Zwischenstand aus der GPU-Sandbox gesichert, noch nicht geprüft.
- **`b3a6894a86ff384fd920150c8a2fa01dc8bfd6a6`:** 2KC: Sicheldünen, Überhang, Windfänger, Grat vor beiden Sonnen. Energiezaun ohne Farbstreifen, Lehmputz.
- **`475afa5e9e98fc199b5cea7ced21456b8d18ce09`:** 2KB: Quittung. 2KC: Zwischenstand aus der GPU-Sandbox gesichert.
- **`e9532c74e46c2efaa533c4e601f96654eb3a7515`:** 2KA: Quittung. 2KB: Felsenrund, Magnetkran, Rümpfe auf der Salzpfanne, Tautürme, trockenes Flussbett.
- **`9ab011e685c17f05cd698c175405b45eb44ac743`:** 2KA: Karawanengänge mit Einbrüchen, durchbohrte Felswand, Fangnetze mit Lastgleiter, Wasserrinne.
- **`66bc6f7e85cb59acd145c77a7c1ee931f3e54c8e`:** 2K: Quittung. 2KA: Zwischenstand aus der GPU-Sandbox gesichert.
- **`27ede01394ffaee6e506d8dcc5bf10e4624e2961`:** 2K: Weltsatz Tatooine mit zwei Sonnen, Luftspiegelung, Staubteufeln und gedämpften Farben. Prüfungen auf alle Kerne verteilt.
- **`bed17d81db29ac73fea76d95cf1ba898c605e265`:** 2J: Leute am Rand, Himmelsverkehr in eigenen Formen, Kamerasonden, Haut und Alterung.
- **`7a2cdb2bb7fcefef09788b758bc0eceee5187bd5`:** 2J: Eigene Tiere und Maschinen je Welt, Flucht vor dem Feld. 2F: Quittung.
- **`04f68eba00420d3a15eb9e7e4eaf0dbef60fc46e`:** 2F: Tatooine und Mustafar ohne Vegetation. 2A: Quittung.
- **`e77f56b808dc744415be98c99a4d25f526a2efa9`:** 2A: Feiner Boden um die Kamera, ohne Risse. 2I: Quittung.
- **`95822ee56594ad96abf2f62ca671916f3249ca93`:** 2I: Furchen als Gräben je Boden, Schnee merkt sich Spuren, Verfüllung je Welt und Wind.
- **`ccccdef051eece0392557f67e7f5635de48e6ee5`:** 2H: Quittung. 2A: Grund für den offenen Haken vermerkt.
- **`caed6d816327fee6b41e9a38d3d4b4abbef74908`:** 2H: Zerbrechliche Hindernisse und Geländer, gleiche Trümmerlage online. 2G: Quittung.
- **`a8b40a4d690e8e73b0b062d8e3c54f8f1e602d54`:** 2G: Eigene Bausprache je Planet für Tore, Rotoren, Bögen, Portale und Pfeiler, erfundene Marken.
- **`6b7e264b3a7e0a740cf3cb8b7932b4d4b98d695e`:** 2F: Quittung und Bericht. 2G: Baukasten und acht Startanlagen im Spiel.
- **`4b111dc4166cccbb43139b1a7c698923482679e5`:** 2F: Gras in Horsten, Äste liegen auf, Aquilaris startet wieder, Flechten heller.
- **`c9df5605a49894fa097fb2d0413c53dc201a38d2`:** 2E: Quittung. 2F: Zwischenstand Vegetation aus der Render-Sandbox übernommen, noch nicht geprüft.
- **`ae7731c4f7ee1f9c369b815f26dd1056d1699b1b`:** 2E: Lava mit treibenden Schollen, klares Methan, Bäche, Fälle an der gezeichneten Wand.
- **`28373c48eb79f6791089c1ae90a50f04e4009075`:** Quittung, Ausgangspunkt für Teil 3 (`Claude_part3_base`).
- **`29cee5c9ee1ebb41141fd46bef02866f4892eb6d`:** Teil 3 für einen zweiten Agenten vorbereitet: Grenze, Übergabe, eigene Status- und Testdatei.
- **`2b5c3ca56e116ad6ed44e386aeafb358e55022ad`:** 2D: Quittung. 2E: Offenes Meer aus dem Wellenspektrum.
- **`f4e01460c5f800424bbb51f1d8669ba366008830`:** 2D: Erzählorte und Streu nach Ursache.
- **`55029eb32d44861a2713d1450385cad4e26c07c3`:** 2C: Quittung. 2D: Zwischenstand Erzählorte, noch nicht geprüft.
- **`754351989bae7d2a59375bb064c493fb2585f390`:** 2C: Ränder auf allen Strecken ohne gerade Kante, Messwerkzeug erkennt den Boden.
- **`57a48997cb5403270c8bb7efba4b624072603bc9`:** 2C: Fahrbahnränder, Regionswechsel, Startplätze, Messwerkzeug für Ränder.
- **`634acb0ddf11766a10796bdee09e3d2930a804ac`:** 2B: Quittung, Sitzung 15 beginnt 2C.
- **`ef543a92c22bde240d27451d27daca84fe3cbce6`:** 2B: Felsbaukasten mit 24 Formen je Welt, Vielfalt-Regel, ein Feld statt vieler Objekte.
- **`dc495f9c7199cf3e252c72af48a4511e86c82b32`:** 2B: Gewachsener Fels in Metern statt je Objekt, Bewuchs in Vertiefungen.
- **`801ddeafc0c608fd353fa41f7bee1c658a389b87`:** 2A: Gebirge durch Hebung und Flüsse, Fernland, Karten im Material.
- **`fd27798990370b31d394641144690b4cf8857baa`:** 1P: Abnahme Teil 1, Regeln und Gestaltung neu gefasst.
- **`bbf2931efea89be5615d4e4e12c78167d96effed`:** 1P: Neue Kette ist Standard neuer Profile, Triebwerkslampen werfen am Tag keine Schatten.
- **`b80657a87448977713348786092f79594d4093de`:** 1P: „Niedrig“ und „Mittel“ zeichnen die Szene einmal, Puffer gehen nur bei Änderung zur Karte.
- **`0d55eb8133153fff48085e43acc5ce3f43828d15`:** 1O: Quittung. 1P: Messung je Stufe mit den echten Werten.
- **`c5b0d020c3868c7d1a4d13c7edda1c140b21f65d`:** 1P: Fotofels ohne fremde Farbflecken auf blassen Welten, Rundenfahrt als Werkzeug.
- **`85739196adc4c567b7026a669391f3a55deb8050`:** 1O: Stufe „Extrem“, 14 neue Regler, Grafikmenü mit Reitern.
- **`c62906e7865419e689c153a59d4efa622ba807f1`:** 1L: Nebelkörper, Sturmfront, Belag auf den Pods, Regen im Licht, Reif auf der Linse.
- **`25692f1667aded5689a2feeaf1af4cffa4d1a8a1`:** 1L: Feine Linsentropfen, Blitze erhellen Dunst und Staub.
- **`de7f963ea41de77a12a61fd8079008969a744640`:** 1K: Pods verdrängen Staub, 30.000 Partikel auf Ultra.
- **`22be3f9414c4082a93402db44b4ba8941b697230`:** 1K: Staub und Rauch im Licht von Sonne, Himmel und Düsen, mit Schatten.
- **`d7fc2fae60d867a4d4a4ec66560342d968a94d57`:** 1J: Spiegelungen als Teil des Materials, im Tunnel spiegelt sich der Tunnel.
- **`c290d3d647234f84e9a9a64a95435a36d3ab7458`:** 1I: HQ-Verzeichnis wird auch gefunden, wenn der Weltaufbau den Hauptthread blockiert.
- **`982b0149b52d29656120fad713f2626af1e257a1`:** 1I: Fotosätze in zwei Güteklassen, Basis als AVIF, HQ in 2K.
- **`3a54a0dab8c94287e441634c0c689b14da8d058f`:** Bildproben des Auftraggebers zu 1H.
- **`14c2b8fc3d60e8ca682eb9cbee93f40bf51acca6`:** 1H: Quittung der Abnahme, Probe erkennt verfälschte Zeiten.
- **`ecd656415b1ee98ca2319458d006bc5854afd1d6`:** 1H: Pfützen auf einem Fünftel der ebenen Flächen, Bildbeleg trocken und nass.
- **`3fed5421ccb6391828a18e6b27493c2ecbe4ef7e`:** 1H: Probe für die Kosten des Material-Kerns, Bericht und Regeln.
- **`bb6026790aa286ec9bfbc4cf257c623c864a7afb`:** 1H: Material-Kern eingeschaltet, auch für Flüssigkeiten und Höhlenfels.
- **`8f4d401ad53983f377b9d57132a11130eb6721a8`:** 1H: Gelände im Regen nass mit Pfützen, Laufspuren am Fels, Verdeckung in Vertiefungen.
- **`badad8e463dd8cd5ddaa435d0ca991ef1850815a`:** 1H: Kern für Piste, Fels und alle Untergründe, Höhenbereich je Textursatz gemessen.
- **`3586a574e1228db495339bffd9754203c7fbf623`:** 1G: Abnahme mit der Messung auf der RTX 4090, Render-Sandbox dokumentiert.
- **`954fe270d32e1e216dee0b15c1a879b35ed64f97`:** Bildproben des Auftraggebers (1G auf der RTX 4090).
- **`a1efca349cc118ce59846650a24c008bf5099e64`:** 1D, 1F, 1M: Quittung der Abnahme.
- **`a0f9938084a290757ff59b75f08f23b1a55a9050`:** 1F: Belichtung läuft im Zeitraffer der Probe mit.
- **`6220861aad91027f04d0e08891cf724207c1b6f4`:** 1F: Überblendung misst auffällige Sekunden fein nach.
- **`7f80819949b86ab35f837cde0da512b2e7583b6a`:** 1D, 1F, 1G, 1M: Abnahmeproben mit einem Befehl.
- **`8bc6f3727ae3339acf23c50a958a01b61ee130f7`:** 1H: Quittung der Sitzung 7, Speicherregeln für Build und Check.
- **`593459aab1a4124d9e7e8b2776a573908f9bc2ff`:** 1H: Gelände auf Eis, Malastare und Ilum ohne doppelten Namen.
- **`e876ab6155f3a2677ac4c05c3a044955d82105fd`:** 1H: Material-Kern gebaut und ausgeschaltet, Prüfung auf doppelte Namen, Build mit weniger Speicher.
- **`8c7cfb16115f76cee3c316fa6c73cd6e17d98e50`:** 1H: Vier Bodenarten als Textur-Ebenen, Gelände bindet 12 statt 16 Texturen.
- **`67061108c15a04da5b5334d9c8ee59fa538888ea`:** 1H: Texturprüfung je Welt in `npm run check`.
- **`99810fc5cda4a1473ccaa414d8139a76b4663d04`:** 1D: Durchsichtiger Boden mit SSGI behoben, Prüfseite misst den echten Fall.
- **`5556ebe0f2a153f7f1494fb087a3fea0d5bd7460`:** Bildproben des Auftraggebers mit SSGI, davor `1902402` und `ca9ceca`.
- **`12014d4`:** 1D: Quittung, Startplatz-Probe der neuen Kette.
- **`439efcd27cc5d06a650670824d6bcd7882fb9679`:** 1D: Bericht, Regeln und Übergabe zu Bildproben und Boden.
- **`6d27b52a3419c645af50e0e89fb89c3a110e8ce5`:** 1D: Laufendes Rennen behält seine Effektkette.
- **`dd0b79833be535cbdc43880398e75475342b4636`:** 1D: Vergleichswerkzeug nimmt die neue Kette auf, Trockenlauf zählt Texturen je Welt.
- **`6e9709d7669edbe5a71009d27a575ff89b2d48ad`:** 1D: Sitzung 6, offene Prüfsitzung für Bildproben in der Sandbox.
- **`5682660463d4cdafd0be4490ffc2523024ad5eb5`:** Bildproben des Auftraggebers.
- **`06ac18ce4c9fc998b30aa5decdfe80104f051014`:** 1N: Quittung.
- **`348e95503778cb63b2ec6545d3b3f79c413ae12d`:** 1N: Abnahme, Speichergrenze im Build-Skript, Doku der Schritte 1D bis 1N.
- **`17dc98a3908d6c75caefe43cd82ada85a2a44bcf`:** 1G: Fernkulisse im Dunst des Foto-Himmels.
- **`e819b9ff77bc0dfc69eb10e6c54e4bf4b91d7e05`:** 1M: Verlauf nur bei einem echten Kameraschnitt verwerfen.
- **`e327720057a99190fdd75df032edccc4912e4098`:** 1N: Neue Regler im Standardprofil.
- **`1b0a30e386534ed42e438e18fb1bc8314f8e8b1d`:** 1G: Dunst dunkler als der Himmel dahinter. 1E: Wolkenschatten aus dem Foto-Himmel.
- **`d1b5ca9e7e51188525739d95c32635d34337098c`:** 1M: Kamera auf Federn, weiches Wackeln, Bewegungsunschärfe je Pixel, Tiefenschärfe.
- **`39cea2750eb7bb539df552219183f075006961b3`:** 1N: Tonkurve wählbar, Farbkorrektur je Welt, Regler für Helligkeit, Kontrast und Sättigung.
- **`c037183add7fb7525a7e37428a7b42821524dd69`:** 1G: Luftvolumen mit Schatten, Dunst in Himmelsfarbe, Düsenlicht im Dunst.
- **`fc9e19e51bba4eff39688d202f4ece870061dfe1`:** 1F: Foto-Himmel je Welt und Wetter, Spiegelungen daraus, Belichtung nach dem Bild.
- **`e161e715ae3c00573ce227fd963617b12d0b5677`:** 1E: Quittung, Sitzung 5 auf eigenem Branch.
- **`73eb6fb1a9a32523cf9308d6815bc43e032f3eb8`:** 1E: Drei Schattenkästen um den Pod in einer Textur.
- **`e6be361d72f246b23848bc034b39ec94f2e7359a`:** 1D: Puffer als einfache Textur, Verdeckung nur auf beleuchteten und nahen Flächen, schnelle Shaderprobe.
- **`969c861642d5d1c0abeebed5ddbbbef69ab0117e`:** 1D: Verdeckung und Kontaktschatten aus dem Vorpass, SSGI als Option.
- **`845d878d10b8cc55c7458a4a922388c573354c7a`:** 1D: Nachweis für TRAA auf WebGL2 nachgetragen.
- **`d3bbb44933e352c5c070de3ee123ee198829d048`:** 1D: Doku der Schritte 1B, 4A und 1C, Einstieg für den nächsten Schritt.
- **`a072bf0346d11f36ad435670003ddd690fe62468`:** 1C: Quittung.
- **`6381969006100b15a44300ba851eb7bb844fedb4`:** 1C: Zeitliche Kantenglättung und Schärfung in der neuen Kette.
- **`6339c5d4e4646bfab715641bb37ad1b177e172ae`:** 4A: Quittung.
- **`25d91d54ca64038a50282bb2f3420c7e4000021e`:** 4A: Gleiches Feld und gleiche Uhr in jedem Messlauf.
- **`9be2e1533eb6efa19313179809dc968de7f16ca0`:** 4A: Anlauf der Messfahrt ohne Zeichnen.
- **`e209dda876f30e749ea9a639797c74747bd69468`:** 4A: Messstand mit fester Messfahrt, Text und JSON.
- **`9d0b29b361ee132a1352ed7746c1cacb7536fbf9`:** 1B: Quittung.
- **`21a93eaefad6b00751e1cddebad369f4ae102d4b`:** 1B: Three.js r188 und neues Render-Gerüst neben der alten Kette.
- **`6083e19a6e935a77f615dd4347f76fcecfcbdc29`:** 1A: Quittung.
- **`d6451fc3f7ee0275eaa54b4a8c0c641776ae2584`:** 1A: Browser nach jedem Lauf vollständig beenden.
- **`fd4323eec039ea8ee685f747229aa1635e7ec0d2`:** 1A: Zweiter Versuch, wenn das System den Browser beendet.
- **`ffd1b19653e021a5cf4551e9f084387d29c3e6ce`:** 1A: Typfehler im Harness behoben.
- **`7b62c54c622881938856ac87fc6b747945efba22`:** 1A: Aufnahme wartet auf die GPU, festes Gegnerfeld.
- **`b6471f3294d915124089b58983e361f2de6ceb0f`:** 1A: Vergleichswerkzeug mit vier Ansichten, Messwerten und Bewertungsbogen.
- **`caaaa6de7de16afc5df2d941ee4494d70b0574f3`:** 1A: Sitzung 2 übernimmt den Plan auf eigenem Branch.
- **`43dc152222cde7b506b16ea8e613b63cbf81316f`:** 1A: Quittung der Planung, Verweis bei Befund B3 berichtigt.
- **`8cb04c89f74c5f0de6844214e71e76f373d50649`:** 1A: Referenzbilder, Haltepunkte und gemessenes Speicherbudget.
- **`7c7b1d5d6ca994ca0a6e848cd2577cd6f771a670`:** 1A: Demo-Racer als Grafikreferenz mit Textur-Skript.
- **`6cfb82cb8568bd059cfe52066a1ba9aeb3223e1d`:** 1A: Ausgangsbilder, Bericht und Übergabe zum Grafikplan.
- **`013427c10845814b92f1d2d3d62e255c002b20ef`:** 1A: Planungs-Checkpoint mit Plan in vier Teilen und Weltvorgaben.

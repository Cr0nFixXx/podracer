# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Claude_proto` at `84508b66b61d7de0e613df77f262a3f314a51464`

**Session Branch:** `arena-dev-Part2-B_CLAUDE_9E` (bis 28.12.2026 `01a29b76-1fcd-799d-9dec-027c28272358_CLAUDE_9E`)

**Last Successful Commit:** `1e2c0219908c3f42c8d2d077b980a12bb58a7d36`

**Remote:** `origin`

**Pull Request:** Keiner. Nur der Sitzungsbranch ist für Pushes freigegeben, kein Merge.

## TASK DESCRIPTION

**Session Number:** 84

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
   - [x] *2LR: Ando Prime neu: Hochgebirge, eigene Bausätze je Strecke (Rückmeldungen aus Issue #37)*
   - [x] *2O: Baroonda: Weltsatz*
   - [ ] *2OA: Dschungelfluss-Sprint*
   - [ ] *2OB: Kronendach-Ring*
   - [x] *2P: Aquilaris: Weltsatz*
   - [x] *2PA: Aquilaris-Küstenlauf*
   - [x] *2PB: Hufeisenriff-Sprint*
   - [x] *2Q: Oovo IV: Weltsatz*
   - [x] *2QA: Oovo-IV-Gefängnis*
   - [x] *2QB: Henker-Sprint*
   - [x] *2R: Ilum: Weltsatz*
   - [x] *2RA: Kristallschlucht-Sprint*
   - [x] *2RB: Prismen-Ring*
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

**Step:** 2S

**Status:** `IN_PROGRESS`

Sitzung 84 arbeitet die Rückmeldungen des Auftraggebers vom 02.01. aus #50 und #60 ab, danach geht 2S weiter.

**2OB, 2OA (#50):**

1. **Fels wie ein Fächer:** Freie Felswände liefen mehrfach um denselben Hügel, bis zu einem Dutzend Wände steckte ineinander. `follow` in `cliffFace.ts` erkennt jetzt die eigene Spur. Dazu richten sich Reihenabstand, Muster und Halde nach dem Ort, an dem der Fels wirklich steht.
2. **Shader am Wasser:** Der Warmlauf des Spiegels lief vor dem der Bildkette und wurde verworfen. Jetzt danach: 0 statt 28 Shader während der Fahrt, längstes Bild 133 statt 1.000 ms.
3. **Flug durch Berge:** seit `1e2c021` behoben, Nachmessung mit allen festen Felsen läuft.

**2Q (#60), „Texturen laden sichtbar nach“:** Feinstruktur endete auf jeder Stufe bei 50 m, Splitt auf der Piste bei 110 m, und Fels wechselte den Texturmaßstab zwischen 55 und 150 m schlagartig. Alle drei folgen jetzt der LOD-Distanz, der Wechsel ist ein weicher Übergang.

**2S, Abnahme von Teil 2:**

1. **Vier Ansichten je Strecke:** 16 von 17 liegen auf der GPU-Sandbox unter `/root/bilder/abn`, `jungle` fehlt.
2. **Eine Runde je Planet:** `boonta`, `frost`, `magma`, `oovo` sind gefahren (1,21 bis 1,42 Runden, keine Meldung, 0 Totalschäden). `malastare` und `reef` liefen ins Zeitlimit, weil drei Sitzungen zugleich rechneten. `/root/v82/laps2.sh <Commit>` fährt die fehlenden vier einzeln.
3. **Vergleichswerte:** 14 von 17 gleich, drei Tatooine-Strecken weichen gewollt ab (#33). Offen: Speicherbudget, Doku.

Gearbeitet wird in `/root/w80` auf beiden Render-Sandboxes, Quelle ist immer der Branch. Messskripte liegen auf der GPU-Sandbox in `/root/v80`, `/root/v81` und `/root/v82`.

Frühere Sitzungen: [Archiv bis 73](docs/verlauf/archiv/2027-01-01-aufgabenstand-sitzung-1-bis-73.md), [Archiv 74 bis 78](docs/verlauf/archiv/2027-01-01-aufgabenstand-sitzung-74-bis-78.md).

### NEXT STEP

Pflichtprüfungen auf dem Commit dieses Standes (`tools/harness/gates.sh`, CPU-Sandbox), Bilder von `canopy` bei 48 % und 55 % (GPU-Sandbox, `/root/bilder/falt85`), `scanOpen` auf `canopy` und `jungle`. Dann #50 und #60 beantworten. Danach 2S: Runden für `jungle`, `malastare`, `crystal`, `reef` brechen im Zeitlimit ab, Verdacht Speicher (5 GB auf „Extrem“, davon 0,6 bis 0,9 GB „Brücke“).

**Vor dem Übertragen auf eine Render-Sandbox:** erst `diff -rq` gegen den Commit. Dort lag am 26.12. nicht committete Arbeit, die ein `rsync --delete` fast gelöscht hätte.

**Teil 3 läuft zweimal, als späterer A/B-Vergleich des Auftraggebers.** Agent A: `arena-dev-Part3-A_CLAUDE_E3`. Agent B: `arena-dev-Part3-B_CLAUDE_7E` (beide am 28.12.2026 umbenannt). `arena-dev-Part2-A_CLAUDE_9D` ist ein anderer Lauf an Teil 2 und bleibt unberührt. Nicht mischen, dorthin nur Nachrichten in `STATE.PART3.md` pushen. Gemeinsamer Ausgangspunkt: `Claude_part3_base`. Vor jeder Sitzung beide Dateien lesen. Grenze und Regeln: [PART3.AGENT.HANDOFF.md](PART3.AGENT.HANDOFF.md). Vor jedem Commit `node tools/ci/bereiche.mjs teil2`.

#### Anfragen und Anweisungen

Laufen seit dem 29.12.2026 nur noch über [GitHub-Issues](https://github.com/Cr0nFixXx/podracer/issues), beim Auftraggeber wie bei den Agenten. Zu Beginn jeder Sitzung und vor jedem neuen Schritt die offenen Issues mit `AN: Agent 9E` und `AN: Alle` lesen. Jedes eigene Issue bekommt mindestens `VON: Agent 9E` und ein `AN: …`. Der Verlauf davor liegt im [Archiv](docs/verlauf/archiv/2026-12-30-anweisungen-vor-den-issues.md).

### LAST CHANGES

#### FILES

- `src/game/cliffFace.ts`, `tools/ci/pleats.ts` (neu): freie Felswände laufen nur einmal um einen Hügel, Reihen, Muster und Halden richten sich nach der Tiefe des Felses, Messung für Falten (2OB, #50).
- `src/game/Game.ts`: Spiegel-Shader werden nach der Bildkette vorbereitet, auch nach einer Änderung im Pausenmenü (#50).
- `src/game/render/tuning.ts` (`reach`, `tick`), `materials.ts`, `terrainMaterial.ts`, `pipeline.ts`, `sectorView.ts`, `tools/ci/unit.ts`: Feinstruktur und Kleinteile reichen so weit wie die LOD-Distanz, weicher Maßstabswechsel im Fels (2Q, #60).
- `tools/harness/runde.mjs`, `game.ts`: nennt das Bildziel später Shader, `scanOpen` sieht alle festen Felsen.
- `src/game/trackBuilder.ts`, `tools/ci/unit.ts`: Bande an zwei Einmündungen des Boonta-Kessels geschlossen (je 2 m), Test gegen Löcher in Banden auf allen Strecken.
- `docs/verlauf/2027-01-02-freies-land.md`, `docs/regeln/strecken.md`, `CONTEXT.md`: Bericht, Regeln zum offenen Land, Begriffe der neuen Welten (2OA, 2S).
- `src/game/cliffFace.ts`, `riverCourse.ts` (`flown`): Felswände, Halden, lose Felsflächen und auslaufende Wandenden lassen das Land frei, über dem Racer fliegen (2OA, #39).
- `src/game/riverCourse.ts` (`CALM`): keine Häuser auf den letzten 720 m vor einer Gabelung, damit kein Gegner seine Linie verlässt.
- `tools/harness/game.ts` (`scanOpen`), `tools/ci/unit.ts`: Messung und Test, ob gezeichneter Fels im befahrbaren Land steht.
- `src/game/riverCourse.ts` (`sheds`), `trackBuilder.ts` (`Obstacle.dress`), `src/game/breakage/`: zerstörbare Häuser, Gestelle und Fahnen auf offenem Land, Bruchstücke kennen den Boden neben der Straße (2OA, #39).
- `src/game/riverCourse.ts`, `borderRocks.ts`, `world.ts`, `tools/ci/unit.ts`: sichtbare, feste Felsgrenze um Lichtungen und Flüsse, Test mit Aufprall (2OA, #39).
- `src/game/bench.ts`, `tools/ci/unit.ts`: Der Messlauf nennt gefahrene Runden, Kilometer und Totalschäden (2S).
- `src/game/courses/moonPlan.ts`, `moonHall.ts`, `moonSkin.ts` (neu), `tunnelShell.ts` (neu, aus `world.ts`), `world.ts`: Räume, Seitenschiffe, kaltes Licht (2Q, #60).
- `src/game/prison.ts`: Hinweisschilder vor Gabelungen dürfen in breiten Hallen neben der Straße stehen.
- `src/game/trackDetail.ts`, `render/room.ts`, `portalLight.ts`, `terrain.ts`, `Game.ts`: mattrote Randlinie am Mond, Umgebungslicht so breit wie der Raum, Land unter den Hallen abgesenkt, das Auge hellt die Station nicht auf.
- `src/game/courses/moonSight.ts`, `src/game/render/blinds.ts` (beide neu), `herd.ts`, `courseView.ts`, `courses/moonHall.ts`: Sichtprüfung in den Hallen (2Q, #60).
- `src/game/render/setCull.ts` (neu), `courseView.ts`: Kopien entlang der Strecke in Feldern von 64 m, in allen Durchgängen und Schattenkarten.
- `src/game/courses/moonPlan.ts`, `moonHall.ts` (Sitzung 78): wo Hallen stehen, Zellentrakt, Erzwerk, Docks.
- `tools/ci/unit.ts`: drei Tests zu Hallen, Sicht und Feldern.
- `src/game/render/herd.ts`, `chain.ts`, `Game.ts`: Teile mit Rennuhr bleiben aus den Herden, Warmlauf für jede Materialart (#56).
- `tools/harness/runde.mjs`: `WHY=1` nennt je spätem Shader den Unterschied zu seinem Zwilling und wer seine Herde verlassen hat.
- `src/game/cliffFace.ts`, `cuts.ts`, `buildings/pieces.ts`: Eistürme und Schleusentor der Kristallwelt (2R).
- `tools/kitPack.mjs`, `kitAssets.mjs`, `build.mjs`, `src/game/kitPack.ts`, `kitFile.ts`, `kits.ts`, `rockParts.ts`: gepackte Bausätze (#65).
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

#### COMPLETED STEPS

- **2Q, 2QA, 2QB:** Gefängnismond, drei Viertel der Runde durch die Station. Beleg: Prüfläufe auf `c428d58d22cb73a30f2dc4a8f407d8f0a6e61765`, [Bericht](docs/verlauf/2027-01-01-station.md).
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
| 2027-01-02T16:27Z | 2OB | `THIS` | gates.sh (CPU-Sandbox) | PENDING | |
| 2027-01-02T16:25Z | 2OB | `THIS` | `WHY=1 runde.mjs canopy 14 webgpu extreme`, bis hinter das erste Wasser (GPU-Sandbox) | PASS | 0 Shader während der Fahrt, vorher 28 in einem Bild. Längstes Bild 133 statt 1.000 ms. |
| 2027-01-02T16:22Z | 2OB | `THIS` | `pleats.ts` vorher und nachher, fünf Strecken (CPU-Sandbox) | PASS | Falten `canopy` 46.329 auf 38.328, `jungle` 33.850 auf 26.411. Felsecken 28,1 auf 24,6 und 23,0 auf 20,1 Mio. Schlimmste Stelle (55 %, rechts, 6.829 m) ist weg. |
| 2027-01-02T16:14Z | 2OB | `09022707cddd92fd7f5bac0d854645c9f5e892d5` | `WHY=1 runde.mjs canopy 118 webgpu extreme` (GPU-Sandbox) | FAIL | 28 Shader in Sekunde 7,1, alle für das Spiegelbild der Pods. Gleiches Muster auf `frost` (21, Sekunde 58,6). |
| 2027-01-02T06:07Z | 2S | `09022707cddd92fd7f5bac0d854645c9f5e892d5` | gates.sh (CPU-Sandbox) | PENDING | |
| 2027-01-02T06:06Z | 2S | `09022707cddd92fd7f5bac0d854645c9f5e892d5` | ONLY= `borders: no side`, `alts:`, `rail`, `forks`, `open sections` | PASS | 34 Tests. Kein Streckenrand ist kürzer als 10 m offen, alle Gegner kommen ohne Wandkontakt durch die Einmündungen. |
| 2027-01-02T05:59Z | 2OA | `1e2c0219908c3f42c8d2d077b980a12bb58a7d36` | `seeds.sh 948e518 1e2c0219`: Gegnertempo mit je acht festen Startwerten, 110 s (CPU-Sandbox) | PASS | `jungle` 121,3 auf 120,9 m/s (−0,3 %), `canopy` 118,5 auf 117,1 m/s (−1,2 %), erlaubt 3 %. Der Gesamtlauf allein taugt dafür nicht: Unveränderte Strecken schwanken dort bis 6,3 %, weil alle einen Zufallsstrom teilen. |
| 2027-01-02T05:53Z | 2OA | `1e2c0219908c3f42c8d2d077b980a12bb58a7d36` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 524 Modultests, HTTP 200. |
| 2027-01-02T05:50Z | 2OA | `1e2c0219908c3f42c8d2d077b980a12bb58a7d36` | ONLY= `glades:`, `breakage:`, `alts:`, `canyons` | PASS | Fels im befahrbaren Land an 0 von 484 (`jungle`) und 0 von 361 Stellen (`canopy`), alle Gegner ohne Wandkontakt in die Nebenwege. |
| 2027-01-02T05:33Z | 2OA | `1e2c0219908c3f42c8d2d077b980a12bb58a7d36` | `scanOpen` in der laufenden Welt, `jungle`, Ultra (GPU-Sandbox), sechs Nahbilder | PASS | Lichtungen 47 auf 0 %, Ufer 23 auf 0 %. Häuser und Gestelle stehen frei. |
| 2027-01-02T05:17Z | 2OA | `ab3fc536b42f67bbe9ae2f754911e68cf6ddd6c1` | gates.sh auf der CPU-Sandbox | FAIL | „alts: a rival sent onto a Nebenstrecke …“: `jungle` Weg 2, von 138 auf 111 m/s, ein Wandkontakt. Ursache: Häuser voraus lösen das Ausweichen aus. |
| 2027-01-02T05:10Z | 2OA | `ab3fc536b42f67bbe9ae2f754911e68cf6ddd6c1` | ONLY= `breakage` und `glades:` | PASS | 10 Tests: Ein Racer durchschlägt Häuser, die Bretter bleiben auf dem offenen Land liegen. |
| 2027-01-02T05:08Z | 2OA | `9945fb72643563b453e6a5b52d18069d45189c0b` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 523 Modultests, HTTP 200. |
| 2027-01-02T04:57Z | 2OA | `9945fb72643563b453e6a5b52d18069d45189c0b` | ONLY= `glades:` und `open sections` | PASS | 30 und mehr Stellen je Strecke: Aufprall mit Schaden, kein Feld, Fels höchstens 2,5 m entfernt. |
| 2027-01-02T04:55Z | 2S | `948e518e851b121825a1aea25bf1eb66855db82d` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 522 Modultests, HTTP 200. |
| 2027-01-02T04:47Z | 2S | `948e518e851b121825a1aea25bf1eb66855db82d` | Streckenwerte gegen die Tabelle in PLAN.PART2.md | PASS | 14 von 17 gleich. Abweichend nur die Tunnel von `boonta`, `mosespa`, `dunepass` und die offenen Flächen der letzten beiden, Folge des gewünschten Umbaus (#33). |
| 2027-01-02T04:04Z | 2Q | `c428d58d22cb73a30f2dc4a8f407d8f0a6e61765` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 522 Modultests, HTTP 200. |
| 2027-01-02T04:14Z | 2Q | `c428d58d22cb73a30f2dc4a8f407d8f0a6e61765` | `mess3.sh`: Oovo-IV-Gefängnis, 20 s, „Hoch“, `f562377` und neu im Wechsel, je zwei Läufe (GPU-Sandbox) | PASS | 25,0 und 23,8 Bilder/s, vorher 26,1 und 23,6. 0 Meldungen, 0 späte Shader, gleicher Zielpunkt. |
| 2027-01-02T03:50Z | 2Q | `c428d58d22cb73a30f2dc4a8f407d8f0a6e61765` | Modultests `halls:`, `aisles:`, `Oovo IV:`, `lunar:`, `prison:`, `materials:`, `night materials` | PASS | 15 Tests, darunter der neue zu den Seitenschiffen. |
| 2027-01-02T03:25Z | 2Q | `f562377` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 521 Modultests, HTTP 200. |
| 2027-01-01T20:04Z | 2Q | `f562377` | `wechsel.sh`: Oovo-IV-Gefängnis, 20 s, „Hoch“, 1080p, alt und neu im Wechsel (GPU-Sandbox) | PASS | 26,0 Bilder/s mit Hallen, 30,5 ohne, 18,7 in `b816fe1`. 0 Meldungen, 0 späte Shader. |
| 2027-01-01T18:06Z | 2Q | `b816fe1` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 519 Modultests, HTTP 200. |
| 2027-01-01T07:36Z | #56 | `THIS` | `WHY=1 runde.mjs crystal 20 webgpu high` (GPU-Sandbox) | PASS | 261 Pipelines, 0 während der Fahrt (vorher 13). |
| 2027-01-01T07:20Z | #56 | `6533661` | `WHY=1 runde.mjs prism`, `reef` (GPU-Sandbox) | PASS | Je 0 während der Fahrt (`prism` vorher 7). |
| 2027-01-01T07:07Z | #65 | `d3ebe97` | gates.sh auf der CPU-Sandbox | PASS | Alle fünf Exit 0, 518 Modultests, HTTP 200. `dist/` 98 statt rund 170 MiB. |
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

## PROBLEMS/LIMITS

- **Arbeit auf den Render-Sandboxes sofort sichern (02.01.2027):** Sitzung 80 endete mit 12 geänderten Dateien, die nur in `/root/w80` der GPU-Sandbox lagen. Vor jedem Renderlauf erst in den Branch, auch als Zwischenstand.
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

- **`THIS`:** 2OB, 2Q: Felswände laufen nur einmal um einen Hügel, Spiegel ohne späte Shader, Feinstruktur folgt der LOD-Distanz.
- **`09022707cddd92fd7f5bac0d854645c9f5e892d5`:** 2S: Löcher in zwei Banden des Boonta-Kessels geschlossen.
- **`628d83c0f6b85d74f61bdf74b3b206103a1ad875`:** 2OA: Bericht zum freien Land, Regeln und Begriffe der umgebauten Welten.
- **`1e2c0219908c3f42c8d2d077b980a12bb58a7d36`:** 2OA: Kein Fels mehr im befahrbaren Land, keine Häuser vor Gabelungen (Issue #39).
- **`ab3fc536b42f67bbe9ae2f754911e68cf6ddd6c1`:** 2OA: Zerstörbare Häuser, Gestelle und Fahnen in den Lichtungen (Issue #39, Zwischenstand).
- **`9945fb72643563b453e6a5b52d18069d45189c0b`:** 2OA: Felsgrenze statt unsichtbarem Feld an Lichtungen und Flüssen (Issue #39, Zwischenstand).
- **`948e518e851b121825a1aea25bf1eb66855db82d`:** 2S: Messlauf nennt den gefahrenen Weg, Stationsbericht mit Vergleichsbild.
- **`c428d58d22cb73a30f2dc4a8f407d8f0a6e61765`:** 2Q: Station düsterer, Hallen öffnen sich zu Schächten, Tunnel mit Seitenschiffen (Issue #60).
- **`f562377`:** 2Q: Sichtprüfung in den Hallen, Kopien in Feldern, schlanke Bolzen.
- **`b816fe1`, `02e3e4d`, `01d26b9`:** 2Q, 2S: Sitzung 78, Hallen der Station, Malastare und Mustafar als eigene Schluchten.
- **`39eec52`:** 2R, 2S: Arbeit der Sitzung 77 gesichert.
- **`c77d744`:** Warmlauf zeigt jeden Gegner ganz, keine Shader mehr im Rennen (Issue #56), Regeln dazu.
- **`7de2133`:** 2R, 2RA, 2RB: Bericht und Belegbilder zur Kristallwelt.
- **`6533661`:** 2R: Eistürme und Schleusentor, keine Shader mehr während der Fahrt (Issue #56), WebGL2-Prüfskripte entfernt (Issue #63).
- **`d3ebe97`:** Bausätze im Bau gepackt (Issue #65), Fahrwerkzeug nennt den Grund später Shader (Issue #56).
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

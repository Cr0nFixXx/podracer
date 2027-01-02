# Grafik und Rendering

Stand 26.12.2026, neu gefasst mit Schritt 1P. [Gestaltung](../../DESIGN.md) · [Umwelt und Licht](umwelt.md) · [Prüfaufbau](tests.md) · [archivierte Shader- und Messnotizen](../verlauf/archiv/handbuch/regeln/grafik.md)

## Vier Regeln zuerst

1. **Höchstens 16 Texturen je Shader-Stufe.** WebGPU zeichnet ein Material darüber nicht, ohne Meldung im Spiel. `npm run check` zählt jede Welt.
2. **In Farbe, Rauheit, Verdeckung und Normale nie `normalWorld` oder `normalView` lesen**, sondern `normalWorldGeometry`. Three.js vergibt sonst Namen doppelt und WebGPU verwirft den Shader.
3. **Nur WebGPU** ([Entscheidung 0005](../adr/0005-nur-webgpu.md)). Jeder Renderer entsteht über `openRenderer` in [gpu.ts](../../src/game/render/gpu.ts), nie mit `new WebGPURenderer`. Compute-Shader und Speicherpuffer sind überall erlaubt. Mehr als 16 Texturen je Shader-Stufe nur hinter `roomFor(n)` und mit einem Weg für Karten mit 16. **Sampler bleiben auf jeder Karte bei 16**: Karten mit gleicher Filterung in ein Array legen oder mit `textureLoad` lesen.
4. **Eine Änderung gilt erst mit Bild.** Tests schreiben Shader, übersetzen sie aber nicht. Bildproben laufen auf der [GPU-Sandbox](tests.md).

## Ablauf eines Bilds

Three.js r188, Renderer und Node-Materialien aus `three/webgpu`, Shaderbausteine aus `three/tsl`. `createPost` in [pipeline.ts](../../src/game/render/pipeline.ts) baut die Kette:

| Reihenfolge | Aufgabe | Datei |
|---:|---|---|
| 1 | Sonnenschatten: drei Kästen um den Pod (9, 60, 700 m) als Lagen **einer** Textur | [cascades.ts](../../src/game/render/cascades.ts) |
| 2 | Vorpass: Tiefe, zwei Normalen, Material, Bewegung. Entfällt auf Stufen, die ihn nicht brauchen (`needsPrepass`) | [prepass.ts](../../src/game/render/prepass.ts) |
| 3 | Verdeckung, Kontaktschatten, Farbstreuung in einer Textur | [shadows.ts](../../src/game/render/shadows.ts), [groundPack.ts](../../src/game/render/groundPack.ts) |
| 4 | Spiegelstrahlen im Bildraum, im Tunnel der Raum statt des Himmels | [mirror.ts](../../src/game/render/mirror.ts), [room.ts](../../src/game/render/room.ts) |
| 5 | Beleuchtetes Hauptbild. Punkt 3 und 4 wirken **in** der Beleuchtung über `pass.contextNode` | [pipeline.ts](../../src/game/render/pipeline.ts) |
| 6 | Licht in der Luft: Dunst, Nebelkörper, Lampen, Blitze | [airVolume.ts](../../src/game/render/airVolume.ts), [localFog.ts](../../src/game/render/localFog.ts) |
| 7 | TRAA, Bewegungs- und Tiefenunschärfe | [lensBlur.ts](../../src/game/render/lensBlur.ts) |
| 8 | Belichtung, Bloom, Linse, Farbe der Welt, Tonkurve, Nachschärfen | [exposure.ts](../../src/game/render/exposure.ts), [grade.ts](../../src/game/render/grade.ts), [look.ts](../../src/game/render/look.ts) |

`gfx.engine: 'classic'` wählt die alte Kette ([post.ts](../../src/game/post.ts)). Sie ist eingefroren und nur noch zum Vergleich da. Neue Profile starten mit `next`. Der Wechsel wirkt im nächsten Rennen, ein laufendes behält seine Kette (`liveGfx`). `grade.ts` und `volumetrics.ts` benutzen beide.

**Regeln der Kette**

- Puffer für das beleuchtete Bild als einfache Textur binden, nicht als `rtt()`. Ein Node mit eigenem Durchgang wird mit jedem Material neu übersetzt.
- Verdeckung trifft nur das Umgebungslicht. Unbeleuchtete Materialien sind ausgenommen, Three.js dunkelt sonst ihre ganze Farbe ab.
- Der Vorpass nimmt durchscheinende Bodenränder (`userData.ground`) als festen Boden auf. Alles andere Durchscheinende fehlt dort.
- Ein Material mit `positionNode` wird starr mit seinem Objekt bewegt. Netze, die der Kamera in Schritten folgen, brauchen `userData.world = true`.
- Ein Kamerasprung über 25 m oder 35° verwirft den Verlauf von TRAA. `post.cut()` erzwingt es.
- **Dynamische Auflösung (4E, 01.01.2027):** Bei voller Größe glättet TRAA, darunter rechnet TAAU hoch. Jeder Durchgang **davor** holt seine Größe aus `renderer.getDrawingBufferSize`, sonst bleibt er groß, während das übrige Bild schrumpft. Was der Regler im Lauf ändert, ist ein Wert für die Karte (`uniform`), nie eine Zahl im Shader. Er greift nur ein, wenn die Karte bremst, und jede kleinere Größe muss sich im direkten Wechsel beweisen (`dynRes.ts`). Nie vorher gegen nachher vergleichen: Nach dem Start sinkt die Last von selbst.
- **Nach dem Rennen loslassen (4D, 01.01.2027):** Three.js merkt sich an rund 15 Stellen das zuletzt Gezeichnete. Was ein Rennen gebaut hat, darf nach `Game.dispose` nur noch über die Szene erreichbar sein, die dann zerfällt (`render/letGo.ts`). Eigene Ablagen auf Modulebene höchstens für zwei Welten, je Welt getrennt (`kits.ts`, `textures.ts`, `rockKit.ts`). Prüfen mit `tools/harness/wechsel.mjs` und `halter.mjs`.
- Matrizen der Szene entstehen einmal je Bild (`onePicture` in [chain.ts](../../src/game/render/chain.ts)). Puffer mit `DynamicDrawUsage` nur mit Änderungsbereich hochladen, Three.js r188 schickt sie sonst je Durchgang vollständig.
- `screenUV` beginnt oben links. `smoothstep` nur mit aufsteigenden Grenzen. Keine automatischen Ableitungen in Shader-Zweigen, die nicht alle Bildpunkte durchlaufen.

## Licht, Himmel, Luft

- **Himmel** ([skies.ts](../../src/game/skies.ts), [skyPhotos.ts](../../src/game/render/skyPhotos.ts)): Fotos je Welt, Stunde und Wetter. Neue in `tools/photos/sky.mjs` eintragen und dort backen, das Werkzeug misst Sonnenstand, Mittelwert und Wolkigkeit. Kein Material hält eine eigene Kopie der Umgebung.
- **Belichtung:** `theme.exposure` setzt die Stunde, der Messpunkt den Ort. Helligkeitsfehler zuerst messen (`await __podracer.post.exposure.read()`), nicht am Theme drehen.
- **Luft** bringt Licht, der Nebelknoten in `atmosphere.ts` nimmt Sicht. Beide zusammen abstimmen. Dunst bleibt dunkler als der Himmel dahinter (`HAZE_LEVEL`), sonst verschwinden Bergkanten. Keine Textur in den Nebelknoten binden.
- **Farbe:** Korrekturen je Welt klein halten, das Licht kommt vom Himmel. Mittelgrau liegt bei AgX, ACES und Neutral gleich hell.
- **Schattenlampen:** Jede Lampe mit Schatten kostet jedes beleuchtete Material eine Textur. Es gibt zwei ([raceLights.ts](../../src/game/raceLights.ts)), am Tag werfen sie keinen Schatten.
- **Kamera** ([cameraFeel.ts](../../src/game/cameraFeel.ts)): keine Zufallszahl je Bild. Im Cockpit nur drehen, nie verschieben, sonst springen die Kabel.

## Material und Texturen

- **Kern** ([surface.ts](../../src/game/render/surface.ts)): Relief mit Selbstschatten bis 25 m, ruhiger Glanz, Verdeckung in Vertiefungen, Laufspuren, Nässe. Höhenkanäle über `heightSpan` spreizen, viele Sätze nutzen nur ein Sechstel des Bereichs. Neue Untergründe in `groundOptions.ts` anlegen, dann prüft `shaderlimits.ts` sie mit.
- **Neue Karten** als Ebene in ein vorhandenes Array legen (`stackSets` in `textures.ts`). Das Gelände bindet im teuersten Fall 13 von 16.
- **Zwei Güteklassen:** Basis 1024² als AVIF im Bündel, HQ 2048² in `public/hq` (8,7 von 12 MB). [pbrTex.ts](../../src/game/pbrTex.ts) fragt HQ nur über einen Webserver ab, sonst gilt die Basis. Neue Sätze mit `tools/photos/pbr.mjs`.
- `texCore.ts` bleibt frei von Three.js und DOM. Bei geänderter Synthese auch die Kennung in [texStore.ts](../../src/game/texStore.ts) erhöhen. Ungültige Einträge verwerfen, ohne den Start zu verhindern.
- Farb- und Datenkarten unterscheiden. Höhe und Normale zusammen entwickeln. Beim Übergang von Fahrbahn zu Gelände denselben Verlauf verwenden.
- Gewachsener Fels, gemauerte Wand und Höhleninneres sind verschiedene Oberflächen. Die Legierung eines Pod-Teils muss nach dem Abreißen noch bestimmbar sein.
- **Spiegelungen** enden bei Rauheit 0,56. Werte szenenweiter Nodes (`scene.environmentNode`) mit `setGroup(renderGroup)` anlegen. Prüfen: `node tools/harness/spiegel.mjs`.

## Partikel, Abgas, Wasser

- [cloudLight.ts](../../src/game/render/cloudLight.ts) multipliziert die Farbe eines Emitters mit dem Licht am Ort, in offener Sonne rund 1. Emitterfarben nicht zusätzlich abdunkeln.
- [dustField.ts](../../src/game/render/dustField.ts) speichert nur die **Abweichung** von der Bahnformel in `Pool`. Beide zusammen ändern, ebenso `podPush` und seinen Shader.
- Hitzeflimmern hat zehn Segmente: sechs eigene Auslässe, zwei Bänke je Gegner für zwei Gegner. Am Austritt verankern, nach Tiefe begrenzen, Unbenutztes abschalten.
- Emitter entlang der zurückgelegten Strecke verteilen, damit bei langsamen Bildern keine Klumpen entstehen. Über Flüssigkeit Sprühwasser statt Staub.
- `LakeMirror` arbeitet nur mit SSR und positivem Shaderdetail. Wellen beeinflussen Normale und Glanz, nicht die Fahrphysik. [Oberflächenregeln](strecken.md)

## Ansichten und Splitscreen

1. [Game.ts](../../src/game/Game.ts) simuliert einmal und zeichnet jede [PlayerView](../../src/game/playerView.ts) getrennt. Ein Renderer, eine Szene, je Ansicht ein `CanvasTarget` mit eigener Kamera, Kette und HUD. Geometrie nicht doppelt aufbauen.
2. Das Ziel vor Größenänderung und Zeichnen aktivieren. `viewRects` teilt ganze Pixel ohne Lücke, `viewFov` erhält den horizontalen Bildwinkel.
3. Himmel, Schattenbereich, lokale Lichter, Wetterausschnitt, LOD und Partikel je Kamera aktualisieren. Keine Sichtbarkeitsentscheidung der ersten Ansicht in die zweite übernehmen. `splitGfx` schaltet `csm` und `surfaceSim` ab, ohne das Profil zu ändern.
4. Je Ansicht mit den echten Zielen aufwärmen, samt Schatten, Partikeln, Spiegelungen und beiden Gegner-Detailstufen.

## Sichtbarkeit und Budgets

`sectorView` gruppiert räumlich zusammengehörende Inhalte. [CoursePipeline und RidgeMask](../../src/game/courseView.ts) begrenzen Indexbereiche nur im passenden Kameradurchlauf. Spiegel, Schatten und bewegte Objekte brauchen ihre eigene Sicht. Im Zweifel zeichnen. Bei Vergleichen Auflösung, Stufe, Kamera, Feld und Aufwärmzustand gleich halten. [Pod-Grenzen](pods.md) · [Ultra-Ziel](../adr/0002-ultra-targets-a-gaming-pc.md)

### Was ein Bild kosten darf (30.12.2026, 4BA und 4BB)

1. **Globale Werte aus [shared.ts](../../src/game/render/shared.ts):** `uniform` und `uniformArray` nie direkt aus `three/tsl` nehmen, sonst liegt der Wert im Puffer jedes Objekts. Ein Wert je Objekt kommt über `onObjectUpdate`, nie über `onBeforeRender`.
2. **Felder mit `frustumCulled = false` brauchen drei Listen:** Bild, nahe Schatten, ferne Schatten ([sight.ts](../../src/game/sight.ts)). Eine einzige Liste geht vollständig in alle Schattenkarten. Muster: `RockField.sift`, `Stand.sift`. Aufgerufen wird `world.look` direkt vor dem Zeichnen, je Ansicht.
3. **Nur Schatten:** Ebenen `CAST_NEAR`, `CAST_FAR` und für Lampen `CAST_POD`. Eine neue Schattenlampe bekommt ihre Ebenen über `shadowLamps` von selbst.
4. **[quickDraw.ts](../../src/game/render/quickDraw.ts) hängt an Three.js r188** und schaltet sich bei jeder anderen Revision ab. Beim Aktualisieren `_renderObjectDirect` neu vergleichen. Zum Gegenprüfen `__LONG_DRAW = true` setzen: Das Bild muss gleich bleiben. (31.12.2026) Wer dort etwas abkürzt, prüft alle 17 Strecken auf Meldungen der Karte: Flächen über den ganzen Bildschirm ruhen und tauschen trotzdem jedes Bild ihre Textur.
5. **Zeit im Prüfstand messen:** je Bild auf `requestAnimationFrame` warten. Schneller hintereinander zeichnet Three.js den Durchgang nicht noch einmal, die Zahl sieht dann viel zu gut aus. Maßgeblich ist der Messlauf (`tools/harness/runde.mjs`).
6. **Bilder alt gegen neu vergleichen:** Neue Objekte verschieben die Zufallsfolge, am Start stehen dann andere Gegner. Ansichten `chase_…` und `kurve` nehmen. Wolkenschatten hängen an der Shaderzeit: für einen genauen Vergleich `nodeFrame.time` festhalten.
7. **Verdecktes liegt auf der Ebene `UNSEEN`** ([behind.ts](../../src/game/render/behind.ts)). Jede neue Schattenkamera muss sie einschalten, sonst verlieren verdeckte Bauten ihren Schatten. Wer seine Eckpunkte im Shader aus den eigenen Grenzen hinausbewegt, setzt `frustumCulled = false`.
8. **Die kleine Schattenkarte enthält nur den eigenen Racer**, in der 120-m-Karte fehlt er. `sunShadow.own` muss auf das gezeichnete Modell zeigen.
9. **Schatten in der Prüfseite abschalten:** vor jedem Bild `sunShadow.update` aufrufen, sonst bleibt die alte Karte stehen und die Probe zeigt nichts.
10. **Ein Netz über die ganze Strecke** mit mehr als 260.000 Dreiecken zerlegt [pieces.ts](../../src/game/render/pieces.ts) beim Weltbau. Wird es zur Laufzeit ein- und ausgeschaltet, gilt das nur für das erste Stück.
11. **Ruhende Teile eines Bauwerks mit `gather` zusammenfassen** ([pieces.ts](../../src/game/render/pieces.ts), 31.12.2026), nie jedes Teil als eigenes Netz in die Szene hängen. Nur für Teile, die sich nie bewegen und nie ausgeblendet werden.

## Stufen und Regler

Werte aus [PRESETS](../../src/game/settings.ts). Neue Profile starten mit **Hoch**.

| Stufe | Skalierung | Texturen | Glättung | Spiegelung | Verdeckung | Volumetrie | `surfaceSim` | Schatten |
|---|---:|---:|---|---|---|---:|---:|---:|
| Niedrig | 0,75 | 512 | aus | aus | aus | 0 | 0 | 0 |
| Mittel | 1 | 1024 | FXAA | aus | aus | 1 | 0 | 1 |
| Hoch | 1 | 1024 | TRAA | Fein | Kontaktschatten | 2 | 1 | 2 |
| Ultra | 1,5 | 2048 | TRAA | Voll | GTAO | 3 | 2 | 3 |
| Extrem | 1,5 | 2048 | TRAA | Voll | SSGI | 3 | 2 | 3 |

`aa: 'smaa'` bedeutet in der neuen Kette TRAA. „Niedrig“ und „Mittel“ nicht verteuern, sie zeichnen die Szene nur einmal.

Ein neuer Regler braucht fünf Stellen: Feld und Stufen in `settings.ts`, `sanitizeGfx`, Sofortwirkung in `Game.LIVE_GFX` (dazu `POST_KEYS`, wenn die Kette neu entsteht), Bedienelement in [GfxPanels.tsx](../../src/ui/GfxPanels.tsx), Wirkungsnachweis im Bild. Werte für laufende Shader liegen als Uniform in [tuning.ts](../../src/game/render/tuning.ts), 1 heißt „wie entworfen“. Menü prüfen: `node tools/harness/menue.mjs <Ordner> next`.

Neu aufgebaut wird das Rennen bei Renderer, Texturauflösung, Geometrie, Detaildichte, Tessellation, Shaderdetails, Parallax, Bump, Kaskaden, dynamischen Oberflächen und SSR.

## Fels in der Ferne (29.12.2026, 2LZC)

- **Fels nie in fester Größe auf Berge legen.** Ab etwa 40 m bleibt nur der Mittelwert des Fotos. [crag.ts](../../src/game/render/crag.ts) lässt das Bild mit der Entfernung wachsen, die Welten stehen in `CRAGGY` (`world.ts`).
- **Mit Gradienten lesen** (`.grad`): Die Größe springt von Pixel zu Pixel, sonst entstehen Nähte an den Oktavgrenzen.
- **Schnee und Moos nach dem Relief setzen** (`crag().up`, `h`), nicht nach Rauschen. Rauschflecken lesen sich aus der Ferne als Unschärfe.

## Laden (30.12.2026, 4CB)

- **Reihenfolge beim Aufwärmen** (02.01.2027, 4CK): erst die Bildkette (`post.warmup`), dann der Seespiegel (`mirror.warmup`). Vor dem ersten Bild haben die Pods noch andere Shader. Prüfen mit `tools/harness/spaet.js`, Soll ist 0.
- **Was nur von der Strecke abhängt, gehört in den Worker** ([landWork.ts](../../src/game/landWork.ts)): Er baut Strecke und Land aus dem Namen nach. Das Modul darf weder Bausätze noch Bilder importieren, sonst wächst der Worker von 2 auf 70 MB.
- **Zwei Aufträge** (31.12.2026): `orderLand` für den Fels neben der Strecke, `orderGround` für das Gelände selbst. Den Fels teilen sich bis zu vier Worker (4CF): Jedes Wandstück hat eine Nummer, `dealWalls` verteilt sie, `joinWalls` bringt sie zurück in die Reihenfolge. **Was ein Wandstück baut, darf nichts von einem anderen wissen,** gemeinsame Vorarbeit gehört vor die Schleife über die Stücke. Beide Aufträge zugleich nur ab drei Fels-Workern (`groundBeside`), sonst wird der Fels langsamer, und auf ihn wartet die Seite. `?landcheck` vergleicht beide mit der Seite, in der Konsole muss „gleich“ stehen.
- **Der Auftrag muss zur Bestellung passen.** `orderLand` in `Game.ts` und `addLandRim` in `world.ts` bilden denselben Schlüssel (Strecke, Geometrie, Details, Weite, eigenes Wandmaterial). Weicht er ab, baut die Seite den Fels noch einmal selbst, ohne Meldung. Prüfen: `landMs` in der Ladezeile muss größer als −1 sein.
- **Ganzzahliges Rauschen über `lattice()`** ([lattice.ts](../../src/game/lattice.ts)), nie wieder `Math.sin` je Gitterpunkt.
- **Neue Texturarten zeilenweise unabhängig halten:** `textureRows` rechnet jede Zeile für sich, große Texturen teilen sich mehrere Worker. Was Nachbarpunkte braucht, gehört in `finishTexture`.
- **Jeder neue Durchgang über die Szene gehört in `warmChain`** ([chain.ts](../../src/game/render/chain.ts)), sonst baut er seine Shader am Stück im ersten Bild (31.12.2026).
- **Eigene Shaderknoten fragen die Geometrie nur über `builder.geometry.getAttribute`, `hasAttribute` oder `builder.hasGeometryAttribute`.** Darüber entscheidet [shareText.ts](../../src/game/render/shareText.ts), welche Netze sich einen Shadertext teilen (31.12.2026).
- **Was ein Rennen an der Strecke dauerhaft ändert, braucht einen Rückweg** (31.12.2026): Daten in `keepCourse` ([again.ts](../../src/game/again.ts)), Gezeichnetes in `World.restart`. Sonst startet das nächste Rennen mit dem Schaden des letzten. Was nur von der Uhr abhängt, braucht nichts. Prüfen: Modultest `next race`, Knopf im Spiel mit `tools/harness/neustart.mjs`.
- **Marken des Ladebalkens sind Zeiten** ([loadShare.ts](../../src/game/loadShare.ts)). Ändert sich eine Ladestufe deutlich, neu messen: `window.loadSteps` in der Prüfseite (31.12.2026).
- **Gegner beim Aufwärmen mit allen Teilen zeigen** ([everyKind.ts](../../src/game/render/everyKind.ts)), alles andere mit einem Objekt je Art.

- **Wer Dreiecke eines Netzes umstellt oder teilt, muss `trackTiles` mitführen** (31.12.2026, 4BC). `courseView.ts` lässt Streifen nach ihrer Lage im Index weg. Nach einem Umbau `cut` setzen, sonst fehlen je nach Blickrichtung ganze Flächen.
- **Löcher im Bild sucht man mit Blick zur Seite** (31.12.2026, 4BC): `p<Sample>_0_6_24_0_±70_24` an elf Stellen je Strecke. Werkzeuge, die nur das Netz prüfen, finden Fehler beim Zeichnen nicht.

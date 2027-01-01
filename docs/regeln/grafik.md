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

## Kein Shader während der Fahrt

Ein Shader, der erst im Rennen entsteht, hält das Bild 100 bis 230 ms an (Issue #56). Nach jedem neuen Material oder beweglichen Teil prüfen:

```sh
npm run build && WHY=1 LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw node tools/harness/runde.mjs <strecke> 20 webgpu high
```

Die Ausgabe nennt jedes Objekt, für das ein Shader gebaut wurde. Ziel: „davon 0 während der Fahrt gebaut“.

- `showEveryKind` ([chain.ts](../../src/game/render/chain.ts)) zeigt dem Warmlauf je Materialart einen Vertreter, auch verborgene und leere Vorräte (`count` 0). Gegner zeigt er ganz: Ihre `userData` ändern den Shader.
- Was nach der Rennuhr läuft, muss in `setPieces.update(t, rt, …)` allein aus `rt` folgen. `gatherHerds` lässt diese Uhr beim Laden probeweise laufen und hält bewegte Teile aus den Herden.
- Teile, die erst im Rennen **erzeugt** werden, sieht der Warmlauf nicht. Beim Laden anlegen und verbergen.

## Sichtbarkeit und Budgets

**Was Wände verdecken** ([blinds.ts](../../src/game/render/blinds.ts), seit 01.01.2027): Wer die Wände einer Strecke kennt, trägt sich in `blinds.now` ein und sagt, was von einer Kamera aus dahinter liegt. Gefragt werden die Herden und die Zeichenliste. Bisher nur die Stationshallen ([moonSight.ts](../../src/game/courses/moonSight.ts)). Regeln dafür:

- Im Zweifel zeichnen. Der Modultest „halls: nothing in plain view is left out“ vergleicht mit geraden Sichtlinien.
- Ein Teil sagt mit `userData.hall`, wo es steht: `n + 1` in Halle n, `-2 - n` Außenhaut von Halle n, `-1` immer draußen, ohne Angabe überall.
- Vergleich im Bild: `userData.sight.off = true` an der Gruppe `Stationshallen` schaltet die Prüfung ab. Lampen flackern und blühen, deshalb immer auch zweimal dasselbe Bild vergleichen.

**Kopien entlang der Strecke** ([setCull.ts](../../src/game/render/setCull.ts)): Eine stehende InstancedMesh wird in Feldern von 64 m geprüft, in jedem Durchgang und jeder Schattenkarte. Wer seine Kopien im Shader bewegt, zeichnet die Kugel (`boundingSphere`) von Hand größer, dann bleibt die Gruppe ungeprüft.

**Kleinteile:** `cyl` auf der Drehbank kostet auch mit sechs Ecken 208 Dreiecke. Für Bolzen, Nieten und Köpfe unter 20 cm `box` (44) oder `extrude` (68) nehmen.

`sectorView` gruppiert räumlich zusammengehörende Inhalte. [CoursePipeline und RidgeMask](../../src/game/courseView.ts) begrenzen Indexbereiche nur im passenden Kameradurchlauf. Spiegel, Schatten und bewegte Objekte brauchen ihre eigene Sicht. Im Zweifel zeichnen. Bei Vergleichen Auflösung, Stufe, Kamera, Feld und Aufwärmzustand gleich halten. [Pod-Grenzen](pods.md) · [Ultra-Ziel](../adr/0002-ultra-targets-a-gaming-pc.md)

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

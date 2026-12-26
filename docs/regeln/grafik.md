# Grafik und Rendering

Stand 23.12.2026. [Gestaltung](../../DESIGN.md) · [Umwelt und Licht](umwelt.md) · [Prüfaufbau](tests.md) · [archivierte Shader- und Messnotizen](../verlauf/archiv/handbuch/regeln/grafik.md)

## Renderer und Ansichten

Die Laufzeit verwendet Three.js r188. Renderer und Node-Materialien aus `three/webgpu`, Shaderbausteine aus `three/tsl`. WebGPU und der WebGL2-Fallback müssen für Einzel- und Online-Rennen funktionieren. Die reine Node-Simulation darf keinen Browserkontext benötigen. Bei Grafikänderungen auf beiden Backends den tatsächlich gemeldeten Renderer und die Konsole prüfen.

1. [Game.ts](../../src/game/Game.ts) simuliert einmal und zeichnet jede sichtbare [PlayerView](../../src/game/playerView.ts) getrennt. `withView` bindet die aktuelle Ansicht. Im Splitscreen ein Renderer, eine Szene und je Ansicht ein `CanvasTarget` mit eigener Kamera, Effektkette und HUD. Geometrie nicht doppelt aufbauen.
2. Das Ziel vor Größenänderung, Vorbereitung und Zeichnen aktivieren. `viewRects` teilt ganze Pixel ohne Lücke, `viewFov` erhält bei breiten Ausschnitten den horizontalen Bildwinkel. Partikelgröße von der aktiven Höhe in Gerätepixeln ableiten. Danach das Ziel der ersten Ansicht wiederherstellen.
3. Kameragebundene Zustände vor jeder Zeichnung aktualisieren: Himmel, Schattenbereich, lokale Lichter, Wetterausschnitt, LOD, Partikel und Cockpitsicht. Keine Sichtbarkeitsentscheidung der ersten Kamera in die zweite übernehmen. Bei `splitGfx` bleiben `csm` und `surfaceSim` aus, ohne das gespeicherte Profil zu ändern.
4. Aufwärmen je Ansicht mit den tatsächlich verwendeten Zielen, Schatten, Partikeln, Spiegelungen und beiden Gegner-Detailstufen. `PostFX.warmup` zeichnet vier Bilder, damit auch verschachtelte Pässe ihre Pipelines aufbauen. Diese Durchläufe sind keine Messung der Bildrate.

## Zwei Ketten: `classic` und `next` (24.12.2026)

`gfx.engine` wählt die Kette, `createPost` in [pipeline.ts](../../src/game/render/pipeline.ts) baut sie. Beide erfüllen `PostChain` aus [chain.ts](../../src/game/render/chain.ts). Der Wechsel wirkt erst im nächsten Rennen, weil die Szene für die Ziele einer Kette übersetzt wird. Ein laufendes Rennen behält seine Kette, dafür sorgt `liveGfx` in `settings.ts` (25.12.2026).

- **`classic`** ([post.ts](../../src/game/post.ts)) ist eingefroren und dient als Vergleich. Die Spiegelung nutzt die r187-Fassung `ssr187.js`. Entfällt mit Schritt 1P.
- **`next`** zeichnet zuerst den Vorpass ([prepass.ts](../../src/game/render/prepass.ts)): Tiefe, zwei Normalen, Material, Bewegung. Danach das beleuchtete Bild.
- **Verdeckung und Kontaktschatten** ([shadows.ts](../../src/game/render/shadows.ts), 1D) entstehen dazwischen und gehen über `pass.contextNode` in die Beleuchtung. Verdeckung trifft nur das Umgebungslicht. Unbeleuchtete Materialien (`MeshBasicNodeMaterial`, etwa die Bergkulisse) sind ausgenommen, weil three sie sonst auf die ganze Farbe multipliziert.
- **Puffer für das beleuchtete Bild als einfache Textur binden**, nicht als `rtt()`. Ein Node mit eigenem Durchgang wird mit jedem neu gebauten Material erneut übersetzt.
- **Sonnenschatten** ([cascades.ts](../../src/game/render/cascades.ts), 1E): drei Kästen um den Pod (9, 60, 700 m Halbmaß) als drei Lagen **einer** Textur. Einzelne Karten brachten das Gelände auf 16 von 16 Texturen. Splitscreen behält die Einzelkarte aus `sunShadow.ts`.
- **Himmel** ([skies.ts](../../src/game/skies.ts), [skyPhotos.ts](../../src/game/render/skyPhotos.ts), 1F): Fotos je Welt, Stunde und Wetter. Neue Himmel in `tools/photos/sky.mjs` eintragen und dort backen, nicht von Hand ablegen: Das Werkzeug misst Sonnenstand, Mittelwert und Wolkigkeit, die Tests vergleichen sie. Die Lichthöhe eines Zustands kommt aus dem Foto, `sunElev` der Welt gilt nur ohne sichtbare Sonne und in `classic`.
- **Spiegelungen** werden bei wechselndem Himmel in dieselbe Karte neu gebacken (höchstens alle 0,5 s). Kein Material darf eine eigene Kopie der Umgebung halten.
- **Belichtung** ([exposure.ts](../../src/game/render/exposure.ts), 1F): `theme.exposure` setzt die Stunde, der Messpunkt nur den Ort. Helligkeitsfehler zuerst dort messen (`await __podracer.post.exposure.read()`), nicht am Theme drehen.
- **Luft** ([airVolume.ts](../../src/game/render/airVolume.ts), 1G): bringt Licht, der Nebelknoten in `atmosphere.ts` nimmt Sicht. Beides zusammen abstimmen. Dunst muss dunkler bleiben als der Himmel dahinter (`HAZE_LEVEL`), sonst verschwinden Bergkanten unter der Sonne. Keine Textur in den Nebelknoten binden.
- **Unschärfe** ([lensBlur.ts](../../src/game/render/lensBlur.ts), 1M) und **Tonkurve** ([look.ts](../../src/game/render/look.ts), 1N) laufen nach TRAA. Farbkorrekturen je Welt klein halten, das Licht kommt vom Himmel. Mittelgrau liegt bei allen drei Kurven gleich hell.
- **Kamera** ([cameraFeel.ts](../../src/game/cameraFeel.ts), 1M): keine Zufallszahl je Bild. Im Cockpit nur drehen, nie verschieben, sonst springen die Kabel.
- Linse und Farbe (`grade.ts`), Spiegelungen (`reflections.ts`) und Licht in der Luft (`volumetrics.ts`) benutzen beide. Eine Änderung dort ändert auch `classic`.
- **Bewegungsvektoren:** Ein Material mit `positionNode` wird starr mit seinem Objekt geführt. Netze, die der Kamera in Schritten folgen, brauchen `userData.world = true`.
- **TRAA** läuft dort, wo `classic` SMAA rechnet (`aa: 'smaa'`). Ein Kamerasprung über 25 m oder 35° verwirft den Verlauf von selbst, `post.cut()` erzwingt es.
- Durchscheinende Bodenränder (`userData.ground`) nimmt der Vorpass als festen Boden auf. Alles andere Durchscheinende fehlt dort.

## Sichtbarkeit und Budgets

`sectorView` gruppiert räumlich zusammengehörende Inhalte. [CoursePipeline und RidgeMask](../../src/game/courseView.ts) begrenzen statische Indexbereiche nur im passenden Kameradurchlauf. Keine globale Geometrie oder Sichtbarkeit anhand eines einzelnen Bildausschnitts beschneiden. Spiegel, Schatten, bewegte Objekte und erzwungene Aufwärmdurchläufe benötigen ihre eigene Sicht. Im Zweifel zeichnen.

Nur Materialien und Schattenflags zusammenfassen, deren Verhalten gleich bleibt. Die Legierung eines Gegnerteils muss nach dem Abreißen noch bestimmbar sein. [Pod-Grenzen](pods.md) beziehen sich auf die Baugruppen, nicht auf alle Aufrufe eines Bildes. Bei Vergleichen Auflösung, Preset, Kamerapose, Feld und Aufwärmzustand konstant halten. [Ultra-Ziel](../adr/0002-ultra-targets-a-gaming-pc.md)

## Voreinstellungen

Werte aus [PRESETS](../../src/game/settings.ts). **Hoch** ist der Standard eines neuen Profils. Gespeicherte Einzelwerte können abweichen.

| Stufe | Render-Skalierung | Texturen | AA | SSR | Volumetrie | `surfaceSim` | Kaskaden |
|---|---:|---:|---|---|---:|---:|---|
| Niedrig | 0,75 | 512 | aus | aus | 0 | 0 | aus |
| Mittel | 1 | 1024 | FXAA | aus | 1 | 0 | aus |
| Hoch | 1 | 1024 | SMAA | an | 2 | 1 | aus |
| Ultra | 1,5 | 2048 | SMAA | an | 3 | 2 | an |

`Game.LIVE_GFX` und `applyLiveGfx` bestimmen die Sofortwirkung. Sichtfeld, Render-Skalierung, LOD, Partikel, Wettereffekte und Anisotropie gehören dazu. Manche Schalter bauen die Post-Kette neu. Die Qualität einer bereits kaskadierten Sonnenkarte lässt sich nicht wie eine Einzelkarte umschalten.

Für Renderer, Texturauflösung, Geometrie, Detaildichte, Tessellation, Shaderdetails, Parallax, Bump, Batching, Kaskaden, dynamische Oberflächen, SSR und deren Auflösung das Rennen neu aufbauen. Kein Wechsel der MRT-Belegung während ein alter Pass sie voraussetzt. [Gemeinsame Grafikoberfläche](../../src/ui/GfxPanels.tsx)

## Post-Processing und Schatten

- [post.ts](../../src/game/post.ts) hält die HDR-Farben vor Bloom und Spiegelung im gültigen Bereich. Kein Filmkorn, kein ausbrennender Bloom. `screenUV` beginnt oben links. Geordnete `smoothstep`-Grenzen und wohldefinierte Ableitungen verwenden. Automatische Textur-Ableitungen nicht in uneinheitlichen Shader-Zweigen ausführen.
- Ambient Occlusion verwendet Tiefe. Nur bei SSR die weiteren MRT-Anhänge anlegen. `metalrough` enthält Reflexionsstärke, Rauheit, Materialkennung und Deckmaske. Reine Metallwerte schließen nasse Straßen und Eis fälschlich aus. Beim Filtern keine Reflexion vom Pod auf den See übertragen; den Eisfilter nicht auf das direkte Kamerabild anwenden.
- `LakeMirror` arbeitet nur bei passender Szene mit SSR und positivem Shaderdetail. Die Spiegeltextur vor dem ersten See vorbereiten. Wellen und Kielwasser beeinflussen Normale und Glanz, nicht die Fahrphysik. Kurzwelliges Detail in der Ferne dämpfen.
- **God Rays** im Menü und volumetrische Sonnenstrahlen sind getrennte Effekte: `shaftsOn` verlangt `volumetrics >= 3` und aktive Schatten. Kameraschutz und Lichtverlauf im 1×1-Ziel pro Ansicht führen. Den zeitlichen Verlauf bei Kameraschnitten nicht aus einer fremden Ansicht übernehmen. Den Sonnenmittelwert nicht aus einem ungeeigneten letzten Mipmap-Level lesen.
- [sunShadow.ts](../../src/game/sunShadow.ts) hält Reichweiten und Tiefen der Schattenbereiche zusammen. Weit entfernte Gipfel nicht am Nahende abschneiden. Sichtbare Reichweite und Schattenreichweite sind verschieden. Beim Kopieren eines Kaskadenlichts den Schattenfilter erhalten.

## Grafikeinstellungen

Ein neuer Regler braucht fünf Stellen: Feld und Stufen in [settings.ts](../../src/game/settings.ts), `sanitizeGfx`, Sofortwirkung in `Game.LIVE_GFX` (dazu `POST_KEYS`, wenn die Kette neu gebaut werden muss), Bedienelement in [GfxPanels.tsx](../../src/ui/GfxPanels.tsx) und einen Wirkungsnachweis im Bild. Werte, die Shader sofort lesen, liegen als Uniform in [tuning.ts](../../src/game/render/tuning.ts), 1 heißt „wie entworfen“. „Niedrig“ und „Mittel“ nicht verteuern. Menü prüfen: `node tools/harness/menue.mjs <Ordner> next`.

## Material und Texturen

**Texturgrenze:** höchstens 16 je Shader-Stufe, Gelände derzeit 12 im teuersten Fall. Neue Karten als Ebene in ein vorhandenes Array legen (`stackSets` in `textures.ts`) und Bildschirmpuffer der Kette zusammenfassen (`groundPack.ts`). Eine Lampe mit Schatten kostet jedes beleuchtete Material eine Textur.

**Zwei Güteklassen der Fotosätze** (1I): Basis 1024² als AVIF im Bündel, HQ 2048² in `public/hq` (8,7 MB, Grenze 12 MB). [pbrTex.ts](../../src/game/pbrTex.ts) fragt `hq/index.json` nur ab, wenn Texturen über 1024 verlangt sind und das Spiel von einem Webserver kommt. Fehlt der Ordner oder bricht ein Bild ab, gilt die Basis. Entpackt wird im Worker ([photoPack.ts](../../src/game/photoPack.ts)). HQ-Sätze nicht in IndexedDB legen: 34 MB je Satz gegen 0,5 MB als Bild im Browser-Cache. Neue Sätze mit `tools/photos/pbr.mjs` erzeugen, `index.json` entsteht dabei neu.

**Spiegelungen der neuen Kette** (1J): [mirror.ts](../../src/game/render/mirror.ts) speist Bildraum-Strahlen als Licht in die Materialien ein, ab Rauheit 0,56 ist Schluss. [room.ts](../../src/game/render/room.ts) ersetzt im Tunnel den Himmel. Werte szenenweiter Nodes (`scene.environmentNode`) immer mit `setGroup(renderGroup)` anlegen, sonst sehen Materialien ohne eigene Nodes Änderungen nicht. Prüfen mit `node tools/harness/spiegel.mjs` (rund eine Minute).

**Material-Kern** ([surface.ts](../../src/game/render/surface.ts), 1H): Relief mit Selbstschatten, ruhiger Glanz, Verdeckung in Vertiefungen, Laufspuren, Nässe. Nur in der neuen Kette, `core=0` schaltet ihn in der Prüfseite ab. Drei Regeln: (1) In Farbe, Rauheit, Verdeckung und Normale nie `normalWorld` oder `normalView` lesen, sondern `normalWorldGeometry`. Three.js vergibt sonst Namen doppelt und WebGPU verwirft den Shader. (2) Höhenkanäle immer über `heightSpan` spreizen, viele Sätze nutzen nur ein Sechstel des Bereichs. (3) Neue Untergründe in `groundOptions.ts` anlegen, dann prüft `shaderlimits.ts` sie mit.

`texCore.ts` bleibt frei von Three.js und DOM, damit Hauptthread und Worker dieselben Daten erzeugen. `textures.ts` steuert den Lebenszyklus der Sets. [texStore.ts](../../src/game/texStore.ts) ist ein optionaler IndexedDB-Cache. Bei geänderter Synthese oder Packung auch die Cache-Kennung aktualisieren. Ungültige Einträge verwerfen, ohne einen Spielstart zu verhindern. Keine Bilddaten in Schlüsseln speichern.

Die CC0-Quellen registriert `photoAssets.ts`, ihre Kanäle verarbeitet `pbrTex.ts`. Farb- und Datenkarten unterscheiden. Makrostruktur, Geröll, Wolken und Flüssigkeitsdetails müssen nach einem Cachetreffer wie beim ersten Aufbau aussehen. Auf Mustafar auch den Materialpfad mit Kaskaden und zwei lokalen Schattenlichtern auf das Texturbudget prüfen.

Höhenänderung und Normale zusammen entwickeln. Beim Materialübergang an Fahrbahn und Gelände denselben Verlauf verwenden. Steilheit aus den angrenzenden Flächen ableiten. Gewachsener Fels, gemauerte Wand und Höhleninneres sind verschiedene Oberflächen. Bei doppelseitig sichtbaren Flächen Ausrichtung und Schattenwurf getrennt prüfen.

## Abgas, Staub und Wasser

**Partikel der neuen Kette** (1K): [cloudLight.ts](../../src/game/render/cloudLight.ts) multipliziert die Farbe eines Emitters mit dem Licht am Ort, in offener Sonne ergibt das rund 1. Emitterfarben deshalb nicht zusätzlich abdunkeln. [dustField.ts](../../src/game/render/dustField.ts) speichert nur die **Abweichung** von der Bahnformel. Wer die Formel in `Pool` ändert, ändert sie auch dort. Die Kraftformel steht doppelt (`podPush` und Shader).

`PostFX.heat` projiziert bis zu zehn endliche Segmente: sechs eigene Auslässe und zwei Bänke je nahem Gegner für zwei Gegner. Nicht benutzte Einträge deaktivieren. Den Effekt am Austritt verankern und nach Tiefe begrenzen. Defekte Triebwerke liefern eigene Rauchquellen statt eines globalen Nebels.

Partikel in Pools wiederverwenden. Nur geänderte Attributbereiche hochladen. Entlang der zurückgelegten Strecke verteilen, damit bei langsamen Bildern keine Klumpen entstehen. Sichtweite und Weichzeichnung der Qualitätsstufe anpassen. Staub dem Bodenprofil folgen lassen; über Flüssigkeiten Sprühwasser statt trockenen Staubs. Keine dauerhaften aufgemalten Reifenspuren. Für die tatsächlichen Spur- und Wasserfelder gelten die [Oberflächenregeln](strecken.md).
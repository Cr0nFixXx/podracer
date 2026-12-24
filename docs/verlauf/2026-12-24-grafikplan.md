# Grafik-Upgrade: Plan und Ausgangslage

24.12.2026 · Branch `01a29e8a-c14a-77e2-90fe-cdb958cdd2f5_Claude_01` · Basis `ad92221` (`Claude_dev`)

## Ergebnis

Plan in vier Teilen mit 103 Schritten und eigene Vorgaben für acht Planeten: [Teil 1](../../PLAN.PART1.md) · [Teil 2](../../PLAN.PART2.md) · [Teil 3](../../PLAN.PART3.md) · [Teil 4](../../PLAN.PART4.md) · [Welten](../../PLAN.WORLDS.md). Am Spielcode hat sich nichts geändert.

## Ausgangsbilder

Startkamera, Racer Aurora XR-7, sieben Gegner, WebGPU auf einem Software-Renderer. Alle außer Baroonda mit `game.html?ultra&tex=1024`. Baroonda brach damit wegen Speichermangel ab und ist deshalb mit `?tex=512&rs=0.6` aufgenommen.

| Strecke | Bild | Auffälligster Mangel |
|---|---|---|
| Boonta-Kessel | [boonta](2026-12-24-ausgangslage/boonta.jpg) | Säulen aus einer Form, Boden wie bedruckte Platte |
| Dünenpass-Sprint | [dunepass](2026-12-24-ausgangslage/dunepass.jpg) | Übersättigtes Rot, dieselben Säulen |
| Frostspalt-Ring | [frost](2026-12-24-ausgangslage/frost.jpg) | Blaue, glatte Fläche statt Schnee und Eis |
| Magma-Inferno | [magma](2026-12-24-ausgangslage/magma.jpg) | Rote Strichlinien statt Lava, kaum Licht aus der Glut |
| Dschungelfluss-Sprint | [jungle](2026-12-24-ausgangslage/jungle.jpg) | Baumkronen als grüne Wand |
| Aquilaris-Küstenlauf | [aquilaris](2026-12-24-ausgangslage/aquilaris.jpg) | Asphalt mit gelber Mittellinie |
| Malastare-100-Sprint | [malastare](2026-12-24-ausgangslage/malastare.jpg) | Landstraße, große Tropfen auf der Linse |
| Oovo-IV-Gefängnis | [oovo](2026-12-24-ausgangslage/oovo.jpg) | Fahrbahnstriche im Vakuum, Sterne als große Punkte |
| Kristallschlucht-Sprint | [crystal](2026-12-24-ausgangslage/crystal.jpg) | Alles lila, Kristalle wie Zäune |

**Auf allen neun Bildern gleich:** schwarze Konturlinien an Pods und Bauten, fehlende Kontaktschatten, dasselbe Starttor. Die Konturlinien stammen aus der Umgebungsverdeckung in `src/game/post.ts` ab Zeile 220, die auch direkt beleuchtete Flächen abdunkelt.

## Messwerte

| Messung | Wert |
|---|---|
| `npm run check` auf der Basis | grün, 3:59 min |
| Laden und Aufnehmen einer Welt auf Ultra | meist 149 bis 218 s, einmal 509 s unter Speicherdruck |
| Startplätze `boonta`, `frost`, `magma`, `jungle` | 845 bis 1.000 Zeichenaufrufe, 4,9 bis 6,6 Mio. Dreiecke |
| Flacher Klon mit fünf Commits | 37 MB `.git` |
| Offline-Build in der Sandbox | 31,0 MB, 18 s, nur mit auf 900 MB begrenztem Heap |

## Referenz

Der Demo-Racer liegt unter [reference/pod-demo](../../reference/pod-demo/README.md) mit sieben Ansichten: [Totale](../../reference/pod-demo/shots/01-totale.jpg) · [Klappen](../../reference/pod-demo/shots/02-klappen.jpg) · [Binder](../../reference/pod-demo/shots/03-binder.jpg) · [Cockpitgondel](../../reference/pod-demo/shots/04-cockpitgondel.jpg) · [Verfolger](../../reference/pod-demo/shots/05-verfolger.jpg) · [Cockpit](../../reference/pod-demo/shots/06-cockpit.jpg) · [Regen](../../reference/pod-demo/shots/07-regen.jpg).

Aufgenommen mit WebGPU auf Stufe Hoch, 960 × 540, ohne Shader- oder Konsolenfehler. 2,1 Mio. Dreiecke im Racer, 8,7 bis 17,8 Mio. je Bild. Die Texturen (14 MB) erzeugt `tools/textures.mjs`, sie liegen nicht in Git.

## Nicht geprüft

- Bildraten. Die Sandbox hat keine Grafikkarte.
- Andere Kameras, Tageszeiten und Wetterlagen. Die Bilder zeigen nur den Startplatz.
- WebGL2 und Splitscreen in diesem Durchgang.
- Die Referenz auf Stufe Ultra mit 4K-Texturen.

## Zwischenfall

Parallele Testbilder haben den Speicher (2 GB) erschöpft, die Sandbox musste neu starten. Die Plandateien blieben erhalten, der Git-Ordner und die Demo nicht. Die Demo ist aus dem Sitzungsverlauf neu aufgebaut, ohne ihre Menüoberfläche. Folge für den Plan: vor jedem langen Lauf pushen, nie zwei Renderläufe gleichzeitig.

# Grafikreferenz CLAUDE MK-I

Eigenständiger Schweberacer in einer Basaltschlucht. Er ist die Messlatte für das Grafik-Upgrade und liefert erprobte Bausteine dafür. Nicht Teil des Spiels, wird von keinem Build des Spiels eingelesen.

## Starten

```sh
cd reference/pod-demo
npm ci
npm run textures   # einmalig, lädt rund 500 MB CC0-Material und erzeugt 14 MB in public/tex/
npm run dev
```

Ohne `npm run textures` läuft die Szene mit einfachen Ersatztexturen und taugt dann nicht als Vergleich.

**Tasten:** `1` bis `0` Kameras · `O` Autopilot · `W A S D` fliegen · `R` Box · `B` Klappen · `L` Licht · `H` Text ausblenden.
**Einstellungen in der Adresse:** `?preset=ultra`, `?sky=storm`, `?backend=webgl`, dazu jedes Feld aus [settings.ts](src/engine/settings.ts).

## Referenzbilder

Die sieben Ansichten stehen in `VIEWS` in [main.ts](src/main.ts). Mit `?still` starten und in der Konsole `await shot("02-klappen")` aufrufen, das Ergebnis ist ein JPEG als Data-URL. Die abgelegten Bilder liegen in [shots/](shots/).

## Was wo wiederverwendet wird

| Modul | Inhalt | Schritt im Plan |
|---|---|---|
| [geo.ts](src/engine/geo.ts) | Platten mit Fasen, Rohre, Schrauben, Verwitterungsmasken | 3A, 2G |
| [materials.ts](src/engine/materials.ts) | Lack, Metall, Anlassfarben, Schmutz, Nässe | 1H, 3B |
| [sky.ts](src/engine/sky.ts), [assets.ts](src/engine/assets.ts), [textures.mjs](tools/textures.mjs) | HDRI-Himmel, Umgebungslicht, Texturaufbereitung | 1F, 1I |
| [shadow.ts](src/engine/shadow.ts) | Drei Kaskaden um das Fahrzeug, Abfrage für Volumetrik | 1E |
| [post.ts](src/engine/post.ts) | Vorpass, Verdeckung, Reflexion, Volumetrik, zeitliche Kantenglättung, Farbkorrektur | 1B bis 1D, 1G, 1J, 1N |
| [fx.ts](src/engine/fx.ts) | Abgasstrahl, Plasmabögen, Partikel, Regen | 1K, 1L, 3D |
| [world.ts](src/engine/world.ts), [track.ts](src/engine/track.ts) | Boden mit Parallax und Pfützen, Fels mit Detailstufen | 1H, 2A bis 2C |
| [props.ts](src/engine/props.ts) | Boxenplatz, Tor, Baken | 2D, 2G |
| [nacelle.ts](src/engine/nacelle.ts), [pod.ts](src/engine/pod.ts), [racer.ts](src/engine/racer.ts) | Triebwerk, Cockpit, Klappen, Hydraulik, Kabel | 3A, 3C, 3D, 3I, 3K |
| [drive.ts](src/engine/drive.ts), [cameras.ts](src/engine/cameras.ts) | Schwebephysik, Kameras | 3F, 1M |

## Gelernt und zu beachten

1. **Höchstens 16 Texturen je Shader-Stufe.** Darüber zeichnet WebGPU das Objekt nicht. Der Boden packt deshalb Höhe, Abstand und Senken in ein Bild.
2. **Bewegte Vertices brauchen `positionPrevious`.** Fehlt das, verschmiert die zeitliche Kantenglättung den Boden.
3. **Der DoF-Knoten muss selbst im Graphen hängen**, nicht nur seine Textur. Sonst wird die ganze Kette davor nicht ausgeführt.
4. **Feuer und Binder sparsam ins Volumen einrechnen**, sonst liegt ein farbiger Schleier über dem Bild.

## Herkunft

Racer, Schrift, Strecke und Requisiten sind eigene Entwürfe. Foto-Scans und Himmel sind CC0: [Poly Haven](https://polyhaven.com) (`dark_rock_02`, `gravelly_sand`, `ganges_river_pebbles`, `rock_face_03`, vier Himmel) und [ambientCG](https://ambientcg.com) (`PaintedMetal004`, `PaintedMetal012`, `Metal005`, `Metal009`).

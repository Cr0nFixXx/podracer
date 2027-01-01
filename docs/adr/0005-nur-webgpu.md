# 0005: Nur noch WebGPU

01.01.2027, [Issue #46](https://github.com/Cr0nFixXx/podracer/issues/46). Entscheidung des Auftraggebers.

## Entscheidung

Das Spiel zeichnet ausschließlich mit WebGPU. Der automatische Rückfall auf WebGL2 und der Schalter „WebGL2 erzwingen“ entfallen. Ohne WebGPU erscheint eine Hinweisseite mit den nötigen Schritten.

## Was dadurch möglich wird

Gemessen auf der Radeon Pro VII unter Linux mit Chrome. Auf der RTX 4090 des Auftraggebers ist es nicht nachgemessen, `findCard` fragt die Werte beim Start ab.

| Je Shader-Stufe | garantiert | Radeon Pro VII |
|---|---:|---:|
| Texturen | 16 | 48 |
| **Sampler** | 16 | **16** |
| Speicherpuffer | 8 | 16 |
| Farbziele, Bytes je Bildpunkt | 32 | 128 |

Dazu Compute-Shader, Speicherpuffer und indirektes Zeichnen ohne zweiten Weg.

## Folgen

- Jeder Renderer entsteht über `openRenderer` (`src/game/render/gpu.ts`). Dort werden die höheren Grenzen angefragt, nie mehr als die Karte bietet.
- Mehr als 16 Texturen nur hinter `roomFor(n)`, mit einem Weg für Karten, die nur 16 haben. Ein Material darüber wird sonst nicht gezeichnet.
- Die Samplergrenze steigt nicht mit. Texturen mit gleicher Filterung gehören in ein Array oder werden mit `textureLoad` gelesen.
- Wer keinen Browser mit WebGPU hat, kann nicht mehr spielen. Auch eine Seite ohne `https://` im Heimnetz bekommt kein WebGPU, `http://localhost` schon.
- Three.js bündelt seinen WebGL2-Teil weiter mit. Er wird nicht mehr gestartet.

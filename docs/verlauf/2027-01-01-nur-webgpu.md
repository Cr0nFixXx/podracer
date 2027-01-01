# Nur noch WebGPU, Splitscreen ohne Shader-Neubau

01.01.2027, Schritte 4CH, 4FA und 4CI, Sitzung 66 (Agent 9D). [Stand](../../STATE.md) · [Entscheidung 0005](../adr/0005-nur-webgpu.md) · Issues #46, #62, #63.

| Was | Vorher | Nachher |
|---|---:|---:|
| Splitscreen, Boonta-Kessel, Hoch, 720p, Radeon Pro VII, Prozessorzeit je Bild | 2.451 ms | **61 ms** |

1. **WebGL2 ist weg (4CH).** Übernommen aus `f91edb6` von Agent 9E: Jeder Renderer entsteht über `openRenderer` ([gpu.ts](../../src/game/render/gpu.ts)), ohne WebGPU erscheint eine Hinweisseite. Verdeckung, Staub, ferne Schattenkarte und meine Prüfseiten fragen nicht mehr nach dem Backend. `showroom.ts` und `PodPreview.tsx` gehören Teil 3 und sind unverändert.
2. **Splitscreen (4FA).** Beide Ansichten teilten sich in Three.js dieselbe Ablage und verwarfen sich in jedem Bild 130 Shader. Korrektur aus `2864ee3` von Agent 9E, bei mir nachgemessen, das Bild ist gleich.
3. **Weniger verschiedene Shader (4CI): gemessen und verworfen.** Von 459 Texten am Boonta-Kessel bleiben 402 verschieden, wenn man Zahlen und Nummern der Knoten weglässt. Zusammenlegen brächte rund 1 s von 45 s Ladezeit. Werkzeug: [shadertexte.mjs](../../tools/harness/shadertexte.mjs).

**Nicht geprüft:** RTX 4090, Online-Rennen auf zwei Rechnern.

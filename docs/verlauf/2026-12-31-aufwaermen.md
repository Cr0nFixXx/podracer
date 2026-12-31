# Aufwärmen in Häppchen: der Ladebalken sagt die Wahrheit

31.12.2026, Schritt 4CC, Sitzung 57 (Agent 9D). [Stand](../../STATE.md) · Vorgaben: [Teil 4](../../PLAN.PART4.md), 4C · davor: [Ladezeit](2026-12-30-ladezeit.md).

## Ergebnis

Gemessen auf der GPU-Sandbox (Xeon, Radeon Pro VII), Ultra, erster Start, alt (`0ce85dc`) und neu im Wechsel. Auf der Maschine rechneten andere Agenten mit (Last 12 bis 29), die Zeiten schwanken deshalb um 1 bis 2 s.

| | Boonta-Kessel vorher | nachher | Dschungelfluss vorher | nachher |
|---|---:|---:|---:|---:|
| Ladezeit | 49,2 s | **46,9 s** | 57,5 s | **55,1 s** |
| Geschriebene Shadertexte | 636 | **548** | 917 | **873** |
| Balken gegen echte Zeit, größte Abweichung | rund 26 % | **3,3 %** | rund 25 % | **3,1 %** |

**Der größere Gewinn ist der Balken.** Er stand nach zwei Dritteln der Zeit bei 92 % und die letzten 10 s bei 96 %, ohne dass die Seite reagierte. Jetzt meldet das Aufwärmen jeden Shader einzeln.

**Das Bild ist gleich.** Alt gegen neu am Start: Abweichungen nur bei den ausgelosten Gegnern und ihren Schatten, auf WebGPU und WebGL2.

**In der Fahrt** (600 Bilder, Autopilot, Ultra 720p, unter Last): Boonta-Kessel zwei Bilder über dem 1,6-fachen Median (94 und 85 ms), Dschungelfluss eines (77 ms). Kein Bild davon baute am Boonta-Kessel einen Shader.

## Was geändert ist

1. **Der Vorpass baut seine Shader jetzt auch in Häppchen** ([chain.ts](../../src/game/render/chain.ts), `compilePass`). Bisher entstanden rund 250 Stück im ersten Bild, 3,5 s am Stück.
2. **Keine Pause nach jedem Shader.** Three.js wartet nach 8 ms Arbeit auf das nächste Bild. Beim Laden gibt es keins.
3. **Gleiche Shadertexte werden geteilt** ([shareText.ts](../../src/game/render/shareText.ts)). Three.js trennt zwei Netze schon, wenn eines ein Attribut trägt, das der Shader nie liest. Jetzt schreibt ein Horcher mit, wonach der Shader fragt.
4. **Alle Texturen der Welt werden zusammen bestellt** ([world.ts](../../src/game/world.ts)), bevor das Landschaftsfeld die Seite belegt.
5. **Marken des Balkens nach gemessener Zeit** ([loadShare.ts](../../src/game/loadShare.ts)). Der Balken wird über die Grafikkarte geschoben, nicht mehr über die Breite.

## Was ich falsch vermutet hatte

| Vermutung | Messung |
|---|---|
| Instanzgruppen bekommen je Objekt einen eigenen Shadertext | Null von 636. Three.js r188 löst das schon selbst. |
| Der Hauptthread wartet beim Laden 10 s | Rund 7 s davon lagen nach dem Laden, dort macht die Prüfseite ihr Bild. Es sind 2 bis 4 s. |
| Der Shaderbau sucht linear in langen Listen | Nein, r188 nutzt Mengen. |

## Offen

1. **Ein Neustart auf derselben Strecke lädt 41 s** (Sandbox), kaum kürzer als der erste Start. Der Fels wird noch einmal gebaut, obwohl er fertig vorlag.
2. **Shadertexte schreiben bleibt mit 7 bis 10 s der größte Posten.** 254 der 548 Texte am Boonta-Kessel sind wirklich verschieden.
3. **Auf der RTX 4090 nicht gemessen.**

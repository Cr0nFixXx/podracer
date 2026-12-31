# Die vier Muster bekommen abreißbare Bleche

31.12.2026, Agent 7E, Schritt 3ZM, [Issue 32](https://github.com/Cr0nFixXx/podracer/issues/32) (Auftrag vom 30.12. 22:23: „Bau ab jetzt alle Pods von Grund her nackt“)

Widder, Nautil, Kestrel und Helix behalten ihre Form. Was an ihnen lackiert ist, war bisher fest mit dem Triebwerk verbunden und ist jetzt einzeln aufgeschraubt.

## Links alt, Mitte neu, rechts nackt

![Vergleich](2026-12-31-bleche-muster/vergleich.jpg)

| Pod | Bleche je Triebwerk | Was sie bedecken | Neu darunter |
|---|---:|---|---|
| **Widder W-3** | 11 | vier Panzerplatten am Kragen, fünf Mäntel auf den Brennerrohren, zwei Schürzen am Heck | Rahmen aus drei Spanten, Druckflaschen, Kühler, Platinen, Schläuche |
| **Nautil IX** | 11 | Verdichterstirn, Gürtel, Bauch, Hauben, zwei Halbschalen am Heck, drei Rohrbleche | nichts, die Technik lag schon frei |
| **Kestrel VX-9** | 9 | vier Nasenbleche, vier Schulterplatten, Rückenblech | Luftkanal mit Spanten und Rippen, Kühler, Platinen, Kabelbäume |
| **Helix Q-7** | 10 | sechs gewundene Binden, zwei Schilde, zwei Hälften am Einlauf | Stahlring unter dem Einlaufband |

Alle vier sind eigene Entwürfe. Farben, Fahrwerte, Kollisionsformen, Klappen und Gondeln sind unverändert.

## Treffer

![Schaden](2026-12-31-bleche-muster/schaden.jpg)

Abgerissene Bleche nach einem Schlag auf die rechte Seite, voller Zustand (`halt.ts`):

| Pod | Streifer (3) | hart (15) | Absturz (34), Seite | Absturz (34), Front |
|---|---:|---:|---:|---:|
| Widder | 0 | 1 | 4 von 22 | 6 von 22 |
| Nautil | 0 | 2 | 8 von 22 | 7 von 22 |
| Kestrel | 0 | 0 | 3 von 18 | 7 von 18 |
| Helix | 0 | 3 | 7 von 20 | 7 von 20 |

Beim Knall fliegen die übrigen ab, das Wrack bleibt nackt liegen.

## Kosten

| Pod | „Hoch“ mit Anbauteilen (Grenze 92.000) | „Ultra“ (Grenze 600.000) | Zeichenaufrufe |
|---|---:|---:|---:|
| Widder | 87.806 | 538.120 | 55 (wie vorher) |
| Nautil | 78.626 | 464.776 | 57 |
| Kestrel | 82.302 | 490.194 | 60 |
| Helix | 81.290 | 523.536 | 59 |

## Wie es gebaut ist

- `with blech('name')` in [bauart.py](../../../src/assets/pods/blender/bauart.py): Was darin steht, gehört zu diesem Blech. Das Triebwerk wird ohne es gebacken, das Blech ohne das Triebwerk. Die Form bleibt dadurch Punkt für Punkt gleich.
- [muster.py](../../../src/assets/pods/blender/muster.py) enthält die Technik, die vorher verdeckt war, und die Liste der Bleche.

## Grenzen

- Block A folgte im nächsten Schritt, siehe [Bericht](2026-12-31-bleche-block-a.md).
- Finnen und die lackierten Arme des Widders gehören zum Tragwerk und reißen nicht ab.
- Eine Bildrate habe ich für diesen Stand noch nicht gemessen.

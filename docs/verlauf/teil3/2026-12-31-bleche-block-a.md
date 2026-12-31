# Block A bekommt abreißbare Bleche

31.12.2026, Agent 7E, Schritt 3ZN, [Issue 32](https://github.com/Cr0nFixXx/podracer/issues/32) (Auftrag vom 30.12. 22:23)

Cinder, Aurora, Gabbro und Ironclad behalten ihre Form. Ihre lackierten Flächen sind jetzt einzelne Bleche, wie bei den [vier Mustern](2026-12-31-bleche-muster.md). Damit haben zwölf Racer eine Karosserie, die abreißt.

## Von links: alt, neu, nackt, nach einem Absturz

![Vergleich](2026-12-31-bleche-block-a/vergleich.jpg)

| Pod | Bleche je Triebwerk | Was sie bedecken | Neu darunter |
|---|---:|---|---|
| **Cinder CX-32** | 10 | fünf Gusssegmente am Kragen, zwei Rückenbleche, Flanke, zwei Heckmäntel | Ringe, Steuerkästen, Platinen, Kühler und Schläuche im Kragen, gerippter Heißteil |
| **Aurora XR-7** | 11 | zwei Bughälften, vier Viertelschalen, Rücken, Kiel, zwei Heckhälften | Spanten, Kühler, Platinen, Rohre, am Rücken ein Gerippe aus Bögen und Stringern |
| **Gabbro TB-4** | 10 | zwei Stirnhälften, vier Mäntel, vier Heckbleche | fünf Spanten, Kühler, Steuerkästen, Platinen, Leitungen, Kühlringe |
| **Ironclad M-4** | 10 | sechs Panzerplatten, zwei Rohrmäntel, zwei Ringhälften | Ringe am Einlaufguss (vier Triebwerke, deshalb schlicht) |

Alle vier sind eigene Entwürfe. Farben, Fahrwerte, Kollisionsformen, Klappen und Gondeln sind unverändert.

## Treffer

Abgerissene Bleche nach einem Schlag auf die rechte Seite, voller Zustand (`halt.ts`):

| Pod | Streifer (3) | hart (15) | Absturz (34), Seite | Absturz (34), Front |
|---|---:|---:|---:|---:|
| Cinder | 0 | 1 | 2 von 20 | 7 von 20 |
| Aurora | 0 | 0 | 3 von 22 | 7 von 22 |
| Gabbro | 0 | 0 | 4 von 20 | 6 von 20 |
| Ironclad | 0 | 1 | 5 von 40 | 10 von 40 |

## Im Rennen, Boonta, volle Bremse (Gabbro und Kestrel)

![Rennen](2026-12-31-bleche-block-a/rennen.jpg)

## Kosten

| Pod | „Hoch“ mit Anbauteilen (Grenze 92.000) | „Ultra“ ohne Anbauteile (Grenze 600.000) | Zeichenaufrufe |
|---|---:|---:|---:|
| Cinder | 83.142 | 503.076 | 57 |
| Aurora | 81.970 | 539.970 | 57 |
| Gabbro | 91.544 | 538.450 | 57 |
| Ironclad | 89.234 | 483.508 | 76 (vier Triebwerke) |

Mit den größten Anbauteilen liegen Aurora, Gabbro und Widder auf „Ultra“ knapp unter 600.000. Für weitere Teile ist dort kein Platz.

## Grenzen

- **Auf „Hoch“** liegt unter den Blechen des Gabbro nur ein Teil der Technik, sonst reißt er die Grenze.
- **Finnen, Tragwerk und die gegossenen Wangen des Ironclad** reißen nicht ab.
- **Vergleichsbild:** Beim Aurora habe ich danach vier verdeckte Kabelbäume durch Leitungen ersetzt, zwei davon sind im Bild noch zu sehen.
- **Bildrate:** für diesen Stand noch nicht gemessen.
- Die 14 übrigen Racer tragen noch ihre alte feste Hülle.

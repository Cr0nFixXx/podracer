# Grafik, Triebwerksschaden und Asteroiden

**Schnelltest:** Im Hangar VORTEX-09 ausw&auml;hlen, die **Schadens-Vorschau** auf 15 % Restzustand stellen und **Triebwerk testen** starten. Der Boost bleibt aus. Bei normaler Bewegung steigen Rauchfahnen auf. Bei 100 % verschwinden Rauch und Defektanzeige. Im Rennen `R` halten, bis beide Seiten mindestens 35 % erreichen. Dann loslassen und `W` + `Shift` dr&uuml;cken.

## Stand

`01a27797-6ac0-7995-9948-72b93020951f_Codex_04` baut auf dem gepr&uuml;ften [Vorg&auml;nger](2026-12-21-codex-03-state.md) bei `517d4d9` auf. Die lokale Kopie entsprach diesem alten Stand, w&auml;hrend der zugeh&ouml;rige Grafikzweig bereits 17 weitere Commits enthielt. Wiederaufnahme direkt am ver&ouml;ffentlichten `f7509b2`. Letzter Spielcode `5856d28`, danach nur Dokumentation. Kein Merge. [Pr&uuml;fprotokoll mit Commit-IDs](2026-12-22-codex-04-state.md).

## Erledigt

1. **8A, Licht und Tiefe:** Neun Umgebungen und zwei Studios liegen als logarithmische Panoramen in `src/assets/radiance`. `hdrAssets.ts` dekodiert sie vor der Filterung in lineare RGBA-Halbfloats. Im Browser hatten alle elf Karten unterschiedliche mittlere Leuchtdichten. Ihre Maxima lagen zwischen 1,277 und 19,737. Die Umwelt bleibt dynamisch. Fugen und Materialschichten nutzen zus&auml;tzliche H&ouml;heninformationen. Vorhandene Tropfen brechen auch nach der Einfahrt in einen Tunnel das Licht. Hitzeflimmern: maximaler Skalierungsfaktor 0,0018 statt 0,00275.
2. **8B und 8E, alle 25 Racer:** Die Fl&auml;chen der Klappen folgen dem Radius der Motoren. Federn, Stellh&uuml;lsen und Lamellen reagieren auf Druck und Bremsen. Eine abrei&szlig;bare Wartungsklappe pro Seite nutzt die vorhandene Bruchstufe bei 35 %. Die neuen Bleche und gew&ouml;lbten Fl&auml;chen erforderten neue Messwerte in `podHulls.json` und `pods-baseline.json`. Die Kollisionskreise, die Budgetreferenz und die Zahl der Modell-Meshes blieben gleich. Alle 25 Werksbilder stammen aus der 3D-Vorschau mit 1496 &times; 1056 Pixeln.
3. **8C und 8D, Strecke:** In vier R&ouml;hren bewegen sich die Asteroiden entlang einer geschlossenen Bahn. Die aktuelle Station bestimmt Darstellung, Kollision und das Ausweichziel der KI. Der gepr&uuml;fte 340-m-Felsabschnitt erhielt 1211 statt 729 Fragmente, davon 470 statt 158 &uuml;ber 65 cm. Die gebrochenen Platten ben&ouml;tigen dabei 32 727 statt 36 120 Dreiecke. H&ouml;henbegrenzung 19,8 cm auf der Fahrlinie, 31,3 cm au&szlig;en. Keine zus&auml;tzlichen festen Hindernisse.
4. **8P, Leistung:** Die Sektorvorauswahl pr&uuml;ft nur m&ouml;gliche Kandidaten und entscheidet danach mit den unver&auml;nderten Radien. Bei 200 Kamerapositionen und 1225 Zellen gen&uuml;gten 9878 statt 245 000 Entfernungstests. Alle Entscheidungen zu Sichtbarkeit, Detailwechsel und Schatten entsprachen der Vollsuche. Die fr&uuml;here 8P-Pr&uuml;fung verglich vier Texturkarten bei 512, 1024 und 2048 Pixeln byteweise. Kein Grafikprofil wurde reduziert.
5. **8F, Triebwerksrauch:** Pro D&uuml;se beginnt der Aufbau unter 74 % Restzustand. Die Aussto&szlig;zeit liegt innerhalb des Simulationsschritts. Die Wolken erben Bewegung und Richtung, steigen auf und verlangsamen sich. Selbst mit korrektem Geburtsort waren sie bei hohem Tempo von der Seite getrennt. Der Shader projiziert nun den Abstand auf die sichtbare Bewegungsachse. Die Dichte bleibt in der Verfolgerkamera begrenzt. Kein weiterer Zeichenaufruf, kein neuer Partikelpuffer und kein neuer Texturzugriff.

## Messung der Rauchfahne

`npm run harness:build` ausf&uuml;hren. `tools/harness/out/smoke.html` und `smoke.html?webgl` &uuml;ber einen lokalen Webserver &ouml;ffnen. `window.smokeProbe` liefert Backend und Messreihen. Die feste Kamera erfasst eine seitlich vorbeifliegende D&uuml;se bei 16 % Zustand auf neutralem Grund. Sichtbar bedeutet: mindestens 12 von 255 Gr&uuml;nstufen Kontrast in der jeweiligen Bildspalte. Jeweils 580 Spalten, zwei Sekunden simuliert, gleicher Zufallsstart. Der Kontrollversuch verwendete `f7509b2`, die neue Fassung `5856d28`.

| Detail / Menge | Hintergrund | Tempo / Takt | Partikel vorher und nachher | Sichtbare Spalten vorher / nachher | L&auml;ngste L&uuml;cke vorher / nachher |
|---|---|---|---:|---:|---:|
| 0 / 0,35 | hell | 118 m/s, 60 Hz | 24 | 68 / 566 | 73 / 14 px |
| 1 / 1 | hell | 118 m/s, 60 Hz | 88 | 298 / 580 | 37 / 0 px |
| 1 / 0,6 | dunkel | 105 m/s, 120 Hz | 47 | 224 / 580 | 49 / 0 px |
| 1 / 1 | dunkel | 118 m/s, 60 Hz | 88 | 370 / 580 | 34 / 0 px |
| 2 / 1,5 | dunkel | 135 m/s, 30 Hz | 156 | 528 / 580 | 18 / 0 px |

WebGPU und WebGL 2 lieferten bei der neuen Fassung dieselben Werte. Der Test wirft einen Fehler unter 515 sichtbaren Spalten oder bei einer L&uuml;cke von mehr als 30 Pixeln.

## Pr&uuml;fung im Spiel

- `npm run build:web`, `npm run check`, `npm run build`, `npm run harness:build`: 103 Webdateien, 387 Unit-Pr&uuml;fungen, 25 Racer, 17 Strecken, Relay HTTP 200 und 30 629 751 Bytes f&uuml;r `dist/index.html`. 46 gezielte Pr&uuml;fungen erneut durchlaufen. Die Streckensimulation lieferte dieselben Zahlen wie `f7509b2`.
- `pods.html`: `statsAll()` entsprach allen 25 Sollzeilen. Ultra-Ansichten von VORTEX-09 und Helix als Gegner auf WebGL 2, GPT-01 und besch&auml;digtem Khepra als Gegner auf WebGPU. Einzeldatei und HTTP-Version: Hangar, Schadensregler, Motortest, Defektanzeige und Auswahl nach Neuladen gepr&uuml;ft.
- `game.html?webgl&pod=vortex&tex=256&rs=0.49&sd=1&vol=0&fx=1&tod=day&wx=clear`: `await track(0,'plough_230_0_92_0.6_0_0_0')`. Wiederholung mit `sd=0&fx=0.35`. Danach 68 Schritte mit 16 % links, 100 % rechts und angefordertem Boost. Rauch links 0,140 nach vier und 0,811 nach 68 Schritten, rechts 0. Druck sofort 0. Reparatur von 34,99 % &uuml;ber die Schwelle, danach Boost wieder aktiv. Nach voller Reparatur klingt der Rest aus. Die Kamera von hinten und von der Seite mit und ohne die Rauchpartikel verglichen.
- Oovo-IV-Gef&auml;ngnis mit Helix auf WebGL 2 und Henker-Sprint mit VORTEX-09 auf WebGPU: `track(6,'plough_2566_0_92_0.6_0_0_0')` und `track(12,'plough_216_0_92_0.6_0_0_0')`. Dieselbe Schadensprobe. Die 11 und 9 bewegten Instanzen legten zwischen Rennsekunde 3,5 und 6 jeweils 27,59 bis 29,47 m zur&uuml;ck. Zur&uuml;cksetzen auf dieselbe Rennzeit ergab identische Positionen.
- Malastare, WebGPU im Sturm mit Khepra: Nach einer Sekunde unter simuliertem Dach blieb von einer vollen Benetzung 0,855 &uuml;brig. Kontrollbild mit trockenem Visier bei gleicher Kamera. In den Szenen- und Modellpr&uuml;fungen keine Konsolenfehler.

## Grenzen

Chromium nutzte Software-Rendering. Die reduzierte Testaufl&ouml;sung ist keine &Auml;nderung der Spielprofile. Die Messung der Sektoren ist kein FPS-Vergleich. Offen bleiben die [Probe auf einer physischen GPU](handbuch/aufgaben.md), vollst&auml;ndige Runden von Hand sowie die subjektive Sicht beim Fahren im dichten Feld.

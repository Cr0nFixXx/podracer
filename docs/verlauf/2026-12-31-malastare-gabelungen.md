# Malastare: Gabelungen mit drei Wegen auf beiden Strecken

31.12.2026, Schritt 2MV, Sitzung 63 (Agent 9D). [Stand](../../STATE.md) · davor: [Malastare und Mustafar](2026-12-30-malastare-mustafar.md), [Magma-Inferno: zwei Gabelungen](2026-12-31-magma-gabelungen.md).

## Ergebnis

Malastare war die letzte Welt ohne Gabelung mit drei Wegen. Jetzt haben beide Strecken eine, zusammen drei neue Hochbahnen.

| Strecke | Neuer Weg | Länge gegen Hauptstrecke | Vorsprung | Langsamste Stelle |
|---|---|---:|---:|---:|
| Methan-Derby, an der Nordklamm | Pfad 4 | 3.158 statt 3.680 m | 4,3 s | 426 km/h |
| Malastare-100-Sprint, vor dem Ziel | Pfad 4, innen | 1.748 statt 2.000 m | 1,8 s | 318 km/h |
| Malastare-100-Sprint, vor dem Ziel | Pfad 5, außen | 2.293 statt 2.768 m | 5,3 s | 420 km/h |

Geflogen von einem gesteuerten Gegner im Prüflauf (`routeRun`), nicht von einem Menschen. Kein Wandkontakt, keine Havarie. Acht Querungen, die knappste mit 32,8 m Luft.

![Die drei neuen Hochbahnen](2026-12-31-malastare-gabelungen/wege.jpg)

## Jeder Weg hat etwas, das kein anderer hat

Eigene Entwürfe aus Blender (`tools/blender/malastare.py`), gestellt von [byways.ts](../../src/game/courses/byways.ts). Nur Optik, die Physik kennt nichts davon.

- **Methan-Derby:** Gasblasen tragen die Bahn mit. 86 Winden greifen unter den Rand, darüber schwanken 28 m lange Blasen um den Ring, in dem ihre Seile zusammenlaufen.
- **Malastare-100, außen:** 28 Destillierkolonnen kommen aus dem Grund und stehen mit Glocke und Schwanenhals über der Fahrbahn.
- **Malastare-100, innen:** eine tropfende Laugenleitung. Unter den Lecks sind Säulen aus Sinter gewachsen, vom Rand hängen Vorhänge.

Fern stehende Blasen (ab 430 m) zeichnet eine einfache Fernstufe mit 898 statt 22.390 Dreiecken in Gruppen.

## Warum zwei Suchläufe nichts fanden

`tools/ci/gabeln.ts` prüfte bei jedem Versuch auch die **vorhandenen** Nebenwege nach strengeren Regeln als der Modultest. Weil einer davon durchfiel, verwarf es jeden neuen Weg: 0 von 144. Jetzt prüft es nur die neuen, nennt am Ende die Gründe für jeden Ausschluss und kann gezielt suchen (`bei`, `nah`, `wild`, `je`, `ziel`, `hug`, `plus`, Beschreibung im Kopf der Datei).

## Preis

Der Malastare-100 hat drei statt vier Standardtunnel. Der vierte stand dort, wo jetzt der innere Weg einmündet.

## Rechenzeit

GPU-Sandbox (Radeon Pro VII), Ultra, 1920 x 1080, Kamera steht fest auf der neuen Bahn, Bauten im Wechsel ein und aus.

| Stelle | ohne Bauten | mit Bauten |
|---|---:|---:|
| Methan-Derby, Ballonallee | 45,7 ms | 48,9 ms (+7 %) |
| Malastare-100, Laugenleitung | 49,2 ms | 50,8 ms (+3 %) |
| Malastare-100, Destillierkolonnen | 50,7 ms | 51,2 ms (+1 %) |

Der Messlauf ab dem Start (15 s, alt gegen neu) erreicht die neuen Bahnen nicht: Methan-Derby 57,8 → 54,1 ms, Malastare-100 70,9 → 73,0 ms.

## Offen

- Von keinem Menschen geflogen.
- Nacht, Methansturm und WebGL2 nur in Stichproben angesehen, Splitscreen nicht.
- Auf der RTX 4090 nicht gemessen.

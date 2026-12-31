# Magma-Inferno: zwei Gabelungen ohne Stoß

31.12.2026, Schritt 2NU, Sitzung 62 (Agent 9D). [Stand](../../STATE.md) · davor: [Malastare und Mustafar](2026-12-30-malastare-mustafar.md).

## Ergebnis

| | vorher | nachher |
|---|---:|---:|
| **Hochbahn** (Pfad 3), Sprung der Höhengeschwindigkeit an der Ausfahrt | 73,0 m/s | **6,9 m/s** (Grenze 15) |
| **Galerie** (Pfad 2), Tempo an der Einfahrt | 70 % | **97 %** |
| Galerie, Wandberührungen an der Einfahrt | 1 | **0** |
| Zeitgewinn gegen die Hauptstrecke, Hochbahn | 3,4 s | 3,5 s |
| Zeitgewinn gegen die Hauptstrecke, Galerie | 2,3 s | 3,0 s |

Geflogen von einem gesteuerten Gegner im Prüflauf (`routeRun`), nicht von einem Menschen.

![Links vorher, rechts nachher](2026-12-31-magma-gabelungen/vorher_nachher.jpg)

Oben die Hochbahn: Links lag die Ausfahrt eine Stufe höher als die Hauptstrecke, rechts liegen beide bündig. In der Mitte dieselbe Gabelung 60 m weiter, unten die Einfahrt der Galerie.

## Ursache und Änderung

1. **Hochbahn:** Die ersten 40 m jedes Nebenwegs folgen einer geraden Linie vom Anfang bis zum Ende der Route. An dieser Gabelung fällt die Hauptstrecke mit 14 %, der Nebenweg blieb oben. Mit `hug: true` in `TrackDef.alts` behält er die Höhe der Hauptstrecke, bis sich die Fahrbahnen getrennt haben, und schwenkt dann ohne Knick auf sein eigenes Profil ([trackBuilder.ts](../../src/game/trackBuilder.ts)). Andere Nebenwege nutzen das nicht und sind unverändert.
2. **Galerie:** Die ersten drei Wegpunkte sind um bis zu 200 m verschoben. Gesucht mit 417 Varianten, 384 davon baute der Streckenbauer, jede hat ein Gegner geflogen.

Damit sind die Ausnahmelisten `ENTRY_TODO` und `KICK_TODO` in den Modultests leer, der Test gilt jetzt für alle Nebenwege aller Strecken.

## Offen

- **Die Felsnase an der Hochbahn** (mittleres Bild, links) hat eine sichtbar in die Länge gezogene Textur, vorher wie nachher. Steht in `TODO.md`.
- Nur bei Tag auf WebGPU angesehen.

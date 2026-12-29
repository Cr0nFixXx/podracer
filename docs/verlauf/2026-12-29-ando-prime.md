# Ando Prime neu: Gletscher und Windschlucht

29.12.2026, Schritte 2LR bis 2LU, Sitzung 43 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Auftrag: Go in Issue #34, danach dieselbe Art Umbau wie auf den Wüstenstrecken.

![Links vorher, rechts nachher. Obere Hälfte Frostspalt-Ring, untere Hälfte Heulerschlucht-Sprint](2026-12-29-ando-prime/vorher_nachher.jpg)

## Ergebnis

| Vorher | Jetzt | Wo |
|---|---|---|
| Flaches Schneeland zwischen zwei glatten Wänden | Jede Strecke läuft durch eine eigene Landschaft: Spalten, Schluchten, Täler, Becken, Abbrüche | `canyon.ts`, Pläne `frost` und `howler` |
| Beide Strecken aus demselben Fels | Frostspalt-Ring: Gletschereis in dicken Bänken mit Rissen und Schmutzbändern. Heulerschlucht: dünn geschichteter Schiefer mit gefrorenem Wasser, Schnee auf jeder Stufe | `coldWall` in `render/glacier.ts` |
| Steinringe und Eisbögen über der Bahn, auf beiden Strecken gleich | Glutkamm-Tore (Frostspalt-Ring) und Heulhörner (Heulerschlucht), je sieben Paare | `courses/ando.ts` |
| Gondelbahn und eine zweite Gondel als Erzählort | Entfernt. In der Heulerschlucht stehen sieben Fesselgleiter an Seilwinden in der Luft | `courses/ando.ts`, `howler.ts`, `storySites.ts` |
| Graue Kastenbrücken wie an einer Autobahn | Schmelzbrücken aus Eis mit Kupferbändern, Windbrücken mit hellen Untergurten und Segelflächen | `iceBridges.ts` |
| Eine schmale Hochbahn (13 m halbe Breite) | Gabelung mit drei Wegen am Frostspalt-Ring, beide Brücken 17 m, 0,4 und 0,7 s schneller als die Hauptstrecke. Seitenschlucht ebenfalls 17 m | `data.ts` |

## Neun eigene Bauteile aus Blender

`tools/blender/ando.py`, Bausatz `src/assets/kits/ando.json` (1,6 MB gepackt, rund 200.000 Dreiecke). Alles eigene Entwürfe.

- **Frostspalt-Ring, ein Schmelzwerk-Revier:** Glutkamm (Tor aus Heizlamellen), Schmelzturm über glühendem Schacht, Kluftnest (Wohnzellen an Eisenrippen in der Eiswand), Eisfräse (festgefahren).
- **Heulerschlucht, Windwerke:** Heulhörner, Schraubensegel (dreht sich), Fesselgleiter (schwankt am Seil), Seilwinde.

## Zwei Fehler, die dabei auffielen

1. Die feinen Wände aus 2KZD entstanden nur mit Wüstenthema. Auf dem Eis sah man zuerst die nackte grobe Geländeform.
2. `arches: 0` in `data.ts` verschob die gewürfelten Plätze vieler anderer Dinge. Die Zahl bleibt deshalb stehen, gezeichnet werden die Bögen auf Ando Prime nicht mehr.

Der Eisfall des Frostspalt-Rings steht jetzt bei Sample 606 statt 826: Über seinem alten Platz verläuft die neue Gabelung.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** siehe Tabelle CHECKS in [STATE.md](../../STATE.md).
- **Gesehen, GPU-Sandbox, Ultra:** je Strecke 12 bis 16 Blicke in vier Runden, alle Bauteile aus der Nähe, Brücken von der Seite, zwei Blicke bei Nacht, zwei im Sturm. Dazu je ein Blick aus der Seitenschlucht und von beiden neuen Brücken.
- **Gemessen in der fertigen Szene, Höhe über allen Fahrbahnen:** Glutkamm-Tore mindestens 15,2 m, Heulhörner 31 m, Gleiter und Seile 48 m. Ein Kluftnest ragte dabei in den Fahrbahnrand (Sample 792). Nester passen ihre Größe jetzt an den Platz vor der Wand an (ab 69 %) und fehlen, wo weniger als 6,9 m frei sind. Sechs stehen an der Strecke, keines über einer Bahn.
- **Nicht gesehen:** WebGL2, Morgen und Abend.
- **Nicht gemessen:** Bildzeit und Ladezeit. Die feinen Wände rechnen beim Laden länger, das gehört in 4B und 4C.

## Offen

- **Heulerschlucht ohne Mehrfachgabelung:** `gabeln.ts` fand dort keine Gruppe, nur einzelne Brücken. Beide Nebenstrecken sind weiter 13 m breit.
- **Tunnel:** Beide Strecken teilen sich noch dieselbe Eisröhre mit Stahlbögen.
- **Fachwerktore und Bojen** sind noch die alten.

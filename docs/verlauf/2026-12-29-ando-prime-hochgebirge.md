# Ando Prime wird Hochgebirge

29.12.2026, Schritte 2LW bis 2LZ, Sitzung 44 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Auftrag: Rückmeldung des Auftraggebers in Issue #37.


![Je Paar links vorher, rechts nachher. Obere zwei Reihen Frostspalt-Ring, untere zwei Heulerschlucht-Sprint](2026-12-29-ando-prime-hochgebirge/vorher_nachher.jpg)

## Was der Auftraggeber wollte und was daraus wurde

| Rückmeldung | Umsetzung | Wo |
|---|---|---|
| Bergiger, wirkt noch wie die Canyons von Tatooine | Neben der Bahn steigen Flanken an statt Wände. Die Gipfel stehen gleich dahinter, dunkler Fels, Schnee nur, wo er liegen bleibt. Klammen sind kürzer, darüber lehnen sich die Hänge zurück. Tafelberge sind weg | `canyon.ts`, `terrain.ts`, `terrainErosion.ts`, `coldFace('alp')` |
| Mehr Bauten, offene Gebiete mit Erzählorten | Schneekessel und Täler mit Tempeln, Ruinen und Lagern, Lichterwege von der Bahn zu den Tempeln, Wächterpaare vor den Klammen, Schreine, Fahnenleinen über der Bahn | `courses/ando.ts` |
| Tunnel und Höhlen ganz neu, vor allem Höhlen | Fein geteilte Wände mit Schmelzmulden oder gebrochenen Schieferschichten. Seitenbuchten bis 5 m, Eisvorhänge, Säulen, Zapfen, Bruchblöcke, Kultnischen. Bögen aus Stein oder Horn statt Stahlringen | `iceVaults.ts`, `courses/ando.ts` |
| „Wasserfälle“ am Streckenrand | Entfernt | `waterfalls.ts` |
| Heulerschlucht, erster Sprung: komische Formen an den Wänden | Altes Land aus dem Browserspeicher hinter neuen Wänden, siehe unten | `landFacts` in `terrain.ts` |
| Himalaya kommt nicht rüber | Beide Strecken haben eigene Bergbauten, dazu Fahnen, Schreine, verschneite Tannen und Kiefern bis an die Bahn | `ando.py`, `world.ts` |

## Zwei Bauarten, 21 neue Teile aus Blender

Alles eigene Entwürfe, `tools/blender/ando.py`. Der Bausatz wächst von 1,6 auf 5,4 MB.

![Oben Frostspalt-Ring: Bergtempel, Wächter, Höhle, Stollen. Unten Heulerschlucht: Windkloster, Steintiere, Höhle, Fahnenleinen](2026-12-29-ando-prime-hochgebirge/nah.jpg)

| Aufgabe | Frostspalt-Ring: behauener Stein und Heizrohre | Heulerschlucht: Schiefer, Horn und Segeltuch |
|---|---|---|
| Tempel | Bergtempel, 60 m, 139.000 Dreiecke | Windkloster, 57 m, 100.000 Dreiecke |
| Wächter | Steinfigur mit Feuerschale | gehörntes Steintier |
| Ruine, Lager | Säulenruine, Kuppelzelte | Bogenruine, Gleiterlager |
| Schrein, Mast, Leuchte | Ringturm, Steinmast, Steinleuchte | Wickeltrommeln, Hornmast, Hornleuchte |
| Tunnelbogen | Keilsteine mit Klangplatte | Hornrippen mit Klangröhren |

Eisformen für beide Höhlen: Säule, Vorhang, Zapfenfeld, Bruchblöcke, dazu die Kultnische.

## Der Fehler am ersten Sprung

Der Browser behält das fertig gerechnete Land, damit die Strecke schneller lädt. Der Schlüssel dafür enthält alles, was die Form bestimmt, aber die Version der Schluchten (`CANYON_REV`) nur für die Wüste. Die Definition der Heulerschlucht war vor und nach dem Umbau 2LR gleich (`872fa6fef8`), die des Frostspalt-Rings nicht. Wer die Heulerschlucht vorher schon geladen hatte, bekam altes Land hinter neuen Wänden.

- **Belegt:** gleiche Definition, fehlende Version im Schlüssel. Mit frischem Browserprofil war an der Stelle nichts zu sehen.
- **Nicht nachgestellt:** ein Browser mit altem Speicher.
- Der Modultest `land: what the browser keeps` fragt jetzt jede Strecke mit Schluchtplan ab.

## Nebenbei: der Einzeldatei-Build

Mit dem größeren Bausatz brach der erste Lauf von `npm run build` an der Speichergrenze ab, erst der zweite gelang (79 s). Ursache wie in Issue #36 beschrieben: eine Quellkarte, die niemand liest. `tools/build.mjs` schaltet sie ab, `vite.config.ts` bleibt unverändert. Jetzt 24 s ohne Neustart, das Ergebnis ist byteweise gleich (39,9 MB). Mit nur 900 MB braucht er weiter einen zweiten Anlauf.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** siehe Tabelle CHECKS in [STATE.md](../../STATE.md). Drei neue Modultests: `high mountains`, `a refined vault`, `what the browser keeps`.
- **Gemessen am Frostspalt-Ring:** Gipfel 260 bis 520 m neben der Bahn im Mittel 149 m über ihr, höchste Kette 719 m über der Ebene. Vorher lag dort eine Hochebene um 60 m.
- **Gesehen, GPU-Sandbox, Ultra:** alle 32 Blickpunkte der Ausgangsbilder erneut, dazu rund 70 weitere. Tag, Nacht und Schneesturm.
- **Nicht gesehen:** WebGL2, Morgen und Abend, die Seitenschlucht und der Kristallstollen aus der Nähe.
- **Ladezeit:** Aufbau der Welt im Prüfstand 77 bis 83 s statt 67 bis 70 s, beides unter Last anderer Agenten gemessen. Bildzeit nicht gemessen. Gehört in 4B und 4C.

## Offen

- **Heulerschlucht ohne Mehrfachgabelung** (2LT), Nebenstrecken dort weiter 13 m halbe Breite.
- **Klammen am Frostspalt-Ring:** An fünf Stellen stehen weiter hohe Wände dicht an der Bahn, mal Fels, mal Gletschereis. Dort ist die Wand auch Kollision.
- **Fachwerktore und Streckenschilder** sind auf beiden Strecken noch die alten.

# 2026-12-05 – Alle Strecken aufwendiger, voller, mit Nebenstrecken; vier neue Strecken (Zweig `nextgen-g`)

## Auftrag (Wortlaut des Nutzers)
> überarbeite sämtliche strecken, so dass sie aufwendiger/komplexer, voller, mehr Atmosphäre und längere alternativwege haben, wie die von "Ovoo IV".
> füge außerdem noch neue (die fehlenden) strecken für die restlichen planeten hinzu: Vulkanwelt: Sprint · Dschungelmond: Rundkurs · Aquilaris: Sprint · Kristallschluchten: Rundkurs
> arbeite ausschließlich in der branch `nextgen-g` und commite nach jeder fertigen überarbeiteten/erstellten welt.

Vorlage sind die beiden Oovo-IV-Strecken (Protokoll [Next-Gen-Grafik und Oovo IV](2026-12-05-nextgen-grafik-oovo.md)); sie bleiben, wie sie sind. Am Ende hat jeder Planet einen Rundkurs und einen Sprint (17 Strecken). Die neuen Strecken stehen am ENDE von `TRACKS`: die Indizes 0–12 bleiben.

## Stand je Welt
| Welt | Strecken | Stand |
|---|---|---|
| Tatooine | Boonta-Kessel, Dünenpass, Mos-Espa-Arena | **fertig** (Commit `5a1eadb`) |
| Ando Prime | Frostspalt-Ring, Heulerschlucht-Sprint | **fertig** (Commit `7fb057a`) |
| Vulkanwelt | Magma-Inferno, Aschefall-Sprint (neu) | **fertig** (Commit `5455540`) |
| Dschungelmond | Dschungelfluss-Sprint, Kronendach-Ring (neu) | **fertig** (vierter Commit) |
| Aquilaris | Küstenlauf + neuer Sprint | offen |
| Kristallschluchten | Kristall-Sprint + neuer Rundkurs | offen |
| Malastare | Malastare-100, Methan-Derby | offen |

## Entscheidungen (ohne Rückfrage getroffen – der Auftrag lief am Stück)
| Frage | Entscheidung | Grund |
|---|---|---|
| Rückfragen vor dem Bau? | keine | der Auftrag ist ein direkter Bauauftrag mit Vorlage (Oovo IV) |
| Was heißt „wie Oovo IV"? | je Strecke: neues Layout mit Kreuzungen auf zwei Ebenen, **zwei Nebenstrecken von zwei verschiedenen Arten**, Länge um 13 km, dazu Dinge am Streckenrand, die es nur auf dieser Welt gibt | das ist, was die Oovo-Strecken von den alten unterscheidet |
| Dritte Art von Nebenstrecke | **Seitenschlucht** (`kind: 'gorge'`): offen, zwischen Schluchtwänden | auf Wüsten- und Felswelten passt ein Bergwerksstollen nicht überall; eine Schlucht ist dort das Naheliegende |
| Pfeiltafel und Flutlicht | an jeder Gabelung jeder Welt; außerhalb von Oovo IV folgt das Flutlicht der Tageszeit | ohne Ankündigung findet man die Gabelung bei 120 m/s nicht |
| Atmosphäre Tatooine | **Rennlager** am offenen Streckenrand, **Ausgucke** auf den Schluchträndern (auch der Seitenschluchten) | ein Renntag in der Wüste: Zelte, Wimpel, Lichterketten, Feuer |
| Kein Rotor, keine Schleuse neben einer Nebenstrecke | Set-Pieces liegen außerhalb der Hauptstrecken-Stücke, die eine Nebenstrecke umgeht | ein Gegner, der dort hineinfliegt, verliert ≈ 5 s – die Nebenstrecke wäre dann 6–9 s schneller statt 2–5 s |
| Neue Streckennamen | eigene Namen, keine Namen oder Level eines bestehenden Spiels | Vorgabe des Projekts |
| Länge der Ando-Prime-Strecken | beide ≈ 15 km (Tatooine: ≈ 13,5 km) | drei Kreuzungen und dazu eine eigene Schleife, in deren Innerem Seitenschlucht bzw. Stollen Platz haben |
| Atmosphäre Ando Prime | Rennlager und Ausgucke im Zeug einer Expedition (Schneekuppeln statt Zelten), **Schneestangen mit Lauflicht** an der offenen Strecke, **Polarlicht** am Nachthimmel | eine Rennstrecke im Schnee braucht Markierungen; das Polarlicht sieht man von jeder Stelle der Strecke |
| Hochbahn der Heulerschlucht | die lange Variante (2860 m, +3,3 s) statt der kurzen (1910 m, +4,9 s) | der Auftrag will „längere Alternativwege"; der Gewinn bleibt im Ziel von 2–5 s |
| Abstand der Schneestangen zur Fahrbahn | 9 m wie alles aus `ambience.ts`; dafür werden ihre Lampen ab 60 m nicht mehr kleiner gezeichnet | auf offenem Grund fliegt ein Pod über den Fahrbahnrand hinaus – durch eine Stange soll er nicht fliegen |
| Pushen | Tatooine und Ando Prime am 2026-12-06 nach `origin/nextgen-g` gepusht – **Entscheidung des Nutzers** („pushe schon einmal die beiden fertigen welten") | der Auftrag selbst bestellte nur Commits |
| Name des neuen Sprints der Vulkanwelt | **Aschefall-Sprint** (`ashfall`); der Stollen von Magma-Inferno heißt **Lavaröhre** | eigene Namen, keine Namen eines bestehenden Spiels |
| Graben neben jeder Straße der Vulkanwelt (`terrain.ts`) | **nicht geändert**; der Bausatz `lava` steht jenseits davon | der Graben prägt jedes Bild dieser Welt und hängt an mehreren Gelände-Prüfungen |
| Größe der Glutkegel | groß, bis 28 m | über den Graben hinweg sollen sie von der Fahrbahn aus zu sehen sein |
| Hochbahn des Aschefall-Sprints | bleibt bei +4,5 / +5,2 / +5,1 s (oberes Ende des Ziels von 2–5 s; die Unit-Grenze 1–6 s für Pod 0 hält) | Planer-Varianten mit längerem Weg waren nicht ausgewogener; ein 10 m höherer Buckel machte sie SCHNELLER (+5,0 / +5,3 / +5,2 s) |
| Dritte Rampe von Magma (Hüpfer bei `at: 0.9`) | **entfernt**, Magma hat zwei Rampen | der Builder setzte sie 500 m vor das Startfeld in eine Senke der Hügel (Sprung mit Boost 255 m, Unit-Prüfung rot); bei `at: 0.78` / `0.84` landete sie auf der Einmündung der Hochbahn und verdrängte diese |
| Nebenstrecken des Dschungelmonds | Sprint: Hochbahn + Seitenschlucht · neuer Rundkurs **Kronendach-Ring** (`canopy`): Hochbahn + Stollen; `canopy` steht am Ende von `TRACKS` (Index 14), alle Indizes bleiben | zwei Arten je Strecke, eigene Namen |
| Atmosphäre Dschungelmond | **Pfahldörfer** statt Rennlager, **Leuchtpilze** an der offenen Strecke (eigener Entwurf, junge Verwandte der Riesenpilze, die das Thema schon hatte); die Leuchtsporen als zweites Partikel-Sprite innerhalb von 8 Draw-Calls | das Dorf des Flussvolks passt in den Urwald; die Pilze zeigen bei Nacht, wohin die Strecke führt |
| Stollen des Kronendach-Rings | nicht am Sumpf (die Gabelung läge 128 Samples hinter einer Rampe), sondern bei Samples 4868 → 5702 | eine Rampe bleibt 150 Samples und mehr von einer Gabelung weg |
| Höhle des Dschungelfluss-Sprints | fünfte Schlucht-Strecke `[0.44, 0.495]`, Felsbogen auf 0.41 – die Höhle liegt jetzt auf dem geraderen Stück vor dem dritten Viadukt (3199–3441) | im überhöhten Bogen verfehlten die Gegner den Abzweig. Hingenommen: ein Standardtunnel rückte nach 4420–4690, der Gewinn der Seitenschlucht stieg von +4,1 … +5,1 auf +4,5 … +4,9 s |
| Hochbahn des Dschungelfluss-Sprints | bleibt bei +1,7 s für Pod 0 – unter dem Ziel von 2 s, innerhalb der Prüfgrenze 1–6 s | Pod 3 und 7 gewinnen +1,9 / +3,3 s |
| Nicht behoben, in `TODO.md` | Gegner verfehlen Höhlenabzweige bei hohem Tempo; der Stoß an der Hochbahn-Einfahrt des Magma-Inferno | beides betrifft Physik bzw. Builder aller Welten, nicht nur diese |
| Arbeitsweise | Prüfungen und Doku laufen über **Opus-Subagenten**, Entwurf und Spielcode bleiben in der Hauptsitzung – **Entscheidung des Nutzers** vom 2026-12-08: „nutze für die checks/doku Opus subagents." | – |

## Werkzeuge und Builder (für alle Welten)
- **`kind: 'gorge'`** in `TrackDef.alts` (`trackBuilder.ts`): gebaut wie ein Stollen ohne Dach – zwischen den beiden Stellen, an denen die Route 26 m von der Hauptstrecke weg ist, steigen Schluchtwände auf 80 % der Wandhöhe der Welt. Abstand zu jeder anderen Fahrbahn wie beim Stollen.
- **Planer `tools/ci/altplan.ts`** (neu): sucht zu einer Strecke Nebenstrecken, die alle Regeln des Builders einhalten, und misst auf Wunsch ihren Zeitgewinn. `forks=1` listet, wo Rampen, Lücken, Tunnel, Schluchten, offene Flächen, Gabelungen, Seen und Set-Pieces der gebauten Strecke wirklich liegen (der Builder verschiebt Rampen und Set-Pieces). Aufruf: `docs/regeln/tests.md`.
- **Pfeiltafel und Flutlicht für alle Welten** (`prison.ts`: `addPrison(…, withTowers = false)`): die Tafel steht neben der offenen Fahrbahn, sonst auf dem Schluchtrand (höchstens 40 m über der Fahrbahn), sonst an einem Ausleger unter einer Brücke; findet sich im üblichen Abstand kein Platz, näher oder weiter weg. `World.setLight(k)` (jedes Bild aus `Game.lightLevel`) dimmt das Flutlicht am Tag.
- **`tools/ci/routeRun.ts`**: `routeRun(…, trace)` ruft je Bild eine Funktion auf – so ließ sich finden, wo ein Gegner auf der Hauptstrecke 5 s verliert (Rotor).
- **Modul `src/game/ambience.ts`** (neu): was nur eine Welt am Streckenrand hat. `ambienceSpots` (rein, ohne three.js – die Unit-Prüfungen rechnen es für jede Strecke) sagt, wo etwas steht; `addAmbience` baut es. Bausätze je Thema (`AMBIENCE`): `camp` für Tatooine, `ice` für Ando Prime, `lava` für die Vulkanwelt, `jungle` für den Dschungelmond.
- **Neue Strecken stehen am Ende von `TRACKS`** (`ashfall` Index 13, `canopy` Index 14). In `tools/ci/unit.ts` braucht jede neue Strecken-ID einen Eintrag in der Karte `want` der Linsen-Prüfung; die Startfeld-Schleife läuft seit der Vulkanwelt über `TRACKS.length` statt über 13.

## Tatooine
### Was gebaut wurde
1. **Boonta-Kessel** (Rundkurs, 9,7 → 13,4 km, 1 → 3 Kreuzungen): eine große Acht mit zwei Kehrschleifen; das Viadukt liegt über dem eigenen Canyon-Tunnel. Abkürzung an der ersten Kurve (551 m). **Seitenschlucht** 2794 m und **Hochbahn** 2456 m – jede umgeht eine der beiden Schleifen.
2. **Dünenpass** (Sprint, 9,0 → 13,7 km, 1 → 2 Kreuzungen): von den Hochplateaus hinab, zwei Schleifen über und unter der eigenen Bahn, Zielsprung. **Seitenschlucht** 2179 m, **Stollen** 2286 m. Keine Abkürzung (`shortcuts: []`: sie läge im Weg des Stollens).
3. **Mos-Espa-Arena** (Rundkurs, 11,0 → 13,5 km, 1 → 2 Kreuzungen): Helix über dem eigenen Tunnel, innere Schleife, Westbogen. **Hochbahn** 2012 m von der ersten Kurve über Schlucht und Helix (70 m Buckel, kreuzt drei Fahrbahnen), **Stollen** 2459 m im Westbogen, Abkürzung quer durch die innere Schleife (591 m statt 988 m).
4. **Rennlager** (`ambience.ts`): auf offenem Grund neben der Hauptstrecke etwa alle 440 m – zwei bis drei Wimpelmasten mit einer Lichterkette dazwischen, ein Sonnensegel, Rundzelte, Feuerschalen auf Dreibeinen, Krüge und Kisten. Liegt der Grund tiefer als die Fahrbahn (meist: 1–13 m, hinter einer Felsreihe), sind die Masten um so viel länger und die Feuer brennen in Körben auf Pfosten: über die Fahrbahn ragt immer gleich viel.
5. **Ausgucke**: auf den Rändern der Schluchten der Hauptstrecke und der Seitenschluchten etwa alle 360 m – eine Reihe von drei bis vier Wimpelmasten mit Lichterketten und ein bis zwei Feuerkörben. Die Masten stehen 4 m hinter der Oberkante der Wand; ihr Fuß steht unter der Wandkappe im Gelände, das dort bis 18 m tiefer liegt.
6. **Licht:** die Lampen der Ketten glimmen am Tag (7 %) und leuchten bei Nacht (warmweiß, bernstein, rot, seegrün); die Feuer brennen immer; bei Nacht hellt jedes Feuer auf einem Dreibein den Boden um sich auf (ein Faktor auf das, was dort gezeichnet ist, kein echtes Licht). Nichts ist heller als 2,1 (Bloom-Schwelle).

### Zahlen
| Strecke | Länge | Nebenstrecke | Länge / umgangen | Gewinn (Pod 0 / 3 / 7) |
|---|---|---|---|---|
| Boonta | 13,36 km | Seitenschlucht | 2794 m | +3,2 s (Pod 0) |
| | | Hochbahn | 2456 m | +3,2 s (Pod 0) |
| Dünenpass | 13,65 km | Seitenschlucht | 2179 m | +2,1 / +1,6 / +2,8 s |
| | | Stollen | 2286 m | +3,5 / +3,1 / +3,5 s |
| Mos Espa | 13,51 km | Hochbahn | 2012 m / 2428 m | +1,9 / +2,4 / +2,1 s |
| | | Stollen | 2459 m / 2928 m | +1,9 / +3,2 / +2,2 s |
| | | Abkürzung | 591 m / 988 m | +3,9 / +3,8 / +4,7 s |

Lager und Ausgucke bei vollen Details (1,6): Boonta 15 + 19 · Dünenpass 18 + 17 · Mos Espa 19 + 11. Gebaut als 5–7 Draw-Calls und 32 000–37 500 Dreiecke je Strecke (bei Details 0,4: 10 500–11 000). Kein echtes Licht, keine Schatten außer vom Körper der Lager.

### Geprüft
- `npm run check` grün: 235 Unit-Prüfungen (neu: zwei `ambience:`; die `alts:`-Prüfungen gelten für jede Strecke, die Nebenstrecken hat), Pod-Audit, Simulation aller 13 Strecken.
- Im Harness (WebGPU, Laptop, Standbilder, Stufe „Hoch"): Boonta – Lager bei Tag und Nacht, Ausguck über dem Canyon bei Tag und Nacht, Seitenschlucht mit Ausguck, Hochbahn, Gabelung mit Flutlichtmast · Dünenpass – Stollen innen (Portalrahmen, Felsröhre, Deckenlampen) und von außen (befahrbares Deck mit Erdwall wie über jedem Standardtunnel) · Mos Espa – Hochbahn auf Doppelpfeilern.

### Nicht geprüft
- Von Hand gefahren ist nichts: ob man die Gabelungen bei 120 m/s findet, ob der 70-m-Buckel der Mos-Espa-Hochbahn fair ist, ob die Abkürzung von Mos Espa (≈ 4 s) zu viel bringt.
- Gabelungen direkt hinter einem Tunnel oder einer Brücke (Boonta: beide Nebenstrecken; Dünenpass: Stollen; Mos Espa: Stollen gleich hinter der Grand-Prix-Brücke) – die Pfeiltafel steht dort näher oder weiter weg als üblich.
- Lager und Ausgucke in Bewegung (Wimpel, Flammen, Flackern), auf „Ultra" und mit Schatten; die Bildrate.
- Pfeiltafel auf dem Schluchtrand und am Brückenausleger: nur über die Unit-Prüfungen, nicht als Bild.

## Ando Prime
### Was gebaut wurde
1. **Frostspalt-Ring** (Rundkurs, 9,5 → 15,0 km, 1 → 3 Kreuzungen): Start nach Osten, hinab in die Eishöhlen-Ebene, Ostschleife mit dem Pulverschneefeld, hohe Nordschleife zweimal über die eigene erste Gerade, Gletscherbrücke nach Westen, Südschleife mit dem Eissee, unter der Brücke zurück, verzweigte Eishöhle, weite Westkehre. **Seitenschlucht** 1590 m quer durch das Innere der Westkehre, **Hochbahn** 1612 m von der Spitze der Ostschleife hinauf auf die Nordschleife (spart die Kehre und die erste Kreuzung), Abkürzung 748 m statt 988 m.
2. **Heulerschlucht-Sprint** (Sprint, 7,2 → 14,8 km, 0 → 3 Kreuzungen): 116 Höhenmeter bergab. Eissee in der ersten Kurve, drei Schleifen über- und untereinander, zum Schluss ein U-förmiger Kessel mit dem Pulverschneefeld, Zielsprung. **Hochbahn** 2860 m – sie steigt 72 m und kreuzt drei Fahrbahnen –, **Stollen** 1828 m quer über die offene Seite des Kessels. Keine Abkürzung.
3. **Rennlager auf Ando Prime** (`ambience.ts`, Bausatz `ice`): dieselben Plätze wie auf Tatooine, aber im Zeug einer Expedition – **Schneekuppeln** mit Vorbau und erleuchtetem Eingang statt Zelten, Fässer und Kisten, Masten aus Metall mit Wimpeln in Orange, Rot, Gelb und Blau, Lichterketten in Kaltweiß, Eisblau, Bernstein und Seegrün, eine Feuerschale.
4. **Ausgucke** wie auf Tatooine auf den Rändern der Schluchten und der Seitenschlucht, in den Farben des Bausatzes.
5. **Schneestangen:** an jeder offenen Seite der Hauptstrecke alle 48 m (unter „Details" 1,25: alle 96 m) eine orange-schwarz gestreifte Stange 9,6 m hinter dem Fahrbahnrand, oben eine Lampe – links bernstein, rechts seegrün. Die Lampen blitzen nacheinander auf: ein **Lauflicht**, das der Strecke mit 240 m/s vorausläuft. Steht am Fahrbahnrand eine Felsreihe (fast überall), ragt die Stange 2,4 m über die Felsen.
6. **Polarlicht** (`sky.ts`): bei Nacht drei Vorhänge am Himmel – unten scharf und grün, nach oben violett auslaufend, in Strahlen gezogen, langsam wandernd. Es kommt und geht mit den Sternen; Wolken verdecken es.

### Zahlen
| Strecke | Länge | Nebenstrecke | Länge / umgangen | Gewinn (Pod 0 / 3 / 7) |
|---|---|---|---|---|
| Frostspalt | 15,02 km | Seitenschlucht | 1590 m / 2028 m | +2,4 / +2,7 / +3,1 s |
| | | Hochbahn | 1612 m / 2088 m | +3,7 / +3,9 / +4,1 s |
| | | Abkürzung | 748 m / 988 m | +0,8 / +0,3 s / nicht genommen |
| Heuler | 14,79 km | Hochbahn | 2860 m / 3188 m | +3,3 / +3,4 / +3,3 s |
| | | Stollen | 1828 m / 2248 m | +2,4 / +3,5 / +2,6 s |

Bei vollen Details (1,6): Frostspalt 18 Lager, 17 Ausgucke, 298 Schneestangen · Heuler 16 Lager, 10 Ausgucke, 237 Schneestangen. Gebaut als 7 Draw-Calls und 55 700 (Frostspalt) bzw. 43 300 Dreiecke (bei Details 0,4: 20 600 / 14 600). Das Polarlicht kostet keinen Draw-Call (es steht im Shader der Himmelskuppel).

### Geprüft
- `npm run check` grün: 237 Unit-Prüfungen (neu: `ambience: Ando Prime …`; die `alts:`-Prüfungen gelten jetzt auch für beide Eis-Strecken), Pod-Audit, Simulation aller 13 Strecken. Zwei alte Prüfungen hingen an festen Stellen des alten Frostspalt-Rings und messen jetzt woanders: Tempo im Pulverschnee auf dem (ebeneren) Feld der Heulerschlucht, Rutschen auf Eis auf dem ruhigsten Schneestück der Strecke.
- Simulation Heulerschlucht über 150 s: Hochbahn und Stollen je 5 × genommen und 5 × am Ende wieder verlassen, kein Ausfall.
- Im Harness (WebGPU, Laptop, Standbilder, Stufe „Hoch"): Frostspalt bei Nacht – Polarlicht über der Strecke, Lauflicht der Schneestangen, ein Lager aus der Nähe (Schneekuppel mit Lichtschein im Eingang, Feuerschale, Lichterkette) · Heulerschlucht bei Tag – Gabelung zum Stollen mit Flutlichtmast, Portal, Stollen innen, Hochbahn auf Pfeilern · Frostspalt bei Tag – offene Strecke in der Westschleife mit einer Schneestange (dunkle Streifen, Lampe gut zu sehen).

### Nicht geprüft
- Von Hand gefahren ist nichts: ob der 72-m-Buckel der Heuler-Hochbahn fair ist; ob man den Abzweig zum Stollen im Kessel findet (er liegt 160 m vor dem Pulverschneefeld).
- Das Lauflicht und das Polarlicht in Bewegung (nur Standbilder), auf „Ultra" und bei voller Auflösung; das Polarlicht hinter Wolken und bei Schneefall.
- Heulerschlucht bei Nacht; Seitenschlucht und Hochbahn des Frostspalt-Rings als Bild; die Schneestangen bei Tag nur an einer Stelle.
- Die Abkürzung des Frostspalt-Rings bringt wenig (+0,3 … +0,8 s), Pod 7 nimmt sie nicht.
- Im Frostspalt-Ring nahm in der 45-s-Simulation kein Gegner die Seitenschlucht (das Feld erreicht sie in der Zeit nicht); eine längere Simulation dieser Strecke steht aus.

## Vulkanwelt
### Was gebaut wurde
1. **Magma-Inferno** (Rundkurs, 9,71 → 14,81 km, 1 → 3 Kreuzungen, 22 Kurven): ein Plateau, durch das eine L-förmige Klamm schneidet. Der Hinweg läuft unten durch die Klamm (−13 m), der Rückweg oben auf dem Plateau (+20 … +22 m) und überbrückt sie dreimal (Höhenabstand 40 / 40 / 42 m). Lavasee im Südosten, Aschefeld im Norden, Höhlensystem mit fünf Kammern im Westbogen; zwei Rampen, beide mit Lücke (die dritte ist entfallen, Punkt 12). **Stollen „Lavaröhre"** (1646 m) unter dem Ufer des Lavasees, **Hochbahn** (2163 m) gerade über das Plateau, über Klamm und Viadukt, bis 57 m über dem Start. Eine Abkürzung (512 m statt 608 m), zwei Höhlenabzweige.
2. **Aschefall-Sprint** (Sprint, **neu**, Index 13 am Ende von `TRACKS`, Schwierigkeit 4, 14,77 km, 4 Kreuzungen, 22 Kurven): 122 Höhenmeter die Flanke des Vulkans hinab. Schleife 1 kommt unter der Startgeraden zurück; Schleife 2 ist der Rand eines Kraters, mit dem Aschefeld auf seinem Ostrand, und taucht unter der eigenen Bahn hindurch; hinter dem Lavasee kehrt die Strecke um und quert den Kraterboden, zweimal unter der Randstraße hindurch (Höhenabstand der vier Kreuzungen 39 / 42 / 44 / 56 m). Zwei Rampen mit Lücke (eine auf dem Kraterring, eine als Zielsprung), Höhle mit zwei Höhlenabzweigen. **Seitenschlucht** (1443 m) gerade durch Schleife 1, an der Höhle der Hauptstrecke vorbei, **Hochbahn** (1799 m) über den Kraterrand statt durch den Tunnel darunter. Keine Abkürzung.
3. **Set-Pieces außerhalb der umgangenen Stücke:** Magma – Rotor bei Sample 2670, Tor 3253, Felsbogen 805, Felsbrocken 3974; Aschefall – Rotor 4602, Tor 6714, Felsbogen 3840, Felsbrocken 4129.
4. **Rennlager als Vulkanwache** (`ambience.ts`, Bausatz `lava`): ein bis zwei **Schutzbunker** (halbe Tonnen aus Beton mit Rippen, ein dunkler Eingang mit kaltem Licht dahinter, eine Lampe über der Tür), eine Reihe aus drei **Hitzeschilden** (Goldfolie, auf Streben nach hinten gelehnt), eine Feuerschale, Fässer und Kisten, Masten mit Wimpeln und Lichterketten in kalten Farben (Kaltweiß, Eisblau, Gelb, Grün) – das einzig Kühle in einer roten Welt. **Ausgucke** auf den Schluchträndern wie auf den anderen Welten.
5. **Glutkegel** neben der offenen Strecke: 7 bis 28 m hoch, schwarze Schlacke, die zum ausgefransten Kraterrand hin dunkelrot wird, ein Krater mit glühenden Wänden und Lava darin, drei bis fünf **Glutadern** die Flanken hinab, ein Glühen über dem Krater, das immer an ist und langsam atmet, und eine **Lavafontäne** aus 16 glühenden Brocken je Kegel (unter „Details" 0,85: 10), die steigen und fallen. Ein Platz je 110 m offener Strecke, abwechselnd links und rechts; unter „Details" 1,25 fällt jeder zweite Kegel weg.
6. **Das Gelände der Vulkanwelt** (Ursache des roten Checks vom 2026-12-05: Magma 1 Rennlager, 0 Ausgucke, 0 Kegel; Aschefall nichts): `terrain.ts` schneidet neben JEDER Straße dieser Welt einen Graben – er beginnt 4 m hinter dem Fahrbahnrand und ist 14 m tief, wo er 30 m hinter dem Rand endet; auch hinter Schluchtwänden (das Massiv beginnt hinter dem Graben). Dahinter liegt das Land im Mittel 13 m unter der Fahrbahn (die Straße ist ein Damm), nur etwa 35 % davon liegen zwischen 9 m darunter und 8 m darüber. Die Zahlen standen als Literale in `terrain.ts`; jetzt sind sie die exportierte Konstante `LAVA_TRENCH = [4, 30, 14]`, und `ambience.ts` leitet daraus `LAVA_NEAR = 44 m` ab (Ende des Grabens + 14 m = eine Zelle des Geländenetzes auf der niedrigsten Geometrie-Stufe, 13,75 m – so breit wird die Stufe am Ende des Grabens als Hang gezeichnet).
7. **Aufstellung auf der Vulkanwelt:** nichts von einem Lager und kein Kegel steht näher als 44 m an einem Fahrbahnrand; die Mitte eines Lagers liegt 54–70 m hinter dem Rand. Die Masten eines Ausgucks stehen im Graben hinter der Schluchtwand und sind um so viel länger (Fuß bis `RIM_DEEP_LAVA` 64 m unter dem Rand; auf den anderen Welten 18 m). Ein Kegel steht auf dem tiefsten Grund unter ihm und ist um 0,9 × die Tiefe seines Fußes unter dem Fahrbahnrand höher, damit sein Krater 7–12 m über der Fahrbahn zu sehen ist (Fuß höchstens 18 m unter / 3 m über dem Fahrbahnrand, höchstens 28 m hoch). Ein Kegel nimmt der Landschafts-Deko seinen Platz weg (`world.ts`).
8. **Zeichnen:** Lampenart `−1` im Sprite `ambience:lamps` = Glühen über einem Krater (immer an, atmet, ohne harten Kern); neues Sprite `ambience:sparks` (Punkte, additiv) für die Brocken – der 8. Draw-Call des Moduls auf der Vulkanwelt und damit genau die Grenze der Unit-Prüfung (8 Draw-Calls, < 60 000 Dreiecke): für ein weiteres instanziertes Mesh ist auf dieser Welt kein Platz. Farben ≤ 2,1 (Bloom-Schwelle, Vorgabe: keine Überbelichtung).
9. **Nach den Harness-Bildern nachgebessert (2026-12-08):** die ersten Kegel waren 3–5 m über der Fahrbahn, blass und glatte Pyramiden – von der breiten Straße am Lavasee ein Punkt am Horizont. Jetzt: dunklere Schlacke (Albedo etwa 0,03, wie der Basalt), 12 Segmente und fünf Ringe mit ausgefranstem Rand und echtem Krater, höher (Krater 7–12 m über der Fahrbahn), kräftigere Fontäne (die Brocken verlassen die Lava mit 12–20 m/s); der Beton der Schutzbunker dunkler.
10. **Streckenwahl** (`src/ui/screens.tsx`): die Liste im Renn-Setup ist dichter – eine Zeile von 22 px je Strecke, 3 px Abstand –, damit 17 Strecken ohne Scrollen passen (Regel in `docs/regeln/ui.md`).
11. **Prüfungen** (`tools/ci/unit.ts`): `ashfall: false` in der Karte `want` der Linsen-Prüfung; die Startfeld-Schleife läuft über `TRACKS.length`; `ALT_TODO` = `jungle`, `aquilaris`, `crystal`, `malastare`, `methane`; neue Prüfung „ambience: Vulkanwelt – …", die allgemeinen `ambience:`-Prüfungen angepasst. `tools/ci/sim.ts`: Kommentar auf 14 Strecken.
12. **Dritte Rampe von Magma entfernt (2026-12-08).** Der erste volle `npm run check` hatte 238 Unit-Prüfungen grün und 1 rot: `jump: at full speed a ramp carries a pod 85–145 m …, with boost at most 190 m` – „magma ramp 7155: 255 m with boost (184 m/s, up 10.7 m/s; 106 m without)". Ursache: die dritte Rampe (`{ at: 0.9, len: 30, h: 2, gap: 0 }`, ein Hüpfer ohne Lücke) setzte der Builder auf Sample 7155, die letzte Gerade 500 m vor der Startlinie – `findStraight` (`trackBuilder.ts`) nimmt das geradeste Stück in ± 16 % der Runde um `at` und hält auf einem Rundkurs keinen Abstand zum Startfeld. Die Hügel (± 27 m) sind um jede Rampe (eben von 50 Samples davor bis 50 dahinter, dann über 100 Samples einblendend) und um das Startfeld (eben von Sample −30 bis 90, über 110 einblendend) abgeschaltet; dazwischen schnitten sie eine V-förmige Senke, 17 m tief, 300 m lang, −17 % hinab und +15 % hinauf. Ein Pod mit Boost hob an der Rampe ab, die Straße fiel unter ihm weg, und er flog 255 m (1,42 s) in die Senke. **Lösung:** Magma hat nur noch zwei Rampen (`at: 0.2` und `0.6`, je 2,6 m hoch mit 44 m Lücke; Samples 2068 und 3806). Versucht und verworfen: die dritte Rampe bei `at: 0.78` / `0.84` – der Builder setzte sie auf Sample 6071 / 6075, genau auf die Einmündung der Hochbahn (6082), und ließ diese Nebenstrecke weg („fork or merge is not on plain road"). Ohne die Rampe fällt die Straße gleichmäßig vom Höhlenausgang (+18 m bei Sample 6780) auf −21 m bei Sample 7270 (−2 … −5 %) und steigt auf 200 m um 21 m (bis 15 %) auf die Startgerade. Nebenwirkung: die beiden Standardtunnel rückten 156 Samples nach hinten (jetzt 4024–4198 und 4348–4544; der zweite endet 244 statt 88 Samples vor der Gabelung der Hochbahn bei 4788). Alles andere blieb (N, Länge, Kreuzungen, Set-Pieces, Nebenstrecken, Abkürzung, Höhle 6295–6767); der erste Höhlenabzweig misst 439 statt 440 m.

### Wie das Layout des Aschefall-Sprints gefunden wurde
- Entwurf 1: der Planer fand auf Schleife 1 weder Stollen noch Seitenschlucht – dort lag das Aschefeld (breite Fahrbahn), dazu ein Tunnel und eine Rampe.
- Entwurf 2: der Lavasee landete auf Schleife 1, und das Segment des Kraterrands wurde keine offene Fläche (sein Nachbarsegment kam der Querung bis auf 135 m nahe).
- Entwurf 3: der See landete auf dem Kraterrand – der längste saubere breite Lauf bekommt den See.
- Entwurf 4: 16,34 km, weil der Builder jedem Segment ab 330 m einen Mäander anfügt → alle x und z mit 0,93 skaliert.
- Regeln daraus: `docs/regeln/strecken.md` → „Nebenstrecken" Punkt 6 (2026-12-08).

### Zahlen
| Strecke | Länge | Nebenstrecke | Länge / umgangen | Gewinn (Pod 0 / 3 / 7) |
|---|---|---|---|---|
| Magma | 14,81 km (N = 7404) | Lavaröhre (Stollen) | 1646 m / 2068 m (0,80), Samples 548 → 1582, 1356 m überdacht, engste Kurve R 93 m | +2,3 / +2,8 / +2,9 s |
| | | Hochbahn | 2163 m / 2588 m (0,84), Samples 4788 → 6082, R 195 m | +3,2 / +3,3 / +3,3 s |
| | | Abkürzung | 512 m / 608 m | – |
| Aschefall | 14,77 km (N = 7383) | Seitenschlucht | 1443 m / 1968 m (0,73), Samples 1168 → 2152, R 112 m | +4,0 / +4,0 / +4,4 s |
| | | Hochbahn | 1799 m / 2208 m (0,81), Samples 5388 → 6492, R 214 m | +4,5 / +5,2 / +5,1 s |

- Magma: Höhe −32 … +57 m; Höhlensystem 944 m (Samples 6295–6767), Höhlenabzweige 439 m und 233 m; zwei Rampen (Samples 2068, 3806); Standardtunnel 4024–4198 und 4348–4544; Lavasee Samples 885–1393, Aschefeld (breit) etwa 3400–4004.
- Aschefall: Höhe −68 … +89 m; Höhle 944 m, Höhlenabzweige 437 m und 215 m; Aschefeld Samples 2962–3554, Lavasee 4807–5264.
- 150-s-Simulation: Magma (2026-12-08, endgültiges Layout) – kein Ausfall, Lavaröhre 12 × genommen, Hochbahn 3 ×, Schnitt 122 m/s · Aschefall (2026-12-05) – kein Ausfall, Seitenschlucht 6 ×, Hochbahn 7 ×, Schnitt 98 m/s.
- 45-s-Simulation im `npm run check` (2026-12-08): Magma kein Ausfall, 120 m/s, Lavaröhre 8 ×, Hochbahn 0 × · Aschefall kein Ausfall, 129 m/s, Seitenschlucht 6 ×, Hochbahn 0 × (die Gabelungen der Hochbahnen liegen 9,6 bzw. 10,8 km hinter dem Start – so weit kommt das Feld in 45 s nicht).
- Bei vollen Details (Probe ohne andere Deko): Magma 16 Rennlager, 10 Ausgucke, 38 Glutkegel · Aschefall 17 Rennlager, 10 Ausgucke (4 auf den Rändern seiner Seitenschlucht), 36 Glutkegel. Im Harness (Details 1, andere Deko belegt Plätze): Magma 12 Rennlager, 3 Ausgucke, 11 Glutkegel, 8 Draw-Calls, 14 630 Dreiecke.

### Geprüft
- `npm run check` grün (2026-12-08, zweiter Lauf; der erste war rot an der dritten Rampe von Magma, Punkt 12): alle 239 Unit-Prüfungen (neu: `ambience: Vulkanwelt – …`; die `alts:`-Prüfungen gelten jetzt auch für Magma und Aschefall), Pod-Audit (14 Pods), Simulation aller 14 Strecken.
- Simulation und Zeitgewinn der Nebenstrecken: siehe „Zahlen".
- Im Harness (in-app-Browser, WebGPU, Laptop, 1280 × 720, Bilder angesehen am 2026-12-08): Magma-Inferno bei Tag (Standardlicht der Welt, „Smog") – ein Glutkegel aus 38 m und von der Fahrbahn, ein Rennlager aus der Nähe und von der Fahrbahn, ein Ausguck von der Fahrbahn · Aschefall-Sprint bei Nacht – ein Glutkegel mit seiner Lavafontäne. Beide Strecken laden im Harness (je etwa 28 s) ohne Fehler.
- Nach dem Entfernen der Rampe (2026-12-08, gleiche Umgebung, Magma bei Tag): die Lavaröhre von innen (Basaltröhre mit glühenden Rissen, Leuchtstreifen am Boden, Lampen an der Decke), die Hochbahn von ihrem Deck, die Hauptstrecke vor beiden Gabelungen, der Tunnel hinter dem Aschefeld (Portal von Sample 3920), das Tal vor dem Start von Sample 7090 und 7240. Kein Fehler gesehen.
- Aschefall-Sprint bei Nacht (2026-12-08, gleiche Umgebung): die Seitenschlucht von innen (Basaltwände mit glühenden Rissen, der Mond darüber), die Hochbahn von ihrem Deck, ein Rennlager aus 34 m (Schutzbunker, Wimpelmast, Lichterkette, die Feuerschale brennt), die Querung des Kraterbodens von Sample 5700. Kein Fehler gesehen. Die blassen gepunkteten Säulen, die in den Nachthimmel der Vulkanwelt steigen, stammen nicht aus `ambience.ts` (sie bleiben, wenn `ambience:sparks` ausgeblendet ist; der nächste Glutkegel stand 880 m entfernt) – sie gehören zur Deko, die die Welt schon vorher hatte.

### Nicht geprüft
- Von Hand gefahren ist nichts; ob man die Gabelungen bei 120 m/s findet.
- Die 45-s-Simulation des Checks erreicht beide Hochbahnen nicht (0 × genommen); genommen werden sie nur in den 150-s-Läufen (Magma 3 ×, Aschefall 7 ×).
- Die Glutkegel auf der niedrigsten Geometrie-Stufe (ihr Fuß verlässt sich darauf, dass das Gelände 44 m und mehr von der Fahrbahn so gezeichnet wird, wie das Höhenfeld sagt).
- Die Lavafontäne und das Atmen des Glühens in Bewegung (nur Standbilder).
- Die Streckenwahl mit 14 bzw. 17 Zeilen im Browser (`data-fit-shrunk`, Erreichbarkeit mit dem Gamepad) – geplant für den Abschluss, wenn alle 17 Strecken da sind.
- Bildrate am Gaming-PC (keine FPS gemessen; der Laptop ist nur der Entwicklungsrechner).
- Die Hochbahn des Aschefall-Sprints bringt dem Gegner bis +5,2 s – das obere Ende des Ziels.

## Dschungelmond
### Was gebaut wurde
1. **Dschungelfluss-Sprint** (`jungle`, Index 4, Sprint, Schwierigkeit 3; neu gebaut, 14,35 km, 3 Kreuzungen, 18 Kurven): ein Fluss vom Hochland ins Delta, 104 m hinab mit einem Anstieg von 40 m in der Mitte. Schleife 1 kommt unter ihrer eigenen Einfahrt zurück; die Viadukt-Schleife steigt und fliegt über die Flussschlucht, durch die sie kam (das Kennzeichen der alten Strecke); der letzte Abstieg taucht unter der ersten Geraden nach Osten hindurch. Sumpf auf der Südseite von Schleife 1, Kiesbank am nördlichen Abstieg. Höhle mit Höhlenabzweig, zwei Rampen mit Lücke (die zweite als Zielsprung). **Hochbahn** (2522 m) steigt auf 80 m und kreuzt die Hauptstrecke dreimal, **Seitenschlucht** (1984 m) mit drei Ausgucken auf ihren Rändern. Keine Abkürzung. Alle x und z = gezeichnetes Layout × 0,8.
2. **Kronendach-Ring** (`canopy`, **neu**, Index 14 am Ende von `TRACKS`, Rundkurs, Schwierigkeit 3; 14,72 km, 3 Kreuzungen, 21 Kurven): drei Schleifen in einer Reihe. Der Hinweg webt durch sie hindurch – an der ersten Kreuzung über den Rückweg (ein Viadukt in den Wipfeln, +30 m), die Flusswendel hinab (ein voller Kreis, der 30 m tiefer unter der eigenen Einfahrt hindurchführt) und an der dritten durch den Flusstunnel unter dem Rückweg. Sumpf am Fluss in der Ostschleife, Kiesbank in der Westschleife, Höhle mit Höhlenabzweig. **Hochbahn** (2926 m) über die Start-Ziel-Gerade, **Stollen** (1335 m). Keine Abkürzung.
3. **Set-Pieces außerhalb der umgangenen Stücke:** Sprint – Felsbogen 3018, Felsbrocken 576 und 5544 (die Felsbrocken auf `0.075` und `0.77` verlegt: keiner an einer Gabelung oder Einmündung) · Kronendach – Felsbogen 1557, Felsbrocken 4669.
4. **Pfahldorf** (`ambience.ts`, Bausatz `jungle`; ersetzt das Rennlager): das Dorf des Flussvolks – eine bis zwei **Pfahlhütten** (Boden 2,3–2,9 m über dem Grund, an einem Hang bis 6,5 m mehr; Wände aus Rohr, erleuchtete Tür, zweistufiges Dach aus Palmblättern mit einem Stoffband, Leiter, Laterne), ein **Einbaum** auf zwei Stämmen zwischen den Hütten, eine Feuerschale, Körbe und Kisten, Bambusmasten mit Wimpeln und Laternenketten in Bernstein, Pink, Jade und Weiß. **Ausgucke** auf den Schluchträndern wie auf den anderen Welten.
5. **Leuchtpilze** neben der offenen Strecke: alle 48 m ein Büschel, abwechselnd links und rechts (unter „Details" 1,25 jedes zweite) – ein großer Pilz (5,5–8,5 m über der Fahrbahn zu sehen, höher, wo eine Felsreihe davor steht) und zwei kleine; Hutradius mindestens 30 % der Höhe; Jade oder Violett, in Folgen von fünf Büscheln. Die Lamellen leuchten, eine Lampe unter dem Hut atmet (am Tag 22 % ihrer Nachthelligkeit), aus dem großen steigen **Leuchtsporen** (neues Sprite `ambience:spores`, am Tag 30 %). Sie sind junge Verwandte der 70 Riesenpilze, die das Thema schon hatte (`props.ts`). Ein Pilz nimmt der Landschafts-Deko seinen Platz weg (`world.ts`).
6. **Nachgebessert:** der Einbaum war wie das dritte Zelt der anderen Bausätze gebaut („nur wo der dritte Mast nicht stehen kann") und lag deshalb in keinem Dorf; jetzt liegt er immer zwischen den Hütten vor dem dritten Mast.
7. **Bausatz verschlankt (2026-12-08):** in der Unit-Prüfung lag der Dschungelfluss-Sprint bei Details 1,6 über der Grenze (62 955 Dreiecke, erlaubt < 60 000). Geändert hat sich nur die Geometrie des Bausatzes `jungle` in `ambience.ts` – keine Konstante, keine Aufstellung, keine Anzahl: Pfahlhütte – Stelzen vierseitig (vorher fünf), die beiden Streben und die Sprossen der Leiter dreiseitige offene Zylinder (vorher Kästen mit je 12 Dreiecken), die Holme der Leiter vierseitige offene Zylinder (vorher Kästen), die dunkle Tür eine Fläche (vorher ein Kasten); Einbaum – seine beiden Stämme ohne Stirnflächen; Leuchtpilz – die KLEINEN eines Büschels mit sechsseitigem Hut und Lamellen (der große: sieben) und vierseitigem Stiel (der große: fünf).
8. **Builder: `LEGACY_WIDTHS`** (`trackBuilder.ts`): bisher setzte `buildTrack` ein Sample nach dem Bruchteil der Runde auf die Spline (`getPointAt`), las seine Breite aber nach demselben Bruchteil von den Kontrollpunkten ab – als lägen die Punkte gleichmäßig über die Runde verteilt. Wo sie das nicht tun, lag eine offene Fläche (Breite × 1,9) Hunderte Meter neben dem Segment, das `controlPoints` für sie gewählt hatte: im ersten Entwurf des neuen Dschungelfluss-Sprints 1,1 km davor, auf dem Viadukt – eine Brücke von 108 m Breite. Jetzt kommen Ort und Breite aus demselben Spline-Parameter. Die 13 Strecken, die vorher gebaut waren (auch die schon überarbeiteten), stehen in `LEGACY_WIDTHS` und behalten die alte Lesart Bit für Bit (Seen, Gabelungen und Set-Pieces sind darauf abgestimmt); eine Strecke verlässt die Liste nur, wenn sie neu gebaut wird.
9. **Werkzeuge** (Notizdateien in `tools/ci/out/`, nicht in Git): `_spd`, `_land`, `_forkhw`, `_forkbump`, `_kick`, `_brtrace`, `_simtrace` – `docs/regeln/tests.md`.

### Gabelungen, die einen Pod hochwerfen
- Ein Pod wechselt dort auf die Nebenstrecke, wo er den Fahrbahnrand überquert, und nimmt sofort die Höhe der neuen Straße an. Die ersten und letzten 20 Samples einer Nebenstrecke liegen auf der Geraden zwischen ihren beiden Enden, die Hauptstrecke behält ihr eigenes Gefälle – wo beide auseinandergehen, ist eine Stufe.
- Gemessen: die erste Gabelung des neuen Sprints lag auf dem Übergang einer offenen Fläche (halbe Breite 40 → 52 m): +40,6 m/s in einem Bild, 3 s Flug – verlegt. Die Hochbahn-Einfahrt des Magma-Inferno (Gabelung auf 14 % Gefälle): Stufe 2,3 m, +60 m/s, Hüpfer 13 m / 1,1 s – nicht behoben (`TODO.md`). Gute Gabelungen stoßen 0,3–7 m/s.
- Regel und Messwerkzeug (`_forkbump`): `docs/regeln/strecken.md` → „Nebenstrecken".

### Zahlen
| Strecke | Länge | Nebenstrecke | Länge / umgangen | Gewinn (Pod 0 / 3 / 7) |
|---|---|---|---|---|
| Dschungelfluss | 14,35 km (N = 7192) | Hochbahn | 2522 m / 2928 m (0,86), Samples 1408 → 2872, bis y 80, R 112 m | +1,7 / +1,9 / +3,3 s |
| | | Seitenschlucht | 1984 m / 2468 m (0,80), Samples 3808 → 5042, steilste 7 %, R 141 m | +4,5 / +4,8 / +4,9 s |
| | | Höhlenabzweig | 387 m / 408 m | Pod 0 verfehlt ihn / −1,7 / −0,8 s |
| Kronendach | 14,72 km (N = 7376) | Hochbahn | 2926 m / 3228 m (0,91), Samples 1438 → 3052, R 94 m | +5,0 / +4,8 / +4,6 s |
| | | Stollen | 1335 m / 1668 m (0,80), Samples 4868 → 5702, 1064 m überdacht, R 125 m | +2,4 / +2,6 / +2,0 s |
| | | Höhlenabzweig | 380 m / 408 m | −0,8 / −1,7 / −1,4 s |

- **Dschungelfluss:** Kreuzungen Brücke über Tunnel, Höhenabstand 47 / 40 / 46 m; y −57 … 83 m; 1700 m offene Flächen (Sumpf 883–1368, Kies 3938–4404). Tunnel 376–507, 1985–2106, 2308–2427, 4420–4690, 6015–6131 · Höhle 3199–3441 · Brücken 645–777, 2131–2258, 3603–3733 · Rampen 2494 (Lücke 44 m: Flug 99 m bei vollem Tempo, 112 m mit Boost) und 7050 (Lücke 48 m: 120 / 147 m).
- **Kronendach:** zwei Viadukte (Höhenabstand 41 / 39 m) und eine Brücke über einem Tunnel (42 m); y −29 … 47 m; 2132 m offene Flächen (mit Sumpfbecken). Tunnel 832–1040, 4984–5235, 6738–6873 · Höhle 6023–6265 · Brücken 1614–1761, 2057–2214, 5771–5898 · Rampen 3765 (Lücke 44 m: 117 / 144 m) und 6651 (Hüpfer ohne Lücke: 131 / 168 m). Die Hochbahn führt über die Start-Ziel-Gerade (dort `underpass` auf den Samples 7294–7375 und 0–6; Startlinie bei Sample 30).
- Ein Höhlenabzweig ist wie überall langsamer als die Hauptstrecke.
- 150-s-Rennen (11 Pods): Dschungelfluss – kein Ausfall, längster Flug 1,1 s, Hochbahn 6 × genommen / 6 × am Ende verlassen, Seitenschlucht 7 × / 7 ×; die Tabelle zeigt „Schnitt = langsamster = 95 m/s" – ein Artefakt: sind alle Pods eines Sprints im Ziel, ist die Zahl Länge / 150 s (ein Gegner allein fliegt 120–137 m/s). Kronendach – kein Ausfall, Schnitt 124 m/s, langsamster 114 m/s, längster Flug 1,4 s, Hochbahn 10 × genommen (6 × am Ende verlassen), Stollen 7 × / 7 ×.
- Bausatz, **wie die Unit-Prüfung misst** (ohne belegte Flächen, Notizdatei `_kinds`): Details 1,6 – Dschungelfluss 57 865 Dreiecke (vor der Verschlankung 62 955), Kronendach 49 164 (vorher 54 230); Details 0,4 – Dschungelfluss 20 333, Kronendach 17 530; je 8 Draw-Calls. Ohne belegte Flächen steht mehr als im Spiel: Dschungelfluss 22 Dörfer, 13 Ausgucke, 38 Hütten, 22 Einbäume, 418 Pilze in 146 Büscheln · Kronendach 20 Dörfer, 6 Ausgucke, 37 Hütten, 18 Einbäume, 407 Pilze. Zum Vergleich bei 1,6: Boonta 34 916, Frostspalt 55 704, Magma 36 686. Grenze: ≤ 8 Draw-Calls, < 60 000 Dreiecke.
- Bausatz **im Spiel** (Browser, mit belegten Flächen): nach der Verschlankung Dschungelfluss auf „Ultra" 8 Draw-Calls / 27 469 Dreiecke · vor der Verschlankung: Harness-Details – Dschungelfluss 8 / 19 681 (15 Dörfer und Ausgucke, 23 Hütten, 107 Pilze), Kronendach 8 / 21 240; „Ultra" (Details 1,6) – Kronendach 8 / 34 879 (16 Dörfer, 28 Hütten, 16 Einbäume, 246 Pilze), Dschungelfluss ≈ 30 000.

### Geprüft
- Im Harness (in-app-Browser, WebGPU, Laptop, 2026-12-08), beide Strecken bei Tag und Nacht: Hochbahn über dem Kronendach und über der Start-Ziel-Geraden, Seitenschlucht mit den Wimpeln der Ausgucke, Höhlenportal und Mündung des Höhlenabzweigs, Portal und Inneres des Stollens, Dörfer bei Tag und mit Laternenketten bei Nacht, leuchtende Büschel mit Sporen bei Nacht, ein Dorf mit seinem Einbaum auf „Ultra".
- `npm run check` grün (2026-12-08, zweiter Lauf): Typecheck, alle 244 Unit-Prüfungen, Pod-Audit, Simulation aller 15 Strecken („All tracks passed"). 45-s-Zeilen: Dschungelfluss – kein Ausfall, Schnitt 114 m/s, langsamster 103 m/s, längster Flug 1,1 s · Kronendach – kein Ausfall, Schnitt 124 m/s, langsamster 108 m/s, längster Flug 1,2 s. In 45 s erreichen die Gegner nur die erste Nebenstrecke (Hochbahn: Dschungelfluss 5 ×, Kronendach 7 ×); beide Nebenstrecken decken die 150-s-Rennen ab.
- Der erste Lauf war in genau einer Prüfung rot: `ambience: the camps of a track are built as at most eight draw calls and fewer than 60 000 triangles; …` – „jungle at detail 1.6: 62955 triangles" (die Prüfung baut den Bausatz ohne belegte Flächen). Grün nach der Verschlankung (Punkt 7).
- Nach der Verschlankung im Harness auf „Ultra" angesehen: ein Dorf mit zwei Hütten, Leiter, Streben und Einbaum, ein Büschel Pilze – sehen aus wie vorher.
- Zeitgewinn, Rennen und Bausatz: siehe „Zahlen".

### Nicht geprüft
- Von Hand gefahren ist nichts; die Strecken in der echten App am Gaming-PC (keine Bildrate gemessen).
- Pod 0 verfehlt die Mündung des Höhlenabzweigs im Dschungelfluss-Sprint (`TODO.md`).
- Die Hochbahn des Dschungelfluss-Sprints bringt Pod 0 nur +1,7 s (unter dem Ziel von 2 s).
- Lauf der Leuchtsporen und Atmen der Pilzlampen in Bewegung (nur Standbilder).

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
| Ando Prime | Frostspalt-Ring, Heulerschlucht-Sprint | **fertig** (zweiter Commit) |
| Vulkanwelt | Magma-Inferno + neuer Sprint | offen |
| Dschungelmond | Dschungelfluss-Sprint + neuer Rundkurs | offen |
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

## Werkzeuge und Builder (für alle Welten)
- **`kind: 'gorge'`** in `TrackDef.alts` (`trackBuilder.ts`): gebaut wie ein Stollen ohne Dach – zwischen den beiden Stellen, an denen die Route 26 m von der Hauptstrecke weg ist, steigen Schluchtwände auf 80 % der Wandhöhe der Welt. Abstand zu jeder anderen Fahrbahn wie beim Stollen.
- **Planer `tools/ci/altplan.ts`** (neu): sucht zu einer Strecke Nebenstrecken, die alle Regeln des Builders einhalten, und misst auf Wunsch ihren Zeitgewinn. `forks=1` listet, wo Rampen, Lücken, Tunnel, Schluchten, offene Flächen, Gabelungen, Seen und Set-Pieces der gebauten Strecke wirklich liegen (der Builder verschiebt Rampen und Set-Pieces). Aufruf: `docs/regeln/tests.md`.
- **Pfeiltafel und Flutlicht für alle Welten** (`prison.ts`: `addPrison(…, withTowers = false)`): die Tafel steht neben der offenen Fahrbahn, sonst auf dem Schluchtrand (höchstens 40 m über der Fahrbahn), sonst an einem Ausleger unter einer Brücke; findet sich im üblichen Abstand kein Platz, näher oder weiter weg. `World.setLight(k)` (jedes Bild aus `Game.lightLevel`) dimmt das Flutlicht am Tag.
- **`tools/ci/routeRun.ts`**: `routeRun(…, trace)` ruft je Bild eine Funktion auf – so ließ sich finden, wo ein Gegner auf der Hauptstrecke 5 s verliert (Rotor).
- **Modul `src/game/ambience.ts`** (neu): was nur eine Welt am Streckenrand hat. `ambienceSpots` (rein, ohne three.js – die Unit-Prüfungen rechnen es für jede Strecke) sagt, wo etwas steht; `addAmbience` baut es. Bausätze je Thema (`AMBIENCE`); bisher `camp` für Tatooine.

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


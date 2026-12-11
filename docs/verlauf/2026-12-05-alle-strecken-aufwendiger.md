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
| Dschungelmond | Dschungelfluss-Sprint, Kronendach-Ring (neu) | **fertig** (Commit `07607b9`); Kronendach-Ring am 2026-12-11 als „Krone" neu gezeichnet (Abschnitt unten) |
| Aquilaris | Aquilaris-Küstenlauf, Hufeisenriff-Sprint (neu) | **fertig** (`5cfebcd`, gepusht) – danach **Pause** auf Wunsch des Nutzers, beendet am 2026-12-11 („mach weiter") |
| Kristallschluchten | Kristallschlucht-Sprint, Prismen-Ring (neu) | **fertig** (Commit `a193b6c`, nicht gepusht) |
| Malastare | Malastare-100-Sprint, Methan-Derby | **fertig** (2026-12-11, der Commit nach `a193b6c`, nicht gepusht) – damit ist der Auftrag abgeschlossen (Abschnitt „Abschluss") |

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
| Jede Strecke ein eigener Umriss | vor dem Festlegen eines Layouts wird es mit der Übersicht aller Strecken verglichen (`tools/ci/outlines.ts`, `tools/ci/outlineSim.ts`, jetzt im Repo) | Rückmeldung des Nutzers 2026-12-07/08 zum ersten Aquilaris-Entwurf (einer weiteren liegenden Acht): „warum sieht der strecken verlauf fast identisch zu dem vom dschungelplaneten?" und „Boonta-Kessel sieht auch so aus." |
| Formenplan | Boonta-Kessel bleibt die liegende Acht · Aquilaris-Küstenlauf = Kleeblatt · Hufeisenriff-Sprint = Hufeisen mit Locke · Kronendach-Ring (in `07607b9` ebenfalls eine liegende Acht) bekommt NACH der Pause einen eigenen Umriss – am 2026-12-11: **Krone** · Ideen für den Rest: Kristall-Rundkurs = vierzackiger Stern oder Chevron, Kristall-Sprint = Zickzack, Malastare-Sprint = Haken, Methan-Derby = Stadion-Oval mit Innenfeld | eine Form je Strecke, die man auf der Karte wiedererkennt |
| Neue Art von Nebenstrecke für Aquilaris | **Seeröhre** (`kind: 'tube'`): eine Glasröhre unter dem Meer wie die Röhren der Hauptstrecke | die Welt hat ein Meer und schon Unterwasserröhren; ein Stollen im Fels passt nicht auf Inseln |
| Nebenstrecken von Aquilaris | Küstenlauf: Seeröhre unter der Lagune + Seebrücke über die Hafenbucht · Hufeisenriff: Riffkanal (Seitenschlucht) durch die Insel + Seeröhre unter der Bucht | zwei Arten je Strecke |
| Name des neuen Sprints | **Hufeisenriff-Sprint** (`reef`, Index 15 am Ende von `TRACKS`), die Bucht heißt Perlbucht | eigene Namen |
| Atmosphäre Aquilaris | **Posten der Küstenwache** am Strand statt Rennlager, **Leuchtbaken** an der offenen Strecke (rot links, grün rechts wie ein Fahrwasser) | an der Küste markiert man ein Fahrwasser; bei Nacht zeigen die blinkenden Baken den Weg |
| Ausgucke auf Aquilaris | **keine** – der Bausatz `sea` hat keine Ausgucke; die Unit-Prüfung nimmt ihn mit Namen aus (`noLook`) | der Riffkanal hat zwar Wände bis 29 m, aber das Land neben seinen Rändern fällt zum Meer ab („lookout mast: land far below the rim") |
| Pause nach Aquilaris | nach dieser Welt: committen, `nextgen-g` pushen, Pause – **Entscheidung des Nutzers** vom 2026-12-08: „mache nach aquilaris erstmal pause und commite/pushe das ganze als zwischenstand." | – |
| Umriss des Kronendach-Rings (2026-12-11) | **Krone**: eine Basis am Fluss, drei Zacken mit einer Schleife auf jeder Spitze | der Nutzer will je Strecke einen eigenen, klar unterscheidbaren Umriss; die drei Schleifen in einer Reihe lagen wie der Boonta-Kessel als liegende Acht |
| Länge des Kronendach-Rings | von 14,7 auf 15,6 km | die Täler zwischen den Zacken wurden vertieft, damit beide Nebenstrecken etwa 1,5 km erreichen |
| Hochbahn des Kronendach-Rings | kreuzt ÜBER die Hauptstrecke, statt im Tal zu bleiben | jeder Kandidat im Tal lief entweder lange 36 m neben der Hauptstrecke her oder hatte an der Einmündung eine Kurve von 70–80 m |
| Kristallschlucht-Sprint (2026-12-11) | 13,6 km statt 8,9 km, die Abkürzung entfällt, die Kristallhöhle rückt vor das Ziel, eigener Umriss **Spitzbogen mit Querbalken** | „wie Oovo IV" und ein Umriss, der keiner anderen Strecke gleicht |
| Neuer Rundkurs der Kristallschluchten | **Prismen-Ring** (`prism`): Sechseck mit zwei inneren Wendeln, Startfeld auf der Südostseite, Spiegelsee vor der Westwendel, beide Sprünge auf dem Plateau; sein Stollen schlängelt sich absichtlich (Verhältnis 0,88), damit der Gewinn bei etwa 3 s bleibt | eigener Name; der Querschnitt eines Bergkristalls passt zur Welt |
| Lenkung der Gegner an Gabelungen | **im Spielcode für alle Strecken geändert** (`physics.ts → aiInputs`): ein Gegner, der auf eine Nebenstrecke abbiegt, zielt auf die Nebenstrecke selbst | an der Südgabelung des Prismen-Rings flog er in die Nase des Keils (127 → 77 m/s); nach der Änderung verloren sieben Gabelungen ihren Wandkontakt, keine bekam einen |
| Bausatz der Kristallschluchten | **Schürferlager** und **Wegkristalle** statt noch mehr natürlicher Kristalle; Limette als Farbe der Lager; die Welle der Wegkristalle läuft gegen das Rennen | die Welt hat schon natürliche Kristalle (Deko, Bodendecker, Wahrzeichen) – am Weg steht deshalb etwas GEMACHTES; Limette ist die eine Farbe, die diese violette Welt nicht hat |
| Umrisse von Malastare (2026-12-11) | Malastare-100-Sprint = **eckige Spirale**, Methan-Derby = **Kreuz** – ersetzt „Haken" und „Stadion-Oval" des Formenplans | beide wären Vettern bestehender Umrisse geworden; Spirale und Kreuz sind rechtwinklig wie die Rohrtrassen einer Raffinerie und gleichen keiner anderen Strecke (höchste Ähnlichkeit 0,594 / 0,485) |
| Kreuzungen auf Malastare | der Sprint kreuzt sich einmal, das Methan-Derby nie (nur seine Hochbahn fliegt einmal über die Hauptstrecke) – damit kreuzen sich 16 von 17 Strecken, die Ausnahme ist jetzt `methane` (vorher das alte `malastare`) | ein Kreuz, das seinen Umriss abfährt, hat keine Stelle, an der es sich kreuzen könnte |
| Abkürzungen von Malastare | **beide entfallen** (`shortcuts: []`), die Nebenstrecken ersetzen sie; der TODO-Punkt „Methan-Derby: die Abkürzung trifft nicht jeder Gegner" ist damit hinfällig | zwei Nebenstrecken je Strecke wie auf jeder anderen Welt |
| Nebenstrecken von Malastare | Sprint: Hochbahn + Stollen · Rundkurs: Seitenschlucht + Hochbahn | so zeigt Malastare alle drei Arten von Nebenstrecke an Land |
| Bausatz von Malastare | **Pumpstationen** mit einem Fackelturm statt Glutschale und drittem Mast; blaue **Gasfackeln** an der Strecke; **Irrlichter** als Flammen auf den beiden Seebecken | eine Welt der Methan-Arbeiter: Gas, das brennt |
| Arbeitsweise | Prüfungen und Doku laufen über **Opus-Subagenten**, Entwurf und Spielcode bleiben in der Hauptsitzung – **Entscheidung des Nutzers** vom 2026-12-08: „nutze für die checks/doku Opus subagents." | – |

## Werkzeuge und Builder (für alle Welten)
- **`kind: 'gorge'`** in `TrackDef.alts` (`trackBuilder.ts`): gebaut wie ein Stollen ohne Dach – zwischen den beiden Stellen, an denen die Route 26 m von der Hauptstrecke weg ist, steigen Schluchtwände auf 80 % der Wandhöhe der Welt. Abstand zu jeder anderen Fahrbahn wie beim Stollen.
- **Planer `tools/ci/altplan.ts`** (neu): sucht zu einer Strecke Nebenstrecken, die alle Regeln des Builders einhalten, und misst auf Wunsch ihren Zeitgewinn. `forks=1` listet, wo Rampen, Lücken, Tunnel, Schluchten, offene Flächen, Gabelungen, Seen und Set-Pieces der gebauten Strecke wirklich liegen (der Builder verschiebt Rampen und Set-Pieces). Aufruf: `docs/regeln/tests.md`.
- **Pfeiltafel und Flutlicht für alle Welten** (`prison.ts`: `addPrison(…, withTowers = false)`): die Tafel steht neben der offenen Fahrbahn, sonst auf dem Schluchtrand (höchstens 40 m über der Fahrbahn), sonst an einem Ausleger unter einer Brücke; findet sich im üblichen Abstand kein Platz, näher oder weiter weg. `World.setLight(k)` (jedes Bild aus `Game.lightLevel`) dimmt das Flutlicht am Tag.
- **`tools/ci/routeRun.ts`**: `routeRun(…, trace)` ruft je Bild eine Funktion auf – so ließ sich finden, wo ein Gegner auf der Hauptstrecke 5 s verliert (Rotor).
- **Modul `src/game/ambience.ts`** (neu): was nur eine Welt am Streckenrand hat. `ambienceSpots` (rein, ohne three.js – die Unit-Prüfungen rechnen es für jede Strecke) sagt, wo etwas steht; `addAmbience` baut es. Bausätze je Thema (`AMBIENCE`): `camp` für Tatooine, `ice` für Ando Prime, `lava` für die Vulkanwelt, `jungle` für den Dschungelmond, `sea` für Aquilaris, `crystal` für die Kristallschluchten, `refinery` für Malastare.
- **Neue Strecken stehen am Ende von `TRACKS`** (`ashfall` Index 13, `canopy` Index 14, `reef` Index 15, `prism` Index 16). In `tools/ci/unit.ts` braucht jede neue Strecken-ID einen Eintrag in der Karte `want` der Linsen-Prüfung; die Startfeld-Schleife läuft seit der Vulkanwelt über `TRACKS.length` statt über 13.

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
2. **Kronendach-Ring** (`canopy`, **neu**, Index 14 am Ende von `TRACKS`, Rundkurs, Schwierigkeit 3; am 2026-12-11 als „Krone" neu gezeichnet – Abschnitt „Kronendach-Ring: eigener Umriss „Krone"", die Zahlen hier gelten für das alte Layout; 14,72 km, 3 Kreuzungen, 21 Kurven): drei Schleifen in einer Reihe. Der Hinweg webt durch sie hindurch – an der ersten Kreuzung über den Rückweg (ein Viadukt in den Wipfeln, +30 m), die Flusswendel hinab (ein voller Kreis, der 30 m tiefer unter der eigenen Einfahrt hindurchführt) und an der dritten durch den Flusstunnel unter dem Rückweg. Sumpf am Fluss in der Ostschleife, Kiesbank in der Westschleife, Höhle mit Höhlenabzweig. **Hochbahn** (2926 m) über die Start-Ziel-Gerade, **Stollen** (1335 m). Keine Abkürzung.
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

## Aquilaris (2026-12-08)
### Was gebaut wurde
1. **Aquilaris-Küstenlauf** (`aquilaris`, Index 5, Rundkurs, Schwierigkeit 3; neu gebaut, 14,99 km, 3 Kreuzungen): ein **Kleeblatt** über dem Ozean – drei Inselschleifen um ein Dreieck aus Hochstraßen; jede Hochstraße beginnt als obere Fahrbahn einer Kreuzung und endet als untere der nächsten (drei Viadukte). Südwest-Schleife „Hafen": Start, halbrunde Bucht mit einer Meeresfläche, ein Schwenk vor dem ersten Viadukt. Südost-Schleife „Riff": Rampe, Meeresfläche, die eine Seeröhre der Hauptstrecke. Nord-Schleife „Lagune": hohe Randstraße mit der zweiten Rampe. **Seeröhre** unter der Lagune und **Seebrücke** (Hochbahn) über die Hafenbucht. Keine Abkürzung. Maßstab 0,9.
2. **Hufeisenriff-Sprint** (`reef`, **neu**, Index 15 am Ende von `TRACKS`, Sprint, Schwierigkeit 4; 12,40 km, 1 Kreuzung): ein **Hufeisen** um die Perlbucht mit einer Korkenzieher-Locke über das eigene Viadukt. Linker Schenkel nach Norden mit einer Klippenstraße um eine Riffinsel (Rampe), die Bucht als Halbkreis mit einer Meeresfläche, die eine Seeröhre der Hauptstrecke, rechter Schenkel nach Süden mit der Locke (erst unter sich hindurch, dann über ein Viadukt zurück), eine zweite Meeresfläche auf einem weichen Schwenk, Zielsprung. **Riffkanal** (Seitenschlucht) gerade durch die Insel, **Seeröhre** unter der Bucht. Keine Abkürzung. Maßstab 1,0.
3. **Set-Pieces außerhalb der umgangenen Stücke:** Küstenlauf – Schwenkbrücke 0,33 (Sample 2474), Rotor 0,62 (4647), Schleuse 0,955 (7226) · Hufeisenriff – Schwenkbrücke 0,49 (3037), Rotor 0,69 (4196), Schleuse 0,815 (5055), alle hinter der zweiten Einmündung.
4. **Neue Art von Nebenstrecke: Seeröhre** (`kind: 'tube'`, `trackBuilder.ts`): nur auf einer Welt mit Meer (sonst weggelassen: „a sea tube needs a world with a sea"). Die Höhen des Entwurfs gelten nicht: der Builder legt die Route auf die Gerade zwischen ihren Mündungen und taucht sie hinter den Portalen in Kosinus-Rampen ab, bis ihr Dach 3,2 m unter dem Meer liegt (`seaY0 − (TUBE_ROOF + 3,2)`, `TUBE_ROOF` = 21 m); die Portale müssen ≥ 2 m über dem Meer stehen. Zwischen den Portalen `roof = TUBE_ROOF`, `tun = 2`, keine Wände; Fahrbahn = gebautes Deck, Hindernisse = Kisten. Wie Stollen und Seitenschlucht darf sie keiner anderen Fahrbahn nahekommen. `world.ts → tunnelWaterMask` liest jetzt die Samples jedes Pfads (die Seeröhre taucht an beiden Enden aus dem Meer auf); die Simulation nennt sie „sea tube".
5. **Bausatz `sea`** (`ambience.ts`, Thema `aquilaris`): **Posten der Küstenwache** am Strand statt Rennlager – weiß gestrichene Masten mit Wimpeln (Segeltuchweiß, Türkis, Koralle, Marineblau) und Lichterketten, zwei dreieckige **Sonnensegel** auf Pfosten, ein bis zwei **Seezeichen** an Land auf ihrem Gestell (Schwimmkörper in der Farbe des Fahrwassers, kleiner Turm, Toppzeichen Tonne = rot / Kegel = grün, Lampe, die noch blinkt), ein an Land gezogenes Boot mit weißem Rumpf auf zwei Stämmen, eine Feuerschale, Fässer und Kisten. Nichts von einem Posten steht auf Grund tiefer als `SEA_DRY` 1,2 m über dem Meer.
6. **Leuchtbaken** an der offenen Hauptstrecke: etwa alle `BEACON_STEP` 120 m, abwechselnd links und rechts (unter „Details" 1,25 nur jedes zweite Paar von Kandidaten, so dass beide Farben bleiben) – weiße Säule auf einem Betonsockel, zwei Bänder, Galerie, Toppzeichen und eine Blinklampe; **rot links, grün rechts** in Fahrtrichtung, wie ein Fahrwasser. Der Fuß darf im Flachwasser stehen (bis `BEACON_DOWN` 14 m unter dem Fahrbahnrand), die Säule ist dann so viel höher; keine Bake an einem steilen Ufer (`BEACON_SLOPE` 2 m, „Mängel aus dem ersten Checklauf", Punkt 2). Neue Lampenart `−3 − Phase`: zwei kurze Blitze je Periode (`BEACON_HZ` 0,34 Hz, `BEACON_GAP` 0,17), jede Bake mit eigener Phase. Leuchtfarben ≤ 2,1.
7. **Builder:** `aquilaris` steht nicht mehr in `LEGACY_WIDTHS` (die Breite sitzt an ihrem Kontrollpunkt); die Breiten der Meeresflächen sind von Hand gesetzt (w = 44 auf drei bis vier Kontrollpunkten in Folge).
8. **Werkzeuge im Repo:** `tools/ci/outlines.ts` (Übersicht aller Umrisse → `tools/harness/out/outlines.html`, vom Shot-Server als `/outlines.html`) und `tools/ci/outlineSim.ts` (paarweise Ähnlichkeit 0 … 1 der normierten Umrisse) – Aufruf: `docs/regeln/tests.md`.

### Umrisse: Rückmeldung des Nutzers und Formenplan
- Der erste Aquilaris-Entwurf war wieder eine liegende Acht. Der Nutzer (2026-12-07/08): „warum sieht der strecken verlauf fast identisch zu dem vom dschungelplaneten?" und „Boonta-Kessel sieht auch so aus."
- Daraus (ohne Rückfrage, Tabelle „Entscheidungen"): jede Strecke bekommt einen eigenen, klar unterscheidbaren Umriss; vor dem Festlegen wird er mit der Übersicht aller Strecken verglichen. Formenplan: Boonta-Kessel bleibt die liegende Acht · Küstenlauf = Kleeblatt · Hufeisenriff = Hufeisen mit Locke · Kronendach-Ring (in `07607b9` ebenfalls eine liegende Acht) bekommt nach der Pause einen eigenen Umriss · Ideen: Kristall-Rundkurs = vierzackiger Stern oder Chevron, Kristall-Sprint = Zickzack, Malastare-Sprint = Haken, Methan-Derby = Stadion-Oval mit Innenfeld.
- Ähnlichkeit im jetzigen Stand (`outlineSim`, σ = 2): Frostspalt ↔ Dschungelfluss 0,853 · Dschungelfluss ↔ Kronendach 0,826 · Frostspalt ↔ Kronendach 0,795 · Dünenpass ↔ Henker 0,759 · Kristall ↔ Henker 0,719 · Kristall ↔ Aschefall 0,717; Median 0,528. Neu: Küstenlauf – am nächsten Frostspalt 0,696 · Hufeisenriff – am nächsten Mos Espa 0,602.
- Ehrlich vermerkt: Oovo IV ist selbst ein Dreiblatt (drei Schleifen, drei Kreuzungen). Das Kleeblatt hat dieselbe Topologie, sieht aber anders aus: geometrische Blätter auf Stielen um ein Dreieck mit geraden Seiten.

### Zahlen
| Strecke | Länge | Nebenstrecke | Länge / umgangen | Gewinn (Pod 0 / 3 / 7) |
|---|---|---|---|---|
| Küstenlauf | 14,99 km (N = 7494) | Seeröhre (unter der Lagune) | 1643 m / 2168 m (0,76), Samples 5218 → 6302, steilste 11 %, R ≥ 230 m, 1370 m überdacht | +2,8 / +4,4 / +3,6 s |
| | | Seebrücke (Hochbahn über die Hafenbucht) | 2043 m / 2440 m (0,84), Samples 474 → 1694, R ≥ 160 m, 1924 m Brücke | +2,2 / +3,5 / +3,3 s |
| Hufeisenriff | 12,40 km (N = 6201) | Riffkanal (Seitenschlucht) | 1884 m / 2308 m (0,82), Samples 488 → 1642, steilste 6 %, R ≥ 193 m | +3,0 / +3,3 / +3,5 s |
| | | Seeröhre (unter der Bucht) | 1867 m / 2348 m (0,80), Samples 1758 → 2932, steilste 11 %, R ≥ 133 m, 1608 m überdacht | +2,6 / +3,2 / +3,5 s |

- **Küstenlauf:** 57 Kontrollpunkte. Drei Viadukte (Höhenabstand 34 / 42 / 44 m; Brücken 2222–2360, 4430–4568, 6609–6746, Unterführungen 2620–2734, 4828–4942, 7006–7120) · Rampen 0,372 und 0,77 (Samples 2788–2805, Lücke 2806–2827; 5759–5776, Lücke 5777–5798) · Seeröhre der Hauptstrecke überdacht 3771–4292 (Boden 29,9 m unter dem Meer) · Meeresflächen 965–1226 und 3297–3543 · Schluchten 2960–3183, 4983–5139, 6392–6556, 7156–7380. Stoß an den Gabelungen ≤ 1,0 m/s.
- **Hufeisenriff:** 45 Kontrollpunkte. Ein Viadukt (Höhenabstand 34 m; Unterführung 3820–3940, Brücke 4709–4852) · Rampen 0,159 (Samples 1185–1202) und 0,965 (6019–6036, Zielsprung, 48 m Lücke) · Seeröhre der Hauptstrecke überdacht 3179–3700 · Meeresflächen 2147–2546 und 5497–5746 · Schluchten 942–1152, 2988–3130, 4853–5195. Gerade, ebene Fahrbahn von Sample ≈ 5980 bis ins Ziel; zwischen der zweiten Meeresfläche und der Zielgeraden bleibt ein Hügel von etwa 30 m (Steigungen bis 15,6 %). Stoß an den Gabelungen ≤ 1,4 m/s.
- 150-s-Simulation je Strecke allein: Küstenlauf – kein Ausfall, kein NaN, Schnitt 136 m/s, Seeröhre 6 × genommen, Seebrücke 13 × · Hufeisenriff – kein Ausfall, kein NaN (Schnitt 82 m/s nur, weil der Sprint endet). (Lauf vor den Korrekturen)
- Bausatz `sea` (Details 1,6, nach den Korrekturen): Küstenlauf 7 Draw-Calls, 46 662 Dreiecke, 27 Posten, 86 Baken (52 rot / 34 grün) · Hufeisenriff 7 Draw-Calls, 38 954 Dreiecke, 23 Posten, 71 Baken (45 / 26) · keine Ausgucke (Bausatz ohne Ausgucke, siehe „Mängel", Punkt 5). Details 0,7: Küstenlauf 43 Baken (24 links / 19 rechts), Hufeisenriff 34 (19 / 15).
- Sprungweiten (`ONLY="jump:" DEBUG=1 npm run check:unit --silent`, nach den Korrekturen), volle Fahrt (mit Boost): Küstenlauf 2788: 123 m (150) · Küstenlauf 5759: 127 m (159) · Hufeisenriff 1185: 129 m (177) · Hufeisenriff 6019: 108 m (129); ein langsamer Pod (60 m/s) fliegt 85–95 m über die Lücken.

### Mängel aus dem ersten Checklauf
1. **Zwei Rampen standen auf einer Steigung von 7–8 %:** die Rampe des Küstenlaufs bei Sample 2822 flog 44 m über eine Lücke von 44 m, der Zielsprung des Hufeisenriffs (6019) 67 m – die Prüfung will 85–145 m. Ursache: der Builder setzt eine Rampe auf das geradeste Stück nahe `at` und sieht nicht auf die Steigung. Behoben in den Daten: Küstenlauf – Kontrollpunkte 20/21/22 abgesenkt (Entwurfshöhen −9,3, −8,8, 11,4; der Buckel vor dem Sprung ist weg, ab der Unterführung ist die Fahrbahn eben), die Rampe von `at: 0.378` auf `at: 0.372` · Hufeisenriff – Kontrollpunkte 41–44 auf −11,5, −9, −7,5, −7,5 (ebene Fahrbahn von Sample ≈ 5980 bis ins Ziel; zwischen der zweiten Meeresfläche und der Zielgeraden bleibt ein Hügel von etwa 30 m, Steigungen bis 15,6 %). Sprungweiten danach: „Zahlen". Neue Regel: `docs/regeln/strecken.md` → „A ramp needs level road".
2. **Eine Bake des Hufeisenriffs stand an einem steilen Ufer** (der Grund fiel 3,3 m auf 1 m). Behoben: neue Konstante `BEACON_SLOPE = 2` in `ambience.ts` – keine Bake, wo der tiefste Grund im Umkreis von 1 m um ihre Mitte mehr als 2 m unter dem Grund in ihrer Mitte liegt.
3. **Unter „Details" 1,25 blieben fast nur die roten Baken links** (41 von 42). Behoben: das `lod` einer Bake richtet sich nach Paaren von Kandidaten (`(n >> 1) & 1`). Jetzt bei Details 0,7: Küstenlauf 43 Baken (24 links / 19 rechts), Hufeisenriff 34 (19 / 15).
4. **Eigener Fehler, ehrlich vermerkt:** das Skript, das die Korrektur in `data.ts` schrieb, traf zuerst den falschen Block (der Themen-Eintrag `id: 'aquilaris'` steht vor dem Strecken-Eintrag) und überschrieb `pts` und `ramps` des Boonta-Kessels. Beide Zeilen wurden sofort aus dem letzten Commit wiederhergestellt; `git diff` zeigt an dieser Strecke keine Änderung, ihre drei Rampen fliegen wie vorher (110 / 113 / 105 m).
5. **Keine Ausgucke auf Aquilaris – die zuerst genannte Begründung war falsch** („keine Wand erreicht 12 m"). Richtig: der Riffkanal hat Wände bis 29 m, aber das Land neben seinen Rändern fällt zum Meer ab („lookout mast: land far below the rim"). Entscheidung ohne Rückfrage: der Bausatz `sea` hat keine Ausgucke; die Unit-Prüfung nimmt ihn mit Namen aus (`noLook`).

### Geprüft
- Checks (dritter Lauf, nach der Baken-Korrektur): `npm run check` grün – 249 Unit-Checks, Pod-Audit, Sim „All tracks passed."
- Checks, zweiter Lauf (nach den Mängeln 1, 2, 4 und 5, vor der Korrektur des `lod` der Baken): `npm run check` grün – 249 Unit-Prüfungen, Pod-Audit, Simulation „All tracks passed."
- Typecheck grün; beide Strecken und alle vier Nebenstrecken im Planer und in der 150-s-Simulation (siehe „Zahlen").
- Im Harness (in-app-Browser, 1280 × 720, `game.html?nophoto&fx=1&ssr`) bei Tag: Küstenlauf – Hafenbucht mit Seebrücke, Meeresfläche mit Bojen, Portal und Inneres der Seeröhre, Dreieck der Hochstraßen, Schleuse, Rampe am Rand · Hufeisenriff – Riffkanal mit Flutwänden, Locke mit Viadukt, Fahrbahn an der Gabelung · Bausatz bei Tag und Nacht (ein Posten bei Sample 846: Masten, Wimpel, Feuer, Sonnensegel, Seezeichen, Lichterketten bei Nacht; eine rote Bake neben der Fahrbahn). Keine Fehler gesehen, keine Konsolenfehler, keine Überbelichtung gesehen.
- Im Harness nach den Korrekturen (bei Tag): die Rampe hinter der Unterführung des Küstenlaufs auf ebener Fahrbahn mit ihrer Tribüne, die ebene Zielgerade des Hufeisenriffs mit dem Zielsprung, Baken beider Farben; keine Konsolenfehler.

### Nicht geprüft
- „Ultra" im echten Spiel am Gaming-PC, Bildrate.
- Der Blinkrhythmus der Baken in Bewegung (nur Standbilder).
- Ausgucke: der Bausatz `sea` hat keine (Entscheidung, „Mängel", Punkt 5).
- Ein echtes Rennen mit Gegnern durch die Röhren (nur die Simulation).
- Von Hand gefahren ist nichts.

### Danach: Pause
Der Nutzer am 2026-12-08: „mache nach aquilaris erstmal pause und commite/pushe das ganze als zwischenstand." Nach dieser Welt wird committet, `nextgen-g` gepusht und pausiert. Weiter nach der Pause: `HANDOFF.md`. **Beendet am 2026-12-11** – der Nutzer: „mach weiter"; weiter mit dem Kronendach-Ring (Abschnitt unten).

## Kronendach-Ring: eigener Umriss „Krone" (2026-12-11)
Der Nutzer am 2026-12-11: „mach weiter" – die Pause nach Aquilaris ist vorbei. Erster Schritt nach dem Formenplan (Abschnitt Aquilaris): der Kronendach-Ring bekommt einen eigenen Umriss.

### Warum
Der Nutzer will je Strecke einen eigenen, klar unterscheidbaren Umriss. Der alte Kronendach-Ring (drei Schleifen in einer Reihe) lag wie der Boonta-Kessel als liegende Acht: Ähnlichkeit 0,826 zum Dschungelfluss-Sprint und 0,795 zum Frostspalt-Ring (`outlineSim`, σ = 2).

### Was gebaut wurde
1. **Umriss „Krone"** (`canopy`, weiter Index 14, Rundkurs, Schwierigkeit 3; `data.ts`): die **Basis** am Fluss entlang mit dem Startfeld in der Mitte – westliche Hälfte der Sumpf (Seefläche Samples 166–477), östliche Hälfte die Kiesbank. Die **Westseite** nach Norden mit der Höhle (927–1169, ein Abzweig) und Sprung 1. Dann **drei Zacken** mit einer Schleife auf jeder Spitze – West und Ost: hinauf und über die eigene Bahn (Viadukte in den Wipfeln), Mitte: die Flusswendel hinab und unter der eigenen Bahn hindurch –, dazwischen **zwei Täler**. Die **Ostseite** hinab zu Sprung 2.
2. **Nebenstrecken:** **Hochbahn** (`deck`) über das erste Tal; sie kreuzt ÜBER die Hauptstrecke, die aus dem Tal steigt (dort eine Unterführung 3010–3100 auf der Hauptstrecke). **Stollen** (`mine`) durch den Hügel im zweiten Tal. Vorher: Hochbahn über die Start-Ziel-Gerade und ein Stollen.
3. **Beschreibung für den Spieler** (`desc`): „Eine Krone im Blätterdach: am Fluss entlang durch Sumpf und Kiesbank, drei Zacken hinauf in die Wipfel und auf jeder Spitze eine Schleife über oder unter der eigenen Bahn."
4. **Bausatz `jungle`:** neue Konstante `SHROOM_SLOPE` 2,5 m in `ambience.ts` (Mängel, Punkt 1).
5. **Regeln** gelernt und in `docs/regeln/strecken.md` eingetragen (2026-12-11): zwei Kontrollpunkte näher als 135 m, zwei Segmente auseinander, machen die Segmente daneben zu Kreuzungsstrecken (keine offene Fläche, kein Mäander) · eine Nebenstrecke braucht eine Ausbuchtung, die sich um etwa 100–130° dreht – die beiden Ausbuchtungen zuerst planen · `altplan` zeigt je Nachbarschaft nur EINE Route (`from=` / `to=` / `side=`, `verbose=1`) · Leuchtpilze nicht an einer steilen Böschung.

### Zahlen
| | vorher | Krone |
|---|---|---|
| Länge | 14,72 km (N = 7376) | **15,63 km (N = 7827)** |
| Kreuzungen | 3 | 3 – Brücken 2096–2274, 3420–3599, 6290–6468; Unterführungen 1367–1519, 4234–4388, 5560–5713 |
| Ähnlichkeit (σ = 2), höchste | 0,826 (Dschungelfluss) | 0,602 (Mos-Espa-Arena) · 0,577 zum Dschungelfluss · 0,538 zum Boonta-Kessel; Median aller Paare 0,520 |

| Nebenstrecke | Länge / umgangen | Hauptstrecke | steilste | engste Kurve | Gewinn (Pod 0 / 3 / 7) |
|---|---|---|---|---|---|
| Hochbahn (über das erste Tal) | 1522 m / 1868 m (0,81) | 2378 … 3312 | 8 % | 97 m | +2,7 / +2,8 / +3,0 s |
| Stollen (durch den Hügel im zweiten Tal) | 1578 m / 1988 m (0,79), 1304 m überdacht | 4458 … 5452 | 2 % | 107 m | +2,5 / +2,2 / +2,9 s |

- Rampen: Sprung 1 1250–1267, Lücke bis 1289 – 123 m bei voller Fahrt, 152 m mit Boost · Sprung 2 6796–6813 – 118 m / 165 m mit Boost.
- Standardtunnel 1804–1962, 4228–4394, 4972–5121 · Höhle 927–1169 · Unterführung der Hochbahn 3010–3100 · Set-Pieces: Felsbogen 563, Felsbrocken 6539.
- Bausatz `jungle` (Probe wie die Unit-Prüfung misst, ohne belegte Flächen, nach der Korrektur `SHROOM_SLOPE`): Details 1,6 – 8 Draw-Calls, 48 916 Dreiecke (alter Umriss 49 164; Krone vor der Korrektur 48 956), 21 Dörfer, 3 Ausgucke, 425 Pilze in 150 Büscheln (70 links / 80 rechts, 69 jade / 81 violett) · Details 0,7: 12 Dörfer, 2 Ausgucke, 144 Pilze in 75 Büscheln · Details 0,4: 8 Draw-Calls, 14 579 Dreiecke. Dschungelfluss unverändert: 8 / 57 865, 22 Dörfer, 13 Ausgucke, 418 Pilze in 146 Büscheln.
- 150-s-Simulation, Kronendach allein (erster Lauf, vor der Korrektur der Pilze): bestanden; Gegner nahmen die Hochbahn 6 ×, den Stollen 7 ×.

### Mängel aus dem ersten Checklauf
1. **Ein Leuchtpilz stand an einer steilen Böschung:** ein kleiner Pilz eines Büschels bei Sample 482 am Ufer des Sumpfbeckens, sein Fuß 7,0 m unter dem Grund in seiner Mitte (die einzige rote Unit-Prüfung). Behoben: neue Konstante `SHROOM_SLOPE` 2,5 m in `ambience.ts` – kein Pilz, wo der tiefste Grund im Umkreis von 0,8 m um seinen Stiel mehr als das unter dem Grund am Stiel liegt; dieselbe Regel wie `BEACON_SLOPE` auf Aquilaris.

### Geprüft
- Erster Checklauf (vor der Korrektur der Pilze): Typecheck grün, 248 von 249 Unit-Prüfungen grün (rot: der Pilz), Pod-Audit grün, Simulation aller 16 Strecken „All tracks passed."
- Kronendach allein, 150 s (erster Lauf): bestanden (Hochbahn 6 ×, Stollen 7 × genommen). Nicht wiederholt – seitdem hat sich nur die Stellung der Pilze geändert.
- **Zweiter Checklauf (nach der Korrektur der Pilze), alles grün:** Typecheck grün · „All 249 unit checks passed." · Pod-Audit bestanden · Simulation aller 16 Strecken „All tracks passed." (Kronendach: 0 Ausfälle, 0 festgesteckt, Schnitt 115 m/s, 3 Kreuzungen).
- Neu in `tools/ci/unit.ts` (in der Prüfung der Leuchtpilze, Zahl der Unit-Prüfungen bleibt 249): auf beiden Dschungel-Strecken bei Details 1,6 steht kein Pilz, wo der Grund am Stiel mehr als `SHROOM_SLOPE` (+ 0,01) über seinem Fuß liegt (0 auf `jungle`, 0 auf `canopy`); auf `canopy` muss der Grund `shroom: steep bank` mindestens einmal greifen (bei Details 1,6 einmal).

### Nicht geprüft
- Wie oft die Gegner den Höhlenabzweig nehmen.
- Draw-Calls und Dreiecke bei Details 0,7.
- „Ultra" und Bildrate am Gaming-PC.
- `npm run build` / `npm run build:web` (Abschlussschritt des Auftrags).
- Die 150-s-Simulation nach der Korrektur der Pilze.
- Von Hand gefahren ist nichts.

## Kristallschluchten (2026-12-11)
### Was gebaut wurde
1. **Kristallschlucht-Sprint** (`crystal`, Index 7, Sprint; neu gezeichnet, 13,64 km, 2 Kreuzungen): ein **Spitzbogen mit Querbalken** – durch das Herz des Bogens, in einer weiten Schleife hinauf auf die Flanke, über den Gipfel und wieder hinab; zweimal über bzw. unter der eigenen Bahn. 61 Kontrollpunkte, Maßstab 0,9 (vorher 17 Punkte, 8,9 km). Spiegelsee im Herz des Bogens, die Kristallhöhle mit Abzweig vor dem Ziel. Die alte Abkürzung entfällt (`shortcuts: []`). **Seitenschlucht** und **Stollen** als Nebenstrecken. Nicht mehr in `LEGACY_WIDTHS`.
2. **Prismen-Ring** (`prism`, **neu**, Index 16 am Ende von `TRACKS`, Rundkurs – der fehlende Rundkurs der Kristallschluchten; **das Spiel hat jetzt 17 Strecken**): der sechseckige Querschnitt eines Bergkristalls, gegen den Uhrzeigersinn gefahren; die Südhälfte in der Schlucht, die Nordhälfte auf dem Plateau. An der Ost- und der Westecke windet sich die Straße durch eine innere **Wendel** (420° nach links: 210° auf einem Radius von 2,2 Einheiten, 210° auf 1,4 Einheiten) 46 m hinauf und über die eigene Bahn bzw. hinab und unter ihr hindurch. 73 Kontrollpunkte, Maßstab 0,95. Die Runde: Startfeld auf der Südostseite → Ostwendel → Plateauseite mit Sprung 1 und der Gabelung des Stollens → Oberseite mit Sprung 2 und dem Kristallfeld → Nordwestseite mit der Einmündung und dem Spiegelsee → Westwendel → Südwestseite mit Felsbrocken und der Gabelung der Seitenschlucht → Unterseite mit der Höhle → Einmündung → Ziel. **Stollen** (schlängelt sich absichtlich) und **Seitenschlucht**.
3. **Lenkung der Gegner an Gabelungen** (`physics.ts → aiInputs`, wirkt auf JEDE Strecke): wo eine Nebenstrecke gleich hinter ihrer Mündung auf die Seite dreht, von der sie abging (eine Sehne über eine Ecke), zielte der Gegner auf den Rand der Hauptstrecke (höchstens 11°), während die Mündung mit etwa 28° abgeht – er trieb 14 m quer über die Nebenstrecke und traf die Nase des Keils (127 → 77 m/s; ebenso in der Seitenschlucht des Bogens: langsamster 81 m/s). Weder der Sprung vor der Gabelung noch das `rmin` des Planers – die Mündung baut der Builder. Bild für Bild gefunden mit der Notizdatei `_fork.ts`. **Behoben:** während ein Gegner auf eine Nebenstrecke einfährt (`entryAlt`), zielt er auf die Nebenstrecke selbst, sobald sie im Zielabstand weiter außen liegt als das alte Ziel. Danach an der Nase 0,6 m neben der Mitte statt 7,0 m, kein Tempoverlust. Vorher / nachher: Tabelle unter „Zahlen".
4. **Bausatz `crystal`** (`ambience.ts`, `AMBIENCE.crystal = 'crystal'`) – **Schürferlager** statt Rennlager, die Lager von Kristallschürfern: ein **Bohrturm** (`rig`: Maschinenhaus in einer Farbe des Bausatzes, schlanker vierseitiger Turm mit zwei Eisenbändern, Turmrolle und Ausleger, oben eine rote Lampe, die zweimal blitzt und pausiert – Lampenart −3 − p wie eine Bake; so viel höher, wie sein Fuß tiefer liegt, `RIG_H` 9,5–11,5 m über der Fahrbahn), ein bis zwei **Wohnkapseln** (`cabin`: sechseckige Trommel auf vier Beinen, wie eine Pfahlhütte um höchstens `HUT_LIFT` angehoben, Boden `CABIN_FLOOR` 1,1–1,6 m, Wände `CABIN_WALL` 2,4 m, ein Band in einer Farbe des Bausatzes, erleuchtete Tür, Rampe, Schüssel), offene **Kristallkisten** mit Rohkristallen (`ore`: leuchtende Kristalle, sanftes Glühen in Lampenart −2), eine Glutschale, Fässer und Kisten, Masten aus hellem Stahl. `LOOKS.crystal`: Tuch Limette, Weiß, Petrol, Kupfer, Graphit; Lampen Limettenweiß, Eisblau, Warmweiß, Magenta. Ausgucke wie auf den anderen Welten.
5. **Wegkristalle** (`stele`, `site: −1`): ein einzelner geschliffener sechsseitiger Kristall, aufrecht in einem Sockel aus dunklem Metall mit drei Klauen, violett oder eisblau (in Folgen von `STELE_RUN` 4 in einer Farbe), etwa alle `STELE_STEP` 72 m offener Hauptstrecke, abwechselnd links und rechts, `AMB_CLEAR` + 1,6 m jenseits des Fahrbahnrands. Er zeigt sich `STELE_H` 5,5–8 m über dem Fahrbahnrand. Sein Leuchten ist eine Lampe der **neuen Lampenart −5 − p**: es schwillt an und ab in einer Welle von `STELE_WAVE` 360 m, die jeden Kristall `STELE_HZ` 1/6 mal je Sekunde erreicht und mit 60 m/s **gegen das Rennen** läuft (ein Pod mit 125 m/s trifft alle zwei Sekunden einen Kamm); um jeden steigen `STELE_GLINTS` 4 Funkel auf (gezeichnet mit dem Sporen-Mesh). Nicht an einer Böschung steiler als `STELE_SLOPE` 2,5 m.
6. **Facetten und Helligkeit:** was leuchtet, ist unbeleuchtet gezeichnet (`MeshBasicMaterial`), ein geschliffener Kristall wäre also eine flache Farbe – die neue Hilfsfunktion `facet` gibt jeder Fläche ihre eigene Schattierung (von einer festen Seite beleuchtet, 0,3 … 1). Der erste Wurf (Farbe [0,92, 0,5, 1,3], am Tag 28 % Leuchten) ergab weiße Obelisken mit Hof vor dem Sonnendunst – gegen die Vorgabe „keine Überbelichtung". Jetzt `GEM` [0,4, 0,1, 0,82] / [0,09, 0,44, 0,9], Spitze × 1,3, am Tag `GEM_DAY` 10 %.
7. **Regeln** gelernt und in `docs/regeln/` eingetragen (2026-12-11): `strecken.md` – offene Flächen und Kreuzungsstrecken an Eckbögen, Reihenfolge der Böden, Seebecken auf einer Steigung, Felsbrocken nicht an Gabelungen und Startpunkten der Messung, Bausatz `crystal`, Lampenarten · `physik-steuerung.md` – Gegner zielen an einer Gabelung auf die Nebenstrecke · `tests.md` – neue Prüfungen, Notizdateien, Indizes.

### Zahlen
| Strecke | Länge | Nebenstrecke | Länge / umgangen | Gewinn (Pod 0 / 3 / 7) |
|---|---|---|---|---|
| Kristallschlucht-Sprint | 13,64 km (N = 6828) | Seitenschlucht | 2278 m / 2708 m (0,84), Hauptstrecke 3058 … 4412 | +4,2 / +3,8 / +3,9 s |
| | | Stollen | 2379 m / 2708 m (0,88), Hauptstrecke 4698 … 6052 | +3,2 / +2,9 / +2,8 s |
| Prismen-Ring | 13,10 km (N = 6558) | Stollen | 2537 m / 2888 m (0,88), Hauptstrecke 1728 … 3172 | +2,7 / +2,7 / +2,7 s |
| | | Seitenschlucht | 2301 m / 2688 m (0,86), Hauptstrecke 5008 … 6352 | +2,9 / +2,9 / +3,0 s |

- Alle vier Nebenstrecken: 0 Wandkontakte (`tools/ci/routes`). Höhlenabzweig: Sprint −1,2 … −1,8 s, Prismen-Ring −1,4 … −1,8 s.
- **Kristallschlucht-Sprint:** Brücken 2879–3009 und 6108–6237, Unterführungstunnel 513–633 und 1535–1654 · Standardtunnel 160–324 und 1816–2028 · Kristallhöhle 6367–6629 (Abzweig Hauptstrecke 6389 … 6608) · Rampen 1427–1444 und 5428–5445 (Sprünge 130 m / 114 m bei voller Fahrt, 162 / 139 m mit Boost) · Spiegelsee 809–1063 · Set-Pieces Felsbogen 394, Rotor 1775, Schleuse 2826.
- **Prismen-Ring:** Ostwendel – offene Unterführung 711–820, Brücke 1307–1438 · Westwendel – Brücke 4000–4133, Unterführungstunnel 4613–4733 · Standardtunnel 1840–2039 und 2884–3039 · Höhle 5583–5845 (Abzweig Hauptstrecke 5605 … 5824) · Rampen 1500–1517 und 2110–2127 (Sprünge 92 m / 108 m, mit Boost 99 / 123 m) · Spiegelsee 3279–3566 vor der Westwendel · Kristallfeld 2260–2555 auf der Oberseite · Set-Pieces Schleuse 361, Felsbogen 2641, Rotor 3646.
- **Umrisse** (`outlineSim`, σ = 2): Kristallschlucht-Sprint am nächsten Mos-Espa-Arena 0,570 · Prismen-Ring am nächsten Methan-Derby 0,417 – weit unter der Zwillingsmarke von etwa 0,8. Die ähnlichsten Paare insgesamt unverändert: Frostspalt ↔ Dschungelfluss 0,853, Dünenpass ↔ Henker 0,759.
- **Lenkung an Gabelungen, vorher → nachher** (Pod 0, Gewinn; Wandkontakte nur wo vorhanden):

| Strecke | Nebenstrecke | vorher | nachher |
|---|---|---|---|
| Boonta-Kessel | Seitenschlucht | +3,2 s (1 ×, langsamster 75 m/s) | +4,7 s (0 ×, 120 m/s) |
| | Hochbahn | +3,2 s | +3,3 s |
| Frostspalt | beide | +2,4 / +3,7 s | unverändert |
| Magma-Inferno | Stollen | +2,3 s (1 ×) | unverändert (1 ×) |
| | Hochbahn | +3,2 s | +3,4 s |
| Dünenpass | Seitenschlucht | +2,1 s (1 ×) | +2,5 s (0 ×) |
| | Stollen | +3,5 s | +3,6 s |
| Oovo IV | Hochbahn | +2,6 s (2 ×) | +3,3 s (2 ×, langsamster 57 m/s) |
| | Stollen | +3,4 s | +3,4 s |
| Mos-Espa-Arena | Hochbahn | +1,9 s (1 ×) | +2,9 s (0 ×) |
| | Stollen | +1,9 s | +2,0 s |
| Heulerschlucht | Hochbahn | +3,3 s | +3,6 s |
| | Stollen | +2,4 s (1 ×) | +3,5 s (0 ×) |
| Henker | Stollen | +2,5 s (1 ×) | unverändert (1 ×) |
| | Hochbahn | +4,4 s (1 ×) | +4,9 s (0 ×) |
| Aschefall | Seitenschlucht | +4,0 s (1 ×) | +4,5 s (0 ×) |
| | Hochbahn | +4,5 s | +5,0 s |
| Dschungelfluss | Hochbahn | +1,7 s | +1,3 s |
| | Seitenschlucht | +4,5 s (1 ×) | +5,2 s (0 ×) |
| Kronendach | Hochbahn | +2,7 s | +2,8 s |
| | Stollen | +2,5 s (1 ×) | +2,6 s (1 ×) |
| Küstenlauf | Seeröhre | +2,8 s | +2,8 s |
| | Seebrücke | +2,2 s | +2,1 s |
| Hufeisenriff | beide | +3,0 / +2,6 s | unverändert |

  Sieben Gabelungen verloren ihren Wandkontakt, keine bekam einen; jeder Gewinn bleibt in der Grenze der Unit-Prüfung von 1–6 s. Jetzt außerhalb des Ziels von 2–5 s: Seitenschlucht des Dschungelfluss-Sprints +5,2 s, Hochbahn des Aschefall-Sprints +5,0 s (am Rand), Hochbahn des Dschungelfluss-Sprints +1,3 s → `TODO.md`.
- **Bausatz `crystal`** (wie die Unit-Prüfung misst, ohne belegte Flächen): 8 Draw-Calls (die Grenze: Körper, Leuchten, Wimpel, Flammen, Feuerschein, Feuerschein additiv, Lampen, Sporen) · Kristallschlucht-Sprint 51 735 Dreiecke bei Details 1,6 (19 940 bei 0,4) · Prismen-Ring 48 642 (12 157 bei 0,4) · je 21 Schürferlager, 10 / 7 Ausgucke, 130 / 131 Wegkristalle (einer je 82 / 77 m offener Strecke). Helligkeit: Leuchten 1,50, Lampen 2,10, Funkel 2,10 – nichts über 2,1.
- 150-s-Simulation: Sprint – kein Ausfall, Seitenschlucht 6 × genommen (6 × am Ende verlassen), Stollen 7 × / 7 × (der Schnitt von 90 m/s ist das Ende des Sprints vor 150 s; der 45-s-Lauf zeigt 123 m/s) · Prismen-Ring – kein Ausfall, Schnitt 134 m/s, langsamster 123 m/s, Stollen 12 × (10 × am Ende verlassen), Seitenschlucht 6 × / 6 ×.

### Was der Bau gelehrt hat
1. **Offene Flächen an Eckbögen:** ein Segment kommt nicht in Frage, wenn es oder ein Nachbar eine Kreuzungsstrecke ist; zwei Segmente i und i + 2, die sich auf 135 m nähern, zählen als kreuzend – so jedes Segment eines Eckbogens mit Sehnen unter 135 m, und die lange Gerade daneben wird nie eine offene Fläche (Prismen-Ring: die Flächen landeten auf den schrägen Seiten). Abhilfe: zwei zusätzliche Kontrollpunkte zwischen Bogen und Gerade oder Bogensehnen ab 135 m.
2. **Reihenfolge der Böden:** `open: ['mirror', 'crystal']` – der ebene Spiegelsee bekommt den längsten sauberen breiten Lauf, das Kristallfeld den nächsten.
3. **Ein Seebecken liegt auf der mittleren Höhe seines Laufs:** auf einer Steigung lag es 12 m unter der Straße davor und dahinter (Prismen-Ring) – Straße davor und dahinter mit Kontrollpunkten festhalten, Seepunkte von Hand korrigieren.
4. **Rampen brauchen ebene Fahrbahn:** auf dem Spitzbogen rückte die erste Rampe auf ein ebenes Stück vor der zweiten Unterführung.
5. **Felsbrocken nicht an Gabelung, Einmündung oder Startpunkt einer Messung:** „12–15 Wandkontakte" in der Seitenschlucht des Bogens waren ein Pod, der in einem Felsbrocken gestartet war.

### Geprüft
- `npm run check` grün: Typecheck, **252 Unit-Prüfungen** (vorher 250, davon 4 rot, bis sie angepasst waren), Pod-Audit, Simulation aller 17 Strecken (45 s) „All tracks passed".
- Unit-Prüfungen angepasst: `ALT_TODO` = `['malastare', 'methane']`; `prism` in der Karte `want` der Linsen-Prüfung; Breiten-Prüfung: `crystal` und `prism` nicht mehr in `LEGACY_WIDTHS` (11 IDs übrig), mindestens 6 neu gebaute Strecken.
- Neue Unit-Prüfungen: „ambience: Kristallschluchten – a camp of crystal prospectors …" und „ambience: Kristallschluchten – way crystals line the open main road …"; die allgemeine Bausatz-Prüfung zählt `cabin` als großes Teil; die Draw-Call-Prüfung kennt `ambience:spores` auf `crystal` (Anzahl = Wegkristalle × `STELE_GLINTS`); die Helligkeits-Prüfung deckt den Bausatz ab.
- Die Prüfung „alts: a rival sent onto a Nebenstrecke …" hat eine neue Regel „enters without touching the wedge": von 60 Samples vor `mainFrom` bis Sample 80 der Nebenstrecke behält der Gegner ≥ 85 % seines Tempos (`ENTRY_KEEP`) und berührt keine Wand und kein Hindernis – im Routen-Lauf von Pod 0 auf jeder Nebenstrecke jeder Strecke. Bekannte Ausnahmen `ENTRY_TODO = ['frost:2', 'magma:2']` (Seitenschlucht des Frostspalts behält 80 %, keine Wand; Stollen des Magma-Inferno 69 % mit einem Wandkontakt, nur Pod 0); die Prüfung schlägt fehl, sobald eine davon sauber einfährt. Sie ließ sich nicht erst rot zeigen (dazu hätte es das alte `physics.ts` gebraucht).
- Im Harness (Bilder gesehen): der Sprint bei Tag (Start mit dem Kristallbogen, das Herz des Bogens mit dem See, die Schleuse, der Gipfel), ein Schürferlager bei Tag und bei Nacht (Lichterkette, Feuerschein, erleuchtete Türen, Glühen der Kisten), Wegkristalle bei Tag (beide Farben, Facetten sichtbar, nach der Korrektur keine Überbelichtung) und bei Nacht (weicher Hof), der Prismen-Ring bei Tag (Startfeld, Kristallstraße, Plateau, See voraus, Westwendel mit ihrer Brücke).

### Nicht geprüft
- Der Prismen-Ring bei Nacht und seine Wendeln von oben.
- Die Welle der Wegkristalle in Bewegung (nur Standbilder).
- Der Bausatz bei niedrigen Details im Bild (nur Zahlen).
- Bildrate auf irgendeinem Rechner (Ziel des Nutzers: RTX 4090 auf „Ultra" – hier nur Dreiecke und Draw-Calls).
- `npm run build` / `npm run build:web` (Abschlussschritt des Auftrags).
- Warum 2 von 12 Gegnern den Stollen des Prismen-Rings in der 150-s-Simulation nicht an seinem Ende verließen.
- Von Hand gefahren ist nichts.

## Malastare (2026-12-11)
### Was gebaut wurde
1. **Malastare-100-Sprint** (`malastare`, Index 8, Sprint, Schwierigkeit 4; vorher ein Zickzack aus 14 Punkten mit einer Abkürzung und ohne Nebenstrecke): eine **eckige Spirale, die Rohrtrasse einer Raffinerie** – Start im Nordwesten, oben nach Osten, fünf rechte Winkel von 90° nach innen (Süd, West, Nord, Ost), der Methansee im Herzen, dann geradeaus nach Süden unter der eigenen Bahn hindurch ins Ziel. 70 Kontrollpunkte, Maßstab 0,9, `shortcuts: []`. **Hochbahn** = die Sehne der ersten Ecke; sie kreuzt ÜBER den zweiten Schenkel und mündet von außen ein. **Stollen** = die Sehne der dritten Ecke. Beschreibung im Spiel: „Die Rohrtrasse einer Raffinerie als eckige Spirale: fünf rechte Winkel nach innen, über den Methansee im Herzen und unter der eigenen Bahn hindurch ins Ziel – die Hochbahn schneidet die erste Ecke, der Stollen die dritte."
2. **Methan-Derby** (`methane`, Index 11, Rundkurs, Schwierigkeit 3; vorher ein Oval aus 22 Punkten mit einer Abkürzung und ohne Nebenstrecke): ein **Kreuz, vier Arme einer Raffinerie** – die Straße fährt den Umriss ab: am Ende jedes Arms kehrt sie in zwei rechten Winkeln um (234 m Gerade dazwischen), in jeder Kerbe zwischen zwei Armen biegt sie andersherum. 80 Kontrollpunkte, Maßstab 0,9, `shortcuts: []`. Die Runde: Start auf dem Südarm nach Norden, Sprung hinter dem Startfeld, der Methansee auf der Südseite des Ostarms, die Schwenkbrücke am Ostende, der Nordarm mit der Schleuse an seinem Ende und dem zweiten Sprung dahinter, eine Schlucht hinab zum Sumpf auf der Nordseite des Westarms, der Rotor am Westende, zurück den Südarm entlang. Jedes Armende außer dem mit dem Startfeld trägt ein Set-Piece; keines steht neben einem umgangenen Stück. **Seitenschlucht** = die Sehne der Nordost-Kerbe; **Hochbahn** = die Sehne der Südwest-Kerbe, sie kreuzt über den Südarm und mündet von außen ein. Beschreibung im Spiel: „Ein Kreuz aus vier Raffinerie-Armen: Kehre an jedem Ende, rechter Winkel in jeder Kerbe – über den Methansee und durch den Sumpf; Seitenschlucht und Hochbahn schneiden je eine Kerbe ab."
3. **Builder:** `malastare` und `methane` nicht mehr in `LEGACY_WIDTHS` – 9 IDs bleiben (boonta, frost, magma, dunepass, oovo, mosespa, howler, executioner, ashfall); mehr ist nicht geplant.
4. **Bausatz `refinery`** (`ambience.ts`, Thema `malastare`) – **Pumpstation** statt Rennlager: zwei Masten aus verwittertem Stahl mit Lichterkette und Wimpeln in Rostorange, Signal-Limette, Creme und Petrol (KEIN dritter Mast: dort steht der Fackelturm); ein **Fackelturm** (`stack`: sich verjüngendes Rohr aus dunklem, rostigem Stahl auf einem Betonfuß, drei Streben, ein Eisenband, eine Galerie unter der Spitze, ein aufgeweiteter Brenner; daneben ein Abscheider in einer Farbe des Bausatzes auf einem Betonblock; `STACK_H` 10–12,5 m über dem Fahrbahnrand; seine Flamme, 1,9–2,4 m breit und 2,1 × so hoch, ist das Feuer der Station – Flamme, flackerndes Glühen und Feuerschein am Boden; eine Pumpstation hat KEINE Glutschale); ein bis zwei **Kugeltanks** (`tank`: facettierte Kugel mit Radius `TANK_R` 1,9–2,4 m auf sechs Beinen mit sechseckigem Ring, ein farbiges Band um den Äquator, ein Steigrohr in den Boden, eine Leiter ans Band gelehnt, ein Ventildom mit Abblaserohr und einer ruhigen Bernsteinlampe; der Bauch liegt `TANK_LEGS` 0,9–1,3 m über dem Grund und so viel höher, wie der Grund unter der Straße liegt, höchstens `HUT_LIFT` – auf tiefem Grund stehen sie wie Wassertürme); ein bis zwei **Ventilkreuze** (`valve`: ein Rohr auf einer Betonschwelle, das Ventil in einer Farbe des Bausatzes mit limettengrünem Handrad, ein Pfosten mit einer grünen oder bernsteinfarbenen Drucklampe zur Straße); Fässer und Kisten.
5. **Gasfackeln** (`vent`, `site: −1`): etwa alle `VENT_STEP` 72 m offener Hauptstrecke, abwechselnd links und rechts – ein Rohr aus einem Betonkegel mit Kragen, ein Band in Rostorange oder Signal-Limette, ein aufgeweiteter Brenner; darauf brennt eine kleine **blaue Methanflamme** (1,2–1,7 m breit) mit flackerndem blauem Glühen. `VENT_H` 3,2–4,6 m über dem Fahrbahnrand (`VENT_OVER` 2,2 m über einer Felsreihe), sonst dieselben Regeln wie für Wegkristalle.
6. **Irrlichter** (`wisp`, `site: −1`): kleine blaue Flammen aus Sumpfgas, die AUF den beiden Seebecken der Hauptstrecke brennen (Sumpf und Methansee) – alle `WISP_STEP` 20 m auf beiden Seiten bei 0,58–0,97 der halben Fahrbahnbreite von der Mitte, ab „Details" 1,25 dazu eine zweite draußen auf der Flüssigkeit jenseits des Fahrbahnrands, wo diese 6 m und weiter reicht. Flamme 0,7–1,3 m breit.
7. **Zeichnen:** das Flammen-Mesh hat eine zweite Farbe – Instanz-Attribut `aHue`, 0 = Feuer (orange, gelber Kern), 1 = Methan (blauer Rand `GAS_RIM`, heller Kern `GAS_CORE`); das Glühen einer Gasflamme ist eine Lampe der Art 1 (Feuer) in `GAS_GLOW`. Keine Funken, keine Sporen: **7 Draw-Calls** (Körper, Leuchten, Wimpel, Flammen, Feuerschein, Feuerschein additiv, Lampen). Keine neue Lampenart.
8. **Erster Wurf, der nicht ging:** Irrlichter als aufsteigende grüne Lichter, gezeichnet wie Sporen – unsichtbar, weil die Luft dieser Welt schon voller grüner Sporen ist (Ambiente des Themas) und der Methansee limettengrün leuchtet; als kleine blaue Flammen sind sie zu lesen. Nach dem ersten Hinsehen außerdem geändert: die Rohre waren holzartig hellbraun `[0.42, 0.27, 0.15]` → dunkler rostiger Stahl `[0.27, 0.2, 0.16]`; das Glühen der Fackelflamme war am Tag eine weiße Kugel (Größe 3,3 × der Flammenbreite → 2,3 ×); die Treppe am Tank war eine Planke von 9 m → eine schmale Leiter.

### Zahlen
| Strecke | Länge | Nebenstrecke | Länge / umgangen | Gewinn (Pod 0 / 3 / 7) |
|---|---|---|---|---|
| Malastare-100-Sprint | 13,94 km (N = 6968) | Hochbahn (Sehne der ersten Ecke) | 2037 m / 2468 m (0,83), Hauptstrecke 768 … 2002, bis y 62, steilste 12 %, R ≥ 121 m | +3,8 / +3,5 / +3,1 s |
| | | Stollen (Sehne der dritten Ecke) | 2066 m / 2508 m (0,82), Hauptstrecke 3138 … 4392, 1792 m überdacht, R ≥ 194 m | +4,0 / +3,6 / +3,2 s |
| Methan-Derby | 15,31 km (N = 7653) | Seitenschlucht (Sehne der Nordost-Kerbe) | 1819 m / 2348 m (0,77), Hauptstrecke 1968 … 3142, R ≥ 169 m | +4,1 / +3,9 / +2,7 s |
| | | Hochbahn (Sehne der Südwest-Kerbe) | 2000 m / 2388 m (0,84), Hauptstrecke 5788 … 6982, bis y 29, steilste 12 %, R ≥ 150 m | +3,5 / +3,3 / +1,9 s |

- Gewinne mit fliegendem Start (`routes`), 0 Berührungen. Pod 7 auf der Hochbahn des Methan-Derbys liegt mit +1,9 s knapp unter der Faustregel von 2 s (`TODO.md`).
- **Malastare-100-Sprint:** eine Kreuzung – Viadukt 2950–3074 über dem Unterführungstunnel 6390–6491 (38 m Abstand); die Simulation zählt 10 Kurven · Unterführung der Hochbahn 1752–1846 · Rampen 405–422 (Lücke bis 444, 44 m), 5669–5686 (Lücke bis 5708, 44 m), 6564–6578 ohne Lücke gleich hinter der Unterführung · Set-Pieces Schleuse 244 (hinter dem Startfeld), Rotor 4491 (hinter der Einmündung des Stollens) · Schluchten 0,224–0,262, 0,557–0,6, 0,866–0,915 · Geysire `[[0.08, 0.95, 12]]`, 7 Felsbögen, drei Felsbrocken-Strecken · Seebecken: Sumpf 2174–2581 (untere Hälfte der Ostseite), Methansee 4828–5306 (das Herz; das längste Segment der Strecke, 748 m zwischen zwei Kontrollpunkten) · Standardtunnel 1492–1730, 3928–4088, 4600–4788, 6028–6163.
- **Methan-Derby:** die Hauptstrecke kreuzt sich nie (die Hochbahn fliegt über sie: Unterführung 6704–6796); 16 Kurven · Rampen 206–223 (Lücke bis 245) und 3880–3897 (Lücke bis 3919) · Methansee 757–1315 (das längste Segment der Runde, 924 m), Sumpf 4676–5146 · Set-Pieces Schwenkbrücke 1523, Schleuse 3497, Rotor 5441 · Schluchten 0,268–0,3, 0,36–0,392, 0,53–0,575, 0,79–0,82, 0,855–0,885 · Geysire `[[0.1, 0.95, 14]]`, 6 Felsbögen, vier Felsbrocken-Strecken · Standardtunnel 1564–1706, 3604–3779, 4096–4329, 6292–6454.
- **Umrisse** (`outlineSim`, endgültige Daten): Malastare-100 am nächsten Hufeisenriff 0,594 (dann Oovo 0,578, Kristallschlucht 0,578) · Methan-Derby am nächsten Mos-Espa-Arena 0,485 (Heulerschlucht 0,482, Frostspalt 0,477); Median aller Paare 0,467. Die Spitze der Liste unverändert: Frostspalt ↔ Dschungelfluss 0,853, Dünenpass ↔ Henker 0,759, Dschungelfluss ↔ Mos Espa 0,700, Boonta ↔ Dschungelfluss 0,697, Frostspalt ↔ Küstenlauf 0,696, Frostspalt ↔ Magma 0,693. Die Übersicht aller 17 Umrisse angesehen: Spirale und Kreuz gleichen keiner anderen Strecke.
- **Bausatz `refinery`** bei Details 1,6 ohne belegte Flächen (Probe `_kinds`): Malastare-100 – 7 Draw-Calls, 35 830 Dreiecke, 22 Pumpstationen, 3 Ausgucke, 105 Gasfackeln, 348 Irrlichter · Methan-Derby – 7 / 51 052, 26 Pumpstationen, 11 Ausgucke, 149 Gasfackeln, 404 Irrlichter. Im Browser (Harness, Standard-Details, mit belegten Flächen): Methan-Derby 7 Meshes, 30 862 Dreiecke; Malastare-100 17 Plätze (die Zahl seiner Meshes wurde abgelesen, bevor die Irrlichter Flammen wurden). Der erste Wurf hatte 54 898 / **74 496** Dreiecke – siehe „Was der Bau gelehrt hat", Punkt 7.
- Aus der Prüfung gemessen: Malastare-100 – 22 Stationen, 22 Fackeltürme, 31 Kugeltanks (Bauch 0,9–7,7 m über dem Fuß), 33 Ventilkreuze; 105 Gasfackeln (54 links / 51 rechts; 51 bei Details 0,7) auf 9878 m offener Strecke = eine je 94 m; 348 Irrlichter (178 über der Fahrbahn, 170 jenseits; Becken 2174–2581: 160, Becken 4828–5306: 188) · Methan-Derby – 26 Stationen, 11 Ausgucke, 26 Fackeltürme, 40 Kugeltanks (1,1–7,8 m), 38 Ventilkreuze; 149 Gasfackeln (92 / 57; 77 bei Details 0,7) auf 11 468 m = eine je 77 m; 404 Irrlichter (206 / 198; Becken 757–1315: 220, Becken 4676–5146: 184).
- Einfahrt in die Nebenstrecken (niedrigstes Tempo ÷ Tempo 60 Samples vor der Gabelung, Pod 0 / 3 / 7): Malastare-Hochbahn 0,97 / 0,97 / 0,95 · Malastare-Stollen 0,96 / 0,95 / 0,91 · Methan-Seitenschlucht 0,98 / 0,97 / 0,95 · Methan-Hochbahn 0,97 / 0,97 / 0,93 – kein Wandkontakt, kein neuer Eintrag in `ENTRY_TODO`. Stoß an Gabelung / Einmündung (m/s): 0,3 / 5,1 · 0,7 / 0,2 · 1,0 / 0,2 · 1,2 / 4,0 (Grenze 15).
- 150-s-Simulation: Malastare-100 – kein Ausfall, Schnitt 92 m/s (der Sprint endet vor 150 s – dasselbe Artefakt wie beim Kristallschlucht-Sprint), 30 Überschläge / 300 Rutscher, Hochbahn 6 × genommen / 6 × am Ende verlassen, Stollen 7 × / 7 ×, 11 Teile verloren · Methan-Derby – kein Ausfall, Schnitt 127 / langsamster 120 m/s, 20 Überschläge / **587 Rutscher** (Prismen-Ring 399, Kristallschlucht 298 im selben Lauf), Seitenschlucht 7 × / 6 ×, Hochbahn 7 × / 7 ×, 13 Teile verloren.

### Was der Bau gelehrt hat
1. **Ein rechter Winkel ist ein Bogen aus zwei Sehnen von 179 m** (R = 2 Einheiten bei Maßstab 0,9, also 234 m; `corner(…, RC, 2, …)`): mit drei Sehnen (119 m) liegt jede Sehne unter der Grenze von 135 m für Kreuzungsstrecken, die Geraden am Bogen sind `nearCross` und können nie offene Fläche werden – der See landete auf dem falschen Schenkel. Mit zwei Sehnen und Pufferpunkten 1,3 Einheiten in der Geraden landet er, wo er gezeichnet ist.
2. **Einen Entwurf OHNE Böden einebnen, dann MIT ihnen bauen** (`NO_SURFACES=1` im Entwurfs-Läufer – ein neuer Schalter in der Notizdatei `tools/ci/out/_draft.ts`, der `globalThis.NO_SURFACES` setzt; der Builder übersprang den Boden-Durchgang bei dieser Flagge schon): ein Seebecken liegt auf der MITTLEREN Höhe seines Laufs und zieht die Straße mit, Einebnen gegen einen Bau mit Seen jagt sich selbst (nach fünf Runden lag der See 60 m über der Straße, weil jede Runde eine Handkorrektur anwandte). Rezept: mit Rampen, Schluchten und Set-Pieces, ohne Seen einebnen; dann die beiden Kontrollpunkte des Sees um das heben, was das Becken absackt (hier +4,1 Entwurfseinheiten für beide Seen des Sprints; beim Methansee des Rundkurses musste stattdessen die Ecke DAVOR tiefer), und mit `TOOL=cp` prüfen.
3. **Rampenstellen brauchen vier Nachkommastellen in `data.ts`:** `at: 0.0585` als `0.059` geschrieben verschob die Rampe um vier Samples und – über den gemeinsamen Zufallsstrom – drei der vier Standardtunnel (einen davon auf ein umgangenes Stück). Das Schreibskript rundet `at` auf 4 Stellen, Punkte auf 3.
4. **Drei Kontrollpunkte halten einen Sprung vor dem Ziel nicht:** die Hügel werden an Rampen und Kreuzungen ausgeblendet, aber eine Rampe 100 Samples hinter einer Unterführung mit Kontrollpunkten im Abstand von 175 m ließ Steigungen von −10 … +18 %. Abhilfe: Kontrollpunkte etwa alle 90 m zwischen Unterführung und Ziel, die Rampe an den Tunnelausgang (0,9424).
5. **Die Sehne einer 90°-Ecke**, die `a` vor ihr abzweigt und `a` nach ihr einmündet, hat roh das Verhältnis cos 45° = 0,71, gebaut mit ihren Mündungen ≈ 0,77–0,84; a = 9,5 Einheiten bei Maßstab 0,9 ergibt ≈ 2,0 km Nebenstrecke für ≈ 2,45 km Hauptstrecke und 3–4 s Gewinn. Eine Hochbahn über die INNENSEITE einer Ecke kreuzt über den zweiten Schenkel und mündet von außen ein – das findet der Planer selbst.
6. **Set-Pieces auf die Geraden zwischen den zwei Ecken eines Armendes** (234 m), weg von jedem umgangenen Stück; ein Standardtunnel kann diese Gerade belegen – dann rückt der Builder das Set-Piece zur nächsten freien Stelle (der Rotor des Rundkurses landete bei 5441, als es die Nebenstrecken gab und die Tunnel gewandert waren).
7. **Das Budget auf der LÄNGSTEN Strecke einer Welt zählen, nicht auf der ersten.** Der erste Bausatz kam auf 54 898 / 74 496 Dreiecke (der Rundkurs ist 15,3 km lang: 26 Stationen, 11 Ausgucke). Was ihn senkte: kein dritter Mast und keine Ketten dahin (−277 Dreiecke je Station – die größte einzelne Ersparnis), Ventilkreuze ohne Flansche und höchstens zwei je Station, Gasfackeln mit fünfseitigen Rohren (50 Dreiecke je Stück), Tankbeine dreiseitig ohne Füße, ein Band am Fackelturm.

### Geprüft
- `npm run check` grün (Exit 0): Typecheck, **„All 254 unit checks passed."** (vorher 252), Pod-Audit „All pods passed the audit", Simulation aller 17 Strecken (45 s) „All tracks passed." – Malastare-100 kein Ausfall, Schnitt 131 / langsamster 121 m/s; Methan-Derby kein Ausfall, 130 / 123 m/s.
- **Rot vor grün** (Ausgangslage mit dem alten `unit.ts`: 250 bestanden, 2 rot): (1) „alts: every track has two Nebenstrecken …" erwartete noch `malastare,methane` in der Ausnahmeliste – eine veraltete Erwartung; (2) die allgemeine Bausatz-Prüfung: „malastare: a tank (6.5 m high) has its foot 0.0 m off the ground" – `tank` fehlte in der Liste der großen Teile (ein Fehler der Prüfung, nicht des Spiels); (3) im ersten vollen Lauf: „malastare: a wisp stands -4.5 m from a road" – Irrlichter brennen absichtlich über den Seebecken der Fahrbahn; die allgemeine Schleife überspringt `wisp` jetzt (wie `string`), die neue Malastare-Prüfung deckt sie ab. Kein Fehler des Spiels gefunden.
- Änderungen in `tools/ci/unit.ts`: **`ALT_TODO` gelöscht** – die Prüfung verlangt jetzt, dass die Liste der Strecken ohne Nebenstrecken leer ist; Breiten-Prüfung: `malastare` und `methane` neu gebaut, `LEGACY_WIDTHS.size` = 9, ≥ 8 neu gebaute Strecken (offene Flächen: Malastare 1960 m, Methan 2108 m, halbe Breite höchstens 54 m); allgemeine Bausatz-Prüfung: `tank` ist ein großes Teil, `wisp` übersprungen; Helligkeits-Prüfung umbenannt, schließt Malastare ein – Leuchten höchstens 1,50 (die Glut in den Feuerkörben der Ausgucke), Lampen höchstens 2,10, neue Tagesregel: jeder Leucht-Eckpunkt, der keine Glut ist, liegt in 0,9–1,01 (die Flächen der Drucklampen: 198 / 228 Eckpunkte bei 1,00); die Draw-Call-/Budget-Prüfung besteht unverändert. Eine Kommentarzeile in `tools/ci/sim.ts` („16 tracks" → „17 tracks").
- Neue Prüfung „ambience: Malastare – a pump station of the methane workers …" und „ambience: Malastare – gas flares line the open main road, will-o'-the-wisps burn on the swamp and the methane lake …" (Inhalt: `docs/regeln/tests.md`; Messwerte unter „Zahlen").
- Der Prüf-Agent hat die Streckenfakten mit einer eigenen Probe gegen die gebauten Strecken geprüft (Notizdatei `tools/ci/out/_mlprobe.ts`): N, Brücke, Unterführungen, Rampen, Lücken, Seen und die Längen der vier Nebenstrecken stimmen; die Linsen-Karte hatte beide Strecken schon.
- **Builds:** `npm run build` → `dist/index.html` 16 686 kB (eine Datei), `npm run build:web` → `build/` – beide Exit 0, beide auf dem endgültigen Quelltext.
- Im Harness (in-app-Browser, WebGPU, 1280 × 720): Strecke 8 bei Tag (eine Pumpstation: zwei Kugeltanks auf hohen Beinen, Fackelturm mit Abscheider, Masten, Wimpel; eine Gasfackel mit blauer Flamme) und bei Nacht (die Station mit Lichterkette, die orange Flamme auf dem Turm, Feuerschein, Lampen an den Tanks; Sumpf und Methansee) · Strecke 11 bei Nacht (Methansee, Sumpf mit blauen Irrlichtern am Ufer, die Straße mit einer Gasfackel) und bei Tag (drei Stellen: Ostarm, Westarm, Südarm mit einem Felsbogen) · die Übersicht aller 17 Umrisse (`outlines.html`).
- **Renn-Setup der echten App** (Dev-Server `podracer-dev`, nicht die gebaute Datei): 17 Zeilen in der Streckenliste bei 1280 × 720, 1024 × 600, 800 × 1000, 1920 × 1080 und 2560 × 1440 – `data-fit-shrunk` überall 0, nichts scrollt, nichts außerhalb des Fensters, `window.__padNav.unreachable()` leer; beide Malastare-Strecken zeigen Plan, Beschreibung (drei Zeilen) und Zahlen (13,94 km / 3 Sprünge / 2; 15,31 km / 2 / 2).

### Nicht geprüft
- `pui.mjs` und `ppad.mjs` selbst: sie brauchen Puppeteer, das auf diesem PC nicht installiert ist (die Liste wurde von Hand im Browser geprüft, siehe oben).
- Beide Strecken in Bewegung; die Nebenstrecken von innen (Mündungen, das Gewölbe des Stollens, das Deck der Hochbahn); der Bausatz bei niedrigen Details; Bildrate. Von Hand gefahren ist nichts.
- Die Helligkeit der Flammenfarben selbst (`GAS_RIM` [0.12, 0.5, 1.7], `GAS_CORE` [0.75, 1.7, 2.0], `GAS_GLOW` [0.4, 1.25, 2.0] – nach den Zahlen ≤ 2,1, aber die Prüfung liest nur Leucht-Mesh, Lampen und Sporen); nichts lief auf einer echten GPU in der Prüfung.
- 587 Rutscher in 150 s auf dem Methan-Derby: ob sich die 16 rechten Winkel (R = 234 m) für einen Menschen zu eng anfühlen.
- Im 45-s-Lauf der vollen Prüfung steht die Seitenschlucht des Methan-Derbys bei „7 × genommen, 1 × am Ende verlassen" und der Stollen des Sprints bei „0 ×" – der Lauf endet, während das Feld noch auf bzw. vor ihnen ist (die 150-s-Läufe zeigen 7 / 6 und 7 / 7); darüber hinaus nicht geprüft.

## Abschluss (2026-12-11)
### Was der Auftrag geliefert hat
**17 Strecken: 9 Rundkurse, 8 Sprints – jeder Planet hat einen Rundkurs und einen Sprint.** Jede Strecke außer den beiden von Oovo IV (sie sind die Vorlage, gebaut im Auftrag davor) wurde neu gebaut; jede Strecke hat zwei Nebenstrecken von zwei Arten (Hochbahn, Stollen, Seitenschlucht, Seeröhre); `ALT_TODO` ist aus `tools/ci/unit.ts` gelöscht. Jede Welt hat einen eigenen Bausatz am Streckenrand (`ambience.ts`), jede Strecke einen eigenen Umriss.
- **Tatooine:** Boonta-Kessel 13,4 km, Dünenpass 13,7 km, Mos-Espa-Arena 13,5 km – Rennlager und Ausgucke; neue Art Seitenschlucht.
- **Ando Prime:** Frostspalt-Ring 15,0 km, Heulerschlucht-Sprint 14,8 km – Schneekuppeln, Schneestangen mit Lauflicht, Polarlicht.
- **Vulkanwelt:** Magma-Inferno 14,8 km, **neu** Aschefall-Sprint 14,8 km – Vulkanwache, Glutkegel mit Lavafontäne.
- **Dschungelmond:** Dschungelfluss-Sprint 14,4 km, **neu** Kronendach-Ring 15,6 km (am 2026-12-11 als Krone neu gezeichnet) – Pfahldörfer, Leuchtpilze.
- **Aquilaris:** Küstenlauf 15,0 km (Kleeblatt), **neu** Hufeisenriff-Sprint 12,4 km – Küstenwache-Posten, Leuchtbaken; neue Art Seeröhre.
- **Oovo IV:** Gefängnis 17,3 km, Henker-Sprint 11,5 km – unverändert (Vorlage).
- **Kristallschluchten:** Kristallschlucht-Sprint 13,6 km (Spitzbogen), **neu** Prismen-Ring 13,1 km (Sechseck mit zwei Wendeln) – Schürferlager, Wegkristalle; Gegner zielen an Gabelungen auf die Nebenstrecke.
- **Malastare:** Malastare-100-Sprint 13,9 km (eckige Spirale), Methan-Derby 15,3 km (Kreuz) – Pumpstationen, Gasfackeln, Irrlichter.

### Commits
`5a1eadb` Tatooine · `7fb057a` Ando Prime (am 2026-12-06 gepusht) · `5455540` Vulkanwelt · `07607b9` Dschungelmond · `5cfebcd` Aquilaris und `70c8030` Nachtrag Git-Stand (am 2026-12-08 gepusht – `origin/nextgen-g` = `70c8030`) · `6f1cf5a` Kronendach-Ring „Krone" · `a193b6c` Kristallschluchten · der Commit nach `a193b6c` Malastare und Abschluss. Alles nach `70c8030` liegt nur lokal; gepusht wird nur auf Wunsch des Nutzers.

### Was offen ist
In `TODO.md` → Abschnitt 11: zwei unsaubere Einfahrten (`ENTRY_TODO`: frost:2, magma:2) · Gewinne außerhalb von 2–5 s (Dschungelfluss-Hochbahn +1,3 s, Dschungelfluss-Seitenschlucht +5,2 s, Aschefall-Hochbahn +5,0 s, Methan-Hochbahn Pod 7 +1,9 s) · der senkrechte Stoß an der Hochbahn-Einfahrt des Magma-Inferno · 2 von 12 Gegnern blieben im Stollen des Prismen-Rings · Gegner verfehlen Höhlenabzweige · Umriss-Vettern (Frostspalt ↔ Dschungelfluss 0,853, Dünenpass ↔ Henker 0,759) · 587 Rutscher auf dem Methan-Derby · `pui.mjs` / `ppad.mjs` mit Puppeteer · `CLAUDE.md` nennt noch „13-track node physics sim" (nur der Nutzer ändert die Datei).

### Was nie geprüft wurde
- Keine der neu gebauten Strecken wurde von Hand gefahren; gefahren sind sie nur von den Gegnern der Simulation.
- Keine Bildrate, kein „Ultra" am Gaming-PC des Nutzers (RTX 4090) – nur Dreiecke und Draw-Calls.
- Was sich bewegt (Lauflicht, Lavafontäne, Leuchtsporen, Doppelblitz der Baken, Welle der Wegkristalle, Flammen), nur in Standbildern gesehen.
- Die Bausätze bei niedrigen Details im Bild (nur Zahlen).

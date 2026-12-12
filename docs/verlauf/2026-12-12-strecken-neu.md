# 2026-12-12 – Sechs Strecken neu entworfen und gebaut (Zweig `strecken-neu`)

Zweig: **`strecken-neu`**, angelegt von `multiplayer` @ `d2cca52` (enthält Splitscreen und Online). Ein Commit je fertiger Welt; nichts gepusht. Diese Datei wächst mit jeder Welt um einen Abschnitt. Vorher: [Online](2026-12-12-online.md); die Strecken, die hier ersetzt werden, stammen aus dem Auftrag [Alle Strecken aufwendiger](2026-12-05-alle-strecken-aufwendiger.md).

## Auftrag
Wortlaut des Nutzers (2026-12-12):

> leider haben sämtliche neu überarbeitete strecken, einen viel zu einfachen Streckenverlauf bekommen: zu viele grade abschnitte, zu symmetrisch, daher keine Herausforderung, zu leicht. es kommt mir fast so vor als hättest du die Strecken Namen als design vorgabe genommen zum beispiel: der "Kronendach-Ring" rundkurs sieht wirklich aus wie eine krone.
> die alten strecken wirken viel aufwendiger und verschachtelter. gute beispiele sind etwa: "Frostspalt-Ring", "Magma-Inferno", "Dschungelfluss-Sprint" oder "Aschefall-Sprint".
> ich habe screenshots der schlechten strecken in den ordner `.strecken` gelegt.
>
> Erstelle die schlechten Strecken Verläufe neu oder erweitere sie, so dass sie komplizierter, verzweigter, längere/weitere sprünge, bessere und längere tunnel/höhlensysteme und keine kopien oder zu starke ähnlichkeiten von anderen strecken haben. Jede strecke soll individuell sein!
>
> designe erst die neuen strecken Verläufe und zeig sie mir bevor du sie umsetzt.

Freigabe des Entwurfs: „Ja, umsetzen" – dazu der Wunsch nach einem eigenen Zweig (`strecken-neu` von `multiplayer`).

## Entwurf
- Entwurfsblatt: `.strecken/entwurf/strecken-entwurf.html` („Sechs Strecken neu entworfen – Entwurf zur Freigabe"); freigegebene Skizzen: `tools/ci/out/entwurf-2026-12-12/v6.json` (Skript `v6.py`, Plan `plan.json`). Beides liegt außerhalb von Git.
- Maßstab laut Entwurfsblatt sind die vier guten Strecken: 13–25 % gerade Stücke, 1,3–1,7 Kurven je km, 3–4 Kreuzungen. Die sechs alten Verläufe lagen bei 29–59 % und 0,6–0,9 Kurven je km.
- Neu entworfen: **Kronendach-Ring** (`canopy`), **Methan-Derby** (`methane`), **Malastare-100-Sprint** (`malastare`), **Prismen-Ring** (`prism`), **Kristallschlucht-Sprint** (`crystal`), **Hufeisenriff-Sprint** (`reef`). Keine Figur, kein Name als Vorlage; jeder Verlauf gegen alle anderen Umrisse geprüft (`tools/ci/outlineSim.ts`).

## Stand je Welt
| Welt | Strecken | Stand |
|---|---|---|
| Dschungelmond | Kronendach-Ring | **fertig** (dieser Commit; Abschnitt unten) – mit den neuen Bausteinen des Builders |
| Malastare | Methan-Derby, Malastare-100-Sprint | offen – als Nächstes |
| Kristallschluchten | Prismen-Ring, Kristallschlucht-Sprint | offen |
| Aquilaris | Hufeisenriff-Sprint | offen – braucht eine lange Seeröhre der Hauptstrecke mit Glaskuppel; die Unterstützung im Builder ist noch zu schreiben |
| – | Abschluss | offen – Schlussdurchgang über alle sechs |

## Entscheidungen
**Vom Nutzer:** erst entwerfen und zeigen, dann bauen („Ja, umsetzen"); eigener Zweig `strecken-neu` von `multiplayer`; ein Commit je fertiger Welt.

**Vom Agenten, beim Bauen festgelegt:**
1. Ein **Weitsprung** ist bei vollem Tempo zu schaffen, nicht nur mit Boost; wer zu langsam ankommt, schafft ihn nicht. Damit das überhaupt möglich ist, ist die Gegenseite einer breiten Lücke jetzt eine Felswand (Klippen-Regel, unten) – bis dahin hoben die Repulsoren jeden Pod wieder auf die Fahrbahn, der bis 14 m unter der Kante ankam: keine Lücke ließ sich verpassen.
2. Je neu gebauter Strecke ein Weitsprung und ein Abwurf.
3. **Nebenstrecken müssen technisch sein**, nicht nur kürzer: auf einer kurvigen Hauptstrecke (110–120 m/s im Mittel) gewinnt eine glatte Nebenstrecke, voll geflogen, 7–10 s (Grenze 1–6 s). Die Nebenstrecken des Kronendach-Rings sind deshalb Wellen mit Bögen von R 60–100 m.
4. Drei Nebenstrecken auf dem Kronendach-Ring statt zwei (die Unit-Prüfung erlaubt jetzt zwei oder drei, von mindestens zwei Arten).

## Neue Bausteine des Builders (für alle sechs Strecken)
1. **Abwurf (`TrackDef.drops: { at, h, rise? }[]`):** die Fahrbahn steigt über `rise` Meter (Standard 260 m) sanft um `h` Meter (12–18), ist an der Kante eben, endet dort und geht `h` Meter tiefer weiter. `DROP_GAP` 6 Samples Lücke hinter der Kante, danach `DROP_LAND` 230 m Landezone. Neu `Sample.drop`, `Sample.land`, `TrackData.drops` (`{ idx, h, rise }`). Die Kante sucht `findStraight` wie bei einer Rampe – die Abwürfe kommen NACH den Rampen dran. Am ganzen Anstieg und in der Landezone keine Hügel, kein See, keine Dünen. Hinter der Kante gräbt das Gelände keine Schlucht (`terrain.ts`: `!s.drop`).
2. **Landezone (`Sample.land`):** hinter einem Abwurf und hinter jeder Lücke breiter als `WIDE_GAP` 50 m (dort bis `LAND_FAR` 215 m hinter der Lippe). Kein Hindernis, kein Set-Piece, kein Tunnel- oder Höhlenmund, keine Gabelung, keine offene Fläche darauf.
3. **Weitsprung:** eine Rampe `{ len: 56, h: 6, gap: 116 }` (die übrigen Rampen 36 m lang, 2–3 m hoch). In den Prüfungen ist jede Lücke über 90 m ein Weitsprung: bei vollem Tempo bis 150 m statt 145 m, mit Boost bis 200 m statt 190 m.
4. **Klippen-Regel (`physics.ts`):** `PodState.overGap` merkt, dass der Pod im Schritt davor über einer Lücke war; kommt er auf einem `land`-Sample tiefer als `CLIFF_HIT` 0,6 m über der Fahrbahn an, ist er in die Felswand geflogen – Ereignis `fall`, `kill`, Neustart hinter der Lücke. Schmale Lücken (bis 50 m) heben einen langsamen Pod weiter hinüber.
5. **Eigene Höhle (`TrackDef.cave: { len, depth, chambers, at? }`):** Länge in Samples (2 m), Tiefe, Kammern, gewünschte Stelle als Rundenanteil. Die Suche probiert die volle Länge erst bei ± 2 %, dann ± 6 % um `at`, dann überall – erst danach kürzt sie (1 → 0,9 → 0,8 → 0,7 → 0,62): Länge geht vor Ort. Ab 5 Kammern zwei Höhlenabzweige (einer um die ersten, einer um die letzten Kammern); für eine eigene Höhle gilt die Knick-Regel von Oovo IV (kein Abzweig mit einem Bogen enger als R 45 m).
6. **Tunnel je Strecke (`TrackDef.tunnels: { n, long? }`):** `n` Standardtunnel; die in `long` (Meter je Tunnel) zuerst, auf der Strecke mit den meisten Wänden und den wenigsten Bögen (passt die Länge nicht: 85 %, dann 70 %).
7. `findStraight(…, back = 35)`: wie viele Samples VOR der Stelle frei von Kreuzungen sein müssen (Abwurf: sein ganzer Anstieg).
8. **Intro-Flug (`introFlight.ts`):** hinter der Kante eines Abwurfs hält die Kamera die Höhe der Kante und sinkt über 180 m auf die untere Fahrbahn – vorher folgte sie der Stufe und stieg oder sank dort mit 448 m/s.
9. **Pfahldörfer (`ambience.ts`):** kein Dorf ohne Pfahlhütte (Grund `camp: huts`) – auf dem neuen Ring standen sonst nur Masten an einer Böschung.
10. **`tools/ci/altplan.ts`:** Option `rmax=<m>` – nur Wege, deren engster Bogen enger ist (technische Nebenstrecken).
11. **Unit-Prüfungen: jetzt 276** (vorher 273). Neu: „jump: the far side of a gap wider than 50 m (WIDE_GAP) is a cliff …", „drops: every Abwurf of a track is built …", „cave: a track with its own cave (TrackDef.cave) …" (prüft auch `TrackDef.tunnels`). Geändert: `alts:` nimmt zwei oder drei Nebenstrecken von mindestens zwei Arten; die Sprung-Prüfungen kennen den Weitsprung (Lücke über 90 m: bei vollem Tempo mit 15 m Reserve, langsame Pods nicht verlangt); die Steilhang-Regel der Leuchtpilze wird jetzt auf einem welligen Testgrund geprüft (Wellen 7 m hoch) statt an einer Böschung des alten Kronendach-Rings, die es nicht mehr gibt.

## Dschungelmond: Kronendach-Ring (2026-12-12)
Neu gezeichnet als verschlungenes Knäuel ohne Figur: vom Start im Westen um den schmalen Westbogen (Sumpf), im S quer durch die Mitte nach Südwesten, über ein drittes Viadukt zum Weitsprung, durch die Südschleife mit der Kiesfläche und einem Sprung, im zweiten S zurück durch die Mitte (zweimal unter dem ersten S hindurch), der Abwurf in den Ostbogen mit der Wurzelhöhle und seinen Buchten, von Osten unter der eigenen Bahn zurück zum Start. Vorlage: Skizze v6; die Kontrollpunkte in `data.ts` sind von Hand nachgearbeitet (Ecken 6, 8, 17 und 23 mit je zwei Hilfspunkten 180 m vom Scheitel geschärft).

### Zahlen
- **Strecke:** 15,63 km, 31 Kurven, 52 Kontrollpunkte, `difficulty: 4` (vorher 3). Vier Kreuzungen mit der eigenen Bahn: zwei Viadukte (Δy 36 m), zwei Brücke + Tunnel (Δy 43 und 44 m). Offene Flächen 1790 m.
- **Sprünge:** Weitsprung über die Schlucht (Lücke 116 m, Runde 0,27), dazu zwei Sprünge (70 m bei 0,40, 74 m bei 0,915). Abwurf 15 m in den Ostbogen (0,64).
- **Wurzelhöhle:** 1184 m, sechs Kammern, zwei Höhlenabzweige (Runde 0,73–0,80). Zwei Standardtunnel (306 m und 286 m).
- **Nebenstrecken** (Gewinn für die Pods 0 / 3 / 7, `routes.mjs`):

| Name | Art | Länge | Hauptstrecke | engster Bogen | Gewinn |
|---|---|---|---|---|---|
| Kronenpfad | Hochbahn – ein Steg auf Pfeilern in den Baumkronen, von Hand auf Entwurfshöhe 36 gehoben | 2107 m | 2828 m | R 56 m | +2,3 … +4,5 s |
| Wurzelstollen | Stollen | 1599 m | 1908 m | R 121 m | +1,7 … +2,1 s |
| Farnklamm | Seitenschlucht am ersten S | 1498 m | 1648 m | R 82 m | +4,1 … +5,5 s |

- **Gegner Pod 0:** Runde 128,1 s, Mittel 125 m/s, 5 Blöcke unter 110 m/s, 12 Blöcke mit R < 100 m. Zum Vergleich: Frostspalt-Ring 138,5 s / 13 langsame Blöcke, Magma-Inferno 116,4 s / 4, Aschefall-Sprint 110,1 s / 4.
- **Simulation:** 0 Ausfälle, Mittel 113 m/s, langsamster Pod 102 m/s, längste Flugzeit 1,3 s.
- **Umriss (`outlineSim.ts`):** höchste Ähnlichkeit mit einer anderen Strecke 0,588 (Dschungelfluss-Sprint); Zwillinge beginnen bei etwa 0,8. Die Krone vom 2026-12-11 lag bei 0,602.
- **Weitsprung:** waagerecht 135 m, Nase hoch 165 m, Nase runter zu kurz; mit 80 m/s gehalten fällt der Pod und kommt hinter der Lücke zurück, mit 110 m/s gehalten 116 m.
- **Abwurf:** volles Tempo 134 m in 0,98 s, 60 m/s 62 m, Boost 180 m; kein Verlust an der Hülle.
- **Bausatz `jungle`** (gemessen wie die Unit-Prüfung: ohne `taken`): bei Details 1,6 8 Draw-Calls, 49 246 Dreiecke (20 Pfahldörfer mit 34 Pfahlhütten und 20 Einbäumen, 9 Ausgucke, 358 Leuchtpilze in 126 Gruppen: 64 links / 62 rechts, 69 jade / 57 violett); bei 0,7 65 Gruppen; bei 0,4 8 Draw-Calls, 18 049 Dreiecke. Grenze 60 000.

### Abweichungen vom Entwurfsblatt
- Weitsprung mit Lücke 116 m statt etwa 105 m – dazu die neue Klippen-Regel.
- Abwurf bei Runde 0,64 und Höhle bei 0,73–0,80 (das Blatt zeigt den Abwurf „in der Mitte", die Höhle unter dem Ostbogen).
- Die dritte Nebenstrecke ist die **Farnklamm** am ersten S statt der „Flussklamm" am Westbogen: so nah am Start darf keine Gabelung liegen (Regel: keine Gabelung innerhalb von 300 Samples nach dem Start).
- Namen der Nebenstrecken: Kronenpfad, Wurzelstollen, Farnklamm. Längen kürzer als im Blatt geschätzt (Kronenpfad 2,1 statt 2,4 km, Wurzelstollen 1,6 statt 1,7 km); die Wurzelhöhle 1,2 statt 1,4 km.

### Geprüft
- `npm run check` grün auf dem Endstand: Typecheck, „All 276 unit checks passed.", Pod-Audit, Simulation „All tracks passed.", `check:net`.
- `npm run build` → `dist/index.html 16,728.96 kB │ gzip: 11,630.92 kB`; `npm run build:web` gebaut.
- Fingerabdruck alter gegen neuer Builder: die 16 anderen Strecken werden genau wie vorher gebaut.
- Bilder im Harness angesehen: Weitsprung, Abwurf, Höhle, Kronenpfad.

### Nicht geprüft / bekannte Schwächen (stehen in `TODO.md` Abschnitt 14)
- Keine Probefahrt eines Menschen, keine Bildrate gemessen.
- Der schnelle Gegner (Pod 0) verfehlt die Münder der Höhlenabzweige (ein Wandkontakt; die Höhle liegt in einem Bogen von R 85–120 m); Pod 3 nimmt sie.
- In der 17-Strecken-Simulation nahm kein Gegner den Kronenpfad (Wurzelstollen 5 ×, Farnklamm 8 ×).
- Stöße an den Höhlenabzweigen bis 6,5 m/s (Probe `tools/ci/out/_forkbump`; erlaubt sind 10 m/s).
- Die Stufe des Abwurfs zeigt eine gestreckte Grastextur.

## Gelernte Regeln (eingetragen mit Datum 2026-12-12)
- `docs/regeln/strecken.md`: eigener Umriss ohne Figur, der Name ist keine Vorlage (ersetzt die Form-Tabelle vom 2026-12-08/11) · gerade Stücke einer Catmull-Rom-Spline · enge Ecken von Hand · Nebenstrecken technisch · eine Hochbahn aus dem Planer liegt auf Geländehöhe · keine Gabelung in den ersten 300 Samples · Abwurf, Weitsprung, eigene Höhle und Tunnel als Bausteine · Knick-Regel auch für eigene Höhlen.
- `docs/regeln/physik-steuerung.md`: Klippen-Regel.
- `docs/regeln/tests.md`: die neuen Unit-Prüfungen (276), Steilhang-Regel auf welligem Grund, `altplan rmax=`, `?nophoto` zeigt falsche rot-weiße Streifen.

## Erledigt (aus `TODO.md`)
Nichts vollständig. Der Punkt „Sprünge auf den sechs Schlucht-Strecken" (Abschnitt 9) bleibt offen: die Bausteine gibt es jetzt, genutzt hat sie bisher nur der Kronendach-Ring (keine der sechs Schlucht-Strecken).

## Git
- Commit „Kronendach-Ring …" auf `strecken-neu` (dieser Commit), danach `git gc --prune=now`; nicht gepusht. Prüfen: `git log --oneline multiplayer..strecken-neu`.

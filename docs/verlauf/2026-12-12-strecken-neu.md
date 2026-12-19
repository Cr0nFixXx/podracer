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
| Dschungelmond | Kronendach-Ring | **fertig** (Commit `e99ee1f`; Abschnitt unten) – mit den neuen Bausteinen des Builders |
| Malastare | Methan-Derby, Malastare-100-Sprint | **fertig** (Commit `4af83b6`; Abschnitt unten) – dazu `TrackDef.level`, `TrackDef.open`, `LONG_FORK` |
| Kristallschluchten | Prismen-Ring, Kristallschlucht-Sprint | **fertig** (2026-12-19; Commit „Kristallschluchten neu entworfen: …", Hash: `git log`; Abschnitt unten) – dazu `TrackDef.tunnels.at`, `CAVE_TWIST` |
| Aquilaris | Hufeisenriff-Sprint | offen – als Nächstes (Generator `tools/ci/out/bau/reef.py`, Entwurf noch zu lang und zu glatt); braucht eine lange Seeröhre der Hauptstrecke mit Glaskuppel; die Unterstützung im Builder ist noch zu schreiben (`HANDOFF.md` → „Nächster Schritt") |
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

Dazu mit Malastare (2026-12-12):

12. **Ebene Stücke (`TrackDef.level?: [number, number][]`):** Rundenbereiche ohne die Hügel des Builders (`damp` nach den Rampen) – die Straße hält dort die Höhe ihrer Kontrollpunkte. Anlass: zwischen zwei gedämpften Zonen (Start, Rampen, Abwürfe, Kreuzungen), die 100–300 Samples auseinander liegen, kommen die Hügel zurück – auf dem Methan-Derby eine Senke von 29 m zwischen zwei Viadukten; die Pipeline-Trasse mündete dort mit einem Höhenschlag von 12,7–13,9 m/s. Methan-Derby `[[0.03, 0.165], [0.699, 0.826]]`, Sprint `[[0.2, 0.44], [0.838, 0.935]]`.
13. **Beläge der offenen Flächen je Strecke (`TrackDef.open?: [string, string]`):** der der längeren Fläche zuerst; ohne Eintrag `THEME_SURFACES[theme].open`. Sprint: `['swamp', 'methane']` – der Sumpf liegt in der Haarnadel (längere Fläche), der Methansee hinter dem Weitsprung.
14. **Lange Tunnel vor einer Gabelung (`LONG_FORK = 90`):** ein langer Tunnel (`TrackDef.tunnels.long`) endet nicht innerhalb von 90 Samples (180 m) vor der Gabelung einer Nebenstrecke – die Mündung wäre aus 560 m Tunnel nicht zu sehen, und die Pfeiltafel der Gabelung (`prison.ts`: 100 m und mehr davor, unter freiem Himmel) fände keinen Platz. Nur der Sprint nutzt `long`.
15. **Irrlichter (`ambience.ts`, Kit `refinery`):** neue Konstante `WISP_NEAR = 120`; die Straße, der ein Irrlicht am nächsten liegt, muss ein See-Sample sein. Ein Irrlicht über der Straße verliert sonst seinen Versatz längs der Straße; eines draußen auf der Flüssigkeit verliert erst den Versatz, rückt dann ans Ufer (60 %, 30 % der Entfernung) und entfällt, wenn nichts passt. Anlass: Methan-Derby – ein Irrlicht 87 m innen im Westbogen neben Straße ohne Flüssigkeit; Sprint – eines über der Straße im rechten Winkel hinter dem Methansee.
16. **Unit-Prüfungen: jetzt 280** (vorher 276). Neu: `level:` (TrackDef.level), `open:` (TrackDef.open), „tunnels: a long tunnel (TrackDef.tunnels.long) does not end within 90 samples before the fork of a Nebenstrecke …". Die vierte: „bridges: the terrain stays below the deck of every bridge of methane …" – diese Prüfung läuft je Strecke mit einer Brücke der Hauptstrecke, und das Methan-Derby kreuzt sich jetzt selbst (das Kreuz vom 2026-12-11 tat es nicht).

Dazu mit den Kristallschluchten (2026-12-19):

17. **Gewünschte Stelle eines langen Tunnels (`TrackDef.tunnels.at?: number[]`):** je langem Tunnel (`tunnels.long[k]`, Meter) der Rundenanteil seiner Mitte. Der Builder sucht innerhalb von 2 % der Runde um diese Stelle, dann 6 %, dann überall; mit einer Stelle kosten Kurven nichts (der Entwurf will die Kehre im Fels), und das nächste freie Stück gewinnt. Ohne Stelle nimmt ein langer Tunnel das geradeste Stück mit Wänden – auf dem Berg des Prismen-Rings war das die Startgerade. Prismen-Ring: Kehrtunnel 476 m (Samples 1996–2234); Kristallschlucht-Sprint: Kehrtunnel 520 m (2362–2622, `at` 0,31).
18. **Höhlendach über der Querneigung (`CAVE_TWIST` 0,5):** das Gewölbe wird Sample für Sample mit der Querneigung geschert. In einem S-Bogen in einer Höhle ändert sich die Querneigung über die Länge eines Pods, an der Wand kommt das Gewölbe dann um (Änderung der Querneigung über den Pod) × (Abstand von der Mittellinie) herunter. Der Builder legt jetzt auf das Dach jedes Höhlen-Samples `CAVE_TWIST × |bank(k+6) − bank(k−6)| × hw` (k ± 6 Samples = 24 m). Gilt für jede Höhle des Spiels (Höhlen der Welten und `TrackDef.cave`); Dächer werden nur höher. Gefunden vom vollen Check: „tunnel ceiling: every pod fits under every tunnel" schlug in 1 von 435 072 Lagen fehl – Prismen-Ring, Sample 4497, ein Hals (Dach 27 m, halbe Breite 31 m) auf dem Umschlag der Delle in der Gipfelschleife (Querneigung +0,20 → −0,20 auf 36 m): einem Racer, der aufrecht an der Wand fuhr, fehlten 0,39 m. Mit der Regel ist das Dach dort 30,2 m hoch, und die engste Stelle des Spiels hat 0,57 m Luft. Die gezielten Läufe hatten die Gruppe `tunnel ceiling` nicht enthalten.
19. **Unit-Prüfungen: jetzt 355** (vorher 354). Neu: „tunnels: a long tunnel with a wanted place …".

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

## Malastare: Methan-Derby und Malastare-100-Sprint (2026-12-12)
**Methan-Derby** (`methane`, Rundkurs) neu als Knoten ohne Figur: vom Startfeld im Südwesten über zwei Viadukte, der Nordbogen mit der Gasspeicher-Kaverne, Methansee und Weitsprung, um die Ostspitze in den Kringel (eine Schleife mit Sprung, die über ihre eigene Einfahrt zurückkommt), die Querfahrt nach Westen mit dem Abwurf, das Westohr mit Sprung und Sumpf, die Diagonale zurück zum Start. **Malastare-100-Sprint** (`malastare`, Sprint) neu als Geflecht aus drei Bahnen: Bahn 1 nach Osten, Bahn 2 zurück nach Westen, Bahn 3 im Süden wieder nach Osten. Generatoren `tools/ci/out/bau/methane.py` und `bau/malastare.py` (git-ignoriert).

### Zahlen – Methan-Derby
- **Strecke:** 15,58 km, N = 7839, y −30 … 38 m. Vier Kreuzungen: zwei Viadukte, zwei mit Tunnel unter der eigenen Bahn (2865–2980, 5365–5483).
- **Gasspeicher-Kaverne** (`cave: { len: 650, depth: 10, chambers: 5, at: 0.225 }`): Samples 1495–2097, 1204 m, eine Abzweigröhre (340 m). Standardtunnel 314, 322, 302 m (`tunnels: { n: 3 }`).
- **Sprünge:** Weitsprung (Rampe 2456, Lücke 116 m): eben 135 m, Nase hoch 166 m; mit 80 m/s fällt der Pod, mit 110 m/s 116 m. Zwei Sprünge (Rampen 3684, 5726, Lücke 70 m): 115 m bei voller Fahrt. **Abwurf** (Kante 5160, 13 m, `rise: 220`): voll 127 m / 0,93 s, 60 m/s 58 m, Boost 175 m, kein Rumpfschaden.
- **Set Pieces:** Rotor 4713, Tor 4079, Brücke 6665. Becken: Methansee 2140–2374, Sumpf 5934–6129. 98 Gasfackeln, 165 Irrlichter.
- **`level`:** `[[0.03, 0.165], [0.699, 0.826]]` – das Stück zwischen den beiden Viadukten und das Westohr.
- **Nebenstrecken** (Gewinn für die Pods 0 / 3 / 7, `routes.mjs`):

| Name | Art | Länge | Hauptstrecke | Gewinn | Wandkontakte |
|---|---|---|---|---|---|
| Pipeline-Trasse | Hochbahn ('deck') | 1249 m | 1512 m | +3,1 / +3,1 / +3,1 s | 0 |
| Nordklamm | Seitenschlucht ('gorge') | 2297 m | 2794 m | +3,1 / +3,0 / +3,0 s | Pod 7: einer |
| Pumpstollen | Stollen ('mine') | 1223 m | 1568 m | +2,8 / +3,2 / +2,4 s | 0 |

- **Höhenschlag an Gabel / Mündung** (Pod 0): Pipeline-Trasse −0,6 / −0,7 · Nordklamm −1,5 / 1,8 · Pumpstollen 4,1 / −0,3 m/s (Grenze 15).
- **Umriss (`outlineSim`):** jungle–methane 0,792, malastare–methane 0,742, frost–methane 0,718 (Maßstab: ähnlichstes Paar der alten Strecken frost–jungle 0,853); nebeneinander angesehen: klar verschieden.
- **Simulation:** `methane  deaths 0 · NaN 0 · wallPen 0.00m · minClear 0.68m · avgSpeed 123m/s · slowest 112m/s · airMax 1.3s · rolls 36 · slides 169 · dive% 0.0% · smashed 0/6 · startTouch 3 · tunnels 6×/2620m · ok`

### Zahlen – Malastare-100-Sprint
- **Strecke:** 14,43 km, N = 7291, y −27 … 35 m. Vier Kreuzungen: Brücken 578–710, 1791–1917, 2528–2662, 3040–3166; darunter 1323–1427 und 3763–3872 als Tunnel, 6154–6269 und 6638–6786 offen.
- **Tunnel:** ein langer 850–1190 (680 m; `tunnels: { n: 4, long: [800] }` – 800 m passen nicht, 85 % davon schon), Standardtunnel 278, 290, 276 m (2056–2195, 4252–4397, 6400–6538), zwei Tunnel unter der eigenen Bahn. Ein zweiter langer Tunnel findet keinen Platz (`LONG_FORK`).
- **Sprünge:** Sprung 1 (Rampe 229, Lücke 70 m) 115 m. **Weitsprung** (Rampe 3300, Lücke 114 m): eben 142 m, Nase hoch 175 m, Boost 180 m; mit 80 m/s fällt der Pod, mit 110 m/s 121 m; er landet vor dem Methansee. Sprung 3 (Rampe 5730, 70 m) 115 m. **Abwurf** (Kante 5205, 14 m): voll 133 m / 0,97 s, 60 m/s 58 m, Boost 180 m, kein Rumpfschaden.
- **Set Pieces:** Tor 521, Rotor 3713 (im rechten Winkel hinter dem See), Brücke 6961. Becken: Methansee 3518–3662, Sumpf 4776–4993 (in der Haarnadel im Südwesten). 90 Gasfackeln, 140 Irrlichter.
- **`level`:** 1458–3208 Höhenspanne 41,2 m (ohne Eintrag 50,2 m), steilste 40 m 5,3 % · 6109–6817 4,0 m (17,7 m), 0,0 %. **`open`:** Sumpf auf 218 Samples, Methan auf 145.
- **Nebenstrecken** (Pods 0 / 3 / 7):

| Name | Art | Länge | Hauptstrecke | engster Bogen | Gewinn | Wandkontakte |
|---|---|---|---|---|---|---|
| Raffineriebrücke | Hochbahn ('deck'), quert das S der Bahn 3 in 32,7 m Höhe | 1260 m | 1508 m (0,84) | R 215 m | +2,1 / +2,0 / +1,6 s | 0 |
| Förderstollen | Stollen ('mine'), 2188 m überdacht – die längste Nebenstrecke des Spiels | 2462 m | 2948 m (0,84) | R 56 m | +4,0 / +3,9 / +2,2 s | 0 |
| Sumpfklamm | Seitenschlucht ('gorge'), steilste Stelle 10 % | 1706 m | 1996 m (0,85) | R 151 m | +2,5 / +2,3 / +2,2 s | 0 |

- **Einfahrt** (Tempo 80 Samples hinter der Gabel gegen 60 davor): 97 % / 88 % / 100 % (Grenze 85 %). **Höhenschlag Gabel / Mündung** im Unit-Check: 10,0 / 1,0 · 0,8 / 2,1 · 4,0 / 0,5 m/s (Grenze 15).
- **Umriss:** höchstens 0,742 (methane), 0,741 (jungle), 0,738 (ashfall).
- **Simulation:** `malastare  deaths 0 · NaN 0 · wallPen 0.00m · minClear 0.68m · avgSpeed 124m/s · slowest 112m/s · airMax 1.3s · rolls 0 · slides 131 · dive% 0.1% · smashed 0/5 · startTouch 2 · tunnels 6×/2010m · ok`

### Abweichungen vom Entwurfsblatt
- **Methan-Derby:** Pipeline-Trasse kürzer als gezeichnet (Gabel 0,044 → Mündung 0,14, eine Kreuzung); Kaverne mit einer Abzweigröhre statt zwei; Abwurf 13 m bei 0,657; der dritte Sprung führt bei ≈ 0,73 in den Westbogen; Westbogen vergrößert und eben (`level`).
- **Malastare-100-Sprint:** das S der Bahn 3 läuft unter (nicht über) zwei eigenen Bahnen, damit die Raffineriebrücke darüber passt; der Weitsprung (114 m statt 105 m) landet zum Methansee hin – der See liegt hinter dem Sprung; ein langer Tunnel von 680 m statt zweier von 0,8 km; Förderstollen 2,46 km statt 2,6 km; das Stück vor der Sumpf-Haarnadel ist eine Gerade von 420 m (vier Kontrollpunkte); der Rotor steht hinter dem See.

### Werkzeuge (`tools/ci/out/`, git-ignoriert)
- `bau/lib.py` neu `sine()`: glatte Sinuslinie, ein Kontrollpunkt je Achtel-Welle, Amplitude wächst über `ramp` Punkte.
- `bau/emit.py` sucht den Eintrag jetzt ab `export const TRACKS` über `id` + `name` – eine Strecken-ID kann auch eine Theme-ID sein (`malastare`, `crystal`); der erste Einbau überschrieb 100 Zeilen des Theme-Blocks (aus `git show HEAD:` wiederhergestellt).
- Sonden: `_mouth` (Mündung einer Nebenstrecke neben der Hauptstrecke: Höhe, Querneigung, Abstand), `_bank` / `_bankd` (Radius und Querneigung der Hauptstrecke), `_cp` (Kontrollpunkte mit Sample), `_over` (wo eine Nebenstrecke die Hauptstrecke quert), `_wisp`, `_flags`; `_rt` mit `FINE=a,b` (Flug Bild für Bild).
- Nach jeder Builder-Änderung die Bündel neu bauen (`npx esbuild … --bundle`) – sie enthalten `data.ts` und den Builder zum Zeitpunkt des Bündelns.

### Geprüft
- `npm run check` grün auf dem Endstand: Typecheck, „All 280 unit checks passed.", Pod-Audit („All pods passed the audit …"), Simulation „All tracks passed." (17 Strecken), `check:net` „Net check passed (…)".
- `npm run build` → `dist/index.html` 16 729,97 kB (gzip 11 631,43 kB); `npm run build:web` ohne Fehler.
- Ein erster voller Lauf war rot: `prison:` „malastare path 3: chevron boards – expected 1, got 0" (der lange Tunnel endete 44 m vor der Gabelung der Sumpfklamm) → `LONG_FORK`, danach grün.
- Gezielte Läufe `alts:`, `jump:`, `drops:`, `cave:`, `level:`, `open:`, `tunnels:`, `prison:`, „ambience: Malastare"; Entwurfs-Simulation ohne Ausfälle.
- Bilder im Browser (Harness, Fenster 800 × 600) vom Sprint: Anlauf zum Weitsprung, Landezone, Methansee mit Irrlichtern, Anlauf zum Abwurf, Gabelung der Sumpfklamm mit Pfeiltafel und Flutlicht, Klamm von innen, Raffineriebrücke, Gabelung des Förderstollens, Tunnel im S; keine Konsolenfehler; Umriss-Seite mit sechs Strecken nebeneinander. Vom Methan-Derby: Kaverne, See / Anlauf zum Weitsprung, Abwurf, Trasse, Stollenmund, Höhlenabzweig, Klamm – diese Bilder stammen von VOR den `level`- und Trassen-Korrekturen.

### Nicht geprüft / bekannte Schwächen (stehen in `TODO.md` Abschnitt 14)
- Keine Probefahrt als Spieler auf beiden Strecken; Nacht und Wetter nicht angesehen; Splitscreen und Online auf den neuen Strecken nicht gefahren; Intro-Flug nur über die Unit-Checks, nicht angesehen.
- Methan-Derby nach den letzten Korrekturen nicht noch einmal im Browser angesehen.
- Sprint: an der Gabelung der Sumpfklamm bleibt ein kleiner Hüpfer (0,3–0,4 s, der Rand der Hauptstrecke liegt dort 2,8 m über dem Boden der Klamm); Höhenschlag an der Gabel der Raffineriebrücke 10 m/s (Grenze 15); nur ein langer Tunnel.
- Methan-Derby: Pod 7 streift in der Nordklamm einmal die Wand.
- Dreiecke und Draw Calls des Bausatzes `refinery` auf beiden Strecken nicht gemessen.

## Merge mit `dev` (2026-12-19)
Nutzer, 2026-12-19: „ich habe bereits parallel weiter am projekt gearbeitet. aktueller stand liegt im online branch `dev`. achte darauf das die überarbeiteten strecken später in diese branch gemerget werden können. überprüf erst die neuen änderungen/commits und passe dann deinen aktuellen task an." Dazu: den Ordner `.skills` ignorieren.

1. **Was `dev` brachte:** `origin/dev` = `07c4fa6`, rund 170 Commits seit der gemeinsamen Basis `d2cca52` (164 Dateien, +12 448 / −1 617 Zeilen): 22 Racer statt 14, Arena-Grafik, Fahrgefühl (`boostSpool`, `hoverPulse`, `rebound`), Rennfeld, Kurventafeln (`turnGuides.ts`), Fahrbahnrelief (`roadBed.ts`), Flugrouten, Gefängnisblöcke und Asteroiden auf Oovo IV, Vulkanwelt. Berichte auf `dev`: `docs/verlauf/2026-12-13-arena.md` … `2026-12-19-vulkanwelt-oovo.md`.
2. **An den Strecken wenig:** `data.ts` – Piloten, Pods, zwei Beschreibungen der Oovo-IV-Strecken; `trackBuilder.ts` – nur die Schwerelos-Brocken (`ASTEROID_SHAPES`, `zgRockAt`). Die 17 Strecken behalten IDs und Abzweige. Route-Zeiten misst `dev` mit `routeRacer` (`tools/ci/roster.ts`); der Referenz-Racer je Strecke ist der der alten 14er-Rotation.
3. **Merge:** erst `4af83b6` (Malastare), dann `git merge --no-ff origin/dev` → `a4d41d1`. Vier Konflikte, von Hand gelöst, beide Seiten behalten: `HANDOFF.md` (laufender Auftrag zuerst, Verlauf nach Datum), `docs/verlauf/README.md` (nach Datum), `docs/regeln/umwelt.md` (drei Lichter-Regeln von `dev` + die Irrlicht-Regel dieses Zweigs), `tools/ci/unit.ts` (zwei Import-Zeilen vereinigt). Alles andere, auch `data.ts`, `trackBuilder.ts`, `physics.ts`, `terrain.ts`, hat git allein zusammengeführt. `npm install` holte `@fontsource-variable/orbitron` und `@fontsource/rajdhani`; `package.json` / `package-lock.json` unverändert von `dev`.
4. **Vorgehen ab jetzt:** vor jedem Commit einer fertigen Welt `git fetch origin`, `git log HEAD..origin/dev` ansehen, `origin/dev` einmergen (kein Rebase, kein Push), danach voller Check. Prismen-Ring, Kristallschlucht-Sprint und Hufeisenriff-Sprint entstehen auf dem `dev`-Stand. `.skills/` und `STATE.md` gehören zur parallelen Arbeit des Nutzers und bleiben unangetastet (Regel: `docs/regeln/git-sandbox.md`).

### Geprüft (gemergter Stand)
- `npm run check` grün: Typecheck, „All 354 unit checks passed." (347 von `dev` + 7 dieses Zweigs), Pod-Audit „All pods passed the audit …" (22 Racer), Simulation „All tracks passed." (17 Strecken), `check:net` „Net check passed (…; HTTP 200)".
- `npm run build` → `dist/index.html` 26 177,69 kB (gzip 18 632,86 kB); `npm run build:web` ohne Fehler.
- Simulation:
  - `canopy     deaths 0 · avgSpeed 111 m/s · slowest 103 m/s · airMax 1.2 s · rolls 0 · slides 165 · smashed 0/7 · tunnels 5×/2250m · ok`
  - `methane    deaths 0 · avgSpeed 122 m/s · slowest 108 m/s · airMax 1.1 s · rolls 42 · slides 262 · smashed 0/6 · tunnels 6×/2620m · ok`
  - `malastare  deaths 0 · avgSpeed 120 m/s · slowest 111 m/s · airMax 1.2 s · rolls 0 · slides 151 · smashed 0/5 · tunnels 6×/2010m · ok`
- Zeitgewinn der Nebenstrecken (`tools/ci/routes.ts`, Referenz-Racer + Versatz 0 / 3 / 7), alle im Fenster 1–6 s; Versatz 7 trifft auf dem Sprint seit `dev` einen neuen Racer (vesper):
  - Kronendach-Ring (aurora / bomquad / teemo): Kronenpfad +4,4 / +2,3 / +3,6 s · Wurzelstollen +2,1 / +1,7 / +2,1 s · Farnklamm +4,1 / +5,5 / +4,4 s
  - Methan-Derby (rattis / elana / manta): Pipeline-Trasse +3,1 / +3,1 / +3,1 s · Nordklamm +3,1 / +3,0 / +3,0 s · Pumpstollen +2,8 / +3,2 / +2,4 s
  - Malastare-100-Sprint (cyclone / volt / vesper): Raffineriebrücke +2,1 / +2,0 / +2,0 s · Förderstollen +4,0 / +3,9 / +4,8 s · Sumpfklamm +2,5 / +2,3 / +2,3 s

### Nicht geprüft
- Die drei fertigen Strecken im Browser mit dem neuen Look von `dev` (Kurventafeln, Fahrbahnrelief, Flugverkehr an Sprüngen, Abwürfen und Gabelungen) – inzwischen erledigt (2026-12-19, nach dem Merge; Abschnitt „Erledigt").

## Kristallschluchten: Prismen-Ring und Kristallschlucht-Sprint (2026-12-19)
Beide Strecken nach dem freigegebenen Entwurfsblatt neu gezeichnet und auf dem gemergten `dev`-Stand gebaut. **Prismen-Ring** (`prism`, Rundkurs, Index 16) als Berg: vom Startfeld im Südwesten in den Südwesthaken (Spiegelsee am Außenbogen), drei Kehren hinauf, jede eine Etage höher (Kehre 1 nach Osten mit Viadukt und Sprung 1, die Ostkehre im Fels = Kehrtunnel, Kehre 2 nach Westen mit Viadukt, die Westwende über das Plateau mit dem Kristallfeld, Kehre 3 nach Osten mit Viadukt und dem ersten Abwurf), unter der Gratstraße in die Gipfelschleife (Kristalldom: die Höhle), über die eigene Bahn hinaus, nach Norden die Ostflanke entlang, nach Westen über den Grat (Weitsprung, Grattunnel), der Sturz unter allen drei Kehren hindurch (zweiter Abwurf oben), Sprung 2, das letzte S. Vorher ein Sechseck mit zwei Wendeln, 51 % gerade Stücke. **Kristallschlucht-Sprint** (`crystal`, Sprint, Index 7) als Schluchtenkette bergab: Startfeld im Nordosten nach Westen, Kehre 1 (links), eine Schikane, Kehre 2 (rechts) mit der Gabelung der Kehrenklamm, Bahn 3 nach Westen über das Kristallfeld, ein S in die Schwanenhals-Gerade (Mündung der Kehrenklamm, Gabelung des Kristallstollens), der Schwanenhals (eine Schleife nach links, der Kehrtunnel in seiner Delle), nach Südosten (Mündung des Kristallstollens), der Sack, der weit nach Süden hängt (Sprung 1 auf seiner Ostseite, Viadukte O und W über den Heimweg, Gabelung der Schluchtbahn an seinem Grund), der Nordlauf, die Abwurf-Gerade, nach Süden über das Viadukt S, die Wendel (die Höhle: ein Kreis von 316 m Radius, der sich 38 m hinabwindet und unter der eigenen Einfahrt hinausführt), die Westausbuchtung mit dem Spiegelsee, der Weitsprung und heim nach Osten im Zickzack zweimal unter dem Sack hindurch, der Sprung vor dem Ziel.

### Zahlen – Prismen-Ring
- **Strecke:** N = 8188, 16,36 km (die Simulation sagt 16,38 km), y −9 … 76 m. Vier Kreuzungen: zwei Viadukte, zwei mit Tunnel unter der eigenen Bahn (3889–4011, 6402–6517).
- **Form:** 15 % gerade Stücke, längstes 579 m, 1,22 Kurven je km, 146° je km, Faltung 1,91, Spiegelung 0,53, 7 % der Runde enger als R 150 m.
- **Tunnel:** Kehrtunnel 476 m (Samples 1996–2234, gesetzt mit `tunnels.at`), Grattunnel 330 m (5866–6031). **Höhle „Kristalldom"** 4175–4827 = 1304 m, sechs Kammern, eine Abzweigröhre.
- **Sprünge:** Sprung 1 Lücke 70 m (Rampe 1819–1836), **Weitsprung** Lücke 114 m (5711–5738), Sprung 2 Lücke 75 m (7443–7460). **Abwürfe:** 14 m (Kante bei Sample 3747) und 13 m (Kante 6161).
- **Set Pieces:** Tor @1270, Rotor @4081, Bogen @4917. **Offene Flächen:** Spiegelsee 453–1098, Kristallfeld 2748–3142.
- **Nebenstrecken** (Gewinn eines Gegners, der auf sie geschickt wird, `routes`, Pods 0 / 3 / 7):

| Name | Art | Länge | Hauptstrecke | steilste Stelle | engster Bogen | Gewinn | Wandkontakte |
|---|---|---|---|---|---|---|---|
| Splitterklamm | Seitenschlucht ('gorge') | 1509 m | 2236 m (318..1436) | 6 % | R 52 m | +4,0 … +4,2 s | 0 |
| Gratbahn | Hochbahn ('deck'), 1252 m auf dem Steg | 1372 m | 1922 m (2606..3567) | 11 % | R 74 m | +2,8 … +3,0 s | 0 |
| Prismenstollen | Stollen ('mine'), 1364 m überdacht | 1658 m | 2244 m (5215..6337) | 11 % | R 130 m | +3,9 … +4,1 s | 0 |

- **Simulation:** `prism  deaths 0 · NaN 0 · wallPen 0.00 m · minClear 0.68 m · avgSpeed 126 m/s · slowest 110 m/s · airMax 1.3 s · rolls 0 · slides 111 · dive 0.0 % · smashed 0/8 · startTouch 5 · tunnels 5×/2594 m · ok`
- **Umriss (`_similar.mjs`, 1 = gleicher Umriss; alle 17 Strecken, Median 0,571):** prism–mosespa 0,617, prism–howler 0,614 (crystal–prism 0,695, unten).

### Zahlen – Kristallschlucht-Sprint
- **Strecke:** N = 8034, 16,04 km (Simulation: 16,07 km), y 5 … 83 m, bergab vom Startfeld (60 m) zum Ziel (8 m). Drei Kreuzungen – an jeder ist die untere Bahn ein Tunnel (6099–6222 aus der Wendel, 7085–7223 und 7428–7544 auf dem Heimweg unter dem Sack). Vorher: 13,7 km, 45 % gerade Stücke, längste Gerade 3620 m, 0,59 Kurven je km.
- **Form:** 13 % gerade Stücke, längstes 467 m, 1,30 Kurven je km, 156° je km, Faltung 1,93, Spiegelung 0,71, 8 % enger als R 150 m.
- **Tunnel:** Kehrtunnel 520 m (2362–2622, `tunnels.at` 0,31), zwei Standardtunnel 412 m (256–462) und 288 m (1360–1504). **Höhle „Wendelhöhle"** 5375–5967 = 1184 m überdacht, fünf Kammern, zwei Abzweigröhren (R 47 m / 6 % und R 48 m / 8 %).
- **Sprünge:** Sprung 1 Lücke 70 m (Rampe 3144–3161), **Weitsprung** Lücke 114 m (6827–6854), Zielsprung Lücke 76 m (7731–7748). **Abwurf** 14 m (Kante bei Sample 4535).
- **Set Pieces:** Bogen @214, Tor @3513, Rotor @7378. **Offene Flächen:** Kristallfeld 1018–1296, Spiegelsee 6267–6659. **`level`:** 0,085–0,985.
- **Unit-Check-Zeilen** (gezielte Läufe auf der eingebauten Strecke): Abwurf „full 133 m 0.97 s · 60 m/s 60 m · boost 177 m · hull lost 0"; Sprung 1 fliegt 114 m (Boost 137 m); Weitsprung 135 m (Boost 165 m), mit 80 m/s fällt der Pod und wird auf die Straße zurückgesetzt, mit 110 m/s 117 m; Zielsprung 112 m (Boost 131 m); `level` 683–7915: Höhenspanne 55,0 m, steilste 40 m 5,7 %; langer Tunnel 520 m, die nächste Gabelung 2064 m hinter seinem Ende.
- **Nebenstrecken** (Pods 0 / 3 / 7):

| Name | Art | Länge | Hauptstrecke | steilste Stelle | engster Bogen | Gewinn | Wandkontakte |
|---|---|---|---|---|---|---|---|
| Kehrenklamm | Seitenschlucht ('gorge') | 1307 m | 1724 m (900..1762) | 5 % | R 93 m | +2,3 … +2,6 s | 0 |
| Kristallstollen | Stollen ('mine'), 1470 m überdacht | 1771 m | 2026 m (1912..2925) | 3 % | R 63 m | +2,8 … +3,3 s | 0 |
| Schluchtbahn | Hochbahn ('deck'), 2104 m auf dem Steg; y 46 → 45..80 → 46, quert den Heimweg und die Westseite des Sacks 30 m hoch und führt am Abwurf vorbei | 2223 m | 2698 m (3652..5001) | 8 % | R 92 m | +3,2 … +3,5 s | 0 |

- Mit fünf Gegnern, bevor die Startgerade verbreitert wurde: +1,9 … +4,1 s über alle drei, 0 Kontakte.
- **Simulation:** `crystal  deaths 0 · NaN 0 · wallPen 0.00 m · minClear 0.68 m · avgSpeed 116 m/s · slowest 103 m/s · airMax 1.2 s · rolls 4 · slides 186 · dive 0.0 % · smashed 2/9 · startTouch 5 · tunnels 7×/3172 m · ok`
- **Umriss (`_similar.mjs`):** crystal–mosespa 0,728, crystal–prism 0,695, crystal–jungle 0,689, crystal–howler 0,683. Das ähnlichste Paar des Spiels bleibt frost–jungle 0,853 (beide unverändert); keine der beiden neuen Strecken ist unter den sechs ähnlichsten Paaren.

### Abweichungen vom Entwurfsblatt
- **Prismen-Ring:** 16,4 km – länger als im Entwurfsblatt; Weitsprung 114 m; Abwürfe 14 m und 13 m (der Buckel der Kreuzung unter der Gratstraße kippt die Landezone des ersten: 14 m, nicht 15 m); Höhle mit einer Abzweigröhre (eine zweite bekam einen Knick an der Innenseite des Bogens, der Builder ließ sie weg); die Gratbahn endet auf Kehre 3, nicht am Gipfel (nur eine Hochbahn darf eine Straße queren, und sie hätte 30 m über der Gratauffahrt liegen und mit 25 % herunterkommen müssen); 1,22 Kurven je km (Maßstab 1,3–1,7); neuer Eintrag im Builder `tunnels.at`.
- **Kristallschlucht-Sprint:** 16,0 km statt 14,8 km; Weitsprung 114 m (Blatt 105 m); Abwurf 14 m auf der Geraden vor der Wendel (Blatt 15 m); Höhle 1,2 km überdacht in der Wendel mit fünf Kammern und zwei Abzweigröhren (wie geplant); alle drei Kreuzungen sind Tunnel (Blatt: 2 von 3); 3 Tunnel, einer davon der Kehrtunnel von 520 m im Schwanenhals; die Schluchtbahn läuft durch die Lücke zwischen Nordlauf und Wendel und neben der Abwurf-Geraden (sie quert die Wendel nicht), 2,2 km; der Kristallstollen ist 1,8 km lang mit einem zusätzlichen S; die Kehrenklamm 1,3 km; eine Schikane in Kehre 2 und Dellen für die Kurvendichte hinzugefügt; Bogen, Tor und Rotor stehen an anderen Stellen.
- **Kristallschlucht-Sprint, Namen:** die Seitenschlucht heißt Kehrenklamm, nicht Nordklamm wie auf dem Blatt – das Methan-Derby hat schon eine Nordklamm.
- **Kristallschlucht-Sprint, Namen:** „Spirale" / „Spiralhöhle" des Blatts heißen im Spiel Wendel / Wendelhöhle (Glossar `CONTEXT.md`: „Wendel", _Avoid_ „Spirale").

### Werkzeuge (`tools/ci/out/`, git-ignoriert)
- Neue Sonden, über `_draft.mjs` mit `TOOL=`: `drops <track> <pod> <path>` – jeder Tempoverlust eines Gegners, der auf eine Nebenstrecke geschickt wird, mit Sample, Querlage und Wänden; `samp <track> <from> <to> [step] [path]` – Höhe, Steigung, Querneigung, halbe Breite, Dach, Radius je Sample; `fork <track> <pod> <path>` – Bild für Bild durch eine Gabelung.
- Umrissvergleich mit `_similar.mjs` (alle 17 Strecken).

### Geprüft
- `npm run check` grün auf dem Endstand: Typecheck, alle 355 Unit-Prüfungen, Pod-Audit („All pods passed the audit"), Simulation aller 17 Strecken („All tracks passed", jede Zeile `ok`), `check:net` bestanden. Keine Warnung „Nebenstrecke … left out" in einem Log.
- `npm run build` → `dist/index.html` 26 179,32 kB (gzip 18 633,49 kB); `npm run build:web` gebaut.
- Ein voller Lauf davor war rot: „tunnel ceiling: every pod fits under every tunnel" in 1 von 435 072 Lagen (Prismen-Ring, Sample 4497) → `CAVE_TWIST` (Neue Bausteine, Punkt 18), danach grün.
- Im Harness angesehen (Tag, klar, 800 × 600, Standbilder): **Prismen-Ring** – Startgerade, Gabelung der Splitterklamm und in der Klamm, Sprung 1, Portal des Kehrtunnels, Gabelung der Gratbahn und auf dem Steg, Kristallfeld mit der Pfeiltafel, erster Abwurf, Höhle (auch der Hals bei Sample 4497 nach der Dach-Regel), Weitsprung, zweiter Abwurf, Stollen. **Kristallschlucht-Sprint** – Gabelung der Kehrenklamm und in der Klamm, Kristallfeld, Schwanenhals-Gerade mit Mündung und Gabelung, Sprung 1, Gabelung der Schluchtbahn und auf dem Steg, Abwurf, Höhlenportal und in der Höhle, Spiegelsee, Weitsprung, Rotor in der Schlucht unter dem Sack. Kein Bildfehler gesehen; Browser-Konsole ohne Fehler.
- Vor dem Commit `origin/dev` erneut geholt: weiter `07c4fa6`, 0 Commits vor dem Zweig – nichts einzumergen.

### Nicht geprüft / bekannte Schwächen (stehen in `TODO.md` Abschnitt 14)
- Nicht als Spieler von Hand gefahren; nur Standbilder, keine Bewegung; keine Nacht, kein Wetter; nicht am Gaming-PC („Ultra"); Dreiecke und Draw Calls der beiden Strecken nicht gemessen.
- Höhlenabzweige des Kristallschlucht-Sprints: ein Gegner, der hineingeschickt wurde, nahm sie meist nicht bei Tempo, und sie sind 0,5 … 1,8 s langsamer als die Haupthöhle (eine Sehenswürdigkeit, keine Abkürzung) – gemessen am Entwurf vor den letzten Änderungen.
- Prismen-Ring: der Stollen ist neu – das Verhalten der Gegner im Stollen ist in einem 150-s-Rennen nicht neu gemessen (die alte Zeile „2 von 12 Gegnern verließen den Stollen …" galt dem alten Prismen-Ring).
- Prismen-Ring: 1,22 Kurven je km, etwas unter dem Maßstab von 1,3–1,7.
- Hufeisenriff-Sprint ist nicht gebaut (`HANDOFF.md` → „Nächster Schritt").

## Gelernte Regeln (eingetragen mit Datum 2026-12-12)
- `docs/regeln/strecken.md`: eigener Umriss ohne Figur, der Name ist keine Vorlage (ersetzt die Form-Tabelle vom 2026-12-08/11) · gerade Stücke einer Catmull-Rom-Spline · enge Ecken von Hand · Nebenstrecken technisch · eine Hochbahn aus dem Planer liegt auf Geländehöhe · keine Gabelung in den ersten 300 Samples · Abwurf, Weitsprung, eigene Höhle und Tunnel als Bausteine · Knick-Regel auch für eigene Höhlen.
- `docs/regeln/physik-steuerung.md`: Klippen-Regel.
- `docs/regeln/tests.md`: die neuen Unit-Prüfungen (276), Steilhang-Regel auf welligem Grund, `altplan rmax=`, `?nophoto` zeigt falsche rot-weiße Streifen.
- **Mit Malastare** – `docs/regeln/strecken.md`: `TrackDef.level` (die Hügel kommen zwischen zwei gedämpften Zonen zurück) · `TrackDef.open` und wo die offenen Flächen liegen · eine Gabelung braucht eine echte Gerade (vier Kontrollpunkte) · Abstand der Mündungen (≈ 58 m, Wegführen mit ≥ 25–35°) · wo eine Gabel nicht liegt · lange Stollen mit `sine()` · ein Set Piece auf dem umfahrenen Stück ändert den Gewinn · lange Tunnel und `LONG_FORK` · Weitsprung mit 5 m Abstand (114–116 m) · nach jeder Längenänderung alles neu messen · Steckbriefe der beiden Strecken. `docs/regeln/umwelt.md` und `strecken.md` → Worlds → Malastare: Irrlichter nur über einem See-Sample (`WISP_NEAR`). `docs/regeln/tests.md`: 280 Unit-Prüfungen, `level:`, `open:`, `tunnels:`.
- **Mit dem Merge (2026-12-19)** – `docs/regeln/git-sandbox.md`: `origin/dev` ist der Integrationszweig, vor jedem Commit einer fertigen Welt einmergen. `docs/regeln/tests.md`: 354 Unit-Prüfungen nach dem Merge.
- **Mit den Kristallschluchten (2026-12-19)** – `docs/regeln/strecken.md`: `tunnels.at` (gewünschte Stelle eines langen Tunnels) · `CAVE_TWIST` (Höhlendach über dem Umschlag der Querneigung) · Mündungen einer Nebenstrecke (erster und letzter innerer Punkt ≈ 130 m längs und ≈ 85 m neben der Hauptstrecke, Mündungen auf gerader, ungeneigter Straße) · eine Gabelung braucht einen geraden Anlauf · Haken einer Hochbahn in ihre Mündung mit weitem Radius · eine Hochbahn, die eine Straße quert (30 m darüber, gezeichnete Steigung ≤ 6 %, Kreuzung nicht nahe an einem Ende) · eine Höhle mit gewünschter Stelle muss dort in voller Länge passen · Abzweigröhren brauchen einen Bogen gleichmäßiger Krümmung · flache Senke einer Höhle in einem `level`-Bereich · Abwurf: Straße vor der Kante eben zeichnen, Landezone höchstens 3 % Gefälle · wohin `findStraight` Rampe und Abwurf legt · das Startfeld gerade und über 380 m schmaler werdend. `docs/regeln/tests.md`: 355 Unit-Prüfungen, nach jedem Setzen einer Höhle oder eines Tunnels auch `ONLY='tunnel ceiling'`, die Sonden `drops`, `samp`, `fork`.

## Erledigt (aus `TODO.md`)
Nichts vollständig. Der Punkt „Sprünge auf den sechs Schlucht-Strecken" (Abschnitt 9) bleibt offen: die Bausteine gibt es jetzt; von den sechs Schlucht-Strecken hat sie bisher nur der Malastare-100-Sprint (Weitsprung 114 m, Abwurf 14 m), der Kristallschlucht-Sprint folgt. Aus Abschnitt 11 gestrichen, weil die Strecken, die sie beschrieben, ersetzt sind: die 16 rechten Winkel des Methan-Derbys (R = 234 m) und seine 587 Rutscher, die Hochbahn des Methan-Derbys für Pod 7 (+1,9 s), der 45-s-Lauf mit Seitenschlucht des Methan-Derbys und Stollen des Malastare-Sprints.

**Mit den Kristallschluchten (2026-12-19):**
- Abschnitt 14, „Noch zu bauen" → **Kristallschluchten** (Prismen-Ring, dann Kristallschlucht-Sprint): gebaut (Abschnitt „Kristallschluchten" oben).
- Abschnitt 14, „Die drei neu gebauten Strecken (Kronendach-Ring, Methan-Derby, Malastare-100-Sprint) im Browser mit dem `dev`-Look ansehen": erledigt am 2026-12-19 nach dem Merge – Kronendach-Ring, Methan-Derby und Malastare-100-Sprint auf dem gemergten Stand im Harness angesehen (Standbilder); kein Fehler gesehen, Konsole ohne Fehler.
- Abschnitt 11, „Prismen-Ring: 2 von 12 Gegnern verließen den Stollen in der 150-s-Simulation nicht an seinem Ende": galt dem alten Prismen-Ring; der Stollen ist neu und in einem 150-s-Rennen nicht neu gemessen – in `TODO.md` durch diese Feststellung ersetzt.
- Abschnitt 9, „Sprünge auf den sechs Schlucht-Strecken": bleibt offen; von den sechs Schlucht-Strecken haben jetzt der Malastare-100-Sprint und der Kristallschlucht-Sprint (Weitsprung 114 m, Abwurf 14 m) Weitsprung und Abwurf.

## Git
- Commit `e99ee1f` „Kronendach-Ring …" auf `strecken-neu`, danach `git gc --prune=now`; nicht gepusht. Prüfen: `git log --oneline multiplayer..strecken-neu`.
- Commit `4af83b6` „Malastare …" (Methan-Derby, Malastare-100-Sprint, `TrackDef.level`, `TrackDef.open`, `LONG_FORK`, Irrlichter) auf `strecken-neu`, danach `git gc --prune=now`; nicht gepusht.
- Merge-Commit `a4d41d1` (2026-12-19): `origin/dev` (`07c4fa6`) in `strecken-neu` (Abschnitt „Merge mit `dev`"). Stand: `strecken-neu` = `origin/dev` + 3 Commits (`e99ee1f`, `4af83b6`, `a4d41d1`), 0 hinter `origin/dev` → der spätere Merge nach `dev` ist ein Fast-Forward, solange `dev` sich nicht bewegt. **Nicht gepusht**; ob und wann nach `dev` gemergt / gepusht wird, entscheidet der Nutzer. Prüfen: `git log --oneline origin/dev..strecken-neu`.
- Doku-Commit `51bbf24` zum Merge.
- Commit „Kristallschluchten neu entworfen: Prismen-Ring … und Kristallschlucht-Sprint …" (2026-12-19; Hash: `git log`) auf `strecken-neu`: `src/game/data.ts` (beide Strecken; `TrackDef.tunnels.at`), `src/game/trackBuilder.ts` (Platzierung mit `tunnels.at`; `CAVE_TWIST`), `tools/ci/unit.ts` (eine neue Prüfung, 355), die Doku; danach `git gc --prune=now`. Davor `git fetch origin`: `origin/dev` weiter `07c4fa6`, 0 Commits vor dem Zweig – nichts einzumergen. **Nicht gepusht.**

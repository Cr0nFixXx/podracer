# Strecken, Bauwerke und Landschaft

Stand 23.12.2026. [Entwurf](../../DESIGN.md) · [Begriffe und Eigennamen](../../CONTEXT.md) · [Werkzeuge](tests.md) · [frühere Bauprotokolle mit Einzelbeispielen](../verlauf/archiv/handbuch/regeln/strecken.md)

## Bodenhöhe abfragen

`baseY` in `world.ts` ist das gezeichnete grobe Netz, `groundY` dasselbe mit dem Kleinrelief des feinen Rings. Kleine Dinge, die auf dem Boden **liegen**, fragen `groundY`. Alles mit eigenem Boden (Schultern, Böschungen, Orte, große Felsen) und jede Platzsuche fragen `baseY`. Neue Orte mit eigenem Boden in `calm` eintragen und danach `corners.forget()` rufen, sonst drückt Relief durch.

## Layout, Breite und Profil

Die [Streckendaten](../../src/game/data.ts) sind der Entwurf, das Ergebnis von [buildTrack](../../src/game/trackBuilder.ts) ist die befahrene Strecke. Es gibt 9 Rundkurse und 8 Sprints. Die neun Themen verteilen sich auf acht Planeten. Der Dünenpass gehört mit dem Thema `mesa` zu Tatooine.

1. Neue Umrisse vor dem Bau zeigen. Einen eigenen asymmetrischen Rhythmus entwerfen, keine Buchstaben, Figuren oder gespiegelten Kopien. Mit `outlines.ts` und `outlineSim.ts` auch gegen gedrehte und gespiegelte Verwandte vergleichen. Ein ähnlicher Messwert ist ein Hinweis, kein Freibrief für eine Kopie.
2. Bestehende IDs und Listenpositionen erhalten. Neue Einträge hinten an `TRACKS` anfügen. Indexbasierte Harness-Aufrufe, Auswahl, gespeicherte Rennen, Klimatabelle, Simulation und streckenspezifische Erwartungswerte in `tools/ci/unit.ts` berücksichtigen.
3. Hauptlinie zuerst fertigstellen. `pts` verwendet `[x, z, y, w]`. Im regulären Ausbau entspricht eine horizontale Einheit `100 * TRACK_SCALE` Metern, `y` ist bereits in Metern. `DS = 2` ist der Sampleabstand. `hw` ist die halbe Breite. Die globale Abstimmung über `TRACK_WIDTH` ändern, nicht mit Einzelkorrekturen im Mesh.
4. `LEGACY_WIDTHS` hält die alte Breitenzuordnung für bereits abgestimmte Strecken fest. Nur bei einem bewussten Neuentwurf entfernen. Bei einer Catmull-Rom-Kurve liefern vier kollineare Punkte das gerade **innere** Teilstück. Platz für Anlauf, Landung und Gabelung mitplanen.
5. Nach Änderungen an Länge, Breite oder Höhenprofil die gebauten Samplepositionen neu bestimmen. `at` ist ein Wunschort, keine feste Sample-ID. Auch Verschiebungen an anderer Stelle können Tunnel, Sprünge, Abkürzungen und Mündungen versetzen. Die gesamte Karte neu messen.

## Nebenstrecken

Eine `TrackDef.alts`-Route ist weder eine automatisch gesuchte Abkürzung noch ein Höhlenabzweig. Ziel sind zwei oder drei je Strecke aus wenigstens zwei Bauarten, auf den Wüstenstrecken mehr (siehe unten). Nicht jede mögliche Verbindung ist eine gute Rennlinie.

| `kind` | Bauweise und Ausschlüsse |
|---|---|
| `deck` | Hochbahn auf Pfeilern. Zwischen den Mündungen gebautes Deck. Mindestens 30 m Abstand zur gekreuzten Straße. Unterfahrten und vorhandene Dächer mit einrechnen. |
| `mine` | Stollen mit 21 m Dachhöhe und Höhlenboden der Welt. Portale erst hinter dem freien Mündungsbereich. |
| `gorge` | Offene Seitenschlucht auf tragfähigem Naturboden. Wände erst nach der Einfahrt anheben und vor der Rückkehr absenken. Keine Überdachung. |
| `tube` | Verglaste Seeröhre auf einer Welt mit Meer. `seaY`, Tiefe, Rampen und freie Portale zusammen planen. Nicht mit `TrackDef.seaTube` auf der Hauptstrecke verwechseln. |

**Entwurfsfolge:**

1. Mit `altplan.ts` und `forks=1` freie Abschnitte suchen. Mündungen an gerade, wenig geneigte, unverwundene Abschnitte mit gleichmäßiger Breite legen. Anlauf nicht hinter Sprüngen oder in der Startgruppe verstecken. Die erste Kurve der Nebenstrecke darf die Sicht auf die Trennung nicht abschneiden.
2. `[x, z, y]` in derselben horizontalen Skala wie `pts` angeben. Maßgeblich ist die Höhe am Fahrbahnrand, nicht nur die Höhe der Mittellinie. Ein- und Ausfahrt tangential führen. `ALT_END` sind 30 Samples je Ende, `ALT_GRADE` begrenzt die Steigung auf 12 %. Die im Builder tatsächlich erreichte Höhe kann daher vom Wunschwert abweichen.
3. Hindernisse über die Route verteilen, Seiten wechseln, Landungen und Einfahrten frei lassen. Nicht die Hauptstrecke mit Rotoren oder Toren künstlich verlangsamen, um einen Zeitgewinn zu erzeugen. Eine neue Route zusammen mit allen bestehenden planen und erneut messen.
4. Warnungen des Builders auswerten: Ungültige Routen kann er auslassen. Anzahl, Art, Untergrund, Mündungen und Deckfreiheit an `td.paths` bestätigen. Karte, Gegnerfahrt und [Einfahrtsprüfung](tests.md) ergänzen einander.
5. Den Zeitgewinn mit `routes.ts` vergleichen. Entwurfsziel: 2 bis 5 Sekunden. Der feste CI-Vergleich verlangt **mehr als 1 und weniger als 6 Sekunden**, über fünf Sekunden tatsächliche Fahrt auf der Nebenstrecke und keine Havarie. Die Einfahrt soll ohne Wandkontakt mindestens 85 % des Tempos halten, die Änderung der Vertikalgeschwindigkeit an den Übergängen höchstens 15 m/s betragen. Die [verbliebenen Ausnahmen](../../TODO.md) sind keine gelockerten Grenzen für neue Kurse.
6. **Gabelung im Gefälle** (31.12.2026): Fällt oder steigt die Hauptstrecke an der Ausfahrt mit mehr als rund 8 %, `hug: true` setzen. Der Nebenweg hält dann die Höhe der Hauptstrecke, bis sich die Fahrbahnen getrennt haben. Der Test `alts: a rival sent` misst Stoß, Tempo und Wandkontakt.

**Gabelungen mit drei und vier Wegen** (28.12.2026, Vorgabe des Auftraggebers: gleichwertige Wege):

- Ausfahrten liegen 180 bis 420 m auseinander, die erste führt außen. Ein gemeinsamer Punkt geht nicht: `Sample.link` kennt je Stelle nur einen Zweig.
- Halbe Breite wie die Hauptstrecke (`hw: 17`), Zeit gegenüber der Hauptstrecke zwischen -1 und +6 s.
- Suchen mit [gabeln.ts](../../tools/ci/gabeln.ts): baut jede Gruppe wirklich, prüft die Regeln der Tests `alts: …` und lässt einen Gegner fliegen. Mit `keep=` vorhandene Nebenstrecken behalten.
- **Findet die Suche nichts, zuerst die Zeile „Ausgeschieden“ lesen** (31.12.2026, 2MV). Danach gezielt: `bei=1 nah=90-330` sucht einen Partner zu einer vorhandenen Ausfahrt, `wild=60 je=5` probiert freiere Formen und mehrere je Gegend, `hug=1` erlaubt Ausfahrten im Gefälle, `from=`/`to=` auf das letzte Drittel legen, das wird leicht vergessen.
- **Eine Hochbahn darf über eine andere Hochbahn, eine Klamm oder einen Stollenmund führen,** mit denselben 30 m Luft (31.12.2026, 2MV). Der Test beurteilt jede Querung aus Sicht der oberen Bahn.
- **Ein neuer Weg braucht etwas, das kein anderer hat** (31.12.2026, 2MV). Bauten an Nebenwegen hängen am Rand der Bahn (`edgeFrame` in [byways.ts](../../src/game/courses/byways.ts)). Lange gerade Teile auf der Innenseite einer Kurve ragen sonst in die Fahrbahn: `bulge` rückt sie hinaus.
- **Mehr Nebenwege verdrängen Tunnel:** Danach immer `ONLY='cave:'` und `ONLY='tunnels:'` laufen lassen und `tunnels.n` auf die gebaute Zahl setzen.

## Sprünge und Bauwerke

- **Rampe:** Anlauf und Landung eben halten. `TrackDef.level` dämpft zusätzliche Hügel. `findStraight` kann die Position verschieben. Erreichbarkeit mit unterschiedlichen Tempi und Fluglagen messen. Die Lücke ist kein Schalter, der auf die Boosttaste prüft.
- **Weitsprung:** Die sechs neueren Entwürfe verwenden 56 m lange, 6 m hohe Rampen mit 114 oder 116 m Lücke. Abgrenzung im Code: `WIDE_GAP = 50` m, darüber gilt die Klippenregel. **Abwurf:** sanfter Anstieg, kurze Kante, tiefer liegende Fortsetzung. Markierte Landeflächen (`land`) ohne Hindernis, Set-Piece oder neuen Sprung lassen. **Standort suchen** (31.12.2026, 2NV): `findStraight` nimmt die geradeste Stelle in der Nähe, nicht die gewünschte. Deshalb nach dem Bau Lücken, Tunnel, Beläge und Zahl der Nebenwege vergleichen und jeden Nebenweg fliegen lassen. Ein Sprung zerschneidet den Belag, auf dem er liegt: In der Heulerschlucht blieb vom Pulverschneefeld nur die Hälfte. Ein Weitsprung neben einer Hochbahn macht die Hauptstrecke wieder gleichwertig. **Zuerst [spruenge.ts](../../tools/ci/spruenge.ts) laufen lassen** (01.01.2027, 2LZF): Es baut jede Stelle der Runde und nennt den Verlust, `=` heißt ohne. Im Gefälle trägt der Flug weiter, dort die Lücke nach dem Test `jump:` bemessen (118 statt 114 m).
- **Kreuzung:** Deck, Träger, Stützen und Unterseite folgen der Querneigung. Der untere Weg braucht sowohl sichtbare als auch physische Durchfahrtshöhe. Brücken nicht als Terrainoberfläche behandeln. Decken über der Straße in `td.overheads` registrieren, damit Kollision und Einführungsflug dieselben Bauwerke kennen.
- **Ereignisse:** Die Zeitfunktionen in `trackBuilder.ts` mit `setPieces.ts`, Darstellung und Kontaktprüfung teilen. Warnphase, Kollision und zerstörten Zustand gemeinsam ändern. Trümmer sind keine zweiten Hindernisse. **Zerbrechliches** ([breakage/](../../src/game/breakage/index.ts)): Die Lage der Teile hängt nur vom Treffer ab. In `motion.ts` deshalb nur + − × ÷ und Wurzel, nie `Math.sin`, `hypot`, `pow` oder `Math.random`, und nie eine Grafikeinstellung: Sonst liegen online verschiedene Haufen. Neue Objektart: in `shapes.ts` bauen, in `CARGO` einer Welt zuordnen, `ONLY='breakage:' npm run check:unit`. Bei bewegten Asteroiden ist `idx` ein Erzeugungswert, kein aktueller Kollisionsort. `zgRockAt` und `zgIntercept` verwenden.

## Tunnel und Höhlen

`roof > 0` markiert das Dach. `tun` unterscheidet Standardtunnel (1), Unterwasserröhre (2), Höhle oder Stollen (3) und Unterführung (4). Zero-G ist eine eigene Streckeneigenschaft. Für Schale, Kamera und Kollision `tunnelProfile`, `tunnelArc`, `tunnelCeiling`, `TUNNEL_SHOULDER` und die zusätzliche Kammerbreite gemeinsam betrachten. [Physik an Portalen](physik-steuerung.md)

Eine Höhle ist ein zusammenhängender Dachlauf. `TrackDef.cave` überschreibt die Vorlage der Welt. Die Endwand einer abzweigenden Röhre muss dem Schnitt der beiden Öffnungen folgen. Die 45-m-Knickgrenze in `tryCaveBranch` gilt für Oovo IV und streckeneigene Höhlen, nicht pauschal rückwirkend für alle alten Welthöhlen. `LONG_FORK` hält die Ausgänge langer Tunnel von der nächsten Gabelung fern.

Auf Aquilaris sind Wasserhöhe, Ufer, Außenhülle und Deck aufeinander abzustimmen. Die Tiefseeröhre im Hufeisenriff-Sprint liegt auf der Hauptstrecke. Die Lagunenröhre ist eine wählbare Nebenstrecke. Auf Oovo IV muss die Halde das Bergwerk auch von außen schließen. Nicht mit einer frei schwebenden Deckplatte abdecken.

## Schluchten der Wüste (2KR)

Die drei Wüstenstrecken liegen in einem Plateau, der Schnitt steht in [canyon.ts](../../src/game/canyon.ts).

- **Charakter ändern:** `PLANS` nennt je Strecke ab einem Bruchteil der Runde die Art links und rechts: `S` Klamm, `G` Schlucht, `T` Terrassen, `V` Tal, `B` Kessel, `A` Startbereich, `D` Abgrund, `O` offenes Plateau. Maße dazu in `CUTS`, Gesteinsart in `style`.
- **Nach jeder Änderung der Form** `CANYON_REV` erhöhen, sonst zeigt der Browser das gespeicherte alte Gelände.
- **Platzsuche** immer über `field.roadClear`: Es meidet Wand und Hang von selbst. Orte aus `coursePlaces` halten die Wand auf Abstand.
- **Wände sind Optik.** Sie stehen hinter `wallL` / `wallR`. Prüfen mit `ONLY='canyons: the three' npm run check:unit`, dazu `forks:` und `story places`.
- **Wahrzeichen und Siedlungen** ergeben sich nur aus der Strecke (`hangers`, `landOf`), damit Test und Szenenverteilung sie kennen.
- **Neue Bauteile:** Funktion und Eintrag in `KIT` von [tatooine.py](../../tools/blender/tatooine.py), dann `blender -b -P tools/blender/tatooine.py -- src/assets/kits/tatooine.json --only <name>` und [pack.mjs](../../tools/blender/pack.mjs). Vorhandene Teile bleiben erhalten. Nur eigene Formen und Namen.

- **Nichts schwebt:** Offene Kanten schließt [landSeal.ts](../../src/game/landSeal.ts). Nach jeder Änderung an Wand oder Rand [schweben.ts](../../tools/ci/schweben.ts) laufen lassen, Ziel sind null hängende Kanten (28.12.2026).
- **Brücken:** Bauart je Strecke in [desertBridges.ts](../../src/game/desertBridges.ts). Kein Bauteil über dem Belag, kein Fuß auf einer anderen Strecke (`ONLY='desert bridges' npm run check:unit`).
- **Belag und Rand:** [desertDeck.ts](../../src/game/desertDeck.ts) liefert je Strecke Boden für Brücken und Tunnel (`deckFloors`) und den Rand an jeder Stelle, an der andere Welten eine Stahlschiene haben (`railed`). Der Rand steht nie näher an der Piste als die Schiene, die Kollision bleibt beim Streckenbauer (`ONLY='desert edges'`, 28.12.2026).
- **Abstand von Wand und Gelände:** Die Wand darf bis `wallBack` zurückweichen, das Gelände steigt erst ab `landBack`. Ein Dreieck des groben Netzes reicht 1,4 Zellen weit. Liegen beide Werte zu nah beieinander, stechen lange Splitter durch den Fels (28.12.2026).
- **Grat zwischen zwei Straßen:** Er darf nur so hoch sein, wie Platz da ist, sonst wird aus dem Netz eine Reihe Zacken. `evalVote` regelt das zwischen Straßen, `evalMulti` zwischen Straße und Brücke (`ONLY='canyons: the land'`, 28.12.2026).
- **Nebenstrecken:** Jede bekommt ein eigenes Wahrzeichen ([gorgeMarks.ts](../../src/game/gorgeMarks.ts)). Was zwischen Wänden hängt, braucht auf beiden Seiten genug Fels (`rim`), über der Piste bleiben 13 m frei (`ONLY='gorge marks'`, 28.12.2026).
- **Bausatz packen:** Nach jedem Export `node tools/blender/pack.mjs src/assets/kits/tatooine.json`, danach sofort `npm run build` auf der kleinen Maschine. Die Speichergrenze des Baus liegt bei rund 35 MB Einzeldatei, Stand 33,7 MB (28.12.2026).
- **Bilder vor Abnahme:** Zahlen allein genügen nicht. Vier sichtbare Mängel waren mit 509 grünen Tests im Stand (28.12.2026).

## Oberfläche und Rand

| Bereich | Gemeinsamer Vertrag |
|---|---|
| Fahrbahn | [surfaces.ts](../../src/game/surfaces.ts) liefert Verhalten und Material über `Sample.surf`. Index 0 ist die gebaute Rennpiste. [roadBed.ts](../../src/game/roadBed.ts) und [trackMesh.ts](../../src/game/trackMesh.ts) müssen zum Boden unter dem Pod passen. Entlang der Piste die UV-Strecke fortschreiben. |
| Flache Becken | Das Becken nivelliert die Straße. Die Ausdehnung an der Kurveninnenseite begrenzen. Flüssige Seen sind befahrbar, nicht mit einem zweiten undurchsichtigen Fahrbahnband zudecken. |
| Spuren | Pulverschnee mit `SnowField` ist Teil der Simulation. `groundTracks.ts` legt optische Spuren an. Dynamischer Sand, Wasser und Lava verwenden eigene räumliche Fenster. Beim Verschieben keine sichtbare Naht oder zweite Spur erzeugen. |
| Felsgrenzen und Buchten | Die Physik verwendet eine glatte Linie; [borderRocks.ts](../../src/game/borderRocks.ts) liefert die sichtbaren Felsen. Buchten verbreitern die Piste auf beiden Seiten über `hw`. Gabelungen, Wände, Dachläufe und Becken ausnehmen. |
| Gelände | Zwischen Straßen die Höhen beider Wege und unter Brücken die Unterkante einbeziehen. Mündungen freihalten, steile Flächen als Fels behandeln. Gegen grobe wie feine Tessellation prüfen. |

### Ränder und Übergänge (2C)

- Keine aufgemalten Linien, Streifen oder Leuchtbänder im Boden. Orientierung geben Geländer, Felsreihen, Randsteine und einzelne Leuchten.
- Keine gerade Grenze zweier Böden über 6 m. Prüfen mit [rand.mjs](../../tools/harness/rand.mjs), siehe [Prüfungen](tests.md).
- [roadBank.ts](../../src/game/roadBank.ts) legt Boden der Landschaft über den Rand gebauter Straßen. Nur Optik. Die Reichweite auf dem Deck bleibt unter 6,4 m, die Höhe unter Flughöhe.
- Sichtbare Wände dürfen am Fuß zurückweichen, nie über ihre Kollisionsform vorstehen.
- Weiche Ränder (`aFade`) brauchen Querreihen im Abstand von höchstens 2 m. Bei 6 m wird jede Kante zwischen zwei Reihen gerade.

### Wandenden (2NW, 01.01.2027)

- **Eine Felswand läuft nie als Fläche aus.** [wallEnds.ts](../../src/game/wallEnds.ts) setzt an jedes Ende eine Felsreihe, die mit `hL` / `hR` wächst. Gilt für alle Strecken ohne geschnittene Schlucht, das sind zehn.
- **Neue Felsformen** für eine Welt in `ROCK_WORLDS` eintragen, dann stehen sie auch an den Wandenden. `endTowers` in `world.ts` nimmt Formen aus, die nicht nach Wand aussehen.
- **Was an Gabelungen steht,** fragt `tipTops`, sonst verschwindet es in den Felsen.
- **Säulenreihen** in langen Wänden (`wallSpurs`, nur Lavawelt): Die Wand bekommt eine Nische, der Fels füllt sie bis zur Kollisionslinie. Was an einer Wand lehnt, braucht `leans`, sonst färbt das Material es wie den Boden dahinter.
- **Prüfen:** `ONLY='wall ends:' npm run check:unit`, dazu `wall spurs:`.
- **Blender-Fels ohne `math.floor` in der Form am Fuß:** Eine Stufenfunktion auf einem 0,6-m-Netz wird zur Treppe aus Kästen. Bänke macht `bank` in [malastare.py](../../tools/blender/malastare.py) mit weicher Kante. Kleine Brocken mit `sub=4`, mit 5 kostet jeder 5.000 Dreiecke.

## Landmarken

[ambience.ts](../../src/game/ambience.ts) verteilt weltbezogene Gruppen. Ihre Freiflächen gelten für die gesamte Gruppe, nicht bloß ihren Mittelpunkt. Starttor, Flugverkehr und Streckendekor gehören in die vorhandenen Baugruppen. LOD-Wechsel dürfen weder Kollision noch Fahrspur verändern. Die Kurvenleittafel kündigt einen Richtungswechsel an, Pfeiltafeln und Flutlicht eine Abzweigung.

Auf Oovo IV sind [Gefängnisblöcke](../../src/game/detention.ts), [Wachtürme](../../src/game/prison.ts) und [Mondanlagen](../../src/game/lunarWorks.ts) getrennte Systeme. Block 07 und Block 12 liegen in fest gewählten Streckenabschnitten. Bei Layoutänderungen die Lage erneut bestimmen. Abweichende Blickrichtungen, Außenansicht und Einführungsflug einbeziehen.

### Nichts ist halb, nichts schwebt (2NY, 01.01.2027)

- **Wo eine Gabelung offen ist, hat Naturboden einen Bauch** (2NZ, 01.01.2027): `roadBelly.ts` schließt Flanken und Unterseite bis zur Außenkante der Randstreifen. Die Böschung fehlt dort absichtlich, sie stünde quer über der Einmündung.
- **Bauteile, die irgendwo offene Schalen sind,** stehen in `OPEN_PARTS` (`buildings/index.ts`) und werden beidseitig gezeichnet. Hohlkörper, in die man hineinsieht, bekommen in Blender eine Innenwand aus **einem geschlossenen** Körper: Eine offene Haut dreht `recalc_face_normals` nach außen. Die Matrix von `put` darf nicht spiegeln, sonst ist das Teil umgestülpt.
- **`rueckseiten.ts`, bekannte Fehlalarme:** `nearGround`, `snowDeck`, `intakeProjectors` und Posten ohne Namen. Werte zweier Läufe nur bei gleichem Abstand vergleichen.
- **Nach jeder neuen Landschaftsform `backsides` laufen lassen** (`tools/harness/rueckseiten.ts`, Aufruf in der ersten Zeile der Datei, rund 90 s je Strecke). Es meldet jede Stelle, an der man durch eine einseitige Fläche den Himmel sieht.
- **Ein Berg bekommt seinen Fuß aus dem Land**, nicht aus der Höhe in seiner Mitte. Der äußerste Ring liegt rundum darunter (`volcano.ts`).
- **Platten ohne Rückseite nur mit `openSkin`:** Brücken, Brüstungen, Türme. `road` und `cliff` sind beidseitig, gesetzt am Ende von `buildWorld`, weil Tunnel Kopien mit eigenen Seiten machen.
- **Nicht beidseitig machen:** Naturboden (`ground`, `terrain`) und Tuch mit zwei Farben.

## Gelände und Erosion

[terrainErosion.ts](../../src/game/terrainErosion.ts) formt Berge und Täler, [terrain.ts](../../src/game/terrain.ts) hängt sie an das offene Land (26.12.2026, Schritt 2A).

1. **Sperrzone nicht verkleinern.** `erosionOf` hält Fahrbahn, Wände, Seen und Schluchten frei. Der Test „erosion: the road …“ prüft alle 17 Strecken auf 2 cm.
2. **Form einer Welt** nur über ihren Eintrag in `EROSION` ändern: Höhe, Schnitttiefe, Hangwinkel, Gesteinsschichten, Art der Hebung. Zwei Welten dürfen nicht gleich aussehen, auch das prüft ein Test.
3. **Bei jeder Änderung am Verfahren `EROSION_REV` erhöhen.** Browser heben fertige Karten auf und zeigen sonst das alte Land.
4. Neue Objekte fragen weiter `heightAt`. Die Karten für Wasser, Ablagerung und freien Himmel stehen in `field.erosion` und sind für Streu und Bewuchs gedacht.
5. Reliefkarte ohne Browser: Höhenfeld in Node abtasten und als Schummerung ausgeben, dauert 3 s je Strecke.

## Wüste: Standfläche und freie Fahrbahn (28.12.2026, 2KZ bis 2KZC)

- **Am Ende immer die fertige Szene messen**, nicht nur einzelne Netze. `tools/harness/schweb.js` (hängt etwas?) und `tools/harness/frei.js` (steht etwas in einer Fahrbahn?), Aufruf auf der GPU-Sandbox mit `/root/bin/l9d.sh <port> <strecke> <datei>`. `frei.js` braucht rund zwei Minuten je Strecke. Hindernisse des Spiels tauchen dort als `stone` auf, Tropfsteine in `schweb.js` als `cliff`: beides ist gewollt.
- **Wüste heißt `desert` ODER `mesa`.** Der Dünenpass hat das Thema `mesa`. Eine Bedingung nur auf `desert` lässt ihn still aus.
- **Neue Bauten auf dem Land** gehören in `landOf`. `settleLand` prüft den ganzen Fuß und verschiebt sie. Nur Teile mit Fundament (`block`, `kuppel`, `turm`, `zeile`, `hof`) dürfen am Hang stehen.
- **Offene Netzkanten schließt `sealLand` bis zum Boden.** Netze mit gewollt offener Kante über der Straße (Tunnelstirn) erst danach anfügen, sonst hängt ein Felsvorhang vor der Einfahrt.
- **An Mündungen** ragt alles, was entlang einer Straße gebaut ist, in die andere. `offRoad.ts` räumt auf: `pressLand` für Gelände, `cutBuilt` für Bauteile. Neue Wüstennetze dort durchschicken.
- **Keine Klemmung Punkt für Punkt** (unter Brücken, an Graten): Nachbarpunkte reißen auseinander und bilden Splitter. Immer die ganze Querschnittszeile begrenzen und entlang der Straße glätten.
- **Kachelmuster vermeiden:** kleine Felder in vielen Farben lesen sich bei Tempo als Bildfehler. Verkleidungen in großen Platten und nahen Tönen, eigene Mechanik modellieren.

## Wüste: Fels, Schutt und Weiser (29.12.2026, 2KZD bis 2KZF)

- **Relief der Wände** kommt nur aus [strata.ts](../../src/game/strata.ts). Keine Welle mit fester Periode: Sie liest sich als Vorhang oder Zinnen (`ONLY='strata:'`). Wände unter 19 m nehmen dünnere Schichten, sonst wirken sie gegossen.
- **Wandkrone:** Der Deckel aus `canyonWalls` liegt überall über dem groben Gelände. Schaut es heraus, steht eine Zahnreihe gegen den Himmel. Lücken in der Krone breit und flach halten.
- **Reihenabstand nach dem Fuß der Wand messen**, nicht nach den Samples der Straße. In Außenkurven liegen sie drei- bis viermal so weit auseinander.
- **Objekte am Pistenrand:** `heightAt` kennt weder Felsrand noch Schutt, die liegen mehrere Meter darüber. Vor dem Platzieren `drawnTops` ([forkMarks.ts](../../src/game/forkMarks.ts)) fragen und die Sichtlinie von der Fahrbahn aus prüfen (`ONLY='fork marks'`).
- **Felsspitze zwischen zwei Wegen:** Sie bekommt eine eigene Wand (`nose` in `canyonWalls`). `skipped` meldet je Wandende, ob eine entstand oder warum nicht.
- **Bilder in Ultra prüfen:** Ohne `ultra` in der Adresse rechnet der Prüfstand mit Geometriestufe 2, andere Zellengröße, andere Wände.
- **Steile Hänge ohne Wand** zählt [nackt.ts](../../tools/ci/nackt.ts), Aufruf im Kopf der Datei. Ziel: unter 3 %.

## Eiswelt: Schluchten, Bauten und Brücken (29.12.2026, 2LR bis 2LU)

- **Schluchten hängen an `PLANS` in [canyon.ts](../../src/game/canyon.ts), nicht am Thema.** Eine Welt bekommt sie mit einem Eintrag je Strecke. `world.ts` baut die feinen Wände, sobald `field.canyon` da ist. Fehlt das, steht nur die grobe Geländeform.
- **Material der Wände:** `coldWall` in [glacier.ts](../../src/game/render/glacier.ts), je Strecke eigen (`glacier`, `slate`). Kleine Muster ab 40 m ausblenden, sonst liest sich ihre Wiederholung als Punktraster.
- **Bauten stehen nach `standsOf`** in [ando.ts](../../src/game/courses/ando.ts), allein aus der Strecke. Die Schlucht hält ihnen den Platz frei (`andoPlaces`). Was an der Wand hängt (`nestsOf`), fragt die gezeichnete Wand.
- **Keine Gondeln und Seilbahnen auf Ando Prime** (Vorgabe des Auftraggebers). Der Modultest `ice world` wacht darüber.
- **Zahlen in `data.ts`, von denen gewürfelt wird, nicht auf 0 setzen** (`arches`): Alle später gewürfelten Plätze verschieben sich. Lieber das Zeichnen abschalten.
- **Neue Brücken über die Hauptstrecke** setzen dort `underpass`. Feste Bauten wie der Eisfall weichen dann aus. Nach jeder neuen Nebenstrecke `setPieces` ausgeben lassen.

## Hochgebirge auf Ando Prime (29.12.2026, 2LW bis 2LZ)

- **Berge sind keine Schluchten** (Auftraggeber, Issue #37). Die Eisstrecken nutzen `H` (Flanke), `W` (Tal), `K` (Schneekessel) und `E` (Klamm). Bei `H`, `W` und `K` gibt es keine Wand, das Land steigt neben der Bahn an. Der Modultest `high mountains` misst Flanken und Gipfel.
- **Gipfel nahe an die Bahn:** Beginn der Berge in `erosionOf` (`R0`, `R1`), Höhe in `EROSION.ice`. Steilere Hänge zeigen mehr Fels, dann Schneegrenze in `coldFace('alp')` mitziehen.
- **Ferne Hänge:** Jedes Muster unter 60 m wird aus 200 m Abstand zum Raster. Muster verbiegen (`bent`) und mehrere Weiten mischen, die Schneekante scharf lassen. Weiche Übergänge lesen sich als Watte.
- **Klammen sind Kollision:** `canyons` in `data.ts` nur nach dem Test `alts: a rival` ändern. Ohne die Klamm vor der Seitenschlucht kommen Gegner zu schnell an. Fällt eine weg, einen leeren Eintrag `[x, x]` stehen lassen, sonst verschiebt sich die Würfelfolge der übrigen.
- **Jede Strecke hat ihre eigene Bauart** (`MASONS` in [ando.ts](../../src/game/courses/ando.ts)). Der Modultest `Ando Prime: gates` lässt kein gemeinsames Bauteil zu.
- **Tunnel und Höhlen:** [iceVaults.ts](../../src/game/iceVaults.ts) teilt die fertige Hülle und formt sie nach dem Ort. Lampenlicht liegt in den Ecken (`aLit`), das Relief muss dort eingerechnet sein, sonst bleibt es unsichtbar. Wer etwas an die Wand hängt, fragt `vaultDepth`.
- **Keine Eisfälle an den Wänden, keine Tafelberge** (Auftraggeber, Issue #37).
- **Speicher des Browsers:** Alles, was die Landform bestimmt, gehört in `landFacts`. Fehlt etwas, sehen Spieler mit altem Speicher altes Land, der Prüfstand mit frischem Profil nicht.

## Schnee, Eis, Weiser und Gabelungen auf Ando Prime (29.12.2026, 2LT, 2LV, 2LZA, 2LZB)

- **Schnee kommt aus `render/freshSnow.ts`,** auf dem Pulverfeld wie auf der Piste. Kein Wolkenrauschen als Schneestruktur: Alles über 10 cm Breite liest sich als Delle.
- **Die Schneedecke rechnet Höhe und Neigung zusammen in der Eckenstufe.** Wer die Form ändert, ändert `snowAt` in `snowDeck.ts`, sonst passen Licht und Form nicht zusammen. `snowField.ts` gehört zur Flugphysik.
- **Losen Boden aus Cockpithöhe abnehmen** (Ansicht `p<Sample>_0_2.4_8`), nicht nur von oben: Büschel und Klumpen strecken sich im flachen Blick zu Fell. Pulver, Piste und Dünen nutzen deshalb `pan`-Materialien mit der Körnung `powder` (2KZE).
- **Weiser stehen auf dem gezeichneten Boden** (`drawnTops`), nicht auf dem Höhenfeld. Das Teil zeigt nach +x, für Linkskurven wird es gespiegelt.
- **Risse nie aus Höhenlinien eines Rauschens zeichnen** (`abs(noise - 0.5)`): Sie schlängeln sich wie Farbe. Bruchflächen kommen aus `cupTexture`, Spalten aus geraden Spuren mit leichtem Versatz.
- **Auf Ando Prime hängen keine Werbetore** (`trackDetail.ts`) **und keine Kabinen** (`storyPlaces.ts`).
- **Reihenfolge in `TrackDef.alts` zählt:** Eine Nebenstrecke fällt weg, wenn eine frühere näher als 100 m abzweigt. In der Heulerschlucht steht der Stollen deshalb zuerst.
- **Eine Nebenstrecke muss mindestens 8 % kürzer sein als die Bahn.** `gabeln.ts` mit `ratio=0.89` suchen lassen.
- **Nach jeder neuen Nebenstrecke den Stoß an der Einfahrt messen** (Test `alts: a rival sent onto`, höchstens 15 m/s). Meist hilft es, den zweiten Stützpunkt auf die Höhe der Bahn zu legen.

## Fluss, Ufer und Wald auf Baroonda (29.12.2026, 2OA)

- **Der Fluss sucht sich sein Bett selbst.** [river.ts](../../src/game/river.ts) füllt neben der Piste nur die Senke, die der Schnittplan mit der Art `R` ins Land legt. Wasser ändern heißt: `PLANS` ändern, dann `CANYON_REV` erhöhen. Prüfen mit `ONLY='Dschungelfluss:' npm run check:unit`.
- **Vor dem Verteilen der Flussseiten den Platz messen.** Wo eine Nebenstrecke liegt, nimmt die Schlucht den Abfall zurück und es bleibt kein Wasser. Nach jeder neuen Gabelung wiederholen.
- **Wasser höchstens 1,6 m unter der Pistenkante** (`RIVER_DROP`), keine Randfelsen am Ufer (`banks` in `world.ts`). Tiefer sieht man es aus dem Cockpit nicht.
- **Kein Baum zwischen Fahrer und Bauwerk:** `openGround` in [baroonda.ts](../../src/game/courses/baroonda.ts) hält Ufer, Engstellen und Sichtachsen frei. Reihen direkt an der Piste lesen sich als Hecke.
- **Wasserfälle beginnen an der gezeichneten Wand,** nicht auf der Kollisionshöhe `hL` / `hR`. Beide weichen auf Strecken mit Schnittplan weit voneinander ab.
- **Bausatz:** Teile in [baroonda.py](../../tools/blender/baroonda.py). Der Kronendach-Ring bekommt eigene, er teilt sich nur das Werkzeug.
- **Was man aus zwei Metern sieht** (2OI, 01.01.2027): Steine mit `bruch` und `kranz`, Säulen mit `trommel`, Stämme mit `stamm`, Moos mit `polster`, Pilze mit `lamellen`. `box` und `lathe` allein sehen aus der Nähe wie Kisten und Dosen aus.
- **Stoffnummern bleiben:** neue Stoffe in `baroonda.py` hinten anfügen, `quelle` ist 48. Was später dazukam, steht in `canopy.py` in `NEU`. Nur die Art eines Stoffs ändern heißt: `ARTEN` und die Tabelle `mats` der JSON-Datei, kein Neubau.

## Meer, Belag und Röhren auf Aquilaris (29.12.2026, 2P, 2PA, 2PB)

- **Zwei Strecken, zwei Bauweisen, kein gemeinsames Teil.** Küstenlauf: Muschelkalk über Rippen und Kreide. Hufeisenriff: gewachsene Koralle. Ein Modultest (`Aquilaris:`) wacht darüber.
- **Neues Teil an der Bahn: Reichweite in `REACH` eintragen** ([aquilaris.ts](../../src/game/courses/aquilaris.ts)). Der Radius des Fußes genügt nicht, ein Fächer von 6 m Fuß reicht 9,6 m zur Bahn.
- **Ein Teil darf höher stehen als der Grund, aber nur so weit sein Fuß reicht** (`LIFT`). Die Bahn liegt hier oft 10 bis 20 m über dem Land, auf dem Boden stehend wäre alles hinter der Kante versteckt.
- **Böden, die je Strecke anders aussehen:** `courseId()` aus [surfaces.ts](../../src/game/surfaces.ts). `groundOptions` kennt sonst nur das Thema.
- **Bilder in den Fenstern der Seeröhre** hängen an Blickwinkel und Weg des Auges, der Meeresgrund an der Augenhöhe. Beide Achsen eines Musters gleich skalieren, sonst werden aus Punkten senkrechte Striche.
- **Gewachsener oder verwitterter Fels in Blender:** Rauschen und Zellen aus `mathutils.noise`. Produkte von Sinuswellen ergeben ein Waffelmuster, kräftige Farben je Fläche ein Tarnmuster.
- **Keine Flutlichter, Werbetore, Steinringe und Bannersäulen** auf dieser Welt (`onTide`). Licht kommt von Perlen und Plankton.
- **Ein großer Ort braucht freie Sicht** (02.01.2027, 2PF): Teile in `open` des Plans halten 60 bis 190 m vor sich die Klippen fern. Ohne das steht eine 40 m hohe Wand davor, und man sieht den Ort erst, wenn man daneben ist.
- **Ob eine Strecke leer wirkt, sagt der Blick voraus, nicht der Abstand zum nächsten Bau** (2PF): Gezählt wird, was 50 bis 420 m voraus über die Bahn ragt. Ein Turm neben dem Racer zählt nicht.
- **Felswände rundum ausformen, den Ton nach Lagen vergeben** (2PG, `riffels` und `gebankt` in [aquilaris.py](../../tools/blender/aquilaris.py)): Das Spiel dreht fast jede zweite Wand um 180 Grad. Farbflecken je Fläche lesen sich als Tarnstoff.
- **Relief an einer Schluchtwand weicht nur zurück** (2PH, [reefWall.ts](../../src/game/reefWall.ts)): Die Kollision sitzt auf der alten Fläche. Über die Bahn hinaus unsichtbar, dahinter prallt man gegen Luft, deshalb auf Flughöhe fast kein Relief. Bänke hängen an der Welthöhe, sonst wandern sie von Querschnitt zu Querschnitt. Eine Bank von zwei Metern braucht eine Reihe je 60 cm.
- **Das Hindernistor ist ein eigenes Teil je Strecke** (2PG): Wüste in [desertGate.ts](../../src/game/desertGate.ts), Aquilaris in [tideGate.ts](../../src/game/tideGate.ts). Maße und Takt kommen aus `setPieces.ts`. Läden als geschlossene Körper bauen: Bei offenen, ebenen Flächen rät `Body.sheet` die Außenseite.

## Mond ohne Luft: Aufsteller, Sperrzonen und Röhren auf Oovo IV (29.12.2026, 2Q, 2QA, 2QB)

- **Das Licht im Schatten kommt vom Riesenplaneten** (31.12.2026, 2QC): `hemiSky` und `hemiGround` der Welt `oovo`. Dunkler gestellt ist die Fahrbahn dort schwarz und bei Tempo nicht zu lesen.
- **Der Aufsteller aus [aquilaris.ts](../../src/game/courses/aquilaris.ts) gilt für alle Welten.** Eine neue Strecke trägt ihren Plan in `PLANS` ein, dazu `REACH`, `LIFT` und `FAR` je Teil ([oovo.ts](../../src/game/courses/oovo.ts)). `snug: true` stellt lange Felswände nach ihrer Dicke an die Bahn, ohne diesen Schalter fallen die großen weg.
- **Wo etwas Festes steht, darf kein Stollen hin:** `tunnels.keep` in `data.ts` nennt gesperrte Abschnitte als Bruchteile der Runde. Der Zellenhof (`sites` in [detention.ts](../../src/game/detention.ts)) und seine Sperrzone gehören zusammen, beide zugleich ändern (`ONLY='detention:'`).
- **Schwerelosröhren nicht schmaler als 27 m halbe Breite:** Die Felsbrocken kehren 20 m über der Achse zurück (`ONLY='zerog:'`).
- **Kein Dunst, kein Neon, keine Bretterwände aus Blech:** Der Himmel ist schwarz bis zum Horizont, Licht kommt von der Sonne, Suchscheinwerfern und wenigen warmen Lampen. Wände sind Fels (`wall: 'rock'`).
- **Fels in Blender in zwei eng verwandten Tönen einfärben.** Die Farbe steht in der JSON-Datei: nur der Ton geändert heißt `--only ""` statt Neubau.
- **Vor Bildproben auf der GPU-Sandbox `node tools/harness/build.mjs game`.** Sonst zeigt der Prüfstand den alten Stand ohne Meldung.

## Strecke durch ein Gebäude: die Hallen von Block 07 (01.01.2027, 2QF)

- **Ein Gefängnis ist dunkel und hoch** (2QG, 01.01.2027, Vorgabe aus Issue #67): `LAMP` nicht anheben, Licht kommt einzeln durch Schlitze und als rotes Warnlicht. Über den meisten Modulen liegt ein Schacht (`shaftsOf`), nie an Schotten und nie unter einer anderen Bahn. Gerade Träger statt Bögen, sonst liest man einen Tunnel.
- **Keine Röhre, kein Gewölbe zwischen den Hallen** (2QH, 02.01.2027, Issue #67): Strecken ohne Schwere sind Schluchten zwischen Zellenblöcken, gebaute Gänge sind Galerien mit einer offenen Seite ([cellWard.ts](../../src/game/cellWard.ts)). Nie alle Seiten schließen und nie ein Bauteil in gleichem Takt über die ganze Länge setzen: Türme, Nischen, Lücken und Brücken unterbrechen es.
- **Rückseiten zählen mit** (2QH): Auf der Kleeblattrunde sieht man jeden Bau auch von hinten. Ein Körper aus glatten Flächen ist dort höchstens Kern und Schattenwerfer, das Gesicht nach außen ist ein Bauteil aus Blender.
- **Was über der Bahn hängt, erklärt die Decke** (2QH): Die Galerien behalten ihre feste Decke. Wo man hindurchsehen soll, hängt ein Fangnetz genau dort, wo man anstößt.
- **Was wie eine Decke aussieht, liegt auf der festen Decke** (`FLAT` in `shaft` = Unterkante von `td.overheads`). Wer den Rost verschiebt, verschiebt beides.
- **Wo Hallen stehen, sagt allein `TrackDef.halls`** in [data.ts](../../src/game/data.ts): Rundenanteil von, bis und Art (`cells`, `dock`, `air`, `works`). [stationHalls.ts](../../src/game/stationHalls.ts) schneidet die Abschnitte selbst dort auf, wo die Bahn springt, abzweigt, über eine Brücke führt, zu eng für die innere Wand biegt oder ein anderer Weg durch den Raum der Halle läuft. Aneinanderstoßende Abschnitte bekommen ein Schott.
- **Boden:** Der Streckenbauer legt in einer Halle immer Deck (`surf = 0`). Felsrand, Buchten und Staub entfallen damit von selbst. Wer etwas an die Bahnkante legt, fragt `insideHall`.
- **`Sample.hall` ist der Innenraum ohne Tunnel:** `roof` bleibt 0, die Physik fliegt wie im Freien. Für Klang, Regen und Staub fragt das Spiel `underRoof`, nicht `roof > 0`.
- **Alles andere hält über `hallSpots` Abstand:** Landschaft, Türme und Leuchten in `world.ts`, Aufsteller über `keep`, `avoid` und `swept` im Plan der Strecke.
- **Wandmodule sind 16 m lang und 24 m hoch.** Ihre Matrix nimmt Länge, Gefälle und Neigung aus zwei Stationen, der Bogen verdeckt die Fuge. Keine Halle, wo Hallenbreite mal Krümmung 0,66 übersteigt: Innen wären die Module auf ein Drittel gestaucht.
- **Gewölbeform zweimal gleich halten:** `crown` in `stationHalls.ts` und `bogenlinie` in [oovo.py](../../tools/blender/oovo.py).
- **Licht:** Die Sonne kommt nicht hinein. `litSkin` gibt dem Gebäudestoff das Licht der Lampen, je Art in eigener Farbe (`LAMP`). Ohne dieses Licht ist eine Halle so schwarz wie der Himmel.
- **Die Decke ist fest** (`td.overheads`), 27,6 m über dem Wandfuß. Wände erreicht kein Racer, sie stehen mindestens 12 m hinter der Leitplanke.

## Eiswüste auf Ilum (30.12.2026, 2R, 2RA, 2RB)

- **Kein Violett am Boden, im Fels oder in Bauten.** Es gehört nur ins Polarlicht. Ein Modultest (`Ilum:`) prüft die Farben des Themas. Violett kann aus vielen Listen kommen: Thema, `THEME_SURFACES`, `STRATA`, `LAYERS`, Pflanzen (`flora/species.ts`), Lager (`ambience.ts`), Hindernisse (`breakage/shapes.ts`).
- **Kristall ist selten:** eine Fuge, eine Klinge am Tor, ein Bündel alle paar hundert Meter, Wände der Höhlen. Keine Reihen am Rand.
- **Zwei Strecken, zwei Bauweisen, kein gemeinsames Teil:** Schiefer und Gletscher an der Kristallschlucht, Spatstein, Spiegel und Quarzit am Prismen-Ring. Plan, `REACH`, `LIFT` und `FAR` in [ilum.ts](../../src/game/courses/ilum.ts). `bare: true` hält gebaute Bögen aus Naturhöhlen heraus.
- **Loser Boden auf gepresstem Schnee stört:** `aggregate` und `puddles` sind auf Ilum 0, `roadChips` bekommt Dichte 0. Sonst liegen dunkle Ovale auf der Bahn.
- **Glas, Kristall und Klareis in Blender mit Stoffart 3,** nicht 0. Art 0 ist Lack und bekommt abgeplatzte Stellen.
- **Keine Klamm und kein Stollen unter einer Hochbahn,** gleich wie hoch sie liegt (`alts:`). Erst die Klamm wählen, dann mit `gabeln.ts keep=…` Hochbahnen suchen, die sie nicht kreuzen.
- **Eis besteht aus Lagen und Klüften, nicht aus Wolken** (01.01.2027, 2LZG): `oldIce` in [glacier.ts](../../src/game/render/glacier.ts) liefert sie für Gewölbe und Wände. Jede Kante höchstens so breit wie ein Bildpunkt (`fwidth`), Streifen unter drei Bildpunkten ausblenden. Kluftflächen nur wenig biegen, sonst zacken sie wie Marmor. Eis trägt sein eigenes Relief (`lean`), nie das von Fels.
- **Eishöhlen bei Nacht ansehen:** `glacierVault` leuchtet selbst, bei langer Belichtung wird die Höhle sonst weiß.

## Malastare und Mustafar (30.12.2026, 2MR, 2NR)

- **Wo die Bahn auf einem Damm liegt, sieht man vom Land daneben nichts** (01.01.2027, 2MX). Dazu verdeckt der Felsrand alles unter fünf Metern. Vor dem Setzen `tools/ci/malorte.ts methane <teil:höhe> frei` laufen lassen: Es nennt je Ort Fuß und Oberkante über der Bahn und jede freie Stelle. Die Oberkante muss 8 m erreichen. Nur `footOf` in [aquilaris.ts](../../src/game/courses/aquilaris.ts) kennt die Höhe, auf der ein Ort wirklich steht.
- **Kanten im Blender-Fels breiter als eine Masche** (01.01.2027, 2MX): Eine Lippe schmaler als das Netz wird zur Treppe aus Kästen. Stoffe einer Wand nach Ort und großen Zonen wählen, nie nach der Neigung der einzelnen Fläche, sonst liest man Ziegel.
- **Erzählorte gehören auf ebenes Land auf Pistenhöhe** (31.12.2026, 2MT): Abschnitte mit `tools/ci/eben.ts <strecke>` suchen. Zwei Meter tiefer verschwinden sie hinter der Böschung. In `extra` die letzte Zahl auf 25 setzen, sonst rückt eine Felswand davor. Reicht ein Teil weit nach +x, den Abstand danach wählen.
- **Ein Belag aus Platten braucht einen gemeinsamen Ton** (31.12.2026, 2MS): Je Platte höchstens 7 % Helligkeit zufällig, nie die Farbe. Rost, Staub und Abrieb kommen aus Rauschen, das über die Fugen läuft. Hängt die Farbe an der Nummer der Platte, entsteht ein Fliesenmuster.
- **Feines Korn nie aus einer einzelnen Lage Rauschen unter 1 m Kachel:** Zwei Lagen gegeneinander drehen und mit breiterem Rauschen verziehen, sonst sieht man die Wiederholung.
- **Vier Strecken, vier Bauweisen, kein gemeinsames Teil:** Siedewerk, Gasstecher, Gusswerk, Pegelwärter. Pläne in [malastare.ts](../../src/game/courses/malastare.ts) und [mustafar.ts](../../src/game/courses/mustafar.ts), Brücken und Ränder in [emberBridges.ts](../../src/game/emberBridges.ts).
- **Hat eine Strecke schon eigene Orte, kommt der Plan dazu:** `planned(new Alt(o), o)` in `courses/index.ts`, und `avoid` im Plan hält neue Bauten von den alten fern.
- **Felswände immer beidseitig ausformen** (`wand` in [malastare.py](../../tools/blender/malastare.py)). Das Spiel dreht fast die Hälfte um 180 Grad. Vorderseite am Boden höchstens 12 m vor der Mitte, sonst ragt sie in die Bahn.
- **Farbgrenzen in Blender verwackeln** (`farbe`). Sonst enden Flecken in geraden Kanten und sehen aus wie Pixel. Schwefel nur in gedeckten Tönen.
- **Neue Stoffe in einer Blender-Datei, die andere Welten mitladen** (`tatooine.py`, `ando.py`, `oovo.py`, `malastare.py`): nur hinter `if __name__ == '__main__'` anfügen (31.12.2026). Sonst verschieben sich dort alle folgenden Stoffnummern, und fertige Teile bekommen falsche Materialien. Nach jedem Packen gegen HEAD vergleichen: alte Teile und alte Stoffe bleiben gleich.
- **Erzählorte in der Wüste** (31.12.2026): am Ende von `landOf` anhängen, sonst rückt alles andere. Auf einen Felstisch stellen (`tisch` in `tatooine.py`, `sink: -3`) und den Namen in `settleLand` bei den Fundamenten eintragen. Jeden Platz im Bild prüfen, hinter der ersten Felskante sieht man nichts.
- **Platz für einen Ort suchen** (31.12.2026, 2OE): `tools/ci/plaetze.ts <strecke>` statt `eben.ts`, sobald dort schon Bauten stehen. Am Dschungelfluss danach den Test `Dschungelfluss: the land beside the road is open` laufen lassen, kurze offene Stücke darf kein Ort versperren.
- **Der Schnee- und Felsrand neben der Bahn ist ein eigenes Netz** (`landRim.ts`), bis fünf Meter hoch, `heightAt` kennt ihn nicht (31.12.2026, 2LZD). Flache Orte brauchen eine Anhebung (`up` in `STORIES`) und ein Fundament, das man sehen darf. Ob sie reicht, zeigt nur das Bild.
- **In einem Blender-Teil nie eine andere Welt importieren** (31.12.2026, 2LZD): `from malastare import …` mitten im Bau hängt dort Stoffe mit gleichen Namen an. Hilfsfunktion kopieren. Einzelne neue Teile mit `packen.sh` in den vorhandenen Bausatz einsetzen, der Test `kits: every part …` prüft die Nummern.
- **Erzählorte, wo das Land tief unter der Bahn liegt** (Mustafar: 12 bis 28 m), brauchen einen eigenen Sockel (`podest` in `mustafar.py`) und den passenden Wert in `LIFT` (31.12.2026). Vorher mit `tools/ci/eben.ts … tief=8` messen.
- **`spires` in der Deko-Liste eines Themas** setzt die Pilzfelsen. Für umgebaute Welten gehört es dort nicht hinein.
- **Stoffnamen gelten über alle Baukästen,** weil die Skripte einander einbinden. `reif` ist Raureif auf Ando Prime.
- **Anlauf eines Sprungs und Mündung einer Nebenstrecke dürfen sich nicht überlappen** (`drops:`). Nach jedem neuen Weg `rise` prüfen.
- **Die Nordklamm des Derbys bleibt 13 m je Seite breit.** Breiter verliert die Gaskaverne ihren Seitenarm (`cave:`).

## Umlaufende Texturen im Shader (29.12.2026, 2KZG)

- **Vor dem Teilen eine halbe Einheit addieren** (`WRAP_HALF` in [nearRelief.ts](../../src/game/nearRelief.ts)). Grafikkarten rechnen `k / n` als Produkt mit gerundetem Kehrwert, ganze Zahlen kommen als 48,999… heraus. Dann liest der Shader neben der Textur und bekommt 0.

- **Kein Holz und kein Giebeldach an Bauten der Eis- und Lavawelt** (31.12.2026, 2LZE, 2NT, Issue #48): Träger aus Stahl (`archRib`, `prop` in `iceTech.ts`), Hüllen, Horn, Stein, Pressblech. Auch Stein mit Giebeldach liest sich aus der Fahrt als Holzhaus.
- **Drehkörper im Baukasten wachsen entlang −z** (31.12.2026): nach `aim(p, n)` steht `turn` entgegen `n`. Für eine Stütze also `aim(fuß, richtung.negate())`. Danach immer eine Nahaufnahme, aus 50 m fällt ein fehlendes Teil nicht auf.
- **Auch Fassaden aus Platten brauchen einen gemeinsamen Ton** (31.12.2026, 2NT): Töne höchstens 6 % auseinander, Ruß und Schmutz über `use(stoff, 0, schmutz)` als Verlauf über alle Fugen.

## Offenes Land neben der Strecke (30.12.2026, 2OD · 01.01.2027, 2OH)

1. **`TrackDef.free` sagt, wo eine Seite offen ist**, `measureLand` misst im Spiel, wie weit. Neue Stücke mit `tools/ci/seitenland.ts <strecke> liste` suchen, nie von Hand schätzen. Start und Ziel auslassen, dort stehen Boxen und Tribünen.
2. Offene Seiten tragen `freeL`/`freeR` und haben keinen Fels, keine Schiene und keine Mauer. Wer etwas an den Rand baut, fragt diese beiden Merkmale zusammen mit `openL`/`openR` ab.
3. **Am Ende des Landes prallt man auf, es lenkt nie jemand zurück** (Auftraggeber, 01.01.2027). `landEdge.ts` prüft gegen `Apron.line`. Ob ein Punkt innen liegt, sagt die Linie, nicht der Abstand zur Strecke: In engen Kurven laufen die Querlinien zusammen.
4. **Jede Grenze hat etwas Sichtbares.** `looseEnds` nennt Stellen, an denen das Land dahinter nicht ansteigt, dort kommen Felsen hin.
5. **Was auf offenem Land steht, zerbricht oder ist fest, nie nur ein Bild.** Zerbrechliches in `FRAGILE`, feste Körper in `BODY` von [baroonda.ts](../../src/game/courses/baroonda.ts), gemessen an den Dreiecken zwischen 0,6 und 8 m Höhe. Lichter, die zu einem Haus gehören, nicht getrennt zeichnen: Sie bleiben sonst in der Luft stehen. Keine Zuschauer dort.
6. Auf offenes Land kommt nichts, was einen Racer aufhält, außer auf den Inseln von `openGrove`. `field.roadClear` weist solche Stellen von selbst ab. Vorher standen dort 35 Hindernisse je Kilometer.
7. Zerlegte Bauteile teilen Ecken und Material mit dem Original, damit im Rennen nichts übersetzt werden muss. Stelzen reichen im Modell 8 m in die Erde, beim Zerlegen werden sie auf Bodenhöhe gekürzt.

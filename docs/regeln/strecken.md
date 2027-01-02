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

Eine `TrackDef.alts`-Route ist weder eine automatisch gesuchte Abkürzung noch ein Höhlenabzweig. Die 17 aktuellen Strecken definieren zusammen 40 Nebenstrecken. Ziel sind zwei oder drei je Strecke aus wenigstens zwei Bauarten. Nicht jede mögliche Verbindung ist eine gute Rennlinie.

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

### Bauten entlang der Nebenwege (Wüste, seit 29.12.2026)

- Jeder benannte Weg hat eigene Bauteile. Den Plan führt [suites.ts](../../src/game/suites.ts): Name des Wegs, Teile, Reihenfolge. Ein Teil gehört nur einem Weg. Abkürzungen heißen über `cutName` in `data.ts`.
- Ein Teil ist 24 m lang, für 17 m halbe Breite gezeichnet und wird entlang der Straße gebogen (`bend` in `bridgework.ts`). Über der Fahrbahn bleibt alles bis 15 m frei. In Höhlen (`inside`) steht alles neben der Fahrbahn, der Fels beginnt dort 3,4 m neben dem Rand.
- **Schluchten brauchen Nischen.** Ohne sie steckt ein Teil in der Wand. `bays` sagt dem Gelände, wo sich der Fels auf 10 m weitet. Nach einer Änderung am Plan `CANYON_REV` erhöhen, der Browser hebt das Gelände auf.
- **Straßenrand der Wüste** ([wayside.ts](../../src/game/wayside.ts), 29.12.2026): Weiser, Lichtmasten und Randstücke je Strecke aus dem Bausatz (`weiser_*`, `mast_*`, `rand_*`). Fehlt ein Teil, stehen dort wieder die Möbel des Gefängnismonds. Eine neue Welt bekommt eigene Teile, keine umgefärbten.
- **Unter einem Hochweg** begrenzt `ceil` alles mit einer schiefen Ebene. Wer dort Fels baut, lässt ihn auf einer Gesteinsbank enden, nie an der Ebene selbst.
- **Hochwege kennt `edgeDist` nicht.** Wer Fels, Steine oder Bauten setzt, fragt zusätzlich [decks.ts](../../src/game/decks.ts).
- Prüfen: `node tools/harness/live.mjs eval "$(cat tools/harness/aufweg.js)"` nennt alles, was in eine Fahrbahn ragt, `schwebt.js` alles, was in der Luft hängt. `tools/harness/runde.sh` macht beides samt Bildern für drei Strecken gleichzeitig.

## Sprünge und Bauwerke

- **Rampe:** Anlauf und Landung eben halten. `TrackDef.level` dämpft zusätzliche Hügel. `findStraight` kann die Position verschieben. Erreichbarkeit mit unterschiedlichen Tempi und Fluglagen messen. Die Lücke ist kein Schalter, der auf die Boosttaste prüft.
- **Weitsprung:** Die sechs neueren Entwürfe verwenden 56 m lange, 6 m hohe Rampen mit 114 oder 116 m Lücke. Abgrenzung im Code: `WIDE_GAP = 50` m, darüber gilt die Klippenregel. **Abwurf:** sanfter Anstieg, kurze Kante, tiefer liegende Fortsetzung. Markierte Landeflächen (`land`) ohne Hindernis, Set-Piece oder neuen Sprung lassen.
- **Kreuzung:** Deck, Träger, Stützen und Unterseite folgen der Querneigung. Der untere Weg braucht sowohl sichtbare als auch physische Durchfahrtshöhe. Brücken nicht als Terrainoberfläche behandeln. Decken über der Straße in `td.overheads` registrieren, damit Kollision und Einführungsflug dieselben Bauwerke kennen.
- **Ereignisse:** Die Zeitfunktionen in `trackBuilder.ts` mit `setPieces.ts`, Darstellung und Kontaktprüfung teilen. Warnphase, Kollision und zerstörten Zustand gemeinsam ändern. Trümmer sind keine zweiten Hindernisse. **Zerbrechliches** ([breakage/](../../src/game/breakage/index.ts)): Die Lage der Teile hängt nur vom Treffer ab. In `motion.ts` deshalb nur + − × ÷ und Wurzel, nie `Math.sin`, `hypot`, `pow` oder `Math.random`, und nie eine Grafikeinstellung: Sonst liegen online verschiedene Haufen. Neue Objektart: in `shapes.ts` bauen, in `CARGO` einer Welt zuordnen, `ONLY='breakage:' npm run check:unit`. Bei bewegten Asteroiden ist `idx` ein Erzeugungswert, kein aktueller Kollisionsort. `zgRockAt` und `zgIntercept` verwenden.

## Tunnel und Höhlen

**Fels aus Blender** (seit 29.12.2026, Regel des Auftraggebers: Modelle immer in Blender auf den Render-Sandboxes). [fels.py](../../tools/blender/fels.py) baut Gestein als Volumen aus Bänken und Klüften. Eine Höhle ist ein gerades Stück von 72 m, das sich wiederholt und von [gallery.ts](../../src/game/courses/gallery.ts) um die Straße gelegt wird. Neue Höhle: Funktion in `fels.py`, Einbauten daneben, Eintrag in `CAVES` (`rockParts.ts`), Zuordnung in `courses/tatooine.ts`. Zwei Strecken teilen sich nie eine Höhle. Die Tests `caves` und `outcrops` halten den Lichtraum über der Piste (8,4 m) und den Abstand der Felsrippen frei.


`roof > 0` markiert das Dach. `tun` unterscheidet Standardtunnel (1), Unterwasserröhre (2), Höhle oder Stollen (3) und Unterführung (4). Zero-G ist eine eigene Streckeneigenschaft. Für Schale, Kamera und Kollision `tunnelProfile`, `tunnelArc`, `tunnelCeiling`, `TUNNEL_SHOULDER` und die zusätzliche Kammerbreite gemeinsam betrachten. [Physik an Portalen](physik-steuerung.md)

Eine Höhle ist ein zusammenhängender Dachlauf. `TrackDef.cave` überschreibt die Vorlage der Welt. Die Endwand einer abzweigenden Röhre muss dem Schnitt der beiden Öffnungen folgen. Die 45-m-Knickgrenze in `tryCaveBranch` gilt für Oovo IV und streckeneigene Höhlen, nicht pauschal rückwirkend für alle alten Welthöhlen. `LONG_FORK` hält die Ausgänge langer Tunnel von der nächsten Gabelung fern.

Auf Aquilaris sind Wasserhöhe, Ufer, Außenhülle und Deck aufeinander abzustimmen. Die Tiefseeröhre im Hufeisenriff-Sprint liegt auf der Hauptstrecke. Die Lagunenröhre ist eine wählbare Nebenstrecke. Auf Oovo IV muss die Halde das Bergwerk auch von außen schließen. Nicht mit einer frei schwebenden Deckplatte abdecken.

## Schluchten der Wüste (2KR)

Die drei Wüstenstrecken liegen in einem Plateau, der Schnitt steht in [canyon.ts](../../src/game/canyon.ts).

- **Charakter ändern:** `PLANS` nennt je Strecke ab einem Bruchteil der Runde die Art links und rechts: `S` Klamm, `G` Schlucht, `T` Terrassen, `V` Tal, `B` Kessel, `A` Startbereich, `D` Abgrund, `O` offenes Plateau. Maße dazu in `CUTS`, Gesteinsart in `style`.
- **Nach jeder Änderung der Form** `CANYON_REV` erhöhen, sonst zeigt der Browser das gespeicherte alte Gelände.
- **Platzsuche** immer über `field.roadClear`: Es meidet Wand und Hang von selbst. Orte aus `coursePlaces` halten die Wand auf Abstand.
- **Wandnetz** ([cliffFace.ts](../../src/game/cliffFace.ts)): Punkte liegen auf Unter- und Oberkante jeder Gesteinsbank, nicht im Raster. Feines Relief nur, wo die Reihen dicht genug stehen (`sharp`), sonst springt es von Reihe zu Reihe. Keine Nische tiefer als `bound`: Dahinter steigt das grobe Gelände an und sticht sonst durch. Gewicht messen: `tools/ci/cliffstat.ts`.
- **Gestein je Strecke:** `bed` Bankdicke, `joint` Pfeilerbreite, `relief` und `flute` Tiefe, `bench` Simse, `talus` Schutt. Wer `wallBack` oder den Schnitt ändert, erhöht `CANYON_REV`.
- **Licht der Schlucht:** `World.gorge` sagt, wie eng die Wände stehen, `room.ts` ersetzt entsprechend viel Himmel durch besonnten Fels.
- **Wände sind Optik.** Sie stehen hinter `wallL` / `wallR`. Prüfen mit `ONLY='canyons: the three' npm run check:unit`, dazu `forks:` und `story places`.
- **Wahrzeichen und Siedlungen** ergeben sich nur aus der Strecke (`hangers`, `landOf`), damit Test und Szenenverteilung sie kennen.
- **Neue Bauteile:** Funktion und Eintrag in `KIT` von [tatooine.py](../../tools/blender/tatooine.py), dann `blender -b -P tools/blender/tatooine.py -- src/assets/kits/tatooine.json --only <name>`. Vorhandene Teile bleiben erhalten. Nur eigene Formen und Namen.

## Eiswände (2R)

`glacial: true` im Plan einer Strecke ([cuts.ts](../../src/game/cuts.ts)) lässt die Wand wie Gletschereis brechen: Die Oberkante jedes Turms steht bis 4,6 m schräg, Mauerwerk, Simse und Hohlkehlen sinken auf 30 %, Klüfte laufen durch viele Lagen, zwei Scharen schräger Bruchflächen queren sie. `bed` bei 5 bis 6 m lassen: Es bestimmt, wie fein das Netz in der Höhe ist. Bei 13 m standen glatte Wellen statt Eis. Hallen und Lager der Kristallwelt verteilt [ilum.ts](../../src/game/courses/ilum.ts), ihre Formen stehen in [stille.py](../../tools/blender/stille.py).

## Offenes Land neben der Straße

- **Fluss und Lichtung** ([riverCourse.ts](../../src/game/riverCourse.ts)): Dort endet die Fahrt nicht am Straßenrand, sondern am anderen Ufer oder kurz vor dem Felsfuß. `Sample.shore` ist der Fluss, `Sample.glade` trockenes Land, `opened()` fragt beide.
- Der Plan der Schlucht ([cuts.ts](../../src/game/cuts.ts)) entscheidet: Tal, Becken, Terrassen sind offen, Schluchten und Abgründe nicht.
- Wer an einer Strecke mit Fluss etwas baut, trägt die Stelle in `LIVED` ein. Der Test `glades:` meldet Bauten in einer Lichtung.
- **Was gezeichnet ist, muss auch da sein.** Über offenes Land fliegen Racer, also darf dort kein Fels ohne Kollision stehen. Wer neben der Straße etwas formt, fragt `river.flown(x, z)`. Wände, Halden, lose Felsflächen und auslaufende Wandenden tun das ([cliffFace.ts](../../src/game/cliffFace.ts)). Nachmessen in der laufenden Welt mit `window.scanOpen()`, im Test mit `ONLY='glades: the rock that is drawn'`.
- **Die Grenze ist fest und sichtbar:** eine Felsreihe ([borderRocks.ts](../../src/game/borderRocks.ts)), an der man crasht. Kein unsichtbares Feld, keine Lenkhilfe (Entscheidung des Auftraggebers, Issue #39).
- **Häuser, Gestelle und Fahnen** (`River.sheds`) zerfallen beim Durchflug. Sieben Meter Gasse zur Straße, 4,5 m zum Fels. In den 720 m vor einer Gabelung steht keins (`CALM`): Ein Gegner reagiert schon auf ein Hindernis weit neben der Straße und kommt dann schief in die Abzweigung.
- Unter der Fahrbahn darf sich das Gelände nie nach der Kante richten: In geneigten Kurven kommt es sonst in der Mitte heraus.
- **Blicklinie:** Im Gebirge und im Dschungel steigt der Boden bis 20 m neben der Straße höchstens 0,6 m über die Kante, dahinter 11 cm je Meter. Sonst verschwinden Bauten hinter Wellen.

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

## Landmarken

[ambience.ts](../../src/game/ambience.ts) verteilt weltbezogene Gruppen. Ihre Freiflächen gelten für die gesamte Gruppe, nicht bloß ihren Mittelpunkt. Starttor, Flugverkehr und Streckendekor gehören in die vorhandenen Baugruppen. LOD-Wechsel dürfen weder Kollision noch Fahrspur verändern. Die Kurvenleittafel kündigt einen Richtungswechsel an, Pfeiltafeln und Flutlicht eine Abzweigung.

Auf Oovo IV sind [Gefängnisblöcke](../../src/game/detention.ts), [Wachtürme](../../src/game/prison.ts) und [Mondanlagen](../../src/game/lunarWorks.ts) getrennte Systeme. Block 07 und Block 12 liegen in fest gewählten Streckenabschnitten. Bei Layoutänderungen die Lage erneut bestimmen. Abweichende Blickrichtungen, Außenansicht und Einführungsflug einbeziehen.

## Gelände und Erosion

[terrainErosion.ts](../../src/game/terrainErosion.ts) formt Berge und Täler, [terrain.ts](../../src/game/terrain.ts) hängt sie an das offene Land (26.12.2026, Schritt 2A).

1. **Sperrzone nicht verkleinern.** `erosionOf` hält Fahrbahn, Wände, Seen und Schluchten frei. Der Test „erosion: the road …“ prüft alle 17 Strecken auf 2 cm.
2. **Form einer Welt** nur über ihren Eintrag in `EROSION` ändern: Höhe, Schnitttiefe, Hangwinkel, Gesteinsschichten, Art der Hebung. Zwei Welten dürfen nicht gleich aussehen, auch das prüft ein Test.
3. **Bei jeder Änderung am Verfahren `EROSION_REV` erhöhen.** Browser heben fertige Karten auf und zeigen sonst das alte Land.
4. Neue Objekte fragen weiter `heightAt`. Die Karten für Wasser, Ablagerung und freien Himmel stehen in `field.erosion` und sind für Streu und Bewuchs gedacht.
5. Reliefkarte ohne Browser: Höhenfeld in Node abtasten und als Schummerung ausgeben, dauert 3 s je Strecke.

## Wüstenboden und Wandfuß

Seit 28.12.2026, gilt für die drei Strecken auf Tatooine.

- **Flugsand** ([desertFloor.ts](../../src/game/render/desertFloor.ts)) liest nur Weltkoordinaten. Nie UV oder Streckenlänge hineinrechnen, sonst entsteht an der Pistenkante wieder eine Naht. Die Farbe kommt aus `COURSE_TONES[<Strecke>].sand`; ohne Eintrag bleibt der Sand aus.
- **Sandkeile** ([wallDrifts.ts](../../src/game/wallDrifts.ts)) sind reine Optik und reichen höchstens `REACH_IN` über den Pistenrand. Im Splat bedeutet ein negativer erster Wert „hier immer Sand“.
- **Steile Flächen** im Geländematerial immer aus den senkrechten Ebenen abtasten (`face` in `terrainMaterial.ts`), nie aus `wp.xz`: Das zieht jede Textur zu Streifen.
- **Bauteile, die auf Breite gestreckt werden** (`buildSoffit`), nur aus geraden Flächen bauen.

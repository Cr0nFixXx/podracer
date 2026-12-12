# 2026-12-05 – „Next-Gen"-Grafik und Umbau der beiden Oovo-IV-Strecken

Zweig: **`nextgen-g`** (Vorgabe des Nutzers: „arbeite ausschließlich in der branch `nextgen-g`", ein Commit je fertigem Feature). Nichts gepusht.

## Auftrag (wörtlich)
> arbeite ausschließlich in der branch `nextgen-g`!
> commite nach jedem abgeschlossenem feature.
> ---
> verbessere und optimiere weiter die grafik enorm in richtung "next-gen":
> * mehr und feinere details und effekte.
> * besserer rauch/staub
> * bessere shader
> * bessere reflektionen/spiegelungen
> * bessere, volumetrische sunrays/sonnenschatten
> * dynamischer sand und echtes fluides wasser (aktuell nur textur), welches wellen wirft und auf die pods reagiert
> * mehr und feinerer schnee
> ---
> außerdem überarbeite die kompletten beiden strecken der welt "Oovo IV" so, dass sie mehr dem Original entsprechen:
> * komplexer, weitläufiger
> * längere verzweigte alternativ wege/abkürzungen, auch über mehrere ebenen
> * mehr atmosphere, mehr beklemmung, mehr star wars
> * feiner aufwirbelnder mondstaub

## Entscheidungen (ohne Rückfrage getroffen – der Auftrag lief am Stück)
- **Teure Effekte hängen an den vorhandenen Reglern:** Shader-Details (0–2), Volumetrie (0–3 – die Sonnenstrahlen sind eine vierte Stufe des vorhandenen Reglers), Partikel, Spiegelungen (SSR). **Ein Regler ist neu: „Dynamischer Boden und Wasser"** (Aus / Ein / Fein, Abschnitte 4 und 5) – was dahinter steckt, kostet CPU-Zeit je Bild und hat an keinem vorhandenen Regler einen Platz. „Ultra" zielt auf den Gaming-PC (i9 + RTX 4090); „Niedrig" und „Mittel" bekommen nichts, was sie langsamer macht.
- **Keine dynamische Spiegel-Sonde, kein Planarspiegel** für Wasser: beides zeichnet die Szene ein zweites Mal und greift in die Kaskaden-Schatten von „Ultra" ein – auf dem Laptop nicht prüfbar. Spiegelungen bleiben SSR (schärfer, s. u.) plus Himmels-PMREM. Steht als Möglichkeit in `TODO.md`.
- **Oovo IV „mehr wie das Original":** eigene Entwürfe im verlangten Geist (verzweigt, mehrstöckig, eng, industriell) – keine Nachbildung der Streckenführung oder der Bauten eines bestehenden Spiels.

## Was gemacht wurde

### 1 – Shader und Spiegelungen
- **Glitzer-Körner** (`terrainMaterial.ts → glintGrains`): loser und kristalliner Boden – Sand, Dünen, Strand, Schnee, Pulverschnee, Eis, Asche, Mondstaub, Kristall – trägt verstreute Spiegelkörner (26 je Meter, jede sechste Zelle), jedes anders gekippt. Ein Korn blitzt, wenn es die Sonne in die Kamera wirft: echtes Glanzlicht, liegt also im Schatten, wo der Boden im Schatten liegt, und wandert mit der Kamera. Menge je Untergrund `SurfaceDef.tex.glint`, Land neben der Piste `TERRAIN_GLINT`, Schnee auf der gebauten Piste der Eiswelt `glintOn: 'snow'`. Endet bei 30 m (dahinter kleiner als ein Pixel).
- **Spiegelungen (SSR)** ab Shader-Details 1: `binaryRefine` – ein Strahl, der zwischen zwei Schritten hinter einer Fläche verschwindet, zählt als Treffer und wird auf die Fläche eingegrenzt. Dünnes (Leitplanken, Pylone, Pods) spiegelt ohne Lücken, Kanten sind scharf statt gestuft. „Ultra" (Shader-Details 2) marschiert zusätzlich mit `quality` 0,34 statt 0,22.
- **Werkzeug:** der Shot-Server (`tools/harness/shot-server.mjs`, Port 5174) liefert jetzt auch die Harness-Seiten aus – der Vite-Dev-Server stirbt an dem 19-MB-Bündel. Rezept: `docs/regeln/tests.md` → „Harness in the in-app browser".

**Geprüft:** `npm run check` grün · Bild im eingebauten Browser, echtes WebGPU (Intel UHD 620): Dünenpass, Sonde tief über den Dünen mit 22° Blickwinkel – verstreute helle Körner im Nahfeld, zur Ferne auslaufend; Aquilaris im Regen – nasse Piste spiegelt das Startportal, keine Fehler in der Konsole.
**Nicht geprüft:** Glitzern in Bewegung (nur Standbild) · Schnee, Eis, Mondstaub, Kristall im Bild (gleicher Shader, nur Dünen angesehen) · Bildrate.

### 2 – Rauch und Staub
- **Drei Arten, ein Partikel zu zeichnen** (`particles.ts`, letzter Wert von `Pool.spawn`): Scheibe wie bisher (Klumpen, Tropfen, Glühen) · **Schwade** – zwei Oktaven Rauschen fressen die Scheibe an, mit dem Alter stärker, jedes Partikel anders gedreht; im weichen Pool wie eine Kugel von der Sonne schattiert (nie heller als die eigene Farbe) · **Strich** – Funken werden entlang ihrer Bahn über den Bildschirm gezogen (≈ 1/36 s Belichtung).
- **Staubfahne der Pods** in drei Schichten: Schwaden wie bisher, dazu feine Körner auf kurzen Wurfbahnen und ein dünner Schleier, der drei Sekunden in der Luft stehen bleibt. **Gischt:** einzelne Tropfen im Nebel. **Rauch** beschädigter Triebwerke: jede zweite Wolke hinterlässt eine größere, langsame Schwade (ein Band statt einer Perlenkette). **Explosion:** ausgefranster Feuerball, Rauchsäule über dem Wrack (vier Sekunden), brennende Fetzen auf langen Bögen.
- **Weiche Kanten** ab Shader-Details 1 und Partikelmenge 1 („Hoch", „Ultra"): wo ein Partikel in Boden, Wand oder Pod schneidet, blendet es über 0,2–2 m aus statt in einer Linie zu enden – eine gemeinsame Kopie der Szenentiefe je Bild.
- **Größen-Deckel:** bisher höchstens 7 % der Bildhöhe in jeder Entfernung – jede Schwade weiter weg war derselbe kleine Ball. Nah an der Kamera bleibt er (Schutz vor bildfüllendem Overdraw), ab 10 m öffnet er auf 10 %, auf „Ultra" auf 15 %.
- **Pools:** bis Partikelmenge 1 wie bisher; „Ultra" (Menge 1,5): 5200 weiche + 4200 glühende statt 2200 + 3200.
- **Shader-Details 0 („Niedrig")** zeichnet und erzeugt genau das Bisherige.
- **Werkzeug:** Harness-Abfrage `sd=0|1|2` (Shader-Details) für Vorher/Nachher-Bilder.

**Geprüft:** `npm run check` grün · Bilder im eingebauten Browser: Boonta, Verfolgerkamera und Seitenkamera – vorher (`sd=0`) zwei blasse Streifen, nachher unregelmäßige, schattierte Wolken mit Körnern; Rammen – Funken als dünne Striche; Explosion in drei Zeitschritten; Eiswelt mit „Ultra" (Kaskaden-Schatten, SSR, AO, weiche Kanten) – Schneefahne, keine Konsolenfehler; dasselbe unter WebGL2 (`&webgl`) – Tiefenkopie läuft, gleiches Bild.
**Nicht geprüft:** Bildrate (Deckel und Pools kosten Füllrate – auf dem Laptop nicht messbar) · der stehende Schleier aus Sicht eines Verfolgers in einem ganzen Feld (nur zwei Gegner im Bild) · Gischt-Tropfen und Sturm-Schwaden im Bild.

### 3 – Volumetrische Sonnenstrahlen und Sonnenschatten
- **Was es ist** (`sunShafts.ts`): ein Durchgang in halber Auflösung läuft jeden Sehstrahl durch die Schattenkarte der Sonne (eine Karte oder die zwei Kaskaden von „Ultra"; 20 Proben je Strahl, 32 auf „Ultra") und merkt sich, welcher Anteil der Luft davor in der Sonne liegt – auch wenn die Sonne nicht im Bild steht (das können die Bildschirm-Strahlen von bisher nicht; sie bleiben daneben bestehen). Nahe Luft zählt mehr (e^(−t / 110 m)), die Proben stehen dort dichter.
- **Was man sieht** – es hängt am Bild als Ganzem:
  - Bild im Schatten mit einer Öffnung (Tunnel, Höhle, Halle): besonnte Luft leuchtet in Sonnenfarbe – Lichtschleier im Tunnelausgang, Licht, das in den Tunnel fällt.
  - Bild halb im Schatten (Schlucht in der Dämmerung, Wald am Morgen): besonnte Luft leuchtet vor dunklen Flächen – warmes Licht vor fernen Felswänden, leuchtender Nebel zwischen den Bäumen.
  - Bild im Licht: Luft im Schatten dunkelt ab, was dahinter liegt (Schattenkeile hinter Felsen und Bögen) – bewusst schwach.
  - Offenes Gelände und geschlossener Tunnel: unverändert. Himmel und Fernlandschaft bekommen nie Licht.
- **Regler:** vierte Stufe „Voll + Sonnenstrahlen" des Volumetrie-Reglers, Standard nur auf „Ultra" (ein gespeichertes „Ultra"-Profil bekommt die Stufe einmal: `GFX_REV` 3). Braucht eingeschaltete Schatten, lässt sich im Rennen umschalten. Die Stärke folgt Sonne und Wetter: klarer Tag 0,8 · Nebel und Staub bis 1,4 · Mond 0,15 · Gewitter ≈ 0.
- **Verworfen, alles am selben Tag gemessen:** Licht für alle besonnte Luft · Licht gemessen an der Umgebung des Strahls · Licht in jedem Bild, das nicht überwiegend hell ist – jedes legte einen Schleier über Himmel und Landschaft, sobald die Kamera im Schatten eines Felsens stand (10–85 von 255 heller: ausgewaschen). Nur Abdunkeln und die reine Differenz zur Umgebung: nichts zu sehen. Ein Fehler unterwegs: der Wert „Bild als Ganzes" kam aus der kleinsten Mip-Stufe – bei krummen Bildgrößen ist das nur die Bildmitte (Regel in `docs/regeln/grafik.md`).
- **Werkzeug:** Harness-Abfragen `vol=3` und `shaftdbg`; der Unterschied „an / aus" wird als Zahlenraster gemessen statt mit dem Auge geschätzt (Rezept in `docs/regeln/tests.md`) – so fiel auf, dass die erste Fassung mit 10 von 255 im Rennen unsichtbar gewesen wäre.

**Geprüft** (eingebauter Browser, echtes WebGPU auf Intel UHD 620; Zahl = Unterschied „Strahlen an / aus" als Mittel über Bildblöcke, 0…255):

| Szene | Ergebnis |
|---|---|
| Boonta, Tunnelausgang von innen, Tag, „Ultra" (Kaskaden) | Schleier nur in der Öffnung, bis +51; sonst 0 |
| dasselbe mit einer Schattenkarte (`vol=3`) | Lichtkeil in der Öffnung, bis +36 |
| dasselbe unter WebGL2, nach Umschalten im Lauf (Volumetrie 3 → 0 → 3, Schatten aus und an) | bis +47, keine Konsolenfehler |
| Boonta, Kamera im Schatten eines Felsens, sonniges Gelände | kein Licht; −1 … −11 (Schattenkeil) |
| Boonta, offenes Gelände (drei Ansichten) | 0 … −3 |
| Boonta, Dämmerung, Tunnel | Öffnung +15, Luft im Tunnel bis +28 |
| Boonta, Dämmerung, Schlucht (drei Ansichten) | warmes Licht vor fernem Fels und Bogen +10 … +57, Himmel unverändert |
| Dschungel, Morgen, Nebelwetter (drei Ansichten) | leuchtender Nebel im Wald bis +57; vor einem Tunnelportal mit +66 zu dicht → Stärke für „halb im Schatten" auf 60 % gesenkt |

- `npm run check` grün (193 Unit-Prüfungen, darunter die neue für Stufe 3 und die einmalige Anhebung).
- Nach dem Laden wird durch die Strahlen keine Pipeline nachkompiliert: 128 statt 126 Pipelines beim Laden, danach in Verfolgerkamera und 3,4 s Rennen 0 neue – mit und ohne Strahlen. (Die Sonde im Tunnel kompiliert in beiden Fällen 6 nach; steht in `TODO.md`.)

**Nicht geprüft:** Bildrate (halbe Auflösung × 32 Schattenproben, dazu 16 Proben je Pixel beim Einrechnen – nur auf „Ultra") · die Strahlen in Bewegung (Flimmern des Rauschens, An- und Abschwellen beim Ein- und Ausfahren in Schatten – gemessen wurden Standbilder) · Dschungel nach der Abschwächung · Nacht, Schnee- und Staubwetter · andere Strecken als Boonta und Dschungel.

### 4 – Dynamischer Sand
- **Was es ist:** loser Boden bekommt ein Relief, das auf die Pods reagiert – zusätzlich zu den flachen Fahrspuren vom 2026-11-23, die in der Ferne weiter gelten.
  - **Furchen** (`sandField.ts`, rein; `sandDeck.ts`): unter jeder Triebwerksbank drückt sich eine Mulde in den Boden (0,16 m tief, flache Sohle) und wirft links und rechts einen Wall auf (0,07 m). Die Sonne beleuchtet die eine Flanke und beschattet die andere; in der Mulde ist die Riffelung des Sandes glattgestrichen. Ein zweiter Pod auf derselben Linie gräbt nicht tiefer, ein Wall füllt keine Mulde, eine neue Mulde schneidet durch einen alten Wall.
  - **Wind:** im Sand (auch Dünen, Strand, Asche) verweht das Relief – die Wälle sind nach etwa 17 s weg, die Mulde nach 40 s (so lange lebt auch die flache Spur). Im Mondstaub bleibt alles das ganze Rennen.
  - **Sandschleier** (`driftVeil` in `terrainMaterial.ts`): der Wind treibt weiche, helle Schleier aus Körnern über Sand, Dünen, Asche und Strand und über den Wüstenboden neben der Strecke – zwei Lagen mit verschiedenem Tempo, in Böen dichter, stärker bei Wind und Sturm, unter einem Dach nur ein Fünftel.
- **Wie es gebaut ist:** ein quadratisches Fenster von 128 m (512 × 512 Zellen zu 0,25 m; auf Stufe „Ein" 256 × 256 zu 0,5 m) wandert in 8-m-Schritten mit der Kamera, die Mitte 34 m voraus. Die Zellen sind ringförmig adressiert (Weltzelle mod n): beim Wandern wird nichts kopiert, und die Textur (ein Byte je Zelle, Wiederholung) wird ohne Ursprung an `Welt-xz / Fenstergröße` gelesen. Was neu ins Fenster kommt, ist eben und bekommt die Spuren zurück, die der Spuren-Ring noch hält – so tief, wie der Wind sie gelassen hat. Die Materialien der losen Untergründe lesen die Textur dreimal (Höhe und Steigung): **keine neue Geometrie, kein neuer Draw-Call, keine neue Pipeline.** Das Relief blendet 55–95 m vor der Kamera aus.
- **Regler:** neu „Dynamischer Boden (Sand, Mondstaub)" – Aus / Ein / Fein. Standard „Fein" auf „Ultra", „Aus" auf allen anderen Voreinstellungen: die Vorgabe „niedrigere Stufen werden nicht langsamer" ist streng gelesen, das Feld kostet CPU-Zeit und einen Textur-Upload je Bild. Wirkt ab dem nächsten Rennen. Ein gespeichertes Profil ohne den Wert bekommt den seiner Voreinstellung.
- **Verworfen:** (1) Schleier aus dem Grat-Kanal des Rauschens, zwölf zu eins in Windrichtung gestreckt – sah aus wie weiße Pinselstriche zum Fluchtpunkt; jetzt zwei weiche Wolken-Kanäle (≈ 5 : 1), die Schwellen aus der gemessenen Verteilung des Rauschens. (2) Relief nur als gekippte Normale – die Sandriffel liefen durch die Furche weiter, sie las sich als Schatten auf dem Boden; jetzt wischt die Mulde das Bild des Bodens aus (`SAND_PRESS`), dazu Tiefe 0,14 → 0,16 m und Wall 0,06 → 0,07 m.
- **Werkzeug:** Harness-Abfragen `sim=` und `rs=1` (volle Auflösung), `window.__drift`; eine Lupe über dem Spielbild statt Zoom im Screenshot (Rezepte in `docs/regeln/tests.md`).

**Geprüft** (eingebauter Browser, echtes WebGPU auf Intel UHD 620; echte Spielschleife, 1,6 s Rennen mit drei Pods):

| Was | Ergebnis |
|---|---|
| Boonta, Sand, „Ultra" | 28 000–38 000 Zellen mit Relief, tiefste −0,16 m, höchste +0,07 m; Furchen als glatte Rinnen mit Wällen in der Verfolger-Ansicht und in der Nahaufnahme; Schleier als weiche Fahnen (Stärke 0,80 im Wetter der Strecke) |
| dasselbe unter WebGL2 | gleiches Bild, keine Konsolenfehler |
| Oovo IV, Mondstaub | Furchen als glatte dunkle Rinnen |
| Wind im Spiel (Boonta) | tiefste Stelle −0,160 → −0,120 (nach 10 s) → −0,079 (20 s, Wälle weg) → eben, das Feld ruht (41 s) |
| Stufe „Ein" (0,5-m-Zellen) auf „Hoch" | funktioniert; 117 Pipelines vor und nach 1,6 s Rennen (0 neue), keine Konsolenfehler |
| CPU-Zeit auf dem Laptop: „Fein", drei Pods auf Sand, 96 Bilder | Fenster nachführen 0,18 ms (2,3 ms im Bild mit einem Fensterschritt) · Stempeln 0,16 ms · Wind 0,38 ms – zusammen ≈ 0,7 ms je Bild |
| Textur-Upload | 262 KB („Fein") oder 65 KB („Ein") je Bild, solange sich das Feld ändert |

- `npm run check` grün: 200 Unit-Prüfungen (sieben neue: `sand: …` × 5, die Übergabe der überflogenen Strecke je Triebwerksbank, die Voreinstellungen), Pod-Audit, alle 13 Strecken. Die Zeilen von Oovo IV (8,97 km · 13 Kurven · 1 Abkürzung · 1 Höhlenast · 1 Kreuzung) und Henker-Sprint (Ø 122 m/s) sind unverändert – der Ausgangswert für den Umbau.

**Nicht geprüft:** Bildrate · Furchen und Schleier in Bewegung (gesehen wurden Standbilder) · Sturm- und Staubwetter · Dünen, Asche, Strand und die übrigen Sandstrecken · ein volles Feld von elf Pods · was der Upload und die 3 + 4 zusätzlichen Textur-Zugriffe auf der GPU kosten · „Ultra" am Gaming-PC.

### 5 – Fluides Wasser
Auftrag: „echtes fluides wasser (aktuell nur textur), welches wellen wirft und auf die pods reagiert".
- **Was es ist:** Wasser war zwei verschobene Normal-Texturen auf einer ebenen Fläche. Jetzt bewegt sich dreierlei wirklich:
  - **Dünung** (`swellWaves` in `terrainMaterial.ts`): sechs Wellen von 4,6 bis 41 m Länge laufen mit dem Wind, lange schneller als kurze. Höhe und Neigung kommen aus der Formel – die Fläche wird danach beleuchtet und spiegelt danach den Himmel. Die Höhe folgt dem Wind (`SWELL.amp` 0,6 … 1,1, je Bild aus `Game`); der Spiegelsee bekommt 12 % davon, der Methansee 60 %.
  - **Kielwasser** (`waterField.ts`, rein; `waterDeck.ts`): ein Feld aus Wellenhöhen im selben 128-m-Kamerafenster wie der Sand (256 × 0,5 m). Jeder Pod, der tief über einer Flüssigkeit fliegt, drückt unter jeder Triebwerksbank eine Mulde (0,3 m) und wirft links und rechts eine Bugwelle auf (0,13 m). Lässt der Druck nach, schwingt das Wasser zurück und schickt Wellenzüge zur Seite; sie laufen mit höchstens 6 m/s und sind nach wenigen Sekunden verlaufen. Wo Wellen sich aufschaukeln, brechen sie und lassen Schaum zurück.
  - **Schaum:** zwei Streifen aus Flocken hinter den Triebwerken, in der Farbe der Flüssigkeit. Er reißt auf, während er dünner wird, und ist nach 2,3 s weg.
  - **Stufe „Fein":** die Wasserfläche selbst hebt und senkt sich mit Dünung und Kielwasser. Dafür bekommen Seen ein feines Netz (57 Spalten, eine Reihe je Streckenpunkt, Zellen ≤ 1,6 m bis 12 m neben der Strecke). Auf Aquilaris ist das Meer selbst der See: dort liegt ein feines Band über der Meeresfläche, 46 m beiderseits der Strecke.
- **Gilt für:** See (Aquilaris), Sumpf (Dschungelfluss, Methan-Derby), Methansee (Methan-Derby), Spiegelsee (Kristallschlucht). **Nicht für Lava** – sie spritzt nicht und bleibt, wie sie war.
- **Regler:** derselbe wie beim Sand; er heißt jetzt „Dynamischer Boden und Wasser" (Aus / Ein / Fein; „Fein" auf „Ultra", sonst „Aus"). „Ein" = Dünung, Kielwasser und Schaum auf der vorhandenen Fläche; „Fein" = dazu die bewegte Fläche.
- **Nur Optik:** die Physik kennt das Wasser nicht, eine Welle hebt keinen Pod an. Gischt-Partikel und Tropfen auf der Linse gab es schon; sie bleiben.
- **Verworfen oder unterwegs geändert:**
  1. Reine Wellengleichung: ein Kielwasser war EINE Rinne, die zur Seite weglief, dahinter glattes Wasser. Mit einer Rückstellkraft (`WAVE_RING`) schwingt das gedrückte Wasser nach – erst das gibt Wellenzüge.
  2. Feld mit 0,25-m-Zellen für „Fein": 4,4 ms je Schritt (Node, zwei Kielwasser). Beide Stufen rechnen jetzt mit 0,5 m (1,1 ms); „Fein" unterscheidet sich durch die bewegte Fläche.
  3. Erster Schaum: gleichmäßig über die Breite eingespeist, linear zerfallend – zwei deckend weiße Bänder, 10 m breit und 400 m lang, hinter jedem Pod. Jetzt schmaler Kern, jede Zelle mit eigenem Anteil (Flocken), schneller Zerfall mit langsamem Ende, im Material von einem feinen Rauschen schattiert.
  4. Wellenhöhe: zuerst 0,2 m Mulde und 0,09 m Bugwelle – unter einem Pod, der 2,85 m hoch schwebt, zu wenig. Jetzt 0,3 und 0,13 m.
  5. Kreisende Pods schaukelten das Wasser auf 0,38 m auf (bei 0,2 m Mulde). Jetzt brechen Wellen über 0,36 m.
  6. Dynamische Spiegel-Sonde oder Planarspiegel: nicht gebaut (zeichnet die Szene ein zweites Mal; steht in `TODO.md`).

**Geprüft:**

| Was | Ergebnis |
|---|---|
| Unit-Prüfungen `water: …` (neun) | Mulde, Bugwelle und Schaum einer Triebwerksbank · gehalten statt gepumpt (zweimal drücken ändert nichts) · Ringe laufen nicht schneller als 6 m/s, ein Kielwasser schickt Wellenzüge · ein See ist nach 20 s wieder glatt und das Feld ruht · gleiche Welle bei 30, 60 und 144 Bildern je Sekunde · kreisende Pods schaukeln nichts auf · das Fenster folgt der Kamera in 8-m-Schritten, keine Welle kommt von der anderen Seite herein · Schaum ist nach `FOAM_LIFE` weg · wer drückt: tief fliegende Pods über Flüssigkeit, nicht über Straße, nicht als Wrack |
| Aquilaris, „Ultra", WebGPU, 1,6 s Flug mit zwei Gegnern | Feld aktiv: 13 724 Zellen in Bewegung, −0,297 … +0,318 m, 6 858 Zellen mit Schaum. Im Bild: Mulde und Bugwelle unter dem Pod, zwei Schaumstreifen aus Flocken, das Kielwasser von der Seite mit Glanzlichtern, die Dünung als Relief; keine Naht zwischen feinem Band und Meeresfläche zu sehen |
| Sumpf (Dschungelfluss), Methansee (Methan-Derby), Spiegelsee (Kristallschlucht) | je ein Bild: Kielwasser und Schaum in der Farbe der Flüssigkeit; im Spiegelsee verzerrt das Kielwasser die Spiegelung |
| WebGL2 (`&webgl`), Aquilaris | gleiches Bild |
| Stufe „Ein" (`sim=1`), Aquilaris | keine feinen Flächen (0 Netze), Kielwasser und Schaum auf der Meeresfläche |
| Konsole | keine Fehler in allen Läufen |
| Rechenzeit des Feldes (Browser, Entwicklungs-Laptop) | 1,6 ms je Bild mit drei Kielwassern · 2,0 ms, wenn das ganze Fenster in Bewegung ist (65 536 Zellen) · nichts über Land und auf ruhigem Wasser (das Feld ruht) |
| Feine Flächen, Aquilaris, „Fein" | 2 Netze, 242 144 Dreiecke |
| Textur-Upload | 131 KB je Bild, solange sich das Feld ändert |

- `npm run check` grün: 209 Unit-Prüfungen (neun neue), Pod-Audit, alle 13 Strecken; die Zeilen von Oovo IV und Henker-Sprint sind unverändert.

**Nicht geprüft:** Bildrate · Wellen und Schaum in Bewegung (gesehen wurden Standbilder) · „Ultra" am Gaming-PC · ein volles Feld von elf Pods · Regen und Sturm (höhere Dünung) · die Cockpit-Kamera · ob beim ersten Flug über einen See Pipelines nachkompiliert werden · der zweite See von Aquilaris und der Sumpf von Methan-Derby. **Aufgefallen, nicht verändert:** auf Aquilaris ist das Meer rechts der Strecke aus manchen Blickwinkeln flächig hell (der bedeckte Himmel im Spiegel) – mit ausgeschaltetem Regler sieht es genauso aus.

### 6 – Mehr und feinerer Schnee
Auftrag: „mehr und feinerer schnee".
- **Schneefall** (`particles.ts → initAmbient`, Zweig `snow`): vorher bis zu 4200 gleich große, weiche Scheiben von 27 cm (bei Wind 40 cm), alle gleich schnell. Jetzt:
  - **mehr:** viermal so viele Flocken auf „Hoch" und „Ultra", doppelt so viele auf „Mittel", „Niedrig" unverändert (`snowFlakes`, höchstens 16 000). Im Standardwetter der Eiswelt: 15 600 auf „Ultra", 10 400 auf „Hoch" (vorher 3 900 und 2 600).
  - **feiner:** jede Flocke hat ihre eigene Breite zwischen 4 und 17 cm; die meisten sind klein (die mittlere 7 cm). Trotz der größeren Zahl bedecken sie weniger Bildfläche als vorher.
  - **zwei Tiefen:** 55 % der Flocken fallen in einem Kasten von 44 m um die Kamera (feiner Schnee direkt vor der Nase), der Rest füllt die Ferne. Ferne Flocken werden nie kleiner als etwa zwei Pixel, dafür blasser – die Ferne füllt sich mit feinen Tupfern.
  - **Bewegung:** eigene Fallgeschwindigkeit und eigenes Flattern je Flocke; dazu wirbelt die Luft selbst (benachbarte Flocken werden gemeinsam getragen, bei Wind weiter). Quer zur Blickrichtung wird eine Flocke zum kurzen Strich (höchstens 4,5 × ihre Breite): bei 110 m/s fliegt der Schnee sichtbar auf einen zu, ohne wie Regen auszusehen. Flocken taumeln – ihre Helligkeit schwankt leicht.
  - **Sichtbarkeit:** weiße Flocken vor weißem Schnee und hellem Himmel sieht man nicht. Jede Flocke hat einen eigenen Ton zwischen schattigem Blaugrau und Weiß; nachts werden sie mit der Szene dunkler.
- **Schneefegen** (Regler „Dynamischer Boden und Wasser", wie die Sandschleier): der Wind treibt Schleier aus Schnee über Schnee, Pulverschnee, Eis, Eissee, das Gelände der Eiswelt und die 3D-Schneedecke (nicht im Graben). Über blankem Eis ist der Schleier weiß – dort fällt er am stärksten auf.
- **Aufgewirbelter Schnee** (ab Shader-Details „Mittel"): hinter jedem Pod über Schnee stieben Eiskristalle auf (kleine Tupfer, halb schattig, halb weiß, die langsam sinken), und ein dünner Pulverschleier bleibt drei Sekunden über der Bahn stehen. Beim Pflügen durch Pulverschnee sprüht über der Bugwelle ein feiner Schauer aus Kristallen.
- **Was der erste Versuch falsch machte:** Flocken von 2–10 cm waren unsichtbar. Ein Punkt der Breite w ist in der Entfernung d nur `w · halbe Bildhöhe / d` Pixel breit – 4 cm in 12 m sind 1,6 Pixel, mit weichem Rand und in Weiß auf Weiß nichts. Erst größere Flocken, eine Mindestgröße in Pixeln und der eigene Ton je Flocke machten den Schneefall sichtbar.

**Geprüft:**

| Was | Ergebnis |
|---|---|
| Unit-Prüfungen `finer snow: …` (zwei) | „Niedrig" behält seine Flockenzahl, „Mittel" × 2, „Hoch" und „Ultra" × 4, Regen / Staub / Glut unverändert; die größte Flocke ist schmaler als die alte, die mittlere höchstens ein Viertel davon; alle Flocken zusammen bedecken weniger Fläche als vorher · Schleier auf Schnee, Pulverschnee, Eis und Eissee, über Eis in Weiß; Sand unverändert |
| Frostspalt-Ring, „Ultra", WebGPU, Standardwetter (Schnee 0,6) | 15 600 Flocken. Im Flug feine graue Striche vor Himmel und Schnee, stehend Tupfer verschiedener Größe; Schneefegen als weiße Schlieren über dem Eis und als weiche helle Bänder über der Schneestrecke; Schneestaub hinter dem Pod |
| Pulverschneefeld (Flug bis Streckenpunkt 3450) | Graben, Bugwelle, Kristalle über der Bugwelle |
| WebGL2 (`&webgl`) | gleiches Bild, Konsole ohne Fehler |
| „Hoch" (`fx=1`) | 10 400 Flocken, kein Schneefegen (der Regler steht dort auf „Aus") |

- `npm run check` grün: 211 Unit-Prüfungen (zwei neue), Pod-Audit, alle 13 Strecken; die Zeilen von Oovo IV und Henker-Sprint sind unverändert.

**Nicht geprüft:** Bildrate · Schneefall und Schneefegen in Bewegung (gesehen wurden Standbilder) · Nacht (ob die Flocken dunkel genug sind) · voller Schneesturm und klares Wetter · Heulerschlucht-Sprint · „Niedrig" und „Mittel" im Bild · „Ultra" am Gaming-PC.

### 7 – Oovo IV: beide Strecken neu gebaut
Auftrag: „überarbeite die kompletten beiden strecken der welt "Oovo IV" so, dass sie mehr dem Original entsprechen: komplexer, weitläufiger · längere verzweigte alternativ wege/abkürzungen, auch über mehrere ebenen".

**Entscheidung:** beide Strecken sind eigene Entwürfe im verlangten Geist – verzweigt, mehrstöckig, eng, industriell. Streckenführung, Bauten und Namen eines bestehenden Spiels sind nicht nachgebildet (steht auch oben unter „Entscheidungen" und in `docs/regeln/strecken.md` → Worlds).

- **Neuer Baustein: die Nebenstrecke** (`TrackDef.alts`, `AltDef { pts, kind, hw? }`; `trackBuilder.ts`, Block „Nebenstrecken"). Eine Abkürzung ist eine kurze Sehne, die der Builder selbst findet. Eine Nebenstrecke zeichnet der Entwerfer: sie verlässt die Hauptstrecke an einer Gabel, läuft 1,5–2,4 km auf eigener Ebene und mündet wieder ein. Zwei Arten:
  - **Hochbahn** (`'deck'`): Stahlfahrbahn auf Pfeilern. Sie darf andere Straßen überqueren – der Builder hebt sie, bis 30 m Luft dazwischen liegen (`ALT_SEP`), und die Straße darunter wird zur Unterführung.
  - **Stollen** (`'mine'`): überdachter Gang im Fels (21 m Fels über der Fahrbahn, `MINE_ROOF`), auf Mondstaub. Er darf nichts kreuzen.
  - Der Builder erzwingt: höchstens 12 % Steigung (`ALT_GRADE`) · Gabel und Mündung auf freier Hauptstrecke (keine Rampe, Lücke, Schwerelos-Röhre, Brücke, Unterführung und kein anderer Abzweig in der Nähe) · beides innerhalb einer Runde · mindestens 400 m Länge. Was nicht passt, lässt er weg und meldet es (`[track <id>] Nebenstrecke <k> left out: …`).
  - Hindernisse: eines je 450 m (mindestens zwei) – Kisten auf der Hochbahn, Felspfeiler im Stollen, abwechselnd links und rechts, nie in einer engen Kurve.
- **Oovo-IV-Gefängnis** (Rundkurs) – ein Kleeblatt: drei Schleifen, die sich um die Mitte dreimal auf zwei Ebenen kreuzen. Höhen jetzt −39 … +39 m; zwei Schwerelos-Röhren (1,18 km und 1,04 km).

  | | vorher | jetzt |
  |---|---|---|
  | Länge | 16,1 km | 17,3 km |
  | Kurven (Zählung der Sim) | 23 | 17 |
  | Kreuzungen (Viadukt über Unterführung) | 1 | 3 (39 m Höhenabstand) |
  | Tunnel | 3 | 4 (292–520 m) + Erzkaverne 746 m |
  | Abzweige | 1 Abkürzung | 1 Abkürzung · 1 Höhlenabzweig · 2 Nebenstrecken |

- **Henker-Sprint** – vom Orbitaldeck hinab in die Grube: eine Schleife, die ihre eigene Straße überquert (35 m darüber), dann bergab. Höhen jetzt −58 … +22 m; zwei Schwerelos-Röhren (1,03 km und 0,80 km), drei Abgrund-Sprünge.

  | | vorher | jetzt |
  |---|---|---|
  | Länge | 7,5 km | 11,5 km |
  | Kurven (Zählung der Sim) | 11 | 15 |
  | Kreuzungen | 0 | 1 |
  | Tunnel | 3 | 4 (280–474 m) + Erzkaverne 746 m |
  | Abzweige | 1 Abkürzung | 2 Nebenstrecken |

- **Die vier Nebenstrecken** (Längen aus `tools/ci/map.ts`, Gewinn aus `tools/ci/routes.ts` mit den Gegnern 0, 3 und 7 – ein Gegner von 900 m vor der Gabel bis zur Mündung, einmal über die Hauptstrecke, einmal über den Abzweig):

  | Nebenstrecke | Länge | ersetzt Hauptstrecke | steilste Stelle | engste Kurve | Gewinn |
  |---|---|---|---|---|---|
  | Rundkurs, Hochbahn „Kraterquerung" | 2364 m (2244 m auf Pfeilern) | 2966 m | 11 % | 47 m | 1,8 – 2,6 s |
  | Rundkurs, Stollen „Alter Stollen" | 1677 m (1430 m überdacht) | 2220 m | 5 % | 94 m | 2,0 – 3,4 s |
  | Sprint, Stollen | 1499 m (1186 m überdacht) | 1908 m | 11 % | 116 m | 2,0 – 2,5 s |
  | Sprint, Hochbahn | 2346 m (2226 m auf Pfeilern) | 2678 m | 12 % | 108 m | 4,4 – 5,0 s |

  Die Kraterquerung steigt von +17 auf +39 m, überquert die Hauptstrecke und fällt über zwei Kehren auf −39 m. Die Hochbahn des Sprints steigt von −11 auf +8 m, überquert die Hauptstrecke und fällt am Ende auf −58 m.
- **Kleine Abzweige des Rundkurses:** die Abkürzung (714 m statt 988 m, engste Kurve 55 m) bringt 0,0 – 0,6 s; der Höhlenabzweig der Erzkaverne (649 m statt 650 m) kostet 1,1 – 2,1 s, Gegner 7 nimmt ihn nicht. Beides steht in `TODO.md`.
- **Gegner** (`physics.ts → takesBranch`, die EINE Stelle für diese Entscheidung): Abkürzung und Höhlenabzweig nimmt ein Gegner aus Gewohnheit (`takeShortcut`, wie bisher). Über eine Nebenstrecke entscheidet er an jeder Gabel und in jeder Runde neu, der bessere Pilot öfter (20 % + 50 % × Können) – das Feld teilt sich, statt geschlossen einer Linie zu folgen. `ai.route` (Werkzeuge, Unit-Prüfungen) schickt einen Gegner auf genau einen Abzweig.
- **Bergwerk statt Stationsröhre** (`world.ts`, `CaveRock.mine`, Welt mit `terrain === 'prison'`): Stollen, Erzkaverne und Höhlenabzweig sind aus dem Fels des Mondes gehauen.
  - Innen: geschichteter Mondfels im gelben Licht von Natriumlampen, Stahlbögen alle 24 m, gelbe Leitstreifen, keine Tropfsteine.
  - Außen: eine **Halde** – ein rauer Felsrücken von Fuß zu Fuß (das Gelände des Mondes baut kein Massiv über Höhlen), Portale als Stahlrahmen im Fels.
  - Die Erzkaverne ist die Höhle der Hauptstrecke beider Strecken (`CAVES.oovo`); die Welt hatte vorher keine Höhle.
- **Karte und Minimap:** Nebenstrecken sind violett (Abkürzung bernstein, Höhlenabzweig cyan), die Streckenwahl nennt sie in der Legende.
- **Werkzeuge** (neu, Rezept in `docs/regeln/tests.md`):
  1. `tools/ci/map.ts` – Karte einer Strecke im Raster der Kontrollpunkte (`tools/harness/out/map.html`) und alle Längen, Steigungen und Kurvenradien der Abzweige auf der Konsole.
  2. `tools/ci/routes.ts` / `routeRun.ts` – lohnt sich ein Abzweig? Zeiten über Hauptstrecke und Abzweig, langsamste Stelle, Berührungen, `CRASHED` / `NEVER CAME OUT` / `DID NOT TAKE IT`.
  3. `tools/ci/sim.ts` druckt je Strecke `Nebenstrecken: gantry (path n) taken x ×, left at its end y ×` – wie oft das Feld jeden Abzweig nahm und an dessen Ende wieder herauskam.
- **Was unterwegs schiefging:**
  1. Ein eingefügter Kontrollpunkt verschob die Mittellinie von allem dahinter (die Mäander des Builders hängen an der Nummer des Segments) – die schon gezeichnete Hochbahn hatte danach eine Kurve von 11 m Radius. Regel: erst `pts` fertig, dann die Nebenstrecken.
  2. Gabel auf überhöhter Kurve: die Nebenstrecke trifft die Hauptstrecke an deren Kante, und die liegt in einer Schrägkurve Meter über oder unter der Mitte – ein Buckel oder eine 4-m-Senke in der Mündung. Gabeln liegen jetzt auf gerader, ebener Straße; der zweite Punkt liegt in Verlängerung der Mündung.
  3. Sprint: die vom Builder gefundene Abkürzung lief durch die Mündung des Stollens. Die Strecke hat keine Abkürzung mehr (`shortcuts: []`).
  4. Sprint: jeder Höhlenabzweig der Erzkaverne hatte einen Knick von 28 m Radius, der Gegner verweigerte ihn. `tryCaveBranch` verwirft auf Oovo IV Abzweige unter 45 m Radius – diese Kaverne hat keinen Abzweig.
  5. Die Hochbahn stand an ihrer Mündung in einer eigenen Grube: unter gebauter Fahrbahn liegt das Gelände des Mondes 28 m tiefer, unter natürlichem Boden 1,25 m. Die ersten und letzten 60 m einer Nebenstrecke tragen jetzt den Untergrund der Hauptstrecke.
  6. Dunkle Flecken an der Stollendecke: die Halde war doppelseitig und von innen zu sehen. Sie ist jetzt einseitig.
  7. Von außen lag der Höhlenabzweig als nackte, lampenhelle Röhre neben der Halde der Kaverne. Jede Röhre des Bergwerks hat jetzt ihre eigene Halde.
  8. Orange Flecken auf dem Haldenkamm und an Gabel und Mündung des Abzweigs: das raue Gewölbe ragte durch die Halde, und das Höhlenmaterial ist doppelseitig. Das Gewölbe bleibt jetzt 0,6 m unter dem Kamm (`crownMax`) und wird zweimal aus EINER Geometrie gezeichnet – innen beleuchtet (`mine.vault`), außen unbeleuchteter Mondfels (`mine.hull`). Regel in `docs/regeln/grafik.md`.

**Geprüft:**

| Was | Ergebnis |
|---|---|
| Unit-Prüfungen `alts: …` (acht neue) | beide Strecken bauen ihre Hochbahn und ihren Stollen, an beiden Enden offen und verknüpft · Steigung ≤ 12 %, keine Kurve unter 45 m · Hochbahn ≥ 30 m über jeder gekreuzten Straße (dort Unterführung), Stollen frei von jeder anderen Straße · Hochbahn = Brücke aus Fahrbahn, Stollen = Höhle unter 21 m Fels auf Mondstaub · Hindernisse (Zahl, Art, Seiten, keine enge Kurve) · ein Gegner auf jeder Nebenstrecke kommt ohne Unfall wieder heraus, 1–6 s schneller · `takesBranch` (Quote nach Können, je Abzweig und Runde, Abkürzung aus Gewohnheit, `ai.route`) · Erzkaverne auf beiden Strecken, kein Abzweig mit Knick |
| `npm run check` | grün: 220 Unit-Prüfungen, Pod-Audit, alle 13 Strecken. `oovo`: 0 Tote, 0 m in der Wand, kleinster Bodenabstand 0,68 m, 133 m/s im Mittel, langsamster Pod 122 m/s, 0 Teleports nach unten. `executioner`: 0 Tote, 0 m, 0,68 m, 133 m/s, 115 m/s, 0 Teleports |
| Die anderen 11 Strecken | unverändert gebaut: Hash aller Streckenpunkte, Hindernisse und Bauten gegen den Builder von `HEAD` gleich. Die Sim-Zeilen der fünf Strecken hinter `oovo` weichen in der Tabelle ab (ein gemeinsamer Zufallsstrom) – einzeln gegen `HEAD` gefahren sind alle fünf gleich |
| Lange Läufe (240 s) und andere Startwerte (`SEED` 42 und 777) | beide Strecken: 0 Tote, `ok`; langsamster Pod 108–121 m/s (der Sprint über 240 s zeigt 48 m/s im Mittel – das Feld ist im Ziel) |
| Nutzen die Gegner die Nebenstrecken? (volles Feld, 240 s) | Rundkurs: Hochbahn 12 × genommen, 8 × am Ende verlassen (vier waren bei Laufende noch darauf – nach 265 s: 12 × / 12 ×) · Stollen 7 × / 7 ×. Sprint: Stollen 6 × / 6 × · Hochbahn 5 × / 5 × |
| Bilder im eingebauten Browser, WebGPU (Intel UHD 620) | Stollen innen (Decke ohne Flecken), Stollenportal und Halde neben der Hauptstrecke · Erzkaverne innen an Gabel und Ausgang, der Höhlenabzweig · Kaverne von außen und von oben an beiden Verzweigungen: geschlossener grauer Fels · Hochbahn aus der Ferne auf Pfeilern, ihre Mündung ohne Grube · Sprint: Halde, Kaverne innen, Stollen innen · im Licht der Welt (ohne `tod=day`) dasselbe |
| WebGL2 (`&webgl`) | gleiches Bild; Konsole in allen Läufen ohne Fehler |
| Dreiecke der ganzen Szene („Hoch", nicht je Bild) | Rundkurs 3 413 550 → 3 976 746 (+16 %), 491 → 534 Netze · Sprint 2 167 118 → 2 947 756 (+36 %), 442 → 514 Netze |

**Nicht geprüft:** Bildrate · alles von Hand Gefahrene: ob man die Gabeln bei 120 m/s findet und trifft, ob die Hochbahn des Sprints mit 4,4–5,0 s zu viel bringt, die Felspfeiler im Stollen · Bewegung (gesehen wurden Standbilder) · „Ultra" am Gaming-PC · Streckenwahl und Minimap im Bild (die Farben stehen im Code, angesehen wurde die Werkzeug-Karte).

### 8 – Oovo IV: Wachtürme, Suchscheinwerfer, Flutlicht
Auftrag: „mehr atmosphere, mehr beklemmung, mehr star wars".

**Entscheidung:** Beklemmung kommt hier aus Überwachung – ein Gefängnis, das den Pods nachschaut. Türme, Lampen und Tafeln sind eigene Entwürfe; nichts ist einem bestehenden Spiel nachgebaut. Keines der Lichter ist ein echtes Licht (jedes beleuchtete Material zahlt je Licht): Kegel, Lichtfleck und Blendscheibe sind gezeichnet.

- **Neue Datei `src/game/prison.ts`**, eingehängt in `world.ts` für Welten mit `terrain === 'prison'` (`World.prison`). Die Platzierung ist eine reine Funktion (`prisonSpots`), das Verhalten der Lampen auch (`stepSearch`) – beides läuft in den Unit-Prüfungen ohne Grafik.
- **Wachtürme:** einer je etwa 560 m freier Hauptstrecke, abwechselnd links und rechts, 22–34 m neben dem Fahrbahnrand. Die Lampe hängt 26–34 m über der Fahrbahn; weil das Gelände des Mondes 17–30 m unter der Fahrbahn liegt, sind die Türme 27–63 m hoch. Aufbau: achteckiger Sockel, verjüngter Schaft mit Manschetten, vier Strebepfeiler, Kanzel mit leuchtendem Fensterband, Mast mit rotem Blinklicht.
  - Kein Turm an Start und Ziel, an Bauten, Tunneln, Röhren, Brücken, Gabelungen und Klippen; 13 m Abstand zu jeder anderen Straße, 160 m zum nächsten Turm.
  - Zahl nach Detailstufe (Niedrig / Mittel / Hoch / Ultra): Rundkurs 14 / 18 / 26 / 37, Sprint 8 / 11 / 15 / 25. Die Türme einer niedrigeren Stufe stehen auf der höheren an derselben Stelle.
- **Suchscheinwerfer:** jeder Turm streicht mit einem Lichtfleck (5,5 m Radius) über sein Stück Straße, bis 70 m vor und hinter dem Turm. Kommt ein Pod in dieses Stück, schwenkt der Fleck auf ihn, hält ihn und lässt ihn los, wenn er es verlässt. Der Pod des Spielers geht vor: ein Turm, der einen Gegner hält, schwenkt innerhalb einer Sekunde um. Ein Turm hält immer nur einen Pod; Wracks und Pods auf anderen Straßen hält er nicht.
- **Flutlicht an jeder Gabelung einer Nebenstrecke:** zwei Masten mit je drei Strahlern an der Außenseite des Abzweigs – kaltweiß an der Hochbahn, natriumgelb am Stollen.
- **Pfeiltafel:** eine violette Tafel mit fünf laufenden Pfeilen 150–260 m vor jeder Gabelung, auf der Seite, nach der die Nebenstrecke abgeht (Violett ist die Farbe der Nebenstrecken auf der Karte).
- **Kosten** (alle Türme, Lampen und Lichter einer Strecke zusammen: 10 Zeichenaufrufe):

  | Dreiecke | Niedrig | Mittel | Hoch | Ultra |
  |---|---|---|---|---|
  | Rundkurs | 12 988 | 16 284 | 22 812 | 31 892 |
  | Sprint | 8 172 | 10 596 | 13 828 | 22 132 |

  Das sind auf „Hoch" 0,6 % der Dreiecke der Szene (Rundkurs 3,98 Mio.). Auch „Niedrig" bekommt die Ausstattung – dort sind es 10 Zeichenaufrufe und rund 13 000 Dreiecke mehr als vorher.
- **Was unterwegs schiefging:**
  1. Die Zahl der Türme stieg nicht mit der Detailstufe (Sprint: 10 auf „Niedrig", 9 auf „Mittel") – das Raster der Kandidaten wanderte mit dem Abstand. Jetzt werden immer die Türme von „Hoch" berechnet; niedrigere Stufen lassen welche weg, „Ultra" setzt welche dazwischen.
  2. 17 Türme links, 9 rechts: das feste Seitenmuster zählte Kandidaten, nicht gebaute Türme. Jetzt 14 / 12.
  3. Der Turm leuchtete weiß (Stahlton zu hell für die flache Sonne). Er hat jetzt das Blaugrau der Station.
  4. Der Lichtfleck sah aus wie ein Aufkleber: eine aufaddierte Scheibe macht die Bodentextur platt. Er ist jetzt ein Faktor auf das, was dort schon ist – plus ein kleiner aufaddierter Anteil, weil ein Faktor allein auf dem fast schwarzen Mondstaub nicht zu sehen ist.
  5. Die Pfeiltafel stand hinter einer gelben Kurventafel. Sie steht jetzt nie an der Außenseite einer Kurve unter 160 m Radius.
  6. Der Kegel legte sich als grauer Keil über ein Drittel des Bildes, wenn die Verfolgerkamera in ihm steckt (der Turm hält den Spieler). Nah an der Kamera (8–45 m) dünnt er auf 30 % aus.
  7. Der Turm hielt einen Gegner vor dem Spieler statt den Spieler – daher die Regel „Spieler zuerst".
  8. Im Harness ließ der Turm den Pod im Bild wieder los: der letzte `world.update` des Harness bekam die Pods nicht mit.

**Geprüft:**

| Was | Ergebnis |
|---|---|
| Unit-Prüfungen `prison:` (fünf neue) | Türme neben freier Straße beider Strecken, auf beiden Seiten, frei von jeder Straße und jedem Bau; Zahl steigt mit der Detailstufe, niedrigere Stufe = Teilmenge · der Fleck bleibt auf der Fahrbahn und springt nie · ein Turm fängt den Pod in seinem Stück und lässt ihn wieder los (kein Wrack, kein Pod auf anderer Straße), der Spieler geht vor · jede Gabelung hat Pfeiltafel und zwei Flutlichter · 10 Zeichenaufrufe, unter 45 000 Dreiecke, keine kaputte Matrix |
| `npm run check` | grün: 225 Unit-Prüfungen, Pod-Audit, alle 13 Strecken |
| Bilder im eingebauten Browser, WebGPU (Intel UHD 620), Rundkurs | Turm vom Gelände und von der Straße · Kegel und Fleck auf Mondstaub und auf einem Deck (nicht ausgebrannt) · ein gefangener Gegner und der gefangene Spieler in der echten Spielschleife (`plough_1262_0_120_1.3_2`, `plough_1548_0_120_1.3_2`) · beide Gabelungen mit Pfeiltafel und Flutlicht |
| Sprint | Turm mit Kegel und Fleck · Stollen-Gabelung (Pfeiltafel rechts, warmes Flutlicht am Portal) · Hochbahn-Gabelung (Pfeiltafel links, kaltes Flutlicht) |
| WebGL2 (`&webgl`) | gleiches Bild; Konsole in allen Läufen ohne Fehler |

**Nicht geprüft:** Bildrate · Bewegung (gesehen wurden Standbilder, auch aus der echten Spielschleife): ob das Schwenken ruhig wirkt, ob der Fleck auf dem eigenen Pod stört · „Ultra" am Gaming-PC · Nacht gibt es auf Oovo IV nicht (keine Tageszeiten).

**Nicht gemacht:** Ton (Alarm, Dröhnen der Station) – ohne Lautsprecher nicht zu beurteilen · Himmelsstrahler an den fünf großen Gefängnistürmen der Skyline · ein vorhandener Lichtmast steht direkt neben dem Turm bei Sample 1540 des Rundkurses (nicht versetzt).

### 9 – Oovo IV: feiner aufwirbelnder Mondstaub
Auftrag: „feiner aufwirbelnder mondstaub".

**Entscheidung:** Über Regolith ersetzt eine eigene Staubfahne die Staubwolken der anderen Welten. Was fliegt, ist überwiegend fein – Körner statt Ballen. Der Staub wirbelt um die Fahne (ein Wirbel je Triebwerk, die beiden gegenläufig), sinkt in der geringen Schwerkraft langsam und bleibt als dünner Dunst über der Straße stehen.

- **Vier Schichten je Triebwerk** (`Particles.moonDust`, ab Shader-Detail 1; Zahlen für „Hoch" bei vollem Tempo):

  | Schicht | Größe | Lebensdauer | je Bild | Deckkraft (Spieler) |
  |---|---|---|---|---|
  | Körner | 6–13 cm | 1,4–2,4 s | 6,5 | 0,9 |
  | Schleier | 0,35 → 1–1,8 m | 0,9–1,5 s | 3 | 0,25 |
  | Ballen | 1,4 → 4–5,4 m | 1–1,7 s | 0,9 | 0,13 |
  | Dunst | 3 → 8–11 m | 3,8–5,2 s | 0,22 | 0,07 |

  Die Hälfte der Körner glänzt in der flachen Sonne (2,6-facher Staubton), die andere Hälfte ist matt (1,2-fach). Dunklere Körner wären auf dem fast schwarzen Boden nicht zu sehen.
- **Wirbel im Shader:** Körner, Schleier und Ballen drehen sich um die Achse der Fahne. Der Wirbel öffnet sich in der ersten Sekunde auf bis zu 1,7 m, dreht anfangs schnell und dann langsam weiter, taucht nie unter die Straße und liegt entlang der Fahne als Spirale (eine Windung je rund 11 m bei 120 m/s). Die Bahn rechnet die Grafikkarte aus Alter und Startzeit; dieselbe Summe steht als reine Funktion `whirlOffset` in `particles.ts` und läuft in den Unit-Prüfungen.
- **Licht:** Die Partikel sind unbeleuchtet und bekommen den Ton des Ortes (`dustShade`): Sonne unter freiem Himmel, Natriumgelb im Bergwerk, Kaltweiß im Stationstunnel.
- **Gegner:** 60 % der Menge. Mit dem Abstand zur Kamera (30 → 140 m) fallen die Körner weg, die Ballen werden breiter und dichter: aus der Ferne ist die Fahne ein weiches Band. Über Regolith wird die Fahne bis 260 m vor der Kamera geworfen und dünnt auf den letzten 90 m aus (`moonWakeFar`).
- **Platz:** auf Strecken mit Regolith 5200 Plätze mehr im weichen Partikel-Pool (ab Shader-Detail 1, mal Partikel-Einstellung): „Mittel" 4380, „Hoch" 7100, „Ultra" 10 400 statt 1260 / 1900 / 5200. Kein neuer Zeichenaufruf. Der Spieler allein hält bei vollem Tempo auf „Hoch" rund 2200 Partikel in der Luft (4400 Dreiecke), ein Gegner 350 (fern) bis 1300 (nah).
- **„Niedrig"** (Shader-Detail 0): unverändert die Staubfahne von vorher, kein Wirbel, kein zusätzlicher Platz, Gegner wie bisher nur bis 62 m.
- **Weniger Fläche als vorher:** Die alte Fahne zeichnete je Triebwerk und Bild 3 Ballen, die auf 4,6–7 m wuchsen. Jetzt sind es höchstens 0,9 Ballen bis 5,4 m, dazu kleine Schleier und winzige Körner – mehr Partikel, weniger überdeckte Bildfläche.
- **Für alle Welten behoben – Staub an Steigungen:** Staub, Gischt und Schneestaub wurden waagrecht nach hinten geworfen. An 11 % Steigung flog der Staub in den Hang und lag nach 0,2 s rund 1,7 m unter der Fahrbahn. Die Fahne folgt jetzt der Steigung der Straße (`roadClimb` in `trackBuilder.ts`).
- **Gefunden und nur für Mondstaub geändert:** Alles, was ein Gegner wirft (Abgas, Staub, Gischt), entsteht nur 16–62 m vor der Kamera – eine alte Abkürzung in `Game.updateVisuals`, die für die Abgasflammen gedacht war. Die Staubfahne war für „bis 260 m" geschrieben und kam dort nie an. Für Mondstaub ist das aufgehoben. Auf den anderen Welten nicht: der Pool von „Niedrig" und „Mittel" hat dafür keinen Platz, und jede Welt müsste neu angesehen werden (steht in `TODO.md`).
- **Was unterwegs schiefging:**
  1. Der eigene Staub war unsichtbar: Partikel blendeten über ein Achtel ihrer Lebensdauer ein – bei 2 s sind das 0,25 s, dann liegt der Staub schon hinter der Kamera. Wirbelnde Partikel blenden jetzt nach Alter ein (0,07 s).
  2. Die Farben waren halbiert: der Staub nahm das Licht des Himmels, und der Himmel eines Mondes ist mittags schwarz. Er nimmt jetzt das stärkere von Himmel und Sonne.
  3. Staub unter der Straße an Steigungen (siehe oben).
  4. Größere Schleier (bis 2,6 m) sahen aus wie Wattebäusche. Sie sind wieder klein, dafür fliegen mehr Körner.
  5. Punktlinien und Klumpen im Abstand von 2 m: alle Partikel eines Bildes entstanden an einem Punkt. Jedes wird jetzt um bis zu einen Bildweg zurückgesetzt.
  6. Die Fahne eines Gegners war aus der Ferne eine Perlenkette – daher das weiche Band.
  7. Ein Kontrollbild zeigte bei den Gegnern gar keinen Staub: 73 Körner gegen 1819 beim Spieler, und die 73 gehörten dem Spieler. Ursache war die Abkürzung oben.
  8. Ein Kontrollbild auf dem Sprint zeigte den Spieler ohne Staub: der Testlauf hatte ihn gegen ein Hindernis bei Sample 1223 gesetzt, er stand.

**Geprüft:**

| Was | Ergebnis |
|---|---|
| Unit-Prüfungen `moon dust:` (sechs neue) | überwiegend feine Körner in zwei Tönen, 1,4 s und länger in der Luft · der Wirbel dreht, die Triebwerke gegenläufig, nie unter der Straße, als Spirale entlang der Fahne · ein Gegner wirft weniger, fern keine Körner und breitere Ballen, nah vor der Kamera kein Dunst · „Niedrig" = die Fahne von vorher, kein zusätzlicher Platz · Ton nach Ort (Himmel, Bergwerk, Stationstunnel) · Reichweite 260 m nur über Regolith und ab Shader-Detail 1 |
| Unit-Prüfung `wake:` (neu) | Staub und Gischt steigen an einer Steigung mit der Straße, sinken bergab mit ihr, bleiben in der Ebene und quer zur Straße waagrecht |
| `npm run check` | grün: 232 Unit-Prüfungen, Pod-Audit, alle 13 Strecken. `oovo`: 0 Tote, 0 m in der Wand, kleinster Bodenabstand 0,68 m, 133 m/s im Mittel. `executioner`: gleich, langsamster Pod 115 m/s |
| Bilder im eingebauten Browser, WebGPU (Intel UHD 620), „Hoch", echte Spielschleife, Rundkurs | eigene Fahne von hinten an 11 % Steigung, in der Ebene und im Lichtfleck eines Turms (`plough_1800_0_120_1.6_2`, `plough_1700…`, `plough_3500…`) · von der Seite (`plough_1800_0_120_1.6_2_-16`) · Gegner 58 m und 114 m vor der Kamera: weiches Band · Bergwerk bei Sample 7500: warmer Ton · volle Auflösung 1600×900 und Standard 960×540 |
| Sprint (`executioner`, `plough_4300_0_120_1.6_2`) | eigene Fahne und die Bänder der Gegner 90 und 110 m voraus |
| WebGL2 (`&webgl`) | gleiches Bild; Konsole in allen Läufen ohne Fehler |
| „Niedrig" (`&sd=0`) | Pool 1900 wie vorher, kein wirbelndes Partikel unter 1230 lebenden – die Fahne von vorher |
| Boonta an 6 % Steigung (`plough_232_0_120_1.6_1`, auch von der Seite) | die Staubfahne steht über dem Sand |
| Messung im Harness | nach 1,6 s mit zwei Gegnern 4983 von 7100 Plätzen belegt. Das Harness wirft 1,5-mal so viel wie das Spiel (es ruft `updateVisuals` zusätzlich auf) |

**Nicht geprüft:** Bewegung – gesehen wurden Standbilder aus der echten Spielschleife: ob der Wirbel in Bewegung als Wirbel wirkt · Bildrate · „Ultra" am Gaming-PC · ein volles Feld von acht Pods dicht beieinander am Start (der Pool überschreibt dann die ältesten Partikel).

**Nicht gemacht:** Staubfahnen der Gegner jenseits von 62 m auf den anderen Welten (siehe oben, `TODO.md`).

### 10 – Oovo IV: Staub in der Luft der Bergwerke
Auftrag: „mehr atmosphere, mehr beklemmung" und „feiner aufwirbelnder mondstaub".

**Entscheidung:** Die Bergwerke waren dunkel und leer. Jetzt hängt Staub in ihrer Luft. Erst live im Browser ausprobiert (ohne Änderung am Code), dann eingebaut, weil das Bild klar gewann: die Höhle bekommt Tiefe, und man sieht das Tempo.

- **Was es ist:** Staubkörner von 8–18 cm, die fast stillstehen und im Licht der Natriumlampen warm leuchten. Weil die Kamera an ihnen vorbeifliegt, erscheinen sie als kurze Striche (`STREAK`, dieselbe Technik wie die Funken).
- **Wo:** nur in Höhlen (`tun` 3) unter ihrem Dach, nur auf Strecken mit Regolith – also Erzkaverne, Stollen und Höhlenabzweig beider Oovo-Strecken. Die Höhlen der anderen Welten bleiben, wie sie waren.
- **Wie viele:** 8 je Bild auf „Hoch" (mal Partikel-Einstellung), verteilt über die Höhle 12–140 m voraus, 0,5–16 m über der Fahrbahn; rund 720 gleichzeitig. Kein neuer Zeichenaufruf (weicher Partikel-Pool, der auf diesen Strecken 5200 Plätze mehr hat).
- **„Niedrig"** (Shader-Detail 0): keine.
- Code: `Particles.mote`, `mineMotes` / `MINE_MOTES` (`particles.ts`), der Aufruf am Anfang von `Game.updateVisuals`.

**Geprüft:**

| Was | Ergebnis |
|---|---|
| Unit-Prüfung `moon dust: dust hangs in the air of the mines …` (neu) | nur im Bergwerk eines Mondes und ab Shader-Detail 1 · 8–18 cm, 1–2 s, ohne Schwerkraft, langsame Drift · als Strich gezeichnet · warm und heller als der Staub am Boden |
| Bilder im eingebauten Browser, Rundkurs, Erzkaverne (`plough_7400_0_120_1.6_2`) | WebGPU bei voller Auflösung und WebGL2 bei Standard-Auflösung: warme Striche in der ganzen Höhle, 1035 lebende im Harness (das 1,5-mal so viel wirft wie das Spiel); auch von schräg oben angesehen. Konsole ohne Fehler |
| `npm run check` | grün: 233 Unit-Prüfungen, Pod-Audit, alle 13 Strecken |

**Nicht geprüft:** Bewegung – ob die Striche bei 120 m/s als Staub wirken oder als Funkenregen stören · Bildrate · „Ultra" am Gaming-PC.

### Nachtrag – Push und letzte Kontrollbilder
Auftrag: „pushe das ganze. und mach mit den letzten schritten weiter."

- **Gepusht:** `nextgen-g` nach GitHub (`00d36b6..3c7686f`), danach dieser Nachtrag. Der Token des Nutzers wurde nur für den Befehl benutzt, nirgends gespeichert.
- **Kontrollbilder auf den Nebenwegen des Rundkurses** (bisher „Nicht geprüft"). Der `plough_`-Blick des Harness fährt nur die Hauptstrecke; für die Nebenwege lief dieselbe Spielschleife im Browser von Hand (Pod auf Weg und Sample gesetzt, 1,6 s bei 110 m/s, auf der Mittellinie gehalten):

  | Weg | Bild |
  |---|---|
  | Abkürzung, Stationstunnel (Weg 1, Sample 172) | Mondstaub in kaltem Grau, kein Staub in der Luft – richtig, dort ist kein Bergwerk |
  | Stollen (Weg 3, Sample 330) | warmer Mondstaub und warme Striche in der Luft |
  | Höhlenabzweig der Erzkaverne (Weg 4, Sample 155) | warmer Mondstaub und warme Striche in der Luft |

  Konsole ohne Fehler. Ein erster Lauf auf Weg 1 endete an einem Hindernis (Sample 185, 4 m neben der Mitte): der Pod stand, also kein Staub.
- **Weiter offen:** nur, was der Nutzer am Gaming-PC fahren oder entscheiden muss (`TODO.md` Abschnitt 10).

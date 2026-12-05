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

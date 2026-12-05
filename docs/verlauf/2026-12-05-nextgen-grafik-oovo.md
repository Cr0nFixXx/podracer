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
- **Teure Effekte hängen an den vorhandenen Reglern**, es gibt keinen neuen Schalter: Shader-Details (0–2), Volumetrik (0–2), Partikel, Spiegelungen (SSR). „Ultra" zielt auf den Gaming-PC (i9 + RTX 4090); „Niedrig" und „Mittel" bekommen nichts, was sie langsamer macht.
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

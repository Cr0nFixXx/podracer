# Teil 1: Grafikengine

**Nächste Aktion:** 1L (Wetter 2.0), begonnen: feine Linsentropfen, Blitzlicht in Dunst und Staub. Stand und Befehle in der [STATE.md](STATE.md).

**Stand:** 1A bis 1K, 1M, 1N und der Messstand 4A sind umgesetzt. 1M und 1N sind vorgezogen, weil sie nur den Vorpass brauchen. Geprüfter Commit und offene Punkte stehen in der [STATE.md](STATE.md).
**Reihenfolge:** Teil 1 → [Teil 2](PLAN.PART2.md) → [Teil 3](PLAN.PART3.md) → [Teil 4](PLAN.PART4.md). Ausnahme: Der Messstand 4A kommt direkt nach 1B. Weltvorgaben: [PLAN.WORLDS.md](PLAN.WORLDS.md). Haltepunkte für deine Freigabe: [Teil 4](PLAN.PART4.md).

## So liest du die Schritte

1. Jeder Schritt hat eine ID (`1A`), ein Ergebnis, betroffene Dateien, eine messbare Abnahme und eine Zeit.
2. Jeder Schritt endet mit eigenem Commit und Push nach dem Verfahren in `.skills/arena-wa-state/SKILL.md`.
3. Kein Schritt beginnt, solange beim vorigen eine Pflichtprüfung offen ist.

**Zeitklassen.** Arbeitszeit von Claude in dieser Sandbox. Rechenbasis: 7,25 s je 1.000 geschriebene Tokens, 4 min je `npm run check`, 3,5 min je Testbild einer Welt auf Ultra. Die letzten beiden Werte sind am 24.12.2026 gemessen, ohne Grafikkarte.

| Klasse | Dauer | Schreiben | Testbilder | Prüfläufe |
|---|---:|---:|---:|---:|
| S | 12 min | 5.000 Tokens | 2 | 1 |
| M | 20 min | 15.000 Tokens | 4 | 1 |
| L | 45 min | 30.000 Tokens | 10 | 2 |
| XL | 90 min | 60.000 Tokens | 20 | 3 |

Deine Tests auf der RTX 4090 sind nicht eingerechnet.

## Befund: Warum das Spiel plastisch wirkt

Grundlage sind Aufnahmen auf Ultra aus der Startkamera, abgelegt unter `docs/verlauf/2026-12-24-ausgangslage/`.

| Nr. | Sichtbares Problem | Ursache im Code | Behoben in |
|---|---|---|---|
| B1 | Schwarze Konturlinien um Pods, Tore und Bäume, wirkt wie ein Comic | Eigene AO in `post.ts` ab Zeile 220 dunkelt das fertige Bild ab, auch direktes Licht | 1C, 1D |
| B2 | Flaches Licht, Objekte schweben | Keine Kontaktschatten, Nahkaskade reicht bis 112 m und löst Kleinteile nicht auf | 1D, 1E |
| B3 | Übersättigte Farben, graue Einheitsluft | ACES mit gemalten Paletten, linearer Nebel statt Streulicht | 1F, 1G, 1N |
| B4 | Boden wie bedruckte Platte: Fugen, gelbe Mittellinie auf Aquilaris, rote Strichlinien auf Mustafar | Eine Lage je Untergrund, Kanten als Textur statt als Übergang | 1H, 1I, Teil 2 |
| B5 | Gleiche Felsen, gleiches Starttor auf jedem Planeten | `addStartArea` und `rockGeo` in `world.ts` gelten für alle Welten | Teil 2 |

**Was die Demo besser macht:** Verdeckung wirkt nur auf Umgebungslicht, drei Schattenkaskaden mit Millimetern am Fahrzeug, fotografischer HDR-Himmel, gemischte Bodenlagen mit Parallax, zeitliche Kantenglättung. Genau diese fünf Bausteine werden übernommen.

## Leitplanken

- **Streckenverlauf bleibt.** `pts`, `alts`, Breiten und Set-Piece-Positionen sind tabu. Beweis: Die Zeilen `layout:` und `tunnels:` aus `npm run check` stimmen vor und nach jedem Schritt überein.
- **Beide Renderer laufen.** WebGPU und WebGL2 für Solo und Online, Splitscreen nur WebGPU.
- **16 Texturen je Shader-Stufe** sind das WebGPU-Grundlimit. Die Demo hat es einmal überschritten, dann zeichnet die GPU nichts. Schritt 1H baut dafür eine automatische Prüfung.
- **2 GB Arbeitsspeicher in der Sandbox.** `npm run build` setzt seine Speichergrenze selbst (1.100 MB).
- **128 MB Arbeitsbereich** samt `.git`. Jede Binärdatei zählt doppelt (Arbeitskopie plus Git-Objekt).
- **Eigene Entwürfe.** Neue Bauten, Wracks, Tiere und Piloten bekommen eigene Formen und Namen. Keine Nachbauten bekannter Filmrequisiten, Figuren oder Kulissen.

Aufgehoben sind laut Auftrag die alten Gestaltungsvorgaben in `DESIGN.md`. Weiter gültig bleiben: kein Filmkorn, kein dominanter Bloom, Strecke bei Renntempo lesbar.

## Schritte

### 1A Messlatte und Vergleichswerkzeug · M

**Ergebnis:** Jeder spätere Schritt lässt sich mit einem Befehl gegen Demo und Ausgangslage vergleichen.

1. `tools/harness/ref.mjs` anlegen: je Strecke vier feste Ansichten (Startplatz, Verfolger bei Tempo, Kurve aus Fahrersicht, Landschaft).
2. Kontaktbogen erzeugen: links Ausgangslage, Mitte aktuell, rechts passendes Demo-Bild aus `reference/pod-demo/shots/`.
3. Bewertungsbogen fest einbauen (siehe unten) und Werte als JSON neben die Bilder schreiben.
4. Konsolenfehler, Shaderfehler und Texturzahl je Material mitprotokollieren.

**Dateien:** `tools/harness/ref.mjs`, `tools/harness/game.ts` (neue Ansichten), `docs/regeln/tests.md`.
**Abnahme:** `node tools/harness/ref.mjs boonta` liefert Bogen und JSON ohne Handarbeit.

**Bewertungsbogen, je 0 bis 3 Punkte:**

| Gruppe | Kriterien |
|---|---|
| Licht | Richtung und Tiefe der Schatten · Kontakt zum Boden · Belichtung |
| Material | Rauheitswechsel · Verwitterung und Schmutz · Glanz passend zum Stoff |
| Welt | Übergänge Strecke zu Landschaft · Formenvielfalt · Atmosphäre |
| Bild | Schärfe und Kanten in Bewegung |

Eine Ansicht ist bestanden bei **mindestens 24 von 30 Punkten, keiner Null und nicht schlechter als das Demo-Bild**. Sonst nächste Runde.

**Sperrliste.** Ein einziger Treffer genügt, dann ist die Ansicht nicht bestanden:

| Verboten laut Auftrag | So wird geprüft |
|---|---|
| Kantige, grobe Geometrie | Umrisse im Nahbild ohne sichtbare Ecken, Drahtgitteransicht im Zweifel |
| Gestreckte Texturen | Ansicht der Texeldichte, Abweichung höchstens Faktor 2 |
| Wiederholte Objekte | Formtest aus 2B |
| Flaches Licht | Schattenseite und Lichtseite unterscheiden sich um mindestens 1,5 EV |
| Unscharfe Ausgabe | Kantenschärfe mindestens 90 % des Demo-Bilds |
| Comic- oder Plastikmaterial | Rauheit schwankt auf jeder großen Fläche um mindestens 0,1 |
| Saubere oder stilisierte Requisiten | Jede trägt Abrieb, Schmutz oder Bewuchs |
| Zufällige Streu, leere Flächen | Ursache je Teil und Blickfang alle 400 m (2D) |
| Falscher Maßstab | Maßfigur von 1,8 m neben jedem neuen Bau |
| Schwache Reflexionen | Probe mit Chromkugel und nasser Fläche |

### 1B Three.js r188 und neues Render-Gerüst · L

**Ergebnis:** Neue Pipeline läuft parallel zur alten und ist umschaltbar, bis sie überall besser ist.

1. `npm install three@0.188.0 @types/three@0.188.0`. Grund: `ReprojectedBeautyNode` fehlt in r187 und ist für korrekte Reflexionen nötig.
2. Ordner `src/game/render/` anlegen: `pipeline.ts`, `prepass.ts`, `shadows.ts`, `volumetrics.ts`, `grade.ts`.
3. Schalter `gfx.engine: 'next' | 'classic'` in `settings.ts`, `GFX_REV` erhöhen.
4. `Game.rebuildPost` (Zeile 1246) an beide Ketten anschließen. Je `PlayerView` eine eigene Kette mit eigenem Verlauf.
5. `PostFX.warmup` übernehmen und Zahl der nachkompilierten Pipelines protokollieren.

**Abnahme:** `classic` rendert pixelgleich zur Ausgangslage. `next` startet auf WebGPU und WebGL2 ohne Konsolenfehler. `npm run check` grün.
**Risiko:** r188 ändert interne Node-APIs. Rückfallweg: Schritt auf eigenem Commit, Rücknahme mit `git revert`.

### 1C Vorpass, Bewegungsvektoren, zeitliche Kantenglättung · L

**Ergebnis:** Ruhige, scharfe Kanten in voller Fahrt. Kein Unschärfefilm.

1. Vorpass mit Normalen (oktaedrisch), Metall/Rauheit und Geschwindigkeit nach dem Muster in `reference/pod-demo/src/engine/post.ts`.
2. Für jeden Vertex-Shader mit Bewegung `positionPrevious` setzen: Wind, Wasser, Sand, Schnee, Klappen, Verformung. Ohne das verschmiert der Boden (in der Demo so passiert).
3. TRAA je Ansicht, Verlauf bei Kamerawechsel und Respawn verwerfen.
4. Schärfung (RCAS) nach dem Tonemapping.

**Dateien:** `render/prepass.ts`, `sandDeck.ts`, `waterDeck.ts`, `lavaDeck.ts`, `snowDeck.ts`, `foliage.ts`, `softSkin.ts`.
**Abnahme:** Standbild nach 12 Frames ohne Treppen am Starttor. Geschwindigkeitsbild: ruhender Boden zeigt bei stehender Kamera exakt 0.

### 1D Verdeckung, Kontaktschatten, Streulicht · M

**Ergebnis:** Pods, Steine und Bauten stehen sichtbar auf dem Boden. Comic-Linien sind weg (B1).

1. Alte AO aus der Kette nehmen.
2. GTAO über `builtinAOContext` nur in das Umgebungslicht einspeisen.
3. Kontaktschatten (`SSSNode`) bis 0,4 m Länge für die Sonne.
4. Option SSGI für Farbstreuung, Standard nur auf „Extrem".
5. Verdeckung aus Materialkarten und Vertex-Vertiefungen damit multiplizieren, nicht doppelt anwenden.

**Abnahme:** Direkt beschienene Flächen ändern sich mit AO an/aus um weniger als 2 %. Schattenkante unter jedem Pod sichtbar.

### 1E Schatten · M

**Ergebnis:** Scharfe Schatten am eigenen Pod, weiche in der Ferne, keine Lücke dazwischen.

1. `sunShadow.ts` auf drei Kaskaden um den Pod umbauen: 9 m, 60 m, 700 m Halbmaß.
2. Halbschatten nach Abstand zum Verursacher weiten.
3. Ferne Kaskaden seltener zeichnen (jedes 2. und 5. Bild), statische Welt zwischenspeichern.
4. Wolkenschatten aus dem HDRI-Himmel ableiten statt aus der Kachel in `cloudShade`.
5. Splitscreen: Kaskaden je Ansicht freigeben, sobald 4F das Budget nachweist.

**Abnahme:** 2 mm Schattenauflösung am Pod auf Ultra. Kein Flimmern bei Kamerafahrt. `portal.html`-Probe unverändert.

**Umgesetzt am 24.12.2026.** 4,4 mm am Pod statt 2 mm, eine feinere Karte wäre die 16. Textur. Wolkenschatten folgen der gemessenen Wolkigkeit des Fotos. Der Zwischenspeicher für die statische Welt gehört jetzt zu 4B.

### 1F HDRI-Himmel, Umgebungslicht, Belichtung · L

**Ergebnis:** Licht und Spiegelungen kommen aus echten Himmeln, je Welt und Uhrzeit.

1. `tools/photos/sky.mjs`: 8K-HDRI laden, Sonne vermessen, mit `b = x / (x + 4)` kodieren, als WebP ablegen. Die Demo liegt damit bei 0,25 bis 0,46 MB je Himmel.
2. `hdrAssets.ts` und `radiance.ts` auf dieses Format umstellen, alte Lichtkarten ersetzen.
3. `environment.ts`: Himmel als Feld in `EnvSnap`, weiches Überblenden zwischen zwei Himmeln bei Zeit- und Wetterwechsel.
4. Untere Halbkugel durch Bodenfarbe der Welt ersetzen, damit Metall dunklen Boden spiegelt.
5. Belichtung in EV aus Sonnenstand und Himmel, dazu träge Anpassung aus dem 1×1-Mittelwert (`portalLight.ts` erweitern).

**Quellen je Welt:** [PLAN.WORLDS.md](PLAN.WORLDS.md), alle IDs am 24.12.2026 im Poly-Haven-Katalog bestätigt.
**Abnahme:** Chromkugel im Harness zeigt Sonne an der Schattenrichtung (Abweichung unter 2°). Kein Helligkeitssprung über 0,3 EV beim Überblenden.

**Umgesetzt am 24.12.2026.** 27 Himmel mit 4K statt 8K, nur die obere Hälfte (2,8 MB). 8K folgt in der HQ-Klasse von 1I. Die alten Lichtkarten bleiben bis 1P für `classic` und den Hangar.

### 1G Volumetrische Luft · L

**Ergebnis:** Dunst mit Tiefe, Lichtschächte, Bodennebel, Rauch, der Licht fängt.

1. Halb aufgelöstes Raymarching mit Kaskadenschatten, Henyey-Greenstein-Streuung und Tiefenfilter aus der Demo übernehmen. Ersetzt `sunShafts.ts` und den linearen Nebel.
2. Lokale Nebelkörper: Senken, Schluchten, Tunnelmünder, Methan, Asche, Gischt.
3. Lichtquellen einrechnen: Binder, Düsen, Scheinwerfer, Lava, Flutlicht.
4. Luftperspektive aus dem weichgezeichneten Himmel der Blickrichtung statt fester Nebelfarbe.
5. Parameter je Welt und Wetter in `EnvFx`.

**Abnahme:** Berge verlieren mit der Entfernung Kontrast in Himmelsfarbe. Lichtschächte nur, wo Kaskaden Schatten werfen. Kosten unter 1,2 ms bei 1440p auf der RTX 4090 (dein Test).

**Umgesetzt am 24.12.2026.** Das Volumen ersetzt die Sonnenstrahlen und fügt Licht hinzu, der Dunst bleibt im Nebelknoten der Materialien. **Abgenommen am 25.12.2026:** 0,17 ms bei 2560 x 1440 auf der RTX 4090. Punkt 2 (örtliche Nebelkörper) läuft in 1L mit.

### 1H Material-Kern · XL

**Ergebnis:** Ein Shader-Baukasten für Boden, Fels, Metall und Lack mit echter Tiefe und Alterung.

1. `src/game/render/surface.ts`: Lagen mit Höhenmischung, Makro-, Meso- und Mikrostruktur, Kachelbruch durch zweite gedrehte Abtastung.
2. Parallax Occlusion Mapping mit Selbstschatten bis 25 m, danach nur Normalen. 8 bis 48 Schritte.
3. Verwitterung: Kantenabrieb, Schmutz in Vertiefungen, Staub, Schnee, Asche und Moos auf Oberseiten, Rostfahnen.
4. Nässe: Aufhellungsabfall, glatter Film, Pfützen in Senken mit Regenringen und Windkräuseln. Nur in Regenwelten.
5. Glanz-Kantenglättung und Specular Occlusion gegen Flimmern und unechte Reflexe.

Dazu `tools/ci/shaderlimits.ts`: zählt Texturen je Material im gebauten Shader und schlägt über 16 Alarm. Boden- und Felssätze liegen in Textur-Arrays.

**Dateien:** neu `render/surface.ts`; Ablösung von `surfaceMaterial`, `caveMaterial` (`materials.ts`), `terrainMaterial` (`terrainMaterial.ts`).
**Abnahme:** Alle 25 Untergründe aus `surfaces.ts` im neuen Kern. Grip und Tempo unverändert. Limitprüfung läuft in `npm run check`.

**Umgesetzt am 25.12.2026.** Alle fünf Punkte, eingeschaltet in der neuen Kette. Relief mit 8 bis 16 statt bis zu 48 Schritten, bis die Bildzeit in 4B und 4C sinkt. Kantenabrieb und Rost folgen mit Metall und Lack in 3B. [Bericht](docs/verlauf/2026-12-25-material-kern.md)

### 1I Texturen in zwei Güteklassen · L

**Ergebnis:** 4K-Scans für starke Rechner, ohne die Einzeldatei zu sprengen.

1. Basis (1K) bleibt eingebettet, damit `dist/index.html` offline startet.
2. HQ-Klasse (2K/4K, AVIF) in `public/hq/`, wird bei HTTP nachgeladen, sonst fällt das Spiel still auf Basis zurück.
3. Die 12 gepackten Karten und 4 Himmel der Demo mit `reference/pod-demo/tools/textures.mjs` erzeugen und hier ablegen. Bis dahin liegt nur das Skript im Repo.
4. Bestehende JPG-Sätze in `src/assets/pbr` nach AVIF umwandeln, Bildvergleich vorher/nachher.
5. Entpacken im Worker, Zwischenspeicher über `texStore.ts` mit neuer Kennung.

**Speicherbudget:**

| Posten | Heute | Ziel |
|---|---:|---:|
| `.git` (flacher Klon) | 39 MB | höchstens 65 MB |
| Arbeitskopie ohne `node_modules` und Bauprodukte | 30 MB | höchstens 50 MB |
| Neue Scans und Himmel gesamt | 0 | höchstens 12 MB |

**Abnahme:** Summe unter 120 MB nach `git gc --prune=now`. Offline-Start ohne `hq/` funktioniert.

### 1J Reflexionen · M

**Ergebnis:** Nasse Flächen, Eis, Metall und Lack spiegeln stimmig, auch in Tunneln.

1. Rauheitsabhängige Bildraumreflexion mit Rückprojektion und Entrauschung, eingespeist über `builtinIndirectSpecularContext`.
2. Lokale Reflexionskarten mit Raumkorrektur für Tunnel, Höhlen, Hallen und die Seeröhre.
3. `LakeMirror` für große ruhige Flächen behalten und an 1C anbinden.
4. `reflRes` und Qualitätsstufe getrennt einstellbar.

**Abnahme:** Kein Himmel in Tunnelspiegelungen. Trockener Fels spiegelt nicht.

### 1K Partikel 2.0 · L

**Ergebnis:** Rauch, Staub und Gischt mit Volumen, Eigenschatten und weichen Kanten.

1. Ringpuffer-Partikel aus `reference/pod-demo/src/engine/fx.ts`: CPU schreibt nur Geburten, Bewegung im Shader.
2. Beleuchtung aus Sonne, Himmel und lokalen Lichtern, Vorwärtsstreuung im Gegenlicht.
3. Schatten aus den Kaskaden auf große Wolken.
4. Auf WebGPU Compute-Variante mit Feldkräften: Abwind der Pods wirbelt Staub, Rotoren saugen an.
5. Weiche Überblendung an der Tiefe und Kameranähe.

**Dateien:** `particles.ts`, `smoke.ts`, `debris.ts` anbinden, Schnittstelle für Aufrufer erhalten.
**Abnahme:** 30.000 Partikel auf Ultra ohne CPU-Anteil über 0,5 ms. Splitscreen mit getrennter Größe je Ansicht.

### 1L Wetter 2.0 · XL

**Ergebnis:** Wetter verändert Boden, Luft, Licht und Sicht gemeinsam.

1. **Regen:** Fäden mit Licht, Aufschlag auf Boden und Pod, Rinnsale, Pfützen, die wachsen und trocknen.
2. **Gewitter:** Blitze erhellen Wolken und Nebel, Donner verzögert nach Entfernung.
3. **Sand und Asche:** Sturmfront als volumetrische Wand (`dustFront.ts`), Schleier über der Strecke, Ablagerung auf Pods.
4. **Schnee:** Flocken mit Tiefe, Verwehungen, Vereisung auf Hülle und Scheibe.
5. **Linse:** kleine, laufende Tropfen statt der heutigen großen Blasen, abschaltbar.
6. **Örtliche Nebelkörper (aus 1G):** Senken, Schluchten, Tunnelmünder, Methan, Gischt als Dichte im Luftvolumen.

**Dateien:** `weather.ts`, `environment.ts`, `visor.ts`, `dustFront.ts`, `vortex.ts`.
**Abnahme:** Fahrwerte je Wetter unverändert zu heute. `weatherFx: 0` lässt nur Optik weg, nicht die Wirkung.

### 1M Kamera, Wackeln, Bewegungsunschärfe · M

**Ergebnis:** Tempo und Wucht sind körperlich spürbar, das Bild bleibt lesbar.

1. Zufallsruckeln in `Game.ts` (Zeile 1422) durch weiches Rauschen mit Traumawert ersetzen: Schub, Bodenwelle, Treffer, Druckwelle, Böe einzeln gewichtet.
2. Bewegungsunschärfe aus den Vektoren je Pixel statt radialer Tempounschärfe.
3. Kopfträgheit im Cockpit, Federung im Verfolger, Seitenneigung in Kurven.
4. Tiefenschärfe in Einführungsflug, TV-Kamera, Kino-Orbit und Hangar.
5. Regler für Wackeln, Unschärfe und Neigung, jeweils mit Null.

**Abnahme:** Wackeln bei 0 ergibt eine ruhige Kamera. Eigener Pod bleibt bei 500 km/h scharf.

**Umgesetzt am 24.12.2026.** Offen ist die Tiefenschärfe im Hangar, er läuft bis 1P ohne die neue Kette.

### 1N Farbe und Ausgabe · S

**Ergebnis:** Filmischer, nicht übersättigter Look.

1. Tonemapping wählbar: AgX (Standard), ACES, Neutral.
2. Farbkorrektur je Welt mit wenigen Werten: Schwarzpunkt, Farbtemperatur, Sättigung, Kontrast.
3. Bloom nur oberhalb der Belichtungsgrenze, Dithering gegen Farbstufen.

**Abnahme:** Unter 0,5 % ausgebrannte Pixel außer Sonne, Düse, Lava. Kein Filmkorn im Code.

**Umgesetzt am 24.12.2026.** Helligkeit, Kontrast und Sättigung aus 1O sind schon als Regler da.

### 1O Grafikeinstellungen · M

> Erledigt am 26.12.2026 ([Bericht](docs/verlauf/2026-12-26-grafikmenue.md)). TAAU folgt mit der dynamischen Auflösung in 4E.

**Ergebnis:** Neue Stufe **Extrem** für High-End-Rechner und deutlich mehr Regler.

| Gruppe | Neue Optionen |
|---|---|
| Bild | Kantenglättung TRAA/TAAU · Schärfe · Tonemapping · Belichtung · Kontrast · Sättigung |
| Licht | Globale Beleuchtung (aus/GTAO/SSGI) · Kontaktschatten · Schattenweichheit · Kaskadenreichweite |
| Oberfläche | Parallax-Schritte · Verwitterung · Pfützen · Texturklasse Basis/HQ · Reflexionsart |
| Luft und Effekte | Nebelschritte · Nebeldichte · Lichtschächte · Hitzeflimmern · Partikelschatten · Wetterdetail |
| Kamera | Wackeln · Bewegungsunschärfe · Tiefenschärfe · Kameraneigung · Linsentropfen |

1. Felder in `GfxSettings`, `PRESETS`, `sanitizeGfx`, Sofort- oder Neustartwirkung in `LIVE_GFX`.
2. `GfxPanels.tsx` in Reiter gliedern, je Option Kostenhinweis (niedrig/mittel/hoch).
3. Alte Profile über `GFX_REV` weich übernehmen.

**Abnahme:** Niedrig und Mittel nicht langsamer als heute. Pad-Navigation erreicht jede Option (`__padNav.unreachable()` leer).

### 1P Abnahme Teil 1 · L

1. Kontaktbogen aller 17 Strecken, jede Ansicht nach Bewertungsbogen.
2. `npm run check`, `harness:build`, `build:web`, `check:net`, `build` in dieser Reihenfolge.
3. WebGPU und WebGL2 je eine Runde auf `boonta`, `aquilaris`, `magma`.
4. `docs/regeln/grafik.md`, `umwelt.md` und `DESIGN.md` neu fassen, Verlauf schreiben.

**Teil 1 ist fertig, wenn** kein Befund B1 bis B3 mehr sichtbar ist und `classic` ausgebaut werden kann.

**Summe Teil 1:** 10,5 Stunden (2 × XL, 7 × L, 6 × M, 1 × S).

## Anforderungen aus dem Auftrag

| Auftrag | Schritt |
|---|---|
| PBR, Rauheits- und Glanzvariation, Detailnormalen | 1H, 1I |
| Kontaktschatten, Ambient Occlusion, Globale Beleuchtung | 1D, 1E |
| Nässe, Pfützen, Reflexionen | 1H, 1J, 1L |
| Lichtschächte, Nebel, atmosphärische Streuung | 1G |
| HDR-Licht, Belichtung, filmisches Tonemapping | 1F, 1N |
| Verwitterung, Schmutz, Materialmischung, Unregelmäßigkeit | 1H |
| Mehr Einstellungen | 1O |
| Hyperrealistische Shader, Parallax, Bump, Tiefe | 1H |
| Bessere Wettereffekte | 1L |
| Kamerawackeln, Bewegungsunschärfe | 1M |
| Maßstab, Geometrie, Platzierung | Teil 2 (2B, 2C) |

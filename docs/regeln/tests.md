# Prüfungen und Diagnose

Stand 23.12.2026. Aus dem Projektverzeichnis mit `npm ci` starten. Die Befehle verwenden eine POSIX-Shell. Auf Rechnern mit 2 GB RAM die schweren Schritte **nacheinander** ausführen. Vor der Freigabe auch den laufenden Dev-Server beenden.

## Freigabe

```sh
npm run check
npm run harness:build
npm run build:web
npm run check:net
```

**`npm run build` baut dasselbe wie `build:web`, nur nach `dist/`** (4CJ, 01.01.2027, Issue #65). `dist/` ist die Vorschau der Sitzung, und der Host des Auftraggebers lässt Dateien über 25 MiB und alles jenseits von rund 119 MiB still weg. `hostLimit.mjs` meldet das am Ende des Baus. Die Einzeldatei (Issue #42) gibt es nur noch mit `npm run build -- --einzeldatei`.

**Bausätze sind im Web-Bau eigene Dateien** (4CG, Issue #57, 01.01.2027): [kitAssets.mjs](../../tools/kitAssets.mjs) teilt sie in Stücke von höchstens 4 MiB, [kitFile.ts](../../src/game/kitFile.ts) setzt sie im Spiel zusammen. Vorher lag alles in einem Skript von 58 MB, und manche Webhosts nehmen so große Dateien nicht an. Nach Änderungen daran eine Strecke im fertigen Bau laden (`runde.mjs`), der Prüfstand benutzt die Daten direkt.
- **Ganze Runde im fertigen Spiel** (02.01.2027): `runde.mjs <strecke> <sekunden>` rechnet je Bild einen Schritt von 1/60 s. Echte Dauer = Sekunden x 60 / Bilder je Sekunde, dazu rund 45 s Laden. Ein Zeitlimit außen herum (`timeout`) muss darüber liegen, sonst sieht es aus, als hinge der Autopilot. In Ultra reichen 130 s Rennen für eine Runde, das sind vier bis sechs Minuten.

| Befehl | Was er tatsächlich prüft oder erzeugt |
|---|---|
| `npm run check` | `tsc --noEmit -p .`, [Unit-Tests](../../tools/ci/unit.ts), [Pod-Audit](../../tools/ci/pods.ts), [Node-Simulation](../../tools/ci/sim.ts) und [Relay-Test](../../tools/ci/net.mjs). Kein Browser, keine Shaderprüfung. |
| `npm run harness:build` | Fünf HTML-Prüfseiten mit Skripten sowie `texWorker.js` in `tools/harness/out/`. Das Bauen allein führt keine Browserprobe aus. |
| `npm run build:web` | Web-Build in `build/`, mit `npm run preview:web` oder `npm run server` ausliefern. |
| `npm run check:net` | Temporärer Relay, drei Verbindungen, Beitritt, Nachrichten, Uhr, Raumsperre, Verlassen und HTTP. Erlaubt HTTP 404 ohne Web-Build. **Nach** `build:web` im Ergebnis ausdrücklich HTTP 200 verlangen. |
| `npm run build` | Wie `build:web`, aber nach `dist/`, mit Prüfung der Hostgrenze. 26 s auf einer Maschine mit 2 GB. |
| `npm run build -- --einzeldatei` | Offline-Datei `dist/index.html`, über 90 MiB. Auf einer kleinen Maschine bei Bedarf `GOMAXPROCS=2`. |

Die [GitHub-Action](../../.github/workflows/check.yml) läuft bei Pushes auf `dev`, PRs nach `main` und manuellem Start. Sie prüft `check` und beide Produktionsbuilds. Der optionale WebGPU-Job läuft nur bei manueller Auswahl und darf fehlschlagen. Ein Push auf einen Sitzungsbranch löst nicht automatisch die vollständige Abnahme aus.

## Gezielte CPU-Prüfungen

```sh
ONLY='new racers: Cinder' npm run check:unit
POD=cinder npm run check:pods
ONLY='alts: a rival sent' DEBUG=1 npm run check:unit
```

`ONLY` filtert nach Teilzeichenfolge im Testnamen. Null Treffer sind kein Nachweis. `POD` erwartet eine ID. `UPDATE` und `HULL` im normalen Audit **nicht** setzen. Vor dem Aktualisieren einer Messdatei die [Budget- und Hüllenregeln](pods.md) lesen. Gezielte Läufe ersetzen `npm run check` nicht.

Die Standard-Simulation fliegt pro Strecke 45 simulierte Sekunden mit elf KI-Pods. Das Startfenster wandert je Strecke um drei Plätze über den **gesamten** Kader. Die 14 in [routeRacer](../../tools/ci/roster.ts) betreffen nur die historische Bezugswahl für die isolierte Routenmessung. `ROSTER_OLD=1` verwendet dagegen die ersten zehn Modelle und den ersten Pod ein zweites Mal.

```sh
# Nach npm run check, solange das Simulations-Bundle aktuell ist:
TRACK=reef SECS=150 SEED=1234567 node tools/ci/out/sim.mjs
```

`TRACK` ist eine Strecken-ID. Immer die Ergebniszeile des Kurses mitlesen: Ein unbekannter Filter kann alle Strecken überspringen. Ein Einzelaufruf startet den Zufallsstrom neu. Der Gesamtlauf teilt ihn über mehrere Kurse. „taken“ zählt Einfahrten, „left at its end“ den vom Simulator erfassten Wechsel zurück. Die Differenz bei Ablauf der Zeit ist allein kein Beleg für feststeckende Gegner.

## Streckenwerkzeuge

Die Helfer werden nicht alle von `check` gebaut. Nach Änderungen an den Quellen neu bündeln. `out/` ist nicht versioniert.

```sh
for name in routes info map altplan outlines outlineSim; do
  npx --no-install esbuild "tools/ci/$name.ts" --bundle --platform=node --format=esm \
    --outfile="tools/ci/out/$name.mjs" --log-level=error || exit 1
done
node tools/ci/out/info.mjs frost
node tools/ci/out/routes.mjs howler 0
node tools/ci/out/map.mjs oovo
```

- [routes.ts](../../tools/ci/routes.ts) schickt einen einzelnen Referenzgegner gezielt durch jeden Abzweig und über die Hauptlinie. Zweites Argument: Offset zum Referenzmodell, kein `PODS`-Index. `DID NOT TAKE IT`, `CRASHED` und `NEVER CAME OUT` auswerten, nicht nur den Exitcode. Eine nicht angetretene Route hat keinen belastbaren Zeitgewinn.
- `info` beschreibt den gebauten Kurs. `map` schreibt `tools/harness/out/map.html`. `outlines` erzeugt die Umrissübersicht, `outlineSim` vergleicht Kurse paarweise. Bei einer neuen Linie auch die Liste der tatsächlich gebauten Alternativen und die Gabelungen auf der Karte kontrollieren.
- [altplan.ts](../../tools/ci/altplan.ts) schlägt Alternativen vor, ändert `data.ts` nicht. Beispiel nach dem Bündeln: `node tools/ci/out/altplan.mjs oovo deck forks=1`. Beim Kandidatenvergleich `gain=1` verwenden. Die endgültige Gegenprobe ist der [gebaute Kurs](strecken.md) mit allen Nebenstrecken.

## Messlauf

Seit 24.12.2026. `?bench=boonta` startet ihn sofort, `&secs=20` verkürzt ihn. Im Spiel: Einstellungen → „Messlauf (1 Minute)“. Die Simulation rückt je Bild um genau 1/60 s vor, ein Autopilot fliegt, der Zufall ist fest. Vor einem Vergleich beide Läufe mit denselben Grafikwerten und derselben Fenstergröße ausführen. Die GPU-Zeiten gelten für das ganze Bild und je Szenendurchgang, sie wechseln sich von Bild zu Bild ab. Ohne Grafikkarte sagen die Werte nichts über die Bildrate.

Schnelle Shaderprobe ohne Grafikkarte: `game.html?engine=next&fast` lädt die kleinste Welt mit zwei Gegnern (rund 90 s statt über 5 min). Nur für Shader, Texturzahl und Schattenlage, nicht für Bildurteile. `ao=0|1`, `contact=0|1` und `ssgi=0|1` schalten einzeln, `post=ground` zeigt den Puffer aus Verdeckung (rot) und Kontaktschatten (grün).

Bildkosten ohne Grafikkarte (24.12.2026): `magma` 7 bis 10 s je Bild, `boonta` 25 s. TRAA braucht zwölf Bilder je Aufnahme, `&aa=none` nur zwei. Für Vergleiche einzelner Effekte deshalb `magma` mit `&fast&aa=none` nehmen und den Check nicht gleichzeitig laufen lassen.

Prüfseite der neuen Kette: `game.html?engine=next`, dazu `&post=velocity`, `&post=surface` oder `&post=normal` für den Inhalt des Vorpasses und `&aa=none|fxaa|smaa`.

## Check auf mehreren Kernen

[parallel.mjs](../../tools/ci/parallel.mjs) verteilt dieselben Prüfungen wie `npm run check` auf die Kerne und meldet einen Fehler, wenn ein Modultest fehlt oder doppelt läuft:

```sh
node tools/ci/parallel.mjs            # 258 s statt über 16 min auf der CPU-Sandbox (10 Kerne)
SHARD=0/8 npm run check:unit          # nur ein Achtel der Modultests
```

Jeder Teil braucht bis zu 1,2 GB. Unter 6 GB Speicher weiter `npm run check` nehmen. `gates.sh` wählt selbst.

## Speicher der Skripte

`.npmrc` gibt Node einen Kurzzeitspeicher von 1 MB, sonst beendet eine Maschine mit 2 GB `npm run build` (Spitze 1,26 statt 1,32 GB, mit 4 MB brach einer von zwei Läufen ab). Simulationen werden damit etwa halb so schnell. Für den großen Check deshalb überschreiben:

```sh
npm run check --node-options=--max-semi-space-size=16
```

## Render-Sandboxes

Seit 26.12.2026 zwei Maschinen des Auftraggebers, beide Debian 13 und dauerhaft. Zugangsdaten gibt er im Chat, sie gehören **nicht** ins Projekt. Einrichtung und Befehle stehen auf jeder Maschine in `/root/RENDER.STATE.md`.

| Maschine | Ausstattung | Aufgabe |
|---|---|---|
| GPU | 10 Kerne, 16 GB, Radeon Pro VII (RADV) | Alle Bildproben in voller Güte, Zeitmessungen |
| CPU | 10 Kerne, 24 GB | Pflichtprüfungen (`/root/bin/gates.sh <SHA>`, rund 6 min), einzelne Modultests, Bildumwandlung |

Ohne diese Maschinen, auf jedem Rechner mit `npm ci`: `bash tools/harness/gates.sh <SHA>` prüft einen veröffentlichten Commit in einem eigenen Arbeitsbaum. Der zweite Agent (Teil 3) hat eine eigene Maschine.

```sh
LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw bash tools/harness/ab.sh name 5201 "engine=next&aa=smaa&sh=3&sd=2&tex=1024&rs=1&vol=3" boonta start "<Code für ein zweites Bild>"
```

Unter Linux braucht Chromium für WebGPU genau `--enable-features=Vulkan --use-angle=vulkan`, `LIVE_GPU=1` setzt das. Ein Bild kostet 30 bis 40 s ab Start, jedes weitere 3 bis 4 s. Sechs Sitzungen nebeneinander liefen ohne Speichermangel. Zeitmessungen nur ohne zweite Sitzung.

Bildproben auf der Grafikkarte des Auftraggebers **nicht** mehr anfordern (Vorgabe 25.12.2026). Leistung wird erst im Optimierungsteil gemessen, bis dahin meldet er starke Einbrüche selbst.

**Güteklassen der Texturen:** `npm run build -- --einzeldatei && node tools/harness/klassen.mjs` startet die Einzeldatei als Datei, vom Server ohne `hq/` und mit `hq/`.

### Fahrbahnränder messen

```sh
node tools/harness/build.mjs game
LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw node tools/harness/rand.mjs --out /root/out/rand --side 9          # alle Strecken, 140 s
LIVE_GPU=1 PLAYWRIGHT_DIR=/root/pw node tools/harness/rand.mjs --out /root/out/rand boonta oovo       # einzelne
```

Schreibt `rand.json` und je Strecke einen Bogen mit zehn Stellen. Exit 1, sobald eine Stelle über 6 m liegt.

## Nur schneller, nicht anders

Seit 30.12.2026. Für Umbauten, die nur Tempo bringen sollen:

```sh
npx esbuild tools/ci/gleich.ts --bundle --platform=node --format=esm --outfile=/tmp/gleich.mjs --log-level=error
node /tmp/gleich.mjs boonta jungle      # mit altem und neuem Stand: gleiche Prüfsummen = gleiches Land, Zeiten je Abschnitt
```

- In der Prüfseite vergleicht `?landcheck` den Worker mit dem Hauptthread, eine Zeile je Strecke („gleich“ oder „ANDERS“).
- [ladeprofil.mjs](../../tools/harness/ladeprofil.mjs) zeigt, welche Funktion beim Laden wie lange rechnet, [ruck.js](../../tools/harness/ruck.js) die langsamen Bilder im Flug.
- **Modultests laufen synchron.** Ein `async`-Test meldet nie einen Fehler.

## Texturgrenze

WebGPU erlaubt 16 Texturen und 16 Sampler je Shader-Stufe und zeichnet ein Material darüber **nicht**, ohne Hinweis im Spiel. [shaderlimits.ts](../../tools/ci/shaderlimits.ts) zählt jede Welt mit Ultra, SSGI und beiden Schattenlampen und ist der letzte Test in `npm run check`. Einzeln, mit Liste der Bindungen:

```sh
npx esbuild tools/ci/shaderlimits.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/shaderlimits.mjs --log-level=error
THEME=desert node tools/ci/out/shaderlimits.mjs
```

Der Test schreibt Shader, übersetzt sie aber nicht. Schreibfehler im WGSL zeigt erst eine echte Bildprobe oder `live.mjs start … dry wgsl`.

## Abnahmeproben

[proben.mjs](../../tools/harness/proben.mjs) misst, was der Plan für 1D, 1F, 1G und 1M verlangt, vergleicht mit den Grenzen und gibt je Probe eine Zeile aus. Läuft ohne Umgebungsvariablen unter Windows, Linux und macOS und lädt Playwright bei Bedarf selbst.

```sh
npm run proben              # alle, echte Grafikkarte, Bericht in User_Uploads/Bildproben/<JJMMTTSS>/
npm run proben 1G           # nur die Kosten der Luft bei 2560 x 1440
node tools/harness/proben.mjs 1D --software --rs 0.35     # Sandbox, rund 2 bis 5 min je Probe
```

| Probe | Gemessen wird | Grenze |
|---|---|---|
| 1D | Licht im Hauptbild mit und ohne Verdeckung, nur Flächen mit über 50 % Sonnenanteil | unter 2 % |
| 1F Kugel | Sonne des Himmelsfotos in der Chromkugel gegen die Schattenrichtung, Tag, Abend, Morgen | unter 2° |
| 1F Überblendung | Helligkeit des fertigen Bilds über die Tageszeiten | unter 0,3 EV je Schritt |
| 1G | GPU-Zeit der Luft: Strahlen allein und Unterschied des ganzen Bilds, der größere Wert zählt | unter 1,2 ms |
| 1H | GPU-Zeit mit und ohne Material-Kern, dazu Vorpass, Hauptbild und Rest des Bilds | Richtwert 1,0 ms |
| 1M | Kanten des eigenen Pods mit und ohne Unschärfe im selben Moment | mindestens 85 % |

In der alten Sandbox (2 GB) nie zwei Läufe gleichzeitig. 1G und 1H gelten nur auf einer Grafikkarte, sonst meldet die Probe „offen“.

## Offene Prüfsitzung

Seit 25.12.2026. Für Bildproben ohne Grafikkarte: Die Seite wird einmal geladen, jedes weitere Bild kostet Sekunden bis wenige Minuten.

```sh
node tools/harness/build.mjs game
node tools/harness/live.mjs start "engine=next&tex=256&rs=0.45" 1280x720 &   # „Hoch“, `&ultra` für Ultra, `&fast` für reduziert
node tools/harness/live.mjs shot boonta start tools/harness/out/live/a.jpg
node tools/harness/live.mjs eval "g.applyLiveGfx({ ...g.profile.gfx, ao: false })"
node tools/harness/live.mjs stop
```

1. Die Seite ist fest 1280 x 720 groß. Kleinere Fenster zeigen nur einen Ausschnitt, die Kosten senkt `rs`.
2. `start … dry` und danach `limits "<parameter>"` zählt die Texturen je Shader-Stufe in jeder Welt, ohne zu übersetzen oder zu zeichnen. Über 16 zeichnet WebGPU das Material gar nicht.
3. Während einer Aufnahme nichts anderes starten. Am 25.12.2026 stand die Sandbox bei `rs=0.45` mit zwölf Bildern je Aufnahme still, 33 MB Speicher waren frei. Sicher liefen `rs=0.3` und `aa=none`.
4. Schattenstufe mit `sh=0..3` setzen, ohne Angabe gilt 1. Das Spiel nutzt auf „Hoch“ 2 und auf Ultra 3, erst dort werfen die Lampen des Rennens Schatten.
5. `sh tools/harness/guard.sh 60 &` daneben starten: beendet den Browser, bevor die Sandbox stillsteht.
6. Vor dem Neustart `stop` abwarten. Ein alter Prozess hält sonst den Port 5199.

## Vergleich mit Ausgangslage und Demo

Seit 24.12.2026. `ref.mjs` nimmt je Strecke vier feste Ansichten auf und legt sie neben die Ausgangslage und das passende Demo-Bild. Braucht Playwright mit Chromium **außerhalb** des Projekts:

```sh
npm i --prefix /tmp/pw playwright && npx --prefix /tmp/pw playwright install chromium
node tools/harness/ref.mjs boonta                       # vier Ansichten, Bogen und JSON
node tools/harness/ref.mjs boonta --only start          # nur eine Ansicht
node tools/harness/ref.mjs boonta --query probe         # mit Chromkugel, Graukugel und Maßfigur (1,8 m)
node tools/harness/ref.mjs boonta --query engine=classic  # alte Kette statt der neuen
node tools/harness/ref.mjs boonta --note start=2,2,2,1,1,1,2,2,1,2 --block start=flaches-licht
```

1. Ergebnis: `tools/harness/out/ref/<strecke>.jpg` und `.json`. Der Harness wird vorher neu gebaut (`--no-build` schaltet das ab).
2. Ansichten: `start` Startplatz, `tempo` Verfolger mit 110 m/s auf dem ruhigsten Stück des ersten Drittels, `kurve` Cockpit vor der engsten offenen Kurve, `landschaft` Blick neben der breitesten offenen Stelle. Die Punkte werden aus dem Kurs berechnet und bleiben gleich, solange der Verlauf gleich bleibt.
3. Gemessen werden ausgebrannte und schwarze Flächen, Helligkeitsspanne in EV, Sättigung, Kantenschärfe gegen die Demo, Pipelines und **Texturen je Shader-Stufe**. Über 16 Texturen, bei Konsolenfehlern oder fehlendem Bild endet der Lauf mit Exit 1.
4. Die zehn Noten (0 bis 3) vergibt ein Mensch oder Agent nach Augenschein. Sie gehören zu genau einem Bild und verfallen mit der nächsten Aufnahme. Bestanden ab 24 von 30 Punkten, ohne Null und ohne Eintrag der Sperrliste.
5. Fehlt die linke Spalte, nimmt das Werkzeug sie mit `engine=classic` selbst auf. `REF_GPU=1` verwendet die echte Grafikkarte statt SwiftShader. Ein voller Lauf dauert in der Sandbox etwa 5 min, beim ersten Mal 10 min.

## Browser-Harness

`npm run harness:build`, danach `node tools/harness/shot-server.mjs`. Der lokale Server auf `http://127.0.0.1:5174/` liefert die Dateien **direkt unter ihrem Namen**. Die Wurzel zeigt nur eine Textmeldung. Bei Änderungen die betroffenen Seiten neu bauen und laden.

| Seite | Beispiel in der Browserkonsole | Aussage |
|---|---|---|
| `pods.html` | `await show(25)` und `await show(25, 0.15, 3, { both: true })` | Cinder intakt und beschädigt, Zustand als Anteil 0 bis 1. `statsAll()` zählt alle Modelle. |
| `lineup.html` | `factoryFrame('cinder')` | Deterministisches Werksbild nach ID. Die Seite gehört Teil 3, `?webgpu` angeben, solange sie WebGL2 noch kennt. |
| `game.html?pod=cinder&tex=256` | `await track(6, 'plough_2566_0_93_1_1_0_1')` | Fahrt auf Oovo IV. `track` braucht den **Index** in `TRACKS`. |
| `smoke.html` | `window.smokeProbe` | Abgas- und Rauchproben, einschließlich des erkannten Backends. |
| `portal.html` | `window.portalProbe` | Lichtverlauf beim Portalübergang. `peak`, `rise` und die Wertereihe vergleichen. |

In `game.html` verändert `?ultra` unter anderem die Qualität, der Harness setzt aber eigene Werte für Skalierung, Schatten und Texturen. Nicht als Messung des unveränderten Spielprofils ausgeben. `?nophoto` überspringt Fotosets. Für Vergleiche die vollständige URL, Strecke, Ansicht, Auflösung, Renderer und Revision angeben.

**Sichtbarkeit:** `game.html?field&nophoto&tex=256&rs=0.32&sd=0&vol=0&wx=clear&tod=day` laden. Nach `await track(0, 'a')` in der angehaltenen Szene `fieldFrame(230)` aufrufen. Die beiden Bilder sollen sich nicht unterscheiden. Weitere Perspektiven im [Feldvergleich](../verlauf/2026-12-23-rueckblick-und-licht.md). Für die Identifikation eines fehlerhaften Meshes vergleicht [pdbg.mjs](../../tools/harness/pdbg.mjs) dieselbe Perspektive mit ein- und ausgeblendeten Materialien.

**Audio:** In `game.html` mit Audiofreigabe `await pauseExitProbe()` ausführen. Das Ergebnis muss einen geschlossenen Kontext ohne unbehandelte Ablehnung zeigen. `await soundProbe(24000)`, `await soundProbe(44100)` und `await soundProbe(48000)` prüfen den Mix bei verschiedenen Abtastraten. Messwerte sind kein Hörurteil.

## Test-Setup für WebGPU und UI

Der separate [GPU-Check](../../tools/ci/gpu.mjs) benötigt Puppeteer, dessen Chrome und die Systembibliotheken. Puppeteer ist keine Projektabhängigkeit. Das Beispiel verwendet die mit Node 20 geprüfte Version außerhalb des Checkouts und lädt nur den Frostspalt-Ring:

```sh
PUPPETEER_DIR=$(mktemp -d)
npm install --prefix "$PUPPETEER_DIR" puppeteer@24.37.5
PUPPETEER_DIR="$PUPPETEER_DIR" TRACKS=1 QUERY='?tex=256' npm run check:gpu
```

`TRACKS` ist hier eine durch Kommas getrennte Liste nullbasierter Indizes, keine Anzahl. Der Check baut die Spiel-Prüfseite selbst. Die Prüfung auf Konsolen- und Shaderfehler ersetzt keinen Bildvergleich und keinen Hardware-Benchmark.

Für die Oberfläche existieren [pui.mjs](../../tools/harness/pui.mjs) und [ppad.mjs](../../tools/harness/ppad.mjs). Sie importieren Puppeteer direkt und brauchen eine passende Modulauflösung, anders als `check:gpu`. Layout, Fokus und `window.__padNav.unreachable()` im tatsächlichen Menü beurteilen. Bei simulierten Eingaben auf eine verarbeitete Eingabeflanke warten, nicht auf eine feste Pause. [Frühere Browserproben und Sonderfälle](../verlauf/archiv/handbuch/regeln/tests.md)

## Bei Doku-Änderungen

1. Lokale Links und Bildpfade einschließlich der Archive relativ zur jeweils verlinkenden Datei auflösen. Bei verschobenen Berichten den [aktuellen Index](../verlauf/README.md) und das [Archivregister](../verlauf/archiv/README.md) vergleichen. Historische Belege nicht auf den aktuellen Sitzungsstand umbiegen.
2. Spielzahlen aus `PODS`, `TRACKS`, `THEMES` und den tatsächlich verwendeten IDs ableiten. Der Pilotenkatalog ist nicht die Auswahlliste. Befehle mit [package.json](../../package.json) und dem [Workflow](../../.github/workflows/check.yml) abgleichen.
3. Offene technische Aufgaben mit Codepfad oder Messung belegen. Abgeschlossene Schritte, Einzelbeobachtungen und Geräteeindrücke in den datierten Bericht übernehmen, nicht in die aktive Aufgabenliste.
- **Asynchrone Tests** (02.01.2027, 2QH): `test()` wartet auf sie, die Zusammenfassung kommt erst danach. Nach einem neuen Test einmal absichtlich eine falsche Zahl einsetzen und sehen, dass er rot wird.
- **`gates72.txt` und Vorgänger zeigen nicht jeden Fehler:** Steht bei einer Testgruppe `exit 1` ohne `FAIL`, ist sie abgestürzt. Dann das volle Protokoll lesen (`/root/gate72_node_tools_ci_parallel.mjs.log`).

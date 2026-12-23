# Podracer: Hyperspeed Legends

Podracer-Rennspiel im Stil von *Star Wars Episode I: Racer*. Läuft komplett im Browser mit **WebGPU** (automatischer **WebGL2-Fallback**) – als einzelne, offline lauffähige HTML-Datei oder als statischer Web-Build.

## Schnellstart

```bash
npm install
npm run dev        # Entwicklungsserver
npm run build      # dist/index.html (alles inline, offline lauffähig, ca. 27 MB)
npm run build:web  # build/ für einen Webserver (92 Dateien, ca. 21 MB)
```

- **Einzeldatei:** `dist/index.html` direkt im Browser öffnen. Unten rechts im Rennen steht der aktive Renderer (`WebGPU` oder `WebGL2`).
- **Web-Build:** `build/` auf einen beliebigen statischen Webspace hochladen (funktioniert auch im Unterordner; lokal testen mit `npm run preview:web`). Beim Start lädt nur der Code (ca. 0,9 MB gzip), Streckentexturen folgen bei Bedarf.
- **Schnellere Folgestarts:** Aufbereitete PBR-, Foto-, Wolken-, Makro-, Relief-, Geröll-, Wasser- und Lavakarten liegen im IndexedDB-Cache (`?nocache` umgeht ihn).

## Umfang auf einen Blick

- **25 Racer** (alle freigeschaltet, frische Profile starten im **Varden IV**; bestehende Spielstände bleiben erhalten), 23 eigene Triebwerksstile mit passendem Stereo-Sound, eigene Cockpits, Piloten, 3D-Scheinwerfer und Schadensmodelle.
- **17 Strecken** (9 Rundkurse, 8 Sprints, 11,5–17,3 km) auf 8 Welten / 9 Themes – **alle 17** mit 1–4 Selbstkreuzungen und 2–3 langen Nebenstrecken.
- **Rennmodi:** Einzelspiel (1–7 Runden, 0–10 Gegner, 4 Schwierigkeitsstufen), **Splitscreen** (2 Spieler, WebGPU) und **Online** (bis 4 Spieler über eigenen Relay-Server).
- **7 Kameras:** Verfolger, Verfolger (fern), Cockpit, Motorhaube, TV-Kamera, Kino-Orbit und Rückansicht (plus Rückansicht zum Halten).

## Steuerung

| Aktion | Tastatur (Standard) | Gamepad |
|---|---|---|
| Schub | `W` | RT |
| Umkehrschub / Bremse | `S` | LT |
| Links / rechts lenken | `A` / `D` | linker Stick |
| Boost | `Shift` | A |
| Luftbremse / Sliden | `Leertaste` | B / LB / RB |
| Neigung (Nase runter) | `↑` | rechter Stick vor |
| Anheben (Nase hoch) | `↓` | rechter Stick zurück |
| Rolle links / rechts (90°) | `←` / `→` | rechter Stick links / rechts |
| Reparatur (bremst ab) | `R` | X |
| Ansicht wechseln | `C` | Y |
| Rückansicht (halten) | `V` / `B` | R3 (rechter Stick-Klick) |
| Zurück auf die Strecke (Reset) | `⌫` Rücktaste | Back / Select |
| Pause (fest) | `Esc` / `P` | Start |

- **Frei belegbar:** *Einstellungen → Steuerung* (14 Aktionen). Tastatur-Vorlagen: **Standard** (oben) und **Klassisch** (Pfeile lenken/Schub, `I`/`K` Neigen/Anheben, `J`/`L` Rolle). Für Gamepads gibt es getrennte Belegungen für **Spieler 1 | Spieler 2**.
- **Menüs & Hangar:** Alle Menüs funktionieren per Gamepad (Steuerkreuz/linker Stick bewegen, **A** wählen, **B** zurück, **Start** starten/weiter, **LB/RB** verlassen Regler/Listen seitlich). Im Hauptmenü wechseln `←`/`→` den aktiven Pod; oben rechts liegen Ton und Vollbild. Im Hangar dreht Ziehen mit der Maus oder der **rechte Stick** den Pod (Rad = Zoom, Doppelklick = Reset).
- **Intro-Flug:** Vor dem ersten Start fliegt die Kamera in Schleife über die Strecke (145 m/s, 20–35 m hoch). „Rennen starten", `Enter`, `Leertaste` oder Gamepad **A**/**Start** schneidet auf den Countdown. Bei „Neustart", „Nochmal" und Online entfällt der Flug.
- **Reset:** Setzt den Pod nach 0,8 s an die letzte sichere Stelle (35 m/s, 2,2 s Schutz, 3 s Abklingzeit). Zustand, verlorene Teile, Hitze und ein Boost-Ausfall bleiben erhalten. Nach 3 s Stillstand oder Falschfahrt blendet das HUD die Taste ein.
- **Rückwärtsfahren:** Lenkt wie ein Auto im Rückwärtsgang (das Heck schwenkt zur gelenkten Seite).

### Flugmanöver, Boost & Schaden

- **Slide / Drift:** `Leertaste` halten + lenken. Die Haftung gibt weich nach; füllt sich der Balken unter der Fluglage-Anzeige gelb, gibt Loslassen mit Schub einen kurzen Extra-Schub (bis +7 m/s).
- **Springen & Tauchen:** `↓` hebt die Nase (+1,6 m Schwebehöhe, 13–24 % weiterer Sprung). `↑` drückt den Pod tiefer (−0,45 m, mehr Haftung, schnellere Landung). Normale Rampen tragen ~90–125 m (mit Boost ~100–160 m). Ein **Weitsprung** (Lücke > 90 m) braucht volles Tempo – wer an einer Lücke > 50 m zu tief ankommt, prallt an die Klippe. Ein **Abwurf** fällt 12–18 m tiefer ab.
- **Messerflug (90°-Rolle):** `←`/`→` schrumpft die Breite auf bis zu 22 %. Die Achsen drehen mit: `↓`/`↑` lenken (mit +45 % mehr Wirkung), `A`/`D` steuern die Höhe.
- **Boost & Hitze:** `Shift` baut Boostdruck sanft auf (und wieder ab). Ab 70 % Hitze warnt ein schneller und höher werdender **Boost-Alarm**; ab 80 % ist der Balken schraffiert. Bei „MAX" sind bis zu 3 s **Überziehen** auf Kosten des Rumpfs möglich, danach folgt Überhitzung bis zur Marke „BEREIT" (55 %). Klima, Tageszeit und Wetter ändern nur die Boost-Hitze (±25 % max.), nie die Kraft.
- **Boost-Ausfall:** Fällt ein Triebwerk unter **28 %** oder beide unter **38 %**, schaltet der Nachbrenner ab (`BOOST DEFEKT`, Warnton, blinkende Cockpit-Lampe). Beide Triebwerke mit `R` auf **≥ 45 %** reparieren (oder Crash-Respawn), um ihn wieder freizuschalten.
- **Schadensmodell & Rauch:** Jeder Racer hat eigene Panzerzonen (`front`, `side`, `top`, `belly`, `heat`; Wandtreffer > 30° zählen als `front`) und verliert bei **50 / 35 / 20 %** eigene Bruchteile sowie größere gebogene Karosseriebleche über sichtbarer Unterstruktur (max. 128 liegenbleibende, kollisionsfreie Trümmerteile; max. 15 % Verlust je Fahrwert). Verlorene Teile kehren erst beim Crash-Respawn zurück; die Energiebrücke bleibt auch bei Instabilität sichtbar. Drei Käfige (je 144 Punkte) verformen sich bei Treffern. Unter **78 %** HP beginnt jedes Triebwerk zu rauchen und zieht bei schwerem Schaden eine dichte Rußfahne mit Flammenzungen.
- **Rammen:** Der Gerammte zahlt das Dreifache des Rammenden (auf dem getroffenen Triebwerk; unter 5 m/s ohne Schaden). Treffer zeigen Funken, Stichflamme, Treffermarke und eine kurze HUD-Zeile.
- **Schwerelosigkeit (Oovo IV, Henker-Sprint):** In den Zero-G-Röhren zieht eine Feder den Pod zur Mittelachse (Fahrbahn bleibt fest); Lenken und `↑`/`↓` verschieben den Zielpunkt, die Nase folgt der Röhre. Sechs Asteroidentypen treiben kontinuierlich entlang der gesamten Röhre entgegen (begleitet von kleinen, kollisionsfreien Trümmerbrocken).

### Untergründe

Haftung und Höchsttempo gelten nur am Boden (nicht in der Luft oder in Zero-G).

| Untergrund | Haftung | Höchsttempo | Boost-Hitze |
|---|---|---|---|
| Rennpiste, Fels, Plateau, Riff-Fels, Stationsdeck | 100 % | 100 % | normal |
| Basalt | 100 % | 100 % | +10 % |
| Waldboden, Kristallfeld | −2 % | 100 % | normal |
| Lavakruste | −3 % | 100 % | +30 % |
| Sand / Geröll, Mondstaub / Strand | −10 % | −2 % / −3 % / −4 % | normal |
| Aschefeld | −10 % | −5 % | +10 % |
| Schnee | −14 % | −3 % | −10 % |
| Dünen (tiefer Sand) | −15 % | −9 % | normal |
| Schlamm | −20 % | −12 % | normal |
| Sumpf | −6 % | −8 % | normal |
| Pulverschnee (1–3 m 3D-Wehen) | −22 % | −14 % frisch / −1 % im Graben | −10 % |
| Eis, Eissee (rutscht stark nach) | **−55 %** | 100 % | −10 % |
| Meer (Aquilaris) / Spiegelsee | −4 % / −5 % | 100 % | −10 % / −5 % |
| Methansee | −5 % | −4 % | +15 % |
| Lavasee (mit Plasma-Hitzeschild) | −5 % | 100 % | **×4,5** (sehr kurzer Boost) |

In Sand, Dünen, Strand, Asche (verwehen nach ~40 s) und Mondstaub (bleiben das ganze Rennen) hinterlassen Pods Fahrspuren; mit **Dynamik: Sand, Wasser, Lava** zusätzlich 3D-Furchen, Wellen/Kielwasser und aufreißende Lavaschollen. Auf Pulverschnee-Feldern pflügen Pods echte Gräben, die bei Schneeböen langsam wieder zuschneien. Offene Naturpassagen werden von Felsreihen (mit weichen Übergängen und Buchten) statt Leitplanken begrenzt; Seen und Plateaus tragen Baken mit Energiefeld.

## Strecken (17)

Jede Strecke hat 2–3 lange **Nebenstrecken** (violett auf Karte/Minimap, mit Pfeiltafel und Flutlicht markiert): Hochbahn, Stollen, Seitenschlucht oder Seeröhre. Abkürzungen sind bernsteinfarben, Höhlenabzweige cyan, Brücken dunkel umrandet.

| # | Strecke | Welt (Theme) | Typ | Länge | Kreuz. | Nebenstrecken / Besonderheiten |
|---:|---|---|---|---:|---:|---|
| 0 | Boonta-Kessel | Tatooine (`desert`) | Rundkurs | 13,3 km | 3 | Seitenschlucht, Hochbahn, 1 Abkürzung |
| 3 | Dünenpass-Sprint | Tatooine / Rote Tafelberge (`mesa`) | Sprint | 13,6 km | 2 | Seitenschlucht, Stollen |
| 9 | Mos-Espa-Arena | Tatooine (`desert`) | Rundkurs | 13,5 km | 2 | Hochbahn, Stollen, 1 Abkürzung |
| 1 | Frostspalt-Ring | Ando Prime (`ice`) | Rundkurs | 15,0 km | 3 | Seitenschlucht, Hochbahn, 1 Abk., Eishöhle (1 Abzw.), Pulverschnee, Eissee |
| 10 | Heulerschlucht-Sprint | Ando Prime (`ice`) | Sprint | 14,8 km | 3 | Hochbahn (2,9 km, längste), Stollen, Eishöhle (1 Abzw.), Pulverschnee |
| 2 | Magma-Inferno | Vulkanwelt (`lava`) | Rundkurs | 14,8 km | 3 | Lavaröhre (Stollen), Hochbahn, 1 Abk., Höhle (2 Abzw.), Lavasee |
| 13 | Aschefall-Sprint | Vulkanwelt (`lava`) | Sprint | 14,7 km | 4 | Seitenschlucht, Hochbahn, Höhle (2 Abzw.), Lavasee |
| 4 | Dschungelfluss-Sprint | Dschungelmond (`jungle`) | Sprint | 14,4 km | 3 | Hochbahn, Seitenschlucht, Karsthöhle (1 Abzw.), Sumpf |
| 14 | Kronendach-Ring | Dschungelmond (`jungle`) | Rundkurs | 15,6 km | 4 | Kronenpfad, Wurzelstollen, Farnklamm, Wurzelhöhle (2 Abzw.), Weitsprung, Abwurf |
| 5 | Aquilaris-Küstenlauf | Aquilaris (`aquilaris`) | Rundkurs | 15,0 km | 3 | Seebrücke (Hochbahn), Seeröhre, Unterwassertunnel |
| 15 | Hufeisenriff-Sprint | Aquilaris (`aquilaris`) | Sprint | 16,8 km | 3 | Riffsteg, Riffkanal, Lagunenröhre, Tiefseeröhre + Glaskuppel (38 m), Weitsprung, Abwurf |
| 6 | Oovo-IV-Gefängnis | Oovo IV (`oovo`) | Rundkurs | 17,3 km | 3 | Kraterquerung, Alter Stollen, 1 Abk., Block 07 (432 m), Erzkaverne (1 Abzw.), 2 Zero-G |
| 12 | Henker-Sprint | Oovo IV (`oovo`) | Sprint | 11,5 km | 1 | Stollen, Hochbahn, Block 12 (264 m), Erzkaverne, 2 Zero-G |
| 7 | Kristallschlucht-Sprint | Kristallschluchten (`crystal`) | Sprint | 16,0 km | 3 | Kehrenklamm, Kristallstollen, Schluchtbahn, Wendelhöhle (2 Abzw.), Weitsprung, Abwurf |
| 16 | Prismen-Ring | Kristallschluchten (`crystal`) | Rundkurs | 16,4 km | 4 | Splitterklamm, Gratbahn, Prismenstollen, Kristalldom (1 Abzw.), Weitsprung, 2 Abwürfe |
| 8 | Malastare-100-Sprint | Malastare (`malastare`) | Sprint | 14,4 km | 4 | Raffineriebrücke, Förderstollen (2,5 km), Sumpfklamm, Weitsprung, Abwurf |
| 11 | Methan-Derby | Malastare (`malastare`) | Rundkurs | 15,6 km | 4 | Pipeline-Trasse, Nordklamm, Pumpstollen, Gasspeicher-Kaverne (1 Abzw.), Weitsprung, Abwurf |

**Gefahren & Set-Pieces:** markierte Hindernisse (Kisten und kleine Felsen `r < 2,9 m` zerstörbar), Leitplanken mit Plasma-Energiefeld, Rotoren & Schwenkbrücken, 3-spurige Panzerschleusen, rollende Felsen, einstürzende Fels-/Eisbögen, Geysire/Lava-Schlote, massive Überkopf-Traversen/Bögen, Tunneldecken (oben befahrbar) und Zero-G-Röhren.

## Hangar & Anpassung

- **Lackierung:** 3 freie Farben (Primär, Sekundär, Glühen), 6 Muster (Klassik, Streifen, Flammen, Rennringe, Chevron, Rallye), 3 Finishes (Klarlack, Metallic, Matt), 8 Vorlagen + Werk, 6 **Spinner**-Muster (Werk, Spirale, Warnring, Komet, Turbine, Eiskern; öffnet die Rotor-Nahansicht).
- **Style-Teile (rein optisch):** je 12 Optionen für **Finnen**, **Einlass**, **Düse** und **Kanzel** sowie 4 Optionen für **Lack der Teile** (Werk, Farbe 1, Farbe 2, eigene Farbe). Gegner tragen ausgeloste Style-Teile.
- **Sichtbares Tuning:** 7 Werte (Stufe 0–5); ab Stufe 2 wird ein kleines, ab Stufe 4 ein großes Tuning-Teil angebaut.
- **Vorschauen:** **Pilot → Nahansicht** und **Schadens-Vorschau** (zeigt Verformung und Bruchteile bei 50 / 35 / 20 %).

## Multiplayer

### Splitscreen (2 Spieler, ein Bildschirm)
- **Voraussetzung:** **WebGPU** (unter WebGL2 ist der Menüpunkt mit Hinweis gesperrt). Kaskaden-Schatten und *Dynamik: Sand, Wasser, Lava* sind im Splitscreen automatisch aus; das gespeicherte Profil bleibt unverändert.
- **Geräte:** Spieler 1 Tastatur (+ erstes Gamepad bei zwei Pads), Spieler 2 ein Gamepad (keine geteilte Tastatur). „⇄ Tauschen" wechselt die Zuweisung. Fällt ein Gamepad aus, pausiert das Rennen mit Hinweis.
- **Ablauf:** „Übereinander" (Standard) oder „Nebeneinander", eigener Hangar und eigene Pad-Belegung für Spieler 2, 0–10 Gegner. Das Rennen endet, wenn beide im Ziel sind (spätestens 45 s nach dem ersten). Keine Bestzeiten. (Im Pausemenü wechselt „Kamera wechseln" derzeit nur Spieler 1.)

### Online (bis 4 Spieler)
- **Server starten:** `npm run server` (Port `8787`, änderbar per `PORT=9000` oder Argument). Ist `build/` vorhanden, liefert derselbe Server auch das Spiel unter `http://<Host-IP>:8787` aus (dann „Server-Adresse" leer lassen). Für `https`-Seiten wird ein externer TLS-Proxy (`wss`) benötigt.
- **Ablauf:** Host öffnet einen **Raum** (4-Zeichen-Code ohne 0/O, 1/I/L), wählt Strecke und Einstellungen und rechnet Gegner sowie Ergebnis. Gäste treten bei und drücken „Bereit". Fremde Pods laufen mit 100 ms Puffer. Pause hält das Rennen online nicht an (Pod rollt aus). Kein Intro-Flug, kein Neustart, keine Bestzeiten, kein Late-Join/Reconnect.

## Tageszeit, Wetter, Licht & Sound

- **Tageszeit** (alle Welten außer Oovo IV): Standard, Morgendämmerung, Mittag, Abenddämmerung, Nacht sowie *Sonnenuntergang*, *Sonnenaufgang* und *Tag-Nacht-Zeitraffer*.
- **Wetter je Welt** (plus *Aufziehendes Unwetter*, *Aufklarend*, *Wechselhaft*): Tatooine/Tafelberge (Klar, Sandsturm) · Ando Prime (Klar, Schneeböen, Eisnebel) · Vulkanwelt (Klar, Smog, Aschesturm mit Vulkanblitzen) · Dschungelmond/Kristallschluchten (Klar, Regen, Gewitter, Nebel) · Aquilaris (Klar, Regen, Gewitter, Seenebel) · Malastare (Klar, Methanregen, Methangewitter, Methannebel – **brennbar**: +12 % Boost-Hitze, grüne Flammenfahnen beim Boost).
- **Partikel & Linse:** bis 4 200 Regen-/Staub- und bis 16 000 Schneepartikel. Klare, lichtbrechende Regentropfen bleiben in Tunneln haften und blasen über ~10–22 s langsam ab (Gischt über Seen/Pfützen trocknet in ~4–6 s).
- **Licht & Atmosphäre:** eigene lineare HDRIs für alle 9 Themes + Showroom, portalkontinuierlicher Tunnel-/Höhlennebel, je Racer angepasste 3D-Scheinwerfer (5 Bauformen, 32-m-Lichtkegel) und bündige Positionslichter – aktiv bei Dämmerung, Nacht und in Tunneln (auch tagsüber).
- **Sound:** komplett prozeduraler Stereo-Web-Audio-Sound ohne externe Dateien – 23 Doppelturbinen-Stimmen (Lenk-Differenz, Schadens-Stottern), Energiebrücke, Boost/Überhitzung/Boost-Ausfall, Luftbremse, Reparatur, 25 Untergründe, Cockpit-/Zero-G-Filter, Stereo-Doppler-Gegner, 9 Biom-Atmosphären (inkl. Oovo-IV-Dröhnen und fernem Alarm), Stereo-Hall/Echo und geschichtete Effekte.

## Grafik-Einstellungen

Erreichbar unter *Einstellungen → Grafik & Ton* und im Rennen über *Pause → Grafik-Einstellungen*. **Ultra** setzt alle Qualitätsoptionen auf Maximum (Ziel: Gaming-PC); kein Filmkorn, kein überstrahlender Bloom.

- **Sofort wirksam:** Bloom (+ Stärke), AO (6-Paar, bis 135 m), God Rays, Geschwindigkeits-Unschärfe, Kino-Shader, Linseneffekte (Blendung, Regentropfen, dezentes Hitzeflimmern), Kantenglättung, Schatten (196 / 245 / 295 m bei 2048 / 3072 / 4096 px; Menü-Label Stufe 1: „195 m"), Anisotropie, Volumetrie (Aus / Einfach / Voll / Voll + Sonnenstrahlen), Partikel, Wetter-Effekte, Sichtweite, LOD-Distanz, Gegner-Pod-Detail, Render-Skalierung, Sichtfeld, FPS-Anzeige, Lautstärke.
- **Neustart des Rennens nötig:** Texturauflösung, Geometrie-Detail, Detaildichte, Tessellation, Shader-Details, Parallax/Bump, *Dynamik: Sand, Wasser, Lava* (Aus / Ein / Fein; auf „Hoch" Ein, auf „Ultra" Fein), SSR & Spiegelungs-Auflösung (35–100 %), Kaskaden-Schatten (700 m, bis ~102 m scharf), Static Batching, *WebGL2 erzwingen*.
- **Performance:** Konservatives Horizon- und Tunnel-Portal-Occlusion-Culling sowie 3-stufiges Gegner-LOD auf Ultra laufen automatisch ohne visuelle Verluste.

## Für Entwickler

| Befehl | Zweck |
|---|---|
| `npm run check` | Typecheck (`src`, `tools/ci`, `tools/harness`) + Unit-Checks + Pod-Audit (25 Racer) + 17-Strecken-Physik-Sim (11 Pods, 45 s) + `check:net` |
| `npm run check:unit` | Nur Unit-Checks (`ONLY=<text>` filtert, z. B. `ONLY=culling:`) |
| `npm run check:pods` | Nur Pod-Audit gegen `tools/ci/pods-baseline.json`, `pods-shapes.json` und `src/game/podHulls.json` (`UPDATE=write`, `HULL=write`) |
| `npm run check:net` | Live-Test des Relay-Servers (`server/relay.mjs`) mit 3 WebSocket-Clients + HTTP |
| `npm run check:gpu` | Headless-Chrome-WebGPU-Shader-/Konsolencheck (braucht Puppeteer; z. B. `PUPPETEER_DIR=/var/tmp/t TRACKS=6 QUERY='?tex=256'`) |
| `npm run harness:build` | Baut `tools/harness/out/` (nicht in Git) für Browser-Tests |
| `npm run server` | Startet den Online-Relay (Port 8787, liefert `build/` mit aus) |
| `npm run restore-git` | Repariert `.git/refs`/`.git/config` nach einem Sandbox-Reset (Details: [git-sandbox.md](docs/regeln/git-sandbox.md)) |

`npm run save` ist abgeschaltet (128-MB-Sandbox-Limit); normal mit `git add <Pfade>`, `git commit` und `git gc --prune=now` arbeiten. GitHub Actions (`.github/workflows/check.yml`) führt `npm run check` und beide Builds bei Push auf `dev` und PR nach `main` aus (`check:gpu` optional per `workflow_dispatch`).

**Dokumentation:** [STATE.md](STATE.md) (laufender Stand) · [HANDOFF.md](HANDOFF.md) (nächster Schritt & Git) · [TODO.md](TODO.md) (offene Punkte) · [CLAUDE.md](CLAUDE.md) & `docs/regeln/` (Regeln) · [DESIGN.md](DESIGN.md) (Gestaltung) · [CONTEXT.md](CONTEXT.md) (Glossar) · `docs/adr/` (Entscheidungen) · [docs/verlauf/](docs/verlauf/README.md) (Protokolle) · [docs/archiv/](docs/archiv/README.md) (Alt-Stände, inkl. [früherer README](docs/archiv/2026-12-23/README.md)).

## Bildnachweis

16 PBR-Sets in `src/assets/pbr/` (`wash` kombiniert die Sandtextur des eigenen CODEX-01-Modells mit dem Sandscan unten):

1. **Poly Haven (CC0):** `aerial_beach_01` (Sand), `sandstone_cracks` (Fels), `cliff_side` (Klippen, Höhlen), `mud_cracked_dry_03` (Plateau), `burned_ground_01` (Asche), `moon_02` (Mondstaub), `brown_mud_02` (Schlamm), `forest_floor` (Waldboden), `river_small_rocks` (Kies), `metal_plate_02` (Stationsdeck), `coast_land_rocks_01` (Riff).
2. **ambientCG (CC0):** `Ice003` (Eis), `Lava001` (Lavasee/-meer), `Snow010A` (Schnee), `Snow008A` (Pulverschnee). Neu laden/umwandeln: `python3 tools/photos/pbr.py`.
3. **Pexels (freie Lizenz, Foto-Details):** Fels – Alfo Medeiros, Rinde – Marina Leonova, Sand – Alejandro Henriquez, Boden – Engin Akyurt.

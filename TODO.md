# TODO

Nur offene technische Punkte, Features und Entscheidungen – **keine User-Testaufgaben** und keine erledigten Einträge.
Laufende Release-Schritte des aktiven Zweigs (`4A`/`4B` für `930e5ab`) stehen in [STATE.md](STATE.md). Erledigtes steht in [docs/verlauf/](docs/verlauf/README.md), der frühere Stand inkl. entfernter User-Tests und veralteter Punkte in [docs/archiv/2026-12-23/TODO.md](docs/archiv/2026-12-23/TODO.md).

## 1. Offene Entscheidungen
- [ ] **`npm run save`:** endgültig entfernen oder abgeschaltet lassen? (`tools/save.sh` bricht seit 2026-11-22 mit Exit 1 ab.)
- [ ] **3D-Schnee auf normalem Schnee:** bisher nur auf Pulverschnee-Feldern (`powder`); sollen normale Schnee-Passagen ebenfalls pflügbar werden?
- [ ] **Aquilaris – Stadtmauern:** Oberkanten der Metallwände sind moosgrün getönt (von oben ein breites grünes Kachelband) – behalten oder ändern?
- [ ] **Energiefeld über Felsgrenzen:** oberhalb der Felsreihen drückt weiterhin das aufblitzende Energiefeld sanft zurück – so gewollt?
- [ ] **Ergebnis-Knopf „Hauptmenü":** führt in `src/App.tsx:57` zum Rennen-Setup (`setup`) statt ins Hauptmenü – umbenennen oder Ziel ändern?
- [ ] **Abkürzungen mit kleinem/großem Gewinn:** Mos-Espa-Arena (3,8–4,7 s, so viel wie eine Nebenstrecke), Frostspalt-Ring (0,3–0,8 s) und Oovo-IV-Gefängnis (−0,1 … +0,6 s, enger Knick) – lassen oder `shortcuts`-Hinweis verlegen?
- [ ] **Aquilaris-Küstenlauf & Umriss-„Vettern" (niedrige Priorität):** `aquilaris` hat 51 % Geraden (0,53 Kurven/km); `outlineSim` meldet u. a. Frostspalt ↔ Dschungelfluss 0,853 und Dünenpass ↔ Henker 0,759 – nur neu zeichnen, falls gewünscht.
- [ ] **`CLAUDE.md` aktualisieren (nur Nutzer):** Zeile 11 nennt noch „13-track node physics sim" statt 17 Strecken + `check:net`.

## 2. Steuerung & UI
- [ ] **Gamepad-Verlust im Einzelspiel:** entschieden (2026-11-23), dass das Rennen pausiert, wenn zuletzt per Gamepad gesteuert wurde. Im Splitscreen gebaut; im Einzelspiel nimmt `Game.readInput` weiter das erste verbundene Pad ohne Trennungs-Pause.
- [ ] **Splitscreen-Pause „Kamera wechseln":** wechselt in `src/ui/RaceView.tsx:126` nur die Kamera von Spieler 1 – je Spieler einen Knopf oder den des pausierenden Spielers anbieten.
- [ ] **Mini-Karte erweitern:** Abkürzungen, Nebenstrecken, Höhlenabzweige und Brücken sind bereits eingezeichnet; Gefahrenzonen und Set-Pieces als Symbole auf dem gecachten Layer fehlen noch.
- [ ] **Hauptmenü `2560 × 1440` (`pui.mjs`):** `.arena h1` (`src/index.css:58-63`, `skew(-13deg)`, `padding-inline: 3px 9px`) liegt bei Skalierung 2,0 mit der achsenparallelen `Range`-Rechtskante ~0,9 px außerhalb der geneigten Box, sodass `elementFromPoint(q.right - 3, midY)` auf `.launch-model` trifft (optisch nicht verdeckt).

## 3. Pods & Assets
- [ ] **Showroom-Werksbilder nach `1A` prüfen/erneuern:** `src/assets/lineup/*.webp` wurden auf `5e3e4cf` gerendert, also vor den neuen 3D-Scheinwerfergehäusen und bündigen Positionslichtern aus `7472600`.
- [ ] **Dampf-/Ölstrahlen je Modell:** z. B. Fireflare-Radiator und Kühlschleifen (noch nicht gebaut).
- [ ] **Hüllen-Randfälle:** ausgeklappte Luftbrems-Klappen sind nicht in `podHulls.json` enthalten (relevant nur bei gerolltem Pod); Gegner-Cockpit-Hüllen sind nicht separat gegen das Modell geprüft (Triebwerksseiten: ≤ 1,7 cm außerhalb).

## 4. Physik, Tunnel & KI
- [ ] **Gegner verfehlen Höhlenabzweige bei hohem Tempo:** `entryAlt` in `src/game/physics.ts:1140` greift nur für `br.alt` (Nebenstrecken), nicht für `isCave`. Auf schnellen/gebogenen Zufahrten (u. a. Heulerschlucht, Aschefall, Kristallschluchten, Dschungelfluss, Kronendach-Ring) verfehlen schnelle Gegner die 60–80 m kurze Mündung.
- [ ] **Zwei unsaubere Nebenstrecken-Einfahrten (`ENTRY_TODO` in `tools/ci/unit.ts:5206`):** `frost:2` (80 % Tempo, Ziel ≥ 85 %, keine Wand) und `magma:2` (69 %, ein Wandkontakt, Pod 0).
- [ ] **Höhenstoß beim Pfadwechsel (`KICK_TODO` in `tools/ci/unit.ts:5210`):** `magma:3` (Magma-Inferno-Hochbahn, Gabelung bei 4788 auf 14 % Gefälle: +60 m/s, 13 m Sprung), außerdem Abkürzungen auf Oovo IV / Frostspalt, Höhlenabzweige (13–25 m/s; Kronendach bis 6,5 m/s) sowie Malastare-100-Sprint Sumpfklamm (0,3–0,4 s Hüpfer) / Raffineriebrücke (10 m/s). Lösung: Mündung im Builder an die Hauptstrecke angleichen oder Bodenhöhe in der Physik nach Pfadwechsel kurz nachführen.
- [ ] **Bögen & Tunnel-Gewölbe:**
  - Bögen (`td.overheads` mit `arch`) prüfen nur die seitliche Pod-Mitte (gepolstert), nicht alle Hüllen-Eckpunkte.
  - Fahrender Pod wird von der Decke nie heruntergedrückt; im Messerflug direkt an der Tunnelwand kann die obere Flügelspitze in den Fels ragen (bis 4,16 m).
  - Stahlrippen (bis 0,53 m), Portalrahmen (bis 0,35 m) und Felsrauschen (Gewölbe bis 0,35 m, Flanken ±0,65 m, Höhlen ±1,3 m) sind nicht in die Kollisionsschale eingerechnet.
  - Hoher Sprung in ein Tunnelportal: `p.upper` entscheidet über `p.pos.y + 1.2 > groundY + tunnelCeiling` (`src/game/physics.ts:507`); prüfen, ob Grenzfälle aufs Deck gehören (vereinzelt auch im `SECS=120`-Langlauf als „downward teleport" relevant).
- [ ] **Nebenstrecken-Nutzung im Langlauf (`SECS=150`):** in der 45-s-Sim werden späte Gabelungen nicht erreicht/gewählt – `frost` (Seitenschlucht), `reef` (Riffkanal, Lagunenröhre), `canopy` (Kronenpfad) und `prism` (neuer Prismenstollen) einmal mit `SECS=150` prüfen.

## 5. Strecken & Optik
- [ ] **Weitsprünge & Abwürfe auf vier älteren Schlucht-Strecken:** die Bausteine (`TrackDef.drops`, `WIDE_GAP`) sind auf den sechs neu gebauten Strecken aktiv; Boonta, Dünenpass, Magma-Inferno und Heulerschlucht haben sie noch nicht.
- [ ] **Nebenstrecken-Balance (außerhalb 2–5 s Ziel, aber innerhalb 1–6 s CI-Grenze):** Dschungelfluss-Sprint Seitenschlucht (+5,2 s) und Hochbahn (+1,3 s), Aschefall-Sprint Hochbahn (+5,0 s), Hufeisenriff-Sprint Riffsteg (+1,8 … +2,1 s).
- [ ] **Knick-Regel für Höhlenabzweige (`tryCaveBranch`, R ≥ 45 m):** gilt für `oovo` und alle `TrackDef.cave`-Strecken (`crystal`, `prism`, `canopy`, `methane`), nicht für die übrigen Theme-`CAVES`-Strecken (`frost`, `howler`, `jungle`, `magma`, `ashfall`). Tatsächlich unter R 45 m liegen nur `magma` (39,6 / 30,5 m) und `ashfall` (42,0 m) – dort würde die Regel das Layout verschieben (`frost` 47,4 m, `howler` 46,6 m, `jungle` 46,2 m liegen bereits darüber). Henker-Sprint hat wegen der Regel keinen Höhlenabzweig.
- [ ] **Offene Abschnitte / Buchten:** beide Seiten öffnen sich derzeit gemeinsam (ein `hw`; unabhängige Seiten bräuchten `wallL`/`wallR` in KI, Mesh, Gelände und Schneedecke). Seen/Plateaus behalten Baken; Felsreihen-Kollision ist die glatte Linie (Felsen ragen bis 0,25 m hinein, ohne Schatten).
- [ ] **Einzelne Strecken-Details:**
  - Oovo IV: im Zwickel zwischen gebautem Deck und Nebenstrecke fehlt auf bis zu ~7 m eine Bodenplatte; Himmelsstrahler an den fünf großen Skyline-Türmen nicht gebaut.
  - Kronendach-Ring: gestreckte Grastextur an der Stufe des Abwurfs.
  - Methan-Derby: Pod 7 streift in der Nordklamm einmal die Wand.
  - Malastare-100-Sprint: nur ein langer Tunnel (680 m; für einen zweiten fehlt wegen `LONG_FORK` Platz).
  - Hufeisenriff-Sprint: Zielsprung landet ~190 m vor dem Ziel; 5 % enger als R 150 m (1,37 Kurven/km). Prismen-Ring: 1,22 Kurven/km (Maßstab 1,3–1,7).
  - Rennlager stehen oft in Senken 1–13 m unter Fahrbahnhöhe (Zelte/Segel vor allem aus der Luft sichtbar; ebene Plätze erforderten Eingriff in `terrain.ts`).
  - Vulkanwelt: Glutkegel-Fuß auf `geometry = 1` (`terrainCell = 13,75 m`) im Harness/per Skript gegen das Gelände-Mesh prüfen.

## 6. Multiplayer
- [ ] **Splitscreen-Performance & V1-Grenzen:** auf dem Entwicklungs-Laptop ~4× langsamer als Einzelspiel (Ursache nicht abschließend geklärt; `renderView` ~30 ms CPU/Ansicht). V1-Grenzen: nur WebGPU (`CanvasTarget`), keine Kaskaden-Schatten, kein `surfaceSim`, Szene/Schatten je Ansicht.
- [ ] **Online – TLS (`wss`):** `server/relay.mjs` spricht nur `ws`; für `https`-Hosting Reverse-Proxy oder Zertifikat-Option ergänzen.
- [ ] **Online – stockender Host:** friert die Gegner für alle ein (nach `EXTRAP_MAX` 0,25 s); ggf. Gegner in Worker oder Timer-Schleife bei verdecktem Tab auslagern.
- [ ] **Online – V1-Lücken:** zerstörte Hindernisse/Set-Pieces fremder Pods werden nicht repliziert; kein Late-Join/Reconnect, kein Splitscreen im Online-Rennen, kein Anti-Cheat (max. 4 Spieler bleibt).

## 7. Spieltiefe (Ideen)
- [ ] **Meisterschafts-/Cup-Modus:** 4-Rennen-Serien mit Gesamtpunkten und Siegerehrung.
- [ ] **Geist-Fahrzeug (Time Trial):** beste eigene Runde als transparenter Holo-Pod.

## 8. Performance, Build & Werkzeuge
- [ ] **Build-Größe:** `dist/index.html` ist aktuell ~27,0 MB (`27 006 047` B), `build/` ~20,9 MB (`20 916 657` B, 92 Dateien). Sparpotenzial: WebP/AVIF oder 512-px-PBR-Sets für „Niedrig".
- [ ] **Pipeline-Nachkompilierung im Tunnel:** im Harness (Boonta, „Ultra", `p1135_0_5_40`) wurden früher 6 Pipelines nach dem Laden kompiliert – prüfen, ob das nach den aktuellen Warmup-/Shader-Änderungen noch auftritt.
- [ ] **Seltenes Socket-Race in `tools/ci/net.mjs:38-39`:** `A.send({ t: 'lock' | 'unlock' })` und `C.send({ t: 'join' })` laufen über zwei getrennte WebSockets ohne Barriere (kann zum 15-s-Timeout führen). Fix: nach `lock`/`unlock` einen `ping`/`pong` über `A` abwarten.
- [ ] **UI-/Gamepad-Testskripte erweitern:** `pui.mjs` und `ppad.mjs` decken Splitscreen- und Online-Bildschirme noch nicht ab; `ppad.mjs` seit den neuen Racern/14 Aktionen erneut ausführen.
- [ ] **Headless-WebGPU-Screenshots:** im Harness liefern WebGPU-Läufe in headless Chrome weiße Bilder (nur Konsolen-/Shadercheck möglich).
- [ ] **Verwaiste Playwright-Skripte:** `tools/harness/shot.mjs` und `tools/harness/app.mjs` werden nicht mehr aufgerufen (`pshot.mjs` / `papp.mjs` ersetzen sie) – löschen?

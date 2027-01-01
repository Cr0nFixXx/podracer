# STATE.md
Part of the Skill: arena-wa-state

## GIT

**Repo:** `https://github.com/Cr0nFixXx/podracer.git`

**Base Branch:** `Claude_proto` at `84508b66b61d7de0e613df77f262a3f314a51464` (Stand dieser Sitzung; `3c051c4` ist Vorfahr)

**Session Branch:** `01a29b76-1fcd-799d-9dec-027c28272358_Claude_B4` (Sitzung 6, existierte beim Start nicht online)

**Last Successful Commit:** `none` (auf diesem Sitzungsbranch noch kein veröffentlichter, geprüfter Stand)

**Remote:** `origin`

**Pull Request:** Keiner. Nur der Sitzungsbranch ist für Pushes freigegeben, kein Merge.

## TASK DESCRIPTION

**Session Number:** 33 (Wiederaufnahme nach Neustart: `.git` aus flachem Klon, Arbeitskopie auf Remote-HEAD `34be6a8`. Vorherige Sitzung 31: Vorherige Sitzung 30: Vorherige Sitzung 29: Wiederaufnahme auf `b08fb53`, lokaler Arbeitsstand war veraltet und wurde auf den Remote-Stand gesetzt. Vorherige Sitzung 28: Wiederaufnahme auf `ea6dcd1`, Remote-Stand der Branch, Messlauf-Bitte von Agent 1 umgesetzt. Vorherige Sitzung 27: Wiederaufnahme auf `25f44ac`, Remote-Stand der Branch, Arbeitskopie neu aus `.git` übernommen. Vorherige Sitzung 26: Wiederaufnahme auf `4d424b4` nach Unterbrechung, npm run check PASS, Render-Sandbox erneut BLOCKED. Vorherige Sitzung 25: Wiederaufnahme auf `56bb7e6`, Repo im Root neu eingesetzt, Render-Sandbox erneut BLOCKED. Vorherige Sitzung 24: Wiederaufnahme auf Branch-Stand `7836774`. Teil-2-Bitte aus `STATE.PART3.md` (Staub-Ränder bei Nacht) umgesetzt, Render-Sandbox weiter BLOCKED. Vorherige Sitzung 23: Wiederaufnahme nach Unterbrechung auf Branch-Stand `754b30d`. Render-Sandbox weiter BLOCKED, kein Anmeldeversuch. Vorherige Sitzung 22: Wiederaufnahme. Branch-Stand `77c593b` ins Root übernommen, kein Anmeldeversuch, Render-Sandbox weiter BLOCKED. Vorherige Sitzung 21: Wiederaufnahme nach Unterbrechung, Branch-Stand `3a7477c` übernommen, `.git` flach nachgeholt. Neue Render-Sandbox-Namen, ein Anmeldeversuch je Host, weiter BLOCKED. Teil 3 gehört dem zweiten Agenten.) Vorherige Sitzung 19: Auftrag des Nutzers: 2F-Sonderwunsch „keine Vegetation auf Tatooine und Mustafar“. Render-Sandbox erneut ohne Anmeldeversuch, siehe RENDER.STATE.md. Teil 3 läuft bei einem zweiten Agenten, nicht angefasst. Vorher Sitzung 18: Render-Sandbox auf 22811 und 22822 mit Vorgabe-Form erneut abgelehnt. 2A nicht begonnen, weil Teil 1 nicht abgenommen ist. Vorher Sitzung 17 (Wiederaufnahme, Branch-Stand `8be9bff` per shallow clone und `reset --hard` übernommen. Render-Sandbox weiter BLOCKED, siehe RENDER.STATE.md. Vorher Sitzung 16: Wiederaufnahme nach Unterbrechung, Branch-Stand `b026a5e` übernommen, Root-Verzeichnis per `reset --hard` auf den Branch gesetzt. Render-Sandbox weiter BLOCKED, in dieser Sitzung kein neuer Anmeldeversuch. Vorher Sitzung 15: Wiederaufnahme, Branch-Stand `7b4d2ce` übernommen. Vorher Sitzung 14: Wiederaufnahme nach Neustart, `.git` aus Branch wiederhergestellt; Render-Sandbox weiter BLOCKED, keine neuen Anmeldeversuche. Vorher Sitzung 13: Parallelbetrieb Teil 3, Sitzung 11 unterbrochen; Wiederaufnahme auf `01a29b76-…_Claude_B4`, Sitzung 6 war unterbrochen. Auftrag: Stand fortsetzen, Streckennamen unverändert)

**Goal:** Grafik, Strecken, Pods und HUD in 103 Schritten auf das Niveau des Demo-Racers heben.

**Scope and exclusions:** Sitzung 1 lieferte Plan, Ausgangsbilder und Demo. Sitzung 2 lieferte 1A. Sitzung 3 lieferte 1B, 4A und 1C. Sitzung 4 lieferte den Code von 1D und 1E. Sitzung 5 nimmt beide ab und setzt Teil 1 ab 1F fort. Streckenverlauf, Kollisionsformen, Fahrwerte, IDs und Reihenfolgen bleiben in allen Teilen unverändert. Neue Bauten, Tiere und Fahrer sind eigene Entwürfe.

**Acceptance criteria:** Jeder Schritt erfüllt die Abnahme in seiner Plandatei. Vergleichswerte der 17 Strecken in [PLAN.PART2.md](PLAN.PART2.md) bleiben gleich.

**Required checks:** npm run check, harness:build, build:web, check:net, build. Dazu ab Schritt 1A der Kontaktbogen mit Bewertungsbogen.

## PARALLELBETRIEB

- **Teil 3 läuft parallel** auf eigener Base-Branch `Claude_part3-base` bei `e914bdb` (Code identisch zu `e1fc51c`, dazu nur `PART3.START.md` und `PART3.AGENT.HANDOFF.md`). Session-Branch des zweiten Agenten: `Claude_part3-base_P3`.
- **Einschätzung:** Parallel möglich mit Einschränkungen. Gemeinsame Dateien mit Teil 2: `data.ts`, `world.ts`, `physics.ts`, `particles.ts`, `props.ts`, `environment.ts`, `session.ts`, `roster.ts`, `audio.ts`, `softBody.ts`, `tools/ci/pods.ts` und die Sim-Werte. Gemeinsame Zustandsdateien: `STATE.md`, `HANDOFF.md`, `TODO.md`, `RENDER.STATE.md`. Der zweite Agent führt nur `STATE.PART3.md`.
- **Abhängigkeit von Teil 1:** 3B braucht 1H (Material-Kern), Teil 1 ist noch offen. 3A, 3C, 3D und 3E sind startbar.
- **Plan-Abweichung:** `PLAN.PART3.md` verlangt Start nach Abnahme von Teil 2. Der Auftraggeber hat den parallelen Start freigegeben. Der Merge ist kein Schritt, den der zweite Agent allein macht.
- **Merge-Reihenfolge (Vorschlag):** Teil 2 zuerst in die Hauptlinie, dann Teil 3 mit Rebase. Konflikte erwartet in `data.ts` (nur die PODS-Abschnitte) und in den Sim-Baselines.
- **2A:** nicht begonnen. Der Plan verlangt den Start erst nach Abnahme von Teil 1 (PLAN.PART2.md, Zeile 3). Teil 1 ist offen (1D, 1F, 1G, 1M warten auf GPU-Proben, 1H bis 1P nicht begonnen).
- **Render-Sandboxes:** Dieser Agent nutzt `arena-sandbox-pve02-01` (CPU, Port 22811) und `arena-gpu-sandbox-pve02-01` (GPU, Port 22822), sobald die Anmeldung klappt. Der zweite Agent bekommt eigene Zugangsdaten vom Auftraggeber. Die Sandboxes werden nie geteilt.

## TODO PROGRESS LIST

1. [ ] *Teil 1: Grafikengine*
   - [x] *1A: Messlatte und Vergleichswerkzeug*
   - [x] *1B: Three.js r188 und neues Render-Gerüst*
   - [x] *1C: Vorpass, Bewegungsvektoren, zeitliche Kantenglättung*
   - [ ] *1D: Verdeckung, Kontaktschatten, Streulicht*
   - [x] *1E: Schatten*
   - [ ] *1F: HDRI-Himmel, Umgebungslicht, Belichtung*
   - [ ] *1G: Volumetrische Luft*
   - [ ] *1H: Material-Kern*
   - [ ] *1I: Texturen in zwei Güteklassen*
   - [ ] *1J: Reflexionen*
   - [ ] *1K: Partikel 2.0*
   - [ ] *1L: Wetter 2.0*
   - [ ] *1M: Kamera, Wackeln, Bewegungsunschärfe*
   - [x] *1N: Farbe und Ausgabe*
   - [ ] *1O: Grafikeinstellungen*
   - [ ] *1P: Abnahme Teil 1*
2. [ ] *Teil 2: Strecken und Welten*
   - [ ] *2A: Gelände-Unterbau und Erosion*
   - [ ] *2B: Felsbaukasten*
   - [ ] *2C: Übergänge und Streckenrelief*
   - [ ] *2D: Streu und Erzählorte*
   - [ ] *2E: Fluide*
   - [ ] *2F: Vegetation*
   - [ ] *2G: Architekturbaukasten und Startanlagen*
   - [ ] *2H: Zerstörbare Objekte*
   - [ ] *2I: Spuren und Ablagerung*
   - [ ] *2J: Leben*
   - [ ] *2K: Tatooine: Weltsatz*
   - [ ] *2KA: Boonta-Kessel*
   - [ ] *2KB: Mos-Espa-Arena*
   - [ ] *2KC: Dünenpass-Sprint*
   - [ ] *2L: Ando Prime: Weltsatz*
   - [ ] *2LA: Frostspalt-Ring*
   - [ ] *2LB: Heulerschlucht-Sprint*
   - [ ] *2M: Malastare: Weltsatz*
   - [ ] *2MA: Malastare-100-Sprint*
   - [ ] *2MB: Methan-Derby*
   - [ ] *2N: Mustafar: Weltsatz*
   - [ ] *2NA: Magma-Inferno*
   - [ ] *2NB: Aschefall-Sprint*
   - [ ] *2O: Baroonda: Weltsatz*
   - [ ] *2OA: Dschungelfluss-Sprint*
   - [ ] *2OB: Kronendach-Ring*
   - [ ] *2P: Aquilaris: Weltsatz*
   - [ ] *2PA: Aquilaris-Küstenlauf*
   - [ ] *2PB: Hufeisenriff-Sprint*
   - [ ] *2Q: Oovo IV: Weltsatz*
   - [ ] *2QA: Oovo-IV-Gefängnis*
   - [ ] *2QB: Henker-Sprint*
   - [ ] *2R: Ilum: Weltsatz*
   - [ ] *2RA: Kristallschlucht-Sprint*
   - [ ] *2RB: Prismen-Ring*
   - [ ] *2S: Abnahme Teil 2*
3. [ ] *Teil 3: Pods, Cockpits, Fahrer, Schaden*
   - [ ] *3A: Pod-Schmiede*
   - [ ] *3B: Lack, Metall, Alterung*
   - [ ] *3C: Klappensystem*
   - [ ] *3D: Triebwerk, Düse, Abgas, Hitze*
   - [ ] *3E: Überlast und Funken*
   - [ ] *3F: Schwebephysik*
   - [ ] *3G: Schadensmodell*
   - [ ] *3H: Crash und Explosion*
   - [ ] *3I: Cockpits und Armaturen*
   - [ ] *3J: Fahrer*
   - [ ] *3K: Animationen*
   - [ ] *3L: Tuning- und Style-Teile*
   - [ ] *3N: Hangar und Vorschau*
   - [ ] *3O: Abnahme Teil 3*
   - [ ] *3MA: Aurora XR-7*
   - [ ] *3MB: Vrak Splitter-X*
   - [ ] *3MC: Tenroc 6-Fach*
   - [ ] *3MD: Quadra Lumber*
   - [ ] *3ME: Hollo Needle*
   - [ ] *3MF: Tyr Vespa*
   - [ ] *3MG: Beerak Fireflare*
   - [ ] *3MH: Pagali Ironclad*
   - [ ] *3MI: Mak Starling*
   - [ ] *3MJ: Mandrel Ram*
   - [ ] *3MK: Tarn Cyclone*
   - [ ] *3ML: Lyss Halo-9*
   - [ ] *3MM: Dorn Manta*
   - [ ] *3MN: Quill Voltspire*
   - [ ] *3MO: Kestrel VX-9*
   - [ ] *3MP: Vanta Rift*
   - [ ] *3MQ: CODEX-01*
   - [ ] *3MR: Vesper K-6*
   - [ ] *3MS: Bastion R-4*
   - [ ] *3MT: GPT-01*
   - [ ] *3MU: Silex V3*
   - [ ] *3MV: Nautil IX*
   - [ ] *3MW: VORTEX-09*
   - [ ] *3MX: Khepra S6*
   - [ ] *3MY: Helix Q-7*
   - [ ] *3MZ: Cinder CX-32*
4. [ ] *Teil 4: Optimierung und HUD*
   - [x] *4A: Messstand*
   - [ ] *4B: Geometrie und Sichtbarkeit*
   - [ ] *4C: Shader und Ladezeit*
   - [ ] *4D: Speicher und Texturen*
   - [ ] *4E: Dynamische Auflösung*
   - [ ] *4F: Splitscreen und Online*
   - [ ] *4G: Fahrdaten*
   - [ ] *4H: Rennen und Strecke*
   - [ ] *4I: Modi, Cockpit, Zugänglichkeit*
   - [ ] *4J: Grafikmenü und Benchmark*
   - [ ] *4K: Endabnahme*

## DETAILS

### CURRENT PART/STEP

**Step:** 1D-Fix „Boden neben den Strecken durchsichtig“ (Nutzerbefund Sitzung 6)

**Status:** `VERIFIED` für die automatischen Prüfungen auf `e1fc51c` (alle Freigabebefehle Exit 0). Die Sichtprobe in voller Güte bleibt `BLOCKED` (keine Grafikkarte, siehe NEXT STEP). Ursache im Code belegt: `src/game/render/prepass.ts` cachte die Liste der Bodenmaterialien (`userData.ground`) beim ersten Bild. Später erzeugte Bodenmaterialien blieben im Vorpass transparent und fehlten in Tiefe und Normalen. Fix: Liste jedes Bild neu aufbauen. Typcheck und `npm run check` sind grün. Sandbox-Proben bei `369c55f` sind `PASS`, siehe CHECKS.

Vorher galt: 1D `BLOCKED` (Bildprobe in voller Güte, siehe unten).

Code von 1D, 1F, 1G und 1M ist fertig und besteht alle automatischen Prüfungen. Es fehlt je eine Bildprobe in voller Güte, die der Software-Renderer nicht im Zeitlimit schafft. 1E und 1N sind abgenommen.

### NEXT STEP

-15. Sitzung 34: Wiederaufnahme. `.git` fehlte, Arbeitskopie auf Remote-Head `83c3487` gesetzt, alte Kopie als Archiv in `/home/user/worktree-backup-pre-sitzung34.tar.gz` gesichert (außerhalb des Projekts). `npm run check` PASS auf `83c3487`. Sichtprobe Boden: `magma`, Landschaft, `engine=next&fast&aa=none` PASS (0 Meldungen, Boden neben der Strecke voll, nicht durchsichtig). Die Nutzermeldung betraf `boonta` mit neuen Einstellungen, dort lief `boonta --only kurve --query engine=next` auf 2 GB RAM in den Speicherengpass und wurde abgebrochen. Broadcast für `CLAUDE_9E` ignoriert (HEX-ID `B4`). Issues geprüft: #46 (WebGL2-Verzicht) beantwortet, Entscheidung beim Nutzer, WebGL2 bleibt Pflicht. Nächste Aktion: `boonta --only kurve --query "engine=next&fast&aa=none"` allein laufen lassen, Ergebnis gegen `User_Uploads/Bildproben/26122423/boonta_kurve.jpg` vergleichen. Falls wieder Speichermangel: GPU-Sandbox des Auftraggebers nur nach Freigabe nutzen.

-14. Sitzung 33: Wiederaufnahme. `.git` fehlte erneut, aus flachem Klon übernommen, Arbeitskopie auf Remote-Head `3f4bfea` gesetzt. Der Receipt `435032d` (Sitzung 7) ist nicht im Remote-Verlauf dieser Branch. Der Remote-Stand wurde übernommen, nichts überschrieben. Eine Broadcast-Nachricht nennt neue Sandboxes (`connect0.k-obs.com`, Ports `22814` und `22825`) mit Zugangsform `<HEX-ID>_…`, adressiert nur an `CLAUDE_9E`. Meine HEX-ID ist `B4`, daher nicht verwendet. Keine Anmeldung, nichts auf Servern ausgeführt. Token aus der Remote-URL entfernt. Offene Issues geprüft: keines mit `AN: Claude_B4`. Nächste Aktion unverändert: Auftraggeber bestätigt die Zugangsdaten für `B4`, dann `RENDER.STATE.md` und `REF_GPU=1 node tools/harness/ref.mjs boonta --query probe`.
-13. Sitzung 32: Wiederaufnahme. `.git` fehlte, aus flachem Klon wiederhergestellt, Arbeitskopie auf `34be6a8` gesetzt. Anmeldung auf `22811` (CPU) und `22822` (GPU) mit `B4_…` auf 22811 und 22822 sowie `Claude_B4_…` auf 22811 und 22822 abgelehnt, zusätzlich `b4_…` auf 22811 (Paramiko, Host-Key ignoriert). Nichts auf den Servern ausgeführt, `/root/RENDER.STATE.md` nicht angelegt. Anregung von Agent 1 (`STATE.PART3.md`, Fireflare-Lamellen, Heckflügel kürzen oder `gain`) betrifft Teil 3 und wurde nicht übernommen. Nächste Aktion unverändert: Auftraggeber liefert das exakte Passwort oder einen Schlüssel.
-12. Sitzung 31: Wiederaufnahme. Remote-Stand `b72ae4d` übernommen (`.git` fehlte erneut). `npm run check` PASS auf `b72ae4d`. Anmeldung auf `22811` und `22822` mit `Claude_B4_…` erneut abgelehnt (Paramiko, je ein Versuch, Host-Key ignoriert). Anregungen von Agent 1 (`STATE.PART3.md`, „BITTEN AN TEIL 2“) geprüft: Messlauf-Bildstrom in `b08fb53` und Staub-Ausfransung in `src/game/particles.ts` sind umgesetzt, nur die GPU-Probe fehlt. Nächste Aktion unverändert: gültige Zugangsdaten oder Schlüssel vom Auftraggeber.
-11. Sitzung 29: Wiederaufnahme, Remote-Stand `b08fb53` übernommen (`.git` fehlte, aus flachem Klon wiederhergestellt). `npm run check` PASS. Anmeldung auf `22811` und `22822` mit `Claude_B4_…` erneut abgelehnt. Anregung von Agent 1 (`STATE.PART3.md`, „BITTEN AN TEIL 2“) geprüft: Messlauf-Bitte steht in `b08fb53` bereits, Staub-Bitte steht in Sitzung 24 (`particles.ts`), beide brauchen die Bildprobe auf der GPU-Sandbox. Nächste Aktion unverändert: Auftraggeber bestätigt das exakte Passwort oder stellt einen Schlüssel bereit. Dann `REF_GPU=1 node tools/harness/ref.mjs boonta --query probe` (1D) und `boonta`, `tod=night`, Verfolger, 230 km/h (Staubrand).
-10. Sitzung 28: Messlauf-Bitte von Agent 1 (`STATE.PART3.md`, „BITTEN AN TEIL 2“) umgesetzt: `bench.ts` `Dice.picture()`, `Game.createPods` baut Modelle im Messlauf auf dem Bild-Strom. Prüfungen auf dem Arbeitsstand: `npm run check`, `harness:build`, `build:web`, `build` alle Exit 0. `check:net` ist Teil von `check` (HTTP 200). Render-Sandbox weiter BLOCKED: `Claude_B4_…` auf `22811` und `22822` abgelehnt. Nächste Aktion unverändert: gültige Zugangsdaten vom Auftraggeber, dann `RENDER.STATE.md`.
-9. Sitzung 27: Wiederaufnahme. Neue Vorgabe-Form der Sandboxen (`<DEINE-HEX-ID>_ab3429…`, Hex-ID `B4`) je ein Versuch auf `22811` und `22822`, Paramiko, Host-Key ignoriert: `Authentication failed` auf beiden. Nichts auf den Servern ausgeführt. Anregung von Agent 1 (`STATE.PART3.md`, Teil-2-Bitte Staub) bleibt auf der GPU-Probe `boonta`, `tod=night`, Verfolger, 230 km/h. Pflichtprüfung `npm run check` auf `25f44ac` PASS. Nächste Aktion unverändert: exaktes Passwort oder Schlüssel vom Auftraggeber.
-8. Sitzung 26: Wiederaufnahme nach Unterbrechung. Anmeldung je ein Versuch auf `22811` und `22822` mit `B4_…`, `Authentication failed` auf beiden. Pflichtprüfung `npm run check` auf `4d424b4` PASS. Nächste Aktion unverändert: exaktes Passwort oder Schlüssel vom Auftraggeber. Details in `RENDER.STATE.md`, Sitzung 26.
-7. Sitzung 25: Anmeldung auf `22811` (CPU) und `22822` (GPU) mit der Vorgabe-Form, je ein Versuch, Paramiko, Host-Key ignoriert: `AuthenticationException` auf beiden. Keine weiteren Varianten. Pflichtprüfung `npm run check` auf `56bb7e6` PASS. Nächste Aktion: Auftraggeber bestätigt das exakte Passwort oder stellt einen Schlüssel bereit. Dann Stock-Prüfung von `/root/RENDER.STATE.md`, Einrichtung, GPU-Probe `REF_GPU=1 node tools/harness/ref.mjs boonta --query probe` für 1D und die Bildprobe des Staubrands (`boonta`, `tod=night`).
-6. Sitzung 24: Teil-2-Bitte aus `STATE.PART3.md` (Agent 1, Teil 3): Staubwolken hinter dem Pod bei Nacht waren runde Bällchen. Umgesetzt in `particles.ts`: Scheibenrand folgt dem Rauschen (`edgeMod`). Prüfungen grün auf `7836774` plus Änderung. Bildprobe offen: `boonta`, `tod=night`, Verfolger, 230 km/h, auf der GPU-Sandbox. Solange BLOCKED, keine Sichtaussage. Die Sandboxes `22811` und `22822` lehnen weiterhin ab, siehe `RENDER.STATE.md`, Sitzung 24.
-5. Sitzung 23: Wiederaufnahme. Beide Render-Sandboxes (`22811`, `22822`) erreichbar, Anmeldung nicht geprüft, da keine neue Zugangsform vorliegt. Teil 3 wird von einem zweiten Agenten bearbeitet und ist hier nicht angefasst. Nächste Aktion unverändert: Auftraggeber bestätigt das exakte Passwort oder stellt einen Schlüssel bereit.
-4. Sitzung 22: Ports 22811 und 22822 erreichbar. Kein Anmeldeversuch, weil alle Schreibweisen seit Sitzung 7 bis 21 abgelehnt wurden. Nächste Aktion unverändert: Auftraggeber bestätigt das exakte Passwort oder stellt einen Schlüssel bereit. Details in `RENDER.STATE.md`.
-3. Sitzung 21: Anmeldung erneut mit der Vorgabe-Form abgelehnt (kein neuer Versuch, Details in `RENDER.STATE.md`). Nächste Aktion unverändert: Auftraggeber bestätigt das exakte Passwort oder stellt einen Schlüssel bereit.
-2. Sitzung 20: Anmeldung auf `arena-sandbox-pve02-01` (22811) und `arena-gpu-sandbox-pve02-01` (22822) mit der wörtlichen Vorgabe Vorgabe-Form mit Hex-ID `B4` (Wert nicht in Dateien) erneut abgelehnt. Nächste Aktion: Auftraggeber bestätigt das Passwort oder stellt einen Schlüssel bereit. Details in `RENDER.STATE.md`, Abschnitt Sitzung 20.
-1. Sitzung 19: 2F-Sonderwunsch umgesetzt (keine Bodenpflanzen und Blumen auf Tatooine `desert`/`mesa` und Mustafar `lava`, Kakteen im Thema `mesa` entfallen). Nächste Aktion: Sichtprobe auf Tatooine (`boonta`) und Mustafar (`magma`) auf einer Render-Sandbox, Bilder unter `User_Uploads/Bildproben/<Datum>/`. Die Sandbox ist noch nicht erreichbar.
0. Render-Sandbox (Sitzung 12: Anmeldung mit `Claude_B4_…` wieder abgelehnt, keine weiteren Varianten): Anmeldung auf 22811 (CPU) und 22822 (GPU) klären, siehe `RENDER.STATE.md`. Sitzung 9 hat erneut mit der Vorgabe-Form `Claude_B4_…` (Paramiko, je ein Versuch) keine Anmeldung erhalten. Bis dahin keine Render-Proben, keine neuen Schritte.
1. Auftraggeber: Passwort der Render-Sandbox bestätigen oder Schlüssel bereitstellen. Die Anmeldung schlug mit `B4_…` und `Claude_B4_…` fehl. Danach Einrichtung nach [RENDER.STATE.md](RENDER.STATE.md).
2. Auftraggeber: Entscheiden, wie die Linien zusammengeführt werden. Die 1H-Proben (`3a54a0d`, Branch `…_CLAUDE_9E`) gehören zu einer anderen Linie mit 27 Commits ab `84508b6`. Diese Branch (`…_Claude_B4`) hat 4 eigene Commits (1D-Fix). Ohne Freigabe nicht vermischen.
3. Bis dahin ohne Render-Arbeit weitermachen ist nicht sinnvoll: 1I ändert Texturen, die auch 1H auf der anderen Linie ändert.
4. Vorgabe des Auftraggebers: Performance-Tests und Optimierungen erst in Teil 3.

### LAST CHANGES

#### FILES

- `src/game/bench.ts`, `src/game/Game.ts`: Messlauf zieht Modelle und Fahrer nicht mehr aus demselben Zufall (Bitte von Agent 1, Sitzung 28). Außerhalb des Messlaufs keine Änderung.
- `RENDER.STATE.md`: Eintrag Sitzung 28.
- `src/game/particles.ts`: Scheibenrand der Staubpartikel folgt dem Rauschen (`edgeMod`, `disc`). Zweck: keine runden, scharf begrenzten Bällchen mehr hinter dem Pod (Teil-2-Bitte aus `STATE.PART3.md`). Nur im Pfad `fx.detail >= 1`.
- `package.json`: `npm run build` setzt seine Speichergrenze selbst (1.100 MB).
- `HANDOFF.md`, `PLAN.PART1.md`, `README.md`, `docs/`: Stand, Regeln, Quellen, Bericht der Schritte 1D bis 1N.
- `src/game/render/skyPhotos.ts`, `terrain.ts`, `atmosphere.ts`, `Game.ts`: Fernkulisse steht im Dunst des Fotos statt in den Farben des gemalten Himmels (1G).
- `src/game/render/pipeline.ts`: Der Verlauf von TRAA wird nur bei einem echten Kameraschnitt verworfen (1M).
- `src/game/settings.ts`: die acht neuen Regler stehen im Standardprofil (1N, 1M).
- `tools/photos/sky.mjs`, `src/assets/sky/index.json`, `src/game/skies.ts`, `terrainMaterial.ts`, `Game.ts`: Wolkenschatten nach gemessener Wolkigkeit des Himmels (1E, Punkt 4).
- `src/game/atmosphere.ts`, `render/airVolume.ts`, `Game.ts`: Dunst 26 % dunkler als der Horizont, halber Sonnenanteil in der Luft (1G).
- `src/game/cameraFeel.ts`, `playerView.ts`, `Game.ts`: weiches Wackeln je Ursache, Kopfträgheit im Cockpit, Federung im Verfolger (1M).
- `src/game/render/lensBlur.ts`, `pipeline.ts`: Bewegungsunschärfe je Pixel, Tiefenschärfe für TV, Orbit und Einflug (1M).
- `src/game/settings.ts`, `src/ui/GfxPanels.tsx`, `tools/ci/unit.ts`: Regler für Wackeln, Neigung, Unschärfe, Tiefenschärfe, Test der Kamera (1M).
- `src/game/render/look.ts`, `pipeline.ts`, `grade.ts`: Tonkurve AgX, ACES oder Neutral, Farbkorrektur je Welt, Streuung unter einer Farbstufe (1N).
- `src/game/settings.ts`, `src/ui/GfxPanels.tsx`, `src/game/Game.ts`: Farbwiedergabe, Helligkeit, Kontrast, Sättigung, sofort wirksam (1N).
- `src/game/render/airVolume.ts`, `volumetrics.ts`, `pipeline.ts`: Luftvolumen mit Schattenkästen und Lampen statt der Sonnenstrahlen, ab Stufe 1 der Volumetrie (1G).
- `src/game/render/skyPhotos.ts`, `src/game/atmosphere.ts`, `src/game/Game.ts`: Dunst in der Himmelsfarbe der Blickrichtung, Dichte und Düsenlicht je Bild (1G).
- `tools/photos/sky.mjs`, `src/assets/sky/`: Himmelswerkzeug, 27 Himmel (Poly Haven, CC0) mit 2,8 MB und gemessenem Sonnenstand (1F).
- `src/game/skies.ts`, `src/game/environment.ts`: Himmel je Welt, Stunde und Wetter, Sonnenhöhe aus dem Foto, Überblendung auf der Zeitachse (1F).
- `src/game/render/skyPhotos.ts`, `src/game/sky.ts`, `src/game/Game.ts`: Foto-Himmel auf der Kuppel und in den Spiegelungen, Bodenfarbe unter dem Horizont (1F).
- `src/game/render/exposure.ts`, `src/game/render/pipeline.ts`: Belichtung folgt dem Bild (1F).
- `tools/ci/unit.ts`, `tools/harness/build.mjs`: zwei Tests für die Himmel, WebP in den Prüfseiten (1F).
- `tools/ci/unit.ts`: Test für Auflösung, Abdeckung und Bewegung der Schattenkästen (1E).
- `src/game/render/cascades.ts`, `src/game/sunShadow.ts`, `sunShafts.ts`, `Game.ts`: drei Schattenkästen, Lage der Karte für die Sonnenstrahlen (1E).
- `docs/regeln/grafik.md`, `docs/regeln/tests.md`: Regeln zu Verdeckung, Puffer, Schattenkästen, schneller Probe.
- `src/game/render/shadows.ts`, `pipeline.ts`, `grade.ts`: Verdeckung, Kontaktschatten, SSGI der neuen Kette (1D).
- `src/game/Game.ts`, `settings.ts`, `src/ui/GfxPanels.tsx`, `tools/harness/game.ts`: Schalter `contactShadows` und `ssgi`, Parameter der Prüfseite (1D).
- `docs/verlauf/2026-12-24-render-kette.md`, `docs/verlauf/README.md`: Bericht der Schritte 1B, 4A und 1C.
- `docs/regeln/grafik.md`, `docs/regeln/tests.md`, `README.md`, `HANDOFF.md`, `PLAN.PART1.md`: zwei Ketten, Messlauf, Einstieg.
- `src/game/render/pipeline.ts`: TRAA, Schärfung, Erkennung von Kameraschnitten, Prüfbilder.
- `src/game/Game.ts`, `src/game/settings.ts`, `src/ui/GfxPanels.tsx`, `tools/harness/game.ts`: Schnitt beim Rückblick, Beschriftung TRAA, Parameter `post` und `aa`, zwölf Bilder je Aufnahme.
- `src/game/bench.ts`, `src/ui/BenchPanel.tsx`: Messlauf, Auswertung, Anzeige.
- `src/App.tsx`, `src/ui/RaceView.tsx`, `src/ui/screens.tsx`, `src/game/Game.ts`, `src/game/render/chain.ts`, `src/game/post.ts`, `src/game/render/pipeline.ts`: Anschluss des Messlaufs.
- `tools/ci/unit.ts`: Test für Auswertung, festen Zufall und festes Feld.
- `package.json`, `package-lock.json`: three und @types/three 0.188.0.
- `src/game/render/`: `chain.ts` (Schnittstelle, Aufwärmen, Pipelinezähler), `prepass.ts`, `pipeline.ts`, `grade.ts`, `reflections.ts`, `volumetrics.ts`, `ssr187.js` (r187-Fassung der Spiegelungs-Node, MIT).
- `src/game/post.ts`, `src/game/sunShadow.ts`: auf die Bausteine und r188 umgestellt.
- `src/game/Game.ts`, `playerView.ts`, `settings.ts`, `src/ui/GfxPanels.tsx`, `tools/harness/game.ts`: Umschalter `engine`, `GFX_REV` 4.
- `tools/harness/ref.mjs`, `tools/harness/game.ts`, `docs/regeln/tests.md`: Vergleichswerkzeug mit Bogen, Messwerten und Anleitung.
- `STATE.md`, `HANDOFF.md`: Basis, Sitzungsbranch und Freigabe für Sitzung 2.
- `PLAN.PART1.md` bis `PLAN.PART4.md`, `PLAN.WORLDS.md`: Plan mit 103 Schritten, Haltepunkten und Weltvorgaben.
- `reference/pod-demo/`: Demo-Racer als Grafikreferenz mit sieben Bildern und Textur-Skript.
- `docs/verlauf/2026-12-24-ausgangslage/`, `docs/verlauf/2026-12-24-grafikplan.md`: Startbilder und Bericht.
- `HANDOFF.md`, `TODO.md`, `docs/verlauf/README.md`: Einstieg und Index.

#### COMPLETED STEPS

- **1N:** Tonkurve, Farbkorrektur je Welt, Regler. Beleg: Messung an vier Aufnahmen, Prüfläufe auf `17dc98a`.
- **1E:** Drei Schattenkästen in einer Textur. Beleg: Prüfläufe auf `73eb6fb`.
- **1C:** Vorpass mit Bewegungsvektoren, TRAA, RCAS. Beleg: Prüfläufe auf `6381969`.
- **4A:** Messstand. Beleg: Prüflauf und zwei Messläufe auf `25d91d5`.
- **1B:** Three.js r188, Umschalter `engine`, neue Kette mit Vorpass. Beleg: Prüfläufe auf `21a93ea`.
- **1A:** `node tools/harness/ref.mjs <strecke>` liefert Bogen und JSON ohne Handarbeit. Beleg: Lauf auf `boonta` mit Exit 0, 184 Pipelines, höchstens 14 Texturen je Stufe.

### CHECKS

| UTC | Step | Commit | Command or procedure | Result | Evidence |
|---|---|---|---|---|---|
| 2026-12-27 (Sitzung 30) | 1D-Fix | `08428c5` | npm ci, npm run check im Projektordner (Wiederaufnahme, .git flach geklont) | PASS | Exit 0, `All tracks passed`, Relay HTTP 200. |
| 2026-12-27 (Sitzung 30) | Messlauf | `08428c5` | Wunsch von Agent 1 aus STATE.PART3.md (Modelle ziehen nicht aus dem Rennstrom) | PASS (Code) | `Game.ts` nutzt `bench.picture(build)`, `bench.ts` schaltet auf den Bild-Strom. Keine Bildprobe. |
| 2026-12-27 (Sitzung 30) | 1D-Fix | `08428c5` | Sichtprobe, GPU-Sandbox `22822` | BLOCKED | Anmeldung abgelehnt (`Authentication failed`), siehe RENDER.STATE.md. |
| 2026-12-27 | Sitzung 29 | `b08fb53` | npm run check (sauberer Stand des Remote-Heads, .git aus flachem Klon) | PASS | `All tracks passed`, Relay HTTP 200, Exit 0. |
| 2026-12-27 | Sitzung 29 | `b08fb53` | Anmeldung CPU `22811` und GPU `22822`, je ein Versuch mit `Claude_B4_…`, Paramiko, Host-Key ignoriert | BLOCKED | `Authentication failed` auf beiden. Keine weiteren Varianten versucht. |
| 2026-12-27 | Sitzung 27 | `25f44ac` | npm run check (Arbeitsstand = Commit) | PASS | 164 Zeilen Ausgabe, `All tracks passed`, Relay HTTP 200, Exit 0. |
| 2026-12-27 (Sitzung 32) | Render-Sandbox | `THIS` | Paramiko, Host-Key ignoriert, je ein Versuch: `B4_…` und `Claude_B4_…` auf 22811 und 22822, `b4_…` auf 22811 | BLOCKED | `Authentication failed` auf allen Versuchen. Nichts ausgeführt. Nur STATE.md geändert. |
| 2026-12-27 | Teil-2-Bitte Staub | `7836774` + Arbeitsstand | npm ci, npm run check, harness:build, build:web, check:net, build (Sitzung 24, Arbeitsstand = `7836774` + `particles.ts`) | PASS | Alle Exit 0. Erster `npm run build` vom System beendet (Exit 137, Speicher), zweiter Lauf nach Aufräumen von `dist/` und `build/` PASS, `dist/index.html` 34,8 MB. |
| 2026-12-27 | Teil-2-Bitte Staub | `7836774` + Arbeitsstand | Sichtprobe `boonta`, `tod=night`, Verfolger, GPU | BLOCKED | Keine Render-Sandbox erreichbar, Anmeldung abgelehnt. Keine Grafikkarte lokal. |
| 2026-12-26 | 2F-Sonderwunsch | `cf135b96763ef605ccf642ea8bfd7d8f97d33634` | npm run check (Arbeitsstand = Commit) | PASS | tsc, 408 Unit-Prüfungen inkl. neuer 2F-Prüfung, Pod-Audit, 17 Strecken, Relay HTTP 200. |
| 2026-12-26 | 2F-Sonderwunsch | `cf135b96763ef605ccf642ea8bfd7d8f97d33634` | npm run build (Speicher-Abbruch 137 zweimal, dritter Lauf ohne Änderung) | PASS | Ohne Änderung Exit 0. Mit Änderung im dritten Lauf Exit 0, dist/index.html 34,8 MB. Ursache: Speicherausreißer des Systems, kein Fehler im Code. |
| 2026-12-26 | 2F-Sonderwunsch | `cf135b96763ef605ccf642ea8bfd7d8f97d33634` | Sichtprobe Tatooine und Mustafar | BLOCKED | Render-Sandbox nicht erreichbar (siehe RENDER.STATE.md). Nicht in der Sandbox geprüft. |
| 2026-12-26 (Sitzung 18) | Render-Sandbox | `5fce111` | paramiko Passwort-Login, je ein Versuch mit der Vorgabe-Form, CPU `22811` und GPU `22822`, Host-Key ignoriert | BLOCKED | `AuthenticationException` auf beiden Hosts. Kein Befehl auf dem Server ausgeführt. Keine weiteren Varianten. |
| 2026-12-26 | 1D-Fix | `8be9bff` | npm run check nach Wiederherstellung (Sitzung 17, npm ci, sauberer Stand) | PASS | All tracks passed, Relay HTTP 200, Exit 0. |
| 2026-12-26 (Sitzung 15) | Render-Sandbox | `7b4d2ce` | Anmeldung mit der Vorgabe-Form `Claude_B4_ab3429…` (Paramiko, Host-Key ignoriert, je ein Versuch) auf `22811` (CPU) und `22822` (GPU). Beide `AuthenticationException`. Keine weiteren Varianten. | BLOCKED | Auftraggeber prüft Passwort oder Schlüssel für beide Sandboxes. |
| 2026-12-26 (Sitzung 14) | Render-Sandbox | `d7c87cb` | Repo-Wiederherstellung: `.git` aus Branch, `git reset --hard` auf HEAD (nur veraltete Dateien und Dateimodi). Keine Anmeldung auf 22811 oder 22822. | BLOCKED | Vorgabe-Passwörter in Sitzung 7 bis 12 abgelehnt. Auftraggeber muss Passwort oder Schlüssel bestätigen. |
| 2026-12-26 (Sitzung 13) | Render-Sandboxes: kein neuer Anmeldeversuch. Die Vorgaben `B4_…`, `Claude_B4_…` und `ab3429…` wurden in Sitzung 7 bis 12 bereits abgelehnt. | BLOCKED | Auftraggeber liefert das gültige Passwort oder einen Schlüssel. |
| 2026-12-26 (Sitzung 11) | Render-Sandbox | `4f4e32c` | Keine neuen Anmeldeversuche. Die Formen `B4_`, `Claude_B4_`, `CLAUDE_B4_` und `ab3429…` sind alle bereits abgelehnt. Nichts auf dem Server ausgeführt. | BLOCKED | Auftraggeber muss das exakte Passwort oder einen SSH-Schlüssel bestätigen. Details in RENDER.STATE.md. |
| 2026-12-26 01:58 | Render-Sandbox | `9fa9716` | paramiko Passwort-Login, je ein Versuch, CPU `22811` und GPU `22822` | BLOCKED | `AuthenticationException` auf beiden Hosts. Kein Befehl auf dem Server ausgeführt. |
| 2026-12-26 00:57 | Render-Sandbox | `221bd1a` | Erreichbarkeit beider Hosts ohne Passwort (`PreferredAuthentications=none`) | BLOCKED | Ports 22811 und 22822 erreichbar, Methoden `publickey,password`. Keine Anmeldung in diesem Lauf. Details in RENDER.STATE.md. |
| 2026-12-25 | 1D-Fix | `e1fc51c` | npm run check, harness:build, build:web, check:net, build (Sitzung 7, sauberer Checkout von `e1fc51c`, npm ci) | PASS | Alle Exit 0. 17 Strecken, `All tracks passed`, Relay HTTP 200, `dist/index.html` 34,8 MB. |
| 2026-12-25 | Sitzung 7 | `435032d` | Anmeldung externe Render-Sandbox (SSH, Port 22811, Benutzer root) | BLOCKED | Anmeldung mit zwei Passwortformen abgelehnt. Kein weiterer Versuch ohne bestätigtes Passwort. |
| 2026-12-25 | Sitzung 7 | `1ccf2bc` | SSH root@connect0.k-obs.com:22811, paramiko, zwei Passwortformen erneut | BLOCKED | `Authentication failed` bei beiden. Keine Einrichtung. Details in RENDER.STATE.md. |
| 2026-12-25 | 1H | `3a54a0d` (Branch `…_CLAUDE_9E`, andere Linie) | Nutzerprobe RTX 4090, `proben.json` | PASS (fremde Linie) | Material-Kern 0,22 ms bei 2560x1440, Ganzes Bild 23,5 ms, 480 Messungen, keine Meldungen. Nicht auf dieser Branch, daher nicht abgenommen. |
| 2026-12-25 | Render-Sandbox | `0aca536` | SSH auf `connect0.k-obs.com` Ports `22811` (CPU) und `22822` (GPU), Benutzer `root`, mit Passwortform `Claude_B4_…` | BLOCKED | `Permission denied (publickey,password)` auf beiden Hosts. Nichts auf dem Server verändert. Eintrag in RENDER.STATE.md. |
| 2026-12-27 | 24 Staub-Ränder | `56bb7e6` | npm run check (sauberer Stand im Root, npm ci vorhanden) | PASS | `All tracks passed`, Relay HTTP 200, Exit 0. |
| 2026-12-25 | 1D-Fix | `e1fc51c` | Sichtprobe Boden bei Renntempo in voller Güte | BLOCKED | Keine Grafikkarte in der Sandbox. Probe nur auf dem Rechner des Auftraggebers mit `REF_GPU=1`. |
| 2026-12-25 | 1D-Fix | `369c55f` | node tools/harness/ref.mjs magma --only landschaft --query "fast&aa=none" | PASS (Probe) | 147 Pipelines, 0 Meldungen, keine durchsichtigen Bodenstellen sichtbar. Ausgangslage und jetzt gleich. |
| 2026-12-25 | 1D-Fix | `369c55f` | node tools/harness/ref.mjs boonta --only landschaft (Standard) | PASS (Probe) | 173 Pipelines, 14 Texturen, 0 Meldungen, Sand neben der Strecke voll. Ausgangslage und jetzt gleich. Der gemeldete Fehler ist hier NICHT reproduziert. |
| 2026-12-24T19:50Z | 1N | `348e95503778cb63b2ec6545d3b3f79c413ae12d` | npm run check im sauberen Checkout | PASS | 407 Modultests, 26 Modelle, 17 Strecken, Relay, Exit 0. Streckenwerte gleich `73eb6fb`. |
| 2026-12-24T19:44Z | 1G | `17dc98a3908d6c75caefe43cd82ada85a2a44bcf` | Prüfseite magma (`fast`), Startplatz, WebGPU | PASS | 0 Meldungen, Fernkulisse steht im Dunst des Himmels. |
| 2026-12-24T19:44Z | 1G | `17dc98a3908d6c75caefe43cd82ada85a2a44bcf` | npm run check im sauberen Checkout, harness:build, build:web, check:net | PASS | 407 Modultests, 17 Strecken, Streckenwerte gleich `73eb6fb`, HTTP 200, alle Exit 0. |
| 2026-12-24T19:44Z | 1N | `348e95503778cb63b2ec6545d3b3f79c413ae12d` | npm run build ohne Vorgaben | PASS | Exit 0 in 20 s, dist/index.html 34,8 MB. |
| 2026-12-24T19:44Z | 1N | `17dc98a3908d6c75caefe43cd82ada85a2a44bcf` | npm run build mit 900 MB Heap | FAIL | Exit 134, die Himmel vergrößern die Einzeldatei auf 34,8 MB. Das Skript `build` setzt jetzt selbst 1.100 MB. |
| 2026-12-24T19:44Z | 1F | `17dc98a3908d6c75caefe43cd82ada85a2a44bcf` | Tag-Nacht-Zeitraffer im Browser, Spiegelungen neu backen | BLOCKED | Zeitlimit nach dem Aufwärmen (213 Pipelines, 0 Meldungen). Überblendung nur im Modultest belegt. |
| 2026-12-24T19:22Z | 1M | `e819b9ff77bc0dfc69eb10e6c54e4bf4b91d7e05` | Prüfseite magma (`fast`), Startplatz, WebGPU | PASS | 0 Meldungen, 206 Pipelines, glatte Kanten an Tor und Pods, Verlauf der Glättung bleibt erhalten. |
| 2026-12-24T19:22Z | 1M | `e819b9ff77bc0dfc69eb10e6c54e4bf4b91d7e05` | npm run check im sauberen Checkout | PASS | 407 Modultests, 26 Modelle, 17 Strecken, Relay, Exit 0. Zeilen layout und tunnels gleich `73eb6fb`. Gilt für 1D bis 1N. |
| 2026-12-24T19:10Z | 1G | `1b0a30e386534ed42e438e18fb1bc8314f8e8b1d` | Prüfseite boonta (`fast`), Startplatz, WebGL2 | PASS | 0 Meldungen. Felswand zur Sonne hin sichtbar, Bergkanten heben sich vom Himmel ab, Kontrast sinkt mit der Entfernung in Himmelsfarbe. |
| 2026-12-24T19:10Z | 1M | `1b0a30e386534ed42e438e18fb1bc8314f8e8b1d` | Prüfseite boonta (`fast`), Startplatz, WebGL2 | FAIL | Treppen an Tor und Pods. `cut()` setzte ein Merkfeld, das im nächsten Bild wieder `cut()` auslöste, TRAA und Bewegungsunschärfe waren dadurch wirkungslos. Reihenfolge berichtigt. |
| 2026-12-24T19:05Z | 1M | `e327720057a99190fdd75df032edccc4912e4098` | npm run check im sauberen Checkout | SKIP | Abgebrochen und auf `e819b9f` wiederholt. |
| 2026-12-24T19:05Z | 1M | `1b0a30e386534ed42e438e18fb1bc8314f8e8b1d` | npm run check im sauberen Checkout | FAIL | Test „profile: every setting …“: acht neue Felder fehlten im Standardprofil und tauchten erst nach dem Laden auf. Im Standardprofil ergänzt. |
| 2026-12-24T18:58Z | 1G | `c037183add7fb7525a7e37428a7b42821524dd69` | Prüfseite boonta (`fast`), Startplatz, WebGPU | FAIL | Läuft ohne Meldung, aber der Dunst überstrahlt zur Sonne hin die Kulisse. Helligkeit und Sonnenanteil gesenkt. |
| 2026-12-24T18:51Z | 1M | `d1b5ca9e7e51188525739d95c32635d34337098c` | Prüfseite boonta, Verfolger mit 110 m/s | BLOCKED | Ansicht im Zeitlimit nicht erreicht. |
| 2026-12-24T18:51Z | 1M | `d1b5ca9e7e51188525739d95c32635d34337098c` | ONLY="camera: at 0" npm run check:unit | PASS | Mit beiden Reglern auf 0 exakt 0 in allen sechs Kanälen. Federn erreichen bei 10, 30, 60 und 144 Bildern je Sekunde denselben Endwert. |
| 2026-12-24T18:47Z | 1N | `39cea2750eb7bb539df552219183f075006961b3` | Prüfseite boonta, ausgebrannte Pixel unter 0,5 % | PASS | Vier Aufnahmen: höchstens 0,007 % ausgebrannt (Grenze 0,5 %). |
| 2026-12-24T18:47Z | 1F | `fc9e19e51bba4eff39688d202f4ece870061dfe1` | Prüfseite boonta mit Chromkugel in voller Güte | BLOCKED | Zeitlimit von 700 s vor dem ersten Bild erreicht (222 Pipelines in 169 s übersetzt, 0 Meldungen). Wiederholung mit `fast`. |
| 2026-12-24T18:43Z | 1G | `c037183add7fb7525a7e37428a7b42821524dd69` | Prüfseite boonta, Startplatz und Landschaft, WebGPU und WebGL2 | PASS | Startplatz auf beiden Renderern, Landschaft auf WebGPU, 0 Meldungen. Kontrast der Berge sinkt mit der Entfernung in Himmelsfarbe. |
| 2026-12-24T18:43Z | 1G | `c037183add7fb7525a7e37428a7b42821524dd69` | npm run check | SKIP | Ersetzt durch den Lauf auf `17dc98a`. |
| 2026-12-24T18:35Z | 1F | `fc9e19e51bba4eff39688d202f4ece870061dfe1` | ONLY="photographic skies" npm run check:unit | PASS | 2 Tests: jede Welt, Stunde und Wetterlage hat einen Himmel, Lichthöhe gleich Foto auf 0,01°, Sprünge unter 0,3 EV. |
| 2026-12-24T18:35Z | 1F | `fc9e19e51bba4eff39688d202f4ece870061dfe1` | Prüfseite boonta mit Chromkugel (`probe`), WebGPU und WebGL2 | BLOCKED | Startplatz läuft auf WebGPU und WebGL2 ohne Meldung, die Kugel liegt aber außerhalb des Ausschnitts. Sonnenstand bisher nur rechnerisch belegt. |
| 2026-12-24T18:35Z | 1F | `fc9e19e51bba4eff39688d202f4ece870061dfe1` | npm run check im sauberen Checkout | PASS | 406 Modultests, 26 Modelle, 17 Strecken, Relay, Exit 0. Zeilen layout und tunnels gleich `73eb6fb`. |
| 2026-12-24T18:35Z | 1E | `73eb6fb1a9a32523cf9308d6815bc43e032f3eb8` | npm run check im sauberen Checkout (Baum gleich `3c051c4`) | PASS | 17 Strecken, 26 Modelle, Relay, Exit 0. Gilt auch für 1D. |
| 2026-12-24T18:35Z | 1E | `73eb6fb1a9a32523cf9308d6815bc43e032f3eb8` | Prüfseite magma (`fast`), `next`, WebGPU und WebGL2 | PASS | 0 Shader- und Konsolenfehler, 204 und 198 Pipelines, höchstens 12 von 16 Texturen je Stufe. WebGL2 meldet nur einen Leistungshinweis des Software-Treibers. |
| 2026-12-24T17:24Z | 1D | `969c861642d5d1c0abeebed5ddbbbef69ab0117e` | Bildprobe boonta, Startplatz, Effekte einzeln an und aus | BLOCKED | Drei Anläufe im Zeitlimit des Software-Renderers geendet. `fast` schaltet die Verdeckung ab und taugt dafür nicht. In voller Güte übersetzen alle 222 Pipelines auf WebGPU ohne Meldung. |
| 2026-12-24T17:04Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | Prüfseite boonta, `engine=next` mit TRAA auf WebGL2, Startplatz | PASS | 202 Pipelines, keine Konsolen- oder Shadermeldung. |
| 2026-12-24T16:59Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | harness:build, build:web, check:net, build auf diesem Code | PASS | Alle vier Exit 0, HTTP 200, dist/index.html 31,1 MB. |
| 2026-12-24T16:58Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | Standbild nach zwölf Bildern, 512 x 288 auf 1280 x 720 | PASS | Keine Treppen an Starttor und Pods, keine Konsolenmeldung. |
| 2026-12-24T16:58Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | Geschwindigkeitspuffer am Startplatz, `next` auf WebGPU | PASS | Kamera in Ruhe: 147.456 Bildpunkte exakt 0. Gegenprobe mit 0,5 m Versatz: 72,2 % bewegt, danach wieder 0. Sprung um 40 m verwirft den Verlauf einmal. |
| 2026-12-24T16:46Z | 1C | `6381969006100b15a44300ba851eb7bb844fedb4` | npm run check im sauberen Klon | PASS | 403 Modultests, 26 Modelle, 17 Strecken, Streckenwerte gleich 1B, Exit 0. |
| 2026-12-24T16:44Z | 4A | `25d91d54ca64038a50282bb2f3420c7e4000021e` | Zwei Messläufe hintereinander im Browser (`next`, WebGPU, 0,1 s) | PASS | Zielpunkte 206,0 und 205,2 m. GPU gesamt 3440 und 3361 ms, 2,3 % Abweichung auf dem Software-Renderer. Keine Pipeline nachgebaut. |
| 2026-12-24T16:34Z | 4A | `25d91d54ca64038a50282bb2f3420c7e4000021e` | npm run check im sauberen Klon | PASS | 403 Modultests, 17 Strecken, Streckenwerte gleich 1B, Exit 0. |
| 2026-12-24T16:17Z | 4A | `9be2e1533eb6efa19313179809dc968de7f16ca0` | Zwei Messläufe hintereinander im Browser, Zielpunkt vergleichen | FAIL | 249,0 gegen 219,2 m. Gegnerfeld würfelte nach dem Laden, Countdown lief vor der Übernahme an. |
| 2026-12-24T16:29Z | 4A | `9be2e1533eb6efa19313179809dc968de7f16ca0` | npm run check im sauberen Klon | PASS | 403 Modultests, 17 Strecken, Streckenwerte gleich 1B, Exit 0. |
| 2026-12-24T16:15Z | 1B | `21a93eaefad6b00751e1cddebad369f4ae102d4b` | Alte gegen neue Kette auf r188, `engine=classic`, Startplatz | PASS | 97,9 % der Pixel gleich, Rest höchstens 1 von 255. `next` gegen `classic`: höchstens 8, Mittel 0,11. |
| 2026-12-24T16:15Z | 1B | `21a93eaefad6b00751e1cddebad369f4ae102d4b` | Prüfseite boonta, `engine=next` auf WebGPU und WebGL2 | PASS | Startplatz und Verfolger ohne Konsolen- oder Shadermeldung. 228 und 216 Pipelines nach dem Aufwärmen. |
| 2026-12-24T15:48Z | 1B | `21a93eaefad6b00751e1cddebad369f4ae102d4b` | npm run check im sauberen Klon | PASS | 402 Modultests, 26 Modelle, 17 Strecken, Relay, Exit 0. |
| 2026-12-24T09:00Z | 1A | `d6451fc3f7ee0275eaa54b4a8c0c641776ae2584` | node tools/harness/ref.mjs boonta in sauberem Klon | PASS | Vier Ansichten in einem Lauf, Exit 0, 0 Meldungen, 767 s. |
| 2026-12-24T08:35Z | 1A | `fd4323eec039ea8ee685f747229aa1635e7ec0d2` | node tools/harness/ref.mjs boonta --base --only landschaft in sauberem Klon | FAIL | Fehlendes Bild aufgenommen, aber 506 s: Der GPU-Prozess des ersten Browsers lief nach close() weiter, zwei Browser teilten sich 2 GB. Browser wird jetzt samt Kindprozessen beendet. |
| 2026-12-24T08:15Z | 1A | `ffd1b19653e021a5cf4551e9f084387d29c3e6ce` | node tools/harness/ref.mjs boonta --base in sauberem Klon | FAIL | Sieben von acht Bildern. Browser beim letzten Bild der Ausgangslage vom System beendet (Speicher). Zweiter Versuch eingebaut. |
| 2026-12-24T07:40Z | 1A | `ffd1b19653e021a5cf4551e9f084387d29c3e6ce` | npm run check in sauberem Klon | PASS | 17 Strecken, 26 Modelle, Relay, Exit 0. Zeilen layout und tunnels gleich der Basis. |
| 2026-12-24T07:05Z | 1A | `7b62c54c622881938856ac87fc6b747945efba22` | tsc --noEmit -p . | FAIL | TS2304 in tools/harness/game.ts: Typ GPUDevice unbekannt. Durch eigenen Strukturtyp ersetzt. |
| 2026-12-24T06:35Z | 1A | `b6471f3294d915124089b58983e361f2de6ceb0f` | Sichtprüfung des Bogens boonta | FAIL | Linke Spalte bei tempo zeigt den Startplatz, Gegnerfeld in beiden Spalten verschieden. |
| 2026-12-24T05:58Z | 1A | `caaaa6de7de16afc5df2d941ee4494d70b0574f3` | npm run check auf dem Sitzungsstart | PASS | 17 Strecken, 26 Modelle, Relay. Zeilen layout und tunnels als Vergleichswert gesichert. |
| 2026-12-24T03:20Z | 1A | `8cb04c89f74c5f0de6844214e71e76f373d50649` | npm run check, harness:build, build:web, check:net, build in sauberem Klon | PASS | Alle fünf mit Exit 0, 17 Strecken, 26 Modelle, Offline-Datei 31,0 MB, keine geänderten Dateien. |
| 2026-12-24T03:12Z | 1A | `8cb04c89f74c5f0de6844214e71e76f373d50649` | Lokale Links in Plan, Übergabe, Bericht und Referenz | PASS | 116 Links, keiner defekt. |
| 2026-12-24T03:05Z | 1A | `7c7b1d5d6ca994ca0a6e848cd2577cd6f771a670` | Referenz: tsc, Textur-Skript, sieben Ansichten auf WebGPU | PASS | Keine Typ-, Shader- oder Konsolenfehler, 2,1 Mio. Dreiecke im Racer. |
| 2026-12-24T02:27Z | 1A | `013427c10845814b92f1d2d3d62e255c002b20ef` | npm run build mit GOMAXPROCS=1 und 900 MB Heap in sauberem Klon | PASS | dist/index.html 31,0 MB, 18 s. |
| 2026-12-24T02:26Z | 1A | `013427c10845814b92f1d2d3d62e255c002b20ef` | npm run check, harness:build, build:web, check:net in sauberem Klon | PASS | Alle vier mit Exit 0, keine geänderten Dateien. |
| 2026-12-24T02:20Z | 1A | `013427c10845814b92f1d2d3d62e255c002b20ef` | Links der Plandateien, 56 Himmel- und Textur-IDs gegen den Poly-Haven-Katalog | PASS | 86 lokale Links ohne Fehler, alle IDs vorhanden. |
| 2026-12-24T00:50Z | 1A | `ad92221a3ee6b57398aaad3969972eedb4a3d3d8` | npm run check auf der Basis | PASS | 17 Strecken, 26 Modelle, Relay. Laufzeit 3:59 min. |

## PROBLEMS/LIMITS

- **Render-Sandboxes `22811` (CPU) und `22822` (GPU):** Anmeldung in Sitzung 24 mit mehreren Schreibweisen abgelehnt. Keine Einrichtung, `/root/RENDER.STATE.md` dort nicht angelegt. Nächste Aktion: exaktes Passwort oder Schlüssel vom Auftraggeber.
- **Speicher:** `npm run build` wurde einmal vom System beendet (Exit 137). Der Wiederholungslauf ging durch. Bei Wiederholung zuerst `dist/` und `build/` löschen und keine weiteren Prozesse laufen lassen.
- **Render-Sandboxes 22811 und 22822:** Vorgabe-Passwort seit Sitzung 7 bis 18 abgelehnt. In Sitzung 19 kein neuer Versuch. Nächste Aktion: Auftraggeber liefert das exakte Passwort oder einen Schlüssel.
- **Build auf 2 GB RAM:** `npm run build` wurde zweimal vom System beendet (Exit 137). Dritter Lauf Exit 0, ohne Codeänderung dazwischen. Der Abbruch hängt vom Speicher ab. Bei Wiederholung zuerst andere Prozesse beenden.
- **Externe Render-Sandbox:** SSH-Anmeldung auf `connect0.k-obs.com:22811` (root) abgelehnt, zweimal. Entsperren: das Passwort vom Auftraggeber bestätigen lassen. Zugangsdaten gehören nicht in Dateien. Stand: [RENDER.STATE.md](RENDER.STATE.md).
- **Zwei Linien:** `…_Claude_B4` (eigene Linie, 1D-Fix) und `…_CLAUDE_9E` (andere Linie ab `84508b6`, enthält 1G und 1H). Nicht vermischen ohne Freigabe.
- **Lokaler Clone nach Neustart:** `.git` fehlte, wurde flach geholt. `core.fileMode=false` gesetzt, weil Dateimodi beim Kopieren verloren gingen.
- **RTX-Proben (1G, Stand `a1efca3`):** Liegen auf Branch `01a29b76-…_CLAUDE_9E` (Commit `954fe27`, Ordner `User_Uploads/Bildproben/26122517/`). Nicht auf diesem Branch. Nicht vermischen. Ergebnis 1G: 0,17 ms bei 2560x1440, Grenze 1,2 ms, auf RTX 4090.
- **1D, 1F, 1G, 1M:** je eine Bildprobe in voller Güte offen, siehe NEXT STEP. 1G verlangt zusätzlich die Zeitmessung auf der RTX 4090 (unter 1,2 ms), örtliche Nebelkörper fehlen. 1M: keine Tiefenschärfe im Hangar.
- **1F:** Der Wechsel zwischen zwei Himmeln mit neu gebackenen Spiegelungen ist im Browser ungeprüft.
- **1C:** Bei bewegter Kamera meldet mindestens ein Bildpunkt eine Geschwindigkeit von 72.333 Bildpunkten. TRAA verwirft ihn. Vor der Bewegungsunschärfe (1M) die Stelle suchen und den Wert begrenzen.
- **4A:** Die Abnahme „höchstens 3 % Abweichung auf deinem Rechner“ kann nur der Auftraggeber bestätigen. In der Sandbox liegen zwei Läufe 0,8 m auseinander, weil das erste Rennen Zustände auf der Seite hinterlässt.
- **1B, offen für den Auftraggeber:** r188 rechnet die Mehrfachstreuung der Umgebungsspiegelung neu. Metall in `classic` weicht deshalb von r187 ab (Startplatz: Mittel 1,4, höchstens 63 von 255; Himmel und Gelände sind gleich). Pixelgleich ginge nur mit einer Kopie des alten Lichtmodells. `classic` entfällt mit 1P.
- Die Sandbox hat 2 GB RAM und keine Grafikkarte. Bildraten sind hier nicht messbar.
- Parallele Renderläufe haben die Sandbox am 24.12. zum Absturz gebracht. Vor langen Läufen pushen, nie zwei gleichzeitig.
- `npm run build` braucht seit den Foto-Himmeln 1.000 MB Heap. Das Skript setzt 1.100 MB. Ohne Auslagerungsspeicher beendete das System am 24.12. einen Lauf mit 1.300 MB.
- Der Branch `01a29e8a-c14a-77e2-90fe-cdb958cdd2f5_Claude_4d` gehört zu einem parallelen Planungslauf und bleibt unberührt.

## COMMITS

- **`THIS`:** Sitzung 34: Receipt. Remote-Stand `83c3487` übernommen, `npm run check` PASS, Bodenprobe `magma` PASS, `boonta` BLOCKED (Speicher 2 GB).
- **`THIS`:** Sitzung 32: Wiederaufnahme nach Neustart, Remote-Stand `34be6a8`, Render-Sandbox BLOCKED (Anmeldung abgelehnt). Kein Code geändert.
- **`08428c5`:** Sitzung 30: Wiederaufnahme, npm run check PASS, Render-Sandbox erneut BLOCKED. Agent-1-Wunsch zum Messlauf im Code bestätigt.
- **`25f44ac`:** STATE: Sitzung 26, Wiederaufnahme nach Unterbrechung, npm run check PASS auf `4d424b4`, Render-Sandbox BLOCKED.
- **`b08fb53`:** Sitzung 28: Messlauf zieht Modelle auf dem Bild-Strom (Bitte Agent 1), Prüfungen PASS, Render-Sandbox BLOCKED.
- **`THIS`:** Sitzung 31: Wiederaufnahme, npm run check PASS auf `b72ae4d`, Render-Sandbox erneut abgelehnt (BLOCKED).
- **`b72ae4d`:** Sitzung 30: npm run check PASS auf `08428c5`, Render-Sandbox BLOCKED.
- **`b08fb53`:** Sitzung 29: Remote-Stand übernommen, npm run check PASS auf `b08fb53`, Render-Sandbox erneut abgelehnt (BLOCKED).
- **`ea6dcd1`:** STATE: Sitzung 27, Wiederaufnahme auf `25f44ac`, npm run check PASS, Render-Sandbox erneut BLOCKED (Authentication failed auf 22811 und 22822).
- **`4d424b4`:** STATE: Sitzung 25, Wiederaufnahme, npm run check PASS auf `56bb7e6`, Render-Sandbox BLOCKED.
- **`56bb7e6`:** STATE: Sitzung 24, Teil-2-Bitte Staub-Ränder in `particles.ts`, Prüfungen PASS, Sichtprobe BLOCKED, Render-Sandbox BLOCKED.
- **`7836774`:** STATE: Sitzung 23, Render-Sandbox weiter BLOCKED (Ports erreichbar, kein Anmeldeversuch).
- **`36f030f`:** STATE: Sitzung 20, Zugangsdaten-Fragment aus dem neuen Eintrag entfernt.
- **`8be9bffbcbf8df1e2a5c0162c9f3cc5f4c345750`:** STATE: Sitzung 16, Wiederaufnahme, Render-Sandbox weiter BLOCKED (kein neuer Anmeldeversuch).
- **`cf135b96763ef605ccf642ea8bfd7d8f97d33634`:** Sitzung 19: 2F-Sonderwunsch (keine Pflanzen auf Tatooine und Mustafar), Modultest, Doku. Branch `01a29b76-…_Claude_B4`.
- **`8e5c0119a01590bb7acd85eada9d1b9b3296749c`:** STATE: Sitzung 18, Render-Sandbox erneut BLOCKED, 2A-Frage beantwortet (Gate: Teil 1 offen).
- **`5fce111`:** STATE: Sitzung 17, Wiederaufnahme, npm run check PASS auf `8be9bff`, Render-Sandbox BLOCKED.
- **`b026a5e`:** Sitzung 15: Wiederaufnahme auf Branch-Stand `7b4d2ce`, Render-Sandboxes erneut abgelehnt (BLOCKED). Teil 3 nicht berührt.
- **`7b4d2ce`:** Sitzung 14: Wiederaufnahme, Repo wiederhergestellt, Render-Sandbox BLOCKED (keine neuen Versuche). Teil 3 nicht berührt.
- **`d7c87cb`:** Sitzung 13: Parallelbetrieb Teil 3 dokumentiert. Base-Branch `Claude_part3-base` bei `e914bdb` angelegt, Handoff und Startbefehl dort committet. Render-Sandboxes weiterhin ohne Anmeldung (BLOCKED, kein neuer Versuch).
- **`8c3b47b`:** Sitzung 12: Wiederaufnahme. Render-Sandboxes auf 22811 und 22822 mit der Vorgabe `Claude_B4_ab3429…` erneut abgelehnt (je ein Versuch, Paramiko). BLOCKED. RENDER.STATE.md ergänzt.
- **`c9a2927`:** Sitzung 11: Wiederaufnahme. Render-Sandboxes weiterhin ohne Anmeldung, BLOCKED. Repo nach Neustart wiederhergestellt.
- **`4f4e32c`:** Sitzung 10: Anmeldung auf beiden Render-Sandboxes mit Suffix-Passwort erneut abgelehnt, BLOCKED. RENDER.STATE.md ergänzt.
- **`d62270f`:** Sitzung 9: Render-Sandboxes erneut abgelehnt (Vorgabe-Form), Handoff ergänzt.
- **`9fa9716`:** Sitzung 7 (vierter Lauf): Erreichbarkeit beider Sandboxes ohne Passwort geprüft, beide BLOCKED. Keine Anmeldung.
- **`0aca536`:** Sitzung 7 (Wiederaufnahme): Sandbox weiter BLOCKED, `RENDER.STATE.md` angelegt, Linienkonflikt zu `…_CLAUDE_9E` dokumentiert, Nächste Aktion neu gesetzt.
- **`1ccf2bc`:** Sitzung 7: Receipt zu externer Sandbox (BLOCKED, Anmeldung) und Verweis auf RTX-Proben in Branch `…_CLAUDE_9E`, nicht übernommen.
- **`435032d`:** Sitzung 7: Receipt zu `e1fc51c`. Alle Freigabeprüfungen PASS, 1D-Fix automatisch verifiziert, Sichtprobe in voller Güte BLOCKED (Branch `01a29b76-…_Claude_B4`).
- **`e1fc51c`:** STATE: Sichtproben 1D-Fix (magma, boonta), Befund nicht reproduziert.
- **`84508b66b61d7de0e613df77f262a3f314a51464`:** Stand `Claude_proto` beim Sitzungsstart (Basis, kein eigener Commit).
- **`348e95503778cb63b2ec6545d3b3f79c413ae12d`:** 1N: Abnahme, Speichergrenze im Build-Skript, Doku der Schritte 1D bis 1N.
- Älter: 1N: Quittung.
- **`348e95503778cb63b2ec6545d3b3f79c413ae12d`:** 1N: Abnahme, Speichergrenze im Build-Skript, Doku der Schritte 1D bis 1N.
- **`17dc98a3908d6c75caefe43cd82ada85a2a44bcf`:** 1G: Fernkulisse im Dunst des Foto-Himmels.
- **`e819b9ff77bc0dfc69eb10e6c54e4bf4b91d7e05`:** 1M: Verlauf nur bei einem echten Kameraschnitt verwerfen.
- **`e327720057a99190fdd75df032edccc4912e4098`:** 1N: Neue Regler im Standardprofil.
- **`1b0a30e386534ed42e438e18fb1bc8314f8e8b1d`:** 1G: Dunst dunkler als der Himmel dahinter. 1E: Wolkenschatten aus dem Foto-Himmel.
- **`d1b5ca9e7e51188525739d95c32635d34337098c`:** 1M: Kamera auf Federn, weiches Wackeln, Bewegungsunschärfe je Pixel, Tiefenschärfe.
- **`39cea2750eb7bb539df552219183f075006961b3`:** 1N: Tonkurve wählbar, Farbkorrektur je Welt, Regler für Helligkeit, Kontrast und Sättigung.
- **`c037183add7fb7525a7e37428a7b42821524dd69`:** 1G: Luftvolumen mit Schatten, Dunst in Himmelsfarbe, Düsenlicht im Dunst.
- **`fc9e19e51bba4eff39688d202f4ece870061dfe1`:** 1F: Foto-Himmel je Welt und Wetter, Spiegelungen daraus, Belichtung nach dem Bild.
- **`e161e715ae3c00573ce227fd963617b12d0b5677`:** 1E: Quittung, Sitzung 5 auf eigenem Branch.
- **`73eb6fb1a9a32523cf9308d6815bc43e032f3eb8`:** 1E: Drei Schattenkästen um den Pod in einer Textur.
- **`e6be361d72f246b23848bc034b39ec94f2e7359a`:** 1D: Puffer als einfache Textur, Verdeckung nur auf beleuchteten und nahen Flächen, schnelle Shaderprobe.
- **`969c861642d5d1c0abeebed5ddbbbef69ab0117e`:** 1D: Verdeckung und Kontaktschatten aus dem Vorpass, SSGI als Option.
- **`845d878d10b8cc55c7458a4a922388c573354c7a`:** 1D: Nachweis für TRAA auf WebGL2 nachgetragen.
- **`d3bbb44933e352c5c070de3ee123ee198829d048`:** 1D: Doku der Schritte 1B, 4A und 1C, Einstieg für den nächsten Schritt.
- **`a072bf0346d11f36ad435670003ddd690fe62468`:** 1C: Quittung.
- **`6381969006100b15a44300ba851eb7bb844fedb4`:** 1C: Zeitliche Kantenglättung und Schärfung in der neuen Kette.
- **`6339c5d4e4646bfab715641bb37ad1b177e172ae`:** 4A: Quittung.
- **`25d91d54ca64038a50282bb2f3420c7e4000021e`:** 4A: Gleiches Feld und gleiche Uhr in jedem Messlauf.
- **`9be2e1533eb6efa19313179809dc968de7f16ca0`:** 4A: Anlauf der Messfahrt ohne Zeichnen.
- **`e209dda876f30e749ea9a639797c74747bd69468`:** 4A: Messstand mit fester Messfahrt, Text und JSON.
- **`9d0b29b361ee132a1352ed7746c1cacb7536fbf9`:** 1B: Quittung.
- **`21a93eaefad6b00751e1cddebad369f4ae102d4b`:** 1B: Three.js r188 und neues Render-Gerüst neben der alten Kette.
- **`6083e19a6e935a77f615dd4347f76fcecfcbdc29`:** 1A: Quittung.
- **`d6451fc3f7ee0275eaa54b4a8c0c641776ae2584`:** 1A: Browser nach jedem Lauf vollständig beenden.
- **`fd4323eec039ea8ee685f747229aa1635e7ec0d2`:** 1A: Zweiter Versuch, wenn das System den Browser beendet.
- **`ffd1b19653e021a5cf4551e9f084387d29c3e6ce`:** 1A: Typfehler im Harness behoben.
- **`7b62c54c622881938856ac87fc6b747945efba22`:** 1A: Aufnahme wartet auf die GPU, festes Gegnerfeld.
- **`b6471f3294d915124089b58983e361f2de6ceb0f`:** 1A: Vergleichswerkzeug mit vier Ansichten, Messwerten und Bewertungsbogen.
- **`caaaa6de7de16afc5df2d941ee4494d70b0574f3`:** 1A: Sitzung 2 übernimmt den Plan auf eigenem Branch.
- **`43dc152222cde7b506b16ea8e613b63cbf81316f`:** 1A: Quittung der Planung, Verweis bei Befund B3 berichtigt.
- **`8cb04c89f74c5f0de6844214e71e76f373d50649`:** 1A: Referenzbilder, Haltepunkte und gemessenes Speicherbudget.
- **`7c7b1d5d6ca994ca0a6e848cd2577cd6f771a670`:** 1A: Demo-Racer als Grafikreferenz mit Textur-Skript.
- **`6cfb82cb8568bd059cfe52066a1ba9aeb3223e1d`:** 1A: Ausgangsbilder, Bericht und Übergabe zum Grafikplan.
- **`013427c10845814b92f1d2d3d62e255c002b20ef`:** 1A: Planungs-Checkpoint mit Plan in vier Teilen und Weltvorgaben.

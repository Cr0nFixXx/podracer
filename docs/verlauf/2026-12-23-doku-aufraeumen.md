# Dokumentation aufgeräumt, geprüft und archiviert

**Auftrag (2026-12-23):** Anfangscheck überspringen; vor dem Merge die großen, überfüllten Doku-Dateien aufräumen, auf Richtigkeit prüfen, alte Einträge ins Archiv auslagern, veraltete Punkte in `TODO.md` bereinigen und sämtliche User-Testaufgaben aus `TODO.md` entfernen.

## Stand und wichtiger Hinweis zur Branch

- **Zweig:** `01a27797-6ac0-7995-9948-72b93020951f_gemini`, Basis `arena` @ `6ce5508b470debe992e94c7e947ed4678d27004b`.
- **Wiederaufnahme:** Die lokale Sandbox-Kopie (ohne `.git`) entsprach exakt `1fbb4bb` (`FINAL_REVIEW`). Auf GitHub stand der Zweig jedoch bereits **11 Commits weiter bei `492ae6d4db91a1759c20b28406d405dc9f8afad1`** (letzter Code-Commit `930e5ab`, 2026-12-22: 3D-Scheinwerfer `1A`, flackerfreie `sunShafts` + Tunnelnebel `1B`, Horizon-/Portal-Culling `2A`, Ultra-/Gegner-Performance `2B`, Rückansicht `3A`). Die Arbeit setzt sauber auf `492ae6d` auf.
- **Offen in `STATE.md`:** `4A` (Chromium-Sichtprüfung, A/B-Messung, WebGPU `check:gpu`) und `4B` (voller `npm run check`, Abschlussprotokoll für `1A`–`3A`) sind für `930e5ab` **noch nicht gelaufen** und bleiben in `STATE.md` offen. Diese Runde ändert ausschließlich `.md`-Dateien (kein Code, keine Assets, kein `package.json`/`vite.config.ts`, kein `.archiv/`, kein `CLAUDE.md`).

## Größenvergleich (aktive Doku, −76,3 %)

Alle 13 Vor-Aufräum-Stände (Commit `492ae6d`) liegen vollständig und mit angepassten relativen Links in [`docs/archiv/2026-12-23/`](../archiv/README.md).

| Datei | Vorher (B) | Nachher (B) | Änderung |
|---|---:|---:|---:|
| `HANDOFF.md` | 54 306 | 6 279 | −88,4 % |
| `TODO.md` | 41 698 | ~9 960 | −76,1 % |
| `README.md` | 69 316 | 18 799 | −72,9 % |
| `DESIGN.md` | 85 798 | 19 181 | −77,6 % |
| `CONTEXT.md` | 26 091 | 11 932 | −54,3 % |
| `docs/regeln/strecken.md` | 129 678 | 18 109 | −86,0 % |
| `docs/regeln/tests.md` | 71 326 | 10 535 | −85,2 % |
| `docs/regeln/grafik.md` | 51 527 | 13 843 | −73,1 % |
| `docs/regeln/physik-steuerung.md` | 30 892 | 9 445 | −69,4 % |
| `docs/regeln/pods.md` | 29 715 | 12 264 | −58,7 % |
| `docs/regeln/umwelt.md` | 22 646 | 9 267 | −59,1 % |
| `docs/regeln/ui.md` | 21 953 | 8 724 | −60,3 % |
| `docs/regeln/git-sandbox.md` | 13 756 | 5 521 | −59,9 % |
| **Gesamt** | **648 702** | **~153 860** | **−76,3 %** |

Zusätzlich: `docs/verlauf/README.md` gestrafft (überlange Zeilen gekürzt, `2026-12-21-grafik-pods-strecken-state.md` ergänzt) und zwei defekte relative Links in `docs/verlauf/2026-12-19-vulkanwelt-oovo-state.md` repariert. `docs/adr/*` (4 kompakte, gültige Dateien) und `CLAUDE.md` (laut `TODO.md` nur vom Nutzer zu ändern; dort steht noch „13-track") blieben unberührt.

## Erledigt & korrigierte Fehler (gegen Code `492ae6d`)

- **Aus `TODO.md` entfernt (archiviert in `docs/archiv/2026-12-23/TODO.md`):**
  - Sämtliche User-Testaufgaben (Abschnitt 1 komplett sowie alle „am Gaming-PC fahren/ansehen/messen", „Ziel-GPU", „Ton anhören", „2 Controller", „2 PCs im LAN", „WebGPU-Job starten", „bitte fahren/sichten"-Einträge).
  - Alle bereits abgehakten `[x]`- und „erledigt"-Blöcke (Abschnitt 9).
  - Veraltete Punkte: `strecken-neu` pushen/mergen (via PR #14/#17 in `arena`), „Dynamischer Boden auf Hoch steht auf Aus" (`PRESETS.high.surfaceSim === 1`), „Web-Build nirgends hochgeladen" (Repo-Homepage `podobs.vercel.app`), See-Pipeline-Nachkompilierung (`warmLakeSurfaces`), „Regeln inhaltlich durchsehen" (hiermit erledigt), doppelte Prismenstollen-Zeile, veraltete `17,6/13,1 MB`-Build-Größe (jetzt `27,0/20,9 MB`).
  - Präzisiert/ergänzt: Minimap zeigt Abkürzungen/Nebenstrecken/Höhlenabzweige/Brücken bereits; `entryAlt` prüft nur `br.alt` (nicht `isCave`); `tryCaveBranch`-Ausnahme betrifft nur noch `magma`/`howler` (nicht mehr Kristall); Hinweis auf `src/assets/lineup/*.webp` (gerendert vor den 3D-Scheinwerfern aus `7472600`).
- **Inhaltliche Korrekturen in `README.md`, `DESIGN.md`, `CONTEXT.md`, `docs/regeln/*`:**
  - **2026-12-22-Stand (`1A`–`3A`) eingetragen:** 7 Kameras (`Rückansicht` = Index 6), 14 Aktionen (`lookBack`: `V`/`B`, `R3`), `data-hud-rear`, 3D-Scheinwerfer (5 Bauformen, 32-m-Kegel, auch in Tagestunneln, `makeHeadlightRig` statt `navLights`), `TUNNEL_FOG`/`probeTunnel`, flackerfreie `sunShafts` (18/24 Schritte, `SHAFT_MAX = 0,24`, ohne Mipmap-Gate), `WorldCuller` (`SUN_SHADOW_LAYER = 21`, `LOCAL_SHADOW_LAYER = 22`), 3-stufiges Ultra-Gegner-LOD (`rivalLodTier`).
  - **Zahlen & Fakten korrigiert:** `CONTEXT.md` 22 → 25 Racer; `ui.md` Start-Racer `Kestrel` → `varden`; **alle 17** Strecken kreuzen sich (nicht 16); Streckenlängen 11,5–17,3 km (nicht 7–17 km); längste Nebenstrecke ist Heulerschlucht-Hochbahn (2,86 km, nicht Förderstollen 2,46 km); 16 PBR-Sets (nicht 15); `WARM_FRAMES` 4 → 5; AO 4-Paar/95 m → 6-Paar/38–135 m; Hitzeflimmern 6 → 10 Segmente; Schattenstufe 1 `196 m` (nicht 195 m); `snowDeck` `RedFormat`/2-Kanal → `RGBAFormat` (R/G/B); `Sample.tun` 3 → 4 Arten (`4` = underpass); `alpha`-Pool Ultra `5200` → `5800` + `smokeRoom` 650; `SNOW_CAP = 16 000`; `MAX_WRECKAGE` 96 → 128; Messerflug-Lenkung −40 % → +45 %; Slide-Schwelle `|steer| > 0,25` → `> 0,2`; `WORLD_GRIP = 1`; Untergrund-Werte (`basalt`/`ash` +10 % Hitze, `mirror` −5 %, `methane` −4 % Tempo, Eis −55 % Haftung); Aquilaris-Nebel `Seenebel`; trockene Gischt 3 s → 4–6 s; Repo aktuell öffentlich (nicht privat); Sandbox-Größe 48 MB → ~90 MB ohne `build/`; `npm run check`-Dauer 60–80 s → ~4–5 min in der 2-CPU-Sandbox; `barge` entfernt; Pod-Indizes 0–24; `build/`-Code gzip 0,6 → ~0,9 MB.
  - **Widersprüche & Dubletten entfernt:** alte `≤ S9`–`S20`-Regeln (12-m-Tunnel, offene Lichtschächte, 20-m-Unterführung, gelbweißes Glühen, 30°-Seitenklappen bei Boost, „nur 1 echtes Licht", 3× `Staubfahne`, 3× `npm run save`, doppelte Worktree- und Overhead-Punkte, erledigte Xbox/GameInput-Anekdote, alte verworfenen Strecken-Umrisse, historische Unit-Check-Zähler).

## Nachtrag: Zweitprüfung (`5B`, 2026-12-23)

Nach Wiederaufnahme bei `36f7b2f` wurden alle 13 aktiven Doku-Dateien erneut per Node/`esbuild` und `grep` gegen `930e5ab` geprüft und folgende Rest-Ungenauigkeiten behoben (weiterhin nur `.md`-Dateien):

- **`TODO.md` (38 → 37 offene Punkte, 0 User-Tests):** veralteten Punkt „Ambience-Kit-Zahlen neu dokumentieren" entfernt (Einzel-Dreieckszahlen sind archiviert; CI `ambience:` prüft `5–8` Draws und `< 60 000` Tris); `tools/ci/net.mjs:39-40` → `38-39` (auch in `docs/regeln/tests.md`); `KICK_TODO` (`tools/ci/unit.ts:5210`, `magma:3`) ergänzt; `tryCaveBranch`-Ausnahme präzisiert (unter R 45 m liegen tatsächlich nur `magma` 39,6/30,5 m und `ashfall` 42,0 m – nicht `howler` mit 46,6 m; auch in `docs/regeln/strecken.md`).
- **`docs/regeln/`:** `ui.md` `forceWebGL` → `gfx.backend === 'webgl'`; `umwelt.md` (und `DESIGN.md`) `headLamp`-`SpotLight` nur bei `build.lights` (in reinen Tagestunneln nur instanzierte Optiken/Kegel); `tests.md` `nocache`/`noworkers` als App-only (`src/main.tsx`) markiert; `strecken.md` `terrainCell(geoQ)`-Reihenfolge `13.75 / 7 / 4.5 m` (`geoQ` `1/2/3`) und `shMax`-Zuordnung (`120 m` `roadChips` `kind === 3`, `110 m` `shoulderScree`); `git-sandbox.md` Größe ~92 / ~112 MB.
- **`README.md`, `DESIGN.md`, `HANDOFF.md`:** `Dünenpass-Sprint` als `Tatooine / Rote Tafelberge (mesa)` (passend zu 8 Welten / 9 Themes); UI-Labels `Geschwindigkeits-Unschärfe`, `Geometrie-Detail`, `Detaildichte`, `Shader-Details` und Hinweis auf Schatten-Label „195 m" bei 196 m Reichweite; `DESIGN.md` trennt die 8 vollen sekundären `PbrSet`s von `skinTextures` (Normal/Roughness) und `interiorTextures`; `HANDOFF.md` trennt die 11 Code-/Quittungs-Commits (`1A`–`3A`) von `5A`/`5B`.

## Geprüft / Nicht geprüft

- **Geprüft (`5A` & `5B`):** Fakten direkt per Node/`esbuild` und `grep` gegen `src/`/`tools/` (`930e5ab`) abgeglichen; `npm run build` und `npm run build:web`, `check:net`, relative Markdown-Links & Anker über das gesamte Repo, `docs/verlauf/`-Index, `ONLY=`-Präfixe (69/69), `git diff --check`, Secret-Scan, Docs-only-Diff und `checkpoint.py` (Ergebnisse in `STATE.md`).
- **Nicht geprüft (bewusst übersprungen / offen in `STATE.md`):** Anfangscheck auf Nutzerwunsch übersprungen; `4A` (Chromium/WebGPU-Sichtprüfung & Culling-A/B) und `4B` (voller `npm run check` auf `930e5ab`) stehen weiter aus.

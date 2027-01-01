# Teil 3: Übergabe an den zweiten Agenten

Du baust die Pods neu: Geometrie, Material, Klappen, Antrieb, Schaden, Cockpits, Fahrer, 26 Racer. Der Plan ist [PLAN.PART3.md](PLAN.PART3.md). Ein anderer Agent (`CLAUDE_9E`) baut **gleichzeitig** Teil 2, die Strecken.

## Start

1. Branches ansehen: Gibt es `arena-dev-Part3-<A oder B>_<DEINE-ID>` schon (seit 28.12.2026: `arena-dev-Part3-A_CLAUDE_E3`, `arena-dev-Part3-B_CLAUDE_7E`), wurdest du unterbrochen: diesen klonen, [STATE.PART3.md](STATE.PART3.md) lesen, dort weitermachen.
2. Sonst `Claude_part3_base` klonen und einen eigenen Branch nach demselben Muster anlegen. Nur dorthin pushen.
3. `.skills/arena-wa-state/SKILL.md` lesen. **Abweichung:** Deine Statusdatei heißt `STATE.PART3.md`, nicht `STATE.md`. Sie liegt ausgefüllt bereit, trage Branch und Sitzung ein. Das Hilfsskript `checkpoint.py` kennt nur `STATE.md` und entfällt für dich.
4. Lesen: [PLAN.PART3.md](PLAN.PART3.md), [Regeln für Racer](docs/regeln/pods.md), [Physik](docs/regeln/physik-steuerung.md), [Grafik](docs/regeln/grafik.md), [Prüfungen](docs/regeln/tests.md).
5. Render-Rechner vom Auftraggeber: erst `/root/RENDER.STATE.md` suchen. Fehlt sie, mit `bash tools/harness/remote-setup.sh <Branch>` einrichten und die Datei anlegen. Ob WebGPU auf der Karte läuft, zeigt `node tools/harness/gpuprobe.mjs`. Zugangsdaten nie ins Projekt schreiben.
6. Mit **3A** beginnen.

## Die Grenze zu Teil 2

Sie ist der Grund, warum das Zusammenführen klappt. Vor jedem Commit:

```sh
node tools/ci/bereiche.mjs teil3              # Exit 1, sobald eine fremde Datei geändert ist
node tools/ci/bereiche.mjs wem <Datei>        # wem gehört sie?
```

| Bereich | Regel |
|---|---|
| **Deins** | `src/game/pod*`, `pilot*`, `rotor`, `physics`, `softBody`, `wreckage`, `failure`, `lights`, `showroom`, `render/coat`, Hangar-Oberfläche, `tools/ci/pods*`, `unitPods.ts`. Neu: `forge/`, `gauges*`, `crash*`, `render/heat`, `render/exhaust` |
| **Geteilt** | `Game.ts`, `particles.ts`, `settings.ts`, `data.ts`, `grade.ts`, `unit.ts` und einige mehr. Das Skript nennt je Datei, was erlaubt ist. In `Game.ts` nur Aufrufe, nichts umstellen, nichts neu formatieren |
| **Tabu** | Alles andere, vor allem `world.ts`, `terrain*`, `STATE.md`, `HANDOFF.md`, `PLAN.PART2.md`, `TODO.md` |

Brauchst du eine Änderung an einer fremden Datei: ein GitHub-Issue mit den Labels „VON: Agent <ID>“ und „AN: Agent 9E“ eröffnen und mit einer Zwischenlösung in deinem Bereich weiterarbeiten.

**Eigene Ablage:** Berichte in `docs/verlauf/teil3/`, Entscheidungen als `docs/adr/0030-…` aufwärts, neue Modultests in `tools/ci/unitPods.ts`, Texturen in `src/assets/pods/`.

## Schnittstellen, die andere benutzen

Namen, Parameter und Bedeutung bleiben. Erweitern ist erlaubt.

| Modul | Wird benutzt |
|---|---|
| `podDesigns` | `podEnvelope`, `podCollision`, `COCKPIT_SWAY` (Physik, Spuren, Wasser, Kamera) |
| `podAssembly` | `assembleHero`, `assembleRival`, `stackPhase` (Erzählorte bauen Wracks daraus) |
| `podModel` | `buildPodModel`, `setPodLodScale`, `PodVisual` |
| `podDamage` | `damageModel`, `partsDue`, `partsFx`, `zoneFactor`, `DAMAGE_RULES`, `lostMessage`, `partLamps` |
| `failure`, `rotor`, `podLayouts`, `styleChoices`, `podKitParts` | `BOOST_TRIP`, `SMOKE_START`, `boostFault`; `SPINNER_LOOKS`, `spinnerPixels`; `podLayout`; `styleChoices`; `styleKey`, `tuneTiers` |

Von Teil 2 bekommst du fertig: `COAT` in `render/coat.ts` (Staub, Farbe, Reif, Nässe je Welt). Damit ist Punkt 4 von 3B abgedeckt, neue Pod-Materialien müssen es nur lesen. Punkt 4 von 2I entfällt dafür.

## Was bleibt, wie es ist

- 26 Racer mit IDs und Reihenfolge, Werte in `PODS`, `tools/ci/pods-shapes.json`, Schwellen und `FX_CAP` in `podDamage.ts`.
- **Cinder CX-32** (`cinder`) und **CODEX-01** (`codex`) sind zwei verschiedene Racer.
- Umriss, Triebwerkszahl und Farbe machen jeden Racer sofort erkennbar.
- **Eigene Entwürfe.** Klappen, Teile, Cockpits und Fahrer mit eigenen Formen und Namen, nichts nach Filmvorlagen. Alte Formnamen wie `anakin` ersetzen (3C).
- Kein Filmkorn, kein dominanter Bloom. Nur noch WebGPU (Issue 46), jeder Renderer entsteht über `openRenderer` aus `render/gpu.ts`.

## Reihenfolge

1. **3A Schmiede**, danach **3B Material**: Alles Weitere baut darauf.
2. **3C Klappen** und **3D Antrieb**, sofort am **Cinder (3MZ)** als Musterstück. Er steht dem Demo-Racer (`reference/pod-demo/`) am nächsten.
3. **3I Cockpit** und **3J Fahrer**, ebenfalls zuerst am Cinder. Den Auftraggeber das fertige Musterstück ansehen lassen, bevor 25 weitere folgen.
4. **3E bis 3H, 3K, 3L**, dann die übrigen Racer A bis Y, **3N**, **3O**.

## Prüfungen

```sh
bash tools/harness/gates.sh <commit>          # alle fünf Pflichtprüfungen im eigenen Arbeitsbaum, rund 10 min (Einzeldatei-Build entfällt, Issue 42)
POD=cinder npm run check:pods                 # ein Racer: Dreiecke, Hülle, Kollisionsform
ONLY='pods:' npm run check:unit
```

Bildproben: `pods.html` und `lineup.html` ([Tabelle](docs/regeln/tests.md)), im Rennen `live.mjs` mit `engine=next`. Unter Linux mit echter Karte `LIVE_GPU=1`. Bildproben auf der RTX 4090 des Auftraggebers **nicht** anfordern.

## Fallen, die schon Zeit gekostet haben

1. **Über 16 Texturen** zeichnet WebGPU ein Material gar nicht, ohne Meldung im Spiel. Sonne und zwei Rennlampen zählen mit. Pod-Materialien in `tools/ci/shaderlimits.ts` ergänzen.
2. **`normalWorld` oder `normalView`** nie in Knoten lesen, aus denen die Normale oder die Rauheit entsteht: Three.js vergibt sonst Namen doppelt und WebGPU verwirft den Shader. `normalWorldGeometry` ist unbedenklich.
3. **Der Prozessor ist der Engpass**, nicht die Karte: 23,8 ms je Bild auf „Hoch“. Mehr Dreiecke sind billig, mehr Zeichenaufrufe teuer. Meshes zusammenfassen.
4. **Die Prüfseite** nimmt Schattenstufe 1, wenn `sh` fehlt. Im Spiel gilt auf „Hoch“ 2, auf Ultra 3.
5. **Größe des Baus:** Der Host des Auftraggebers nimmt zusammen nur rund 119 MiB an und lässt den Rest ohne Meldung weg, dann startet kein Rennen (Issue 64). `npm run build` warnt ab 109 MiB. Bilder in Berichten klein halten.
6. **Blender-Daten:** `forge/cast.ts` darf keine Datendatei importieren, der Fels-Worker erreicht sie. Dafür gibt es `forge/castData.ts`, und vor dem ersten Pod muss `loadCasts()` fertig sein (Issue 49).

## Zusammenführen

- Nach 3D und nach jedem Block von etwa acht Racern den Branch von Teil 2 (`arena-dev-Part2-B_CLAUDE_9E`) in **deinen** mergen, nie umgekehrt. Danach alle Pflichtprüfungen und eine Rundenfahrt (`tools/harness/runde.mjs boonta`).
- Kein Merge nach `Claude_proto`, kein PR ohne Freigabe des Auftraggebers. Kein Force-Push.

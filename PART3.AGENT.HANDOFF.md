# Handoff: Teil 3 (Pods, Cockpits, Fahrer, Schaden)

Du arbeitest parallel zu einem anderen Agenten, der **Teil 1 (Grafik)** und **Teil 2 (Strecken)** bearbeitet. Lies dieses Dokument vollständig, bevor du etwas änderst.

## 1. Git

| Feld | Wert |
|---|---|
| Repository | `https://github.com/Cr0nFixXx/podracer.git` |
| Base-Branch | `Claude_part3-base` (Commit `e1fc51c` plus dieses Handoff) |
| Session-Branch | `Claude_part3-base_P3` (anlegen, aus der Base abzweigen) |
| Erlaubte Pushes | nur auf deinen Session-Branch. Nie auf `Claude_part3-base`, `Claude_proto`, `main`, `dev` oder fremde Branches |
| Merge | Kein PR, kein Merge ohne ausdrückliche Freigabe des Auftraggebers |
| Token | Vom Auftraggeber über die Umgebung bereitgestellt. Nicht in Dateien, Commits oder `git config` speichern |

## 2. Zustandsdatei: eigene Datei

- Lege **`STATE.PART3.md`** im Root an. Nutze die Vorlage `.skills/arena-wa-state/STATE.example.md`.
- Bearbeite **nicht** `STATE.md`, `HANDOFF.md`, `TODO.md` und `RENDER.STATE.md` im Root. Diese gehören dem Agenten für Teil 1 und 2. Sonst entstehen bei jedem Merge Konflikte.
- Die Schrittliste von Teil 3 steht in `PLAN.PART3.md`. Dort den Fortschritt nicht abhaken. Das passiert nur in `STATE.PART3.md`.

## 3. Reihenfolge und Abhängigkeiten

Der Plan sieht Teil 3 **nach** Abnahme von Teil 2 vor. Der Auftraggeber hat den parallelen Start freigegeben, mit diesen Einschränkungen:

1. **Startbar sofort:** 3A (Pod-Schmiede), 3C (Klappensystem), 3D (Triebwerk, Abgas), 3E (Überlast, Funken). Diese Schritte betreffen Geometrie und Pod-Module.
2. **Erst nach 1H (Material-Kern, Teil 1):** 3B (Lack, Metall, Alterung). Bis dahin **kein eigenes Materialsystem** bauen. Nutze die bestehenden Module `src/game/podMaterials.ts` und `src/game/podTextures.ts`.
3. **Vor jedem Schritt prüfen:** Abhängigkeiten in `PLAN.PART1.md` und `PLAN.PART3.md`. Wenn ein Schritt auf offene Schritte aus Teil 1 oder 2 zeigt, vor dem Start melden.
4. Schritte 3F bis 3O erst nach Abschluss der jeweils genannten Vorgänger.

## 4. Gemeinsame Dateien: Regeln

Diese Dateien teilen sich Teil 2 und Teil 3. Konflikte entstehen hier:

| Datei | Regel für dich |
|---|---|
| `src/game/data.ts` | Nur den Abschnitt der Pods (`PODS`, Fahrwerte) ändern. **Keine Streckendaten** anfassen. IDs und Reihenfolge der Racer bleiben. |
| `src/game/world.ts`, `src/game/physics.ts` | Nur die Teile für Pods. Keine Streckenlogik umbauen. Änderungen klein halten und im Commit benennen. |
| `src/game/particles.ts`, `props.ts`, `environment.ts`, `session.ts`, `roster.ts`, `audio.ts`, `softBody.ts` | Nur ergänzen, nicht umbauen. Teil 2 nutzt sie ebenfalls. |
| `tools/ci/pods-shapes.json` | **Unverändert.** Kollisionsform bleibt. |
| `tools/ci/pods.ts` (Budgets) | Nur nach den Regeln in `docs/regeln/pods.md` ändern. |
| Sim-Ergebnisse (`tools/ci/sim.ts`) | Ändert sich dein Pod-Fahrverhalten, ändern sich auch die Streckenwerte. Das im Commit mit Zahlen belegen, sonst gilt der Schritt als `FAIL`. |

Wenn du eine Datei aus dieser Liste ändern musst, das vorher in `STATE.PART3.md` vermerken.

## 5. Render-Sandbox: eigene Umgebung

- Du bekommst **eine eigene Render-Sandbox**, damit du dich nicht mit Teil 1 und 2 in die Quere kommst.
- Host, Port und Benutzer trägt der Auftraggeber in deiner Umgebung ein. Diese Datei enthält sie bewusst nicht.
- Richte die Sandbox nach `/root/RENDER.STATE.md` auf der Sandbox ein, sofern es dort schon eine gibt. Wenn nicht, lege sie selbst an: Repo flach klonen (`--depth 5`), `npm ci`, Chromium für Playwright.
- Ohne Grafikkarte gilt: keine Bildraten-Aussagen. Nur Bilder, Pipeline-Zählung und Meldungen.
- Immer nur ein schwerer Lauf gleichzeitig.

## 6. Prüfungen

Vor jedem Commit lokal, danach in der sauberen Sandbox-Kopie des gepushten SHA:

```
npm run check
npm run harness:build
npm run build:web
npm run check:net
npm run build
```

Die Reihenfolge und der Zweck stehen in `docs/regeln/tests.md`. Jeder Schritt braucht den Eintrag in `STATE.PART3.md` mit SHA, Befehl und Ergebnis. Was du nicht ausführen konntest, steht als `BLOCKED`, nie als `PASS`.

## 7. Commit- und Push-Ablauf

1. Einen Schritt umsetzen, `STATE.PART3.md` aktualisieren, `PENDING_CHECKS` setzen.
2. Nur beabsichtigte Pfade stagen, Diff auf Geheimnisse prüfen.
3. Commit mit Schritt-ID, z. B. `3A: Pod-Schmiede, Rumpfprofile`.
4. Push auf `Claude_part3-base_P3`. Remote-SHA gegen lokales `HEAD` prüfen.
5. Prüfungen laufen lassen, Ergebnis eintragen, dann erst den nächsten Schritt.

## 8. Erster Auftrag

1. Session-Branch anlegen, `STATE.PART3.md` aus der Vorlage erstellen, Plan lesen.
2. Schritt 3A planen, `PLAN.PART3.md` Abschnitt 3A lesen, Abnahme notieren.
3. Planungs-Checkpoint pushen, bevor du Code schreibst.
4. Dann 3A umsetzen.

## 9. Stopp-Regeln

- Du hältst an, wenn ein Schritt eine Datei aus Abschnitt 4 braucht, die der andere Agent gerade ändert.
- Du hältst an, wenn eine Prüfung wegen Sandbox-Zugang nicht läuft (`BLOCKED`).
- Du merged nie selbst in `Claude_part3-base` oder in eine andere Branch.

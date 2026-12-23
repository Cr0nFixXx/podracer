# 2026-12-12 – Multiplayer: Splitscreen gebaut, Online entworfen

Zweig: **`multiplayer`**, angelegt von `nextgen-g`. Nichts gepusht. Plan mit allen Entscheidungen: vom Nutzer freigegeben am 2026-12-12 (Plan „Multiplayer: Splitscreen bauen, Online entwerfen"). Grundsatz-Entscheidung: [ADR 0004](../../adr/0004-splitscreen-und-online.md).

## Auftrag (wörtlich)
> entwerfe einen multiplayer modus. sowohl online als auch splitscreen, mit support für einen zweiten controller. beginne mit dem splitscreen.

Nach der Freigabe des Plans:
> setze den multiplayer plan um

## Entscheidungen

**Vom Nutzer (2026-12-12):**
1. Spieler 2 hat ein eigenes Profil mit eigenem Hangar.
2. Die Teilung ist umschaltbar, Standard „Übereinander".
3. Online läuft über einen eigenen kleinen Server.
4. Online passen bis zu 4 Spieler in ein Rennen.

**Vom Agenten, Rennen (im Plan zur Freigabe vorgelegt):**
1. Lokal zwei Spieler; Gegner wie bisher per Regler (0–10).
2. Beide dürfen denselben Racer wählen (jeder in seiner Lackierung); kein Gegner fliegt einen Racer, den ein Spieler fliegt.
3. Das Rennen endet, wenn beide im Ziel sind – spätestens 45 s nach dem ersten (`SPLIT_GRACE`). Wer dann noch fliegt, bekommt eine Hochrechnung wie die Gegner.
4. Splitscreen schreibt keine Bestzeiten.
5. Das Gummiband der Gegner richtet sich nach dem Mittel beider Spieler.

**Vom Agenten, Eingabe:**
1. Spieler 1: Tastatur und – bei zwei Gamepads – das erste Gamepad. Spieler 2: ein Gamepad. Bei nur einem Gamepad fliegt Spieler 1 mit Tastatur. Im Setup gibt es „Tauschen".
2. Keine geteilte Tastatur.
3. Spieler 2 hat eine eigene Gamepad-Belegung (Teil seines Profils).
4. Jedes Gamepad bedient die Menüs; Start pausiert von jedem Gamepad eines Spielers aus.
5. Verschwindet das Gamepad eines Spielers, pausiert das Rennen.

**Vom Agenten, Technik:**
1. Splitscreen V1 braucht WebGPU. Mit WebGL2 ist der Menüpunkt gesperrt und sagt warum.
2. Im Splitscreen sind Kaskaden-Schatten und „Dynamischer Boden und Wasser" aus (beide hängen an einer einzigen Kamera).
3. Das Pixel-Budget (`computePixelRatio`) gilt für das ganze Fenster; die Ansichten teilen es sich.
4. Neuer Zweig `multiplayer` von `nextgen-g`; kein Push.
5. Checks und Doku über Opus-Subagenten, Entwurf und Spielcode in der Hauptsitzung (Vorgabe des Nutzers vom 2026-12-08).

**Verworfen** (Begründung in ADR 0004): eine Effektkette über beide Hälften (`ArrayCamera`) · ein Canvas mit zwei Viewports (Scissor) · zwei Renderer · Gleichschritt-Netcode für Online.

## Was gemacht wurde

### 0 – Weg zum Zeichnen
- Gebaut ist der Weg aus dem Plan: **ein Renderer, eine Szene, ein Canvas je Ansicht** über `THREE.CanvasTarget` (three r187, `renderer.setCanvasTarget`), jede Ansicht mit eigener, unveränderter `PostFX`-Kette. Der Ersatzweg (ein Canvas, Scissor, außermittige Projektion) wurde nicht gebraucht.

### 1 – Datenmodell und reine Logik
- **`src/game/session.ts`** (neu, ohne three-Import): `RaceSession { layout: 'solo' | 'stack' | 'side', humans }`, `Human` (Racer, Lackierung, Gamepad-Belegung, Tastatur, Gerät, Name, Farbe).
  - `assignDevices(pads, swap)` – Geräte nach den angeschlossenen Gamepads (`Gamepad.index`); `splitReady` – jeder Spieler hat ein Gerät.
  - `viewRects(layout, w, h)` – übereinander / nebeneinander, ganze Pixel, keine Lücke, keine Überlappung.
  - `viewFov(fov, aspect)` – eine Ansicht breiter als 16:9 behält den waagrechten Blick von 16:9 (übereinander auf 16:9 ist 32:9 – das senkrechte Sichtfeld gäbe 140° quer).
  - `raceOver` (Ziel-Regel mit `SPLIT_GRACE` = 45 s), `soloSession`, `splitSession`, `deviceLabel`, `splitLock` (Grund-Text ohne WebGPU oder mit „WebGL2 erzwingen"), `HUMAN_COLORS` (`#ffffff`, `#ffd166`).
- **`src/game/settings.ts`:** `Profile.player2: PilotSave { podId, custom, pad }` (eigener Hangar und eigene Gamepad-Belegung von Spieler 2) und `Profile.split: { layout, swap }`; beim Laden abgesichert (`sanitizePilot`, `sanitizeSplit`). Standard: Spieler 2 fliegt `PODS[1]`, Teilung „Übereinander".

### 2 – Physik und KI für mehrere Spieler
- `physics.ts → aiInputs` nimmt die Liste der Spieler: jeder kann Rammziel sein, das Gummiband folgt ihrem mittleren Fortschritt.
- `physics.ts → collidePods`: stoßen zwei Spieler zusammen, bekommen beide ihr Ereignis (vorher nur einer; Regel in `docs/regeln/pods.md` ergänzt).
- `roster.ts → pickRivals` schließt den Racer jedes Spielers aus. Die Spieler stehen nebeneinander in einer Startreihe (Spieler 1 links).

### 3 – Ansichten in `Game`
- **`src/game/playerView.ts`** (neu): `PlayerView` = eine Ansicht – Pod, Kamera, `PostFX`, `AudioFX`, `CanvasTarget` und Canvas, Rechteck, Kamera-Zustand, Linse, Meldungen, Ramm-Anzeige, Knopf-Flanken, Minimap, Stirnlampe, Ort der Schattenbox (`shadowAt`).
- **`Game`:** `views` und `cur`; `player`, `camera`, `post`, `audio`, `camMode` … sind Zugriffe auf `cur`, `withView(v, fn)` arbeitet eine Ansicht ab. Außerhalb der Schleifen ist `cur` Ansicht 1 – das Test-Harness läuft unverändert.
- **Je Frame einmal:** Physik, KI, Gefahren, Ziel, Partikel, Wetter, Umwelt. **Je Ansicht:** Kamera, HUD (`cb.onHud(h, ansicht)`), Minimap (der andere Spieler als Punkt mit Ring in seiner Farbe), Linse, Ton.
- **`renderView`** setzt vor dem Zeichnen jeder Ansicht: Canvas-Ziel, Himmel, Schattenbox um diesen Spieler (`placeShadow` mit `view.shadowAt`), `world.view(cam)` (Planet, Bodendecker, Deko-LOD, Schattenwerfer – aus `world.update` herausgelöst), `particles.setView(cam, vel)` (Regen und Schnee um diese Kamera) und das Cockpit von innen nur im eigenen Bild. Blitze und Böen (`weather.ts`) wechseln Bild für Bild die Ansicht.
- `Game.splitGfx` schaltet im Splitscreen `csm` und `surfaceSim` aus (das gespeicherte Profil bleibt). Größenänderung eines Canvas nur, solange sein Ziel das aktuelle ist. Aufwärmen je Ansicht. Ohne WebGPU bricht `Game` mit einer klaren Meldung ab.

### 4 – Eingabe
- `readInput` je Ansicht: die Tastatur nur für die Ansicht, die sie hat; im Splitscreen ein Gamepad nur für den Spieler mit seinem `Gamepad.index`. Kamera-, Reset- und Start-Flanken je Ansicht; `onKey` leitet „Ansicht" und „Reset" an die Tastatur-Ansicht.
- Gamepad eines Spielers weg → Pause mit Hinweis (`pauseNote`: „Gamepad von Spieler 2 getrennt – wieder anschließen, dann „Weiter".").
- `usePadNav.tsx`: die Menüs lesen jedes angeschlossene Gamepad, ein `PadRepeater` je Gamepad.

### 5 – HUD und `RaceView`
- **`src/ui/Hud.tsx`** (neu): das Renn-HUD aus `RaceView` herausgezogen, eine Instanz je Ansicht, gestaltet für 1280 × 720 und skaliert mit clamp(0,45 … 1,6, min(b / 1280, h / 720)); im Splitscreen mit „Spieler 1/2" in der Farbe des Spielers.
- `RaceView`: ein HUD je Ansicht, eine schwarze Trennlinie von 2 px; Intro-Flug bildschirmfüllend in Ansicht 1, geteilt wird bei „Rennen starten"; Pause und Ergebnis bildschirmfüllend; das Ergebnis hebt beide Spieler hervor; **keine Bestzeiten im Splitscreen**.
- **Ergebnisliste ab 9 Zeilen kompakt** (Pod-Name neben dem Namen, schmalere Zeilen): vorher brauchten 9 Zeilen 786 px der 720 px virtueller Höhe, und `Fit` verkleinerte den Bildschirm (`data-fit-shrunk=1`) – **auch im Einzelspiel mit 8 Gegnern**. Jetzt 538 px für 9 Zeilen.

### 6 – Menüs
- Hauptmenü: Knopf „Splitscreen" (gesperrt mit Grund darunter, wenn `splitLock` es sagt). `App`: Modus `solo | split`.
- Rennen-Setup im Split-Modus: Titel „SPLITSCREEN", Block „Spieler" statt „Startkamera" und „Dein Pod" – je Spieler Racer-Auswahl und Geräte-Zeile („Spieler 1 · Tastatur + Gamepad 1"), „Hangar ›", „⇄ Tauschen", „Bild: Übereinander | Nebeneinander". Start gesperrt mit rotem Hinweis, solange ein Spieler kein Gerät hat.
- Hangar: Umschalter „Spieler 1 | Spieler 2" (liest und schreibt `profile` bzw. `profile.player2`).
- Einstellungen → Steuerung: `PadBindings` mit Umschalter „Spieler 1 | Spieler 2" (Belegung von Spieler 2 in `profile.player2.pad`; zum Belegen zählt jedes Gamepad).

### 7 – Ton
- Eine `AudioFX` je Ansicht (eigenes Triebwerk, Treffer, Boost-Alarm); nur Ansicht 1 spielt Welt, Wetter, Gegner, Countdown und Donner (`Game.updateAudio`).

### 8 – Prüfungen
- Neue Unit-Prüfungen in `tools/ci/unit.ts`, zuerst rot, dann grün: `split: …` (8 – Profil speichern und laden, Geräte, Rechtecke der Ansichten, Sichtfeld, Rennende, Sessions, Gegner fliegen nie den Racer eines Spielers, Gummiband folgt dem Mittel) und `ram: two humans that touch both get their event …` (1).

## Zahlen
- **Bildrate auf dem Laptop** (Latitude, Intel UHD 620 – nicht der Ziel-PC; Voreinstellung „Hoch", Boonta-Kessel): Einzelspiel 21 FPS · Splitscreen 4,7–5,7 FPS · nur Ansicht 1 gezeichnet 15 FPS, nur Ansicht 2 10,7 FPS.
- Pixel-Verhältnis 0,5 gegen 1,25: kein Unterschied – es ist **nicht** die Füllrate. CPU: `renderView` ≈ 30 ms je Ansicht, `update` ≈ 2 ms. `world.view`, `placeShadow` oder `particles.setView` wegzulassen ändert nichts. **Splitscreen kostet auf dem Laptop rund das Vierfache des Einzelspiels; die Ursache ist nicht gefunden.**
- **Pipelines mit zwei Ansichten:** 149 beim Laden, 0 im Intro, im Countdown und in 15 s Rennen mit beiden Pods auf Vollgas.
- Ergebnisliste: 9 Zeilen 786 px → 538 px (virtuelle Höhe 720 px).

## Geprüft
Im eingebauten Browser, echtes WebGPU, Dev-Server, Voreinstellung „Hoch", Boonta-Kessel, zwei vorgetäuschte Gamepads (`navigator.getGamepads` überschrieben):
- **Setup bei 1280 × 720:** passt (`data-fit-shrunk` 0), `window.__padNav.unreachable()` leer, der Start-Knopf liegt im Fenster.
- **Splitscreen-Rennen:** beide Canvas zeichnen, zwei HUDs mit verschiedenen Werten (Platz, Name), Konsole ohne Fehler. Gas auf Gamepad 2 bewegt nur Pod 2 (31 gegen 17 Tempo-Einheiten), Gas auf Gamepad 1 nur Pod 1 (40 gegen 0). Start auf Gamepad 2 pausiert. Gamepad 2 getrennt → Pause mit Hinweis; „Weiter" setzt fort.
- **Beide Teilungen bei 1280 × 720, 1024 × 600, 800 × 1000, 1920 × 1080, 2560 × 1440:** jedes HUD in seiner Ansicht, kein HUD-Block überlappt einen anderen (aus dem DOM geprüft; die Countdown-Ziffer ist eine Überlagerung über die ganze Ansicht und blieb außen vor).
- **Keine Pipeline nach dem Aufwärmen** mit zwei Ansichten (Zahlen oben).
- **Ergebnis:** beide Spieler hervorgehoben, per Gamepad erreichbar, passt nach der kompakten Liste.
- **Hangar** mit Umschalter Spieler 1 / 2 und **Steuerung** mit Umschalter Spieler 1 / 2: passen, per Gamepad erreichbar. RB auf „Boost" für Spieler 2 gelegt → nur `player2.pad` geändert (danach auf Standard zurückgesetzt).
- **Einzelspiel unverändert:** eine Ansicht, ein HUD ohne Spieler-Beschriftung, die Tastatur steuert, 21 FPS.
- Unit-Prüfungen `split:` und `ram:` (Ergebnis des ganzen Checklaufs: „Abschluss").

## Nicht geprüft
- **Bildrate auf dem Gaming-PC (RTX 4090) auf „Ultra"** – nur der Nutzer.
- **Zwei echte Controller:** Zuweisung, „Tauschen", echtes Abziehen im Rennen – nur der Nutzer.
- **Ton-Mischung zweier Ansichten** (zwei Triebwerke, nur Ansicht 1 mit Welt) – nicht gehört, nur der Nutzer.
- **Harness `pui.mjs` / `ppad.mjs`:** brauchen Puppeteer, das auf diesem PC fehlt – Fenstergrößen und Erreichbarkeit nur von Hand im Browser.
- **Sperre unter WebGL2:** nur über die Logik und die Unit-Prüfung – der Browser hier hat WebGPU.

## Offene Punkte (stehen in `TODO.md` → Abschnitt 12)
- Im Splitscreen wechselt der Pause-Knopf „Kamera wechseln" nur die Kamera von Spieler 1.
- Der Ergebnis-Knopf „Hauptmenü" führt zum Rennen-Setup (wie bisher).
- Splitscreen kostet auf dem Laptop ≈ 4 × das Einzelspiel, Ursache nicht gefunden (nicht die Füllrate, nicht die Schritte je Ansicht) → am Gaming-PC messen.
- Einschränkungen V1: Kaskaden-Schatten aus, „Dynamischer Boden und Wasser" aus, nur WebGPU, Szene und Schatten werden zweimal gezeichnet.
- Online: entworfen (ADR 0004), nicht gebaut – der nächste große Schritt.

## Abschluss
- Checks: `npm run check` grün – „All 263 unit checks passed.", Pod-Audit, Simulation „All tracks passed." (alle 17 Strecken); `npm run build` → `dist/index.html` 16 702 kB; `npm run build:web` → `build/` mit 56 Dateien (2026-12-12)
- Git: ein Commit „Splitscreen …" auf `multiplayer` (Spike und Schritte 1–8 zusammen – die Schritte wurden nicht einzeln committet), danach `git gc --prune=now`; nicht gepusht

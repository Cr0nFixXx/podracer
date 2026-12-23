# Kurvenschub und räumlicher Rennsound

**Ausprobieren:** Im Hangar einen der drei letzten Racer wählen. **Triebwerk testen** spielt 4,2 Sekunden. Vor dem Boost arbeiten die beiden Seiten nacheinander. Beim Drehen des Modells wandern die Motorgeräusche mit. Die Pegel L und R zeigen den Ausgang nach dem Lautstärkeregler, nicht die Stellung des Gashebels. Bei reduzierter Bewegung bleiben die Balken verborgen. Erst **Diesen Pod fahren** speichert die Auswahl.

## Erledigt

1. Den veröffentlichten Zweig `01a27797-6ac0-7995-9948-72b93020951f_Codex` geprüft. Der Stand `883f100` enthält `arena` (`6ce5508`), den früheren [Codex-Auftrag](2026-12-20-racer-und-audio.md) über PR #19 und [die Mechanik bis 6B](2026-12-21-arena-dev-state.md) über PR #21. Der Zweig `_Codex-02` war bereits zusammengeführt. Für die Fortsetzung entstand `01a27797-6ac0-7995-9948-72b93020951f_Codex_03` vom integrierten Stand. Keine doppelten Modelle und kein Push auf einen Sammelzweig.
2. `fc553db` (6C): Kurvenäußeres Triebwerk unter Last, enger eingedrehtes inneres Triebwerk, begrenzter Schwebegang. Düsen, Abgasstrahl, Funken, Licht und Hitzeflimmern teilen sich Last und Richtung. Die beiden bewegten Anschlüsse des Energiebinders folgen ihren jeweiligen Triebwerken. Die Phasen von Gas, Stoßwellen und Plasmaringen laufen auch beim Lastwechsel weiter. Weder Steuerung noch Physik, Hüllen oder Geometriegrenzen geändert.
3. `cab16b8` (7A): Die Motorseiten und das Feld klingen je nach Kurve, Kamera und Schaden unterschiedlich. Vorbeiflüge folgen dem gegnerischen Antrieb, der Relativgeschwindigkeit und der voraussichtlichen Seite beim Passieren. Entfernte Kontakte und Explosionen haben Laufzeit und weniger Höhen. Untergründe blenden zwischen vorab erzeugten Geräuschquellen über. Auf Oovo IV ist das Stromnetz der Station über Decks und zwischen Wänden hörbar. Rennsignale dämpfen kurz die übrigen Geräusche, die Hitzewarnung bekommt zusätzlich Platz in ihrem Frequenzbereich.
4. Der Hangar nutzt dieselbe Schubkurve für Bewegung und Ton. Die Menüauswahl spielt je Antrieb eine kurze Bestätigung. Drei neue transparente Werksbilder aus der Spielgeometrie zeigen die aktuellen Klappen, Düsen und Energiebinder (Außenansicht, 1496 × 1056, 0,115 Sekunden).

| VORTEX-09 | Khepra S6 | Helix Q-7 |
|---|---|---|
| ![VORTEX-09](../../../src/assets/lineup/vortex.webp) | ![Khepra S6](../../../src/assets/lineup/khepra.webp) | ![Helix Q-7](../../../src/assets/lineup/helix.webp) |
| Zwei Verdichter mit je 28 Blättern | Gepanzerte Radialpumpen | Offene Feldspulen, zwei Energiebinder |

## Prüfungen

- Ausgangsstand `883f100`: 368 Unit-Prüfungen, Pod-Audit und 17 Strecken bestanden. Das Relay liefert ohne Web-Build erwartungsgemäß HTTP 404. Die aufrufende Shell erreichte ihr Zeitlimit, der gestartete Prozess beendete die Prüfung im selben Protokoll. Die bisherige Audioprobe bestand mit 80 Fällen je Abtastrate.
- `fc553db`: TypeScript, 12 gezielte Tests und `npm run check:pods` bestanden. `npm run harness:build`, dann `statsAll()` in `pods.html`: alle 25 Zeilen stimmen mit `tools/ci/pods-baseline.json` überein. Beispiel `await show(22, 1, 3, { steer: 1, airbrake: 0, boost: true })`. WebGL 2: VORTEX-09, Khepra als Gegner, beschädigter Helix. WebGPU: Helix und beschädigter Quadra-Gegner. Keine Konsolenfehler.
- `cab16b8`: `npm run build:web` (92 Dateien), `npm run check` (374 Unit-Prüfungen, 25 Modelle, 17 Strecken, Relay HTTP 200), `npm run build` (27 303 753 Bytes) und `npm run harness:build` bestanden.
- Chromium mit der Einzeldatei und der ausgelieferten Web-Version: alle drei Motoren gestartet, Wechsel, Abbruch, automatisches Ende, Stummschaltung und gespeicherte Auswahl nach Neuladen geprüft. Alle 25 Einträge und der Testknopf innerhalb der Ansicht bei 1366 × 768, 1280 × 720, 810 × 980 und 390 × 844. Beide Pegelbalken reagierten beim laufenden VORTEX-Test. Keine Konsolenfehler.

In `tools/harness/out/game.html?webgl&nophoto` nacheinander `await soundProbe(24000)`, `await soundProbe(44100)` und `await soundProbe(48000)` ausführen. Die Spitzenwerte sind Beträge der Samples, keine Lautstärkeurteile. Die Split-Spalte addiert die Spitzen beider Plätze als obere Grenze.

| Abtastrate | Fälle | Spitze im Belastungstest | Split-Summe |
|---:|---:|---:|---:|
| 24 kHz | 109 | 0,6566 | 0,7366 |
| 44,1 kHz | 109 | 0,6659 | 0,7174 |
| 48 kHz | 109 | 0,6474 | 0,7266 |

Die isolierte zweite Weltspur, der Spielermotor im Intro ohne Luftstrom und die Stummschaltung ergaben jeweils 0. Der Teststand war in beiden Kanälen ab 4,25 Sekunden still. Bei den drei neuen Racern war unter Schub der äußere Kanal im Kurventest mindestens 9 % stärker als der innere. Die Frontkamera vertauschte die Seiten. `alarmProbe` bestand bei sieben Stufen von 0 bis 1, zuletzt 12 Pulse pro Sekunde bei 1152 Hz. Ergänzender Node-Test mit simulierten Web-Audio-Knoten: je Abtastrate 25 Modelle und 106 630 endliche Parameterwerte; keine Frequenz oberhalb der Nyquist-Grenze.

## Fahrprobe

`game.html?nophoto&webgl&pod=vortex&tex=256&rs=0.24&sd=0&vol=0&hold=KeyD` und `await track(6, 'plough_2566_0_97_1_1_0_1')`. Wiederholen mit `pod=khepra` und dann `pod=helix` ohne `webgl`. Ein Gegner, eine Sekunde simulierte Fahrt auf geführter Linie mit Lenkeingabe, davon die letzten 0,7 Sekunden mit Boost. `vol=0` betrifft hier die Volumetrie, nicht den Ton.

| Racer | Backend | Endgeschwindigkeit | Schubdruck | Last innen / außen |
|---|---|---:|---:|---:|
| VORTEX-09 | WebGL 2 | 134,8 m/s | 0,995 | 0,73 / 1,27 |
| Khepra S6 | WebGL 2 | 126,7 m/s | 0,995 | 0,73 / 1,27 |
| Helix Q-7 | WebGPU | 132,7 m/s | 0,995 | 0,73 / 1,27 |

Alle drei Kontexte liefen, Stumm ergab 0, Offline-Pause `suspended` bei Gain 0, Fortsetzen `running` bei Gain 0,55 und Freigabe `closed`. Keine Konsolenfehler.

## Grenzen

Die Fahrprobe ist kein vollständiges Rennen und kein Leistungstest auf einer physischen GPU. Kein echter Controller, keine LAN-Partie, keine subjektive Hörprobe. Auf dem Zielgerät bleiben der Vergleich mit Kopfhörern und die Mischung im Splitscreen offen, siehe [TODO](handbuch/aufgaben.md).

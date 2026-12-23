# Motortest und Splitscreen

**Stand:** `e35a956` auf `01a27797-6ac0-7995-9948-72b93020951f_Codex-02`, Basis `arena` bei `6ce5508`. Die Wiederaufnahme bei `568535b` enthielt bereits [alle drei neuen Racer und den ersten Sound-Durchgang](2026-12-20-racer-und-audio.md). Der ältere Codex-Zweig ist ein Vorfahr. Die Profile, Rennen und Modelle wurden nicht neu angelegt.

## Erledigt

1. Das Öffnen und Schließen der Ventile richtet sich nach dem jeweiligen Antrieb. Beim VORTEX-09 hört man den Verdichter, beim Khepra die Pumpenschläge, beim Helix den Feldton. Im Hangar folgen Rotoren, Düsen und Energiebinder dem angeforderten Schub. Das Zeitmaß der 4,2 Sekunden ist `AudioContext.currentTime`, nicht die Anzahl gerenderter Bilder.
2. Im Splitscreen waren beide Hitzewarnungen zuvor in der Mitte: bei isoliertem Alarm von Spieler 1 hatten links und rechts denselben Effektivwert von 0,04479 bei 24 kHz. Antrieb, Treffer und Warnungen haben jetzt getrennte persönliche Wege. Die Umgebung bleibt räumlich, der Countdown mittig. Die beiden Rauschquellen verwenden verschiedene Startwerte, auch bei identischen Racern.

## Messungen

Auf der bestätigten Revision `npm run harness:build` ausführen. `tools/harness/out` lokal bereitstellen und auf `game.html?webgl&nophoto` in der Konsole `await soundProbe(24000)` ausführen. Mit 44100 und 48000 wiederholen. Der Test rendert die echten Web-Audio-Knoten in zwei Kanäle. Die Summengrenze ist konservativ: Sie addiert die getrennt gemessenen Maxima beider Plätze, auch wenn diese zu verschiedenen Zeiten auftreten.

| Abtastrate | Fälle | Alarm: eigene Seite lauter | Spitzenwert einzeln | Summengrenze beider Plätze |
|---:|---:|---:|---:|---:|
| 24 kHz | 80 | 7,21 dB | 0,7339 | 0,7442 |
| 44,1 kHz | 80 | 7,21 dB | 0,6632 | 0,7303 |
| 48 kHz | 80 | 7,21 dB | 0,6897 | 0,7201 |

Stummschaltung und zweite Weltspur ergaben jeweils 0. Der Motortest war ab 4,25 Sekunden still. Die sieben Stufen von `alarmProbe` erreichten bis zu 12 Pulse pro Sekunde und 1153 Hz.

## Spielprobe

- `npm run build:web`, `npm run check`, `npm run build`: 364 Unit-Prüfungen, 25 Racer, 17 Strecken und Relay HTTP 200. Einzeldatei `dist/index.html` mit 27 390 914 Bytes.
- Chromium über `file:` und HTTP: 25 Hangareinträge. Alle drei neuen Antriebe gestartet, Fortschritt, Ende und Abbruch geprüft. Wechsel von Racer, Spieler und Schadensvorschau, persistierte Auswahl, Stummschaltung und Fenstergrößen 1280 × 720 und 390 × 844 geprüft. Vor manuellem Abbruch in Software auf das fertig gerenderte Modell warten, sonst erreicht der Klick eventuell schon den nächsten Test.
- Oovo IV: `track(6, 'plough_2566_0_97_1_1_0_1')` mit den Abfragen aus dem ersten Bericht. VORTEX-09 und Khepra unter WebGL 2, Helix mit WebGPU. Schubdruck jeweils 0,995. Pausierter Ausgang 0, nach Fortsetzen 0,55. Der Kontext wurde jeweils geschlossen.
- WebGPU, zwei virtuelle Standard-Gamepads, Spieler 1 VORTEX-09, Spieler 2 Helix, nebeneinander, keine Gegner. Im echten Split-Modus der Web-Version auf Oovo IV bis zum Start geschaltet. Persönliche Warnungen bei Pan -0,48 und +0,48. Beide Kontexte bei Pause angehalten, Pegel 0. Nach Fortsetzen je 0,6, beim Verlassen beide geschlossen.

## Nicht geprüft

Keine Hardware-FPS, kein physischer Controller und kein subjektiver Hörvergleich. Die [Hörprobe am Zielgerät](handbuch/aufgaben.md) bleibt offen. Keine Änderungen an `arena` oder `dev`.

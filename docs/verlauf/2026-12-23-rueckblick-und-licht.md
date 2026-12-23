# R&uuml;ckblick, Scheinwerfer und gro&szlig;e Rennfelder

**Ausprobieren:** Im Countdown oder im Rennen `V` oder R3 halten. Die Kamera zeigt die Strecke hinter dem Pod. Loslassen stellt die bisherige Ansicht wieder her, auch aus dem Cockpit und der TV-Kamera. Zum Umbelegen **Einstellungen &rarr; Steuerung &rarr; R&uuml;ckblick (halten)** &ouml;ffnen. Bei einem alten Spielstand wird eine bereits belegte Taste nicht umverteilt.

## Erledigt

Der Arbeitszweig `01a27797-6ac0-7995-9948-72b93020951f_Codex_05` baut auf `45b95dc` nach PR #22 auf. Die urspr&uuml;ngliche Basis ist `arena` bei `6ce5508`. [Vorheriger Stand](archiv/2026-12-22-codex-04-state.md), [Pr&uuml;fprotokoll](2026-12-23-codex-05-state.md). Keine &Auml;nderung der Fahrphysik, Strecken, Netzregeln oder Grafikprofile in dieser Runde.

1. **9A, `0a34279`:** Alle 25 Racer haben versenkte Projektoren am Einlass. Die Aufnahmen bewegen sich mit den Triebwerken. Eine ausgefallene Seite erzeugt weder Lichtkegel noch Stra&szlig;enlicht. Alle Projektorgeh&auml;use der Szene teilen sich einen Zeichenaufruf.
2. **9B, `7c8849e`:** Die Kamera pr&uuml;ft das Tunneldach an ihrer eigenen Position. Das Licht unter einem Tr&auml;ger wechselt sanft, der Dunst bleibt sichtbar. Jede Ansicht speichert nur die Lichtwerte des letzten Bildes, nicht dessen Farbe. Dadurch entstehen keine Nachbilder fahrender Pods.
3. **9C, `0f8ff33`:** Die Rennkamera l&auml;sst nachweislich verdeckte Gel&auml;ndeteile aus. Spiegelungen und Schatten nutzen ihre eigenen Projektionen. Die Motoren naher Gegner kombinieren Stahl mit dunklem Metall und Kupfer mit Chrom. Das urspr&uuml;ngliche Material bleibt auch beim Abrei&szlig;en erhalten. Die Sollwerte der Gegner-Meshes wurden wegen der zusammengelegten Materialien aktualisiert. Dreieckszahlen und Budgetreferenzen blieben gleich.
4. **9D, `1716b43`, Korrektur `556b282`:** Die sechsteilige Kameraauswahl bleibt gespeichert. R&uuml;ckblick, Anzeige der Schadensseiten und Stereorichtung gelten pro Spieler. Ein Kameraschnitt erzeugt keinen falschen Fahrtwind. Beim schnellen Fortsetzen und Beenden konnte der Browser einen noch offenen Audioaufruf ablehnen. Die Pausentaste fordert jetzt nur einen Wechsel pro Spieler an. Nur die erwartete Abbruchmeldung eines bereits freigegebenen Audiokontexts wird abgefangen.

## Messungen

Beim Vergleich mit zehn Gegnern auf `0f8ff33` wurden sechs Boonta-Ansichten je Backend zweimal gezeichnet. Die Fahrzeuggeometrie stand auf Ultra. Innerhalb eines Bildpaars war nur die Sichtpr&uuml;fung f&uuml;r das Gel&auml;nde verschieden. Beide Fassungen nutzten die zusammengefassten Metallfl&auml;chen. Auf WebGL 2 und WebGPU unterschieden sich in den zw&ouml;lf Bildpaaren keine Farbkan&auml;le. Die folgenden Summen gelten f&uuml;r sechs Ansichten je Backend, nicht f&uuml;r ein einzelnes Bild.

| Messgr&ouml;&szlig;e | Ohne Filter | Mit Filter | Ersparnis |
|---|---:|---:|---:|
| Eingereichte Dreiecke | 25 298 518 | 23 459 543 | 7,27 % |
| Zeichenaufrufe | 5 407 | 5 258 | 2,76 % |

Separat sank bei den zehn Gegnern die Zahl der Zeichenaufrufe je Ansicht von 359 auf 303 im Hauptbild und von 180 auf 70 im Schattenpass. Das sind keine FPS-Werte. Der erste Versuch mit vollem Ultra-Profil verlor in der Softwareumgebung das Grafikger&auml;t und wurde nicht gewertet.

## Pr&uuml;fung von 556b282

- `npm run build:web`, `npm run check`, `npm run build` und `npm run harness:build` bestanden: 103 Webdateien, 399 Unit-Pr&uuml;fungen, 25 Racer, 17 Streckensimulationen, Relay HTTP 200, Einzeldatei `dist/index.html` mit 30 661 143 Bytes. Zus&auml;tzlich 44 gezielte Pr&uuml;fungen mit `ONLY` f&uuml;r `rear:`, `padnav:`, `split:`, `online:`, `sound:`, `alarm:` und `cockpit sight:`.
- **Ton:** Nach Freigabe der Tonausgabe in `game.html?webgl&nophoto` zweimal je zw&ouml;lf Durchl&auml;ufe `await pauseExitProbe()`. Jeder endete mit `closed`, ohne unbehandelte Promise-Ablehnung. Je 109 F&auml;lle mit `soundProbe(24000)`, `soundProbe(44100)` und `soundProbe(48000)` und sieben Stufen `alarmProbe` bestanden. Maximaler Belastungspegel 0,666, obere Summengrenze im Splitscreen 0,737. Stummschaltung ergab 0.
- **Kameras:** `game.html?webgl&nophoto&pod=gpt01&tex=256&rs=0.32&sd=0&vol=0&wx=clear`, danach `await track(6, 'plough_2566_0_90_0.3_1_0_0')`. Auf WebGPU ohne `webgl`, mit `pod=vortex`. Aus allen sechs Modi R&uuml;ckblick halten, `C` dr&uuml;cken und loslassen, dann den R&uuml;ckblick loslassen. Alle zw&ouml;lf Wechsel kehrten zum selben Modus zur&uuml;ck. Die beiden Schadenswerte 62/89 wechselten passend die Seite. Bei Fokusverlust und Pause wurde der R&uuml;ckblick beendet. Eine Pause und ein Fortsetzen l&ouml;sten je genau einen Aufruf aus. Sofortiges Verlassen schloss den Kontext fehlerfrei.
- **Profile:** Einzeldatei und Webversion mit einem alten Profil gestartet. Freie Standardbelegungen wurden erg&auml;nzt, ein anderweitig belegtes R3 blieb erhalten. `Q`, L3 und eine separate Belegung f&uuml;r Spieler 2 blieben nach Neuladen gespeichert. Bei leerer Belegung verschwand der Hinweis. Rennen und Steuerung bei 1280 &times; 720, 1366 &times; 768, 810 &times; 980 und 390 &times; 844 gepr&uuml;ft: keine abgeschnittenen Bedienelemente, keine Notverkleinerung, alle Men&uuml;ziele erreichbar.
- **Splitscreen:** Webversion, WebGPU, Oovo IV, zwei virtuelle Standard-Gamepads, VORTEX-09 und Helix Q-7. Nebeneinander und &uuml;bereinander: beide Cockpits einzeln und gleichzeitig auf R&uuml;ckblick geschaltet. Das Zeitlabel wechselte nur im betroffenen Bild. Pause schaltete beide Ausg&auml;nge stumm. Beim Beenden wurden beide Kontexte geschlossen.

## Reproduktion der Grafikproben

Nach `npm run harness:build` den Inhalt von `tools/harness/out` lokal ausliefern. `portal.html` und `portal.html?webgl` lieferten auf `556b282` in `window.portalProbe` je 44 Bilder. Der gr&ouml;&szlig;te Helligkeitsschritt betrug 2,83 von 255, der gesamte Anstieg 18,81. In `pods.html` und `pods.html?webgl` entsprach `statsAll()` allen 25 Sollzeilen. GPT-01 als Spieler und Quadra Lumber als Gegner wurden gerendert. Keine Konsolenfehler.

Zum Nachstellen des Feldvergleichs `game.html?field&nophoto&tex=256&rs=0.32&sd=0&vol=0&wx=clear&tod=day` &ouml;ffnen. `await track(0, 'a')` abwarten. Bei angehaltener Szene `fieldFrame(i)` f&uuml;r 230, 876, 940, 1840, 2715 und 3740 aufrufen. `changed` muss 0 sein. F&uuml;r WebGL 2 `&webgl` anh&auml;ngen und das tats&auml;chliche Backend pr&uuml;fen.

## Grenzen

Chromium verwendete Software-Rendering. Kein Langzeittest auf einer physischen GPU, kein echter Controller und keine LAN-Partie in dieser Sitzung. Die [Ger&auml;teprobe](archiv/handbuch/aufgaben.md) bleibt offen. Der Zweig wurde nicht zusammengef&uuml;hrt.

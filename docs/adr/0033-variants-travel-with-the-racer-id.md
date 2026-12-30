# 0033: Varianten reisen als Schlüssel mit der Racer-ID

Stand 30.12.2026, Issue 32. Gilt für Looks, Bleche und Klappen (Schritt 3ZH).

## Entscheidung

Eine Auswahl wird zu fünf Ziffern: Look, Bug, Rumpf, Heck, Klappen. Sie steht hinter der ID (`brute~01200`) und in `EngineSpec.trim`. Ohne Auswahl ist der Schlüssel leer, und alles bleibt bitgleich zum Werk.

- `cellOf('brute~01200')` liefert den Bauplan mit den Änderungen ([podTrim.ts](../../src/game/podTrim.ts)).
- Alle Zwischenspeicher der Pod-Module trennen die Varianten über diesen Schlüssel.
- Bleche werden beim Bau aussortiert, nicht neu modelliert: `cutSheets` zerlegt den Lack in zusammenhängende Stücke und ordnet sie nach ihrer Lage Bug, Rumpf oder Heck zu.
- Klappen sind drei Blender-Teile für alle Racer ([klappen.py](../../src/assets/pods/blender/klappen.py)), im Spiel auf Breite, Länge und Rundung der ersetzten Klappe gebracht.

## Gründe

- Schaden, Abreißen, Gegnerstufen und Beschriftung funktionieren mit, weil sie denselben Bauplan lesen.
- 26 Racer mal vier Varianten mal vier Steckplätze einzeln zu modellieren, wäre nicht zu pflegen.

## Folgen

- Neue Varianten nur **anhängen**, nie umsortieren: Speicherstände und Netz schicken die Nummer.
- Ein Racer mit neuem Look trägt seinen alten Bauplan in `podClassics.ts` ein und steht dann in `CLASSIC_LOOKS`.
- Geschlossene Ringe tragen den Einlass und bleiben, sie verlieren nur den Lack.
- Was abbrechen kann (`pb.brk`), behält sein Werksblech.

# Kronendach-Ring neu: Kalkgebirge, Baumleute, drei Höhlen

31.12.2026, Schritt 2OB, Sitzungen 62 bis 65. [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · [Regeln für die Umwelt](../regeln/umwelt.md)

**Das Urteil des Auftraggebers steht aus.**

## Ergebnis

![Links vorher, rechts jetzt, dieselben Stellen. Radeon Pro VII, Ultra](2026-12-31-kronendach-ring/vorher_nachher.jpg)

| Plan 2OB | Jetzt |
|---|---|
| Höhle 1184 m: Kalksteindom mit Einsturztrichter, Lichtsäule, Regenvorhang | gebaut, bei 77 % der Runde. Dazu Wurzelstollen und Spülgänge in den übrigen Tunneln |
| Bogen bei 24 %: Steinkopf eines vergessenen Volkes, halb im Sumpf | sechs Köpfe am Ring, zwei davon halb versunken |
| Kronenpfad durch Astgabeln | Hochweg der Baumleute mit Häusern und Stegen zwischen den Kronen |
| Tropenregen zieht durch, danach dampft der Wald | gebaut, Wetter „Aufklarend“ und „Wechselhaft“ |
| Schwärme steigen vor dem Feld auf | zehn Schwärme sitzen an der Straße und fliegen 300 m vor den Racern auf |

Verlauf, Breite, Kollisionsformen und Fahrwerte sind unverändert. Alle Bauteile sind eigene Entwürfe.

## Drei Höhlen aus Blender

`tools/blender/kalk.py`, eigener Bausatz `kalk.json` (6 MB, nur dieser Ring lädt ihn).

![Tropfsteindom, Wurzelstollen und Spülgänge aus Fahrersicht](2026-12-31-kronendach-ring/hoehlen.jpg)

- **Dom:** Sinterfahnen in Falten, Säulen, Zapfendecke. Über der breitesten Stelle ist die Decke eingestürzt (`courses/doline.ts`): Lichtsäule, Regenvorhang von der Kante, darunter ein Streifen Wald.
- **Wurzelstollen:** Der Wald darüber hat die Klüfte gefunden, seine Wurzeln laufen durch die Decke an den Wänden hinab.
- **Spülgänge:** runde Röhre mit Fließmulden und einer Rinne in der Decke, in der Regenzeit steht hier das Wasser.
- Wo zwei Höhlen zusammenlaufen, weicht der Fels der einen der anderen aus (`joins` in `gallery.ts`).

## Dampf nach dem Regen

![Links trocken, rechts kurz nach dem Regen](2026-12-31-kronendach-ring/dampf.jpg)

Der Dampf folgt der Nässe der Strecke, nicht der Uhr: nichts im Regen, am meisten direkt danach, nach rund 45 s vorbei. Er steht neben der Straße, über der Fahrbahn bleibt er unter 5 m, damit Gegner sichtbar bleiben. Kosten: keine zusätzlichen Nebelkörper im Shader, es bleiben die sechs nächsten.

## Beim Nachsehen gefunden

| Gesehen | Ursache | Lösung |
|---|---|---|
| 336 m ohne einen Bau bei 88,6 bis 90,7 % | Der Lückenfüller mied jede Unterführung, obwohl er Hochwegen ohnehin ausweicht | Zweite Runde setzt auch dort etwas hin (`fillSight`) |
| Test `drops:` rot auf `838016d` | Eine Abwurfkante war nicht gebaut | behoben mit der Arbeit aus Sitzung 64 |
| Erster Dampf kaum zu sehen | Der vorhandene Bodennebel liegt selten im Blick | eigene Schwaden am Waldrand, die weich ein- und ausblenden |

## Offen

- Auf einer RTX 4090 ist nichts davon gemessen.
- Die beiden Seitenöffnungen des Doms bei 78,6 und 79,6 % haben eine harte Schnittkante im Fels.

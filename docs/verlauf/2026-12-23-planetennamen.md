# 23.12.2026: Planetennamen

Nach PR #24 ändern sich die Anzeigenamen im Planetenfilter, in der Streckenliste sowie auf dem Ladebildschirm und beim Einführungsflug. Die [Streckendaten](../../src/game/data.ts) behalten ihre IDs, Reihenfolge und Grafikthemen. Gespeicherte Streckenauswahl und Bestzeiten brauchen keine Migration.

| Planet | Rundkurs | Sprint | Themen-ID |
|---|---|---|---|
| Mustafar | Magma-Inferno | Aschefall-Sprint | `lava` |
| Baroonda | Kronendach-Ring | Dschungelfluss-Sprint | `jungle` |
| Ilum | Prismen-Ring | Kristallschlucht-Sprint | `crystal` |

`ONLY='planets:' npm run check:unit` prüft die Zuordnung aller sechs Strecken und die Übereinstimmung mit den Titeln im Rennen. [Prüfprotokoll](../../STATE.md)
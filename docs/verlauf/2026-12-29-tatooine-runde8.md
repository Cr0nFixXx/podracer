# Tatooine, achte Runde: Nachkontrolle mit frischem Blick

29.12.2026, Schritt 2KR, Sitzung 46. [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · [siebte Runde](2026-12-29-tatooine-runde7.md) · Anlass: [Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33)

**Das Urteil des Auftraggebers zu Tatooine steht aus.**

## Ergebnis

![Links vorher, rechts nachher, dieselben Blickwinkel. Radeon Pro VII, mittags](2026-12-29-tatooine-runde8/vorher_nachher.jpg)

Alle drei Strecken alle 8 % der Runde angesehen, dazu alle auffälligen Stellen in voller Größe. Gefunden und behoben:

| Was zu sehen war | Ursache | Lösung |
|---|---|---|
| Sandboden wirkte wie Fell | Der Flugsand mischte nur seine Farbe ein, der raue Untergrund schien durch | Sand hat eine eigene Oberfläche mit Windrippeln, Steine darunter werfen keinen Schatten mehr |
| Kahle Hänge wirkten gekämmt | Glatte Rampe mit Felsbild darauf | Gesteinsbänke laufen durch die Hänge: steile Stufen aus Fels, Absätze mit Sand (`hillBeds`) |
| Felswand endete an einer schnurgeraden Schrägen | Der glatte Hang schnitt die Wand | Jede Bank endet an eigener Stelle, Felsrippen stehen auf der Schnittlinie (`seams`) |
| Felsplatte quer über dem Erzgang (Boonta) | Böschung und Stirnwand des Haupttunnels reichten 20 m in den Nebenweg | Beide enden vor der Nachbarstraße (`flank`) |
| Höhlenwände verwaschen | Das Gesteinsbild war dort absichtlich weichgezeichnet | Feine Schichtlinien und Sandkorn (`laminae`) |
| Felsblöcke halb verputzt | Die angewehte Sandschicht stieg am Steilhang den Fels hinauf | Auf senkrechten Flächen bleibt kein Sand liegen |

## Was dabei auffiel

- **Zahlen ersetzen das Ansehen nicht.** Alle Tests und die Messung der siebten Runde waren grün, die sechs Punkte oben fielen erst im Bild auf.
- **`tools/harness/offen.sh`** hält die drei Strecken offen: ein Bild kostet 3 s statt einer Runde von 3 bis 5 min. Nach einer Änderung am Code neu laden (3 min).
- Die Prüfkamera stand auf geneigten Straßen fast im Boden und zeigte graue Ecken, die wie Löcher aussahen. Sie rechnet jetzt die Querneigung ein (`runde.sh`, `offen.sh`).
- Verlauf, Breite, Kollision und Fahrwerte sind unverändert.

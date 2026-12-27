# Ando Prime: Weltsatz

27.12.2026, Schritt 2L. [Stand](../../STATE.md) · [Regeln für die Umwelt](../regeln/umwelt.md) · [Vorgaben je Planet](../../PLAN.WORLDS.md)

## Ergebnis

1. **Felswände sind dunkler Schiefer.** Streckenweise hängen gefrorene Wasserfälle darüber. Vorher war der Felsscan hellblau eingefärbt und sah aus wie Mauerwerk.
2. **Gletschereis zeigt sein Inneres:** Risse, Luftschleier und Blasen in mehreren Tiefen, darauf eine Windkruste. Gilt für Piste, Eisfeld und See.
3. **Höhlen führen durch den Gletscher:** Schmelzmulden, Staubschichten, warmes Lampenlicht, das im Eis weiterläuft.
4. **Der Eisfall** besteht aus gebrochenem Eis mit Zapfen. Maße, Trefferbereich und Ablauf sind gleich geblieben.
5. **Drei neue Erzählorte:** festgefrorene Seilbahngondel mit Licht, Lawinenkegel mit Triebwerk und Suchstangen, freigeschaufelte Nische mit Steinfigur.
6. **Berge:** Schiefer auf Graten, Schnee in Rinnen. **Himmel:** am Tag klar und blau.

![Eisfälle, Schlucht, Höhle, Gondel und Lawinenkegel, Radeon Pro VII](2026-12-27-ando-prime/orte.jpg)

![Morgen, Abend, Nacht und Schneefall](2026-12-27-ando-prime/licht.jpg)

Alle Bauten und Figuren sind eigene Entwürfe.

## Entscheidungen

- **Himmel am Tag:** `dry_day` statt `snow_day`. Das vorgesehene Foto ist verhangen, die Vorgabe lautet „blendend, klare Luft“. Der neue Himmel lag schon im Projekt und steht mit 18° in der geforderten Spanne von 14° bis 25°.
- **Seltene Orte:** Gondel und Lawine höchstens zweimal, die Nische einmal je Strecke (`MOST` in `storySites.ts`).
- **Der Eissee bleibt dunkler als die Tabelle.** Dort liegt klares Eis über tiefem Wasser.

## Farben ohne Licht gemessen

| Stoff | Vorgabe | Gemessen |
|---|---|---|
| Neuschnee | 0,82 / 0,85 / 0,88 | 0,87 / 0,91 / 0,95 |
| Windkruste | 0,72 / 0,76 / 0,80 | 0,71 / 0,76 / 0,82 |
| Gletschereis der Piste | 0,35 / 0,52 / 0,62 | 0,31 / 0,45 / 0,54 (reines Eis), 0,40 / 0,52 / 0,60 (Mittel mit Kruste) |

## Staub hinter den Pods

Bitte von Agent 1 aus Teil 3: Nachts standen runde, helle Bällchen in der Luft. Jede Wolke ist jetzt verformt, gestreckt und ausgefranst. Nachts und in Tunneln ist sie dunkler, vorher behielt sie ihre Taghelligkeit.

![Staub bei Nacht, vorher und nachher](2026-12-27-ando-prime/staub.jpg)

## Abnahme

- Drei neue Modultests: Anzahl und Abstand der neuen Orte, nahtlose Eistextur, Helligkeit des Staubs.
- Drei neue Materialien in der Texturprüfung, alle unter der Grenze.
- Bildproben beider Strecken bei Tag, Morgen, Abend, Nacht und Schneefall ohne Meldung.

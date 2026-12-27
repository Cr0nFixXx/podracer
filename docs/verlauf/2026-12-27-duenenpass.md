# Dünenpass-Sprint: Orte der Strecke

27.12.2026, Schritt 2KC. [Stand](../../STATE.md) · [Regeln für die Umwelt](../regeln/umwelt.md) · [Mos-Espa-Arena](2026-12-27-mosespa.md)

## Ergebnis

1. **Dünen:** 59 Sicheldünen, bis 22 m hoch, neben den offenen Strecken. Windrippeln quer zum Wind, glatte Rutschseite im Lee, Sandfahnen über den Kämmen.
2. **Rollfelsen (20 % und 86 %):** eine 38 m hohe Wand hängt über die Bahn, der Fels kommt aus einem Schacht darin.
3. **Rotor (43 %):** drei Windfänger-Türme aus Lehm mit umlaufender Balkentreppe und Tuchsegeln, dahinter ein Hof, dessen Dächer den Wind schlucken.
4. **Ziel:** ein Felsgrat mit einer Scharte, zwei Signalfeuer, dahinter beide Sonnen tief über dem Land.

![Überhang aus Fahrersicht, Überhang von vorn, Windfänger, Düne, zweiter Rollfels, Blick vom Ziel. Radeon Pro VII](2026-12-27-duenenpass/orte.jpg)

Alle Bauten sind eigene Entwürfe.

## Entscheidungen

- **Sonnenstand 135° statt 270°** (`mesa` in `data.ts`, Thema nur dieser Strecke). Vorher standen die Sonnen mittags genau im Rücken. Am Ziel stehen sie jetzt 40° neben der Fahrtrichtung. Fahrwerte hängen nicht daran.
- **Tal hinter dem Ziel:** Hügel verdeckten 10° des Horizonts, die Foto-Sonne steht bei 7°. Das Gelände fällt in ihrer Richtung jetzt ab, Horizont dort unter 1,5°.
- **Dünensand ist eine Lage des Geländematerials** (`duneSand.ts`), keine eigene Fläche. Eine Fläche über dem Gelände kam an jeder groben Masche durch. Kosten: eine Textur, Gelände 15 von 16.

## Dabei behoben, wirkt auf allen Strecken

- **Energiezaun:** Eine gefüllte Fläche färbte den Boden dahinter, das sah aus wie ein oranger Streifen neben der Bahn. Jetzt drei Strahlen mit wandernden Lichtpunkten.
- **Lehmputz** (Materialart 6 in `buildings/skin.ts`): Gleichmäßige Schmutzläufe ließen Putz wie Bretter aussehen. Jetzt Risse und abgefallene Stellen, unter denen Ziegel liegen. Gilt auch für Boonta und Mos Espa.

## Abnahme

- Drei Modultests: Nichts ragt in die Bahn, Dünen und Tal ändern das Gelände im Umkreis von 6 m um jede Straße nicht, beide Sonnen stehen vom Ziel aus frei.
- Bildproben auf WebGPU ohne Meldung, dazu Boonta, Mos Espa und Frostspalt.

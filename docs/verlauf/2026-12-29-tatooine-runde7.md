# Tatooine, siebte Runde: Wege mit eigenem Gesicht

29.12.2026, Schritt 2KR, Sitzung 45. [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · [fünfte Runde](2026-12-29-tatooine-fels.md) · Anlass: [Issue #33](https://github.com/Cr0nFixXx/podracer/issues/33)

**Das Urteil des Auftraggebers zu dieser Runde steht aus.**

## Ergebnis

![Links vorher, rechts nachher, dieselben Blickwinkel. Radeon Pro VII, mittags](2026-12-29-tatooine-runde7/vorher_nachher.jpg)

| Punkt aus #33 | Stand |
|---|---|
| Berge, Felsen, Hänge schweben | Behoben. 15 Seitenblicke über alle drei Runden ohne schwebenden Fels. Dazu ragt nichts mehr von der Seite auf die Hochwege |
| Feinere Texturstufe | Stufe „Extrem“ lädt 4K |
| Mehr Details an Bauten | 41 neue Bauteile entlang der Wege, 5.600 bis 50.500 Dreiecke je Stück von 24 m |
| Brücken im Stil der Strecke | Boonta: Schiffsplatten. Arena: Kalksteinquader. Dünenpass: Stahlrost mit Bögen |
| Häuserzeilen | stehen auf Grundmauern, sieben verschiedene Zeilen |
| Mehr und gleichwertige Gabelungen | elf Arme, mindestens 80 % so breit wie ihre Straße, höchstens 2 s Unterschied, bis zu vier Wege nebeneinander |
| Eigene Abkürzungen | Rohrgang (Boonta) und Mühlgang (Arena) |

## Wer steht wo

| Strecke | Wege |
|---|---|
| Boonta-Kessel | Rohrgang (Pumpwerk, Gebläse), Muschelschlucht (Goldschnecken), Förderbrücke (Förderband, Silos), Erzgang (Loren), Plattenweg, Kielsteg (Schiffsrippen), Tankweg |
| Mos-Espa-Arena | Mühlgang (Zahnräder, Laufsteine, Pochwerk), Marktbrücke, Krugkeller, Steinbruch (Seilbahn), Aquädukt, Gerberschlucht (Tuchbahnen) |
| Dünenpass | Klangschlucht (Klangrahmen, Glocken), Sturmkeller, Rostklamm (Kräne), Sturmsteg, Dünenkehle (Sandrechen), Windbrücke |

Alle Formen sind eigene Entwürfe aus Blender (`tools/blender/aufbau.py`).

## Wie es gebaut ist

- **`src/game/suites.ts`** sagt ohne Geometrie, welches Teil wo steht. Das Gelände liest denselben Plan.
- **Nischen (`canyon.ts`, `cliffFace.ts`):** In einer Schlucht steht der Fels 2 m neben der Straße, ein Teil braucht 8 m. Dort, wo etwas steht, weitet sich der Fels auf 10 m, dazwischen bleibt es eng. Vorher steckten die Teile von sechs Wegen in der Wand.
- **`src/game/decks.ts`** beantwortet „läuft hier ein Hochweg?“. Wer Fels setzte, fragte nur nach Straßen auf dem Boden. So lagen eine Felswand quer über dem Plattenweg, Steine auf der Förderbrücke und ein Straßenrand auf dem Kielsteg.
- **Ladefelder:** Stahlrahmen mit Spulen statt einer blauen Folie, die der Sand halb verdeckte.

## Was dabei auffiel

- **`tools/harness/aufweg.js`** misst alles, was in eine Fahrbahn ragt, mit Name und Stelle. 40 s je Strecke, rund 40 Millionen Eckpunkte. Es zählt nur Ecken, zu denen ein Dreieck gehört, sonst meldet es Bauteile, die niemand sieht.
- **`tools/harness/runde.sh`** lädt drei Strecken gleichzeitig: 3 bis 5 statt 11 min.
- Ein Kommentar mitten in einer Python-Zeile schaltete den Körper des Fossilbogens ab, übrig blieben schwebende Ringe. Nach jeder Änderung an einem Teil das Bild ansehen, nicht nur den Test.
- Verlauf, Breite, Kollision und Fahrwerte sind unverändert.

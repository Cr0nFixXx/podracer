# 3ZF, 3ZG, 3ZH: Gabbro neu, freie Einläufe, Teile zum Tauschen, weniger Ruckler (30.12.2026, Sitzung 25)

**Offen:** dein Urteil in [Issue 32](https://github.com/Cr0nFixXx/podracer/issues/32). Block B (Boreas, Stiletto, Starling, Cicada) beginnt erst nach deinem Go.

## Anlass

| Deine Rückmeldung vom 30.12. | Was jetzt anders ist |
|---|---|
| „Gabbro wirkt zu klobig, die Front ist nicht gut, mehr wie das Anfangsdesign“ | Neu gebaut: rund und verjüngt statt achteckig, 21 cm schmaler im Radius |
| „Die Finne ist fehlerhaft“ | Beide Triebwerke tragen dieselbe gepfeilte Finne mit Ruder und Lampenleiste |
| „Keine Gitter/Streben mehr vor den Einlässen“ | An neun Racern entfernt, ein Test prüft es ab jetzt |
| „Verschiedene Looks, alte Designs behalten“ | Aurora hat Neu und Klassik. Die anderen sieben folgen mit ihrem Umbau, siehe unten |
| „Karosserieteile verändern, tauschen, abnehmen (min. 4 Varianten)“ | Bug, Rumpf und Heck je vier Varianten, an allen 26 Racern |
| „Klappen gegen 3 weitere Varianten tauschen“ | Werk, Siebblech, Lamellen, Krallen, an allen 26 Racern |
| „Performance Probleme“ | **Noch nicht gelöst.** Eine Ursache für Ruckler behoben, das ganze Rennen ist im Vergleich aber nicht schneller, siehe unten |

Alle Formen sind eigene Entwürfe.

## Gabbro TB-4

Links alt, rechts neu:

![Gabbro alt und neu](2026-12-30-gabbro-varianten/gabbro.jpg)

- **Front:** Der Einlauf ist offen bis zur Wand. Was den Fels schneidet, sitzt außen: zwölf Schneidrollen auf der Schulter der gegossenen Lippe.
- **Rumpf:** Zwei Blechmäntel mit gezackter Teilung in Kalkweiß und Granit, wie beim früheren Entwurf. Dahinter liegen Zahnkränze, Rippenblock und acht schlanke Zylinder offen.
- **Geblieben:** Name, Farben, sechs Auspuffe, vier Baggerschaufeln, Fahrwerte und Kollisionsform.

Form in [gabbro.py](../../../src/assets/pods/blender/gabbro.py).

## Freie Einläufe

![Acht Einläufe](2026-12-30-gabbro-varianten/einlaesse.jpg)

| Racer | Entfernt |
|---|---|
| Gabbro | sechs Speichen mit Schneidrollen |
| Cinder | zehn Leitschaufeln mit Haltering |
| Ironclad | drei Visierlamellen |
| Widder | vier Profile mit Stangen |
| Bastion | Balken und 14 Stäbe |
| Kestrel | vier Streben und ein Ring, der Kegel sitzt jetzt auf der Turbine |
| Nautil | zwölf Streben mit Nabe |
| Helix | acht Speichen und vier Ringe, dafür ein glatter Luftkanal |
| Quartett | fünf Haltedrähte |

Der Test `Einlässe:` hat Kestrel, Nautil, Quartett und Helix gefunden, mir waren sie auf den Bildern entgangen.

**Noch da:** Die Style-Teile „Gitter“, „Speichen“, „Visier“ und „Wabe“ kann man weiter selbst wählen. Gegner bekommen sie zugelost, das steht in einer Datei von Teil 2 und ist dort gemeldet.

## Teile zum Tauschen

![Varianten](2026-12-30-gabbro-varianten/varianten.jpg)

Oben: Bleche abgenommen, blankes Titan, Sichtcarbon. Mitte: Siebblech, Lamellen, Krallen. Unten: Aurora neu, Aurora Klassik, Klassik mit anderen Teilen.

**Wo:** Hangar, „Lackierung & Design“, Reiter „Teile“, zweite Reihe.

- **Abgenommen** zeigt ein Gerippe aus Spanten, Längsträgern und Leitungen. Schrauben und Schilder verschwinden mit dem Blech.
- **Klappen** öffnen sich, solange man sie auswählt. Sie hängen im selben Scharnier und sind so groß wie die alten.
- **Fahrwerte ändern sich nicht**, alles ist Optik.

**Looks:** Klassik gibt es heute nur beim Aurora. Stiletto, Boreas, Starling, Vanta, CODEX, GPT und VORTEX fliegen noch ihren alten Entwurf. Sobald einer davon umgebaut ist, wird der heutige Stand sein Klassik-Look.

Technik: [ADR 0033](../../adr/0033-variants-travel-with-the-racer-id.md).

## Leistung

Gemessen auf „Ultra“, Boonta, sieben Gegner, GPU-Maschine (Radeon Pro VII):

| Je Bild | Landschaft | Sieben Gegner | Eigener Pod |
|---|---|---|---|
| Zeichenaufrufe | rund 2.500 | rund 370 | rund 170 |

Der Prozessor bremst, nicht die Karte allein: Zeichnen kostet ihn rund 105 ms je Bild, die Karte 196 ms.

**In den Pods behoben:**

1. **Ruckler beim Näherkommen eines Gegners.** Vor dem Start wurden nur die Gegner vorbereitet, die gerade im Bild waren. Alle anderen Modelle entstanden erst im Rennen, 1,6 ms je Netz und Durchgang. Jetzt durchlaufen alle Stufen aller Gegner vorher jeden Durchgang.
2. **Ab 100 m** zeigt ein Gegner immer sein einfaches Modell, 3 statt 27 Zeichenaufrufe je Durchgang. Vorher galt auf „Ultra“ 180 m.

**Beleg für Punkt 1** (dasselbe Skript, dieselbe Stelle, „Ultra“, je Messschritt mit rund zwei Bildern):

| Prozessorzeit der sieben Gegner | Vorher (`26b6e2b`) | Nachher (`51a0033`) |
|---|---|---|
| Modelle im Rennen nachbauen | 36,5 ms | 0,5 ms |
| Zeichnen insgesamt | 71,7 ms | 28,8 ms |

**Ganze Fahrt** (20 s Boonta, „Ultra“, alt `5caac55`, neu `51a0033`, gleicher Zielpunkt):

| Lauf | Mittel je Bild | Längstes Bild | Zeichnen (Prozessor) | Karte |
|---|---|---|---|---|
| neu, 03:50 | 152,9 ms | 617 ms | 84,9 ms | 151 ms |
| alt, 03:56 | 112,4 ms | 467 ms | 80,2 ms | 110 ms |
| neu, 04:05 | 170,0 ms | 283 ms | 83,2 ms | 164 ms |
| alt, 04:12 | nicht rechtzeitig fertig | | | |

**Offener Fehler:** Der neue Stand ist im ganzen Rennen wahrscheinlich langsamer, vor allem auf der Karte. Der Rechner ist geteilt und die Streuung groß, aber beide neuen Läufe liegen über dem ersten alten. In Frage kommen die neue Geometrie der neun Racer, das Aufwärmen aller Gegnerstufen und die frühere Fernstufe. Eingegrenzt ist es noch nicht.

**Gehört Teil 2** und ist dort gemeldet: Rund 120 Instanzmatrizen mit zusammen rund 6,5 MB werden je Bild neu hochgeladen, und die Landschaft stellt fünf von sechs Zeichenaufrufen.

## Grenzen

- Abgenommene Bleche zeigen das Gerippe erst ab „Hoch“.
- Geschlossene Ringe (Lippen, Rahmen) werden nicht abgenommen, sondern blank.
- Bruchteile wie Seitenklappen und Schürzen behalten ihr Werksblech.
- Die 20 ms, die eine erste Messung dem eigenen Pod zuschrieb, waren zu hoch. Die genauere Messung ergab rund 8 ms.

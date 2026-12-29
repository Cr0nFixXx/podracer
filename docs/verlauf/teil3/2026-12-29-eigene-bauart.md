# 3ZC: Vier Racer mit eigener Bauart (29.12.2026, Sitzung 18)

## Anlass

[Issue 32](https://github.com/Cr0nFixXx/podracer/issues/32): Die Pods sehen zu glatt und zu rund aus und teilen sich dieselbe Form. Gewünscht sind eigene Form, offene Mechanik, ein aggressiver Auftritt, dazu Lenkklappen und Ruder. Vier Pods als Muster, danach das Go.

**Ursache:** Jedes Triebwerk war eine runde Haut, aus der die Klappen geschnitten wurden. Rund 18 der 26 Racer waren dadurch im Kern derselbe Zylinder. Diese vier haben keine Haut mehr, sondern ein eigenes Gerüst aus Blender. Das Bild im Issue diente nur als Maß dafür, wie verschieden sie sein sollen. Die Formen sind eigene Entwürfe.

![Links vorher, rechts nachher](2026-12-29-eigene-bauart/vorher-nachher.jpg)

## Die vier Entwürfe

| Racer | Bauart | Bremsklappen | Lenkung | Was sich sonst bewegt |
|---|---|---|---|---|
| **Widder W-3** | Offener Motorblock mit zehn Zylindern in zwei Bänken, Gebläse mit Hutze, Auspuffbogen je Zylinder, Ramme mit Pflug und gebogenen Hörnern | Zwei Rammschilde schwingen wie Scheunentore auf, eine gegabelte Nackenplatte | Zwei Lenkklappen, zwei Ruder | Zehn Kipphebel je Triebwerk arbeiten im Takt der Kurbelwelle |
| **Nautil IX** | Turboschnecke quer zur Fahrt, Verdichterrad auf beiden Seiten offen, acht Brennkammern | Drei Kammerdeckel heben sich nacheinander | Zwei Lenkklappen, ein Ruder, zwei Querruder | Das Rad dreht um die Querachse |
| **Kestrel VX-9** | Raubvogel: Hakenschnabel, Federpanzer aus einzelnen Platten, offene Taille mit drei Turbinen, Krallen | Sechs Schwungfedern, die mittleren zuerst | Zwei Canards, zwei Ruder | Vier Räder auf einer Welle |
| **Helix Q-7** | Skelett: zwei Holme winden sich um fünf freie Räder | Sechs Blätter wie eine Wendeltreppe, das Bremsen läuft als Welle daran entlang | Zwei Ruder, zwei Querruder | Fünf Räder auf einer Welle |

![Klappen zu und offen, WebGPU](2026-12-29-eigene-bauart/klappen.jpg)

## Bewegung

Von links: Ruhe, 35 % Luftbremse, volle Luftbremse, Lenken nach links, Lenken nach rechts.

![Bewegung der vier Racer](2026-12-29-eigene-bauart/bewegung.jpg)

- **Ruder** hängen an leichteren Zylindern als die Bremse: Sie laufen ein Stück über und kommen zurück. Unter Schub wird ihr Weg kleiner, beim Bremsen spreizen sie sich gegeneinander.
- **Querruder** rollen den Pod in die Kurve: Am äußeren und inneren Triebwerk schlagen sie gegenläufig aus.
- **Lenkklappen** öffnen nur auf der Innenseite der Kurve und helfen beim Bremsen zur Hälfte mit.
- **Gestaffelte Klappen** öffnen nacheinander über eine Drittelsekunde. In der ersten Fassung waren es 25 ms, das hätte niemand gesehen.

## Hecks der Gondeln

Widder mit zwei Lüftern, stehenden Auspuffrohren und kleinen Hörnern, Nautil mit einer Kammerspirale, Helix mit gedrehtem Dorn, Kestrel mit gefächertem Schwanz. Damit sind drei der sieben leeren Hecks aus 3ZB erledigt.

![Hecks der Gondeln](2026-12-29-eigene-bauart/heck.jpg)

## Im Rennen

`boonta`, WebGPU, volle Luftbremse, acht Bilder ohne Meldung:

![Vier Racer im Rennen](2026-12-29-eigene-bauart/rennen.jpg)

## Kosten

| Racer | Meshes vorher → nachher | Dreiecke Hoch | Ultra | Extrem | Gegner nah |
|---|---:|---:|---:|---:|---:|
| Widder | 51 → 55 | 69.546 | 344.138 | 487.230 | 20.996 |
| Nautil | 49 → 57 | 59.096 | 301.626 | 432.050 | 21.468 |
| Kestrel | 48 → 60 | 69.930 | 299.440 | 468.826 | 23.228 |
| Helix | 45 → 59 | 69.874 | 297.024 | 485.382 | 23.712 |

- Auf „Ultra“ und „Extrem“ sind es weniger Dreiecke als vorher. Die neuen Teile haben auf „Extrem“ vorerst das Modell von „Ultra“.
- Die zusätzlichen Zeichenaufrufe sind die lackierten Klappen des eigenen Racers. Gegner brauchen keinen mehr.
- **Datei:** `triebwerk.json` hat 1,7 MB. Die erste Fassung hatte 4,4 MB, daran scheiterte der Bau der Einzeldatei (1.100 MB Speichergrenze). Unter Node 20 scheitert er auch mit 2,3 MB noch. Für die übrigen 22 Racer reicht der Platz nicht: Entweder kommen die Daten aus dem Skript heraus, oder der Bau verzichtet auf die unbenutzte Quellkarte. Damit lief er im Versuch mit 2,3 MB durch.

## Unverändert

Kollisionsformen, Fahrwerte, IDs, Reihenfolge, Triebwerkszahl und Farben. Die Hülle ist neu gemessen.

## Was unterwegs auffiel

1. Sechs ältere Tests setzten eine runde Haut voraus. Zwei davon fanden trotzdem echte Fehler: Nautil und Helix hatten keine Stellzylinder.
2. Ein weiterer Test fand, dass die Innenschilde des Widder bei voll getunter Luftbremse 3 cm über die Mitte des Pods schwangen.
3. Die Werkbank für Blender liegt jetzt in `werkbank.py`. Die Teile des Cinder kommen damit bitgenau gleich heraus.

## Offen

- Urteil des Auftraggebers. Danach die übrigen 22 Racer in Blöcken.
- Leere Hecks: Gabbro, Dorn Manta, GPT-01, Bastion.

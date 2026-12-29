# 3ZC, fünfter Entwurf: offene Technik, neue Fronten, größere Klappen (29.12.2026, Sitzung 22)

**Offen:** dein Urteil in [Issue 32](https://github.com/Cr0nFixXx/podracer/issues/32). Bei Go folgen die übrigen 22 Racer in Blöcken von vier, Planung im [Bericht zum vierten Entwurf](2026-12-29-nackte-technik.md#planung-für-die-übrigen-22).

## Anlass

| Dein Urteil zum vierten Entwurf | Was jetzt anders ist |
|---|---|
| „Noch viel mehr Details: offene Kabel, Schläuche, Lamellen, Lüftungsgitter und Elektronik“ | Neuer Blender-Bausatz für Kleintechnik, auf jedem Triebwerk an eigenen Stellen verbaut |
| „Die Lenk/Bremsklappen noch etwas größer“ | Alle Klappen und Ruder gewachsen, Maße unten |
| „Die Front, vor allem Gitter bei Widder sehen noch kitschig aus“ | Rohrkäfig weg. Alle vier haben einen neuen Einlauf, die Scheinwerfer sind flache Leisten |
| „Die Spinner sind noch etwas zu groß/dick“ | 30 bis 45 % schlanker |
| „Der Abgasstrahl schimmert seitlich durch den Auslass“ | Behoben, an allen 26 Racern |
| „Die Gondeln passen erstmal“ | unverändert |

Alle vier bleiben eigene Entwürfe.

![Links vierter Entwurf, rechts fünfter](2026-12-29-offene-technik/vorher-nachher.jpg)

## Offene Technik

![Technik, links vorher, rechts nachher](2026-12-29-offene-technik/technik.jpg)

Der Bausatz steht in [bausatz.py](../../../src/assets/pods/blender/bausatz.py). Jedes Teil sitzt dort, wo ein Mechaniker es bräuchte: Kabel laufen von Kasten zu Kasten, Schläuche enden in einer Verschraubung, Gitter liegen über heißen Stellen.

| Teil | Woraus es besteht |
|---|---|
| Kabelbaum (`loom`) | vier bis sieben einzelne Adern, die zwischen den Bindern auseinanderlaufen, Stecker an beiden Enden |
| Schlauch (`hose`) | gewellt, Überwurfmutter und Presshülse |
| Elektronik (`board`) | Platine mit Leiterbahnen, Kühlkörper, Prozessoren, Kondensatoren, Spulen, Klemmleiste, Signallampen, Flachkabel |
| Lamellen und Gitter (`louvre`, `grid`, `comb`) | schräge Blätter im Rahmen, gekreuzte Stäbe, Lamellenkränze um den Einlauf |
| Kühler, Ventil, Verteilerkasten (`cooler`, `valve`, `junction`) | Blechpaket auf Rohren mit Umlenkbögen, Stellantrieb, Kabelverschraubungen |

## Neue Fronten

![Fronten, oben vorher, unten nachher](2026-12-29-offene-technik/front.jpg)

| Racer | Einlauf | Spinner, Durchmesser |
|---|---|---|
| **Widder W-3** | Die Oberlippe steht 33 cm vor. Ein glatter Kanal führt von der eckigen Öffnung zum runden Fan, vier dicke Leitprofile lenken die Luft. Lamellenkühler und Lichtleiste unter dem Kinn | 58 auf 38 cm |
| **Nautil IX** | Schmale Lippe, dahinter ein Kranz aus 60 schrägen Lamellen. Zwölf geschwungene Streben | 36 auf 24 cm |
| **Kestrel VX-9** | Schlanker Stoßkegel, Ringprofil, vier Lamellenbänke an den Wänden | 80 auf 56 cm |
| **Helix Q-7** | Vier dünne Ringprofile statt Drahtgitter, Kühllamellen hinter der Lippe | 108 auf 60 cm |

## Größere Klappen

![Klappen offen](2026-12-29-offene-technik/klappen.jpg)

| Racer | Bremsklappen | Lenkklappen | Ruder |
|---|---|---|---|
| Widder | Schilde 16 % breiter, 6 % länger, Nackenplatte 14 und 10 % | 20 % breiter, 12 % länger | 14 % höher |
| Nautil | Deckel 20 % breiter, zwei davon 10 % länger | 20 % breiter, 16 % länger | 15 % größer |
| Kestrel | Federbleche 14 % breiter, 20 % länger | keine | 15 %, Vorflügel 16 % größer |
| Helix | Blätter 20 % breiter, 16 % länger | keine | 15 % größer |

Beim Widder ist damit Schluss: Größere Schilde schlügen voll geöffnet über der Pod-Mitte zusammen (dafür öffnen sie 2 Grad weniger weit), ein tieferes Ruder stieße an seine Finne.

## Der Abgasstrahl

![Strahl des Aurora, links vorher, rechts nachher](2026-12-29-offene-technik/strahl.jpg)

**Ursache:** Der Strahl beginnt tief in der Düse. Sein Lichtvolumen ist weiter hinten breiter als die Düse, und ein Sehstrahl, der dort eintrat, lief rechnerisch durch das Blech weiter bis ins Feuer.

**Jetzt:** Jede Düse sagt ihrem Strahl, wo ihre Mündung liegt, wie weit sie ist und wie sie geneigt steht (`markOutlet`). Was davor brennt, ist nur noch durch diese Öffnung zu sehen (`march` in `render/exhaust.ts`). Gilt für den Spieler und für nahe Gegner.

## Im Rennen, volle Bremse

![Rennen](2026-12-29-offene-technik/rennen.jpg)

## Kosten

| | vierter Entwurf | fünfter Entwurf | Grenze |
|---|---|---|---|
| Dreiecke auf „Hoch“ | 65.006 bis 69.534 | 74.882 bis 82.258 | **92.000 statt 70.000** |
| Dreiecke auf „Ultra“ | 368.004 bis 414.108 | 436.664 bis 520.928 | **600.000 statt 520.000** |
| Zeichenaufrufe des Spielers | 55 bis 60 | 55 bis 60 | 110 |
| Blender-Daten | 1.757 KB | 2.652 KB | |

Die beiden Grenzen habe ich nur für Racer mit eigener Bauart angehoben. Der Engpass ist der Prozessor, und der hängt an den Zeichenaufrufen: Die sind gleich geblieben, weil die neuen Teile in den vorhandenen Meshes liegen.

## Unterwegs gefunden

1. **Zubehör in den Düsenklappen:** Ein tieferes Ruder schob das Düsen-Zubehör des Widders 5 cm nach hinten. Deshalb wächst es nur in der Höhe.
2. **Schräge Düsen:** Die erste Korrektur kannte nur gerade Lippen, beim Aurora blieb die Öffnung dunkel. Die Neigung wird jetzt mitgemessen.
3. **Zwei Düsen ohne Innenwand** (Sextant, Vanta) bekamen zuerst keine Mündung. Bei ihnen zählt die Außenhaut.
4. **Kabel auf „Hoch“** waren zwei dicke Balken, jetzt drei dünne Adern.
5. **Schilde zu nah an der Mitte:** Die erste Pflichtprüfung (`80a025f`) fand 6 statt 10 cm Abstand bei voll getunter Luftbremse. Der Winkel ist jetzt kleiner, die Bremsfläche bleibt rund 18 % größer als beim vierten Entwurf.

## Grenzen

- Auf „Extrem“ haben die Blender-Teile dasselbe Modell wie auf „Ultra“.
- Auf „Hoch“ und darunter bleibt der Strahl ein einfacher Kegel mit sichtbarem Rand.
- Die kleinen Auslässe von Nautil und Helix glühen, haben aber keine eigene Flamme.

## Prüfungen

Ergebnisse mit Uhrzeit und Commit stehen in [STATE.PART3.md](../../../STATE.PART3.md).

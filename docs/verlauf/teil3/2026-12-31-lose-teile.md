# Frei schwebende Anbauten (31.12.2026, Sitzung 32, 3ZV)

## Ergebnis

An vier der zwölf umgebauten Racer hingen große Teile frei in der Luft, auf „Hoch“ und auf „Ultra“. Sie sitzen jetzt fest.

![Links alt, rechts neu: Stiletto, Gabbro, Cicada, Boreas](2026-12-31-lose-teile/vergleich.jpg)

| Racer | Teil | Luft vorher | Lösung |
|---|---|---|---|
| **Stiletto** | Kiel, 1,7 m lang | 10 bis 12 cm | Die Wurzel reicht jetzt in die Haut, die Außenkante ist unverändert |
| **Gabbro** | Kufe, 2,6 m lang | 5 cm | 6 cm höher, ihre Sättel liegen am Bauch an |
| **Cicada** | zwei Fühler je Triebwerk | 9 cm | Der Fuß steht auf der Haut |
| **Boreas** | zwei Kühlflügel je Triebwerk | 9 bis 12 cm | Zwei Füße bis aufs Gehäuse, die Düse bleibt frei |

**Ursache:** Die Triebwerke wurden beim Umbau schmaler, diese Anbauten behielten ihre alten Maße.

## Wie sie gefunden wurden

Aus der Verfolgerkamera fällt so etwas nicht auf. Deshalb gibt es jetzt eine Suche: `tools/ci/podsLoose.ts` zerlegt einen Racer in zusammenhängende Teile und nennt jedes, das nichts berührt, mit Länge, Abstand und Ort.

## Geprüft

- Neuer Test `Anbauten:` für alle zwölf umgebauten Racer: kein Teil ab 1 m Länge mit 4 cm Luft oder mehr. Mit den alten Maßen fällt er durch.
- Audit der vier Racer und neun Testgruppen grün. Gabbro auf „Ultra“ mit Anbauteilen 599.674 von 600.000 Dreiecken.

## Was offen bleibt

- **Kleinere Lücken** in den offenen Triebwerken: Leitungskanäle an Helix und Nautil (3,6 cm Luft), Technikträger an Stiletto und Boreas (5 bis 6 cm, unter 80 cm lang).
- **Die 14 noch nicht umgebauten Racer** haben ebenfalls lose Teile, zum Beispiel Voltspire, Manta und Bastion. Sie verschwinden mit ihrem Umbau, die Suche gehört dann zur Abnahme.

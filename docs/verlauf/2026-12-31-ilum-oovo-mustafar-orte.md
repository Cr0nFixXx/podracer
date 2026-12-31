# Ilum, Oovo IV und Mustafar: zwölf neue Erzählorte neben den Strecken

31.12.2026, Schritte 2RC, 2QD und 2NS, Sitzung 59 (Agent 9D). [Stand](../../STATE.md) · davor: [Malastare: vier neue Erzählorte](2026-12-31-malastare-orte.md).

## Ergebnis

Auf der zweiten Rundfahrt (15 Strecken, 90 Blicke aus Fahrersicht) waren sechs Strecken stellenweise leer. Dort stehen jetzt zwölf neue Bauteile aus Blender, jedes dreimal, keines auf zwei Strecken. Alles eigene Entwürfe in den Stoffen, die es auf der jeweiligen Strecke schon gab.

![Zwölf Orte aus Fahrersicht](2026-12-31-ilum-oovo-mustafar-orte/orte.jpg)

| Strecke | Ort | Geschichte | Dreiecke |
|---|---|---|---:|
| Kristallschlucht-Sprint | Kernlager | Bohrgerüst über dem Eis, zwei Gestelle voller Bohrkerne. In einem leuchtet etwas, seither ging niemand tiefer | 34.900 |
| Kristallschlucht-Sprint | Horchschale | Schieferschale von 19 m, in der die Lauscher lagen. Ein Fünftel ist herausgebrochen | 58.200 |
| Prismen-Ring | Linsenschlitten | Sollte eine Linse von zehn Metern liefern. Eine Kufe brach ein, die Linse sprang | 23.500 |
| Prismen-Ring | Schleifbank | Acht Prismen vom rohen Block bis zum fertigen Stück, das Schleifrad steht still | 22.300 |
| Oovo-IV-Gefängnis | Bruchkapsel | Zelle, die beim Umladen abriss. Wer darin saß, hat ein Zelt aus Folie gebaut | 37.300 |
| Oovo-IV-Gefängnis | Wachraupe | Streife im alten Krater, eine Kette abgesprungen, das Suchlicht brennt noch | 36.400 |
| Henker-Sprint | Bohrkrone | Vortriebskopf von 14 m, der im Fels stecken blieb und heute bewohnt ist | 81.800 |
| Henker-Sprint | Algenwand | Elf Röhren mit Algen: so machen die Zurückgelassenen ihre Luft | 55.500 |
| Magma-Inferno | Fehlguss | Der Träger brach, der Tiegel kippte und goss seine Ladung ins Freie | 84.300 |
| Magma-Inferno | Ringstapel | Fertige Gussringe, der oberste ist gerutscht, der Mast des Greifers geknickt | 78.600 |
| Aschefall-Sprint | Ascheschacht | Die Pegelwärter graben ein altes Haus frei, daneben der Pegelstab | 48.000 |
| Aschefall-Sprint | Aschepflug | Räumschlitten unter Filtersegel, in der eigenen Wehe festgefahren | 55.800 |

## Was geändert ist

1. **Bauteile** in [ilum.py](../../tools/blender/ilum.py), [oovo.py](../../tools/blender/oovo.py) und [mustafar.py](../../tools/blender/mustafar.py). Bausätze: `ilum.json` 7,7 statt 6,8 MB, `oovo.json` 4,8 statt 3,2 MB, `mustafar.json` 10,3 statt 8,4 MB.
2. **36 Standorte** in `extra` von [ilum.ts](../../src/game/courses/ilum.ts), [oovo.ts](../../src/game/courses/oovo.ts) und [mustafar.ts](../../src/game/courses/mustafar.ts), auf Ilum und Oovo IV mit [eben.ts](../../tools/ci/eben.ts) ausgesucht.
3. **Felssockel auf Mustafar:** Das Land neben der Bahn liegt dort 12 bis 28 m tiefer. Jeder der vier Orte steht auf einem eigenen Sockel von neun Metern.

## Unterwegs behoben

- **Stoffnummern:** Drei neue Farben in `oovo.py` hätten auf Ilum und Mustafar alle Materialien der alten Bauteile verschoben, weil beide Dateien `oovo.py` mitladen. Der Vergleich gegen den letzten Commit hat es gezeigt, bevor etwas davon im Spiel war. Regel dazu in [strecken.md](../regeln/strecken.md).
- **Gussringe** sahen im ersten Entwurf wie Autoreifen aus, **Asche** zeigte ein pixeliges Tarnmuster, **zwei Kapseln** verschwanden im Schatten.

## Wie geprüft

Alle 36 Orte aus der Anfahrt und aus der Nähe angesehen (GPU-Sandbox, Ultra, WebGPU, Tag). Drei Modultests erweitert: jeder Ort mindestens dreimal, keiner in einer Fahrbahn, keiner auf zwei Strecken. Alte Bauteile und Stoffe der drei Bausätze gegen den letzten Commit verglichen, unverändert. Pflichtlauf siehe [Stand](../../STATE.md).

## Offen

1. Die Physik kennt die Orte nicht, sie stehen außerhalb der Streckengrenze.
2. **Bildrate:** Magma-Inferno 50,2 → 49,2 ms je Bild, längstes Einzelbild 83 → 133 ms (Ultra, 1920 x 1080, GPU-Sandbox, je ein Lauf, alt `1184966` gegen neu). Die anderen fünf Strecken und die Ladezeit sind nicht gemessen.
3. Keine ganze Runde in Bewegung gesehen.

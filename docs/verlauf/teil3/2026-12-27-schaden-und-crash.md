# Schaden fertig, Crash als Ereignis (3G, 3H)

Stand 27.12.2026, Sitzung 5. Regeln für spätere Änderungen: [pods.md](../../regeln/pods.md), Abschnitt „Schaden“.

## Was jetzt zu sehen ist

1. **Bruchstelle:** Wo ein Teil saß, bleibt rohes Metall mit ausgefranstem Rand, dazu Blechzungen, Strebenstümpfe und hängende Leitungen. Die Spitzen glühen kurz nach. Das fliegende Stück ist an der Naht ebenfalls ausgefranst.
2. **Notklammern:** Kam ein Teil lose und wird es repariert, halten es blaue Winkel mit Schrauben. Sie bleiben bis zum Wiedereinstieg oder bis das Teil doch abreißt.
3. **Gegner:** Auch dort heben sich Bleche ab, höchstens zwei je Gegner und nur aus der Nähe (Ultra und Extrem).
4. **Ausfall:** Trefferstopp von drei Bildern, Binder reißt, das kaputte Triebwerk zieht weg, das Cockpit überschlägt sich, zwei Explosionen mit Volumen, Funken oder Staub je nach Boden, Schleifspuren, brennendes Wrack neben der Strecke.
5. **Schadenskamera:** 1,6 s von außen, abschaltbar unter Grafik. Zeitlupe nur für das Wrack und nur allein am Gerät.

![Bruchstellen: Cinder, Cinder mit Notklammern, Vrak, Ironclad](reisskanten.jpg)

![Ausfall des eigenen Racers (links) und eines Gegners (rechts), Boonta, WebGPU](crash.jpg)

## Alter Fehler behoben

Am Vrak blieben acht Verriegelungen je Triebwerk in der Luft hängen, sobald die Ansaugklappen weg waren, am Voltspire die Kühlkassette nach dem Verlust der Wartungsklappe. Beide gehören jetzt zu ihrem Bruchteil. Eine Suche über alle 26 Racer findet keine weiteren Stücke, die erst durch einen Abriss frei hängen.

## Zahlen

| Messung | Wert |
|---|---|
| Nähte eines Racers berechnen | im Mittel 179 ms, höchstens 515 ms, nur beim Laden des Rennens |
| Wrack-Kopie des Spielers (Ultra) | 277.080 Dreiecke, 24 Meshes, 12 ms |
| Bild des Ausfalls, Rechnen und Zeichnen | 134 ms vorher, 91 ms jetzt (normal 51 ms) |
| Wracks gleichzeitig | höchstens 6, das letzte des Spielers bleibt |

Gemessen auf der Radeon Pro VII, 1280 × 720, Ultra, `boonta`, Bild für Bild mit Warten auf die Karte.

## Nicht geprüft

- Splitscreen und Online im Bild. Die Rechnung liest nichts aus dem Rennen und schreibt nichts hinein.
- KI-Gegner explodieren im Rennen von selbst nicht: Ihr Zustand sank in der Probe nie unter 1. Das Bild rechts wurde mit einem gesetzten Ereignis ausgelöst.

# Vier eigene Startanlagen (2SA)

30.12.2026, Agent 9D, Sitzung 56. Vier Strecken benutzten bis heute die Startanlage der anderen Strecke ihres Planeten. Das widersprach der Vorgabe „keine gleichen Bausteine“.

![Links alt, rechts neu](2026-12-30-startanlagen/vorher_nachher.jpg)

| Strecke | Idee | Woran man sie erkennt |
|---|---|---|
| Heulerschlucht-Sprint | **Die Windorgel:** Die Schlucht spielt auf hohlen Röhren | zwei Finnen aus Schieferplatten, drei Rohre mit Trichtern, Pfeifen auf dem Balken |
| Kronendach-Ring | **Die Flechter:** ein Bogen aus lebenden Wurzeln, von Hand verflochten | sieben gewundene Stränge, Laternen wie Fischreusen, Aussichtsnester auf Stelzen |
| Methan-Derby | **Die Gasstecher:** Sie fangen das Gas in Lehmglocken | drei Glocken je Seite, Gasblasen an Masten, ein Rohr mit zwölf kleinen Flammen |
| Aschefall-Sprint | **Die Pegelwärter:** Türme, die mit der Asche wachsen | achteckige Geschosse mit Pegelmarken, steile Dächer, auf denen keine Asche liegen bleibt |

Tribünen, Boxen und Fahnen sind je Strecke ebenfalls eigen. Alle Formen, Farben und Namen sind eigene Entwürfe.

## Was gleich geblieben ist

Der Balken liegt für die Physik weiter zwischen 15,8 und 21,3 m über der Piste, nichts steht zwischen den Fahrbahnrändern. Ein Modultest prüft das jetzt für alle 15 Anlagen in zwei Detailstufen.

## Wo es steht

`src/game/buildings/start.ts`: `windorgan`, `weavers`, `bells`, `gauges`. Die Zuordnung Strecke zu Anlage steht in `OWN`.

## Nicht geprüft

Gesehen am Tag und bei Nacht, klares Wetter, auf WebGPU. Sturm und WebGL2 nicht.

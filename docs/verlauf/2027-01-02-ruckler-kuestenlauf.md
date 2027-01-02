# Aquilaris-Küstenlauf: kein Stocken mehr am See

02.01.2027, Schritt 4CK, Sitzung 74 (Agent 9D). [Stand](../../STATE.md) · [Regeln für die Grafik](../regeln/grafik.md) · Anlass: bei der ganzen Runde vom 02.01. stand ein Bild 0,7 s lang.

| Während der Fahrt neu gebaute Shader (Ultra, 760 Bilder rund um die Strecke) | Vorher | Jetzt |
|---|---:|---:|
| Aquilaris-Küstenlauf | 22, alle in einem Bild bei Sample 3289 | **0** |
| Hufeisenriff-Sprint | nicht gemessen | **0** |

**Ursache:** Alle 22 gehören zu einem Pod in der Spiegelung des Sees ([lakeMirror.ts](../../src/game/lakeMirror.ts)). Der Spiegel wurde beim Laden aufgewärmt, **bevor** die Bildkette ihr erstes Bild gezeichnet hatte. Danach bekamen die Pods andere Shader, und der See baute sie beim ersten Überflug noch einmal.

**Änderung:** ein Aufruf in [Game.ts](../../src/game/Game.ts), an zwei Stellen hinter das Aufwärmen der Bildkette gezogen (Laden und Neustart). Die Arbeit ist dieselbe, sie fällt jetzt hinter den Ladebildschirm.

**Werkzeug:** [spaet.js](../../tools/harness/spaet.js) fliegt eine Runde und nennt jedes Objekt, dessen Shader zu spät entsteht, mit Ort und Bildziel.

## Ganze Runde im fertigen Spiel

`runde.mjs aquilaris 125 webgpu ultra next`, 1280 x 720, Radeon Pro VII, Autopilot, 88,9 s, keine Meldung:

| | Vorher (`0a485a7`) | Jetzt (`dc299be`) |
|---|---:|---:|
| Shader während der Fahrt | 22 | **0** |
| Längstes Bild | 767 ms | **150 ms** |
| Bilder je Sekunde, Mittel | 21,6 | 23,1 |

Der Unterschied im Mittel liegt im Bereich der fremden Last auf dem Rechner. Die übrigen 150 ms sind nicht untersucht.

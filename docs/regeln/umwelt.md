# Umwelt, Licht und Ton

Stand 23.12.2026. [Grafikkette](grafik.md) · [Fahrphysik](physik-steuerung.md) · [frühere Licht- und Klangabstimmungen](../verlauf/archiv/handbuch/regeln/umwelt.md)

## Wetter der neuen Kette (1L)

- **Nebelkörper** ([localFog.ts](../../src/game/render/localFog.ts)) stehen an Merkmalen der Strecke, nie zufällig. Neue Arten über `MIST` je Welt und `fogBodies`. `FOG_CAP` nicht erhöhen: Ein Gegner im dichtesten Nebel muss sichtbar bleiben.
- **Sturmfront:** `frontAt` hält 330 m Abstand zur Strecke. Nie über die Fahrbahn ziehen lassen.
- **Belag** ([coat.ts](../../src/game/render/coat.ts)) gilt für das ganze Feld und ist reine Optik. Neue Pod-Materialien über `coated()` führen, sonst glänzt ein Teil im Sandsturm wie frisch gewaschen.
- Prüfansichten: `nebel_<dip|canyon|mouth|lake|spray>_<nr>_<abstand>_<höhe>` und `front_<höhe>`. Regen und Flocken stehen in der angehaltenen Prüfseite am Weltursprung, bis `g.particles.update(…)` sie zur Kamera holt.

## Zeit, Klima und Wetter

[environment.ts](../../src/game/environment.ts) ist die gemeinsame Quelle für Auswahl, gültige Kombinationen, Beschriftung und Laufzeitwerte. Die UI fragt `timeOptionsFor` und `weatherOptionsFor` mit der **Themen-ID** ab. `sanitizeEnv` ersetzt unpassende Werte durch „Standard der Welt“. Für Oovo IV gibt es weder einen wählbaren Tagesverlauf noch einen Wetterwechsel.

| Thema | Verfügbare Wetterarten neben klarem Himmel |
|---|---|
| `desert`, `mesa` | Sandsturm |
| `ice` | Schneeböen, Eisnebel |
| `lava` | Smog, Aschesturm mit Vulkanblitzen |
| `jungle`, `aquilaris`, `crystal` | Regen, Gewitter, Nebel bzw. Seenebel |
| `malastare` | Methanregen, Methangewitter, Methannebel |

`resolveEnvironment` liefert den Ausgangszustand, `build` als Bedarf über alle erreichbaren Zustände und die `timeline`. Auch Effekte, die erst später sichtbar sind, beim Aufbau berücksichtigen. Für neue interpolierte Werte `EnvSnap`, Initialisierung, Übernahme und Mischung zusammen ändern. Sonnen- und Mondrichtung nicht bei voller Lichtleistung umschalten.

`Game.applyEnv` stimmt Himmel, Nebel, Beleuchtung, Sicht, Nässe und Fahrwerte auf die Rennzeit ab. Die Nässe baut sich schneller auf als sie abtrocknet. `engineHeat` kombiniert Klima, Wetter und Dunkelheit zu einem Faktor zwischen 0,75 und 1,25. Der Untergrund wird **zusätzlich** in `stepPod` verrechnet. Methanregen heizt im Gegensatz zu Wasserregen. Ein niedrigeres Wetterdetail darf diesen Vorteil oder Nachteil nicht entfernen.

## Himmel, Nebel und Oberflächen

- Die neun Rennwelten im Sinne der Grafikthemen sowie Hangar und Dämmerung besitzen eigene Lichtkarten. Bei Ergänzungen [hdrAssets.ts](../../src/game/hdrAssets.ts), `SKY_GRADE` in [radiance.ts](../../src/game/radiance.ts) und die logarithmisch codierten Bilder gemeinsam pflegen. Vor der Umgebungsfilterung in lineare Strahlungswerte wandeln.
- Beim Übergang zur Nacht und gleichzeitigem Unwetter Beleuchtung nicht zweimal abdunkeln. Boden, Hindernisse und Fahrbahnränder müssen auch außerhalb der Lichtkegel lesbar sein. Blitze lokal und zeitlich begrenzen. Keine bildfüllende weiße Blende.
- **Wetter der neuen Kette** (1L, begonnen): Linsentropfen aus einer eigenen, feineren Kachel (`visorTile(…, true)`, größter Tropfen 2,2 % der Bildhöhe). Ein Blitz erhellt neben Himmel und Boden auch den Dunst (`AirVolume.flash`) und Staub (`CloudLight.flash`), gesetzt in `Game.applyEnv`.
- `atmosphere.ts` verwendet höhenabhängigen Nebel. Bei Portalen sind zwei Fragen getrennt: Ist der Pod dem Niederschlag ausgesetzt (`cover`)? Wie viel der Luft vor der Kamera liegt unter einem Dach (`cameraShelter`)? Das obere Tunneldeck ist im Freien. Die Lichtanpassung und der Wasserfilm auf der Linse gehören zur jeweiligen Ansicht.
- [SeaState](../../src/game/seaState.ts) erhält den gefilterten Wind, Regen und die Böen einmal je Simulationsbild. Dünung, Schaumtransport und Spritzwasser folgen derselben Richtung. Unter Dächern den neuen Eintrag auf der Linse abschalten, aber Restwasser ablaufen lassen. Auch ohne Regen können Seen und Pfützen die Linse benetzen.

## Lichtquellen

| Aufgabe | Umsetzung |
|---|---|
| Einlass und Positionslichter | [lampSockets und Headlights](../../src/game/lights.ts) passen die Projektoren ans jeweilige Triebwerk an. Im Nahmodell den bewegten Bänken folgen, in der Ferne dem vereinfachten Modell. Gehäuse pro Szene instanzieren. |
| Licht auf Fahrbahn und im Dunst | Kegel und beleuchtete Stelle am tatsächlichen Ursprung ausrichten. Ausgefallene Seiten liefern weder Kegel noch Straßenlicht. Kein separates schwebendes Licht über dem Cockpit. |
| Lokale Schattenlichter | [RaceLights](../../src/game/raceLights.ts) hält zwei Spots vor. Je nach Umgebung nahe Deckenleuchten oder Auslässe bedienen. Keine eigene Schattenkarte für jede Dekolampe anlegen. |
| Orientierung | `World.setLight` vor dem Aufwärmen und im Betrieb setzen. Suchscheinwerfer der Wachtürme und Flutlicht der Abzweige in `prison.ts` sind eigene optische Systeme. `turnGuides.ts` liest den Kurvenverlauf. |

## Audio

1. Die Antriebsstimme aus [soundDesign.ts](../../src/game/soundDesign.ts) im Prüfstand und im Rennen verwenden. `testStand` läuft 4,2 Sekunden. `driveLoad.ts` liefert die gemeinsame Seitenlast für Klang und Modell. Das Panorama relativ zur Kamera bestimmen, bevor die Zuordnung zum Sitz erfolgt.
2. Pro lokaler Ansicht gibt es ein `AudioFX`. `makeRaceMix` trennt die persönlichen Motoren, Treffer und Warnungen von gemeinsamen Ereignissen. Im Splitscreen die Sitzverschiebung nur einmal anwenden. Gemeinsame Geräusche wie Donner nicht doppelt erzeugen.
3. `boostAlarmLevel` berücksichtigt Hitze und laufenden Boost. Alarm, Temperatur und Motorschaden nicht aus derselben Anzeige ableiten. Filterfrequenzen auch bei niedriger Abtastrate begrenzen. Keine neuen Audioknoten pro Einzelbild erzeugen.
4. [audio.ts](../../src/game/audio.ts) muss Pause, Lautstärke und ausstehende `resume`-Aufrufe beim Beenden vertragen. Lokale Pause schaltet stumm, online läuft der Ton mit dem Rennen weiter. Fehlende Audiofreigabe darf keinen Rennstart verhindern. [Audio- und Portalproben](tests.md)
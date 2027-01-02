# Kühlstollen ohne Alufolie, Vulkane mit Vergangenheit, Testläufer wartet

02.01.2027, Schritt 2NZA, Sitzung 72 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Anlass: zwei Posten der Rangliste aus der Durchsicht vom 01.01.2027.

![Links vorher, rechts jetzt](2027-01-02-kuehlstollen-vulkane/vorher_nachher.jpg)

| Ort | Vorher | Jetzt |
|---|---|---|
| Kühlstollen, Aschefall-Sprint | Reif als weiße Flecken über grobem Fels, wie zerknüllte Alufolie | Auskleidung aus versetzten Basaltplatten, jeder vierte Ring ein Stahlband. Reif wächst nur aus den Fugen und hängt in Zungen herab (`coldLining` in [lavaGround.ts](../../src/game/render/lavaGround.ts)) |
| Vulkane, Mustafar und Malastare | Gleichmäßiger Kegel | Abgerutschte Flanke mit Trümmerfeld, zweiter Schlot, schiefer Kraterrand, Schultern und Senken, doppelt so feines Netz ([volcano.ts](../../src/game/volcano.ts)) |

Alles eigene Entwürfe. Fuß und Lava folgen weiter dem Land, der Modultest dazu ist unverändert grün.

## Bildzeit

Ultra, 1280 x 720, Radeon Pro VII, zwei Runden, in der zweiten zuerst der neue Stand.

| Stelle | Runde 1 | Runde 2 |
|---|---:|---:|
| Kühlstollen, Aschefall-Sprint 5980 | 43,9 → 45,4 ms | 44,9 → 46,8 ms |
| Vulkan nah, Magma-Inferno 6885 | 31,0 → 33,9 ms | 29,9 → 31,9 ms |
| Vulkan fern, Magma-Inferno 5034 | 47,0 → 51,7 ms | 42,9 → 45,3 ms |

## Der Testläufer hat vier Tests nie geprüft

`test()` in [unit.ts](../../tools/ci/unit.ts) wartete nicht auf asynchrone Tests. Vier Tests, die einen Bausatz laden, galten sofort als bestanden. In einem kurzen Lauf konnten sie nicht rot werden, in einem langen stürzte höchstens der ganze Lauf ab. Genau so fiel am 02.01. ein Kabel auf, das in der Galerie des Gefängnisses 2,5 m unter der festen Decke hing, danach lose Enden am Fangnetz und eine Schiene des Fallgitters, die in die Durchfahrt ragte. Jetzt wartet der Läufer, alle drei sind im Modell behoben.

## Geprüft und nicht geprüft

- **Pflichtprüfungen:** Tabelle CHECKS in [STATE.md](../../STATE.md).
- **Gesehen:** acht Standbilder bei Tag in Ultra. Zwei Zwischenstände verworfen: Platten hell wie Schwimmbadkacheln, Vulkan als Stufenpyramide.
- **Nicht geprüft:** Nacht, Aschesturm, die Vulkane auf Malastare aus der Nähe, eine RTX 4090.

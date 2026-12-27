# 3MG: Beerak Fireflare

Stand 27.12.2026. Plan: [3M](../../../PLAN.PART3.md), Regeln: [pods.md](../../regeln/pods.md).

![Lamellen zu und offen, Radiator nah, von hinten, im Rennen bei Tag und aus der Verfolgerkamera bei Nacht](2026-12-27-fireflare.jpg)

## Was sich ändert

1. **Lamellenfeld, neue Bauart** (`podSlats.ts`, `FLARE_RING`): Auf jeder Schulter eines Triebwerks liegen vier breite Lamellen bündig über einem Radiator. Beim Bremsen und Lenken kippt jede an ihrer eigenen Achse hoch. Vorher ragten vier Lanzen vor die Einläufe.
2. **Radiator dahinter:** Kühlrippen aus angelaufenem Stahl, Kupferrohre, leuchtendes Kühlmittel. Die Innenseiten der Lamellen sind kupferfarben, das sieht man von hinten.
3. **Kühlschleifen laufen weiter** bis zu den Feldern auf beiden Schultern. Schaugläser zeigen das Kühlmittel.
4. **Radiatorflügel am Heck** aus angelaufenem Stahl mit Rippen und Kupferrohr statt lackierter Bleche.
5. **Pulsierende Kühlung:** Die Lichter des eigenen Racers pochen, bei Hitze schneller (`pulse` im Layout).

## Für die nächsten Racer

- `slats: { at, half, n, gain }` im Segmentring anlegen. Der Abstand zum Energiebinder (90 Grad innen) muss mehr als 0,7 rad betragen.
- Nur die erste Lamelle eines Feldes ist ein eigenes Mesh, die übrigen liegen in der Mechanik. Kein zusätzlicher Zeichenaufruf.
- Offen für CODEX-01, GPT-01, Tarn Cyclone und Helix: dieselbe Bauart mit anderem Kern (Eisrand, Rotorring, Feldspulen).

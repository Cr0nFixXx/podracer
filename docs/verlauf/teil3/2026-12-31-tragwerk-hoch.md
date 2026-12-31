# Offenes Tragwerk auch auf „Hoch“ (31.12.2026, Sitzung 32, 3ZU)

## Ergebnis

Auf „Hoch“ hing unter jeder Gondel noch eine leuchtende Platte. Jetzt tragen dort 23 Racer dasselbe offene Schwebewerk wie auf „Ultra“: Spulen, gelochte Träger, Eckstücke und Streben bis in den Rumpf.

![Links alt, rechts neu: Aurora, Gabbro, Khepra auf „Hoch“, Sextant auf „Ultra“](2026-12-31-tragwerk-hoch/vergleich.jpg)

| Racer | Fassung |
|---|---|
| 21 Racer | die Teile aus Blender (`leitwerk.py`, niedrigste Stufe), 2.500 bis 3.700 Dreiecke |
| **Gabbro** auf „Hoch“, **Sextant** auf „Ultra“ | dieselbe Bauart aus einfachen Körpern (`leanCarrier`), 300 bis 460 Dreiecke. Der Gabbro hatte nur 360 frei |
| Quartett, Ironclad, Voltspire | unverändert, sie haben ein eigenes Schwebewerk |

Nahe Gegner auf „Ultra“ tragen das Tragwerk jetzt ebenfalls. Unter „Ultra“ behalten Gegner die Platte.

## Fehler behoben

**Aurora auf „Hoch“ und „Ultra“:** Die beiden hinteren Streben liefen seit 3ZR 70 cm hoch durch die Gondel. Die Suche nach dem Rumpf nahm den nächsten Eckpunkt, und das war ein Flügel. `underside` misst jetzt die Haut genau über der Strebe, höchstens 45 cm darüber. Nur wenn dort nichts liegt, gilt der nächste Eckpunkt.

## Geprüft

- Neuer Test `Schwebewerk:`: vier Ecken neben den Spulen, vier Streben, jede bis in den Rumpf, auf „Hoch“ und „Ultra“. Er fällt durch, sobald die alte Suche oder die alte Platte zurückkommt.
- Audit aller 26 Racer: kein Netz mehr, keine Hülle verändert. Gabbro auf „Hoch“ 91.940 von 92.000, Sextant auf „Ultra“ mit Anbauteilen 505.392 von 520.000.
- Bildproben auf WebGPU und WebGL2 ohne Meldung.

## Was offen bleibt

- **Bildrate** auf „Ultra“ nicht messbar: 15,2 von 16 GB der Testkarte waren fremd belegt.
- Am Gabbro sind auf „Hoch“ noch 60 Dreiecke frei. Neue Teile dort müssen an anderer Stelle eingespart werden.

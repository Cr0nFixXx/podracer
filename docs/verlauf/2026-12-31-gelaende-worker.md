# Das Gelände entsteht nebenher

31.12.2026, Schritt 4CE, Sitzung 57 (Agent 9D). [Stand](../../STATE.md) · Vorgaben: [Teil 4](../../PLAN.PART4.md), 4C · davor: [Ladezeit](2026-12-30-ladezeit.md), [Aufwärmen](2026-12-31-aufwaermen.md).

## Ergebnis

Erster Start auf der GPU-Sandbox (Xeon, Radeon Pro VII), Ultra, alt `0ce85dc`, neu mit 4CC und 4CE. Andere Agenten rechneten mit (Last 12 bis 30).

| Strecke | Vorher | Nachher |
|---|---:|---:|
| Magma-Inferno | 47,1 s | **39,7 s** |
| Hufeisenriff-Sprint | 47,0 s | **43,1 s** |

Die Seite baut das Gelände nicht mehr selbst: 5,5 auf 0,6 s am Magma-Inferno, 4,7 auf 0,5 s am Riff. Gewartet hat sie auf den Worker 0 ms.

**Auf den sieben Strecken mit Felsrand gibt es den zweiten Worker nicht.** Mit beiden zugleich lud der Boonta-Kessel in 55,0 statt rund 46 s: Der Worker für den Fels wurde langsamer, und auf ihn wartet die Seite dort (15,0 statt 0 bis 1,7 s). Dort baut die Seite das Gelände wie bisher selbst, während der Fels entsteht.

## Was geändert ist

1. **Ein zweiter Worker baut die Geländefelder** ([landWork.ts](../../src/game/landWork.ts), `groundOrder`), nur auf Strecken ohne Felsrand (`hasRim`). Er bekommt nur den Namen der Strecke und die Stufe.
2. **Der Ladebalken hat zwei Sätze Marken** ([loadShare.ts](../../src/game/loadShare.ts)), mit und ohne Felsrand.
3. `buildTerrain` ([terrain.ts](../../src/game/terrain.ts)) nimmt fertige Felder an. Ohne Worker baut die Seite sie wie bisher.

## Wie geprüft

| Prüfung | Ergebnis |
|---|---|
| Neuer Modultest: Worker gegen Seite auf Magma-Inferno, Hufeisenriff, Boonta-Kessel | Zahl für Zahl gleich |
| `?landcheck` in der Prüfseite, bei Nacht, sechs Strecken | Gelände auf Boonta-Kessel, Dschungelfluss, Hufeisenriff, Magma-Inferno, Prismen-Ring und Henker-Sprint gleich, Fels auf den beiden Strecken mit Rand auch |

## Offen

1. **Der Worker für den Fels ist der nächste Engpass** auf Boonta-Kessel, Arena, Dünenpass, Frostspalt-Ring, Heulerschlucht, Dschungelfluss und Kronendach. Teilen lässt er sich nur mit Umbau: Der Felsfuß sucht offene Kanten über alle Teile hinweg.
2. **Auf der RTX 4090 nicht gemessen.**

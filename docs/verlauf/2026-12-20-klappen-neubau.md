# Neubau der Brems-/Luftklappen (GEMINI-MK-IV-Referenz)

**Stand:** `1484bf2` auf `01a281b5-87cc-7263-9173-c82f47dece38_gemini`, Basis `arena_dev` bei `7e20634` (Sitzung 2). Keine Änderungen an `physics.ts`, `pods-shapes.json`, Steuerung, Strecken oder Profilen. Kein Push oder Merge auf `arena_dev`, `dev` oder `main`.

## Ursache der Rückmeldung

Schritt `1B` (`4ab7f8d`) hatte nur den 2D-Umriss der beiden alten vertikalen Seitenklappen (`sideFlap`, je 1× links/rechts pro Triebwerk um die Y-Achse) leicht verändert und die alten Scharniergabeln, Halterungen und `sideFlap`-Aufrufe in den Engine-Buildern belassen. Dadurch wirkten die Klappen im Spiel weiterhin wie die alten Seitenpaddel.

## Erledigt (`4A`, `1484bf2`)

1. **Alte Klappen und Alt-Halterungen vollständig entfernt:** `sideFlap` aus `src/game/podEngineKit.ts` gelöscht; alle alten `sideFlap(...)`- und `rbox`-Klappen in `podParts.ts`, `podEngines.ts`, `podSeries.ts`, `podFoundry.ts`, `vortex.ts` und `inductionEngines.ts` entfernt (`0` Treffer im gesamten Quelltext). Alte statische Scharniergabeln/Stummel gelöscht: `vortex.ts` (Gabel + Chrombolzen bei `z = -0,787`), `inductionEngines.ts` (Khepra-Stahlblock `z = -1,045`, Helix-Chromarm `z = -2,246`), `podEngines.ts` (Cyclone-Ram-Stummel, Halo-Scharnierverkleidung).
2. **Kompletter Neubau nach GEMINI-MK-IV-Referenz (`src/game/podFlaps.ts`):** 25 individuelle, bankseiten- und triebwerksslot-abhängige Radial-Konfigurationen (`POD_FLAPS`) in 8 gefasten 3D-Silhouetten (`gemini`, `taper`, `lance`, `aegis`, `carapace`, `falcon`, `stealth`, `fork`):
   - **Radialer Außenbogen (kein Überlapp mit dem inneren Energiebinder):** 3-Klappen-Krone auf 2-Triebwerks-Pods (z. B. `vortex`, `gpt01`, `codex`, `aurora`, `aldo`, `odo`, `brute`, `khepra`, `halo`, `volt`, `vanta`, `vesper`, `silex`, `nautil`, `helix`), 4 Klappen auf `teemo` (2+2 Tandem) und `bomquad` (2+2 `floatingStack`, identische Vertex-Hälften), 5 koordinierte Klappen je 3er-Cluster auf `gasvaro` (10 gesamt statt 12), flache F-15/B-2-Deck-/Flankentüren auf `manta` und `bastion`.
   - **Ausrichtung:** nach vorn ausklappende Ansaug-Scoops (`dir = +1`, z. B. `vortex`, `gpt01`, `aurora`, `codex`, `mavik`, `rattis`, `aldo`, `odo`, `teemo`, `vanta`, `vesper`, `helix`, `gasvaro`, `bomquad`) und nach hinten ausklappende Speedbrakes (`dir = -1`, z. B. `brute`, `khepra`, `elana`, `cyclone`, `halo`, `manta`, `volt`, `kestrel`, `bastion`, `silex`, `nautil`).
   - **Kontrast & Wölbung:** zylindrische Fass-Wölbung, Dickenverjüngung zur Spitze, Mittelklappe in Sekundärfarbe (mit Primär-Rennstreifen), Flankenklappen in Primärfarbe (mit Sekundär-Rennstreifen), ab Ultra echte 2-stufige `ExtrudeGeometry`-Fasen und obere Wangenrippen.
3. **Mehrmaterial-Mechanik & Doppel-Hydraulikkolben (GPU):**
   - `HeroBank.flapHardware` + `flapHardwareMaterial()` (1 Draw je Bank): dunkle Unterseiten-Kavität (`kind = 0`), zwei gebürstete Stahl-Versteifungsrippen (`kind = 1`), quer liegender Chrom-Scharnierbolzen (`kind = 2`), Kupfer-Querstrebe (`kind = 3`) und Ultra-Lamellen – drehen exakt um die tangentiale Achse `T = (cos phi, -sin phi, 0)`.
   - `HeroBank.rams` + `flapRamMaterial()` (1 Draw je Bank): doppelte paarweise Teleskopkolben (dunkler Zylinder, ausfahrende Chromstange, Kupfer-Dichtring auf Ultra) ohne Singularität für beliebige Winkel `phi` und `theta`.
   - Nahe Gegner (`sharedOpponentHullMaterial`): `aFlap` (`vec4`) + `aFlapPhi` (`vec2`) drehen die identischen radialen Scoops inklusive `floatingStack`-Morph im bestehenden einzigen Hull-Draw (`0` Extra-Draws).
   - `tuneAirbrakeFlaps` (`podKitParts.ts`): `userData`-Shallow-Clone-Bug behoben; Stufe 1 vergrößert primäre Scoops (`1,09 × 1,11`), Stufe 2 ergänzt äußere Kaskaden-Klappen mit exaktem `12 mm`-Spalt entlang der radialen Normalen `N`.
4. **Sichtbare Ruhestellung & Dynamik (`rotor.ts`, `showroom.ts`):** Im Leerlauf/Hangar (`throttle = 0,18`) stehen die Scoops leicht geöffnet (`0,32 ± 0,032`), sodass Doppel-Chromkolben und Stahlrippen sofort sichtbar sind; mit Gas legen sie sich an, im Boost pressen sie sich bündig an (`0,0`), bei Boost-Ende zucken sie kurz auf, bei Lenken/Bremsen/Luftbremse fächern sie dynamisch auf.

## Geprüft (auf `1484bf28a3e45772477934d236ea17f26e573973`)

- `npm run check`: `tsc --noEmit` (0 Fehler), **367 Unit-Prüfungen** bestanden (inkl. 25-Pod-Radial-Check, `12 mm`-Kaskadenspalt, Gegner-`aFlap`/`aFlapPhi`, `overheads`, `tunnel ceiling`), **25/25 Racer** im Pod-Audit bestanden (`aldo` Hoch `46.942 / 46.978`, `gasvaro` Hoch `98.958 / 100.066`, `gasvaro` Rival-Kit `39.008 / 39.328`, `gasvaro` Ultra-Kit `239.892 / 250.000`, `80 / 110` Draws, `pods-shapes.json` unverändert), **17/17 Strecken** (`boonta` unverändert `123 m/s`), `check:net` HTTP 200.
- 3D-Geometrie-Probe (Ultra, alle 25 Racer): `buried: 0`, `overlaps: 0`, `badNormals: 0`, `badRams: 0`, `bomquad` Vertex-Parität ok.
- `npm run build:web`: `build/` (92 Dateien, 9,08 s).
- `npm run build`: `dist/index.html` (27.422.556 Bytes, 12,58 s).
- `npm run harness:build`: `game.js` (20,3 MB), `pods.js` (3,3 MB), `texWorker.js`.

## Nicht geprüft

Kein Chromium/GPU-Renderer in dieser Sandbox. Offen am Zielgerät: Sichtprüfung der 25 radialen Klappenkronen, Doppel-Kolben und Mehrmaterial-Hardware im Hangar (**Triebwerk testen**), im Rennen (Lenken, Bremsen, Boost) und in `tools/harness/out/pods.html` (`statsAll()`, `show()`).

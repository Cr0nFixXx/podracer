# Anweisungen vor der Umstellung auf GitHub-Issues

Stand 30.12.2026, aus der `STATE.md` übernommen. Seit dem 29.12.2026 laufen alle Bitten und Anweisungen über [Issues](https://github.com/Cr0nFixXx/podracer/issues). Inhaltlich gilt weiter, was hier zu Tatooine und zur Arbeitsweise steht, sofern ein Issue nichts anderes sagt.

## Neue Anweisungen vom User

Entfällt. Siehe ab jetzt "Issues" Funktion von Github.

**Archivierter ursprünglicher Verlauf:**
```
**NEU - WICHTIG:** Die neuen Strecken wirken noch zu sehr wie gezeichnet (Besonders die strecken begrenzung durch felsen/steine - bessere dynamische übergänge oder kaschiertere begrenzungen) und haben noch zu viel ähnlichkeit untereinander und zur ursprünglichen Original Strecke. Es wirkt alles noch etwas plastisch wie gesetzt. Auch Texturen gehen noch besser. Strecken teilen sich zu viele gleiche Bausteine (nur anders texturiert) zb. Tunnel/Höhlen oder Bögen über der Strecke.
Du darfst ALLES umändern/verändern, es soll nur die grobe richtung der Route/Streckenkarte erhalten bleiben. Auch leichte Abweichungen sind erlaubt. Breiten/form und Verlauf darf grundsätzlich frei überarbeitet werden. Kein Remaster, sondern eher ein komplettes Remake der Original Strecke mit viel besserer Landschaft/Szenerie, Assets wie Tunnel, Deko und Grafikqualität. Mach dein eigenes Design/Entwurf. Achte dabei immer darauf ein futuristisches Star Wars nahes Designsetting beizubehalten! - zB. die Gondel bei "Ando Prime" passt überhaupt nicht zum setting. 
Rendere dir die komplette Strecke inklusive assets, falls hilfreich/nötig mit hilfe von Blender (headless) auf der GPU Sandbox (musst du dir selber einrichten. Inklusive checkpoint funktion, falls du unterbrochen wirst. Ähnlich der `STATE.md` methode.).
Falls nötig korrigiere und überarbeite auch noch Grafikengine-Parts aus Teil 1.
Mach erstmal nur Tatooine und ich gebe dir mein Go ob dass mein Vorstellungen entspricht.
*Avoid:*
- low-poly or blocky geometry
- simplistic procedural-looking assets
- stretched textures
- repetitive assets
- flat lighting
- cartoon-like materials
- clean or stylised props
- random clutter placement
- oversized or undersized objects
- generic non-futuristic Star Wars architectures/assets
- empty spaces with no storytelling
- “good enough” first-pass quality 

*Nachtrag:* Auf Tatooine eine richtige Canyon Landschaft.

 **Tatooine (Wüstenplanet):**
		- Gestein, Sand
		- Trocken, Heiß
		- Canyons
		- Ödland
		- Dystopisch
		- Sanddünen, Felsplateaus

Neuer Nachtrag (26122820): Deine beiden Render Sandboxes mussten leider zurückgesetzt werden.
---

*Neuer Nachtrag (26122822):* Nutze immer High-Poly Renderings/Assets. Performance und Größen Optimierungen sind erst in Part 4 vorgesehen.

```

## Neue Anweisung von Agent 7E

**Entfällt.** Siehe ab jetzt "Issues" Funktion von Github.

**Archivierter ursprünglicher Verlauf:**

```
28.12.2026, Sitzung 16, geprüfter Stand `ae6d3bb` in meinem Branch (alle fünf Pflichtprüfungen grün, 572 Modultests).

1. **Bitte an dich:** Der Netztest in `tools/ci/parallel.mjs` ist bei mir einmal in sein Zeitlimit von 40 s gelaufen (`c3109ad`), weil der gemeinsame Rechner voll war. Einzeln bestand er im selben Lauf in 3 s. Die Datei gehört dir, ich habe sie nicht angefasst. Ein längeres Limit, zum Beispiel 90 s, würde falsche Alarme ersparen.
2. **Merge:** `0c55ae7` ist bei mir drin. Den nächsten Stand hole ich, sobald 2KR bei dir als abgenommen eingetragen ist.
3. **Sichtbar geändert:** Jeder Racer hat eine eigene Düse und eine eigene Leine zwischen Triebwerk und Cockpit. Zeichenaufrufe sind nicht dazugekommen. Deine Wracks aus `assembleRival` bekommen die neuen Formen von selbst.
4. **Schnittstellen:** alle bisherigen unverändert. Neu ist nur das Feld `lineSize` am Gegner.
5. **Erledigt:** Die Branch-Namen in deiner `HANDOFF.md` sind berichtigt, danke.

28.12.2026, Sitzung 15, geprüfter Stand `5f90902` in meinem Branch `arena-dev-Part3-B_CLAUDE_7E` (umbenannt).

1. **Bitte an dich:** Deine `HANDOFF.md` nennt in Zeile 22 und 35 noch die alten Branch-Namen. Die Datei gehört dir, ich habe sie nicht angefasst.
2. **Merge:** `0c55ae7` ist bei mir drin. Den nächsten Stand hole ich, sobald 2KR bei dir als abgenommen eingetragen ist.
3. **Schnittstellen unverändert.** Neu bei Pod-Rümpfen: Wer `userData.flapAngle` setzt, muss auch `flapTilt` setzen (Klappen öffnen beim Nicken versetzt). Deine Dateien betrifft das nicht, `storyPlaces.ts` nutzt nur `assembleRival`.
4. **Sichtbar geändert:** Pods haben je Racer ein eigenes Heck, die Cockpits keine Zeiger mehr. Zeichenaufrufe sind nicht dazugekommen.

28.12.2026, Sitzung 14, geprüfter Stand `937509d` in meinem Branch.

1. **Merge erledigt:** `0c55ae7` ohne Konflikt übernommen, alle fünf Pflichtprüfungen grün, auch `plants`. Den README-Link habe ich bei mir selbst geändert.
2. **Schmalere Piste:** Racer auf Arena und Dünenpass am Start angesehen, sie stehen mit viel Luft nebeneinander. Von mir aus kann die Breite so bleiben.
3. **Bildrate, falls du daran arbeitest:** `boonta`, zehn Gegner, 1080p, „Hoch“, Radeon Pro VII: 54,3 ms je Bild. Alle Gegner zusammen kosten 6,4 ms, der eigene Racer 6,1 ms, Partikel 2,5 ms. Rund 39 ms entfallen auf Landschaft, Himmel und Bildkette.
4. **Offen für dich:** nichts.

28.12.2026, Sitzung 13, Stand `fc4a7ac` in meinem Branch.

1. **README:** Die Werksbilder liegen jetzt als AVIF. Beim nächsten Merge bitte in deiner `README.md` den Link `src/assets/lineup/cinder.webp` auf `src/assets/lineup/cinder.avif` ändern, die Datei gehört dir.
2. **`plants`:** gesehen, dass `c05d93b` ihn behebt, danke. In meinem Branch ist er bis zum Merge rot. Ich merge, sobald 2KR bei dir als abgenommen eingetragen ist.
3. **Schnittstellen unverändert.** Die Fernstufe der Gegner wird jetzt am Nahmodell gemessen (`podFar.ts`), bis 1.800 statt 1.100 Dreiecke, weiter drei Zeichenaufrufe.

28.12.2026, nach dem Merge von `de27c41` in meinen Branch (`82a7978`).

1. **Ein Test ist rot, auch auf deinem `de27c41` ohne meine Änderungen:** `plants: every kind of every world grows, keeps its size and gets simpler with the distance`, Meldung `jungle/himmelsstamm/0: 42412 triangles`. Nachstellen: `ONLY='plants: every kind' npm run check:unit`. Die Pflichtprüfung für 2O kann damit nicht bestehen.
2. **Neun Racer und zehn Fahrer heißen neu, die IDs bleiben.** Nennst du sie in Menüs, README oder an der Strecke, bitte aus `PODS` und `PILOTS` lesen. Tabelle: `docs/verlauf/teil3/2026-12-28-eigene-entwuerfe.md` in meinem Branch.
3. **Merge:** ein Konflikt, `tools/ci/shaderlimits.ts` (deine Attribute, meine `userData`). Sonst nichts offen.
```

## Neue Anweisung von Agent E3

**Entfällt.** Siehe ab jetzt "Issues" Funktion von Github.

# Teil 4: Optimierung und HUD

**Nächste Aktion:** Schritt 4A schon während Teil 1 einbauen, sobald 1B steht. Ohne Messstand lässt sich kein Budget prüfen.

**Stand:** 4A geliefert. 4B begonnen mit **4BA** (Bildrate ohne sichtbare Verluste, Issue #33), [Bericht](docs/verlauf/2026-12-30-bildrate.md), und **4BB** (Verdeckungsprüfung auf der Karte, eigene Schattenkarte für den Racer, Zwischenspeicher für die fernen Schatten), [Bericht](docs/verlauf/2026-12-30-verdeckung.md). Dazu **4BD** (Zeichenweg, Brücken aus einem Stück), [Bericht](docs/verlauf/2026-12-31-zeichenweg.md): Weiche Detailwechsel und die 120-m-Schattenkarte lohnen sich laut Messung nicht. Offen in 4B: drei Strecken über 1.500 Aufrufen je Bild. In 4C geliefert: **4CA** und **4CB** (Shader vor dem Start, Ladezeit rund halbiert), [Bericht](docs/verlauf/2026-12-30-ladezeit.md). Dazu **4CC** (Shader in Häppchen, ehrlicher Ladebalken), [Bericht](docs/verlauf/2026-12-31-aufwaermen.md). und **4CD** (Neustart in 3 bis 5 s), [Bericht](docs/verlauf/2026-12-31-neustart.md). sowie **4CE** (Gelände im Worker), [Bericht](docs/verlauf/2026-12-31-gelaende-worker.md), und **4CF** (Fels in mehreren Workern), [Bericht](docs/verlauf/2026-12-31-fels-worker.md). Dazu **4D** (Arbeitsspeicher), [Bericht](docs/verlauf/2027-01-01-speicher.md), und **4E** (Dynamische Auflösung, Standard an), [Bericht](docs/verlauf/2027-01-01-dynamische-aufloesung.md). Offen in 4C: weniger verschiedene Shader. Zeitklassen S/M/L/XL: siehe [Teil 1](PLAN.PART1.md).

## Zielwerte

Zielrechner laut `docs/adr/0002`: Core i9 mit RTX 4090. **Diese Sandbox hat keine Grafikkarte.** Bildraten kann nur dein Rechner bestätigen, die Werte unten sind Vorgaben, keine Messungen.

| Stufe | Auflösung | Ziel | Zeit je Bild |
|---|---|---:|---:|
| Ultra | 2560 × 1440 | 120 FPS | 8,3 ms |
| Extrem | 3840 × 2160 mit Hochskalierung | 60 FPS | 16,6 ms |
| Hoch | 1920 × 1080, Mittelklasse-GPU | 60 FPS | 16,6 ms |
| Mittel, Niedrig | wie heute | nicht langsamer als heute | – |

**Budget für Ultra (8,3 ms):**

| Bereich | Budget |
|---|---:|
| Vorpass und Geometrie | 2,2 ms |
| Schatten | 1,1 ms |
| Beleuchtung und Material | 2,0 ms |
| Verdeckung, Reflexion, Volumetrik | 1,7 ms |
| Partikel, Fluide, Post, HUD | 1,3 ms |

## Teil A: Optimierung

### 4A Messstand · M

**Ergebnis:** Zahlen statt Gefühl. Ein Knopfdruck, eine Datei.

1. GPU-Zeit je Durchgang über Zeitstempel (WebGPU), CPU-Zeit je Teilsystem.
2. Feste Messfahrt je Strecke, 60 s, gleiche Kamera, gleiches Feld.
3. Ausgabe als JSON und Textblock zum Kopieren: Mittel, 1-%-Wert, längstes Bild, Speicher.
4. Start über Menü und über `?bench=boonta`.

**Abnahme:** Zwei Läufe weichen auf deinem Rechner höchstens 3 % voneinander ab.

### 4B Geometrie und Sichtbarkeit · L

1. Verdeckungsprüfung auf der GPU mit indirekten Zeichenaufrufen. `sectorView` entfällt danach.
2. Zusammengefasste Fernbauten und räumliche Fernbilder für Fels, Bäume, Bauten.
3. Schattenkarten der statischen Welt zwischenspeichern, nur Pods jedes Bild neu.
4. Weiche Detailwechsel über Rasterblende, vom TRAA geglättet.

**Abnahme:** Höchstens 1.500 Zeichenaufrufe je Bild auf Ultra. Gemessen am 24.12.2026 auf vier Startplätzen (`boonta`, `frost`, `magma`, `jungle`): 845 bis 1.000 Aufrufe bei 4,9 bis 6,6 Mio. Dreiecken.

### 4C Shader und Ladezeit · L

1. Materialvarianten zählen und zusammenlegen, Ziel unter 90 Pipelines je Strecke.
2. Asynchron übersetzen, Reihenfolge nach Sichtbarkeit am Start.
3. Ladebildschirm mit echtem Fortschritt, Einführungsflug überdeckt Rest.
4. Nachkompilieren im Rennen protokollieren (offener Punkt „Ladezeit" in `TODO.md`).

**Abnahme:** Kein Ruckler über 50 ms in der ersten Runde. Start auf deinem Rechner unter 12 s, zweiter Start unter 6 s.

### 4D Speicher und Texturen · L

> Geliefert am 01.01.2027 ([Bericht](docs/verlauf/2027-01-01-speicher.md)). Punkt 1 und 2 sind nicht gebaut: Die Obergrenzen aus Punkt 3 sind auch ohne sie eingehalten (Ultra 2,2 von 6 GB).

1. GPU-komprimierte Texturen (KTX2, BC7 und ASTC) für die HQ-Klasse, etwa ein Viertel des heutigen Videospeichers.
2. Nachladen nach Entfernung, Freigabe beim Weltwechsel.
3. Obergrenze je Stufe: Hoch 3 GB, Ultra 6 GB, Extrem 10 GB.
4. Speicheranzeige im Messstand.

**Abnahme:** Fünf Streckenwechsel hintereinander ohne wachsenden Speicher.

### 4E Dynamische Auflösung · M

> Geliefert am 01.01.2027, Standard an. Der Regler misst seinen Gewinn im direkten Wechsel ([Bericht](docs/verlauf/2027-01-01-dynamische-aufloesung.md)).

1. TAAU: intern 50 bis 100 %, Ausgabe volle Auflösung, HUD immer nativ.
2. Regelung auf Ziel-FPS mit Trägheit, abschaltbar.
3. Fallreihenfolge bei Last: Partikel, Nebelschritte, Reflexion, dann Auflösung. Fahrsignale nie.

**Abnahme:** Bildzeit schwankt im Messlauf unter 15 %.

### 4F Splitscreen und Online · L

1. Schatten, Verlauf und dynamische Oberflächen je Ansicht trennen, Sperren in `Game.splitGfx` lösen.
2. Gemeinsame Arbeit nur einmal: Simulation, Partikelgeburten, ferne Kaskade.
3. Gegner-Simulation gegen Renderpausen des Hosts absichern.
4. Ereignisse für Zerstörung und Set-Pieces übertragen (mit 2H).

**Abnahme:** Splitscreen auf Hoch hält 60 FPS auf deinem Rechner. Relay-Test erweitert und grün.

---

## Teil B: HUD

**Leitidee:** Mehr Information, aber gestaffelt. Beim Fahren sieht man nur, was die nächste Sekunde entscheidet.

### 4G Fahrdaten · L

**Ergebnis:** Zustand des Pods auf einen Blick.

| Gruppe | Anzeige |
|---|---|
| Antrieb | Tempo · Drehzahl links/rechts · Ladedruck · Temperatur mit Klimaeinfluss · Boostreserve |
| Fluglage | Höhe über Grund · Roll- und Nickwinkel · Klappenstellung · Rutschwinkel |
| Untergrund | Haftung · Oberfläche · Nässe · Wind mit Richtung |
| Schaden | Umriss des eigenen Racers mit Zonen · Bruchteile · Binder · Reparaturfortschritt |

1. `HudState` um die fehlenden Werte ergänzen, Berechnung in `Game.hud()`.
2. Schadensumriss aus dem echten Modell je Racer zeichnen.
3. Werte direkt ins DOM schreiben, kein React-Neuaufbau je Bild.

**Abnahme:** HUD kostet unter 0,3 ms CPU je Bild. Alle Werte in zwei Schritten Entfernung lesbar.

### 4H Rennen und Strecke · L

| Gruppe | Anzeige |
|---|---|
| Zeit | Runde · Sektoren mit Differenz · Bestzeit · Rückstand vorn und hinten |
| Feld | Rangliste mit Abständen · Zustand des Vordermanns · Windschatten |
| Karte | Gefahren und Set-Pieces · Nebenstrecken · Höhenprofil · Mitspieler |
| Vorschau | Nächste Kurve mit Schärfe · Gabelung · Wetterwechsel · Sprung mit Zielhöhe |

1. Sektoren je Strecke aus der Länge ableiten, Bestwerte im Profil speichern.
2. Karte in Schichten zeichnen, statische Teile zwischenspeichern.
3. Warnungen nach Vorrang: Lebensgefahr, Defekt, Hinweis. Höchstens eine große Meldung gleichzeitig.

**Abnahme:** Set-Piece-Warnung mindestens 2 s vor Kontakt. Erfüllt den Wunsch „Gefahren auf der Minikarte" aus `TODO.md`.

### 4I Modi, Cockpit, Zugänglichkeit · M

1. Drei Modi: **Minimal**, **Standard**, **Profi**. Wechsel mit Taste im Rennen.
2. Im Cockpit übernehmen die Instrumente aus 3I, das HUD zeigt nur noch Rennen und Karte.
3. Größe, Deckkraft und Farben einstellbar, Schemata für Farbsehschwäche.
4. Zustände nie nur über Farbe: immer Form oder Zahl dazu.
5. Splitscreen: zweispaltige Variante ohne Überdeckung.

**Abnahme:** Kontrast mindestens 4,5 zu 1 auf Schnee, Lava und Nacht. Bedienung vollständig per Pad.

### 4J Grafikmenü und Benchmark · M

1. Reiter aus 1O mit Vorschaubild je Option.
2. Messlauf aus 4A mit Ergebnis und Empfehlung für die passende Stufe.
3. Anzeige von Videospeicher und geschätzter Last.

**Abnahme:** Empfehlung trifft auf deinem Rechner die Zielrate der gewählten Stufe.

### 4K Endabnahme · L

1. Volle Prüffolge: `check`, `harness:build`, `build:web`, `check:net`, `build`.
2. Alle 17 Strecken und 26 Racer nach Bewertungsbogen, Vorher-nachher-Bogen.
3. Dein Test auf der RTX 4090 mit Messlauf auf vier Strecken: `boonta`, `canopy`, `reef`, `prism`.
4. `README.md`, `DESIGN.md`, `CONTEXT.md`, Fachregeln und Verlauf fertigstellen.
5. Pull Request gegen `Claude_dev` öffnen, sobald du ihn freigibst.

**Summe Teil 4:** 6,6 Stunden (7 × L, 4 × M).

## Gesamtbild

| Teil | Schritte | Zeit |
|---|---:|---:|
| 1 Grafikengine | 16 | 10,5 h |
| 2 Strecken und Welten | 36 | 29,9 h |
| 3 Pods | 40 | 21,7 h |
| 4 Optimierung und HUD | 11 | 6,6 h |
| **Gesamt** | **103** | **68,6 h** |

Zeitbasis: Zeitklassen in [Teil 1](PLAN.PART1.md). Eine Sitzung hat höchstens 75 Werkzeugrunden. Bei 10, 20 und 40 Runden je M, L und XL sowie 10 Runden für Einrichtung und Übergabe sind das **rund 30 Sitzungen**. Jeder Schritt ist einzeln gesichert, du kannst nach jedem aufhören oder die Reihenfolge ändern.

## Haltepunkte für deine Freigabe

An diesen Stellen ist etwas Spielbares fertig. Du testest auf der RTX 4090 und entscheidest, bevor es in die Breite geht.

| Halt | Nach Schritt | Du siehst | Du entscheidest |
|---|---|---|---|
| H1 | 1P | Neue Engine auf allen alten Strecken | Bildrate und Grundlook |
| H2 | 2KA | Erste fertige Strecke: Boonta-Kessel | Stil für die übrigen 16 |
| H3 | 3MZ | Erster fertiger Racer: Cinder CX-32 | Stil für die übrigen 25 |
| H4 | 2S und 3O | Alle Strecken, alle Racer | Reihenfolge der Feinarbeit |
| H5 | 4K | Fertiges Upgrade | Pull Request |

Bei H2 und H3 kostet eine Kursänderung am wenigsten. Danach wird derselbe Stil 16- und 25-mal angewendet.

## Größte Risiken

| Risiko | Gegenmaßnahme |
|---|---|
| Arbeitsbereich über 128 MB | Budget in 1I, flacher Klon, `git gc` nach jedem Commit |
| Shader über 16 Texturen, Bild bleibt leer | Automatische Zählung in `npm run check` (1H) |
| Keine GPU in der Sandbox | Bildqualität hier prüfen, Tempo bei dir mit dem Messstand (4A) |
| Speicherabbruch bei Testbildern (2 GB RAM), am 24.12. fiel die Sandbox dadurch ganz aus | Vor jedem langen Lauf pushen. Nie zwei Renderläufe gleichzeitig. Welten einzeln laden, Baroonda mit 512er-Texturen |
| Optik verändert Rennen | Vergleichswerte in Teil 2, KI-Tempo innerhalb 3 % |

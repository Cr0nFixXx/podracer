# Teil 3: Pods, Cockpits, Fahrer, Schaden

**Nächste Aktion:** 3A. Läuft seit 26.12.2026 **parallel zu Teil 2** auf einem eigenen Branch, Grenze und Reihenfolge in [PART3.AGENT.HANDOFF.md](PART3.AGENT.HANDOFF.md), Stand in [STATE.PART3.md](STATE.PART3.md).

**Stand:** Plan fertig, noch nichts umgesetzt. Zeitklassen S/M/L/XL: siehe [Teil 1](PLAN.PART1.md).
**Qualitätsmaßstab:** `reference/pod-demo/`, vor allem die Bilder `02-klappen` und `04-cockpitgondel` in `shots/`.

## Leitplanken

- **Grundform bleibt.** Jeder Racer ist an Umriss, Triebwerkszahl und Farbe sofort wiederzuerkennen.
- **Kollision bleibt.** `tools/ci/pods-shapes.json` ändert sich nicht. Fahrwerte in `PODS` bleiben.
- **IDs und Reihenfolge bleiben.** Gespeicherte Profile und Online-Räume müssen weiter passen.
- **Eigene Formen.** Klappenformen, Teile und Fahrer, die an Filmvorlagen angelehnt sind, bekommen eigene Entwürfe und neutrale Bezeichner im Code.
- **Geometrie ohne Browser.** Bauteile entstehen weiter in Modulen, die die Node-Prüfung laden kann.

**Neue Budgets (Dreiecke):**

| Modell | Heute, Stufe 3 | Neu, Ultra | Neu, Extrem |
|---|---:|---:|---:|
| Spieler | 250.000 | 520.000 (bis 3X: 500.000) | 1.200.000 |
| Gegner nah | 100.000 | 150.000 | 250.000 |
| Gegner mittel (neu) | – | 40.000 | 60.000 |
| Gegner fern | 1.100 | 1.100 | 1.100 |

Zum Vergleich: Der Demo-Racer hat auf Stufe Hoch 2,1 Mio. Dreiecke (gemessen). Niedrig, Mittel und Hoch behalten ihre heutigen Grenzen aus `tools/ci/pods.ts`.

---

# Systeme für alle Racer

### 3A Pod-Schmiede · XL

**Ergebnis:** Ein Baukasten, der Platten, Rohre, Scharniere und Schrauben in Demo-Qualität liefert.

1. `reference/pod-demo/src/engine/geo.ts` als `src/game/forge/` übernehmen: Platten mit Fase, Radius-Ecken, Vertiefungen, Lamellen und Rückseitenrippen.
2. Jede Fläche erhält metrische UVs und Masken für Kante, Vertiefung, Hitze und Werkstoff.
3. `podKit.ts`, `podEngineKit.ts` und `podFoundry.ts` darauf umstellen, Haltepunkte (`HardPoints`) erhalten.
4. Vierte Detailstufe in `assembleHero` und `assembleRival`, neue mittlere Gegnerstufe.
5. `tools/ci/pods.ts` um die neuen Budgets erweitern.

**Abnahme:** Pod-Audit grün, Hüllentest höchstens 2 cm Überstand. Kein `three`-Browsercode in den Node-Bündeln.

### 3B Lack, Metall, Alterung · L

**Ergebnis:** Lack platzt an Kanten, Metall läuft an, Schmutz sammelt sich in Fugen.

1. Shader aus der Demo als neue Basis für `hullMaterial` und die geteilten Gegner-Materialien.
2. Lackierungen (`LIVERY_PATTERNS`), Finish und eigene Farben unverändert wählbar.
3. Zustand sichtbar: Rennstaub, Ruß, Schrammen und Brandspuren wachsen über das Rennen.
4. Weltstaub: `COAT` aus `render/coat.ts` lesen (vorhanden seit 1L). Sandfarbe auf Tatooine, Asche auf Mustafar, Reif auf Ando Prime und Ilum. Bauch zuerst, Regen wäscht ab.
5. Glühen von Düse und Hitzeblechen nach Temperatur in Schwarzkörperfarbe.

**Abnahme:** Gegnerfarbe in Nah- und Fernstufe identisch. Texturen je Material unter 16.

### 3C Klappensystem · XL

**Ergebnis:** Brems- und Lenkklappen sind aus der Verkleidung geschnitten. Geschlossen sieht man nur eine Fuge, offen die Mechanik.

1. Fünf Bauweisen: **Segmentring**, **Schuppenfächer**, **Lamellenfeld**, **Spreizkiemen**, **Schwenkflügel**. Zuordnung je Racer in der Tabelle 3M.
2. Klappe und Rumpf aus derselben Flächenfunktion, damit die Fuge überall gleich breit ist (4 mm).
3. Hydraulik in zwei bis drei Stufen, Scharniere, Rippen auf der Rückseite, Kabel zum Stellmotor.
4. Bewegung über Servo mit Anlauf, Überschwingen und Flattern im Fahrtwind. Innen und außen getrennt beim Lenken, oben und unten versetzt beim Nicken.
5. Fahrwirkung bleibt bei `abDecel` und `turn`. Bei Verlust einer Klappe zieht der Pod wie heute.

**Dateien:** `podFlaps.ts` neu gegliedert, `rotor.ts` (`flapTarget`, `FlapServos`). Formnamen wie `anakin` werden ersetzt.
**Abnahme:** Geschlossene Klappe steht an keiner Stelle mehr als 3 mm über. Öffnung bei jedem Racer aus der Verfolgerkamera erkennbar.

### 3D Triebwerk, Düse, Abgas, Hitze · L

**Ergebnis:** Der Antrieb wirkt gewaltig: Schockdiamanten, flirrende Luft, glühendes Metall.

1. Abgasstrahl als Raymarching mit Turbulenz, Kern, Mantel und Schockzellen. Länge und Farbe je Antriebsart.
2. Düsenblätter einzeln beweglich, Verengung unter Last wie in `nozzleAperture`.
3. Hitzeflimmern hinter jeder Düse räumlich berechnen, nach Tiefe begrenzt (`PostFX.heat` ablösen).
4. Verdichter mit echter Schaufelgeometrie, Bewegungsschleier bei hoher Drehzahl.
5. Binder als verästelte Bögen mit Licht auf Rumpf und Boden, Farbe je Racer.

**Abnahme:** Austritt, Licht und Partikel an derselben Position. Kein Ausbrennen über 0,5 % der Pixel im Verfolger.

### 3E Überlast und Funken · M

**Ergebnis:** Man sieht dem Triebwerk an, dass es gleich aufgibt.

1. Stufen nach `heat`: Flimmern, Glühen, einzelne Funken, Funkenregen, Stichflamme.
2. Funken mit Masse, Abkühlung, Aufprall und Lichtspur, feiner als heute.
3. Quellen je Racer: Lager, Binder, Düsenrand, gerissene Leitung.

**Abnahme:** Jede Stufe allein am Bild erkennbar, ohne HUD.

### 3F Schwebephysik · L

**Ergebnis:** Der Pod lebt: Er zittert, sackt durch, federt nach, bleibt aber steuerbar.

1. Vier Hubpunkte je Triebwerk plus zwei am Cockpit, jeder mit Feder, Dämpfer und Bodeneffekt.
2. Unruhe aus Untergrund, Tempo, Böen und Nachlauf anderer Pods. Grundlage ist `hoverPulse`.
3. Triebwerke bewegen sich getrennt, Cockpit pendelt an den Kabeln nach.
4. Stärke je Fahrwert **Traktion**: schwere Pods ruhig, leichte nervös.
5. Regler „Schwebeunruhe" wirkt nur auf die Darstellung, nicht auf das Rennen.

**Dateien:** `physics.ts` (`stepPod`), `rotor.ts` (`SteerRig`, `DriveRig`).
**Abnahme:** KI-Tempo je Strecke innerhalb 3 %, keine neue Havarie, Splitscreen und Online gleich.

### 3G Schadensmodell · XL

**Ergebnis:** Bleche knautschen, reißen und fallen ab. Triebwerke rauchen, dann brennen sie.

1. Verformungskäfig (`softBody.ts`) feiner: 24 × 24 statt 12 × 12, bleibende Dellen mit Faltenwurf und blankem Metall.
2. Verkleidungsplatten lösen sich einzeln: erst Schrauben, dann flattern, dann Abriss. Darunter liegt echte Technik.
3. Bruchteile an den bekannten Schwellen 50, 35 und 20 % mit neuer Reißkante.
4. Schadensstufen je Bank: Dampf, grauer Rauch, schwarzer Rauch, Flamme, Notlauf mit Aussetzern.
5. Reparatur: Löschschaum, Notklammern, Rauch lässt nach. Verlorene Teile bleiben weg.

**Abnahme:** Regeln aus `podDamage.ts` unverändert (Schwellen, `FX_CAP`, Teilemaske). Prüfungen `damage:` grün.

### 3H Crash und Explosion · L

**Ergebnis:** Ein Ausfall ist ein Ereignis, kein Verschwinden.

1. Ablauf: Kontakt, Riss des Binders, Triebwerk zieht weg, Cockpit überschlägt sich, Aufschlag, Feuer.
2. Trümmer mit Schwerpunkt und Reibung, Schleifspuren und Funken auf Fels und Metall.
3. Explosion aus Lichtblitz, Druckwelle, Feuerball mit Volumen, Splittern und nachhängendem Rauch.
4. Kurze Schadenskamera von höchstens 1,6 s, abschaltbar, online immer ohne Zeitlupe.
5. Wracks bleiben bis Rennende neben der Strecke liegen, ohne Kollision.

**Abnahme:** `RESET_WAIT` und Wiedereinstieg zeitgleich zu heute.

### 3I Cockpits und Armaturen · XL

**Ergebnis:** 26 eigene Arbeitsplätze mit funktionierenden Instrumenten.

1. Gemeinsame Bausteine: Pult, Sitz, Gurte, Hebel, Pedale, Leitungen, Bildschirme, Zeigerinstrumente.
2. Jedes Cockpit zeigt live: Tempo, Drehzahl links und rechts, Temperatur, Ladedruck, Binder, Klappen, Höhe, Schaden.
3. Anzeigeart passt zum Racer: Zeiger, Röhren, Segmentband, Projektion, Kreiselkugel, Runenlicht.
4. Ausfall sichtbar: Zeiger zittern, Glas springt, Funken, Notlicht.
5. Kabinenlicht aus Welt und Warnlampen, Tropfen und Staub auf der Scheibe.

**Dateien:** `podCockpits.ts` in Bausteine und 26 Entwürfe teilen, neu `gauges.ts`. Kameravertrag aus ADR 0003 bleibt.
**Abnahme:** Alle Werte aus dem Cockpit ohne HUD ablesbar. Zeichenkosten höchstens sechs zusätzliche Aufrufe.

### 3J Fahrer · XL

**Ergebnis:** 26 Piloten mit glaubwürdiger Haut, Augen und Ausrüstung.

1. Neun Kopftypen (`PilotHead`) als hochaufgelöste Grundformen, je Pilot eigene Proportion, Hautzeichnung und Narben. Die Völker sind eigene Erfindungen des Spiels und bleiben es.
2. Haut mit Streuung unter der Oberfläche, feuchte Augen, Zähne, Fell oder Schuppen je Volk.
3. Kleidung mit Nähten, Gurten, Schläuchen, spiegelnden Visieren.
4. Verhalten: Atmen, Blick in die Kurve, Zucken bei Treffern, Griff zum Reparaturhebel, Jubel.
5. Porträts für Hangar und Ergebnisliste aus denselben Modellen.

**Abnahme:** Jeder Fahrer am Umriss des Kopfes erkennbar. Fernstufe zeigt Kopf und Farbe korrekt.

### 3K Animationen · M

1. Startablauf: Kabel spannen, Binder zündet, Turbine läuft hoch, Pod hebt ab.
2. Leerlauf mit Spiel in Lagern, Zittern der Leitungen, Dampf.
3. Zieleinlauf: Klappen fahren aus, Pod setzt ab, Fahrer hebt den Arm.
4. Alles über vorhandene Uhren (`RotorClock`), damit Hangar, Replay und Online gleich laufen.

**Abnahme:** Startablauf endet vor dem Countdown, Neustart überspringt ihn.

### 3L Tuning- und Style-Teile · L

**Ergebnis:** Ausbaustufen verändern das Bild deutlich und wirken gebaut, nicht aufgesetzt.

1. Sieben Tuningwerte mit je drei sichtbaren Stufen neu entwerfen, Funktion erkennbar: Kühler, Lader, Stellmotor, Stabilisator, Bremse, Tank, Werkzeug.
2. Vier Plätze mit je zwölf Style-Teilen in Demo-Qualität. Reihenfolge in `styleChoices.ts` bleibt.
3. Anschluss über Flansche und Leitungen am Rumpf, Lack folgt `kit.paint`.
4. Teile brechen und verformen sich wie der Rumpf.

**Abnahme:** Elf kombinierte Sätze je Racer im Audit ohne Überschneidung mit Einlass, Klappe und Düse.

---

# 3M Die 26 Racer

**Ablauf je Racer (Zeitklasse M):**

1. Rumpf und Triebwerke mit der Schmiede neu bauen, Umriss gegen das alte Werksbild legen.
2. Klappen nach Spalte „Klappe" integrieren.
3. Cockpit und Fahrer nach 3I und 3J einsetzen.
4. Bruchteile, Verformung und Fernstufe prüfen.
5. Bewertung aus Verfolger, Front, Cockpit und Hangar, dann neues Werksbild mit `factoryFrame(id)`.

| Schritt | Racer | Bleibt | Wird aufgewertet | Klappe | Instrumente |
|---|---|---|---|---|---|
| 3MA | Aurora XR-7 | Zwei große Turbinen, Dorn | Sichtbarer Kreiselstabilisator, polierter Einlass, Flügelplatten in Schichten | Segmentring am Einlass | Zeiger, Messing |
| 3MB | Gabbro TB-4 | Gespaltenes X, wuchtig | Glühende Kühllamellen im Spalt, Schweißnähte, Haifinne aus Stahl | Spreizkiemen im X-Spalt | Grobe Drehinstrumente |
| 3MC | Sextant S-6 | Sechs kleine Triebwerke | Einzeln federnd, Verteilerrohre mit Dampf, Kabelsalat mit Ordnung | Schuppenfächer je Triebwerk | Sechsfach-Anzeige |
| 3MD | Quartett V-4 | Vier freie Ringe, Kreuzbinder | Ringe aus Segmenten, sichtbare Spulen, Ausleger mit Gelenken | Segmentring | Schwebekugel |
| 3ME | Stiletto N-2 | Nadelschlank | Druckkörper aus Titan, Sonde mit Eisschutz, federnde Canards | Schwenkflügel am Bug | Projektion |
| 3MF | Cicada C-5 | Klein, insektenhaft | Facettierte Schalen, Fühler mit Sensoren, vibrierende Klingen | Schwenkflügel, vierfach | Wabenfeld |
| 3MG | Boreas B-8 | Lange Kühlschleifen | Radiatoren mit Lamellen und Anlassfarben, pulsierende Kühlung | Lamellenfeld im Radiator | Temperaturband |
| 3MH | Ironclad M-4 | Vier Panzertriebwerke | Gegossene Platten, Nietreihen, Beulen, Rußnasen | Spreizkiemen, dick | Kesselmanometer |
| 3MI | Starling F-2 | Elegante Schwinge | Hauchdünne Flügel, Federn aus Verbundstoff | Schuppenfächer wie Gefieder | Feine Linienanzeige |
| 3MJ | Widder W-3 | Rammring vorn | Kerben, Stahl auf Gummi gelagert, Funkenleiste | Segmentring hinter dem Ramm | Stoßanzeige |
| 3MK | Tarn Cyclone | Zwei Riesenrotoren | Echte Rotorblätter mit Verwindung, Schutzringe mit Streben | Lamellenfeld im Ring | Drehzahltrommel |
| 3ML | Lyss Halo-9 | Große Ringflügel | Ringsegmente mit Fugenlicht, Kuppelbogen aus Glas | Segmentring im Flügel | Ringanzeige |
| 3MM | Dorn Manta | Flache Platten, Delta | Schlitzdüsen mit Leitblechen, matte Beschichtung mit Schrammen | Schwenkflügel in der Hinterkante | Künstlicher Horizont |
| 3MN | Quill Voltspire | Vergitterter Reaktor | Plasma hinter Glas, Entladungen an Masten | Spreizkiemen am Käfig | Röhren und Bögen |
| 3MO | Kestrel VX-9 | Sonnenrad-Verdichter | Zweistufige Schaufeln, offene Welle, Heckdiffusor | Schuppenfächer | Doppelzeiger |
| 3MP | Vanta Rift | Geteilte Plasmaklauen | Klauen mit Eigenlicht, Hilfsbogen, schwarze Keramik | Schwenkflügel an den Klauen | Dunkle Projektion |
| 3MQ | CODEX-01 | Offene Verdichter | Einlasskufe, Verdichterstufen, Trimmantenne beweglich | Lamellenfeld | Segmentanzeige |
| 3MR | Vesper K-6 | Sichelflügel | Feldspulen aus Kupfer, Feldbrücke mit Funken | Schwenkflügel, Sichel | Mondphasenrad |
| 3MS | Bastion R-4 | Doppelschächte | Frachtertechnik, Kettenlager, Warnfarbe abgeblättert | Spreizkiemen, seitlich | Schwere Schalter |
| 3MT | GPT-01 | Kryoturbinen | Reif an Leitungen, Kondensat fällt ab, Kupferkühler | Lamellenfeld mit Eisrand | Kältegitter |
| 3MU | Silex V3 | Drei Schienen je Seite | Offene Induktionsschienen, wandernde Feldimpulse | Schwenkflügel, dreifach | Laufband |
| 3MV | Nautil IX | Offene Kolbenbänke | Bewegte Kolben, Kupferrohre, Salzränder | Schuppenfächer als Kiele | Tiefenmesser |
| 3MW | VORTEX-09 | 28 Schaufeln | Ladeluftkühler, Druckleitungen mit Schellen | Segmentring | Ladedruckuhr |
| 3MX | Khepra S6 | Panzerschalen, Hörner | Überlappende Schalen, geschmiedete Hörner | Schuppenfächer der Schalen | Runenlicht |
| 3MY | Helix Q-7 | Offene Feldspulen | Drahtwicklungen, Speicherzelle mit Füllstand | Lamellenfeld zwischen Spulen | Spiralband |
| 3MZ | Cinder CX-32 | Zwei Axialturbinen, 32 Schaufeln | Nächster Verwandter der Demo, Stellzylinder und Heckkühler zeigen die volle Qualität | Segmentring, vierfach | Displays |

**Start mit 3MZ (Cinder).** Er steht der Demo am nächsten und prüft die ganze Kette. Danach A bis Y.

### 3N Hangar und Vorschau · M

1. Hangar mit neuer Pipeline, HDRI-Licht, spiegelndem Boden und Tiefenschärfe.
2. Schadensvorschau, Triebwerktest und Teileauswahl an die neuen Modelle anbinden.
3. 26 Werksbilder neu erzeugen und als AVIF ablegen (Ziel unter 5 MB gesamt, heute 8 MB).

**Abnahme:** Werksbild und Live-Ansicht decken sich. Pad-Bedienung unverändert.

### 3O Abnahme Teil 3 · L

1. `npm run check:pods` ohne Schalter grün, Abweichungen in `pods-baseline.json` begründet.
2. Zehn-Gegner-Rennen auf `boonta` und `reef`, beide Renderer, ohne Konsolenfehler.
3. Crash-Probe je Racer aus drei Richtungen, Aufnahme als Bildfolge.
4. `docs/regeln/pods.md`, `physik-steuerung.md`, ADR zu Budgets und Verlauf aktualisieren.

**Summe Teil 3:** 21,7 Stunden (5 × XL, 6 × L, 29 × M).

## Anforderungen aus dem Auftrag

| Auftrag | Schritt |
|---|---|
| Texturen, Details, Shader | 3B, 3M |
| Geometrie | 3A, 3M |
| Physik und Schaden, Verformung, Teileverlust | 3F, 3G |
| Rauch, Feuer, Funken, Explosion | 3E, 3G, 3H |
| Animationen | 3K |
| Tuning-Teile | 3L |
| Überlastfunken, Hitzeflimmern, Abgasstrahl | 3D, 3E |
| Unruhige Schwebephysik | 3F |
| Klappen als Teil der Karosserie | 3C |
| Cockpits mit funktionierenden Armaturen | 3I |
| Fahrer | 3J |

# Cinder CX-32: Cockpit, Fahrerin, Überlast

26.12.2026, Teil 3, Schritte 3C (Nachbesserung), 3I, 3J und 3E. Musterstück ist der Cinder, die übrigen 25 Racer folgen nach der Freigabe durch den Auftraggeber.

![Cockpit im Rennen, beschädigte linke Seite, Yara Venn, Stichflamme bei Überlast](cinder-cockpit.jpg)

## Was jetzt geht

1. **Instrumente mit Fahrdaten:** Tempo, Runde, Bodenabstand, Ladedruck, je Seite Wellendrehzahl, Klappenstellung und Zustand, dazu Temperatur und Binder. Alle Werte sind ohne HUD ablesbar.
2. **Ausfall ist sichtbar:** Unter 50 % Zustand zittern die Werte dieser Seite, das Bild reißt ab, unter etwa 25 % springt das Glas. HITZE, SCHUB AUS und SCHADEN blinken nur mit Grund.
3. **Neue Fahrerin:** Anzug mit Falten, Gurte, Handschuhe, die den Hebel umgreifen, eigener Helm.
4. **Überlast in Stufen:** einzelne Funken ab 68 % Hitze, Funkenregen ab 88 %, Flammen am Limit und nach der Abschaltung. Funken prallen am Boden ab.
5. **Binderlicht:** Die Plasmabrücke beleuchtet den Lack rund um ihre Koppelstellen, in ihrer Farbe und mit ihrer Leistung (alle Racer mit Binder, nur der eigene).
6. **Tuning „Luftbremse“ am Segmentring:** öffnet zwei, dann vier weitere Felder auf der Innenflanke.

## Zahlen

| Messung | Wert | Grenze |
|---|---:|---:|
| Dreiecke „Hoch“ | 65.750 | 70.000 |
| Dreiecke Ultra, Werk | 384.090 | 500.000 |
| Dreiecke Extrem | 692.952 | 1.200.000 |
| Zeichenaufrufe der Instrumente | 1 | 6 |
| Kleinste Schrift auf einem 1080er-Bild | über 13 Pixel | 13 Pixel |

## Nebenbei behoben

- **Scheibenbeschläge aller Racer (nur Ultra und Extrem):** Scharnierschuhe und Wischer wurden doppelt skaliert und schwebten als dünne Platten in der Wanne. Sie sitzen jetzt am Scheibenrahmen und auf dem Glas.
- **Dunkles Metall aller Racer:** Das Relief war so stark, dass große schwarze Flächen wie Holz aussahen.

## Geprüft

- 3C und 3D: `7ea7ad9`, 3I und 3J: `b85aec4`, jeweils alle fünf Pflichtprüfungen. Das Ergebnis für 3E steht in [STATE.PART3.md](../../../STATE.PART3.md).
- Bildproben: Halle auf WebGPU und WebGL2. Rennen auf `boonta`: Cockpit auf WebGPU und WebGL2, bei Tag und Nacht, dazu der Aurora mit altem Pult.

## Nicht geprüft oder offen

- Bildrate auf der Karte des Auftraggebers, Splitscreen und andere Strecken.
- Überlast nur am Cinder im Bild gesehen. Dass alle 26 Racer Funkenquellen haben, belegt der Modultest.
- Der dunkle Rauch der Überlast ist gegen hellen Himmel schwach.
- In der Prüfhalle steht ein heller Strich vor „LINKS“, „RECHTS“ und „RUNDE“. Im Rennen fehlt er, die Ursache ist unbekannt.
- 3I: Kabinenlicht aus den Warnlampen, Tropfen und Staub auf der Scheibe. 3J: Haut, Augen und Fell der übrigen Kopftypen, Jubel, Porträts.

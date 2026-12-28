# Fernstufe aus dem Nahmodell, eigene Fahrerköpfe, Hallenboden (3M, 3J, 3N)

28.12.2026, Sitzung 13. Vorher: [eigene Entwürfe und Beschriftung](2026-12-28-eigene-entwuerfe.md). Regeln: [Racer](../../regeln/pods.md). Entscheidung: [ADR 0030](../../adr/0030-far-stage-is-measured.md).

## Fernstufe

![Zwölf Racer als Gegner nah und fern in derselben Ansicht](2026-12-28-fernstufe-fahrer-hangar/fernstufe.jpg)

Der Vergleich nah gegen fern zeigte bei zwölf Racern noch den Entwurf von vor dem Remake. Die Fernstufe wird jetzt am fertigen Nahmodell gemessen (`podFar.ts`).

| | vorher | jetzt |
|---|---|---|
| Umriss | Festwerte je Bauart | gemessen, auf 10 bis 30 cm gleich |
| Ringflügel, Schalltrichter, Klauen, Ruderblatt | Drähte, alte Formen oder gar nicht | eigene Körper |
| Fahrer | fehlte | Kopf und Schultern in seinen Farben |
| Dreiecke | 408 bis 1.030 | 1.114 bis 1.646 |
| Zeichenaufrufe | 3 | 3 |

## Fahrer

![Porträts aller 26 Fahrer](2026-12-28-fernstufe-fahrer-hangar/fahrer.jpg)

- **Eigener Umriss je Fahrer:** Linnea mit Zopf und hochgeschobener Brille, Dagan mit abgebrochenem Horn unter einer Stahlkappe, Siva mit Widderhörnern, Ril und Tala mit Fächern, Zenn mit Rückenkamm, Oru mit Sichelkamm, Pico mit Facettenaugen und Fühlern, Grum mit Stahlfinne und Lampen, Iri mit drei Optiken, Eko mit Ringantenne.
- **Porträts** aus denselben Modellen in Hangar und Ergebnisliste statt Farbpunkt und Anfangsbuchstabe.
- **Reparieren:** Die linke Hand verlässt den Schubhebel und pumpt am Seitenpult, der Blick geht mit.
- **Zwei alte Fehler behoben:** Alle offenen Gesichter hatten nur ein Auge. Kopfschwänze stießen durch die Brust.

## Hangar

![Hangar mit Boden, Schatten, Spiegelbild und Porträt](2026-12-28-fernstufe-fahrer-hangar/hangar.jpg)

- Geschliffener Betonboden mit Fugen, abgenutzter Stellplatzmarkierung, echten Schatten und weichem Spiegelbild. Er dreht sich mit dem Racer.
- Werksbilder als AVIF: 7,1 auf 2,4 MB. `dist/index.html` 23,4 statt 28,9 MB.
- **Nicht gebaut:** Tiefenschärfe. Sie würde genau die Teile verwischen, die man im Hangar prüfen will.

## Bildrate

Zwei Stände im selben Rennen auf `boonta` (Zielpunkt in allen vier Läufen gleich), GPU-Maschine, Reihenfolge alt, neu, neu, alt.

| Stand | Bilder/s | Bildzeit im Mittel | längstes Bild |
|---|---|---|---|
| `8dd9fb1` (vor Beschriftung und Fernstufe) | 22,2 und 20,9 | 46,4 ms | 100 ms |
| `fc4a7ac` | 21,6 und 23,6 | 44,3 ms | 83 ms |

Kein messbarer Verlust durch Beschriftung, Fernstufe und Fahrer.

# Texturen in zwei Güteklassen (1I)

25.12.2026, Sitzung 10. [Stand](../../STATE.md) · [Plan](../../PLAN.PART1.md) · [Regeln](../regeln/grafik.md)

## Ergebnis

1. **Basis 1024²** liegt als AVIF im Spiel: 10,7 auf 6,7 MB. Das Werkzeug hebt die Güte je Datei, bis die Abweichung unter 34 dB PSNR liegt.
2. **HQ 2048²** liegt in `public/hq`: 16 Sätze, 8,7 MB (Grenze 12 MB), alle Quellen CC0. Geladen wird sie ab Texturauflösung 2048 und nur vom Webserver.
3. **Fahrbahnbeläge** lesen die HQ-Klasse ebenfalls. Bisher waren alle Fotosätze auf 1024 begrenzt.
4. **Entpacken im Worker:** Texturen der Welt boonta auf der Render-Sandbox in 2,0 statt 3,9 s, ohne den Hauptthread zu blockieren.

## Abnahme

`npm run build && node tools/harness/klassen.mjs`, Texturauflösung 2048:

| Start | Fotosätze | HQ-Bilder | Ergebnis |
|---|---:|---:|---|
| Einzeldatei per Doppelklick, ohne `hq/` | 8 | 0 | bestanden |
| Webserver ohne `hq/` | 8 | 0 | bestanden |
| Webserver mit `hq/` | 12 | 24 | bestanden |

![boonta, oben Basis 1024, unten HQ 2048, Software-Renderer](2026-12-25-texturklassen/basis_hq.jpg)

## Gefundener Fehler

Im ersten Durchlauf lud der Webserver keine HQ-Bilder. Die Anfrage nach `hq/index.json` hatte eine Frist von 4 s, der Geländebau blockierte den Hauptthread aber länger. Danach gewann der Abbruch gegen die schon eingetroffene Antwort. Gezählt wird jetzt nur Zeit, in der der Thread frei war.

## Abweichungen vom Plan

- **Kein 4K:** 16 Sätze in 2K belegen 8,7 von 12 MB. In 4K passten höchstens drei.
- **Himmel und Pod-Karten der Demo nicht übernommen:** Himmel liefert seit 1F `src/assets/sky`. Lack, gebürstetes Metall und Guss kommen mit 3B, wenn ein Material sie liest.
- **HQ nicht in IndexedDB:** 34 MB je Satz gegen rund 0,5 MB als Bild im Browser-Cache.
- **`wash`** ist eine eigene Mischung ohne 2K-Scan. Die HQ-Fassung behält ihre Formen, die Feinzeichnung stammt aus dem Sandscan, aus dem sie gemischt wurde.

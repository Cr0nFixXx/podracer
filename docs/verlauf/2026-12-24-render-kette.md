# Neue Render-Kette, Teil 1: Gerüst und Messstand

24.12.2026 · Branch `01a29e89-9cfb-7664-a29c-b39a8bc8556d_Claude_f8` · Basis `55217dc` (`Claude_proto`) · Schritte 1B, 4A, 1C

## Ergebnis

- **Zwei Ketten.** `gfx.engine` wählt zwischen `classic` und `next`. Der Schalter steht unter Einstellungen → Beleuchtung & Material → „Neue Grafik-Engine“ und wirkt ab dem nächsten Rennen. Standard bleibt `classic`.
- **Three.js r188.** Drei Anpassungen waren nötig: die Spiegelungs-Node der alten Kette liegt als r187-Fassung bei, der Schattenfilter hängt jetzt direkt am Schatten, die Kaskaden behalten ihre alte Überlappung.
- **Messstand.** `?bench=boonta` oder der Knopf „Messlauf (1 Minute)“ in den Einstellungen. Ergebnis als Text und JSON: Bildrate mit 1-%-Wert, CPU je Teilsystem, GPU je Durchgang, Speicher, nachgebaute Pipelines.
- **Vorpass, Bewegungsvektoren, TRAA.** Die neue Kette glättet Kanten über die Zeit und schärft nach der Tonkurve. Kameraschnitte verwerfen den Verlauf.

## Messwerte

| Messung | Wert |
|---|---|
| Alte gegen neue Kette auf r188, `classic`, Startplatz | 97,9 % der Pixel gleich, Rest höchstens 1 von 255 |
| `next` gegen `classic` ohne neue Effekte, Startplatz | höchstens 8 von 255, Mittel 0,11 |
| `classic` auf r187 gegen r188, Startplatz | Himmel und Gelände gleich, Metall im Mittel 1,4 und höchstens 63 von 255 |
| Pipelines nach dem Aufwärmen | `classic` 159, `next` 228 auf WebGPU und 216 auf WebGL2 |
| Zwei Messläufe auf einer Seite | Zielpunkt 0,8 m auseinander nach 200 m |
| Bewegungsvektoren, Kamera in Ruhe | 147.456 von 147.456 Bildpunkten exakt 0 |
| Bewegungsvektoren, Kamera 0,5 m versetzt | 72,2 % der Bildpunkte bewegt, der Rest ist Himmel. Im nächsten Bild wieder 0 |
| Kamerasprung um 40 m | Verlauf einmal verworfen |

## Geprüft

`npm run check` im sauberen Klon je Schritt, Streckenwerte unverändert. `next` auf WebGPU und WebGL2 ohne Konsolen- oder Shadermeldung (Strecke `boonta`, Software-Renderer).

## Offen

- Bei bewegter Kamera meldet mindestens ein Bildpunkt eine unsinnig große Geschwindigkeit (72.333 Bildpunkte). TRAA verwirft solche Punkte. Vor der Bewegungsunschärfe in 1M die Stelle suchen und den Wert begrenzen.
- Metall in `classic` weicht durch das neue Lichtmodell von r188 leicht von der Ausgangslage ab. Pixelgleich ginge nur mit einer Kopie des alten Lichtmodells.

## Nicht geprüft

- Bildraten und die geforderten 3 % Abweichung zwischen zwei Messläufen. Dafür braucht es eine Grafikkarte.
- `next` auf den übrigen 16 Strecken und im Splitscreen.

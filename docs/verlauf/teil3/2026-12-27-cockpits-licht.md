# Cockpits mit Licht und Projektion

27.12.2026, Teil 3, Schritt 3I. Anlass ist die zweite Anmerkung des Auftraggebers: Die Cockpits sehen besser aus, viele wirken aber nicht futuristisch genug.

![Blick vom Sitz aller 26 Racer, Reihenfolge wie im Kader](cockpits-licht-26.jpg)

![Im Rennen: Cinder, Vanta bei Nacht, Manta im Eis, VORTEX auf WebGL2 mit Schaden, Kestrel bei Nacht, Halo im Sturm](cockpits-licht-rennen.jpg)

## Was jetzt anders ist

1. **Projektionen:** Links und rechts vom Blick schweben zwei getönte Glasflächen. Acht Arten zeigen Fahrdaten: Schub und Zustand der Triebwerke, Lage, Tempo, Wellen, Hitze, Kurs, Gelände, Tore. Jeder Racer hat ein eigenes Paar, eine eigene Größe und Farbe. Die mittleren 21 Grad bleiben frei für die Strecke.
2. **Instrumente:** Statt gedruckter Zifferblätter leuchtende Skalen in schwarzem Glas, die Zeiger sind Lichtstriche. Trommelziffern leuchten.
3. **Lichtkanten:** An Blenden, Schirmen, Dosen und Seitenkonsolen läuft eine Linie in der Farbe des Binders. Sie pulst mit dem Schub und wird bei Warnungen rot.
4. **Rahmen und Flächen:** schmale schwarze Rahmen statt Messing, Kupfer und Stahl mit Schrauben. Große Bleche und das braune Leder sind dunkler Verbundstoff. Kupferrohre und Spulen sind glimmendes Titan, Ventilräder sind Lichtringe.
5. **Schaden:** Fällt eine Seite aus, reißt auch die Projektion. Bei Überhitzung färbt sie sich rot.

## Zahlen

| Wert | Ergebnis |
|---|---|
| Dreiecke je Cockpit | auf Ultra 448 bis 15.516 weniger. kein Modell schwerer |
| Zeichenaufrufe | einer mehr, nur in der Cockpitkamera |
| Bildzeit im Cockpit, Cinder, 1920 × 1080, Ultra, Radeon Pro VII | 51,4 ms mit allem, 51,2 ms ohne Projektion, 51,3 ms ohne Projektion und Instrumente (Median, acht Runden im Wechsel): kein messbarer Unterschied |
| Texturen | keine neue |

## Geprüft

- `Instrumente:` und `Projektion:` für alle 26: Ableseabstand, Nahgrenze, freie Mitte, nichts gespiegelt. `cockpit sight` und Pod-Audit grün, Kollisionsformen unverändert.
- Sitzbild aller 26 auf WebGPU. Rennen auf `boonta`, `frost`, `jungle`, `aquilaris` bei Tag, Nacht und Sturm, eines davon auf WebGL2. Keine Shadermeldung.

## Nicht geprüft

- Splitscreen mit den neuen Projektionen und die Bildrate auf der Karte des Auftraggebers.
- Die Freigabe des Auftraggebers steht aus.

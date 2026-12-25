# 2026-12-25: Boden neben der Strecke durchsichtig

Auftrag des Nutzers (Sitzung 6): Bodenfehler mit den neuen Einstellungen beheben. Strecken- und Streckennamen bleiben unverändert.

## Ursache (Code belegt)

- `src/game/render/prepass.ts`, `solidGround`: Die Liste der Bodenmaterialien (`userData.ground`, `fade: 'soft'`) wurde beim ersten Bild einmal gebaut und danach nie aktualisiert.
- Bodenmaterialien entstehen teils lazy (Fahrbahnränder `roadFadeMat`, Wandübergänge `wallBlendMat`), auch nach dem ersten Bild.
- Diese Materialien blieben im Vorpass transparent und fehlten dort in Tiefe und Normalen. Die Kette stützt Ambient Occlusion, Kontaktschatten und Spiegelungen darauf.

## Änderung

- `prepass.ts`: Die Liste wird jedes Bild neu aufgebaut. Der Umschaltzustand wird weiterhin in `finally` zurückgesetzt.

## Verifiziert

- `npx tsc --noEmit -p .`: Exit 0.
- `npm run check`: Exit 0. 17 Strecken bestanden, Relay-Test bestanden.

## Nicht verifiziert

- Sichtprobe im Browser. Die Sandbox rendert nur mit Software. Der Befund ist aus dem Code abgeleitet, nicht aus einem Bildvergleich bestätigt.
- Bildproben in `User_Uploads` zeigen die Landschaft, aber nicht eindeutig den durchsichtigen Boden.

## Offen

- Sichtprobe `game.html?engine=next&fast&aa=none` in der Sandbox, dann Vergleich mit `User_Uploads`.

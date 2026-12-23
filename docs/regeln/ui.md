# Menüs, HUD und Profile

Stand 23.12.2026. [Spielanleitung](../../README.md) · [Gestaltung](../../DESIGN.md) · [frühere Layout- und Geräteproben](../verlauf/archiv/handbuch/regeln/ui.md)

## Layout und Bedienung

- [App.tsx](../../src/App.tsx) verwaltet Bildschirmwechsel, Profil und Lobby. Die gemeinsamen Menübausteine liegen in [src/ui](../../src/ui/). Die normale Entwurfsfläche von `Fit` beginnt bei 1180 × 720; einzelne Ansichten dürfen eigene Mindestmaße angeben. `data-fit-shrunk="1"` ist die Notverkleinerung, kein Layoutziel. Menüs ohne Überlauf, abgeschnittene Titel oder verdeckte Schaltflächen halten.
- Bei Änderungen an der Racer- oder Streckenzahl die vollständigen Listen prüfen: 26 Racer im Hangar, 17 Kurse in der Vorbereitung ohne Filter. Lange Namen, Hochformat, kleine Fenster und Ergebnislisten mit bis zu 14 Startplätzen berücksichtigen. Ergebnisse dürfen nicht durch die Aktionszeile verdeckt werden.
- Eine Instanz von [usePadNav](../../src/ui/usePadNav.tsx) behandelt die Menüs. Echte Buttons, Listen und Regler verwenden. Den sichtbaren Bildschirm mit `data-pad-default`, `data-pad-back` und bei Bedarf `data-pad-start` auszeichnen. Der Fokus darf nicht hinter einen Dialog oder beim Skalieren aus dem sichtbaren Bereich wandern.
- Richtungstasten und linker Stick wechseln den Fokus. In einer Auswahl oder auf einem Regler ändern links/rechts den Wert, LB/RB wechseln die Spalte. Während der Pad-Neubelegung unterdrückt `document.body.dataset.padCapture` die Navigation. Die Belegung im Rennen ist davon unabhängig. `window.__padNav.unreachable()` sollte für den jeweiligen Bildschirm eine leere Liste liefern.

## Hauptmenü und Hangar

Links/rechts im Hauptmenü ändert sofort den aktiven Racer. Im Hangar ist das Betrachten eines anderen Racers von **Diesen Pod fahren** getrennt. Der Umschalter **Spieler 1 / Spieler 2** wählt den Profilausschnitt. Keine Farben, Teile, Werte oder Pad-Einstellungen zwischen den Sitzen teilen.

[PodPreview](../../src/ui/PodPreview.tsx) und [showroom.ts](../../src/game/showroom.ts) zeigen das tatsächliche Modell. Das Werksbild nach ID überbrückt das Laden. Bei einem individuellen Look, Schaden oder einer Detailansicht darf ein altes Werksbild nicht die fertige 3D-Ansicht verdecken. Wenn beide Renderer ausfallen, bleibt die Vorschau als Werksbild kenntlich. Listener, Renderziele und verspätete Starts beim Verlassen der Ansicht aufräumen.

Die Vorschau wird nach montierter Geometrie unterschieden, nicht nach jedem einzelnen Tuning-Klick. Die Grenzen der sichtbaren Stufen liegen bei 2 und 4. Beim Drehen der Ansicht den rechten Stick mit Totzone verwenden. Der linke Stick bleibt für die Menüs frei.

[EngineTest](../../src/ui/EngineTest.tsx) startet nur auf Eingabe. Die Zeitbasis aus dem Ton treibt auch das Bild an. Abbruch, Wechsel von Sitz, Racer oder Schadensvorschau sowie Stummschaltung berücksichtigen. Der Test ändert weder die Racer-Auswahl noch den Zustand im Rennen.

## Rennen und HUD

1. [RaceView](../../src/ui/RaceView.tsx) startet den Einführungsflug beim ersten lokalen Start, nicht beim Neustart oder online. `introFlight.ts` berechnet die Bahn. `Game.beginRace()` muss den Übergang in den Countdown auch bei mehreren gleichzeitigen Eingaben nur einmal auslösen.
2. Neue HUD-Werte vom Spiel über `HudState` und `Game.hud()` an [Hud.tsx](../../src/ui/Hud.tsx) reichen. Eine Anzeige pro lokaler `PlayerView`, mit eigener Karte, Kamerameldung und Schadensanzeige. Die statischen Kartenpfade bei Größenwechsel neu zeichnen, nicht bei jedem Pod-Schritt.
3. Die Seite im Bild kann von der lokalen Motorseite abweichen. Beim Rückblick Zustand und Bruchteillampen gemeinsam abbilden. Die Rennzeit bleibt sichtbar, ihr Titel zeigt „Rückblick“. Die tatsächliche Startkamera und die Belegung aus dem Profil anzeigen, keine fixen Tastennamen in Hinweisen.
4. Den thermischen Boostbalken von der Defektmeldung unterscheiden. Im Defektfall die schwächere Seite und das Reparaturziel anzeigen. Meldungen dürfen weder die Zeit noch den Trefferhinweis verdrängen.
5. `GfxPanels` in Einstellungen und Pause gemeinsam nutzen. Neustartpflichtige Optionen nicht als sofort wirksam darstellen. `KEEP` betrifft den Namen des Presets, nicht die Laufzeitwirkung. [Grafikregeln](grafik.md)

## Mehrspieler

**Splitscreen:** `assignDevices`, `splitReady`, `splitLock` und `viewRects` aus [session.ts](../../src/game/session.ts) verwenden. Ohne Pad fehlt ein Gerät, ohne WebGPU fehlt das zweite Renderziel. Die Sperre im Menü begründen. Die Pad-Belegung gehört dem Spieler, der Geräteindex gilt für das aktuelle Rennen. Bei Trennung den betroffenen Spieler im Pausehinweis benennen. Für den zweiten Sitz eigene Kamera und eigenen Rückblick erhalten.

**Online:** [Online.tsx](../../src/ui/Online.tsx) unterscheidet Verbindung und Gast-Lobby. Der Host verwendet `RaceSetup`. Die Raumkonfiguration kommt vom Host, Grafik, Kamera und Eingaben bleiben lokal. Der Host muss nicht zusätzlich „Bereit“ drücken. Beim Verlassen des Hangars oder der Einstellungen in den bestehenden Raum zurückkehren. Das Pausemenü stoppt die Online-Uhr nicht. Lokales Ergebnis und Online-Lobby haben verschiedene Rücksprungziele.

## Gespeichertes Profil

[settings.ts](../../src/game/settings.ts) liest `podracer-profile-v2`, bei fehlendem v2 den v1-Schlüssel. Geschrieben wird nur v2. Ohne gespeichertes Profil wählt `loadProfile` GPT-01. `defaultProfile()` selbst setzt `PODS[0]`, auch der Ersatz für eine ungültige ID beim Laden von Spieler 1. Das ist nicht dasselbe wie ein Erststart.

Werte aus dem Speicher auf die gültigen Bereiche des Menüs begrenzen. Für jede aktuelle Racer-ID eigene `custom`-Einträge beider Spieler anlegen. Bestehende Auswahl erhalten. Tastatur und Pad über [keymap.ts](../../src/game/keymap.ts) normalisieren. Die neue Aktion darf weder eine vorhandene Belegung verdrängen noch eine bewusst leere Belegung ersetzen. Bestzeiten sind Sekunden je Strecken-ID und werden nur im Einzelrennen fortgeschrieben.
# Pod-Detailüberholung (2026-12-14)

## Auftrag
Alle Podracer deutlich detaillierter, komplexer und mechanischer machen: bessere Texturen und mehr sichtbare Mechanik. Kein neuer Racer, keine Änderung am Fahrverhalten oder an den Kollisionsformen.

## Fertig

### Lack und gemeinsame Haut
- Die prozedurale Haut hat jetzt verschraubte Servicebleche, Gummidichtungen, Klappverschlüsse, Kabelkanäle mit Schellen, Lüftungsgitter, Ölspuren und tiefere Kratzer.
- Der Normalmap-Alphakanal speichert die Tiefe eines abgeplatzten Metallsplitters. Der Shader legt darüber Grundierung und erst darunter nacktes Metall. So entstehen mehrstufige Lackschäden statt einfarbiger Flecken.
- Eine feine Mikro-Normalmap liegt über den großen Blechvertiefungen. Klarlack und Metall bekommen dadurch getrennte, realistischer glänzende Flächen. Öl senkt den Glanz lokal.
- Legierungsmaterialien (Stahl, Chrom, Kupfer, Carbon) lesen dieselben Oberflächenspuren, bleiben aber eigene Werkstoffe.

### Triebwerke – gilt für alle 16 Racer
- Auf Ultra bekommt jedes Triebwerk ein Hilfsgetriebe mit geschraubtem Gehäusedeckel, Öleinfüllstutzen und geflochtener Versorgungsleitung.
- Zwei verschraubte Verstärkungsringe mit auswechselbarem Verschleißstreifen.
- Seitliche, aufklappbare Kühlkassetten mit Jalousieblechen, zwei Scharnierstiften und Sicherungslicht.
- Unter dem Rumpf sitzt ein geschützter Radiatorstapel mit sechs Kühlrippen und Ablassschraube.
- Ein Hydraulikblock mit Druckleitung, Sensormast und verkleidetem Kabelstrang ergänzt die Mechanik.
- Alle Teile hängen an den vorhandenen Hardpoints und funktionieren dadurch auch bei Ringflügeln, offenen Rotoren, Platten- und Gittertriebwerken.

### Cockpit und Pilot
- Renngurte mit fünf Befestigungspunkten, verriegeltem Zentralverschluss und Kontrollleuchte.
- Sitzschienen, Seitenwangen, Schraubbefestigungen und separate Kopfstützenpolster.
- Im Armaturenbrett: zwei gerasterte Drehwähler, ein mechanisches Trimmrad, Schrauben und zwei Schutzbügel.
- Die Kanzel sitzt auf Scharnierbeschlägen und bekommt einen Wischerspindel-Ansatz.
- Der Pilot trägt auf Ultra ein Brusttelemetriepaket, Schultergurte und einen Sauerstoffschlauch. Das ist in der Cockpitansicht sichtbar.

## Prüfungen
- `npm run check`: grün. Alle 276 Unit-Prüfungen, der Pod-Audit und die Simulation aller 17 Strecken laufen durch; der Online-Check ebenfalls.
- `npm run build` (`dist/index.html`) und `npm run build:web` (`build/`) laufen erfolgreich durch.
- Testrenders im Pod-Harness für Aurora XR-7, Kestrel VX-9 und Vanta Rift in WebGL 2: Detailteile, Gurte, Hemd und Kanzel sind sichtbar. Keine Konsolenfehler.
- Kollisionshüllen und Kollisionskreise bleiben unverändert. Die größere Geometrie liegt innerhalb der bisherigen Toleranzen; nur die Sollzahlen für die Darstellung wurden neu vermessen.
- Neuer Maximalwert eines Spieler-Pods: 100.462 Dreiecke bei höchster Stufe, innerhalb des Budgets von 250.000.

## Nicht geprüft
- Bildrate auf echter Grafikhardware. In der Sandbox rendert nur SwiftShader.
- Sichtprüfung der vollständigen Detailstufe für alle 16 Racer von Hand.

## Git
- Gearbeitet und committet auf `01a26d08-a564-72f3-a320-684e2acacc5c`. Kein Push.

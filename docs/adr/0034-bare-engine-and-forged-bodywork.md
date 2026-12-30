# 0034: Nackter Unterbau, geschmiedete Karosserie darum

Stand: 30.12.2026, Schritt 3ZJ, [Issue 32](https://github.com/Cr0nFixXx/podracer/issues/32)

## Ausgangslage

Der Auftraggeber will Pods, die von innen nackt gebaut sind und eine Karosserie aus echten Teilen tragen. Die Bleche sollen beim Crash verkratzen, verbeulen und abfliegen. Bisher rissen je Pod nur drei feste Teilegruppen ab, und darunter lag oft nichts.

## Entscheidung

1. **Der Unterbau ist ohne ein einziges Blech fertig.** `*_kern` und `*_technik` (Blender) ergeben eine vollständige Maschine vom Einlauf bis zur Düse.
2. **Jedes Blech ist ein eigenes Teil** mit Dicke, umgekantetem Rand und Nieten, sieben bis neun je Triebwerk (`karosserie.py`, `Bau.sheet`).
3. **Ein Blech hängt am Käfig unter ihm** (`softBody.ts`). Gibt der um mehr als 20 % seiner größten Tiefe nach, reißt es ab (`podShell.ts`). Auf einer angeschlagenen Seite halten die Schrauben weniger.
4. **Bleche sind keine Bruchteile des Schadensmodells.** Ihr Verlust kostet nichts und wird nicht gemeldet. Fahrwerte, Kollisionsformen und Online-Rennen bleiben unberührt.

## Verworfen

- **Mehr Bruchteile im Schadensmodell:** Sie sind Teil der Netznachrichten und der Fahrwerte. Zwanzig zusätzliche je Pod hätten beides geändert.
- **Zufällig abfliegende Bleche:** Der Spieler sieht, wo er getroffen wurde. Dort muss das Blech gehen.
- **Eigene Zeichenaufrufe je Blech:** Der Prozessor ist der Engpass. Die Bleche liegen in den vorhandenen Netzen, verlorene werden aus der Indexliste geschnitten. Die Zahl der Aufrufe bleibt bei 55 bis 61.

## Folgen

- Neue Pods entstehen nur noch so. Die acht Racer aus Block A und den Mustern haben noch feste Hüllen.
- Aufschriften nennen ihr Blech (`Plate.on`) und verschwinden mit ihm.
- „Abgenommen“ im Hangar entfernt an diesen Pods die Bleche wirklich.

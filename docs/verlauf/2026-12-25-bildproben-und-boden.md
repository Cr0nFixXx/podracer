# Bildproben und Boden neben der Strecke

25.12.2026, Sitzung 6. [Stand](../../STATE.md) · [Regeln für Prüfungen](../regeln/tests.md)

## Ergebnis

1. **Die GPU-Proben vom 24.12. zeigen die alte Kette.** Dem Befehl in der STATE.md fehlte `engine=next`. Beleg: gleiche Messwerte wie die Ausgangslage, SMAA statt TRAA in der Pipelineliste. Sie gelten als Ausgangslage auf einer echten Grafikkarte.
2. **Das Vergleichswerkzeug nimmt jetzt immer die neue Kette auf** und meldet einen Fehler, wenn keine TRAA-Pipeline läuft.
3. **Ein Fehler im Pausenmenü ist behoben.** Der Schalter „Neue Grafik-Engine“ wirkte beim nächsten geänderten Regler mitten im Rennen. Die neue Kette lief dann auf einer Welt ohne Foto-Himmel und ohne Schattenkästen.
4. **Der durchsichtige Boden ist nicht nachgestellt.** Ursache offen, siehe unten.

## Durchsichtiger Boden: was geprüft ist

| Vermutung | Prüfung | Ergebnis |
|---|---|---|
| Geländematerial über 16 Texturen, wird nicht gezeichnet | Trockenlauf, Ultra, Nacht, Regen, Farbstreuung, sieben Welten | Höchstens 14, scheidet aus |
| Bodenteile fehlen in einem Durchgang | Trockenlauf, Ultra: boonta 41, malastare 15, oovo 15 Kamerapunkte | Beide Durchgänge gleich, scheidet dort aus |
| Loch im Gelände, durch das der helle Foto-Himmel scheint | boonta, 9 Blicke und der Startplatz gegen magentafarbenen Himmel | Kein Loch, auch nicht in der fast weißen Fläche neben der Startgeraden. Weitere Strecken offen |
| Zeitliche Glättung verschmiert bei Fahrt | boonta, 16 m Fahrt, reduzierte Einstellungen | Boden dicht. Renntempo offen |
| Randstreifen zählt im Vorpass ab 1,2 % Deckkraft als Boden | Schwelle 0,5 im laufenden Spiel verglichen | Unterschied im Mittel 0,7 von 255, erklärt es nicht |
| Kette mitten im Rennen gewechselt | Im laufenden Spiel nachgestellt | Fehler bestätigt und behoben, Boden war im Testbild trotzdem dicht |

Alle Bilder stammen vom Software-Renderer. Ein Fehler, der nur auf der RTX 4090 unter Windows auftritt, ist hier nicht sichtbar.

![Startplatz boonta mit neuer Kette, Profil Hoch, Software-Renderer](2026-12-25-bildproben/boonta_start_neue_kette.jpg)

## Neues Werkzeug

`tools/harness/live.mjs` hält die Prüfseite offen. Laden dauert einmal 2 bis 9 min, danach je Bild 10 bis 170 s. Der Trockenlauf (`dry`) schreibt alle Shader, übersetzt aber keinen: 25 bis 38 s je Strecke auf Ultra.

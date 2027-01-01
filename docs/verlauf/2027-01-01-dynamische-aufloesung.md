# Dynamische Auflösung

01.01.2027, Schritt 4E, Sitzungen 68 und 69 (Agent 9D). [Stand](../../STATE.md) · Plan: [Teil 4](../../PLAN.PART4.md)

## Was es tut

Schafft die Grafikkarte die gewünschte Bildrate nicht, gibt das Bild schrittweise nach und kommt zurück, sobald Luft ist. Reihenfolge wie im Plan: **Partikel, Nebelschritte, Spiegelungen, erst dann die innere Auflösung** (100 bis 50 %). HUD, Lampen und Schilder bleiben unberührt.

Einstellungen unter „Bild“: „Dynamische Auflösung“ (**Standard an** seit Sitzung 69, siehe „Der Beweis“) und „Ziel-Bildrate“ (30 bis 144, Standard 60). Rechnet das Spiel kleiner, steht der Wert neben der FPS-Anzeige. Im Splitscreen und im Messlauf ist sie aus.

## Wie

1. **Regler** ([dynRes.ts](../../src/game/render/dynRes.ts)): Er misst, wie lange die Karte nach dem Prozessor noch arbeitet. Ist sie schon fertig, bremst der Prozessor, und eine kleinere Auflösung würde das Bild nur unscharf machen. Dann ändert er nichts. Dazu muss sich jede kleinere Auflösung **im direkten Wechsel beweisen**, siehe „Der Beweis“.
2. **Hochrechnen mit TAAU** aus Three.js r188. Alle Durchgänge davor fragen den Renderer nach ihrer Größe (`getDrawingBufferSize`) und bekommen bis zum Hochrechnen den kleineren Wert. Deshalb skalieren Verdeckung, Spiegelung, Nebel und Hauptbild gemeinsam.
3. **Bei 100 % läuft weiter TRAA.** TAAU zeichnet feine Linien dort etwas punktiger. Beide sind fertig gebaut, gerechnet wird nur die aktive, der Wechsel baut keinen Shader.

## Gemessen

GPU-Sandbox (Radeon Pro VII), Ultra, 1920 x 1080, vier Zustände im Wechsel, je 50 Bilder, Median. Neben dem Lauf lief andere Arbeit auf der Maschine, die Verhältnisse zählen, nicht die Werte selbst.

| Strecke | 100 % | Nebel und Spiegelung bei 60 % | 75 % | 50 % | davon Prozessor |
|---|---:|---:|---:|---:|---:|
| Boonta-Kessel | 73,8 ms | 70,2 | 56,6 | **43,2** | 19 |
| Heulerschlucht-Sprint | 165,0 ms | 160,0 | 135,7 | **117,7** | 22 |
| Dschungelfluss-Sprint | 146,4 ms | 149,7 | 137,1 | **118,0** | 25 |

**Im fertigen Spiel** (`dist/`, Boonta-Kessel, Hoch, 1920 x 1080, Ziel 30 Bilder je Sekunde, Mittel der letzten 15 s eines Flugs von 40 s), zwei Durchgänge:

| Durchgang | ohne | mit | Streuung mit |
|---|---:|---:|---:|
| 1 (`605c88e`) | 86,9 ms | 34,5 ms | 13 % |
| 2 (`31486cc`) | 42,2 ms | 38,7 ms | **25 %** |

Der erste Durchgang ist **nicht belastbar**: Die Läufe lagen nacheinander, und andere Arbeit belegte die Karte verschieden stark. Verlässlich ist nur die Messung im Wechsel darüber. Die Abnahme aus dem Plan (Streuung unter 15 %) ist damit nicht erfüllt, 4E bleibt offen.

**Bild:** bei 100 % im Ausschnitt nicht von der alten Kette zu unterscheiden. Bei 75 % weicher, feine Risse im Eis verschwinden teilweise. Bei 50 % in voller Fahrt sichtbare Stufen an Kanten.

## Beim Bauen gefunden

Die erste Weiche zwischen beiden Glättungen ergab ein leeres Bild, ohne Meldung der Karte. Aufgefallen ist es nur am Bildvergleich (alle Stufen exakt 7,58 dB). Jetzt wählt der Shader selbst.

Die erste Fassung des Reglers (`605c88e`) fiel in der Gegenprobe durch: In einem Fenster von 640 x 360 ging sie auf 50 %, ohne etwas zu gewinnen (34,6 gegen 48,8 ms). Auf einer ausgelasteten Maschine scheint jede Karte nachzuhängen. Daraus entstand der Beweis.

Auch mit einem Beweis „vorher gegen nachher“ (`31486cc`) blieb sie in derselben Gegenprobe bei 50 % und gewann nur 12 %. Nach dem Start sinkt die Last von selbst, und der Regler hielt das für seinen Erfolg. Deshalb war sie bis Sitzung 69 ausgeschaltet.

## Der Beweis (Sitzung 69)

Der Regler wechselt fünfmal: klein, scharf, klein, scharf, klein, je 0,55 s. Jedes scharfe Fenster zählt nur gegen seine beiden Nachbarn, eine Last, die dabei sinkt, trifft alle drei gleich. Ist der Unterschied kleiner als das Doppelte seines Messfehlers, misst er weiter, höchstens elf Fenster lang. Im Zweifel bleibt das Bild scharf.

- **Was es bringen muss:** mindestens ein Drittel dessen, was die Bildpunkte allein ausmachen, und mindestens 10 %.
- **Keine Größe ohne Beweis:** Der erste Schritt geht gleich auf 80 %, kleinere Stufen müssen sich erneut beweisen. Misslingt es, geht es auf die letzte bewiesene Stufe zurück. Der nächste Versuch kommt nach 45 s, danach jedes Mal später.

| 400 Zufallsläufe je Fall, Bildzeit schwankt um bis zu 20 % | Falsch entschieden |
|---|---:|
| Halbe Auflösung spart nur ein Achtel, Last sinkt von selbst (die Gegenprobe) | **0** |
| Halbe Auflösung spart nichts | **0** |
| Karte am Limit, Hilfe lohnt sich | 5 |

Der alte Regler blieb im ersten Fall bis zu 100 % der Zeit unscharf.

**Abnahme im fertigen Spiel** (Boonta-Kessel, Hoch, Ziel 30 Bilder je Sekunde, 60 s Flug, Mittel der letzten 15 s, nichts daneben):

| Fenster | ohne | mit | Auflösung | Streuung mit |
|---|---:|---:|---|---:|
| 640 x 360 | 22,1 ms | 22,4 ms | durchgehend 100 % | 18 % (ohne: 19 %) |
| 1920 x 1080 | 38,8 ms | 33,5 ms | meist 100 %, kurze Proben bei 80 % | **12 %** |
| 2560 x 1440, Zwischenstand | 63,3 ms | 38,4 ms | erst nach 50 s 60 bis 80 % | 22 % |
| 2560 x 1440, fertig | – | 38,7 ms | nach rund 15 s 80 % | **14 %** |

Die ersten beiden Zeilen stammen vom Zwischenstand. Danach kam nur eine Änderung: Jedes Fenster lässt vier statt zwei Bilder aus und zählt mindestens acht. Dass die erste Probe bei 1440p zuvor durchfiel, erklärt das nicht sicher. In der Simulation macht es keinen Unterschied, im echten Lauf schwankte die Last kurz nach dem Start zwischen 32 und 46 ms.

Jede Entscheidung steht als Zeile `[dynRes]` in der Konsole, mit den Zeiten aller Fenster.

## Offen

1. Auf der RTX 4090 des Auftraggebers nicht gemessen. Wer seine Grafikeinstellungen seit dem 01.01.2027 gespeichert hat, behält „aus“ und schaltet selbst ein.
2. Laubwald: Auf dem Dschungelfluss-Sprint bringen 50 % nur 19 %, weil dort die Zahl der Dreiecke zählt.
3. Während der Regler misst, wechselt die Schärfe für rund 3 s sichtbar hin und her, höchstens alle 45 s.

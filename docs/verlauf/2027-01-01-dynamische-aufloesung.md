# Dynamische Auflösung

01.01.2027, Schritt 4E, Sitzung 68 (Agent 9D). [Stand](../../STATE.md) · Plan: [Teil 4](../../PLAN.PART4.md)

## Was es tut

Schafft die Grafikkarte die gewünschte Bildrate nicht, gibt das Bild schrittweise nach und kommt zurück, sobald Luft ist. Reihenfolge wie im Plan: **Partikel, Nebelschritte, Spiegelungen, erst dann die innere Auflösung** (100 bis 50 %). HUD, Lampen und Schilder bleiben unberührt.

Einstellungen unter „Bild“: „Dynamische Auflösung“ (**Standard aus**, siehe unten) und „Ziel-Bildrate“ (30 bis 144, Standard 60). Rechnet das Spiel kleiner, steht der Wert neben der FPS-Anzeige. Im Splitscreen und im Messlauf ist sie aus.

## Wie

1. **Regler** ([dynRes.ts](../../src/game/render/dynRes.ts)): Er misst, wie lange die Karte nach dem Prozessor noch arbeitet. Ist sie schon fertig, bremst der Prozessor, und eine kleinere Auflösung würde das Bild nur unscharf machen. Dann ändert er nichts. Dazu muss sich die kleinere Auflösung **beweisen**: Spart sie 1,2 s nach dem Schritt nicht mindestens ein Viertel dessen, was die Bildpunkte allein ausmachen, ist das Bild sofort wieder scharf. Der nächste Versuch kommt nach 45 s, danach jedes Mal später.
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

**Warum sie ausgeschaltet ist:** Auch mit Beweis (`31486cc`) blieb sie in derselben Gegenprobe bei 50 % und gewann nur 12 % (37,8 → 33,4 ms). Nach dem Start sinkt die Last von selbst, und der Regler hält das für seinen Erfolg. Für halbe Auflösung ist das ein schlechter Tausch. Wer weiß, dass seine Karte bremst, schaltet sie ein und gewinnt deutlich.

## Offen

1. **Beweis im direkten Wechsel:** kurz klein, kurz voll, wieder klein messen, statt vorher gegen nachher. Erst wenn die Gegenprobe im kleinen Fenster damit bei 100 % bleibt, kann die Einstellung Standard werden. Auf der RTX 4090 des Auftraggebers nicht gemessen.
2. Laubwald: Auf dem Dschungelfluss-Sprint bringen 50 % nur 19 %, weil dort die Zahl der Dreiecke zählt.
3. 4D (Speicher und Texturen) ist nicht begonnen.

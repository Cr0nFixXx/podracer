# Wüstenstrecken: Nachtrag 26122822

28.12.2026, Schritte 2KZ bis 2KZC, Sitzung 40 (Agent 9D). [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · [Vorheriger Nachtrag](2026-12-28-wueste-nachtrag.md)

**Das Go des Auftraggebers steht aus.**

![Links vorher (5c9a684), rechts nachher: Häuserzeile, Schottentor, Unterführung, Wandende](2026-12-28-wueste-nachtrag-2/vorher_nachher.jpg)

## Ergebnis

| Wunsch | Ursache | Umsetzung |
|---|---|---|
| Berge stehen nicht ganz auf dem Boden | Die Prüfung der Standfläche galt nur für das Thema `desert`. Der Dünenpass heißt `mesa`: 32 von 131 Tafelbergen hingen in der Luft, bis 129 m. Bei Bauten wurden nur fünf Punkte geprüft, sie ragten bis 68 m über Schluchtkanten | Jeder Berg, Turm, Felsen und Bau wird mit dem ganzen Fuß geprüft. Bauten rücken auf tragenden Boden oder bekommen ihr Fundament in den Hang (`settleLand`) |
| Boonta-Kessel: Geometrie quer über der Strecke nach dem Plateau | Zwei Dinge an derselben Stelle: Rumpfplatten der einmündenden Brücke lagen bei 53 % auf der Hauptstrecke, bis 2,4 m hoch. Bei 52 % steht das Schottentor, dessen Kachelmuster wie ein Bildfehler aussah | Bauteile in einer Fahrbahn werden ausgeschnitten, Gelände wird darunter gedrückt (`offRoad.ts`), auf allen Wegen aller drei Strecken. Das Tor ist neu gebaut |
| Häuschenreihen halb fertig | Kulissen von 6 m Tiefe: offene Bögen, schwarze Platten als Türen, keine Rückseite, stumpfe Enden | Neuer Entwurf „Stufenzeile“, 21 m tief und rundum gebaut, mit Kopfenden, Treppengassen, zweiter Reihe und angewehtem Sand |
| Immer High-Poly | | Neue Teile mit 34.000 bis 59.000 Dreiecken je Stück, ohne Ausdünnung |

## Stufenzeile (Arena)

Eigener Entwurf statt der üblichen Kuppelhäuser: Stampflehm in sichtbaren Lagen, hoher Steinsockel, schräge Strebepfeiler, Läden mit Lattenwerk, Terrassen, Tonnendächer aus Kupfer und Grünspan, schräge Windhauben, Gestelle, die nachts Wasser aus der Luft holen. Vier Teile (`zeile_a`, `zeile_b`, `zeile_c` mit Treppengasse, `kopf` mit Zisterne) und zwei Hofhäuser, die `block_a` und `block_b` ersetzen. Modell: `tools/blender/tatooine.py`. Der Sand hinter den Zeilen liegt im Material des Geländes (`townGround.ts`).

## Schottentore und Schwenkschranke

| Strecke | Bauart |
|---|---|
| Boonta-Kessel | Panzerplatten des Frachters zwischen Eisenrippen, zwei schräge Böcke |
| Arena | Bronzelamellen zwischen Türmen aus Stampflehm, dazu die Schwenkschranke bei 96 % |
| Dünenpass | aufrechte Sturmlamellen zwischen gestapelten Felsblöcken |

Lage und Zeiten der Schotten sind unverändert. Die Verkleidung der übrigen Wüstenbauten hat größere Felder und ruhigere Töne.

## Gelände

| Mangel im Bild | Ursache | Lösung |
|---|---|---|
| Band aus Fels über dem Sand, Kanten auf Wänden | Der Rand der Piste lag bis 35 m weit auf dem Land und kletterte an Schluchtwänden 30 m hoch | Er endet, wo eine Wand beginnt oder das Land abbricht (`landRim.ts`) |
| Glatte Quader | Hülle der Unterführungen aus wenigen langen Dreiecken | Felstisch in Schichten, im Material des Geländes (`underRock.ts`) |
| Wandstücke wie ausgeschnitten | Wandenden sanken vor hohem Land ab | Sie behalten ihre Höhe und laufen ins Land |
| Splitter in der Wand der Arena | Neben einer Brücke wurde jeder Punkt einzeln unter die Fahrbahn gedrückt | Die Schichten brechen dort als Sattel ab |

## Zwei Messungen an der fertigen Szene

Der alte Test maß nur Wände und Ränder und meldete null. Beide neuen lesen die Szene so, wie sie gezeichnet wird, und liegen in `tools/harness/`:

- `schweb.js`: Wie viel vom Fuß jedes Felsens und Baus hängt über dem Land?
- `frei.js`: Steht etwas in einer Fahrbahn, 0,9 bis 6 m hoch, auf irgendeinem Weg?

`frei.js` fand nebenbei einen Felsvorhang vor den Tunneleinfahrten, den der Umbau selbst erzeugt hatte. Kein Modultest hatte ihn gemeldet.

## Geprüft und nicht geprüft

- **Grün, CPU-Sandbox:** `gates.sh` auf `08187e6`: 513 Modultests, alle Strecken, beide Bauten, Netztest. Davor auf `8fad73a` alles grün bis auf den Netztest im Parallellauf (Zeitgrenze unter Last, einzeln bestanden).
- **Neuer Test `desert lanes`:** Brücken und Ränder lassen jede Fahrbahn frei. Der ältere Test nahm 150 m um jede Mündung aus, dort lagen die Platten.
- **Gesehen, GPU-Sandbox:** 40 Blicke je Strecke, dazu Mündungen, Einfahrten, Tore, Quartier bei Tag und Nacht. Danach kamen nur noch die Stirn der Felsdecke und der Test dazu, die Stirn ist einzeln angesehen.
- **Nicht gemessen:** Bildzeit und Ladezeit. Optimierung ist laut Auftraggeber erst in Teil 4 dran.
- **Offen:** Sättel neben Brücken sind von oben gesehen noch glatte Schrägen.

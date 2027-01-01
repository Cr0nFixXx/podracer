# Aufgabenstand der Sitzungen 74 bis 78

Am 1. Januar 2027 aus der [STATE.md](../../../STATE.md) hierher verschoben, neueste zuerst.

Sitzung 78. Die Arbeit der unterbrochenen Sitzung 77 lag nur in `/root/w76` auf beiden Render-Sandboxes (gleich auf beiden) und ist gesichert: Eiswände mit durchlaufenden Klüften und zwei Scharen schräger Bruchflächen, Ansicht `landschaft` der Prüfseite über der Straße statt im Fels. Auf der GPU-Sandbox liegt dazu die Bilderserie für **2S**: 17 Strecken, je vier Ansichten (`/root/e77/s`, Bogen `/root/e77/abnahme.jpg`).

Sitzung 77, dritter Teil: **Späte Shader (Issue #56), drei Ursachen, alle behoben** (`crystal` 13 auf 0, `prism` 7 auf 0, `reef` 0). (1) Torflügel, Rotoren und Rollsteine laufen nach der Rennuhr. Beim Laden stand sie, die Teile galten als ruhend, kamen in eine Herde und verließen sie mitten im Rennen: neue Shader, 150 bis 230 ms Stillstand. Ihre Uhr läuft jetzt beim Laden probeweise (`gatherHerds`). (2) Der Warmlauf übersetzte nur, was die Kamera am Start sah. `showEveryKind` zeigt ihm je Materialart einen Vertreter. (3) Alle Gegner teilen ein Material, aber die gestapelten Triebwerke des Quadra Lumber tragen eigene Steuerdaten und bekamen in Sekunde 4 neun eigene Shader. Der Warmlauf zeigt jetzt jeden Gegner ganz. **Kristallwelt:** Eiswände brechen in schrägen Türmen statt in Mauerzinnen (`cliffFace.ts`, `cuts.ts`), das Schiebetor ist eine Expeditionsschleuse mit Fischgrät-Rippen statt orangem Kachelstoff (`buildings/pieces.ts`). **#63:** sieben WebGL2-Prüfskripte (`p*.mjs`) gelöscht.

Sitzung 77, zweiter Teil: **Issue #65 übernommen.** Der Host des Auftraggebers nimmt vom ganzen Bau nur rund 119 MiB. Die Bausätze werden beim Bau verlustfrei gepackt (sieben Dateien von Agent 7E, `kits.ts` von Hand zusammengeführt, weil seine Fassung die Kristallwelt noch nicht kannte). Eigener Test für jeden Bausatz bis 12 MB.

Sitzung 77. Die Arbeit der unterbrochenen Sitzung 76 lag nur in `/root/w76` auf beiden Render-Sandboxes (gleich auf beiden) und ist gesichert: größere Hallentore der Kristallwelt, hellere Eisfugen, neu gebackener Bausatz `ilum.json`, Merkzettel zu Seitenfenstern in Höhlen (Issue #48). Gearbeitet wird in `/root/w76` auf beiden Render-Sandboxes.

Sitzung 76. Die Arbeit der unterbrochenen Sitzung 75 lag nur auf den Render-Sandboxes (`/root/w74`, `/root/w72`, `/root/chk75`, alle gleich) und ist gesichert (`bdaf8c1`): Bausatz der Kristallwelt (`tools/blender/stille.py`, `ilum.json`), Verteilung `courses/ilum.ts`, Wände und Eiskappe beider Strecken. Zwei Tests waren rot, weil zwei Lagersysteme um denselben Boden stritten. Die alten Kristallsucher mit den glatten weißen Spitzen sind entfernt. Gearbeitet wird in `/root/w76` auf beiden Render-Sandboxes.

Sitzung 75. Keine ungesicherte Arbeit auf den Render-Sandboxes gefunden (`/root/w74` gleich `2dea83e`). Der Prüflauf von `2dea83e` war rot: Seit dem Umbau der Kristallwelt wuchs der „Glasstrauch“ nirgends mehr, stand aber noch im Katalog. Entfernt.

Sitzung 74. Die Arbeit der unterbrochenen Sitzung 73 an **2R (Kristallwelt)** lag nur in `/root/w72` auf beiden Render-Sandboxes (gleich auf beiden) und ist gesichert, noch ohne Bildprobe. Neue Nachrichten des Auftraggebers: #46 (ganz auf WebGPU setzen, die anderen Agenten anleiten), #48 (halbe Berggeometrien). #56 ist wieder offen (26 Pipelines ohne Namen).


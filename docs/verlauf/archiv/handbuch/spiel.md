> **Archiv vom 23.12.2026** (`b7c3bba`). Historischer Text, keine aktuellen Anweisungen. [Aktuelle Fassung](../../../../README.md) · [Archiv](../README.md)

# Podracer: Hyperspeed Legends

Podracer-Rennspiel im Stil von *Star Wars Episode I: Racer*. Läuft komplett im Browser mit **WebGPU** (automatischer **WebGL2-Fallback**) und wird als **eine einzige HTML-Datei** ausgeliefert.

## Schnellstart

```bash
npm install
npm run dev      # Entwicklungsserver
npm run build    # erzeugt dist/index.html (alles inline, offline lauffähig, ca. 31 MB)
npm run build:web  # erzeugt den Ordner build/ für einen Webserver (mehrere Dateien, ca. 24 MB)
```

`dist/index.html` direkt im Browser öffnen – fertig. Rechts unten im Rennen steht, welcher Renderer läuft (`WebGPU` oder `WebGL2`).

**Online stellen:** `npm run build:web` und den Ordner `build/` hochladen (Vercel, GitHub Pages oder statischer Webspace, auch in einem Unterordner). Der Browser kann Code, Bilder und Texturen einzeln zwischenspeichern. Dieser Build braucht einen Webserver. Lokal ansehen: `npm run preview:web`.

## Steuerung

**Hangar & Tuning:** Drehe den Pod mit dem **rechten Stick** eines Standard-Gamepads. Links/rechts dreht die Ansicht, hoch/runter verändert den Blickwinkel. Das funktioniert auch in der Piloten- und Spinner-Nahansicht. Linker Stick und Steuerkreuz bleiben für die Menüauswahl frei. Die Maussteuerung bleibt erhalten.

**Hauptmenü:** Links/rechts wechselt den aktiven Pod direkt, hoch/runter wählt einen Menüpunkt, Eingabe bestätigt. Mit der Maus am Pod ziehen, mit dem Rad zoomen und mit Doppelklick die Ansicht zurücksetzen. Die beiden Symbole oben rechts schalten den Spielton und das Vollbild. Ist Vollbild in einer Einbettung gesperrt, schaltet das Symbol die Menüpunkte aus; `Esc` bringt sie zurück.

| Aktion | Tastatur | Gamepad |
|---|---|---|
| Schub | `W` | RT |
| Umkehrschub / Bremse | `S` | LT |
| Links / rechts lenken | `A` / `D` | linker Stick |
| Boost | `Shift` | A |
| Luftbremse / Sliden | `Leertaste` | B / LB / RB |
| Neigung (Nase runter) | `↑` | rechter Stick vor |
| Anheben (Nase hoch) | `↓` | rechter Stick zurück |
| Rolle nach links / rechts (90°) | `←` / `→` | rechter Stick links / rechts |
| Reparatur (langsamer fahren) | `R` | X |
| Ansicht wechseln | `C` | Y |
| Rückblick halten | `V` | R3 (rechten Stick drücken) |
| Zurück auf die Strecke (Reset) | `⌫` Rücktaste | Back / Select |
| Pause | `Esc` / `P` | Start |

**Intro-Flug:** Nach dem Laden fliegt die Kamera in einer Endlosschleife über die Strecke – 20 bis 35 m über der Fahrbahn, so schnell wie ein Podracer ohne Boost (rund 520 km/h), durch Tunnel und Röhren hindurch. Unten stehen Strecke, Länge, Runden, Wetter und Gegner. **„Rennen starten"** (auch `Enter` oder Gamepad **A** / **Start**) schneidet auf die Startaufstellung, dann läuft der Countdown. Bei „Neustart" und „Nochmal" entfällt der Flug.

**Gamepad im Menü:** Alle Menüs lassen sich mit dem Gamepad bedienen – auch Pause und Ergebnis. Steuerkreuz oder linker Stick bewegen die Markierung (türkiser Rahmen), **A** wählt aus, **B** geht zurück, **Start** startet das Rennen bzw. setzt es fort. Auf Schiebereglern und Auswahllisten ändern links / rechts den Wert; **LB / RB** springen von dort zur Nachbarspalte. Unten im Fenster steht die Tastenhilfe, solange das Gamepad benutzt wird; bewegt man die Maus, verschwindet sie.

**Rückblick:** Halte im Countdown oder im Rennen `V` oder R3. Du blickst über die Lufteinlässe nach hinten. Unter der Rennzeit steht „Rückblick“. Die Schadensanzeigen wechseln passend zu den sichtbaren Triebwerksseiten. Lass los, um sofort zu deiner bisherigen Kamera zurückzukehren. Während des Rückblicks ändern `C` und Y die Kamera nicht. Die sechs Startkameras bleiben unverändert.

Unter **Einstellungen → Steuerung → Rückblick (halten)** kannst du die Belegung ändern. Wenn ein älteres Profil `V` oder R3 bereits verwendet, behält es die alte Funktion. Wähle dann eine freie Taste. Die Rennvorbereitung zeigt neben „Startkamera“ deine aktuelle Belegung.

Rückwärts (Umkehrschub halten, bis der Pod zurücksetzt) lenkt der Pod wie ein Auto im Rückwärtsgang: das Heck schwenkt zur gelenkten Seite.

**Reset:** Festgefahren, verirrt oder falsch herum? Die Reset-Taste setzt den Pod nach 0,8 Sekunden an die letzte sichere Stelle zurück – mittig, in Fahrtrichtung, mit 35 m/s und gut zwei Sekunden Schutz. Repariert wird dabei nichts: Triebwerkszustand, verlorene Teile und Hitze bleiben. Danach ruht die Taste drei Sekunden. Wer drei Sekunden steht oder falsch herum fliegt, bekommt die Taste eingeblendet.

In der Ansicht „Cockpit" (`C`) sitzt man im Pod und sieht das eigene Cockpit von innen: Armaturenbrett mit drei Warnlampen (Boost, Hitze, Schaden), Scheibenrahmen und die Hände des Piloten – bei jedem Racer anders. Die Cockpits hängen über der Triebwerkslinie: man schaut über die Triebwerke hinweg auf die Strecke. Die freie Sicht ganz ohne Cockpit bietet weiterhin die Ansicht „Motorhaube".

**Gamepad ändern:** Einstellungen → Steuerung → Abschnitt „Gamepad": Aktion anklicken, dann Taste drücken oder Stick bewegen. „Standard" stellt die Belegung aus der Tabelle wieder her. Der Umschalter „Spieler 1 | Spieler 2" wählt, wessen Belegung man ändert (Spieler 2 = Splitscreen, siehe unten).

**Tasten ändern:** Einstellungen → Steuerung. Aktion anklicken und die gewünschte Taste drücken (Esc bricht ab). Zwei Vorlagen stehen bereit: „Standard" (Tabelle oben) und „Klassisch" (Pfeiltasten lenken und geben Schub, `I`/`K` Neigen/Anheben, `J`/`L` Rolle). Pause bleibt auf `Esc`/`P`.

**Anzeige im Rennen:** unten links zeigt ein Pod-Symbol die Fluglage (dreht sich bei der Rolle, Pfeil für Anheben/Neigen). Der Balken darunter füllt sich im Slide – ist er gelb, gibt es beim Loslassen den Extra-Schub. Unter der Karte stehen Tageszeit und Wetter.

### Flugmanöver

**Schweben und Boost:** Die Gondeln federn beim Lenken unterschiedlich ein. Unebenheiten sind bei höherem Tempo deutlicher zu spüren. Im Cockpit bleibt die Kamera am Sitz, die Kabelhülsen bewegen sich mit den Winden. Beim Wechsel mit `C` bleiben die Anschlüsse sichtbar verbunden.

`Shift` baut Schub auf, statt sofort auf volle Leistung zu schalten. Nach 0,3 Sekunden liegen aus dem Leerlauf rund 97 % des Zusatzschubs an. Nach dem Loslassen aus Volllast bleiben nach 0,3 Sekunden noch rund 9 %. Hitze und Warnsignal reagieren weiter direkt. Überhitzung oder Reparatur unterbrechen den Schub.

1. **Slide / Drift:** `Leertaste` halten und lenken – die Haftung lässt weich nach, das Heck bricht aus und schwingt herum, der Pod driftet weit auf seinem Schwung (bis etwa 60° quer). Gegenlenken fängt ihn ab; nach dem Loslassen greift er über etwa eine halbe Sekunde wieder. Nach einem langen Slide loslassen und Schub geben: kurzer Extra-Schub (Balken unter der Fluglage-Anzeige wird gelb).
2. **Weiter springen:** auf der Rampe und in der Luft `↓` halten – der Pod hebt die Nase und gleitet (über einer Lücke rund 15–25 % weiter, kostet etwas Tempo). Ein Sprung trägt bei vollem Tempo rund 90–125 m (knapp eine Sekunde in der Luft), mit Boost 100–160 m. Ein **Weitsprung** (Lücke über 90 m) braucht volles Tempo: wer zu langsam ankommt, prallt an die Felswand auf der anderen Seite. Ein **Abwurf** ist eine Kante, hinter der die Strecke 12–18 m tiefer weitergeht.
3. **Schneller landen:** in der Luft `↑` halten – der Pod taucht ab (direkt an der Rampenkante gedrückt reicht das nur knapp über eine 50-m-Lücke). Am Boden drückt `↑` den Pod tiefer und gibt mehr Haftung.
4. **Hochkant durch Lücken:** `←` oder `→` halten – der Pod rollt 90° und ist nur noch ein Viertel so breit. **Im gerollten Zustand ist die Steuerung mitgedreht:** `↓` (Anheben) zieht den Pod zur Rollseite hin, `↑` (Neigen) von ihr weg; `A`/`D` bewegen ihn auf und ab. Die Lenkung über `↑`/`↓` ist dabei kräftiger als die normale Lenkung.
5. `↑`/`↓` neigen den Pod. Beim Einlenken steigt der äußere Motor, die innere Klappe öffnet sich. Die bewegten Aufhängungen zeigen die Lastverteilung an, ohne die Steuerung zu verändern.

**Boost defekt:** Sinkt eine Motorseite unter 20 % Zustand, fällt der Boost aus. Halte `R` (Gamepad: `X`), bis beide Seiten wieder mindestens 35 % erreichen. Lass die Reparaturtaste los und beschleunige. Die Anzeige unter dem Tacho zeigt die schwächere Seite und den Reparaturfortschritt. Anders als bei Überhitzung hilft hier Abkühlen allein nicht.

**Boost-Anzeige:** Der Balken unter dem Tacho zeigt die Triebwerkshitze; im schraffierten Bereich (ab 80 %) wird es kritisch. **Überziehen:** bei „MAX" lässt sich der Boost noch bis zu 3 Sekunden halten – das kostet langsam Triebwerkszustand (Anzeige „ÜBERZOGEN · NOCH x s"). Danach schalten die Triebwerke ab, bis die Hitze unter die Marke „BEREIT" gefallen ist. Die Hitze sieht man auch am Pod: die Glut wandert von der Düse nach vorn, kurz vor dem Limit glühen die Triebwerke hellgelb und sprühen Funken. **Boost-Alarm:** ab 70 % Hitze warnt beim Boosten ein Piepton, der mit der Hitze schneller, höher und lauter wird; beim Überziehen wird er zum schnellen Trillern, bis die Triebwerke abschalten.

**Klima und Wetter:** Kalte Luft kühlt die Triebwerke, heiße heizt sie auf – der Boost hält länger oder kürzer. Kühlend wirken Regen, Gewitter, Schneeböen, die Nacht und die Eiswelt; heizend ein Sand- oder Aschesturm, die Wüste am Tag und die Vulkanwelt. Zusammen macht das höchstens 25 % aus und gilt für die Gegner genauso. Beim Einstellen des Rennens steht neben „Wetter", was die Wahl bewirkt („Boost-Hitze −16 %"); im Rennen zeigt es der Balken („KÜHLE LUFT −18 %" oder „HEISSE LUFT +11 %"). Die Kraft des Boosts bleibt immer gleich.

**Hindernisse:** Frachtkisten und kleine Felsen lassen sich mit Tempo zertrümmern – das kostet etwas Triebwerkszustand und Tempo. Säulen und große Felsen bleiben hart. Sponsoren-Traversen, das Startportal und die Checkpoint-Bögen sind massiv: nicht hineinfliegen (die Bögen sind am Rand niedriger als in der Mitte).

**Pods:** Die gewölbten Klappen folgen dem Triebwerksgehäuse. Beim Lenken öffnet die innere Seite, beim Bremsen öffnen beide. Der Boost legt die Klappen an, beim Druckabbau federn sie nach. Hülsen, Federn und Kühlöffnungen bewegen sich mit. Für das reduzierte Hitzeflimmern hinter den Düsen **Linseneffekte** aktivieren.

**Rauch und Bruch:** Unter 74 % Zustand fängt die betroffene Motorseite allmählich an zu rauchen. Bei der 35-%-Schadensstufe können große Wartungsbleche abreißen. Eine Reparatur lässt den Rauch ausklingen, ersetzt aber keine abgerissenen Teile. Im Hangar kannst du den Zustand über die **Schadens-Vorschau** einstellen, ohne deinen Spielstand zu beschädigen.

**Fernwirkung:** Die Partikel dünnen mit der Entfernung aus. Bei höchstem Shaderdetail reicht das Fernband für Staub und Gischt bis 385 m, auch im Regolith von Oovo IV. Für Kielwasser entfernter Gegner die Option **Dynamik: Sand, Wasser, Lava** vor dem Rennstart auf **Ein** oder **Fein** stellen. Der Splitscreen verwendet keine lokalen Wellenfelder.

**Schwerelosigkeit (Oovo IV, Executioner):** In den Röhren gibt es keine Schwerkraft und keinen Luftwiderstand – der Pod wird schneller. Er hängt wie an einem Gummiband an der Mittelachse der Röhre: Lenken drückt ihn zur Seite, `↓` und `↑` nach oben und unten – zur Seite und nach oben bis etwa 70 % des Röhrenradius, nach unten bis knapp über die Fahrbahn (sie ist fest, durchtauchen geht nicht). Lässt du los, schnellt er in rund 0,8 Sekunden in die Mitte zurück und schwingt leicht über. Die Nase folgt von selbst dem Verlauf der Röhre – lenken dreht den Pod dort nicht, es verschiebt ihn. In den Röhren driften größere, unterschiedlich geformte Asteroiden in drei Richtungen und taumeln um ihre Achsen; ein Treffer kostet Tempo und Rumpf wie ein Hindernisfels. Kurz vor dem Ende führt die Röhre den Pod zur Mitte und auf Schwebehöhe zurück.

**Asteroiden:** Im Oovo-IV-Gefängnis und im Henker-Sprint kommen dir die Asteroiden auf der unteren Bahn entgegen. An den Enden drehen sie um und treiben oben zurück. Orientiere dich beim Ausweichen an ihrer Bewegung, nicht nur am aktuellen Abstand.

**Rammen:** Wer einen anderen Pod rammt, zahlt nur ein Drittel dessen, was der Gerammte verliert. Der Schaden trifft das Triebwerk auf der getroffenen Seite. Am Gegner siehst du Funken, eine kurze Stichflamme und Rauch. Rechts oben stehen Name und Zustand. Unter 38 % nimmt der Gegner Tempo raus und repariert. Lenkt ein Gegner in dich hinein, zahlst du den größeren Teil. Leichte Berührungen (unter 5 m/s) kosten nichts.

**Tunnel, Brücken & verzweigte Höhlen:** Jede Strecke hat hohe Tunnel (27 m, auf Ando Prime 30 m; oben befahrbar) mit breitem Gewölbe – auch am Rand bleibt viel Luft nach oben. Sechzehn der siebzehn Strecken kreuzen sich über/unter sich selbst über **Hohlkasten-Viaduktbrücken** und **Unterführungstunnel**.
- **Aquilaris:** auf jeder Strecke hohe (26 m) Panorama-Unterwassertunnel mit Ozeanfenstern, Kaustik und Fischschwärmen – auf dem Hufeisenriff-Sprint die **Tiefseeröhre** (1,3 km, bis 41 m unter dem Meer) mit einer **Glaskuppel** (38 m hoch, ganz aus Glas bis auf ein Stahlrückgrat); dazu je eine **Seeröhre** als Nebenstrecke unter dem Meer (21 m hoch). Beide Strecken kreuzen sich auf drei Viadukten.
- **Verzweigte Höhlensysteme** (Vulkanwelt, Ando Prime, Kristallschluchten, Dschungelmond): eine durchgehende Höhle mit bis zu 45 m hohen Kammern, in denen die Piste breiter wird, Stalagmiten/Stalaktiten und **echten Höhlengabelungen** (zwei Röhren, die sich weiter hinten wieder vereinen).

### Untergründe

Jede Strecke wechselt zwischen mehreren Untergründen. Unter der Wetterzeile im HUD steht, worüber der Pod gerade schwebt – und was das bewirkt. Für die Gegner gilt dasselbe.

| Untergrund | Wirkung |
|---|---|
| Rennpiste, Fels, Felsplateau, Riff-Fels, Stationsdeck, Basalt | volle Haftung, volles Tempo |
| Waldboden, Kristallfeld, Lavakruste | fast wie Fels (2–3 % weniger Haftung) |
| Sand, Geröll, Aschefeld, Strand, Mondstaub | 10 % weniger Haftung; Sand, Geröll, Mondstaub und Strand bis 4 % weniger Höchsttempo, Asche 5 % |
| Schnee | 14 % weniger Haftung, 3 % weniger Höchsttempo |
| Dünen (tiefer Sand) | 15 % weniger Haftung, 9 % weniger Höchsttempo |
| Schlamm | 20 % weniger Haftung, 12 % weniger Höchsttempo |
| Sumpf | 6 % weniger Haftung, 8 % weniger Höchsttempo |
| Pulverschnee (1–3 m tiefe Wehen) | 22 % weniger Haftung; frisch 14 % weniger Höchsttempo, im Graben eines anderen Pods nur 1 % – siehe unten |
| **Eis, Eissee** | **55 % weniger Haftung – und wer einmal rutscht, rutscht lange weiter.** Früh und sanft einlenken; ein Slide trägt weit |
| Lavakruste | Triebwerke heizen 30 % schneller auf – Boost kürzer halten |
| Lavasee | Boost nur ganz kurz: ein kaltes Triebwerk ist nach 0,6–1 s am Hitzelimit, der Überlast-Boost hält 1 s statt 3 s, und über dem See kühlt fast nichts ab. Unter dem Pod leuchtet solange ein Plasma-Hitzeschild |
| See (Aquilaris), Spiegelsee, Methansee | 4–5 % weniger Haftung; der Pod zieht Gischt. Methan heizt 15 % schneller auf |

Kalte Untergründe (Schnee, Eis, Wasser) kühlen: die Triebwerke heizen dort 10 % langsamer auf. Haftung und Höchsttempo ändern sich nur am Boden – nicht in der Luft und nicht in den Zero-G-Röhren. Die HUD-Zeile nennt den Untergrund und einen Hinweis („wenig Haftung", „bremst", „rutschig", „Triebwerke heizen auf", „Boost nur ganz kurz").

**Fahrspuren:** In Sand, Dünen, Strand, Asche und Mondstaub hinterlässt jeder Pod zwei flache, dezente Streifen. Im Sand verweht sie der Wind nach etwa 40 Sekunden, im Mondstaub von Oovo IV bleiben sie das ganze Rennen. Reine Optik – das Fahren ändert sich dadurch nicht.

**Pulverschnee ist echter Tiefschnee:** Auf den Pulverschnee-Feldern von Ando Prime (Frostspalt, Heuler-Schlucht) liegen Schneewehen von 1 bis 3 m Höhe. Der Pod fliegt nicht darüber, er pflügt hindurch: seine Triebwerke schneiden einen Graben bis fast auf den Boden, so breit wie der Pod. Wo der Schnee 3 m hoch liegt, fliegt man in einer Schlucht aus Schnee. Vor den Triebwerken stiebt der Schnee nach oben und zur Seite, feiner Pulverschnee bleibt über dem Graben hängen. **Frischer Schnee bremst auf 86 % Höchsttempo, im Graben eines anderen Pods sind es 99 %** – wer vorn fliegt, räumt für die anderen. Der eigene Graben hilft erst in der nächsten Runde. Die Gegner suchen die Gräben. Bei Schneeböen schneien die Gräben langsam wieder zu. Am Tor, an beiden Enden des Feldes und rund um Hindernisse liegt der Schnee flach, damit nichts verschüttet ist. Die HUD-Zeile zeigt „Pulverschnee · pflügt · bremst stark" oder „Pulverschnee · Graben · freie Bahn".

**Offene Abschnitte:** Über Sand, Fels, Schnee, Schlamm und allen anderen Naturböden gibt es keine Leitplanken und keine sichtbare Pistenkante. Die Grenze ist eine Reihe einzelner Felsen (2,5 bis 7 m hoch, einzelne bis 12 m); dahinter liegt das offene Land. Der Boden der Piste läuft zwischen den Felsen hindurch und geht weich ins Gelände über. Die Felsen sind fest – wer sie rammt, prallt ab und nimmt Schaden wie an einer Schluchtwand. Wer höher fliegt als die Felsen, wird nur sanft zurückgedrückt. Gebaute Decks (Start und Ziel, Brücken, Tunnel, Rampen) behalten ihre Geländer, Seen und Plateaus ihre Baken.

**Übergänge:** Wo ein Untergrund in den nächsten übergeht (Sand in Fels, Schnee in Eis), mischen sich beide über 30 m mit weichen Rändern. In Wüste und Eis weht der Wind Sand oder Schnee gegen Felsen, Wände und Geländer – die Verwehungen dünnen zur Pistenmitte aus. An Schluchtwänden liegt der Boden am Wandfuß an.

**Seen:** In den weiten offenen Passagen fährt man direkt über die Oberfläche von Eissee, Lavasee, Methansee, Sumpf, Spiegelsee oder dem Meer von Aquilaris. Die Fläche ist eben und bis über 100 m breit; Baken und ein Energiefeld markieren den Rand. Hineinfallen kann man nicht.

## Splitscreen (zwei Spieler an einem Bildschirm)

Hauptmenü → **„Splitscreen"**. Zwei Spieler fliegen dasselbe Rennen, jeder in seiner eigenen Bildhälfte mit eigenem HUD, eigener Karte und eigenem Triebwerksklang; die Gegner fliegen wie im Einzelspiel mit (Regler 0–10).

- **Geräte:** Spieler 1 fliegt mit der Tastatur, Spieler 2 mit einem Gamepad. Sind zwei Gamepads angeschlossen, bekommt Spieler 1 zusätzlich das erste. Ohne Gamepad für Spieler 2 lässt sich das Rennen nicht starten – ein Gamepad anschließen und eine Taste darauf drücken (der Browser meldet ein Gamepad erst danach). Eine Tastatur für zwei gibt es nicht.
- **„⇄ Tauschen"** im Setup vertauscht die Geräte: mit einem Gamepad fliegt dann Spieler 1 mit dem Gamepad und Spieler 2 mit der Tastatur; mit zwei Gamepads tauschen die beiden Gamepads (die Tastatur bleibt bei Spieler 1). Im Setup steht unter jedem Racer, wer womit fliegt („Spieler 1 · Tastatur + Gamepad 1").
- **Bild:** „Übereinander" (Standard) oder „Nebeneinander", im Setup umschaltbar. Der Intro-Flug läuft bildschirmfüllend; geteilt wird bei „Rennen starten".
- **Rückblick:** Beide Spieler können unabhängig voneinander oder gleichzeitig nach hinten sehen. Jeder kehrt beim Loslassen zur eigenen Kamera zurück. Spieler 2 kann R3 unter **Einstellungen → Steuerung → Gamepad → Spieler 2** neu belegen.
- **Eigener Racer, eigener Hangar:** Spieler 2 wählt seinen Racer im Setup und hat im Hangar (Umschalter „Spieler 1 | Spieler 2" oben) eigene Lackierungen, Teile und eigenes Tuning. Beide dürfen denselben Racer fliegen; die Gegner fliegen nie einen Racer, den ein Spieler gewählt hat.
- **Gamepad-Belegung von Spieler 2:** Einstellungen → Steuerung → Abschnitt „Gamepad", Umschalter **„Spieler 2"**. Zum Belegen darf man eine Taste an einem beliebigen Gamepad drücken – die Belegung gehört dem Spieler, nicht dem Gerät.
- **Pause:** **Start** auf dem Gamepad jedes Spielers pausiert (Tastatur: `Esc` / `P`). Alle Gamepads bedienen die Menüs. Geht das Gamepad eines Spielers verloren (Akku, Kabel), pausiert das Rennen mit einem Hinweis – wieder anschließen, dann „Weiter".
- **Ende:** Das Rennen endet, wenn beide im Ziel sind – spätestens 45 Sekunden nach dem ersten. Wer dann noch fliegt, bekommt eine hochgerechnete Zeit wie die Gegner. Im Ergebnis sind beide Spieler hervorgehoben. **Splitscreen schreibt keine Bestzeiten.**
- **Grafik:** Splitscreen braucht **WebGPU** – mit WebGL2 (oder „WebGL2 erzwingen") ist der Menüpunkt gesperrt und nennt den Grund. Im Splitscreen sind **Kaskaden-Schatten** und **„Dynamik: Sand, Wasser, Lava"** immer aus (beide hängen an einer einzigen Kamera); die gespeicherten Einstellungen bleiben dabei unverändert. Zwei Bilder kosten deutlich mehr Leistung als eines – im Zweifel eine Voreinstellung tiefer wählen.
- Im Pausemenü wechselt „Kamera wechseln" bisher nur die Kamera von Spieler 1; jeder Spieler wechselt seine eigene mit seiner Taste „Ansicht wechseln" (`C` bzw. Y am Gamepad).

## Online (bis zu vier Spieler im Netz)

Hauptmenü → **„Online"**. Bis zu vier Spieler fliegen dasselbe Rennen, jeder an seinem eigenen PC; die Gegner fliegen mit.

- **Server:** Ein PC startet den kleinen Server: `npm run server` (Port 8787; anderer Port: `PORT=9000 npm run server` oder `npm run server -- 9000`). Er zeigt beim Start seine Adressen im Netz an. Die anderen tragen diese Adresse im Online-Bildschirm unter **„Server-Adresse"** ein (z. B. `192.168.0.5` – `ws://` und `:8787` ergänzt das Spiel). Leer lassen heißt: der Server, von dem die Seite kommt – auf dem Entwicklungsserver dieser PC.
- **Eine Adresse für alle:** Wer vorher `npm run build:web` baut, bekommt das Spiel vom selben Server: `http://<Adresse des PCs>:8787` im Browser öffnen, „Server-Adresse" leer lassen. Die Datei `dist/index.html` und `npm run dev` brauchen die Adresse von Hand. Eine Seite über `https` braucht einen Server mit TLS (`wss`) – das kann der Server noch nicht.
- **Raum:** Einer drückt **„Raum öffnen"** und ist der **Host**. Er bekommt einen Code aus vier Zeichen (ohne 0/O, 1/I/L) und sagt ihn den anderen; die tippen ihn ein und drücken **„Beitreten"**. Name und Server-Adresse merkt sich das Spiel.
- **Lobby:** Der Host wählt Strecke, Runden, Gegner, Stufe, Tageszeit und Wetter. Jeder wählt seinen Racer (mit seiner Lackierung, seinen Teilen und seinem Tuning aus dem Hangar) und drückt **„Bereit"**. Der Host startet, sobald alle bereit sind. Jeder Spieler hat seine Farbe: Weiß, Gelb, Türkis, Rosa.
- **Rennen:** Der Countdown startet überall gleichzeitig, sobald alle die Strecke geladen haben. Der PC des Hosts rechnet die Gegner und das Ergebnis. Andere Spieler sieht man mit 0,1 s Verzögerung.
- **Pause:** Online läuft das Rennen weiter – der eigene Pod rollt aus. **„Rennen verlassen"** nimmt den eigenen Pod aus dem Rennen (im Ergebnis „ausgestiegen"); der Host hat stattdessen **„Rennen beenden"** – das beendet es für alle. Verlässt der Host den Raum, ist der Raum für alle zu.
- **Ende:** Alle sehen dieselbe Ergebnisliste, dann **„Zur Lobby"**. Online gibt es keinen Neustart, keinen Intro-Flug und keine Bestzeiten.
- **Noch nicht:** Nachträglich beitreten, nach einem Abbruch wieder einsteigen, Splitscreen im Online-Rennen. Getestet ist Online bisher nur mit zwei Browser-Tabs auf einem PC, nicht mit zwei PCs im Netz.

## Tageszeit & Wetter

Am Tag ziehen unterschiedlich hohe Wolkenschichten durch den Himmel. In der Dämmerung leuchten Wolkenränder und der Dunst über dem Gelände. Nachts sind die Sterne feiner, der Mond hat eine sichtbare Lichtgrenze. Auf Aquilaris bleiben bei klarem Wetter glatte Bereiche zwischen langen Wellen; im Gewitter nehmen Windwellen, Regenringe und Gischt zu.

Im Menü **Renneinstellungen** gibt es die Auswahlfelder „Tageszeit" und „Wetter". Sie wirken auf alle Strecken außer Oovo IV (Weltraum).

| Tageszeit | Wirkung |
|---|---|
| Standard der Welt | das ursprüngliche Licht der Strecke |
| Morgendämmerung · Mittag · Abenddämmerung · Nacht | feste Tageszeit |
| Sonnenuntergang (Abend → Nacht) | die Sonne sinkt in den ersten 95 Sekunden, Sterne erscheinen, Lichter gehen an |
| Sonnenaufgang (Nacht → Tag) | Start bei Mondlicht, nach 2,5 Minuten heller Tag |
| Tag-Nacht-Zeitraffer | ein voller Tag in 6 Minuten, in Schleife |

**Wetter passt zur Welt** – das Menü zeigt nur, was es dort gibt:

| Welt | Wetter |
|---|---|
| Tatooine, Rote Tafelberge | Klar, Sandsturm |
| Ando Prime | Klar, Schneeböen, Eisnebel |
| Vulkanwelt | Klar, Smog, Aschesturm mit Vulkanblitzen |
| Dschungelmond, Aquilaris, Kristallschluchten | Klar, Regen, Gewitter, Nebel |
| Malastare | Klar, Methanregen, Methangewitter, Methannebel |

Dazu überall drei **Wetterverläufe**: „Aufziehendes Unwetter" (ruhig → heftig in 75 s), „Aufklarend" (umgekehrt) und „Wechselhaft" (beides im Wechsel). Was „heftig" ist, hängt von der Welt ab: Gewitter, Sandsturm, Schneesturm oder Aschesturm.

- **Intensität:** Regen, Schnee und Staub sind dicht (bis 4 200 Partikel), die Sicht geht bei Unwetter spürbar zurück, Böen ziehen Schwaden quer über die Piste und rütteln an der Kamera.
- **Regen:** Die Tropfen brechen das Licht, laufen erst herab und werden mit steigendem Tempo nach außen getrieben. Unter einem Tunneldach kommen keine neuen Regentropfen hinzu. Eine vollständig benetzte Linse braucht ohne weitere Gischt knapp sieben Sekunden zum Trocknen. Die nasse Fahrbahn hat etwas weniger Haftung.
- **Methanregen (Malastare):** auf Malastare regnet es kein Wasser. Die Tropfen sind giftgrün, der Dunst grün-gelb, die Piste glänzt grün, auch die Tropfen auf der Linse und die Blitze sind grün. Die Welt ist insgesamt düsterer. **Der Regen brennt:** die Haftung ist wie bei Regen, aber der Boost heizt die Triebwerke 12 % schneller auf (Wasserregen kühlt um 10 %) – und wer im Regen boostet, zieht grüne Flammenfahnen hinter sich her.
- **Gischt auf der Linse:** auch ohne Regen landen Tropfen auf der Linse, wenn du über einen See, Sumpf oder Methansee fliegst, durch Pfützen nach einem Regen fährst oder dicht hinter einem Pod durch dessen Gischt. Nach etwa drei Sekunden über trockenem Boden ist die Linse wieder klar.
- **Gewitter:** verzweigte Blitze mit Folgeblitzen, lauter Donner mit Verzögerung je nach Entfernung, Wind.
- **Lichter:** Die Scheinwerfer sitzen an den Triebwerkseinlässen der 25 Racer. Sie bewegen sich mit den Motoren und leuchten bei schwerem Schaden schwächer. Fällt ein Triebwerk aus, erlischt sein Licht. Beim Durchfliegen von Torbögen und Tunneln passt sich die Sonnenblendung stufenweise an. Die Kamera berücksichtigt dabei ihre eigene Position unter dem Dach.
- **Sound:** Turbinen mit Whine und Sub-Bass, deutlich hörbare Gegner (mit Vorbeiflug-Geräusch), Düsenrauschen beim Boost, Zischen im Slide, Regen, Wind, Donner, Echo in Schluchten und Tunneln.

**Linseneffekte** (Sonnenblendung, Regentropfen, Hitzeflimmern) lassen sich in den Grafik-Einstellungen abschalten.

**Materialien und Licht:** Alle neun Welten nutzen eigene HDR-Umgebungsbilder für indirektes Licht und Spiegelungen. Die Stufe **Hoch** aktiviert Parallax- und Bump-Mapping für sichtbar tiefere Fugen, Nieten und Bodenschichten. Auf Metall unterscheiden sich gebürstete, oxidierte und blank geriebene Stellen in Glanz und Rauheit.

## Strecken-Gefahren & Set-Pieces

| Gefahr | Verhalten |
|---|---|
| Markierte Hindernisse | Felsen, Säulen und Frachtblöcke mit Leuchtring am Boden und Warnbake auf der Spitze – mit klarem Abstand für Highspeed-Linien |
| Leitplanken & Energiefeld | harter Aufprall an den Doppelplanken (Seiten-Schaden); darüber leuchtendes Plasma-Energiefeld mit Schockwellen-Aufblitzen bei Kontakt |
| Rotoren & Schwenkbrücken | rotierende Warnbalken bzw. gegenläufige Brücken-Ausleger mit Signallampen und hörbarem Wummern |
| Futuristische Schleusen | drei in die Landschaft integrierte Panzerschotts mit Plasma-Dichtnaht schließen der Reihe nach (Grün/Cyan → Gelb blinkend → Rot mit Druckstoß) |
| Rollende Felsen | Schluchtrinnen schleudern nach gelber Warnlampe springende Felsbrocken quer über die Piste |
| Einsturz-Fels- & Eisbögen | brechen beim Anflug der Spitze und hinterlassen einen Slalom aus Fels- bzw. Gletscherblöcken |
| Geysire / Lava-Schlote | Sinterkrater mit 1 s Warnring, dann Ausbruch (Schaden, Hitze, Auftrieb, Dampf-/Magmagrollen) |
| Tunneldecken & Zero-G-Röhren | Kopfstoß bei hohen Sprüngen; Schwerelosigkeitsröhren auf Oovo IV |

## Inhalte

**Neue Racer:** Im Menü **Hangar & Tuning** stehen die drei neuen Racer am Ende der Liste. **Triebwerk testen** spielt in 4,2 Sekunden Leerlauf, Lastwechsel, Boost, Druckabbau und Luftbremse. Bei schwerem Schaden hörst du statt der Boost-Zündung die Abschaltung. Drehe den Racer, um die Seiten aus einer anderen Richtung zu hören. Die beiden kleinen Balken am Testknopf zeigen den tatsächlichen Stereoausgang, die Linie darunter den Fortschritt. Bei reduzierter Bewegung bleiben die Pegelbalken verborgen. Erst **Diesen Pod fahren** übernimmt den Racer für den oben gewählten Spieler.

| Racer | Pilot | Besonderheit |
|---|---|---|
| VORTEX-09 | Ryn Korda | Zwei 28-Blatt-Verdichter, violetter Energiebinder und schnelle Beschleunigung. Die Druckleitungen sind empfindlich. |
| Khepra S6 | Siva Rekk | Überlappende Panzersegmente, Stoßhörner und viel Traktion. Früh einlenken. |
| Helix Q-7 | Eko Saan | Lange offene Feldspulen und zwei Energiebinder. Hohes Tempo auf Geraden, längerer Bremsweg. |

**Rennsound:** Alle 25 Racer haben eine eigene Motorstimme. Beim Einlenken unter Schub hörst du den stärker arbeitenden äußeren Antrieb. Beim Überholen bestimmen Antrieb, Seite und Relativtempo den Klang des Gegners. Entfernte Treffer und Explosionen erreichen dich später als deine eigenen. Auf Oovo IV klingen Mondstaub und Stationsdeck unterschiedlich. Die Cockpitansicht dämpft hohe Frequenzen, unter Tunneldecken hörst du ein Echo. Die Signale für Start, Runde und Ziel nehmen die anderen Geräusche kurz zurück.

**Lautstärke:** Das Lautsprechersymbol im Hauptmenü schaltet den Spielton um. Unter **Einstellungen → Grafik & Ton** kannst du die Lautstärke anpassen. Bei ausgeschaltetem Ton bleibt auch der Motortest stumm.

**Splitscreen:** Die Motoren, eigenen Treffer und Warnsignale von Spieler 1 hörst du stärker links, die von Spieler 2 stärker rechts. Das gilt auch bei übereinanderliegenden Ansichten. Der gemeinsame Countdown bleibt in der Mitte.

**Piloten und Struktur:** Im Hangar öffnet **Pilot → Nahansicht** die Fahreransicht. Die Schadensvorschau zeigt beispielhafte Einschläge. Im Rennen beeinflussen Trefferposition, Panzerung und Impuls die Verformung. Drei Bereiche mit je 144 Punkten können sich stauchen und verdrehen. Abgerissene Bauteile fliegen mit ihrer Form und Lackierung weiter, prallen ab und bleiben auf festem Grund liegen. Sie verursachen keine neuen Kollisionen. Es bleiben höchstens 96 Trümmerteile gleichzeitig erhalten. Reparieren richtet beschädigte Verkleidungen teilweise zurück; abgerissene Teile kommen erst beim Wiederaufbau zurück.

**Im Hangar:** Neue Profile starten mit dem **GPT-01** von Iri Kaan. Die beiden orange-weißen Kryoturbinen tragen blaue Lichtringe und freiliegende Kupferleitungen. **Silex V3** von Zenn Vael setzt mit drei offenen Induktionsschienen auf Höchstgeschwindigkeit. Gespeicherte Profile behalten ihren Racer.

- **Quadra Lumber:** Vier frei schwebende Turbinen mit zwei gekreuzten Energiebrücken. Das starre Gestell ist entfernt. Die oberen Motoren bewegen sich gegenüber den unteren, die Kabel und Abgasstrahlen folgen ihnen.
- **Nautil IX:** Zwei offene Antriebe mit freiliegenden Kolbenbänken, Schläuchen, Kupferleitungen und tiefen Leitkielen ersetzen die Seitenräder. Tala Ruun sitzt höher und sieht über die flachere Instrumententafel hinweg auf beide Antriebe.
- **Alle Racer:** Tragflächen, Finnen und Bremsblätter laufen dünner aus. Die Seile enden in flachen Motorsätteln mit Klemmringen statt auf hohen Stützen.

**Ebenfalls verfügbar:** Sena Rydes CODEX-01 ist ein anderer Racer als GPT-01. Auch Vesper K-6, Bastion R-4, Kestrel VX-9 und Vanta Rift bleiben im Hangar beider Spieler wählbar.

**25 Podracer** (alle freigeschaltet, Tuning mit sichtbaren Tuning-Teilen, frei wählbare Style-Teile, 6 Lackiermuster, 3 Lackfinishes, 8 Vorlagen, individuelle Piloten-Spezies) · **17 Strecken: 9 Rundkurse, 8 Sprints** auf Tatooine, Ando Prime, Vulkanwelt, Dschungelmond, Aquilaris, Oovo IV, Kristallschluchten und Malastare · bis zu 10 Gegner (im Einzelspiel für jedes Rennen neu aus den 24 anderen Pods ausgelost) mit vorausschauender Korridor-KI und Düsen-Hitzeflimmern, 4 Schwierigkeitsstufen · 6 Kameras · **Splitscreen für zwei Spieler** (Tastatur + Gamepad oder zwei Gamepads, übereinander oder nebeneinander; braucht WebGPU).

## Landschaft & Atmosphäre

**Kurven lesen:** Sechs animierte Pfeile auf längeren Tafeln zeigen die Kurvenrichtung. Auf Seen und Plateaus markieren kühle blaue Pfeile gerade Abschnitte, gelbe Pfeile die Kurven. Am letzten Abzweig des **Dünenpass-Sprints** führen Leuchtbögen zum Stollen. Der Fels, der die Zufahrt verdeckte, steht nicht mehr im Fahrweg.

**Fahrbahn und Umgebung:** Quer verlaufende Felskanten und ausgewaschene Rinnen beeinflussen die Federung. Auf trockenen Abschnitten reichen Schiefersplitter und grobe Gesteinsbrocken bis zur Fahrlinie. Dieses flache Geröll lässt sich ohne Schaden überfliegen. Große Hindernisfelsen bleiben gefährlich. Rampen, Fahrbahnübergänge und Reparaturfelder bleiben frei. Im Dschungel bestehen die Kronen und Sträucher aus gestaffelten Blattbüscheln und Wedeln. Auf Malastare wachsen weiterhin keine Palmen.

**Oberflächen:** Unter **Einstellungen → Grafik & Ton** die Option **Dynamik: Sand, Wasser, Lava** auf „Ein“ oder „Fein“ stellen und ein neues Rennen starten. Bei Wind entstehen kurze Wellen; die lange Dünung klingt nach einer Böe langsamer ab. Regen schlägt Ringe ins Wasser. Tief fliegende Triebwerke werfen bei hohem Tempo Gischt auf, Schaum und Tropfen treiben mit der Strömung weiter. In der Lava reißen Schollen auf, werden mitgeführt und erstarren beim Abkühlen. Im Splitscreen entfallen lokale Felder und der separate Seespiegel.

- **Tatooine neu gebaut (2026-12-05):** alle drei Strecken sind neu entworfen – länger, verzweigter, auf zwei Ebenen, mit je zwei Nebenstrecken.
  1. **Boonta-Kessel** (Rundkurs, 13,4 km): eine große Acht mit zwei Kehrschleifen, Viadukt über dem eigenen Canyon-Tunnel, Todesschanze; **Seitenschlucht** (2,8 km) und **Hochbahn** (2,5 km), eine Abkürzung.
  2. **Dünenpass** (Sprint, 13,7 km): von den Hochplateaus hinab durch zwei Schleifen über und unter der eigenen Bahn zum Zielsprung; **Seitenschlucht** (2,2 km) und **Stollen** (2,3 km).
  3. **Mos-Espa-Arena** (Rundkurs, 13,5 km): Helix über dem eigenen Tunnel, Wüstenschleuse, Grand-Prix-Brücke; die **Hochbahn** (2,0 km) fliegt 70 m hoch über Schlucht und Helix, der **Stollen** (2,5 km) kürzt den Westbogen ab, eine Abkürzung quer durch die innere Schleife.
  4. **Seitenschlucht** – die dritte Art von Nebenstrecke: eine eigene enge Schlucht abseits der Hauptstrecke. Jede Gabelung ist mit einer violetten Pfeiltafel angekündigt und bei Nacht mit Flutlicht ausgeleuchtet.
  5. **Renntag in der Wüste:** Rennlager am Streckenrand (Wimpelmasten, Lichterketten, Sonnensegel, Zelte, Feuerschalen) und Ausgucke auf den Schluchträndern; bei Nacht leuchten die Lichterketten und die Feuer. Reine Optik.
- **Ando Prime neu gebaut (2026-12-05):** beide Strecken sind neu entworfen – rund 15 km, je drei Kreuzungen auf zwei Ebenen, je zwei Nebenstrecken.
  1. **Frostspalt-Ring** (Rundkurs, 15,0 km): Ostschleife mit dem Pulverschneefeld, hohe Nordschleife zweimal über die eigene Bahn, Gletscherbrücke, Eissee, verzweigte Eishöhle, weite Westkehre; **Seitenschlucht** im Gletscher (1,6 km) und **Hochbahn** (1,6 km), eine Abkürzung.
  2. **Heulerschlucht-Sprint** (Sprint, 14,8 km): 116 Höhenmeter bergab – Eissee, drei Schleifen über- und untereinander, zum Schluss ein Kessel voll Pulverschnee und der Zielsprung; **Hochbahn** (2,9 km, steigt 72 m über drei Fahrbahnen) und **Stollen** (1,8 km) quer durch den Kessel.
  3. **Expedition im Eis:** Rennlager aus Schneekuppeln mit erleuchtetem Eingang, Fässern, Kisten und einer Feuerschale; Ausgucke auf den Schluchträndern. An der offenen Strecke stehen gestreifte **Schneestangen** mit Lampen – links bernstein, rechts seegrün –, die nacheinander aufblitzen: ein Lauflicht, das der Strecke vorausläuft. Bei Nacht steht **Polarlicht** am Himmel. Reine Optik.
- **Vulkanwelt neu gebaut, dazu ein neuer Sprint (2026-12-08):** rund 15 km je Strecke, je drei bis vier Kreuzungen auf zwei Ebenen, je zwei Nebenstrecken.
  1. **Magma-Inferno** (Rundkurs, 14,8 km): ein Plateau, durch das eine Basaltklamm schneidet – hin geht es unten durch die Klamm, zurück oben über drei Brücken; Lavasee, Aschefeld, ein verzweigtes Höhlensystem mit fünf Kammern; der **Stollen „Lavaröhre"** (1,6 km) unter dem Ufer des Lavasees und die **Hochbahn** (2,2 km) bis 57 m hoch über Klamm und Viadukt, eine Abkürzung.
  2. **Aschefall-Sprint** (Sprint, 14,8 km, **neu**): 122 Höhenmeter die Flanke des Vulkans hinab mit vier Kreuzungen – eine erste Schleife unter der Startgeraden hindurch, der Kraterrand mit dem Aschefeld, der Lavasee, dann quer über den Kraterboden zweimal unter der Randstraße hindurch, Zielsprung; **Seitenschlucht** (1,4 km) an der Höhle vorbei und **Hochbahn** (1,8 km) über den Kraterrand.
  3. **Vulkanwache:** Rennlager mit Schutzbunkern aus Beton, Hitzeschilden aus Goldfolie, Fässern, Kisten und einer Feuerschale, Lichterketten in kalten Farben; Ausgucke auf den Schluchträndern. Neben der offenen Strecke stehen **Glutkegel** – bis 28 m hohe Schlackekegel mit glühendem Krater und Glutadern, aus denen eine **Lavafontäne** glühende Brocken wirft. Reine Optik.
- **Dschungelmond neu gebaut, dazu ein neuer Rundkurs (2026-12-08):** 14,4 und 15,6 km, drei und vier Kreuzungen auf zwei Ebenen; der Sprint hat zwei Nebenstrecken, der Kronendach-Ring drei.
  1. **Dschungelfluss-Sprint** (Sprint, 14,4 km): ein Fluss vom Hochland ins Delta, 104 m hinab – eine Schleife unter der eigenen Einfahrt hindurch, der Viadukt hoch über der eigenen Flussschlucht, Sumpf, Karsthöhle mit Abzweig, Zielsprung; **Hochbahn** (2,5 km, bis 80 m hoch, dreimal über die eigene Strecke) und **Seitenschlucht** (2,0 km).
  2. **Kronendach-Ring** (Rundkurs, 15,6 km, **neu**; am 2026-12-12 neu gezeichnet): verschlungen unter dem Blätterdach – zweimal im S quer durch die Mitte, viermal über oder unter der eigenen Bahn, jedes Mal auf einer anderen Höhe; **Weitsprung** über die Schlucht (Lücke 116 m – wer zu langsam ist, prallt an die Felswand), zwei Sprünge, ein **Abwurf** 15 m tief in den Ostbogen und die **Wurzelhöhle** mit sechs Kammern und zwei Abzweigen. Drei Nebenstrecken: **Kronenpfad** (2,1 km, Hochbahn in den Wipfeln), **Wurzelstollen** (1,6 km) und **Farnklamm** (1,5 km, Seitenschlucht).
  3. **Dörfer des Flussvolks:** Pfahldörfer am Streckenrand – Pfahlhütten mit Palmdach, Leiter und Licht in der Tür, ein Einbaum, Feuerschale, Körbe, Bambusmasten mit Wimpeln und Laternenketten in Bernstein, Pink, Jade und Weiß; Ausgucke auf den Schluchträndern. Neben der offenen Strecke stehen **Leuchtpilze** in Büscheln, deren Lamellen jade oder violett leuchten; aus den großen steigen Leuchtsporen auf. Reine Optik.
- **Aquilaris neu gebaut, dazu ein neuer Sprint (2026-12-08; am 2026-12-19 der Sprint noch einmal neu gezeichnet):** jede Strecke mit eigenem Umriss; der Küstenlauf hat zwei Nebenstrecken, der Hufeisenriff-Sprint drei.
  1. **Aquilaris-Küstenlauf** (Rundkurs, 15,0 km): ein Kleeblatt über dem Ozean – drei Inselschleifen (Hafen, Riff, Lagune) um ein Dreieck aus Hochstraßen, die sich auf drei Viadukten kreuzen; Meeresflächen in der Hafenbucht und am Riff, ein Unterwassertunnel, zwei Rampen; **Seebrücke** (2,0 km, eine Hochbahn über die Hafenbucht) und **Seeröhre** (1,6 km) unter der Lagune.
  2. **Hufeisenriff-Sprint** (Sprint, 16,8 km, **neu**; am 2026-12-19 neu gezeichnet): ein schiefes Atoll – vom Riffkamm hinab in die Lagune, durch die **Tiefseeröhre** mit der **Glaskuppel** um die Laguneninsel, eine Kehre auf dem Wasser, **Weitsprung** über die Brandung am Osthaken (Lücke 114 m – wer zu langsam ist, prallt an die Felswand), ein **Abwurf** 13 m tief von der Riffkante. Dann außen herum – um die Landzunge auf dem Wasser, hinauf zu Kap und Bucht – und zweimal über die eigene Spur hinunter zum Zielsprung; dreimal über die eigene Bahn, auf drei Viadukten. Drei Nebenstrecken: **Riffsteg** (1,3 km, Hochbahn über die Lagune), **Riffkanal** (1,9 km, Seitenschlucht im Doppel-S über den Ansatz der Landzunge) und **Lagunenröhre** (1,9 km, Seeröhre – die längste des Spiels).
  3. **Seeröhre** – die vierte Art von Nebenstrecke: eine gläserne Röhre, die hinter ihren Portalen unter den Meeresspiegel abtaucht. Abzweigen wie bei jeder Nebenstrecke.
  4. **Küste mit Fahrwasser:** statt Rennlagern Posten der Küstenwache am Strand – weiße Masten mit Wimpeln und Lichterketten, Sonnensegel, an Land gezogene Seezeichen, ein Boot auf Stämmen, Feuerschale. Neben der offenen Strecke stehen **Leuchtbaken** wie an einem Fahrwasser – links rot, rechts grün –, deren Lampen doppelt blitzen. Reine Optik.
- **Kristallschluchten neu gebaut, dazu ein neuer Rundkurs (2026-12-11; am 2026-12-19 beide Strecken noch einmal neu gezeichnet):** je ein **Weitsprung** (Lücke 114 m – wer zu langsam ist, prallt an die Felswand) und mindestens ein **Abwurf**, je ein Kehrtunnel im Fels, je drei Nebenstrecken; die alte Abkürzung des Sprints gibt es nicht mehr.
  1. **Kristallschlucht-Sprint** (Sprint, 16,0 km): eine Schluchtenkette bergab – zwei Kehren, der Schwanenhals mit dem Kehrtunnel, der tiefe Sack, der Abwurf (14 m) vor der Wendel – eine Höhle, die sich einmal um sich selbst dreht und unter dem eigenen Viadukt hinausführt –, Weitsprung hinter dem Spiegelsee und die Heimfahrt im Zickzack zweimal unter dem Sack hindurch. Drei Nebenstrecken: **Kehrenklamm** (1,3 km, Seitenschlucht), **Kristallstollen** (1,8 km) und **Schluchtbahn** (2,2 km, Hochbahn).
  2. **Prismen-Ring** (Rundkurs, 16,4 km, **neu**): ein Berg aus Kristall – drei Kehren hinauf, jede eine Etage höher, die Gipfelschleife durch den **Kristalldom** (Höhle mit sechs Kammern), Weitsprung auf dem Grat und der Sturz quer unter allen drei Kehren hindurch; zwei Abwürfe (14 m und 13 m). Drei Nebenstrecken: **Splitterklamm** (1,5 km, Seitenschlucht), **Gratbahn** (1,4 km, Hochbahn) und **Prismenstollen** (1,7 km).
  3. **Kristallschürfer:** statt Rennlagern Schürferlager mit Bohrturm (rote Lampe, die doppelt blitzt), Wohnkapseln auf Beinen und offenen Kisten voll leuchtender Rohkristalle, Masten mit Wimpeln in Limette, Weiß, Petrol, Kupfer und Graphit. Neben der offenen Strecke stehen geschliffene **Wegkristalle** in Metallsockeln, violett oder eisblau – ihr Leuchten läuft als Welle dem Rennen entgegen. Reine Optik.
  4. **Klügere Gegner an Gabelungen** (alle Strecken): ein Gegner, der auf eine Nebenstrecke abbiegt, zielt jetzt auf die Nebenstrecke selbst und streift nicht mehr die Spitze zwischen beiden Fahrbahnen.
- **Malastare neu gebaut (2026-12-11; am 2026-12-12 beide Strecken noch einmal neu gezeichnet):** zwei verschlungene Strecken zwischen Raffinerie und Sumpf, je viermal über oder unter der eigenen Bahn, je ein **Weitsprung** und ein **Abwurf**, je drei Nebenstrecken; die alten Abkürzungen gibt es nicht mehr.
  1. **Malastare-100-Sprint** (Sprint, 14,4 km): ein Geflecht aus drei Bahnen – nach Osten, zurück nach Westen, im Süden wieder nach Osten; Viadukte, Tunnel unter der eigenen Bahn, die Ostschleife auf Stelzen, ein langer Tunnel (680 m), **Weitsprung** (Lücke 114 m – wer zu langsam ist, prallt an die Felswand) zum Methansee, ein **Abwurf** 14 m tief hinter der Sumpf-Haarnadel, zwei Sprünge und das S unter zwei eigenen Bahnen hindurch ins Ziel. Drei Nebenstrecken: **Raffineriebrücke** (1,3 km, Hochbahn über die Ostschleife), **Förderstollen** (2,5 km – die längste Nebenstrecke des Spiels) und **Sumpfklamm** (1,7 km, Seitenschlucht).
  2. **Methan-Derby** (Rundkurs, 15,6 km): ein Knoten ohne Figur – viermal über oder unter der eigenen Bahn, jedes Mal auf einer anderen Höhe; die **Gasspeicher-Kaverne** mit fünf Kammern und einem Abzweig im Nordbogen (die erste Höhle auf Malastare), **Weitsprung** (Lücke 116 m) hinter dem Methansee, der Kringel mit Sprung, ein **Abwurf** 13 m tief auf der Querfahrt, der Sprung ins Westohr mit dem Sumpf. Drei Nebenstrecken: **Pipeline-Trasse** (1,2 km, Hochbahn), **Nordklamm** (2,3 km, Seitenschlucht) und **Pumpstollen** (1,2 km).
  3. **Methan-Arbeiter:** statt Rennlagern Pumpstationen am Streckenrand – ein Fackelturm mit orange brennender Flamme, Kugeltanks auf Beinen, Ventile mit Drucklampen, Masten mit Wimpeln in Rostorange, Signal-Limette, Creme und Petrol. Neben der offenen Strecke stehen **Gasfackeln** mit kleinen blauen Methanflammen, und auf Sumpf und Methansee brennen blaue **Irrlichter**. Reine Optik.
- **Oovo IV neu gebaut (2026-12-05):** beide Strecken des Gefängnismonds sind neu entworfen – weitläufiger, verzweigter, auf mehreren Ebenen.
  1. **Oovo-IV-Gefängnis** (Rundkurs, 17,3 km): ein Kleeblatt aus drei Schleifen, die sich in der Mitte dreimal auf zwei Ebenen kreuzen; zwei Schwerelos-Röhren, vier Tunnel, eine Erzkaverne mit Höhlenabzweig, eine Abkürzung.
  2. **Henker-Sprint** (11,5 km): vom Orbitaldeck 80 m hinab in die Grube; eine Schleife, die sich selbst überquert, zwei Schwerelos-Röhren, drei Abgrund-Sprünge, eine Erzkaverne.
  3. **Nebenstrecken** – je Strecke zwei lange Alternativwege (1,5–2,4 km), die an einer Gabelung abzweigen und später wieder einmünden: eine **Hochbahn** auf Stelzen, die frei über den Mond und über andere Fahrbahnen hinwegführt, und ein **Stollen** durch den Fels (eng, 21 m hoch, Felspfeiler im Weg). Beide sind kürzer als die Hauptstrecke und sparen sauber geflogen zwei bis fünf Sekunden. Abzweigen wie bei einer Abkürzung: an der offenen Kante seitlich hinüberlenken. Die Gegner entscheiden an jeder Gabelung und in jeder Runde neu.
  4. **Bergwerk statt Stationsröhre:** Stollen und Erzkaverne sind aus dem Fels des Mondes gehauen – Stahlbögen, gelbe Natriumlampen, außen eine Halde aus Fels.
  5. **Wachtürme und Suchscheinwerfer:** an der freien Strecke stehen Wachtürme, deren Suchscheinwerfer über die Fahrbahn streichen und Pods verfolgen, die durch ihr Stück fliegen – den eigenen zuerst. Jede Gabelung einer Nebenstrecke ist mit einer violetten Pfeiltafel angekündigt und mit Flutlicht ausgeleuchtet. Reine Optik.
  6. **Feiner Mondstaub:** über dem Mondstaub wirbeln die Triebwerke feine Körner auf, die sich um die Staubfahne drehen, langsam sinken und als dünner Dunst über der Strecke hängen bleiben – grau in der Sonne, gelblich im Bergwerk. Auch die Gegner weit voraus ziehen ihre Fahne. In den Bergwerken hängt Staub in der Luft. Auf „Niedrig" bleibt es bei der einfachen Staubfahne. Reine Optik.
- **Über-/Unterführungen & Steigungen (neu):** 16 Strecken kreuzen sich auf Hohlkasten-Viaduktbrücken und durch Unterführungstunnel (35–59 m Höhenabstand; bis zu vier Kreuzungen je Strecke); alle 17 Strecken bieten lange Anstiege/Gefälle sowie überhöhte Kurven (bis ca. 21°).
- **Bedienoberfläche:** alle Menüs haben dieselbe Schriftgröße und wachsen mit dem Fenster (Bezugsgröße 1180 × 720); keine Scrollbalken. In der Streckenwahl filtert ein Auswahlfeld nach Planet; die Karte markiert Brücken, Höhlenabzweige (cyan), Abkürzungen (bernstein) und Nebenstrecken (violett) – so auch die Minimap im Rennen.
- **Schnellere Folgestarts:** Der Browser speichert aufbereitete PBR- und Fototexturen sowie Wolken, Makrostruktur, Geländerelief, Geröll, Wasser- und Lavadetails in IndexedDB. Bei einem Treffer entfällt die erneute Berechnung der jeweiligen Karte. Wetter, Schäden und Kielwasser entstehen weiterhin im Rennen. `?nocache` umgeht den dauerhaften Cache für Vergleiche.
- **Eigene Cockpits (neu):** jeder Racer hat ein unverwechselbares Cockpit – Renn-Tropfen mit Kreisel-Stabilisator (Aurora XR-7), gepanzerter Kriegsschlitten mit Überrollkäfig und Stoßzähnen (Vrak Splitter-X), Spindel mit Kuppel und sechsarmigem Kabelverteiler (Tenroc 6-Fach), fliegende Untertasse (Quadra Lumber), Wurfpfeil mit liegendem Piloten (Hollo Needle), Wespen-Scooter mit Lenker und Stachel (Tyr Vespa), Kühler-Cockpit mit Kiemen und Tanks (Beerak Fireflare), Panzerturm mit offener Luke (Pagali Ironclad), Vogel mit Schwingen und Rückenfinne (Mak Starling), Planierraupe mit Rammbug (Mandrel Ram). Dazu mehr Triebwerksdetails, eigene Anbauteile je Pod und Piloten mit eigener Hautfarbe.
- **Vier neue Pods (neu, eigene Entwürfe):**
  1. **Tarn Cyclone** (Brask Tarn, Ursk) – zwei kurze, dicke Triebwerke mit offenen Riesenrotoren in Schutzringen; die Rotoren drehen sich auch bei Gegnern. Stärke: Traktion und Beschleunigung.
  2. **Lyss Halo-9** (Sira Lyss, Nerai) – schlanke Kerntriebwerke in großen Ringflügeln mit Lichtbändern, der Energieblitz springt von Ring zu Ring. Stärke: Wendigkeit und Luftbremse.
  3. **Dorn Manta** (Havo Dorn, Brakkan) – flache Triebwerksplatten mit Briefschlitz-Einlass, Schlitzdüsen und Doppelleitwerk, dessen Ruder als Luftbremse aufspreizen. Stärke: Höchstgeschwindigkeit.
  4. **Quill Voltspire** (Ixo Quill, Synth-Droide) – Reaktor-Triebwerke: vorn und hinten geschlossen verkleidet, dazwischen ein vergittertes Fenster auf die Plasmaspule, in dem ein Käfigläufer dreht; gekoppelt über drei Energiebögen. Cockpit: Glaskugel im Reifenkäfig. Stärke: Beschleunigung und Kühlung, dafür empfindlich.
- **Streckenmaterialien (2026-12-14):** Böden und Pisten lesen ihre PBR-Textur in zwei Maßstäben, der zweite gedreht und großflächig maskiert. Eine leichte UV-Verzerrung sowie weiche Farb- und Rauheitsschwankungen verhindern das sichtbare Kachelraster und die monotone Fläche. Spiegelungen (SSR) erfassen nur noch Pfützen, Eis und poliertes Metall; das frühere Glitzern auf körnigem Boden ist beseitigt und die Reflexionskanten sind enger und klarer. Reine Grafik: Streckenführung, Fahrphysik und Kollisionen bleiben unverändert.

**Alle Racer detailueberholt (2026-12-14):** Auf Ultra traegt jedes Triebwerk zusaetzliche Wartungsmechanik - Getriebedeckel, verschraubte Verstaerkungsringe, seitliche Kuehlkassetten, unter dem Rumpf einen Radiatorstapel, einen Hydraulikblock und einen geoeffneten Kabelstrang. Die Lackhaut hat verschraubte Servicebleche, Gummidichtungen, Lueftungsgitter und mehrstufige Kratzer bis auf die Grundierung. Cockpits haben Renngurte, Sitzschienen und mechanische Instrumente; die Piloten tragen Telemetrie und Sauerstoffschlauch. Reine Optik: Masse, Kollisionsformen, Fahrverhalten und Schadensregeln bleiben unveraendert. Die zusaetzliche Mechanik erscheint auf Ultra; die normale Lacktextur verbessert alle Stufen.

**Tuning, das man sieht:** Jede der sieben Tuning-Größen baut ab Stufe 2 ein kleines und ab Stufe 4 ein großes Teil an (Nachbrennerring, Kompressorhutzen, Radiatoren, Steuerflächen, Repulsor-Pads, Doppelklappen, Reparatureinheit).

**Hangar & Tuning → Lack → Spinner:** Wähle Werk, Spirale, Warnring, Komet, Turbine oder Eiskern. Die Auswahl öffnet die Nahansicht des rotierenden Einlasses. Mit „Gesamtansicht“ siehst du wieder den ganzen Racer. Die Wahl wird je Pod gespeichert und ändert keine Fahrwerte. Spinner und Schaufeln drehen sich auf derselben Welle.

**Hangar & Tuning → Teile:** Vier Steckplätze bieten je zwölf Varianten einschließlich Werk bzw. Klar. Die Style-Teile ändern keine Fahrwerte. Gegner bekommen zufällige Kombinationen.

| Steckplatz | Neue Optionen |
|---|---|
| Finnen | Gleiter, Radiator, Orbit |
| Einlass | Visier, Wabe, Klammer |
| Düse | Schubgabel, Kühlrohre, Helix |
| Kanzel | Kupfer, Tiefsee, Opal |

**Lack der Teile:** Werk (Metall), Farbe 1, Farbe 2 oder eine eigene Farbe für die Gehäuse. Rippen, Leitungen, Gitter und Leuchten behalten ihre Farben.

- **Schadensmodell je Racer:** Stauchung und Verdrehung verformen Motorbänke, Cockpit und Klappen. Frontalstöße werfen den Pod weniger stark zurück. Jeder Pod ist an anderen Stellen empfindlich (z. B. Splitter-X: harte Nase, weiche Oberseite; Voltspire: schwache Hülle, aber hitzefest) und verliert eigene **Bruchteile**, wenn ein Triebwerk unter 50 / 35 / 20 % fällt – Flügelplatten, Finnen, Radiatoren oder Lüftungsteile. Jedes verlorene Teil kostet 5–10 % Haftung, Wendigkeit, Tempo, Beschleunigung, Bremse oder Kühlung (zusammen höchstens 15 % je Wert); Rammbug und Panzerschürzen fangen stattdessen Treffer ab, bis sie abfallen. Auch an der Felswand zählt, womit man trifft: frontal (steiler als 30° zur Wand) ist es die Nase – harte Nase und Rammbug helfen dann –, ein Streifer zählt als Seite. Reparieren (`R`) heilt die Triebwerke, die Teile kommen erst nach einem Respawn zurück. Die drei Lampen in jeder Schadensanzeige zeigen, was noch dran ist. Man sieht es auch am Pod: Flügel und Finnen reißen ab und fliegen als Blech in Pod-Farbe davon, Ringflügel verlieren Segmente, einzelne Triebwerke gehen aus, aber die Energiekopplung bleibt auch bei schwerem Schaden aktiv; Treffer hinterlassen Brandmarken mit blankem Metall. Im Hangar zeigt die **Schadens-Vorschau** (Regler in der Pod-Ansicht), was jeder Racer bei 50 / 35 / 20 % verliert. Auch den Gegnern sieht man ihren Zustand an: verrußte Triebwerke, fehlende Teile, schwache und stotternde Flammen. Hitze und Ruß wandern bei jedem Pod von der Düse nach vorn – auch über Flügel, Finnen und Klappen.
- **Hangar & Podracer:** 6 Lackiermuster (Klassik, Streifen, Flammen, Rennringe, Chevron, Rallye), 3 Finishes (Klarlack, Metallic, Matt) und 8 Vorlagen neben freier Farbwahl; individuelle Piloten-Spezies, seitengetrennte lose Schadensklappen und Hitzeflimmern auch hinter Gegner-Pods.
- **Größere Strecken:** alle 17 Kurse sind 7–17 km lang, mit S-Kurven, zwei weiten offenen Flächen je Strecke (bis über 100 m breit) und hohen Tunneln (27 m, Ando Prime 30 m).
- **Verzweigte Höhlensysteme:** auf Vulkanwelt (2 Gabelungen), Ando Prime, Kristallschluchten, Dschungelmond und Oovo IV (dort als Bergwerk) – eine durchgehende Höhle ohne Lücken, bis 45 m hohe Kammern, in denen die Piste breiter wird, Felssäulen, Leuchtadern und wieder zusammenführende Seitenröhren.
- **Untergründe, Seen und Plateaus (neu):** jede Strecke wechselt zwischen den Böden ihres Planeten – Sand, Fels und Dünen auf Tatooine; Schnee, Eis und Pulverschnee auf Ando Prime; Basalt, Lavakruste und Asche auf der Vulkanwelt; Waldboden, Schlamm und Kies im Dschungel; Strand, Riff-Fels und Plattform auf Aquilaris; Kristallfelder in den Kristallschluchten. Die offenen Flächen sind Seen (Eis, Lava, Methan, Sumpf, Spiegelsee, Meer) oder Felsplateaus. Jeder Boden fährt sich anders (Tabelle „Untergründe" oben).
- **Oovo IV:** Der Rundkurs führt auf 432 m durch **Block 07**, der Henker-Sprint auf 264 m durch den Gefangenentransfer von **Block 12**. Passiere die Schleusen, fünfstöckigen Zellenflügel, den Hof und die Kontrollbrücken. In den Schwerelosigkeitsröhren driften sechs größere, unterschiedlich geformte Asteroidentypen mit Kratern, Gesteinsadern und Mondstaub. Der Ringplanet, die Stationen und die Schlepperwracks bleiben erhalten.
- **Echte Foto-Texturen (neu: 15 PBR-Sets):** Fels, Klippen, Sand, Schnee, Eis, Lava, Asche, Waldboden, Schlamm, Kies, Riff, Mondstaub und Metallplatten stammen aus fotografierten Materialien mit echter Normal-Map (1024 px). Die Farbe passt sich weiter der Welt an.
- **HQ-Vegetation und -Felsen:** Urwaldbäume mit Blattwerk aus einzelnen Zweigen und fotografierter Rinde; Schneekiefern mit hängenden Nadelzweigen und Schneeauflage; Felsbrocken, deren Form der Textur folgt (Risse im Bild sind Risse im Stein); Kakteen mit Rippen und Dornen.
- **Sci-Fi-Ausstattung:** bündig eingelassene Licht-Leitstreifen an den Fahrbahnrändern (Oovo IV, Aquilaris, Malastare, auf allen Brücken und in jedem Tunnel), Holo-Tafeln, Schwebe-Baken, Energieleitungen und futuristische 3-Spur-Panzerschleusen.
- **Breitere Pisten & Renntechnik (neu):** alle Strecken sind 18 % breiter. Am Rand stehen Repulsor-Relaistürme mit gegenläufig drehenden Ringen, Patrouillen-Drohnen begleiten das Feld.
- **Offene Welten & Schluchten:** Barchan-Dünen und Kies-Wadis (Tatooine), Gletschergrate (Ando Prime), Karsthügel und Flussläufe (Dschungel/Malastare), glühende Lavarinnen (Vulkanwelt), Atolle und Felsnadeln (Aquilaris), dreistufige Horizont-Silhouetten, Talnebel und **ziehende Wolkenschatten**.
- **Mehrschichtiger Boden & Detail-Normalmaps:** Sand/Gras/Schnee wechselt mit **Kiesbanketten**, **Salzpfannen**, **gefrorenen Seen**, **Sümpfen**, **Lavakrusten mit glühenden Rissen** und geschichtetem Fels (Schnee-, Moos- und Sandauflage auf flachen Felsabsätzen); jede Welt hat eigene Nah-/Mitteldistanz-Normalmaps (Windrippel, Sastrugi, Humus/Wurzeln, Pahoehoe-Lava, Kristallfacetten, Strandsand) sowie Uferschaum am Wasser.
- **Detaillierte Fels- & Pflanzenformen (neu):** geschichtete Felsnadeln (Hoodoos) mit überhängenden Simsen und Schuttfuß, kantig gebrochene Felsbrocken, gestufte Tafelberge mit Erosionsrinnen, Urwaldriesen mit Brettwurzeln, Schirmkronen und Lianen, Schneekiefern mit hängenden Astetagen, facettierte Eis- und Kristall-Cluster, gerippte Saguaro-Kakteen. Fels zeigt natürliche Schichtung, Klüfte und Verwitterungslöcher statt eines Ziegelmusters.
- **Rennarchitektur (neu):** Startportal mit Fachwerk-Traverse, kannelierten Türmen, Abspannseilen und Zeitentafel; Dreibein-Energiemasten; Megastadt-Hochhäuser mit Rücksprüngen, Sky-Docks und Antennen; aufgerissene Pod-Wracks am Streckenrand.
- **Luftverkehr:** Alle Welten haben wieder Flugverkehr. An Verkehrsknoten sind mehr Frachter und Wolkenwagen unterwegs, an Außenposten kleinere Flotten. Die erste Flugstraße kreuzt den Blick von der Startgeraden. Die Schiffe folgen festen Routen in mehreren Höhen; Segelbarken bleiben entfernt.
- **Wasser- & Lavafälle:** animierte Kaskaden an hohen Schluchtwänden (Dschungel, Aquilaris, Ando Prime) und glühende Magmafälle (Vulkanwelt) mit Gischt-/Glutbecken und aufsteigendem Dampf.
- **Bewuchs mit LOD:** Gras, Schilf, Farne, Blumen, Agaven, bemooste Stämme, Büsche, Dornsträucher, Steine, Kiesel, Eissplitter, Kristalle, Leuchtpilze – im Wind wiegend, ferne Büsche mit nahtlosem Dither-LOD bis über 500 m.
- **Reagierende Tierwelt & Verkehr:** Vogelschwärme (inkl. auf Felsen sitzender Schwärme, die bei vorbeirasenden Pods auffliegen), vor Pods fliehende Bantha-Herden, Langhals-Riesen, Sandkriecher, Landgleiter, Himmelsverkehr, Patrouillenschiffe und Lastkähne – weichen Landmarken aus und haben eigene Umgebungsgeräusche.
- **Landmarken & Rauch:** Krayt-Drachen-Skelett, Feuchtfarm, Mos Espa, zerbrochene Raumschiffwracks, verbundene Forschungsstationen, Raffinerien mit Kugeltanks, Vulkane mit Lavastrom und Aschesäule, Stufentempel mit Feuerschalen, Steinkreis, Bohrinseln mit Helipad, gestreifte Leuchttürme, Gefängnistürme sowie wandernde Staub-, Schnee- und Methanteufel.

## Grafik-Einstellungen (Auswahl)

**Große Rennfelder:** Das Spiel spart Zeichenarbeit für verdeckte Streckenteile und fasst passende Metallflächen an den Gegnern zusammen. Du musst dafür weder die Geometriedetails noch die Sichtweite reduzieren. [Messungen mit zehn Gegnern](../../2026-12-23-rueckblick-und-licht.md).

**Vulkanwelt:** Auch bei Kaskadenschatten und lokalen Schattenlichtern bleibt der Boden neben der Strecke sichtbar. Nachts gibt es am Pod zwei Frontlichter und zwei feste farbige Positionslichter, keine weiße Blinklichtquelle über dem Cockpit. [Bilder und Prüfungen](../2026-12-19-vulkanwelt-oovo.md).

**Dynamik: Sand, Wasser, Lava** gilt ab dem nächsten Rennen. „Hoch“ schaltet die Felder für neue Profile ein, „Ultra“ wählt „Fein“. Ein bereits gespeichertes „Aus“ bleibt aus. Im Splitscreen sind die kameragebundenen Felder deaktiviert.

1. Auf **Magma-Inferno** und **Aschefall-Sprint** schieben beide Triebwerksbänke die Schmelze zur Seite. Aufgerissene Kruste leuchtet kurz heller und kühlt in der Strömung ab. Die Hitze-Regeln fürs Fahren bleiben gleich.
2. Auf **Boonta-Kessel** werden Sandfurchen bei höherem Tempo und mit Boost tiefer. „Fein“ bewegt auch die Geometrie. Auf dem **Frostspalt-Ring** sieht man die feineren Flocken im Schneefall und verdichteten Schnee am Boden der Gräben.
3. Unter **Spiegelungen (Screen Space Reflections)** sind die Spiegelbilder naher Pods und Baken auf Wasser weicher und auf Eis etwas stärker gefiltert. Auf Eis wird auch die gespiegelte Umgebung geglättet. Fahrzeuge, Lack und Metall selbst bleiben scharf. Die **Spiegelungs-Auflösung** ist unabhängig davon einstellbar.
4. Auf dem **Aquilaris-Küstenlauf** „Klar“ und „Gewitter“ vergleichen. Ein zweites Wellenfeld erfasst auch das Kielwasser weit vorausfahrender Gegner. Die Bugwellen sind kräftiger, längere Böen bauen höhere Wellen auf. Regen trifft Wasser und Fahrbahn. Spritzwasser zeichnet Tropfen und Laufspuren auf die Linse. Auf dem Methansee ist das regelmäßige grüne Raster entfernt.

- **Erreichbar** über „Einstellungen → Grafik & Ton" und im Rennen über **Pause (`Esc`) → Grafik-Einstellungen**. **Sofort wirksam:** alle Effekte (Bloom, Ambient Occlusion, God Rays, Unschärfe, Kino-Shader, Linseneffekte), Kantenglättung, Schatten, Textur-Filter, Volumetrie, Partikel, Wetter-Effekte, Sichtweite, LOD, Gegner-Pod-Detail, Render-Skalierung, Sichtfeld, Lautstärke. **Neustart des Rennens nötig:** Texturauflösung, Geometrie/Detaildichte, Tessellation, Dynamik: Sand, Wasser, Lava, Material-Optionen, Spiegelungen (SSR), Kaskaden-Schatten, Renderer.
- **Spiegelungen:** „Screen Space Reflections" spiegeln jetzt auch in Pfützen, auf nasser Fahrbahn und Eis (in „Hoch" und „Ultra" eingeschaltet). Die **Spiegelungs-Auflösung** ist einstellbar (35–100 %; „Hoch" und „Ultra": 100 %, bis 2026-11-25 waren es 75 % – ein gespeichertes Profil wird beim ersten Laden einmal entsprechend angehoben). Der Himmel, den Pods, Eis und Wasser spiegeln, ist doppelt so fein aufgelöst.
- **Voreinstellung „Ultra":** stellt jede Option auf ihr Maximum (nur Sichtfeld und Bloom-Stärke bleiben). Sehr leistungshungrig.
- **Neu:** LOD-Distanz (ab wann ferne Bäume/Felsen vereinfacht werden), Gegner-Pod-Detail (bis zu welcher Entfernung Gegner voll detailliert sind), Wetter-Effekte (Aus/Reduziert/Voll), Volumetrie (Nebelbänke und Lichtkegel).
- **Weitere Effekte:** Glitzer auf kristallinem Boden, weiche Rauch- und Staubkanten ab „Mittel“, feinere Schneeflocken in zwei Tiefen und Furchen in Sand und Mondstaub. Volumetrische Sonnenstrahlen benötigen eingeschaltete Schatten und „Voll + Sonnenstrahlen“ (Standard auf „Ultra“).

- **Schatten:** Ein weicherer Filter glättet die Sonnen- und Kaskadenschatten. Zwei farbige Lichtquellen folgen den Antrieben und wechseln in der Nähe von Tunnellampen zur Decke. Ab der Schattenstufe „3072 · 245 m“ werfen sie eigene Schatten (je 512 × 512, bei der höchsten Stufe 1024 × 1024).
- **Schatten-Sichtweite:** Schatten reichen je nach Schattenqualität 195 m, 245 m oder 295 m vor den Pod und laufen am Ende weich aus. Mit **Kaskaden-Schatten** (in „Ultra" eingeschaltet, sonst optional) reichen sie 700 m weit: bis rund 102 m scharf, dahinter weicher. Die weite Stufe kostet einen zusätzlichen Schattenpass in jedem zweiten Bild – nur bei Leistungsreserve einschalten.

| Schalter | Wirkung |
|---|---|
| Render-Skalierung | interne Auflösung (auf 4K/HiDPI bei ≤ 100 % automatisch für hohe FPS begrenzt, > 105 % natives UHD) |
| WebGL2 erzwingen | statt WebGPU |
| Static Batching | Streckengeometrie gebündelt (weniger Draw-Calls) – bei Grafikfehlern ausschalten |
| Ambient Occlusion (AO) | artefaktfreie Kontaktschatten an Kanten, Curbs, Klippenfüßen und Pods (bis 95 m) |
| Screen Space Reflections | optionale Echtzeit-Spiegelungen auf nahen Metall-/Glanzflächen (auf Hoch und Ultra an; ein separater Spiegel zeigt nahe Pods auf Seen im Einzelbild) |
| Detail-Dichte / Geometrie | Menge & Feinheit von Bewuchs, Sektor-Deko, Podracer-LODs und Gelände |

## Git: Stand und Sicherung

**Wiederaufnahme:** [STATE.md](../../../../STATE.md) und [HANDOFF.md](uebergabe.md) nennen den aktuellen Arbeitszweig. Der [Stand mit Rückblick und angepasster Beleuchtung](../../2026-12-23-rueckblick-und-licht.md) liegt auf `01a27797-6ac0-7995-9948-72b93020951f_Codex_05`, nicht auf dem Standardzweig. Bei einem neuen Klon `--branch 01a27797-6ac0-7995-9948-72b93020951f_Codex_05` angeben.

**Skill für weitere Projekte:** Den kompletten Ordner [`.skills/arena-wa-state/`](../../../../.skills/arena-wa-state) kopieren. [SKILL.md](../../../../.skills/arena-wa-state/SKILL.md) erklärt den Ablauf auf Englisch. Für neue Aufgaben die [Vorlage](../../../../.skills/arena-wa-state/STATE.example.md) statt des aktuellen Projektstands verwenden. Der optionale Selbsttest läuft ohne Netzwerk mit `python3 .skills/arena-wa-state/scripts/selftest.py`.

Alle Änderungen sind committet (Remote `origin` = `github.com/Cr0nFixXx/podracer`). Session 20 besteht aus zwei Teilen: **Strecken** (Branch `B`, per Pull Request #1 in `main`) und **Pods** (Branch `new_pods`, per Pull Request #2 in `main`). `main` enthält beide; die Weiterarbeit liegt im Zweig `dev`.

**GitHub ist die Sicherung.** Den Stand holen: `git clone https://github.com/Cr0nFixXx/podracer.git` (`main` = gemergter Stand, `dev` = Weiterarbeit). Fehlt im Arbeitsordner nur der Ordner `.git`: `npm run restore-git` holt ihn von GitHub (Zweig `dev`) – nie gepushte Commits sind dann weg, lokale Änderungen erscheinen als geändert. Ist `.git` noch da und nur beschädigt, repariert das Skript, was es kann, und löscht nichts (ein unbrauchbarer Ordner wird nach `.git.kaputt-<Zeit>` verschoben).

**Der versteckte Ordner `.git` fehlt im Download des Arbeitsordners.** Früher lag er deshalb als Textkopie im Repo (`.archiv/repo-sicherung/`, erneuert von `npm run save`). Diese Kopie stand auf Session 19 und ist seit dem 2026-11-22 gelöscht. Die Git-Historie behält sie: `git show ee3dc4b:.archiv/repo-sicherung/podracer-git.tar.gz.b64.txt`.

**`npm run save` ist seit dem 2026-11-22 abgeschaltet.** Der Befehl meldet das, bricht ab und ändert nichts. Grund: das Skript legte drei Kopien von `.git` an (gemessen: zusammen 123 MB) – der gesicherte Arbeitsordner der Sandbox darf aber nur 128 MB groß sein. Committen stattdessen: `git add <Pfade>`, `git commit`, `git gc --prune=now` (Regeln in `docs/regeln/git-sandbox.md`). Wieder einschalten: den markierten Block am Anfang von `tools/save.sh` löschen.

## Für Entwickler: Prüfbefehle

1. `npm run check` – Typecheck + Unit-Prüfungen (`tools/ci/unit.ts`) + Pod-Audit + Physik-Simulation aller 17 Strecken + Online-Server (`check:net`) (11 Pods, 45 s; kein Browser nötig; etwa 4 Minuten in der Zwei-Kern-Sandbox). Der Typecheck schließt `tools/ci` und `tools/harness` ein. Das Startfeld wandert je Strecke um drei Pods weiter, damit alle 14 gefahren werden; `ROSTER_OLD=1` fährt das alte Feld der ersten zehn Pods (Vergleich mit früheren Tabellen).
2. `npm run check:pods` – nur das Pod-Audit (ca. 6 s): baut jeden Pod ohne Browser, vergleicht Mesh- und Dreieckszahlen mit `tools/ci/pods-baseline.json` und prüft das Sichtmodell gegen die Kollisionsform und gegen die Hülle je Pod (`src/game/podHulls.json` – gegen sie werden Tunneldecken, Brücken und Bögen geprüft; das Modell darf höchstens 2 cm herausragen, die Hülle höchstens 9 cm größer sein). Nach einer Änderung an einem Pod-Modell die Hüllen neu messen: `HULL=write npm run check:pods`.
3. `npm run check:gpu` – lädt Strecken im Headless-Chrome mit WebGPU und meldet jeden Shader-/Konsolenfehler (braucht Puppeteer, siehe `docs/regeln/tests.md` → „Test-Setup"). Bei wenig Arbeitsspeicher: `TRACKS=1 QUERY='?tex=256' npm run check:gpu` (eine Strecke, kleine Texturen).
4. `npm run build` – erzeugt `dist/index.html` (eine Datei, läuft per Doppelklick). `npm run build:web` – erzeugt `build/` (mehrere Dateien für einen Webserver, `vite.web.config.ts`); ansehen mit `npm run preview:web`.
5. Pods ansehen: `npm run dev`, dann `http://localhost:5173/tools/harness/pods.dev.html` öffnen und in der Browser-Konsole z. B. `await sheet('front')` oder `await show(0)` aufrufen (Befehle im Kopf von `tools/harness/pods.ts`).
6. Strecken-Aufbau ansehen (Tunnel, Untergründe, Seen, engste Kurven): `npx esbuild tools/ci/info.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/info.mjs --log-level=error && node tools/ci/out/info.mjs frost`. Genauso gebaut werden `tools/ci/map.ts` (Karte einer Strecke von oben mit Streckenpunkten und Höhen, schreibt `tools/harness/out/map.html`) und `tools/ci/routes.ts` (wie viele Sekunden spart ein Gegner auf jedem Abzweig?) – beide mit dem Kürzel der Strecke als Argument, z. B. `node tools/ci/out/routes.mjs oovo`. Einzelheiten: `docs/regeln/tests.md`.
7. `npm run harness:build` – baut die Test-Seiten für den Headless-Browser (`tools/harness/out/`, auf jedem System; sie liegen nicht in Git).
8. `npm run server` – startet den Online-Server (`server/relay.mjs`, Port 8787 oder `PORT=…`): Räume mit Code, leitet Nachrichten weiter, liefert `build/` aus, wenn es gebaut ist.
9. `npm run check:net` – startet den Online-Server auf einem freien Port und spielt mit drei Verbindungen einen Raum durch (öffnen, beitreten, falscher Code, Nachrichten, Uhr, Sperre, verlassen, HTTP); ein paar Sekunden, Teil von `npm run check`.

**Auf GitHub** laufen `npm run check` und beide Builds bei jedem Push auf `dev` und bei jedem Pull Request nach `main` (`.github/workflows/check.yml`, unter „Actions"). Der WebGPU-Check läuft dort nur, wenn man den Lauf von Hand startet und das Häkchen setzt.

Begriffe des Projekts stehen in `CONTEXT.md`, grundlegende Entscheidungen in `docs/adr/`. Stand und nächster Schritt: `HANDOFF.md`. Regeln für die Arbeit am Code: `CLAUDE.md` und `docs/regeln/`. Was in welcher Sitzung gemacht wurde: `docs/verlauf/`.

## Bildnachweis

`wash` kombiniert die Sandtextur aus dem eigenen CODEX-01-Modell mit dem Sandscan unten.

1. **PBR-Texturen (CC0, gemeinfrei):**
   - [Poly Haven](https://polyhaven.com): `aerial_beach_01` (Sand), `sandstone_cracks` (Fels), `cliff_side` (Klippen, Höhlen), `mud_cracked_dry_03` (Plateau), `burned_ground_01` (Asche), `moon_02` (Mondstaub), `brown_mud_02` (Schlamm), `forest_floor` (Waldboden), `river_small_rocks` (Kies), `metal_plate_02` (Stationsdeck), `coast_land_rocks_01` (Riff).
   - [ambientCG](https://ambientcg.com): `Ice003` (Eis), `Lava001` (Lavasee und Lavameer), `Snow010A` (Schnee), `Snow008A` (Pulverschnee).
   - Neu laden und umwandeln: `python3 tools/photos/pbr.py` (braucht Pillow und Internet).
2. **Foto-Details von Pexels (freie Lizenz):** Fels – Alfo Medeiros, Rinde – Marina Leonova, Sand – Alejandro Henriquez, Boden – Engin Akyurt.

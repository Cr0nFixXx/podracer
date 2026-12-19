# DESIGN.md – Design Schema

Nach Thema geordnet. Hinter jedem Punkt steht die Sitzung, aus der er stammt (`S20 Pods`, `S19` … `≤ S9` = die ältesten). **Widersprechen sich zwei Punkte, gilt der jüngere.** Regeln für den Code stehen in `docs/regeln/`.

## 1. Leitbild
Episode-I-Racer: sonnenverbrannt, mechanisch, abgenutzt – **weit, plastisch und belebt**. Offene Landschaften mit dreistufigen Horizont-Silhouetten, gestufte Schluchten mit Wasser-/Lavafällen und Hängekabeln, reagierende Tierwelt. **Kein Filmkorn, kein überstrahlender Bloom.** *(≤ S9)*

## 2. Bedienoberfläche & HUD

**Arena (2026-12-13):** Im Hauptmenü steht der ausgewählte Racer vor der Rennstrecke, statt auf einer abgeschnittenen Drehscheibe. Eine freie Sichtlinie verbindet Einlass, Energiebogen, Leitungen und Cockpit. Tageslicht, Horizontreflexe und weiche Schatten binden ihn an die Kulisse. Die gelbe Markierung signalisiert die aktive Aktion. Unten rechts wechselt man den Pod, ohne den Hangar öffnen zu müssen. Auf schmalen Bildschirmen liegen Titel, Modell, Auswahl und Menü untereinander.
Leitidee: **Alles auf einen Blick, in jedem Fenster.** Kein Scrollen, keine abgeschnittenen Elemente; lieber Reiter und kompakte Zeilen als lange Seiten. *(S14)*

Schwarz/Dunkelbraun, Glas-Panels, Amber-Akzent (`#ffb040`), Orbitron + Rajdhani, abgeschrägte Ecken. HUD `FPS · WebGPU/WebGL2` + gecachte Offscreen-Minimap. *(≤ S9)*

| Thema | Regel | Stand |
|---|---|---|
| Layout | Inhalt wird als Ganzes skaliert (0,3× bis 2×) und zentriert; drei Spalten ab ~1024 px virtueller Breite, Hochformat zweispaltig | S14 |
| Streckenliste | eine Zeile je Strecke: Farbstreifen (Cyan = Rundkurs, Rosa = Sprint), Name, Planet · Typ klein darunter, Schwierigkeits-Rauten rechts | S14 |
| Filter | Typ als Schaltflächen, Planet als Auswahlfeld (eine Zeile statt Chip-Wolke) | S14 |
| Einstellungen | Reiter „Grafik & Ton" / „Steuerung"; im Pausemenü dieselben Grafik-Panels, mit Hinweis was sofort wirkt | S14 |
| Boost-Balken | unter dem Tacho; Cyan → Amber → Rot, Gefahrenzone schraffiert ab 80 %, „MAX" rechts, nach Überhitzung weiße Marke „BEREIT" bei 55 % | S14 |
| Schadensanzeige | linke Box = im Bild linkes Triebwerk, rechte Box = rechtes | S14 |
| Überziehen | HUD: weißer ablaufender Balken im Hitzebalken + Text; Triebwerke gelbweiß, viele Funken | S17 |

- **Eine Schriftgröße überall:** virtuelle Leinwand 1180 × 720 (bei breiteren Fenstern breiter), ein Skalierungsfaktor für Menü, Streckenwahl, Hangar, Einstellungen, Pause und Ergebnis. Jede Ansicht füllt die Leinwand: Kopfzeile (Titel links, Aktionen rechts), darunter drei Spalten mit Panels; die mittlere Spalte ist die Bühne (Karte, Pod-Vorschau) und nimmt den Restplatz. *(S15)*
- **Kompakte Bausteine:** Panel-Innenabstand 16 px, Regler 2-zeilig (Beschriftung + Wert, darunter Schieber), Schalter einzeilig, Listenzeilen einzeilig mit Farbstreifen. *(S15)*
- **Fluglage-Anzeige:** runder Künstlicher-Horizont-Stil in HUD-Cyan, unten links neben der Triebwerksanzeige. Pod-Symbol = zwei Triebwerkskreise + Cockpitpunkt; dreht mit der Rolle (gelb ab 45°), verschiebt sich mit Anheben/Neigen; grüner Pfeil oben = Anheben, roter unten = Neigen. Slide-Balken cyan → gelb, sobald der Exit-Schub bereitsteht. Ein Statuswort in Versalien darunter. *(S12)*
- **Wetterzeile:** klein, rechtsbündig unter der Karte, nur Text („Nacht · Gewitter") – kein Symbol-Zoo. *(S12)*
- **Steuerungs-Menü:** jede Aktion ist eine Kachel (Taste links in Amber, Bezeichnung rechts); aktive Eingabe = Amber-Rahmen, fehlende Belegung = roter Rahmen. *(S12)*
- **Splitscreen (2026-12-12):** zwei Ansichten, **übereinander** (Standard) oder **nebeneinander**, getrennt von einer schwarzen Linie von 2 px – kein Rahmen, kein Abstand. Jede Ansicht ist ein vollständiges Rennbild mit allen Effekten und einem eigenen HUD in derselben Gestaltung wie im Einzelspiel, auf ihre Hälfte skaliert (Bezug 1280 × 720, Faktor 0,45 … 1,6). Unter der Statusleiste steht klein in Versalien, wer fliegt: „SPIELER 1" in Weiß, „SPIELER 2" in Gelb (`#ffd166`) – dieselben Farben hat der Punkt auf der Minimap (der andere Spieler als Punkt mit Ring), der Punkt vor seinem Racer im Setup und seine Zeile im Ergebnis. Einzelspiel ohne Beschriftung. Eine Ansicht breiter als 16:9 behält den waagrechten Blick von 16:9 (sonst 140° Sichtfeld bei 32:9). Intro-Flug, Laden, Pause und Ergebnis bleiben bildschirmfüllend; geteilt wird bei „Rennen starten". *(2026-12-12)*
- **Setup im Splitscreen:** Titel „SPLITSCREEN"; statt „Startkamera" und „Dein Pod" ein Block „Spieler" – je Spieler Farbpunkt, Racer-Auswahl und eine kleine Geräte-Zeile („Spieler 1 · Tastatur + Gamepad 1", rot ohne Gerät); dazu „Hangar ›", „⇄ Tauschen" und „Bild: Übereinander | Nebeneinander". Hangar und Gamepad-Belegung haben im Kopf einen Umschalter „Spieler 1 | Spieler 2". Ist Splitscreen hier nicht möglich (nur WebGL2), ist der Knopf im Hauptmenü gesperrt und der Grund steht klein darunter. *(2026-12-12)*
- **Ergebnisliste:** ab 9 Zeilen kompakt – Pod-Name neben dem Piloten statt darunter, schmalere Zeilen –, damit auch 12 Zeilen (Splitscreen mit 10 Gegnern) ohne Verkleinern passen. *(2026-12-12)*
- **Online (2026-12-12):** eigener Bildschirm „ONLINE" in der Art des Setups – zwei Tafeln („Verbindung": Name, Server-Adresse, Racer · „Raum": „Raum öffnen", Code-Feld mit breit gesperrten Großbuchstaben, „Beitreten"); Fehler und Hinweise rot. Im Raum steht der Code im Titel („ONLINE · RAUM K7QX"). Der Host sieht das gewohnte Rennen-Setup mit einem Block „Spieler" statt Kamera und Pod; der Gast drei Tafeln: Spieler, die Strecke des Hosts (Karte, Werte), „Dein Pod" mit großem „Bereit". Jeder Platz ist eine Zeile mit Farbpunkt (Weiß, Gelb `#ffd166`, Türkis `#7ee8ff`, Rosa `#ff8fa3`), Name (eigener in Amber, „(du)"), Racer und Zustand („Host" amber, „bereit" grün, „wartet" grau); ein freier Platz gestrichelt mit „frei". Ergebnis online: dieselbe Liste auf allen Rechnern, ausgestiegene Spieler mit „ausgestiegen" statt Zeit, ein Knopf „Zur Lobby". *(2026-12-12)*

## 3. Racer (Pods)

**Arena, 22 Racer:** Der orange-weiße GPT-01 hat dunkle Axialverdichter, kupferne Kühlkreise und eine Kapsel mit seitlichen Winden. Der violett-goldene Silex V3 legt drei Schienen um einen offenen Kern und trägt ein geteiltes Cockpit mit Steuersegeln. Der türkisfarbene Nautil IX zeigt seine längs liegende Welle, offene Kolbenbänke, Leitungen und schmale Kiele. Die flache Nase und die außen liegenden Winden lassen beide Motoren im Blick. Bei der Quadra Lumber trennen freie Zwischenräume die vier Gondeln. Das Blitz-X bleibt ihr Erkennungszeichen.

**Bauteile:** An Flügeln, Finnen und Klappen endet der Materialquerschnitt mit einer feinen Kante. Tragende Gehäuse bleiben kräftig. Auf dem Triebwerksrücken sitzt ein flacher Sattel mit seitlichen Backen, Schelle und Dichtung. Nur das frei hängende Seil biegt sich, die Endhülsen bleiben an den Anschlüssen.

**Rotor und Klappen:** Das Muster sitzt auf dem Spinner, nicht auf den Schaufeln. Die sechs Optionen öffnen die drehende Nahansicht. Die größeren Steuerblätter unterscheiden sich je Triebwerk in Position, Höhe, Länge und Pfeilung. Ein kantiger Holm und schmale Streben machen die Lagerung lesbar. Die Klappen öffnen beim Lenken getrennt, beim Bremsen gemeinsam. Der Abstand zwischen den Gondeln bleibt auf die vermessene Hülle des jeweiligen Racers begrenzt.

**Stand 2026-12-15:** CODEX-01 (orange Doppelturbinen), Vesper K-6 (Sicheln) und Bastion R-4 (Doppelschächte) ergänzen das Feld. Zwölf Positionen pro Style-Slot inklusive Werk bzw. Klar. Spinner und Schaufeln bilden pro Triebwerk eine Einheit mit asymmetrischem Kontrollstreifen. Der Pilot folgt mit Blick und Oberkörper der Lenkung, seine Hände bleiben an den Hebeln. Drei in sich verformbare Bereiche pro Pod: Motorbank links, rechts und Cockpit. Das tragende Fahrgestell folgt weiterhin der Hover-Physik.

**Detailoffensive (2026-12-14):** Jeder Racer soll wie gewartete Technik aussehen, nicht wie eine glatte Huelle. Die gemeinsame Textur traegt Servicebleche, Dichtungen, Verschuesse, Kabel und Kuehlgitter. Lack plattet in Stufen ab: Klarlack, Farbe, Grundierung, Metall. Die physischen Anbauten folgen bei jedem Triebwerk demselben mechanischen Rhythmus: Getriebe oben, verschraubte Ringe, Kuehlerklappen seitlich, Radiator unten, Hydraulik hinten. Sie sitzen an vorhandenen Hardpoints und respektieren die Fluegel- und Duesenvarianten. Das Cockpit zeigt dieselbe Werkstattlogik mit Gurten, Schienen und Praezisionsinstrumenten. Details sind reine Optik.

**Kestrel VX-9:** Gelbe Einlassglocken, dunkle Bänder, zweistufiger Verdichter, frei liegende Leitungen und zwei nach außen geneigte Hecksegel. Luftsammler, Stabilisatoren und Diffusor sind Bruchteile. **Vanta Rift:** Weißrote Plasmaklauen umfassen violette Induktionszellen. Die schwebende Ringgondel greift das Motiv wieder auf. Auf Klauenverlust folgen der Ausfall des Hilfsbogens und abgerissene Gleitkufen. Beide haben eigene LOD-Silhouetten, Cockpits und Schadensmodelle.
### Cockpits, Triebwerke, Teile, Schaden (S20 Pods)

Leitidee: **Jeder Racer ist an seinem Cockpit erkennbar – auch als Silhouette.** Form zuerst, Kleinteile danach; kein Cockpit teilt sich mehr Wanne, Scheibe oder Heck mit einem anderen.

| Racer | Cockpit | Erkennungszeichen |
|---|---|---|
| Aurora XR-7 | schlanker Renn-Tropfen | flache Rundum-Scheibe, zwei Kopfstützen-Höcker, Canards wie die Triebwerksflügel, Kreisel-Stabilisator am Heck |
| Vrak Splitter-X | gepanzerter Kriegsschlitten | Überrollkäfig, Panzerblende mit Sehschlitz, Stoßzähne, zwei Auspuffrohre |
| Tenroc 6-Fach | lange Spindel | Glaskuppel, sechsarmiger Kabelverteiler („Spinne"), Fühler-Antennen |
| Quadra Lumber | fliegende Untertasse | volle Glaskuppel, vier Ausleger wie das Blitz-X, Lichtring am Bauch |
| Hollo Needle | Wurfpfeil | lange Nasensonde, hohe Finne, liegender Pilot unter schmaler Haube |
| Tyr Vespa | Wespen-Scooter | offener Sattelrahmen mit Lenker, gestreifter Hinterleib, Stachel |
| Beerak Fireflare | Kühler-Cockpit | Kiemen-Radiatoren an den Flanken, Kupferleitungen, Tanks und Schlote am Heck |
| Pagali Ironclad | Panzerturm | genietete Platten, Sehschlitze, aufgeklappte Luke, Stoßstangen |
| Mak Starling | Vogel | Schnabel, gepfeilte Schwingen, lange Rückenfinne, gespreizte Heck-Bremsklappen |
| Mandrel Ram | Planierraupe | V-Rammbug mit Warnstreifen und Räumgitter, Hydraulikstempel, Käfig |

**Die vier neuen Racer (Phase 3)** – jeder hat eine Triebwerksform, die es vorher nicht gab, und wiederholt sie im Cockpit:

| Racer | Triebwerke | Cockpit | Farben |
|---|---|---|---|
| Tarn Cyclone | kurzer, dicker Rumpf mit offenem 5-Blatt-Rotor in einem Schutzring (Lichtband, Warnstreifen), Auspuffstutzen wie ein Sternmotor | robuste Wanne mit Überrollbügel und Rundumleuchte, Doppel-Leitwerksträger, Kufen | Sand, Oliv, Bernstein |
| Lyss Halo-9 | schlanker Kern in einem großen Ringflügel mit Lichtbändern; Blitz springt von Ring zu Ring | Glastropfen in einem flachen Ring mit Lichtband, Chrombogen darüber | Eisweiß, Nachtblau, Türkis |
| Dorn Manta | flache Platte: Briefschlitz-Einlass mit Stauturbine, Schlitzdüse mit flacher Flamme, Rückenwulst, Doppelleitwerk, abgesenkte Flügelspitzen | flacher Pfeilschlitten, liegender Pilot, Deltaflächen, Doppelleitwerk | Schwarz, Gold, Glutrot |
| Quill Voltspire | Reaktor-Triebwerk: geschlossene Verkleidungen vorn und hinten (Kühlrippen, Kondensatorkästen), dazwischen ein dicht vergittertes Fenster auf die Plasmaspule mit drehendem Käfigläufer; Kastenholme, Kabelstränge, drei Elektroden je Flanke | Reaktorkugel: unten geschlossene Schale, oben Glaskugel im Reifenkäfig mit beplanktem Rücken, Gerätepaket hinter dem Sitz, Konsole am Stiel, hoher Entladungsmast | Indigo, Silber, Violett |

- **Erkennbarkeit aus der Ferne:** das Fern-Modell zeigt die Sonderform (Ring um Rotor- und Ringflügel-Triebwerke, flache Kiste beim Manta, Ring ums Halo-Cockpit).
- **Sichtachsen:** kein Bauteil in der Blickmitte der Cockpit-Kamera – die Käfigkugel hat ihre vorderen Reifen links und rechts wie A-Säulen; die drei Bögen der Voltspire liegen mindestens 2,5 m hinter der Triebwerksfront (freie Sicht von der Motorhaube).
- **Grenzen neuer Pods:** tiefster Punkt höchstens 1,9 m unter dem Pod-Ursprung, halbe Breite höchstens 4,6 m, Ringe höchstens 1,85 m Radius.
- **Cockpit-Höhe:** die Gondel reitet **über der Triebwerkslinie** – Wannenboden nie unter der Achse der unteren Triebwerke, Augpunkt mindestens 0,25 m über deren Oberkante. So hängt kein Cockpit im Abgasstrahl, die Kabel laufen flach nach vorn statt steil nach oben, und der Pilot blickt über die Triebwerke hinweg auf die Strecke. Bei Vier- und Sechsfach-Pods sitzt das Cockpit auf Höhe der Lücke zwischen unterer und oberer Reihe (Blick durch die Mitte).
- **Innenansicht (Kamera „Cockpit"):** man sitzt im Pod. Die Triebwerke liegen unter dem Horizont; beim Lenken steigt das kurvenäußere Triebwerk kurz ins Bild. Unteres Bilddrittel = Armaturenbrett (Rundinstrumente mit Zeiger, Balkenanzeigen, drei Warnlampen Boost · Hitze · Schaden), darüber Scheibenrahmen bzw. Käfig, voraus Triebwerke, Kabel und Blitz. Kopf und Rumpf des Piloten sind ausgeblendet, Unterarme und Hände an den Hebeln bleiben. Der Blick auf die Strecke bleibt frei: nichts Massives auf Augenhöhe (Panzerblenden lassen einen Sehschlitz). Die freie Sicht ohne Cockpit ist die Kamera „Motorhaube".
- **Triebwerke:** Einspritzring an der Düse, Verteilerkästen mit Statuslicht, Leitbleche an den Flanken, Griffbügel, Bremsklappen-Stempel; dazu je Pod ein eigener Anbausatz (Flügel-Endkappen, Ansaugdorne, Kühlschleifen, Rammringe, Schwanzfedern …).
- **Detailstufen:** Spieler-Pod immer voll; Gegner unter „Ultra" mit leichtem Cockpit (Silhouette + einfacher Pilot) und damit leichter als vor der Überholung; auf „Ultra" (Ziel: Gaming-PC) nahe Gegner mit vollen Details. Fern-LOD zeigt die Cockpit-Grundform (Kiste, Scheibe, Finne, Käfig) und jeden Energieblitz.
- **Piloten:** Hautfarbe je Spezies, Kragenring, Schulterpolster, Brustgerät.

**Tuning, das man sieht (Phase 4)** – Leitidee: **Man liest einem Pod an, was sein Besitzer getunt hat.** Jede Tuning-Größe hat ihren festen Platz am Triebwerk, damit sich die Teile nie in die Quere kommen und ein Blick genügt:

| Tuning-Wert | Platz am Triebwerk | kleines Teil (Stufe 2–3) | großes Teil (Stufe 4–5) |
|---|---|---|---|
| Höchstgeschw. | Düse | Düsenkragen mit Kupferring | Nachbrennerring mit Kühlrippen und zweitem Glühring |
| Beschleunigung | Einlasslippe | vier Stauhutzen | + zwei Kompressorhutzen mit Kupferleitung |
| Kühlung | Heck des Rumpfs | Kühlrippenring | + Radiatorplatten auf den Schultern mit Kühlmittelleitung |
| Wendigkeit | hinter dem Einlass / Düse | zwei Canards | + vier Steuerflächen mit Stellstangen |
| Traktion | Bauch | langer Repulsor-Streifen mit Kufen | + vier Ausleger-Pads |
| Luftbremse | Bremsklappen | Klappen 25 % größer | + zweites Klappenblatt, das weiter aufgeht |
| Reparatur | Flanken / Kabelpylon | aufgenietete Panzer-Doppler | + Reparatureinheit mit Gelenkarm und Statuslicht |

- **Farbe sagt, was es ist:** Tuning-Teile sind Technik (Stahl, Kupfer, dunkles Metall, Leuchtbänder). Flächen, die zum Pod gehören sollen – Canards, Steuerflächen, Panzer-Doppler und alle Finnen –, tragen die **Sekundärfarbe** der Lackierung.
- **Style-Teile:** je zwölf Optionen für Finnen, Einlass, Düse und Kanzel. Neu: Gleiter, Radiator und Orbit am Rücken; Visier, Wabe und Klammer am Einlass; Schubgabel, Kühlrohre und Helix an der Düse. Dazu Kupfer-, Tiefsee- und Opalglas. Die Gehäuse lassen sich lackieren, Glas bleibt ein eigenes Material. Keine Auswirkung auf die Fahrwerte.
- **Größe folgt dem Triebwerk:** alle Teile skalieren mit dem Rumpfradius; flache Triebwerke (Manta) bekommen flache Varianten (Leisten statt Ringe, Zahnleiste statt Krone). Nichts ragt tiefer als die Bodenklemme oder weiter als 0,55 m über die Kollisionsform.
- **Gegner** tragen ausgeloste Style-Teile, aber keine Tuning-Teile – so sieht jedes Startfeld anders aus, und der eigene Pod bleibt der am weitesten ausgebaute.

**Schaden, der zum Racer passt (Phase 5)** – Leitidee: **Ein Racer geht so kaputt, wie er gebaut ist.** Leichte Renner verlieren Flügel und Finnen (Haftung, Wendigkeit), schwere verlieren Panzerung oder Kühlung, Mehrmotorige verlieren einzelne Triebwerke, die Voltspire ihre Energiebögen.
- **Lesbar in drei Stufen:** jede Schadensanzeige hat drei Lampen (50 / 35 / 20 %). Fällt die Füllung unter eine Stufe, bricht genau ein Teil – mit Meldung, Schlag und Funken. Kein Teil hat eigene Lebenspunkte.
- **Mild:** ein Teil kostet 5–10 %, zusammen nie mehr als 15 % je Fahrwert. Der Pod bleibt fahrbar; man merkt den Schaden in schnellen Kurven und beim Beschleunigen, nicht auf der Geraden.
- **Schutzteile:** Rammbug (Mandrel Ram) und Panzerschürzen (Pagali Ironclad) kosten nichts, wenn sie fehlen – sie haben vorher Treffer abgefangen. Wer sie verliert, steckt danach mehr ein.
- **Wandtreffer:** womit der Pod trifft, entscheidet. Frontal (steiler als 30° zur Wand) zählt die Zone „Front", ein Streifer „Seite" – Rammbug und harte Nase helfen damit auch an der Felswand. Die Leitplanke tut nur weh, wenn der Pod tief fliegt; darüber fängt das Energiefeld ihn ohne Schaden ab. *(2026-11-22, Entscheidung des Nutzers)*
- **Reparatur ist kein Zurückspulen:** `R` heilt die Triebwerke, verlorene Teile bleiben bis zum Respawn weg.
- **Bruchteile:** Beim Abreißen bleibt die Stelle im Modell leer. Die tatsächlichen Bauteile behalten ihre Form und Verformung, taumeln mit einem Teil der Podgeschwindigkeit weiter und liegen nach dem Abprallen auf festem Boden. Flüssigkeiten, Abgründe und Schwerelosigkeit nehmen keine dauerhaften Ablagerungen auf. Bei 96 Teilen weicht zuerst ein ruhendes Teil.
- **Treffermarken und Dellen:** Je zwölf Ringe mit zwölf Punkten in beiden Motorbänken und im Cockpit erlauben lokale Falten, Verdrehungen und bleibende Schäden. Brandflecken mit blankem Metall in der Mitte markieren zusätzlich den Einschlag.
- **Explosion in Pod-Farben:** ein zerstörter Pod zerlegt sich in Platten seiner Erst- und Zweitfarbe.
- **Gegner zeigen ihren Zustand (Phase 7):** je Triebwerksseite Ruß auf dem Lack, unter 35 % schwächere, unter 15 % stotternde Flammen, dazu dieselben fehlenden Teile wie beim Spieler. So erkennt man im Zweikampf, wer angeschlagen ist – ohne Anzeige.
- **Hitze hat einen Ort:** Glut und Ruß laufen von der Düse nach vorn – auf dem Rumpf und genauso auf Flügeln, Finnen, Platten und Klappen. Ein Blech vorn am Triebwerk bleibt kühl, eines an der Düse glüht mit. (Vorher glühte jedes flache Teil wie die Düse.)
- **Treffermarken sitzen, wo der Treffer war** – auch bei 500 km/h in der Verfolgerkamera; eine Marke auf dem Triebwerk färbt eine Klappe nur dort, wo die Klappe wirklich liegt.

### Weitere Punkte

| Thema | Gestaltung | Stand |
|---|---|---|
| Hitzeglühen | beginnt an der Düse, wandert mit der Hitze nach vorn; dunkelrot → orange → gelbweiß; träge (Metall); ab 86 % Funken | S17 |
| Energieblitz | fein: haardünner Kern, vier dünne Bögen, die getrennt wandern und flackern; Quadra Lumber: zwei Blitze als X | S17 |
| Cockpit-Pendel | sichtbar, aber nie hektisch: max. ±1,9 m seitlich, unterdämpft (schwingt 1–2-mal nach) | S17 |
| Düsenklappen | 8–12 Lamellen am Triebwerksausgang, klappen beim Boost nach außen, Spitzen glühen orange | S16 |
| Energiekopplung | weißer Kern + zwei wandernde Gabel-Bögen + Flackern; deutlich heller als die Triebwerksflamme, aber schmal | S14 |

- **Podracer-Aufwertung:** 6 Lackiermuster × 3 Finishes (Klarlack, Metallic, Matt), Spezies-spezifische Pilotenköpfe/-Helme, Überrollbügel, Einlass-Statoren, Plasma-Koppler, seitengetrennt flatternde Schadensklappen und dezentes Hitzeflimmern auch hinter nahen Gegner-Düsen (weiterhin ohne aufgesetzte Nummernschilder). *(S19)*
- **Keine Schilder am Pod** (Startnummern wirkten aufgesetzt): Identität über Lackierung und Triebwerksglühen. *(S16)*
- **Boost:** Triebwerksklappen klappen ~30° auf, Nachbrenner-Kern, Hitzebalken steigt. *(S15)*

## 4. Flug, Steuerung & Kamera

**2026-12-16:** Langsame Hubbewegung, kurze Impulse und ortsfeste Bodenwellen überlagern sich. Federung und Cockpitpendel übertragen die Bewegung, keine zufällige Verschiebung des Auges. Der Boost baut Druck schneller auf, als er ihn abbaut. Schub, Düsenglut, Klang, Sprühfahne und Blickwinkel folgen dem Druck statt einem binären Schalter.
Leitidee: **Lenken hebt, Tasten neigen.** Der Pod kippt nie von selbst – jede Schräglage ist entweder die Straße (Überhöhung, Steigung) oder eine bewusste Eingabe. *(S10)*

| Manöver | Eingabe | Wirkung | Preis |
|---|---|---|---|
| Triebwerkshub | Lenken | äußeres Triebwerk +1,1 m, inneres −0,22 m, keine Kippung | – |
| Slide | Leertaste + Lenken | Haftung ×0,24, Gierrate ×1,16, Exit-Schub bis +7 m/s | Bremswirkung ×0,42 statt voller Luftbremse |
| Anheben | `↓` | +1,6 m Schwebehöhe, Sprung über eine Lücke 13–24 % weiter (bis 2026-11-25: ≈ 2×) | −20 % Haftung, ~10 %/s Tempo in der Luft |
| Neigen | `↑` | −0,45 m, +14 % Haftung, Landung in halber Zeit | weniger Bodenfreiheit |
| Rolle 90° | `←` / `→` | Breite bis 22 %, passt durch enge Lücken | Lenkung −40 %, fliegt höher |

| Thema | Gestaltung | Stand |
|---|---|---|
| Fahrgefühl | spürbar, aber fair: höchstens 25 % weniger Haftung (Eis) oder 8 % weniger Tempo (Sumpf); gilt für alle Pods; das HUD nennt Boden und Wirkung in zwei Wörtern | S20 Strecken |
| Schwerelosigkeit | der Pod schwebt auf der Achse der Röhre und hängt an ihr wie an einem Gummiband: Lenken und Steigen/Sinken verschieben ihn (zur Seite und nach oben bis 70 % des Radius, nach unten bis auf Schwebehöhe über der Fahrbahn – sie ist fest), losgelassen schnellt er zurück und schwingt leicht über; die Nase folgt der Röhre. Langsames Taumeln, Triebwerke wippen einzeln, weiteres Sichtfeld, Sternenstaub; Tempo spürbar höher. In der Röhre treiben einzelne graue Felsbrocken, ihr Rand leuchtet in der Farbe des Energiefelds – sonst wären sie im Dunkeln nicht zu sehen | 2026-11-23 (S16) |
| Ego-Ansicht | kein Cockpit-Rahmen, freier Blick auf Triebwerke, Leitungen und Blitz | S17 |

- **Kamera:** rollt nur 20 % der Pod-Rolle mit (Horizont bleibt lesbar, 90°-Rolle ≈ 18° Kamerarolle). *(S10)*
- **Intro-Flug:** vor dem ersten Start fliegt die Kamera in einer Endlosschleife über die Strecke – 20–35 m über der Mittellinie, im Tempo eines Podracers ohne Boost (145 m/s; bis 2026-11-25 etwa dreifaches Renntempo – dem Nutzer viel zu schnell), langsamer in engen Kurven (das Bild dreht höchstens 1,9 rad/s), leicht in die Kurve gelegt. Tunnel und Röhren werden durchflogen, Tore überflogen. Der Knopf „Rennen starten" ist sofort aktiv; danach harter Schnitt auf die Startaufstellung. *(2026-11-23)*
- **Drift:** der Pod darf weit quer stehen (bis ~50°), bleibt aber abfangbar; Staub-/Gischtfahne und seitliche Staubwolke machen den Drift sichtbar. *(S15)*
- **Start:** Feld bleibt die ersten Sekunden in Formation und fächert erst dann auf. *(S16)*
- **Aktive Triebwerks-Aufhängung:** Repulsor-Schwebehöhe 2,85 m + 5-Punkt-Bodenkollision (mind. 0,68 m Abstand über Straßenwölbung, Curbs und Rampen). Beim Lenken und Luftbremsen steigt das kurvenäußere Triebwerk dynamisch auf (~1 m, Nase leicht hoch), das innere taucht in den Scheitelpunkt (~0,5 m) – Energie-Binder und Steuerseile folgen live. *(≤ S9)*
- **Freie Sicht & klare Hindernisse:** Keine grauen Rauchschwaden aus intakten Düsen; Bodenstaub bleibt flach und transparent (im Windschatten < 24 m ausgeblendet). Streckenhindernisse (~7–8 je Strecke, ≥ 52 m Abstand) tragen leuchtende Boden-Warnringe, gelb-schwarze Warnflächen und hohe orange-rote Warnbaken. *(≤ S9)*

## 5. Strecken & Bauwerke

**Oovo IV:** Blauweiße Lichtbänder, nummerierte Tore und bernsteinfarbene Kontrollfenster markieren die Schleusen. Block 07 umfasst 18 Segmente, Block 12 elf. Hohe Wachtürme rahmen die Zufahrt. Fünf Zellenebenen, Stege mit Geländern, Kontrolltrommeln, Außenmauern und ein offener Hof prägen die Durchfahrt. Die vorhandene Fahrlinie bleibt bestehen.

**Kurven und Boden:** Sechs versetzt aufleuchtende gelbe Pfeile zeigen von der Kurvenaußenseite zum Ausgang. Längere, aufgeständerte Tafeln führen auch über offene Passagen. Geradeausmarken sind kühlblau. Am letzten Dünenpass-Abzweig zeigen hintereinanderliegende Lichtbögen die Tiefe des Stollens. Kurze Querrippen und Erosionsrinnen treffen auf mineralische Reliefs. Aufgelockerter Schutt folgt dem tatsächlichen Dreieck der Fahrbahn und bleibt ohne Kollision. Staub löst sich in einzelnen Wirbeln, statt gleichmäßig über die gesamte Fläche zu laufen.
Leitidee: **Der Boden erzählt den Planeten.** Eine Strecke ist kein einheitliches Band mehr: alle paar hundert Meter wechselt, worüber der Pod schwebt – und man sieht und spürt es. *(S20 Strecken)*

Leitidee: **Technik leuchtet schmal und bewegt sich.** Futuristisch wirkt nicht die Menge an Teilen, sondern Licht in Linien, das mit der Fahrtrichtung läuft. *(S16)*

### Untergründe, Seen, Welten
- **Naturboden hat Felsgrenzen, keine Leitplanken** (2026-11-22, Wunsch des Nutzers: offenere Abschnitte, keine abgesteckte Piste): Reihen einzelner Felsen im Gestein der Welt, ohne Leuchten, Randsteine und Reflektoren. Seit dem 2026-11-23 sind es einzelne Felsen statt eines Felsbands, und hinter der Reihe steht kein Felsmassiv mehr – der Blick geht ins offene Land. Technik (Geländer, Lichtbänder, Schilder) steht nur noch an gebauten Decks.
- **Naturboden hat keine Kante** (2026-11-23, Wunsch des Nutzers): der Boden der Piste läuft als Schulter über den Pistenrand hinaus, senkt sich auf das Gelände und dünnt dort aus. Wechselt der Untergrund, mischen sich beide mit weichen Rändern – der neue füllt zuerst die Mulden des alten. Sand und Schnee wehen als Verwehung gegen jede Grenze. Kein Übergang hat eine gerade Linie.
- **Jeder Boden fährt sich anders – deutlich** (2026-11-23, Wunsch des Nutzers): Fels und gebaute Piste greifen voll. Sand, Geröll und Asche sind etwas lose. Schnee ist rutschig, Dünen und Schlamm bremsen zusätzlich. **Eis ist Eis:** weniger als halbe Haftung, und wer einmal quer rutscht, rutscht lange weiter – auf dem Eissee lenkt man früh und sanft oder nimmt den Slide als Stilmittel. Die Zahlen stehen in der README.
- **Anbauteile sind lackierbar** (2026-11-25, Wunsch des Nutzers): ab Werk blankes Metall, auf Wunsch in Farbe 1, Farbe 2 oder einer eigenen Farbe. Lackiert wird nur das Gehäuse eines Teils – Kühlrippen, Kupferleitungen, Gelenke, Gitter und Leuchtstreifen bleiben Technik. So bleibt ein Teil als Teil erkennbar.
- **Sprünge sind kurze, flache Sätze** (2026-11-25, Wunsch des Nutzers: „reduziere die generelle Sprungweite – gerade bei Boost zu weit"): eine Rampe wirft jeden Pod gleich hoch, egal wie schnell er ankommt – knapp eine Sekunde in der Luft, 90–125 m bei vollem Tempo, 100–160 m mit Boost (vorher 160–310 m, mit Boost 250–570 m, mit Boost und Nase hoch über 600 m). Die Rampen sind dafür flach (2–2,6 m statt 4–6 m): der Pod verlässt sie ohne Knick in der Flugbahn. **Weitsprung und Abwurf (2026-12-12):** jede neu gebaute Strecke bekommt einen Weitsprung – Rampe 56 m lang, 6 m hoch, Lücke über 90 m; bei vollem Tempo geschafft, wer zu langsam ist, prallt an die Felswand der Gegenseite (die Gegenseite jeder Lücke über 50 m ist eine Klippe) – und einen Abwurf: die Strecke steigt sanft an, endet an einer Kante und geht 12–18 m tiefer weiter; der Pod landet rund 130 m dahinter ohne Schaden.
- **Rammen ist eine Waffe – für beide Seiten** (2026-11-25, Meldung des Nutzers: „Gegner nehmen keinen Schaden wenn ich sie ramme, nur ich"): der Gerammte zahlt das Dreifache des Rammenden, auf dem getroffenen Triebwerk. Wer rammt, entscheidet die Bewegung gegenüber der Strecke: wer quer hineinlenkt oder von hinten auffährt. Der Treffer ist am Gegner zu sehen (Funken, Stichflamme, Rauch, Treffermarke) und im HUD zu lesen (Name und Zustand).
- **Loser Boden zeigt, wer hier geflogen ist** (2026-11-23, Wunsch des Nutzers: „dezente Fahrspuren"): hinter jedem Pod bleiben zwei flache Streifen unter den Triebwerksbänken – etwas dunkler als der Boden, mit einer feinen dunkleren Linie an jedem Rand. Dezent: wo schon eine Spur liegt, kommt keine zweite darüber – die Ideallinie wird nicht mit jedem Pod dunkler. Die Spur entsteht sichtbar direkt unter den Triebwerken und wächst mit dem Pod mit – auch bei vollem Tempo sieht man sie in der Verfolger-Ansicht hinter dem eigenen Pod entstehen (2026-11-25). Im Sand (auch Dünen, Strand, Asche) verweht der Wind die Spur nach etwa 40 s, im Mondstaub bleibt sie das ganze Rennen. Nur Optik, keine Wirkung auf das Fahren.
- **Furchen und Sandschleier (Regler „Dynamik: Sand, Wasser, Lava“, auf „Hoch“ und „Ultra“ aktiv):** nahe der Kamera ist die Spur keine Farbe mehr, sondern Form – unter jeder Triebwerksbank eine glattgestrichene Mulde mit einem niedrigen Wall links und rechts, von der Sonne auf der einen Flanke beleuchtet, auf der anderen beschattet. Im Sand trägt der Wind erst die Wälle ab und füllt dann die Mulde; im Mondstaub bleibt jede Furche scharf stehen. Über Sand, Dünen, Asche und Strand treiben dünne helle Schleier aus Körnern mit dem Wind – weich und wolkig, nie als Striche; bei Sturm dicht, bei schwachem Wind kaum zu sehen. Nur Optik.
- **Wasser und Wetter:** Acht Wellenbänder laufen in verschiedenen Winkeln zum Wind. Ihre Kuppen werfen schmalere Lichtkanten als die Täler. Regenringe und kurze Kapillarwellen reagieren früher auf Böen als die Dünung. Sumpf, Methansee und Spiegelsee behalten ihre eigene Farbe und Unruhe. Jede Gondel drückt eine Mulde in die Fläche. Schaum zerfällt in Inseln, während Schwall, Tropfen und Sprühnebel verschieden schnell abziehen. „Ein“ verschiebt das Wasser, „Fein“ verdichtet zusätzlich das Gitter.
- **Lava:** Statt weißer Gischt schleudern die Düsen glühende Splitter und abkühlende Brocken aus. Zähe Basaltschollen bewegen sich mit der Schmelze. Glühende Fugen öffnen sich unter Scherung und schließen sich wieder. Das feste Krustenplateau bleibt vom Lavasee getrennt.
- **Schnee (2026-12-05):** es schneit fein und dicht – viele kleine Flocken verschiedener Größe statt weniger großer Scheiben, nah vor der Kamera einzeln zu sehen, in der Ferne ein Flirren aus Tupfern. Bei Tempo werden sie zu kurzen Strichen, die auf einen zufliegen; nie so lang, dass es wie Regen aussieht. Vor hellem Himmel und Schnee sind die Flocken leicht schattig, vor Dunklem weiß. Über Schnee und blankes Eis fegt der Wind weiße Schleier (Schneefegen), hinter den Racern stieben Eiskristalle auf.
- **Pulverschnee ist Tiefschnee, kein Bodenbelag** (2026-11-23, Wunsch des Nutzers: „viel höherer Schnee, richtig 3D"; Entscheidung „dynamische Höhe 1–3 m"): Schneewehen von 1 bis 3 m, vom Wind schräg über das Feld gezogen, mit scharfen Graten. Kuppen sind hell, Mulden etwas blauer – so liest man die Höhe auch bei trübem Licht. Ein Pod schneidet in einer Überfahrt einen Graben bis fast auf den Boden: steile Wände, daneben eine aufgeworfene Schulter, der Boden des Grabens bläulich und glatt, tiefe Gräben innen dunkler. Vor den Triebwerken stiebt der Schnee als Bugwelle nach oben und zur Seite (bläulich-grauer Schleier mit weißen Brocken), feiner Pulverschnee bleibt hängen. Im Graben eines anderen ist man schnell, im frischen Schnee langsam. Nichts ist verschüttet: am Tor, an den Feldenden und um Hindernisse liegt der Schnee flach. Nur auf den Pulverschnee-Feldern – normaler Schnee bleibt flach. (Vorstufe vom 2026-11-22: 58 cm Schneedecke mit gepressten Spuren.)

| Thema | Gestaltung | Stand |
|---|---|---|
| Passagen-Rhythmus | allgemeine Passagen wechseln etwa alle 500 m zwischen zwei bis drei Böden der Welt; gebautes Renndeck nur an Start/Ziel, Brücken, Tunneln, Rampen und Zero-G-Röhren | S20 Strecken |
| Übergang | Naturboden löst sich über 30 m fleckig in den nächsten auf, nie mit hartem Schnitt; wo das Renndeck an einen See stößt, franst es über 26 m aus | S20 Strecken |
| See-Passage | die offene Fläche **ist** die Oberfläche: eben, bis über 100 m breit, kein Geländer. Rand = schlanke Baken mit Leuchtkopf in `barrierColor`; das Ufer ragt immer über die Flüssigkeit | S20 Strecken |
| Flüssigkeiten | Eissee: blankes dunkles Eis, spiegelt den Himmel · Lavasee und Lavameer: flüssige Schmelze – dunkle Haut mit hellen, fließenden Glutadern, darunter schimmert die Glut durch; zwei Lagen treiben gegeneinander (seit 2026-11-23, vorher sah der See wie Kruste aus) · Methansee: gelbgrün, milchig · Sumpf: dunkles Wasser mit Algenflecken · Spiegelsee: fast schwarzviolett, glatt · Meer: der Ozean von Aquilaris selbst | S20 Strecken |
| Plateau | heller, rissiger Lehmboden; am Rand fällt eine Felskante 17 m ab | S20 Strecken |
| Lavakruste | fester Boden: dunkle Basaltplatten, in den Fugen glüht es orange – stellenweise, wo die Kruste dünn ist. Nichts fließt (seit 2026-11-23, vorher lag hier das Foto der fließenden Lava) | 2026-11-23 |
| Oovo IV | Terrassierte Einschläge, Mondstationen und Wracks. Die Strecke verläuft durch nummerierte Schleusen und zwischen zwei Zellenflügeln. Die sechs Asteroidenformen tragen rotierende Mineraladern und Krater. Nur der räumliche Ringplanet steht am Himmel. |
| Malastare | Metall-Renndeck mit Lichtlinien statt Schotter – Industrie-/Raffineriewelt | S16 |
| Malastare – Wetter | düster (rund 30 % weniger Licht als die anderen Welten hatten), der Himmel schmutzig gelbgrün. Es regnet Methan: giftgrüne Tropfen, grün-gelber Dunst, grüne Nässe und Pfützen, grüne Linsentropfen, grünliche Blitze. Ein Boost im Regen zündet ihn: grüne Flammenfahnen hinter den Triebwerken | 2026-11-23 |

### Tunnel & Höhlen

| Thema | Gestaltung | Stand |
|---|---|---|
| Tunnel-Gewölbe | Superellipse: fast senkrechte Wände, breite flache Decke – auch am Rand bleibt Luft. 27 m hoch (Ando Prime 30 m). Die Kamera bleibt immer im Gewölbe. Die Decke hält jeden Pod mit seiner eigenen Form draußen: geprüft wird die Hülle um das Modell – Triebwerksspitzen, beide Triebwerksseiten, Cockpit –, so wie der Pod gerade in der Luft liegt (Nase hoch, gerollt, Triebwerk angehoben, Cockpit ausgeschwungen). Das gilt für Pods in der Luft; wer auf den Repulsoren fährt, wird nie heruntergedrückt. Brücken, Tore und Bögen über der Strecke schlagen einen Pod um dieselbe Hülle herunter | S20 Strecken |
| Stollen und Erzkaverne (Oovo IV) | ein Bergwerk im Mond, kein Stationsbau: innen der geschichtete Fels des Mondes im gelben Licht von Natriumlampen (das einzige warme Licht dort), Stahlbögen alle 24 m, gelbe Leitstreifen am Wandfuß, keine Tropfsteine. Außen eine **Halde**: ein rauer Felsrücken von Fuß zu Fuß, das Portal ein Stahlrahmen im Fels. Von außen ist alles kalter grauer Mondfels – das warme Licht sieht man nur durchs Portal | 2026-12-05 |
| Höhle | ein durchgehender Raum ohne Lücken. Kammern öffnen sich nach oben (bis 45 m) und zur Seite (die Piste wird breiter). An Gabelungen verschmelzen beide Röhren zu einer Halle mit Felspfeiler | S20 Strecken |
| Standard-Tunnel | „unterirdisch": Röhre unter einem Erdwall (Böschung bis zum Gelände), geschlossene Portalwand, oben ein befahrbares Deck mit Fahrbahn-Belag und zwei schmalen Leuchtkanten | S17 |
| Unterwassertunnel (Aquilaris) | Stahl-Caisson, der an der Wasserlinie ins Meer abtaucht; innen Fensterbänder auf beiden Flanken zwischen Stahlrippen, Blick ins Blau mit Kaustik, Lichtstrahlen und Fischen; 26 m hoch (`SEA_ROOF`, früher 9 m), als Nebenstrecke (**Seeröhre**) 21 m | S17; 2026-12-08 |
| Höhle (Magma) | raue, unregelmäßige Felsröhre mit Stalaktiten und Glutadern, sparsame Lampen, zwei offene Lichtschächte; 11 m unter Gelände | S17 |
| Tunnel | Halbellipse über die ganze Breite, 12 m hoch, Stahlrippen alle 24 m, Deckenlampen, Leitstreifen, wuchtige Portalrahmen; folgt der Kurvenüberhöhung | S16 |

- **Hohe Tunnel & verzweigte Höhlen:** Luftige Querschnitte (Maße und Profil seit Session 20: siehe oben). Höhlenkammern weiten sich mit modelliertem Felsboden, Leuchtadern und Stalagmiten; an Gabelungen teilt ein Felspfeiler mit Doppel-Leuchtpfeil den Weg in zwei vollwertige Röhren, die sich wieder vereinen. *(S19)*
- **Höhle:** Folge von Kammern statt gleichförmiger Röhre – Decke wölbt sich in jeder Kammer hoch; Felssäulen stehen frei in den Kammern, Stalagmiten säumen den Rand. (Die offenen Lichtschächte zwischen den Kammern sind seit Session 20 entfallen: die Höhle ist durchgehend.) *(S18)*

### Brücken, Kreuzungen, Profil, Rhythmus

- **Nebenstrecken (Oovo IV, 2026-12-05):** lange Wege neben der Hauptstrecke, auf eigener Ebene – jede Oovo-Strecke hat zwei, 1,5 bis 2,4 km lang. Die **Hochbahn** ist ein Stationsdeck auf Stelzen, das frei über den Mond und über andere Fahrbahnen hinwegführt (mindestens 30 m Luft darunter): weit, hell, mit Kisten als Hindernissen. Der **Stollen** ist das Gegenteil: eng, niedrig (21 m), dunkel, mit Felspfeilern mitten im Weg. Beide sind kürzer als die Hauptstrecke und sparen, sauber geflogen, zwei bis fünf Sekunden – wer sie nimmt, tauscht Sicherheit gegen Zeit. Die Gegner entscheiden an jeder Gabelung und in jeder Runde neu, die besseren Piloten öfter für die Nebenstrecke: das Feld teilt sich. Auf Karte und Minimap sind Nebenstrecken violett, Abkürzungen bernsteinfarben, Höhlenabzweige cyan.
- **Nebenstrecken auf allen Welten (2026-12-05, Auftrag „alle Strecken … wie Oovo IV"):** jede überarbeitete Strecke hat zwei Nebenstrecken von zwei verschiedenen Arten. Dritte Art neben Hochbahn und Stollen ist die **Seitenschlucht**: eine eigene, enge Schlucht abseits der Hauptstrecke, offen zum Himmel – auf Wüsten- und Felswelten das Naheliegende. Jede Gabelung ist mit Pfeiltafel und Flutlicht angekündigt; das Flutlicht brennt außerhalb von Oovo IV nur bei Dämmerung und Nacht.
- **Tatooine – Aufbau der drei Strecken (2026-12-05, eigene Entwürfe):** Der **Boonta-Kessel** ist eine große Acht mit zwei Kehrschleifen, das Viadukt liegt über dem eigenen Canyon-Tunnel (13,4 km, drei Kreuzungen); Seitenschlucht und Hochbahn umgehen je eine Schleife. Der **Dünenpass** führt als Sprint von den Hochplateaus hinab durch zwei Schleifen über und unter der eigenen Bahn zum Zielsprung (13,7 km); Seitenschlucht und Stollen. Die **Mos-Espa-Arena** ist eine Achterbahn: Helix über dem eigenen Tunnel, Wüstenschleuse, Grand-Prix-Brücke (13,5 km); die Hochbahn steigt von der ersten Kurve 70 m über Schlucht und Helix, der Stollen kürzt den Westbogen ab.
- **Oovo IV – Aufbau der beiden Strecken (2026-12-05, eigene Entwürfe):** Das **Gefängnis** ist ein Kleeblatt: drei Schleifen, die sich in der Mitte dreimal auf zwei Ebenen kreuzen – man fliegt über und unter der eigenen Strecke hindurch und sieht das Feld auf der anderen Ebene. Der **Henker-Sprint** führt vom Orbitaldeck hinab in die Grube (80 m Höhenunterschied), in einer Schleife, die sich selbst überquert, über drei Abgründe. Beide wechseln zwischen Enge (Schwerelos-Röhren, Tunnel, Erzkaverne, Stollen) und Weite (Kraterebene, Hochbahn).
- **Ando Prime – Aufbau der beiden Strecken (2026-12-05, eigene Entwürfe):** Der **Frostspalt-Ring** (15,0 km, drei Kreuzungen) legt eine hohe Nordschleife zweimal über die eigene erste Gerade und eine Gletscherbrücke über den Rückweg vom Eissee; das Pulverschneefeld liegt in der Ostschleife, die Eishöhle vor der weiten Westkehre. Die Seitenschlucht schneidet quer durch das Innere dieser Kehre, die Hochbahn steigt von der Spitze der Ostschleife auf die Nordschleife. Der **Heulerschlucht-Sprint** (14,8 km, drei Kreuzungen) fällt 116 m: Eissee in der ersten Kurve, drei Schleifen über- und untereinander, am Ende ein U-förmiger Kessel mit dem Pulverschneefeld. Die Hochbahn steigt 72 m und überquert drei Fahrbahnen, der Stollen führt quer über die offene Seite des Kessels – wer ihn nimmt, lässt den Tiefschnee aus.
- **Vulkanwelt – Aufbau der beiden Strecken (2026-12-08, eigene Entwürfe):** **Magma-Inferno** (14,8 km, drei Kreuzungen) ist ein Plateau, durch das eine L-förmige Klamm schneidet: der Hinweg läuft unten durch die Klamm, der Rückweg oben auf dem Plateau und überbrückt sie dreimal – man sieht das Feld unter sich durch die Schlucht fliegen. Lavasee im Südosten, Aschefeld im Norden, das Höhlensystem im Westbogen. Die **Lavaröhre** (ein Stollen) führt unter dem Ufer des Lavasees hindurch, die Hochbahn gerade über das Plateau, bis 57 m über dem Start. Der **Aschefall-Sprint** (14,8 km, vier Kreuzungen, neu) fällt 122 m die Vulkanflanke hinab: eine erste Schleife unter der Startgeraden hindurch, dann der Rand eines Kraters mit dem Aschefeld, der Lavasee, und zurück quer über den Kraterboden, zweimal unter der Randstraße hindurch. Die Seitenschlucht schneidet die erste Schleife ab, die Hochbahn fliegt über den Kraterrand statt durch den Tunnel darunter.
- **Dschungelmond – Aufbau der beiden Strecken (2026-12-08, eigene Entwürfe):** Der **Dschungelfluss-Sprint** (14,35 km, drei Kreuzungen) folgt einem Fluss vom Hochland ins Delta, 104 m hinab mit einem Anstieg von 40 m in der Mitte: die erste Schleife kommt unter ihrer eigenen Einfahrt zurück, die Viadukt-Schleife steigt und fliegt hoch über die Flussschlucht, durch die sie kam (das Kennzeichen der alten Strecke), der letzte Abstieg taucht unter der ersten Geraden hindurch. Die Hochbahn steigt bis 80 m über den Urwald und kreuzt die Hauptstrecke dreimal, die Seitenschlucht kürzt einen weiten Bogen ab, mit Ausgucken auf ihren Rändern. Der **Kronendach-Ring** (neu; am 2026-12-12 zum zweiten Mal neu gezeichnet, 15,63 km, vier Kreuzungen – die „Krone" vom 2026-12-11 sah aus wie ihr Name, zu einfach und spiegelgleich) ist ein verschlungenes Knäuel ohne Figur: vom Start im Westen um den schmalen Westbogen mit dem Sumpf, im S quer durch die Mitte nach Südwesten, über ein Viadukt zum Weitsprung über die Schlucht, durch die Südschleife mit der Kiesfläche, im zweiten S zurück durch die Mitte (zweimal unter dem ersten hindurch), der Abwurf in den Ostbogen mit der Wurzelhöhle und seinen Buchten, von Osten unter der eigenen Bahn zurück zum Start – jede Kreuzung auf einer anderen Höhe. Der Kronenpfad schlängelt sich als Steg in den Wipfeln durch den Ostbogen (im Ostbogen die Wahl: unten durch die Höhle oder oben über den Kronenpfad), der Wurzelstollen quer durch die Südschleife, die Farnklamm am ersten S vorbei. Nebenstrecken sind hier technisch, nicht nur kürzer: Wellen mit engen Bögen.
- **Aquilaris – Aufbau der beiden Strecken (2026-12-08, eigene Umrisse):** jede Strecke hat einen eigenen, klar unterscheidbaren Umriss; ein neuer wird vor dem Bau mit der Übersicht aller Strecken verglichen (`docs/regeln/strecken.md`). Der **Küstenlauf** (14,99 km) ist ein **Kleeblatt** über dem Ozean: drei Inselschleifen – Hafen mit halbrunder Bucht, Riff mit Rampe und Meeresfläche, Lagune mit hoher Randstraße – um ein Dreieck aus Hochstraßen mit geraden Seiten; jede Hochstraße beginnt als obere Fahrbahn einer Kreuzung und endet als untere der nächsten (drei Viadukte). Die Seebrücke fliegt über die Hafenbucht, die Seeröhre taucht unter der Lagune ab. Der **Hufeisenriff-Sprint** (12,40 km, neu) ist ein **Hufeisen** um die Perlbucht: links eine Klippenstraße um eine Riffinsel, die Bucht als Halbkreis über dem Meer, rechts eine Korkenzieher-Locke – erst unter sich hindurch, dann über das eigene Viadukt zurück –, zum Schluss der Zielsprung. Der Riffkanal schneidet gerade durch die Insel, die Seeröhre unter der Bucht hindurch.
- **Kristallschluchten – Aufbau der beiden Strecken (2026-12-11, eigene Umrisse; am 2026-12-19 beide neu gezeichnet – der Spitzbogen mit Querbalken und das Sechseck mit zwei Wendeln vom 2026-12-11 waren zu einfach: 45 % bzw. 51 % gerade Stücke):** keine Figur, je ein Weitsprung (114 m), je ein Kehrtunnel im Fels, je drei Nebenstrecken. Der **Prismen-Ring** (16,36 km, vier Kreuzungen) ist ein **Berg**: vom Startfeld im Südwesten in den Südwesthaken mit dem Spiegelsee am Außenbogen, drei Kehren hinauf, jede eine Etage höher (die Ostkehre im Fels ist der Kehrtunnel, die Westwende führt über das Plateau mit dem Kristallfeld, auf Kehre 3 der erste Abwurf), unter der Gratstraße in die Gipfelschleife durch den **Kristalldom** (die Höhle), über die eigene Bahn hinaus, die Ostflanke entlang, über den Grat (Weitsprung, Grattunnel) und der Sturz quer unter allen drei Kehren hindurch (der zweite Abwurf oben), Sprung 2, das letzte S. Die Splitterklamm kürzt den Südwesthaken ab, die Gratbahn als Steg die Westwende (sie endet auf Kehre 3, nicht am Gipfel), der Prismenstollen den Grat mit Weitsprung und Grattunnel. Der **Kristallschlucht-Sprint** (16,04 km, drei Kreuzungen – an jeder ist die untere Bahn ein Tunnel) ist eine **Schluchtenkette bergab**, vom Startfeld auf 60 m zum Ziel auf 8 m: zwei Kehren mit einer Schikane dazwischen, Bahn 3 über das Kristallfeld, der **Schwanenhals** (eine Schleife nach links, der Kehrtunnel in seiner Delle), der tiefe **Sack** weit im Süden (Sprung 1, Viadukte über den Heimweg), der Nordlauf, die Abwurf-Gerade, die **Wendel** (die Wendelhöhle: ein Kreis von 316 m Radius, der sich 38 m hinabwindet und unter der eigenen Einfahrt hinausführt), die Westausbuchtung mit dem Spiegelsee, der Weitsprung und heim nach Osten im Zickzack zweimal unter dem Sack hindurch, der Sprung vor dem Ziel. Die Kehrenklamm kürzt von Kehre 2 bis zur Schwanenhals-Geraden ab, der Kristallstollen den Schwanenhals samt Kehrtunnel, die Schluchtbahn läuft als Steg vom Grund des Sacks 30 m hoch über den Heimweg und die Westseite des Sacks, durch die Lücke zwischen Nordlauf und Wendel und am Abwurf vorbei.
- **Malastare – Aufbau der beiden Strecken (2026-12-11, eigene Umrisse; am 2026-12-12 beide neu gezeichnet – die eckige Spirale und das Kreuz vom 2026-12-11 waren zu einfach – fast nur Geraden und rechte Winkel, das Kreuz zu symmetrisch):** keine Figur, je vier Kreuzungen der eigenen Bahn, je ein Weitsprung und ein Abwurf, je drei Nebenstrecken. Der **Malastare-100-Sprint** (14,43 km) ist ein **Geflecht aus drei Bahnen**, die sich umeinander winden: Bahn 1 vom Start im Westen in Wellen nach Osten (Sprung, Viadukt, langer Tunnel in der Schlucht, unter Bahn 2 hindurch, auf Viadukten um die Ostschleife), Bahn 2 zurück nach Westen (Weitsprung zum Methansee, rechter Winkel nach Süden, die Westausbuchtung, die Haarnadel durch den Sumpf), Bahn 3 im Süden wieder nach Osten (Abwurf hinter der Haarnadel, Sprung, das S durch die Ostschleife unter zwei eigenen Bahnen hindurch ins Ziel). Die Raffineriebrücke fliegt über die Ostschleife und das S, der Förderstollen schlängelt sich in langen Wellen durch die Mitte des Geflechts, die Sumpfklamm führt an der Innenseite der Haarnadel hinab. Das **Methan-Derby** (15,58 km) ist ein **Knoten**: vom Startfeld im Südwesten über zwei Viadukte, der Nordbogen mit der Gasspeicher-Kaverne, Methansee und Weitsprung, um die Ostspitze in den Kringel (eine Schleife mit Sprung, die über ihre eigene Einfahrt zurückkommt), die Querfahrt nach Westen mit dem Abwurf, das Westohr mit Sprung und Sumpf, die Diagonale zurück – jede Kreuzung auf einer anderen Höhe. Die Pipeline-Trasse führt an der Südwestecke vorbei über die Querfahrt, die Nordklamm kürzt den Nordbogen ab (Höhle, See und Weitsprung bleiben auf der Hauptstrecke), der Pumpstollen läuft in einer Welle durch das Innere des Westohrs.
- **Oovo IV – ein Gefängnis, das zuschaut (2026-12-05):** an der freien Strecke steht etwa alle 560 m ein **Wachturm** (27–63 m hoch, blaugrauer Stahl, Kanzel mit kaltem Fensterband, rotes Blinklicht). Sein **Suchscheinwerfer** streicht mit einem kaltweißen Kegel über die Fahrbahn; fliegt ein Pod durch sein Stück, schwenkt der Lichtfleck auf ihn und hält ihn fest – den Spieler zuerst. Das ist die Beklemmung dieser Welt: man wird gesehen. Die Gabelungen der Nebenstrecken stehen im **Flutlicht** (kalt an der Hochbahn, natriumgelb am Stollen) und sind mit einer violetten **Pfeiltafel** angekündigt. Die Lichter bleiben schmal und kalt, nichts überstrahlt: der Kegel ist dünn, der Fleck hellt den Boden auf, statt ihn zu überdecken.
- **Oovo IV – Mondstaub (2026-12-05):** über dem Mondstaub zieht jeder Pod zwei feine Staubfahnen – überwiegend Körner von 6–13 cm, von denen die Hälfte in der flachen Sonne glänzt, dazu kleine Schleier und wenige weiche Ballen. Der Staub wirbelt um die Fahne (die beiden Triebwerke gegenläufig, am Boden nach außen), sinkt in der geringen Schwerkraft langsam und bleibt fünf Sekunden als dünner Dunst über der Straße. Er nimmt das Licht des Ortes: grau in der Sonne, natriumgelb im Bergwerk, kalt im Stationstunnel. Aus der Ferne ist die Fahne eines Gegners ein weiches Band, auf Shaderdetail 1 bis 260 m, auf „Ultra“ bis 385 m mit weicher Ausblendung. Nie Rauch: kein Ballen deckt mehr als 20 %, nichts überstrahlt. **Im Bergwerk hängt Staub in der Luft:** feine Körner, die fast stillstehen und im Licht der Natriumlampen warm leuchten – im Vorbeiflug kurze Striche, an denen man die Tiefe der Höhle und das Tempo sieht.
- **Alles unter einer überhöhten Fahrbahn folgt der Überhöhung** (Pfeilerkappen, Träger). Ein waagerechter Balken sticht in der Kurve durch die Fahrbahn. *(S20 Strecken)*
- **Über-/Unterführungen:** Wo sich eine Strecke kreuzt (≥ 35 m Höhenabstand), trägt die obere Piste einen abgeschrägten Stahl-Hohlkasten mit Querträgern, seitlichen Leuchtstreifen, Widerlagern und Zwillingspfeilern; die untere führt durch einen 20-m-Unterführungstunnel oder frei unter dem Viadukt hindurch. Auf Karte und Minimap hebt eine dunkle Kontur die Brücke ab. *(S19)*
- **Rhythmus einer Strecke:** enge Passagen (Schlucht, Tunnel, Höhle) wechseln mit S-Kurven und zwei **weiten offenen Flächen**, auf denen das Feld auffächern kann. Tunnel sind lang genug, um als eigener Abschnitt zu wirken (≥ 260 m). *(S18)*
- **Schrägkurven:** Überhöhung proportional zur Krümmung, bis ≈ 21° bzw. 6,2 m Außenkante; der Pod legt sich mit der Straße, nicht durch Lenken. Überhöhung = mehr Haftung, also schnellere Kurven. *(S10)*
- **Steigungen:** zwei lange Wellen je Strecke (±15 m, ±6,5 m). Kuppen lassen Pods abheben – dort entscheiden Anheben/Neigen. Start, Ziel, Rampen, Lücken, Zero-G-Röhren und Über-/Unterführungen bleiben wie entworfen. *(S10)*

- **Tatooine am Renntag (2026-12-05):** am offenen Streckenrand stehen **Rennlager** – Wimpelmasten in Segeltuch, Ocker, Rost und Indigo, dazwischen eine Lichterkette, ein gestreiftes Sonnensegel, Rundzelte, Feuerschalen. Auf den Rändern der Schluchten stehen **Ausgucke**: eine Reihe Wimpelmasten mit Lichterketten und Feuerkörben, die man von unten gegen den Himmel sieht. Am Tag ist das Farbe und Bewegung (die Wimpel einer Welt wehen alle in dieselbe Richtung), bei Nacht sind es warme Lichtpunkte über der dunklen Schlucht und Feuerschein auf dem Sand. Nichts davon überstrahlt, nichts hängt über der Fahrbahn.
- **Ando Prime – Expedition im Eis (2026-12-05):** dieselben Plätze wie auf Tatooine, anderes Zeug: die **Rennlager** sind Schneekuppeln mit einem niedrigen Vorbau, aus dessen dunklem Eingang warmes Licht fällt, dazu Fässer, Kisten, eine Feuerschale und Masten aus Metall mit Wimpeln in Orange, Rot, Gelb und Blau; die Lichterketten leuchten kaltweiß, eisblau, bernstein und seegrün. Das Warme (Feuer, Türlicht) steht gegen das Kalte (Schnee, Eis, Lampen) – das ist die Stimmung dieser Welt. An der offenen Strecke stehen **Schneestangen**: orange-schwarz gestreift, mit einer Lampe obenauf, links bernstein und rechts seegrün wie Backbord und Steuerbord. Die Lampen blitzen nacheinander auf, ein **Lauflicht**, das der Strecke doppelt so schnell vorausläuft wie ein Pod fliegt – es zeigt bei Nacht und im Schneetreiben, wohin die Strecke führt. Bei Nacht steht **Polarlicht** am Himmel: drei Vorhänge, unten scharf und grün, nach oben violett auslaufend, in Strahlen gezogen, langsam wandernd. Es bleibt weit unter der Helligkeit, ab der etwas überstrahlt, und verschwindet hinter Wolken.
- **Vulkanwelt – Vulkanwache (2026-12-08):** jede Straße dieser Welt läuft auf einem Damm zwischen zwei Lavagräben; alles am Streckenrand steht jenseits davon, mindestens 44 m vom Fahrbahnrand. Die **Rennlager** sind Schutzbunker – halbe Tonnen aus dunklem Beton mit Rippen, im dunklen Eingang kaltes Licht, eine Lampe über der Tür –, davor eine Reihe aus drei **Hitzeschilden** aus Goldfolie, schräg nach hinten gelehnt, dazu Fässer, Kisten, eine Feuerschale, Masten aus dunklem Stahl mit Wimpeln in Silber, Signalgelb, Schwarz, Signalrot und Weiß. Die Lichterketten leuchten kaltweiß, eisblau, blassgelb und grün: das einzig Kühle in einer roten Welt. Neben der offenen Strecke stehen **Glutkegel**, 7 bis 28 m hoch – schwarze Schlacke (so dunkel wie der Basalt), die zum ausgefransten Kraterrand hin dunkelrot wird, im Krater glühende Wände und Lava, Glutadern die Flanken hinab. Über jedem Krater steht ein Glühen, das langsam atmet, und eine **Lavafontäne** wirft glühende Brocken, die steigen und fallen. Der Krater zeigt sich 7–12 m über der Fahrbahn, damit man ihn über den Graben hinweg sieht. Nichts davon überstrahlt (Farben ≤ 2,1), nichts steht auf oder über der Fahrbahn.
- **Dschungelmond – Dörfer des Flussvolks (2026-12-08):** statt Rennlagern stehen **Pfahldörfer** am Streckenrand: eine oder zwei **Pfahlhütten** auf Stelzen – das Land neben der Straße liegt meist Meter tiefer, die Stelzen heben den Boden etwa auf Fahrbahnhöhe, so dass man von der Strecke die Hütte sieht und nicht nur ihr Dach –, mit Wänden aus Rohr, einem steilen zweistufigen Dach aus Palmblättern mit einem Stoffband, Leiter, Laterne und warmem Licht in der Tür. Zwischen den Hütten liegt ein **Einbaum** auf zwei Stämmen, dazu Feuerschale, Körbe, Kisten und Bambusmasten mit Wimpeln; die Laternenketten leuchten bernstein, pink, jade und weiß. Neben der offenen Strecke stehen **Leuchtpilze** in Büscheln – ein großer, der 5,5–8,5 m über die Fahrbahn ragt, zwei kleine –, junge Verwandte der Riesenpilze dieses Mondes: ein breiter Hut auf einem Stiel, kein Schirm auf einem Stock. Die Lamellen leuchten jade oder violett (die Farbe wechselt alle fünf Büschel), eine Lampe unter dem Hut atmet langsam, und **Leuchtsporen** treiben aus dem großen Pilz nach oben. Am Tag glimmt das nur (Lampe 22 %, Sporen 30 %); bei Nacht zeigen die Büschel, wohin die Strecke führt. Nichts davon ist ein echtes Licht, nichts steht auf der Fahrbahn.
- **Aquilaris – Küste mit Fahrwasser (2026-12-08):** statt Rennlagern stehen **Posten der Küstenwache** am Strand (nie auf Grund tiefer als 1,2 m über dem Meer): weiß gestrichene Masten mit Wimpeln in Segeltuchweiß, Türkis, Koralle und Marineblau und Lichterketten, zwei dreieckige **Sonnensegel** auf ungleich hohen Pfosten – das niedrige zur Straße –, ein oder zwei an Land gezogene **Seezeichen** auf ihrem Gestell (Schwimmkörper unten in der Farbe des Fahrwassers, oben weiß, Toppzeichen Tonne rot / Kegel grün, die Lampe blinkt noch), ein Boot mit weißem Rumpf auf zwei Stämmen, Feuerschale, Fässer und Kisten. Neben der offenen Strecke stehen etwa alle 120 m **Leuchtbaken**, abwechselnd links und rechts wie an einem Fahrwasser: **rot mit Tonne links, grün mit Kegel rechts** in Fahrtrichtung – weiße Säule auf einem Betonsockel, zwei Bänder, Galerie, Toppzeichen, Lampe; 9–11,5 m über dem Fahrbahnrand, der Fuß darf im Flachwasser stehen. Jede Lampe blitzt **doppelt** (zwei kurze Blitze, etwa alle drei Sekunden), jede mit eigener Phase. Die Seeröhren sind dieselben gläsernen Caissons wie der Unterwassertunnel. Nichts davon überstrahlt (Farben ≤ 2,1), nichts steht auf der Fahrbahn.
- **Kristallschluchten – Schürfer und Wegkristalle (2026-12-11):** statt Rennlagern stehen **Schürferlager** am Streckenrand – ein schlanker **Bohrturm** auf einem Maschinenhaus, mit zwei Eisenbändern, Turmrolle und Ausleger und einer roten Lampe, die zweimal blitzt und pausiert; eine oder zwei **Wohnkapseln** (sechseckige Trommeln auf vier Beinen, ein farbiges Band, erleuchtete Tür, Rampe, Schüssel); offene **Kristallkisten** voll leuchtender Rohkristalle; Glutschale, Fässer, Kisten, Masten aus hellem Stahl. Die Wimpel sind Limette, Weiß, Petrol, Kupfer und Graphit – Limette ist die eine Farbe, die diese violette Welt nicht hat; die Lichterketten leuchten limettenweiß, eisblau, warmweiß und magenta. Neben der offenen Strecke steht etwa alle 72 m ein **Wegkristall**: etwas GEMACHTES, kein weiterer natürlicher Kristall (die gibt es als Deko, Bodendecker und Wahrzeichen schon) – ein einzelner geschliffener sechsseitiger Kristall, aufrecht in einem Sockel aus dunklem Metall mit drei Klauen, violett oder eisblau in Folgen von vier, 5,5–8 m über der Fahrbahn. Jede Facette hat ihre eigene Schattierung. Sein Leuchten schwillt an und ab in einer Welle, die mit 60 m/s **gegen das Rennen** läuft – ein Pod trifft etwa alle zwei Sekunden einen Kamm –, und um jeden steigen vier Funkel auf. Am Tag glimmt er nur (10 %); bei Nacht ein weicher Hof ohne harten Kern. Der erste Wurf war zu hell (weiße Obelisken mit Hof vor dem Sonnendunst) – jetzt bleiben die Farben unter 1,0 (Lampen ≤ 2,1). Nichts davon ist ein echtes Licht, nichts steht auf der Fahrbahn.
- **Malastare – Pumpstationen, Gasfackeln, Irrlichter (2026-12-11):** statt Rennlagern stehen **Pumpstationen** der Methan-Arbeiter am Streckenrand: zwei Masten aus verwittertem Stahl mit Lichterkette und Wimpeln in Rostorange, Signal-Limette, Creme und Petrol; an der Stelle des dritten Masts der **Fackelturm** – ein sich verjüngendes Rohr aus dunklem, rostigem Stahl mit Streben, Galerie und aufgeweitetem Brenner, daneben ein farbiger Abscheider; seine orange Flamme ist das Feuer der Station (Glühen und Feuerschein am Boden, keine Glutschale). Dazu ein oder zwei **Kugeltanks** – facettierte Kugeln auf sechs Beinen mit farbigem Band, Leiter, Ventildom und ruhiger Bernsteinlampe; auf tiefem Grund stehen sie hoch wie Wassertürme – und **Ventilkreuze** mit limettengrünem Handrad und einer grünen oder bernsteinfarbenen Drucklampe zur Straße. Rohre sind dunkler rostiger Stahl, nicht helles Holzbraun. Neben der offenen Strecke steht etwa alle 72 m eine **Gasfackel**: ein Rohr aus einem Betonkegel mit einer kleinen BLAUEN Methanflamme, 3,2–4,6 m über der Fahrbahn. Auf Sumpf und Methansee brennen **Irrlichter** – kleine blaue Flammen auf der Fläche, neben der Fahrbahn und draußen auf der Flüssigkeit. Blau gegen das Grün dieser Welt: grüne Lichter gingen in den grünen Sporen der Luft und dem limettengrün leuchtenden See unter. Das Glühen der Fackelflamme bleibt klein (am Tag sonst eine weiße Kugel); Farben ≤ 2,1, Drucklampen ≤ 1,0. Nichts davon ist ein echtes Licht, nichts steht auf der Fahrbahn außer den Irrlichtern auf den Seebecken.

### Leitsystem & Technik am Streckenrand

| Thema | Gestaltung | Stand |
|---|---|---|
| Licht-Leitstreifen | 0,5 m breit an beiden Fahrbahnrändern, Farbe = `barrierColor`, Grundhelligkeit 55 %, Lichtpuls alle 28 m läuft mit ~42 m/s voraus | S16 |
| Holo-Tafel | 8,4 × 3,5 m, additiv, Rahmen + umschaltende Glyphen-Blöcke, Scanlines, leichtes Flackern; auf schlankem Projektormast, 20° zur Fahrbahn gedreht | S16 |
| Schwebe-Bake | kleiner Leuchtkörper mit Ring auf dünnem Stiel, paarweise alle 50 m | S16 |
| Energieleitung | Rohr Ø 1,6 m neben der Strecke, Halter zur Fahrbahnkante, Leuchtmuffen; wechselt alle ~520 m die Seite | S16 |
| Mechanik | dunkles Metall, schmale Leuchtstreifen in `barrierColor`, sichtbare Bewegung (gegenläufige Ringe, Rotoren) | S11 |

- **Leitplanken-Energiefeld:** H-Träger-Pfosten mit Außenstreben, Doppelplanken, darüber dezente TSL-Plasmafläche mit Scanlines und bis zu 4 gleichzeitigen Schockwellen-Ringen bei Wand-/Feldkontakt. *(≤ S9)*
- **Startportal:** Fachwerk statt Vollbalken, Türme kanneliert mit Kragenringen, Akzentfarbe = `barrierColor` nur als schmale Linien. *(S9)*
- **Fahrbahn & Schluchten:** Doppel-Turbinenspuren, Teerfugen/Spurrillen/Gletscherrisse, Themen-Curbs, 11-stufige Schluchtwände mit Felspfeilern, Hängekabel mit Baken, Doppelpfeiler-Viadukte mit Hammerkopf-Trägern, Stahl-Widerlager an Abgründen, Tunnel-Stützrippen, Oovo-Schottringe, Boonta-Startportal mit Rennleitung & überdachten Tribünen, Reparaturbuchten mit animierten Chevrons & Tesla-Spulen. *(≤ S9)*

### Set-Pieces, Hindernisse, Trümmer

- **Futuristische Schleusen (statt Fallgitter):** 3-spurige Panzerschleuse mit Überkopf-Kammer, hydraulischen Verbund-Schotts, Plasma-Dichtnaht und dezentem Warn-Energiefeld; seitlich wachsen Fels-, Gletscher-, Kristall- oder Stations-Monolithen organisch in die Landschaft. *(S19)*
- **6 Set-Piece-Typen:** `rotor` (Drehbalken), `gate` (3er-Fallgitter), `arch` (Einsturz-Felsbogen), `icefall` (berstende Gletscher-Eisbrücke), `boulder` (springende Felsbrocken aus Schluchtrinne), `bridge` (gegenläufige Schwenkbrücken-Ausleger). *(≤ S9)*
- **Trümmer:** immer deckend und kantig; verschwinden durch Schrumpfen, nie durch Transparenz. *(S15)*

| Thema | Regel | Stand |
|---|---|---|
| Zerstörbares | nur Kleines (Kisten, Felsen bis ~2,9 m): Trümmerwolke in Bodenfarbe, Funken, dumpfer Schlag; Großes bleibt hart | S14 |
| Trümmer | zerbröseln langsam (schrumpfen + sinken über ~3 s), nie plötzliches Verschwinden; eine Schikane bleibt | S14 |
| Banner | Unterkante ≥ 16 m über der Fahrbahn; Traversen sind massiv | S14 |

## 6. Landschaft & Leben

**2026-12-16:** Die Dschungelsilhouette besteht aus überlappenden Schirmkronen, darunter gebogene Stämme mit Brettwurzeln, Fächerpalmen und niedrige Rosetten. Wind bewegt die Blattspitzen stärker als die Basis. Schiefer, Kappen, Basaltsäulen und Küstenstufen unterscheiden die Welten auch aus der Ferne.
Leitidee: **Silhouette vor Textur** – jede Form muss aus 300 m als Gestein, Baum oder Bauwerk lesbar sein; keine glatten Drehkörper, keine Kugel-Blobs. *(S9)*

| Asset | Formregeln | Varianten |
|---|---|---|
| Felsbrocken | Rauschkörper, von 9 Spaltebenen gekappt (plane Bruchflächen), flache Standfläche, flat-shaded | 3 |
| Felsnadel (Hoodoo) | 8–11 Schichten, harte Lagen kragen aus, weiche weichen zurück; Erosionsrillen; Schuttfuß; Deckstein; leichte Neigung | 3 |
| Tafelberg | Schutthalde → Klippe mit Rinnen → Bank → Klippe → Plateau; gelappter Grundriss | 2 |
| Urwaldriese | 5–6 Brettwurzeln, gebogener Stamm, 4 Astgabeln, 6–10 flache Kronenlappen + Büschel, Lianen; unten dunkel, oben sonnig gelbgrün | 2 |
| Schneekiefer | 4–6 sternförmige, hängende Astetagen; Schnee nur auf Oberseiten (seit Session 20 durch die HQ-Kiefer ersetzt; diese Form bleibt nur für Umgebungen ohne Canvas, z. B. Node-Audits) | 1 (Höhe variiert) |
| Eis / Kristall | 5–8 sechseckige Prismen mit exzentrischer Spitze, Bruchstücke am Fuß, flat-shaded, leicht emissiv | 2 |
| Saguaro | 8 Rippen, runde Kuppe, 2–3 aufgebogene Arme | 2 |

**Flugverkehr:** Die erste feste Route liegt im Blickfeld der Startgeraden. Verkehrsknoten bekommen je nach Detail und Streckenlänge bis zu 42 Objekte inklusive Tafeln und Logen. Auf den anderen Welten verkehren vier bis vierzehn Schiffe auf gestaffelten Routen, ohne die früheren Segelbarken.

| Asset | Wo | Formregeln | Bewegung |
|---|---|---|---|
| Leichter Frachter | Tatooine, Tafelberge | Untertasse, zwei Mandibeln nach vorn, Cockpit-Röhre allein an Steuerbord, Radarschüssel, blaues Triebwerksband am Heck | folgt einer von bis zu drei festen Routen und neigt sich in der Wende |
| Zuschauer-Loge | Tatooine, Tafelberge – an der Start-Geraden | ovale Schwebeplattform mit Brüstung, sechs Zuschauer, Steuerpult | steigt 9–17 m auf und ab |
| Wolkenwagen | Aquilaris | zwei orange Kapseln mit dunkler Kanzel, Triebwerk dazwischen | schnelle Flugstraße mit Kurvenneigung |
| Transporter | Aquilaris | weiße Muschelschale, bunte Frachtkisten darunter, Triebwerke am Heck | eigene langsamere Flugstraße |
| Holo-Werbetafel | alle Welten, nach Dichte | schwebender Projektor-Balken, darüber eine durchscheinende dunkle Scheibe 25 × 14 m mit Rahmen, Zeichen und Schrift in Licht; vier Motive | flackert leicht |

Die Flughöhe berücksichtigt alle überquerten Fahrbahnen, Nebenstrecken und hohen Geländeobjekte. Tafeln und Logen bleiben außerhalb von Tunneln, Rampen, Lücken und Schwerelosigkeitsröhren. An Land werden Fächerpalmen nur in passenden Biomen eingesetzt, nicht auf Malastare.

| Thema | Gestaltung | Stand |
|---|---|---|
| Schneekiefer (HQ) | hängende Nadelzweige in Quirlen, Schnee auf den Oberseiten, dunkler Stamm mit Rinde; aus der Ferne Kegel-Etagen gleicher Silhouette | S20 Strecken |
| Felsbrocken (HQ) | kantiger Bruchkörper; das Relief folgt der Textur (Riss im Bild = Kerbe im Stein); große Bruchkanten hart, verwitterte Flächen weich schattiert | S20 Strecken |
| Kaktus (HQ) | Rippen dunkeln ins Tal ab; auf jedem Rippenkamm helle Areolen mit Dornenfächer | S20 Strecken |

- **Baum (HQ):** Silhouette aus Schirmkronen bleibt; die Oberfläche besteht aus erkennbaren Zweigen mit Einzelblättern (hell- bis dunkelgrün gemischt), der Kern dahinter ist dunkel, der Stamm trägt fotografierte, leicht bemooste Rinde. Aus der Ferne wechselt der Baum auf glatte Kronenlappen gleicher Form. *(S18)*
- **Dichte:** mit der Streckenlänge wachsen Felsen, Bäume, Landmarken mit; nahe der Fahrbahn bleibt die Sicht frei. *(S18)*
- **Fels-Textur:** horizontale Sedimentbänder dominieren; Klüfte sind verzerrt und nur lokal offen; Feinschichtung + Tafoni-Löcher. Kein regelmäßiges Blockraster. *(S9)*
- **Bewuchs:** 25 Typen (inkl. Agaven, bemooste Baumstämme, 9-wedelige Farne, 6-blütige Blumen); 150-m-Zellen; Büsche/Sträucher wechseln ab ~165 m per Dither-Crossfade auf 6-Dreieck-Impostors bis 540 m. *(≤ S9)*
- **Leben:** alle Kreisbahnen meiden Landmarken; Bantha-Herden fliehen bei Pods < 125 m; ufer-/streckennahe Vogelschwärme sitzen auf Felsen und starten aufgeschreckt; Langhals-Riesen, Sandkriecher (mit beleuchteter Brücke), 3-Düsen-Gleiter, Lastkähne, Himmels-/Patrouillenverkehr. *(≤ S9)*

### Gelände-Schichten & Detail-Normalmaps (`terrainMaterial`, `textures`) (≤ S9)

| Schicht / Kanal | Kachel | Wo | Quelle |
|---|---|---|---|
| Boden (Sand/Schnee/Dschungel/Basalt) | 30 m | überall | Basis (`map.a` = Höhe, `normalMap.a` = Rauheit) |
| Kies / Wadi-Geröll | 7,2 m | Bankette 2,5–15 m, Wadis, Hangfüße, Flecken | `aSplat.x` + Höhe |
| Becken | 17,5 m | flache Senken ≥ 30 m (Salzpfanne, Eissee, Sumpf, Lavakruste) | `aSplat.y`, nur flach |
| Fels (4-Band-Schichtung + Absätze) | 25 m | Hänge > ~19 %; flache Simse tragen Schnee/Moos/Sand | Neigung + Höhe |
| Kamm- & Uferzone | Welt | gebleichte Dünenkämme/Schneegrate (`aSplat.z`), nasser Strand + Schaum / Lavaglut an `waterY` | `aSplat.z`, `waterY` |
| Weltspezifische Detail-Normalmap | 9,5 m & 1,75 m | Mittel- (≤ 240 m) & Nahbereich (≤ 56 m) | `detailNormalTexture(kind)` |
| Wolkenschatten | 520 / 1500 m | überall (auch Wasser, Straße, Klippen) | `theme.clouds × 0.45` |

| Welt | Detail-Map | Besonderheiten Gelände / Wasser |
|---|---|---|
| Tatooine / Mesa | `dunes` (asymmetrische Windrippel + Quarz) | Barchan-Dünen, Kies-Wadis, Salzpfannen mit Wulsträndern, Stufen-Mesas |
| Ando Prime | `sastrugi` (Windrillen + Eiskristalle) | Gletschergrate, gefrorene Seen, Schneeauflage auf dunklen Felsabsätzen, Schmelzkaskaden |
| Dschungel | `humus` (Wurzelgeflecht + Lehm) | Karsthügel, Flussarme, moosige Schluchtsimse, Schlucht-Wasserfälle mit Gischtbecken |
| Malastare | `humus` | glänzende Methan-Sümpfe, olivgrüne Hügel, Sinterkrater-Geysire |
| Vulkanwelt | `lava` (Pahoehoe-Stricke + Schlackeporen) | Basaltsäulen, Lavakrusten, treibendes Magmameer, glühende Schlucht-Lavafälle |
| Kristall / Aquilaris | `crystal` / `beach` | Kristall-Spaltstufen / Atoll-Inseln, Felsnadeln, Uferschaum, Küsten-Wasserfälle |

## 7. Umwelt: Tageszeit, Wetter, Licht

**Himmel und Luftperspektive:** Über der tieferen Wolkendecke zieht eine dünne zweite Schicht. Der Sonnenstand bestimmt Gegenlicht, Randlicht und Dunstfarbe. Sterne treten unter Wolken und zum Horizont zurück. Die Mondoberfläche dreht sich mit ihrer Lichtquelle. Farbige Nebelschleier folgen den tiefen Geländeformen.
Leitidee: **Jede Welt hat ihr eigenes Klima, und es lebt.** Wetter und Tageszeit ändern sich langsam (rund eine Minute je Übergang), werden einmal angesagt und bleiben fair. *(S13)*

Leitidee: **Wetter verändert die Lesbarkeit, nie die Fairness.** Sicht wird weicher und stimmungsvoller, aber Fahrbahnkante, Hindernis-Baken und Vordermann bleiben immer erkennbar. *(S11)*

| Thema | Regel | Stand |
|---|---|---|
| Klima | Wüste: Sand statt Wasser. Eis: Schnee und Eisnebel. Vulkan: Smog und Asche mit trockenen Blitzen. Nur feuchte Welten kennen Regen und Gewitter. | S13 |
| Klima und Boost | Klima, Tageszeit und Wetter ändern nur die Triebwerkshitze beim Boosten (0,75 … 1,25), nie die Boost-Kraft. Kühl: Regen −10 %, Gewitter und Schneeböen −16 %, Nebel −4 %, Nacht −8 %, Eiswelt −6 %. Heiß: Sand-/Aschesturm +18 / +20 %, Tag auf heißen Welten +5 %, Wüste / Vulkan +6 %. Gilt für Gegner; Anzeige im Renn-Menü und am Hitzebalken ab 3 %. | 2026-11-22 |
| Sonnenbahn | Aufgang 40° vor, Untergang 70° nach dem Mittags-Azimut der Welt; der Mond steht gegenüber. Beim Wechsel wird das Licht kurz dunkel statt über den Himmel zu wandern. | S13 |
| Regenstreifen | Länge und Richtung folgen der Relativgeschwindigkeit: im Stand fast senkrecht, in Fahrt vom Fluchtpunkt nach außen. Breite ~3 cm, Deckkraft ≤ 0,6. | S13 |
| Linsentropfen | langsam: laufen herab; schnell: werden nach außen gedrückt, Spuren werden länger, Perlen werden weniger. Nie größer als 2,5 % der Bildhöhe. | S13 |
| Linsentropfen ohne Regen | Gischt über Seen (nicht Lava) und Pfützen: eigene Gischtfahne etwas schwächer als Regen, die eines Pods dicht voraus stärker. Trocknet in etwa 3 s. | 2026-11-23 |
| Gischt / Spritzer | Gischt weißgrau, hinter dem Pod, wächst mit Tempo; für Gegner unter 24 m aus (Sicht). Spritzer: winzige Kronen, 0,15 s. | S13 |
| Blitz | weißer Kern, sechsmal so breites weiches Glühen, 3 Äste, 2–4 Folgeblitze in 0,3 s. Erhellt Wolken und Umgebungslicht, kein Vollbild-Weiß. | S13 |
| Donner | Knall nur bei nahen Einschlägen, sonst Schlag + Grollen; Verzögerung = Entfernung / 343 m/s (max. 3 s). | S13 |
| Lichtkegel | 30 m lang, kühles Weiß, Deckkraft ≤ 0,15, zur Kante weich auslaufend; blendet mit der Dunkelheit ein. | S13 |
| Nässe | Straße wird in ~12 s nass, trocknet in ~50 s; Pfützen spiegeln, Staub wird zu Gischt. | S13 |
| Tageszeit | verschiebt Sonnenstand, Himmels-/Nebel-/Hemisphärenfarben; Nacht = Mondlicht (bläulich, Intensität 1,15), nie schwarz | S11 |
| Wetter | entsättigt den Himmel helligkeitsgleich (Regen/Sturm/Schnee) oder färbt ihn zur Bodenfarbe (Staub); Nebel verdichtet nur den Höhennebel | S11 |
| Nebel | Höhennebel liegt in Senken, dünnt nach oben aus, zieht in Bänken; Richtung Sonne heller (Vorwärtsstreuung) | S11 |
| Blendung | weicher Schleier + Kern + schmaler Streifen + 4 kleine Ghosts; Zusatzhelligkeit < 0,85, kein Bloom-Aufdrehen | S11 |
| Regen | dünne schräge Streifen, Tropfen auf der Linse klein (≤ 2,5 % Bildhöhe) und kurzlebig, Gischt statt Staub | S11 |
| Gewitter | Blitz ≤ 1,2 s, erhellt Wolken und Umgebungslicht – kein Vollbild-Weiß; Donner 0,2–3,2 s später | S11 |
| Böen | große, sehr transparente Schwaden (Alpha ≤ 0,11), nah an der Kamera ausgeblendet | S11 |
| Unwetter | Sicht darf deutlich einbrechen, aber Leitstreifen, Baken und Barrieren bleiben als Orientierung sichtbar | S16 |

- **Atmosphäre & Blitze:** Höhennebel bleibt unterhalb des Talbodens C¹-stetig dicht (keine schwebende Nebelkante am Hang). Gewitterblitze sind fein fraktal verästelt (64-Segment-Hauptkanal, 5 Hauptäste, 7 Haarzweige). *(S19)*
- **Nachtlichter:** Zwei weißblaue Frontlampen an den Triebwerksnasen und zwei feste rote und grüne Seitenmarker. Keine blinkende weiße Lichtquelle über dem Cockpit. Die Warnbeleuchtung der Strecke bleibt unabhängig davon aktiv.
- **Wetterverlauf:** Übergänge dauern rund eine Minute und werden einmal angesagt („GEWITTER ZIEHT AUF"); nie abrupte Sprünge in Sicht oder Haftung. *(S12)*

## 8. Grafik & Effekte

**Rennfeld:** Der Fernstrahl erhält einen kleinen hellen Kern statt eines längeren Lichtkegels. Staub und Gischt werden mit der Entfernung seltener. Ein zweites Wellenfeld trägt die physische Spur weiter. Regen zeichnet unregelmäßige, brechende Tropfen und kurze Schlieren auf die Linse. Schaum und schräg versetzte Strömungsfilme unterbrechen das Methan, ohne sichtbares Zellenraster.

**Licht:** Zwei lokale Schattenlichter wechseln zwischen den Düsen und nahen Tunnellampen. Zwei Frontlichter und zwei farbige Seitenmarker bleiben am Fahrzeug, ohne blinkenden Mast. Die heißen Druckzellen sind auch von hinten sichtbar. Feine Funken und Hitzeschlieren folgen der projizierten Auslassrichtung, ohne die gesamte Szene aufzuhellen.

**Ruhige Oberflächen:** Unterbrochene Fugen, schmale Serviceleuchten und diagonal versetztes Carbon ersetzen regelmäßige Punkt- und Leuchtraster. Auf Wasser bestimmen die langen Wellen die Silhouette. Kurze Wellen und Regenringe werden unterhalb der Pixelauflösung ausgeblendet. Die feinste Zellstruktur liegt im Schaum, nicht auf dem offenen Wasser.

**Stand 2026-12-15:** Das feste Deck hat Randmarkierungen in Fahrtrichtung. Nur natürliche PBR-Flächen dürfen gedrehte Texturfelder benutzen. See und Höhleneingang werden schon beim Start geladen. Der ebene Spiegel sieht nur die nahen Pods und Baken. Die restliche Umgebung spiegelt sich über SSR und die Himmelsprobe. Böen verschieben ganze Niederschlagsfelder und wehen bodennahe Schwaden über die Fahrbahn.

**Arena (2026-12-13):** Sand zeichnet die Druckspur jeder Triebwerksbank auf. Auf dem Lavasee selbst werden Höhe, gerichteter Fluss und freigelegte Glut simuliert. Die Kruste an den Rändern einer Spur schiebt sich hoch, die Mitte kühlt mit der Strömung ab. Das ferne Lavameer nutzt nur die großen Konvektionswellen. Die Felder sind visuell; Geschwindigkeits-, Schadens- und Temperaturregeln bleiben unabhängig von den Grafikeinstellungen. Rauch hat stärker abgeschattete Kerne, Staub rollt nach außen. Das Schneefeld hat eine dritte nahe Schicht; die Flockenbreite berücksichtigt die Auflösung jeder Ansicht.
### Post-Processing & Grafik-Stabilität (`post`, `materials`, `terrainMaterial`, `trackMesh`)

- **Symmetrisches Depth-AO:** 4-Paar-Konkavitäts-AO via `textureLoad` (Ebenen = exakt 1,0 ohne Streifen, keine Halos an Silhouetten/Gras, 0 MRT, immun gegen Partikel/Flammen, Distanz-Fade 32–95 m). *(≤ S9)*
- **Reflexionen & Geometrie:** Räumlich gemergte 580-m-Kacheln (kein `BatchedMesh`), 128×-vorskaliertes TBN mit Silhouetten-Schutz, singularitätsfreie Welt-Normalen auf Terrain/Wasser/Lava, rissfreie Straßen-/Klippennähte, weiche PMREM-Sonne, Distanz-Specular-AA, optionales uniform-flow SSR. *(≤ S9)*
- **Bloom, God Rays, Speed-Blur & Warmup:** HDR-Clamp `[0, 12]`, Half-Res-Bloom (`threshold = 2.1`), 14-Tap-`textureLoad`-Sonnenstrahlen, 5-Tap-Speedblur, **Grain = 0**, komplettes GPU-Pipeline-Warmup vor dem Countdown. *(≤ S9)*
- **Sonnenstrahlen in der Luft (2026-12-05):** Licht in der Luft wird nur dort sichtbar, wo es auf Schatten trifft – ein Schleier im Tunnelausgang, warmes Licht vor dunklem Fels in der Dämmerung, leuchtender Nebel zwischen Bäumen am Morgen; im Licht liegen blasse Schattenkeile hinter Felsen und Bögen. Offenes Gelände bleibt so klar wie zuvor, der Himmel wird nie aufgehellt, es kommen höchstens 0,4 der Sonnenfarbe dazu (kein Überstrahlen, kein Milchschleier).
- **Glitzer-Körner (2026-12-05):** loser und kristalliner Boden (Sand, Schnee, Eis, Asche, Mondstaub, Kristall) trägt verstreute Spiegelkörner, die einzeln aufblitzen, wenn sie die Sonne in die Kamera werfen – im Schatten nicht, mit der Kamera wandernd, bis 30 m.
- **Rauch und Staub (2026-12-05):** Schwaden statt Scheiben – vom Rauschen angefressen, mit dem Alter zerfasernd, wie eine Kugel von der Sonne schattiert und nie heller als die eigene Farbe; Funken sind kurze Striche entlang ihrer Bahn; wo eine Schwade Boden, Wand oder Pod schneidet, blendet sie weich aus. Staubfahne in drei Schichten: Schwaden, feine Körner auf Wurfbahnen, ein dünner Schleier, der drei Sekunden stehen bleibt.

### Staub, Hitze, Spiegelungen, Fotos

| Thema | Gestaltung | Stand |
|---|---|---|
| Staubfahne | trägt die Farbe des Bodens (Schnee weiß, Asche dunkelgrau, Mondstaub grau); über Wasser, Sumpf und Spiegelsee Gischt; über Lava zusätzlich Glutfunken; auf blankem Eis, Stationsdeck und Kristall keine | S20 Strecken |
| Staubfahne | zwei Fahnen unter den Triebwerken, driften nach außen, heller als der Boden, bis ~40 % Deckkraft; bei Nässe weißgraue Gischt | S17 |
| Hitzeflimmern | nur direkt hinter den Düsen, Versatz < 0,15 % der Bildbreite, in Fahrt auf ein Drittel reduziert. | S13 |
| Foto-Sets | echte Materialien (Farbe, Normal-Map, Rauheit, Höhe). Die Struktur kommt vom Foto, die Farbe wird auf die Palette der Welt gezogen | S20 Strecken |

- **Staubfahne:** flach und bodennah, in Bodenfarbe, wird nach hinten breiter und blasser (Deckkraft ≤ 0,13); nie höher als die Triebwerke. Bei Nässe weißgraue Gischt stattdessen. *(S15)*
- **Spiegelungen:** SSR liefert die sichtbare Umgebung. Der Seespiegel ergänzt nahe Racer und Baken mit weichen Konturen auf Wasser und etwas stärkerer Streuung auf Eis. Nur die gefrorenen Flächen glätten zusätzlich die SSR-Umgebung. Die direkten Fahrzeug- und Bodenfarben bleiben scharf.
- **Foto-Detail:** echte Fotos liefern Feinstruktur (Risse, Körnung, Rippel), nie die Farbe – Farbe, Schichtung und Stimmung kommen weiter aus der Palette der Welt. So bleibt roter Fels rot und Dschungelfels grün, bekommt aber echte Oberfläche. *(S18)*
- **Leistung ohne Bildverlust:** Partikel-Flugbahnen rechnet die GPU; ferne Bäume/Felsnadeln nutzen gleichförmige LOD-Zwillinge; Kaskaden-Schatten sind eine Option, kein Standard. *(S10)*

## 9. Audio
### Welt- & Gefahren-Audio (`audio`) (≤ S9)

| Quelle | Klang | Auslöser |
|---|---|---|
| Geysire, Wasser-/Lavafälle | gefiltertes Dampf-/Magma-/Wasserrauschen | Distanz < 130–135 m |
| Rotoren & Schwenkbrücken | pulsierendes Blatt-Wummern (`arms × speed`) | Distanz < 145 m |
| Fallgitter & Felsen | metallischer Tor-Schlag / dumpfer Felsaufprall | Aufschlag < 140–165 m |
| Energiefeld | kurze Plasma-Entladung | Feldkontakt |
| Vögel, Herden, Sandkriecher | Biom-Vogelruf, tiefes Herden-Röhren, Ketten-Grollen | Vorbeifahrt an Schwarm/Herde/Crawler |

| Ebene | Regel | Stand |
|---|---|---|
| Klang | Schichten statt Lautstärke: Sub + Sägezahn + Whine + Rauschen; Echo nur zwischen Wänden; Kompressor auf dem Master | S11 |
| Boost-Alarm | Warnton wie ein Abstandswarner: Pulse werden mit der Hitze schneller (3 → 12 je Sekunde), höher (620 → 1160 Hz) und lauter; still ohne Boost und nach der Abschaltung | 2026-11-23 |
| Splitscreen | jede Ansicht hört ihr eigenes Triebwerk, ihre Treffer und ihren Boost-Alarm; Welt, Wetter, Gegner, Countdown und Donner kommen nur einmal (aus Ansicht 1) – sonst klänge alles doppelt | 2026-12-12 |

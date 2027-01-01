# Gestaltung von Hyperspeed Legends

Stand 26.12.2026, neu gefasst mit Schritt 1P.

**Zielbild:** fotografisch und schmutzig statt gezeichnet und sauber. Messlatte ist der [Demo-Racer](reference/pod-demo/README.md): Licht vom echten Himmel, Dinge stehen sichtbar auf dem Boden, jede Fläche trägt Gebrauch.

Die Strecke soll auch bei Renntempo lesbar bleiben. Der Spieler erkennt zuerst die nächste Entscheidung, dann die Reaktion seines Pods und erst im Vorbeiflug die Details der Welt. Für die Bezeichnungen gilt das [Glossar](CONTEXT.md). Eingaben und Spielregeln stehen in der [Spielanleitung](README.md).

## Menü und Hangar

Im Hauptmenü steht der gewählte Racer vor der Arena. Einlass, Energiebinder und Cockpit bilden eine durchgehende Silhouette. Die Auswahl darf sie nicht verdecken. Ein Werksbild überbrückt das Laden, ersetzt aber nicht die drehbare Vorschau. Lack und montierte Teile müssen dem gespeicherten Pod entsprechen.

Die Schrift Orbitron kennzeichnet Titel und Instrumente, Rajdhani trägt die Bedienoberfläche. Helle Schrift sitzt auf dunklem Grund. Gold markiert im Hauptmenü die aktive Aktion, Cyan den Fokus bei der Gamepad-Navigation. Schräge Kanten gehören zum Menü, nicht zur Ausrichtung von Text.

Im Hangar bleibt das Modell bei der Auswahl sichtbar. **Diesen Pod fahren** übernimmt den Racer für den angezeigten Spieler. **Triebwerk testen** und die Schadens-Vorschau sind reversibel: Sie lösen weder einen Rennstart noch einen Schaden im Profil aus. Für die Detailansicht eines Spinners muss sein Muster auch in Bewegung erkennbar sein.

## Racer

Die Funktion bestimmt die Form. Jeder Racer braucht eine erkennbare Außenkontur, einen eigenen Piloten und eine lesbare Innenansicht. Zeige, wo der Schub entsteht, welche Lager sich bewegen und wohin die Kabel führen. Keine Nummerntafeln, frei schwebenden Scheinwerfer oder Zierstreben zwischen getrennt schwebenden Motoren.

**Cinder CX-32** trägt orange und helle Schalen über zwei offenen Axialverdichtern. Der violette Werksbinder sitzt vor den Zugpunkten. Schwenkbare Klappen, blanke Stellzylinder und die geneigten Leitflossen machen Bremsung und Schaden sichtbar. In der Ferne bleiben die zwei Triebwerke und die Binderfarbe erkennbar. **CODEX-01** ist ein anderes Modell, keine Cinder-Lackierung.

| Signal | Bild und Ton |
|---|---|
| Einlenken unter Schub | Die innere Klappe öffnet, die äußere Bank arbeitet hörbar stärker. Der Binder bleibt an beiden Aufnahmen. |
| Bremsen | Die Klappen beider Seiten stellen sich auf. Die Radialform folgt dem jeweiligen Gehäuse. |
| Schub und Boost | Die Austrittsdüse verengt sich. Abgas, Glühen, Hitzeflimmern und Motorstimme folgen der Last. |
| Treffer | Die betroffene Seite verformt sich und zeigt Treffermarken. Abgerissene Teile hinterlassen eine sichtbare Lücke. |
| Reparatur | Die Leistung erholt sich. Der Rauch klingt ab, Bruchteile bleiben bis zum regulären Respawn weg. |

Die Wahl zwischen Tuning- und Style-Teilen darf keine versteckte Größenänderung der Kollision auslösen. Details zu [Aufbau und Budgets](docs/regeln/pods.md) und [Bruchschwellen](docs/adr/0001-bruchteile-follow-health-steps.md).

## Flug und HUD

Im Verfolgerbild federn die Motorseiten einzeln. Lenken ist keine automatische 90-Grad-Rolle. Der Blick bleibt bei Bodenwellen ruhig genug, um die Einfahrt hinter der Kuppe zu erkennen. Die Cockpitkamera zeigt die Instrumente dieses Racers und seine Hände, die Motorhaube lässt den Blick nach vorn frei. [Cockpitprojektion](docs/adr/0003-cockpit-camera-enlarges-the-cockpit.md)

Zeit, Position, Karte und Motorzustände behalten feste Plätze. Ein Blick nach hinten ersetzt vorübergehend den Kameranamen, nicht den Timer. Die Schadensanzeigen folgen der sichtbaren Seite. Bei einem Boostdefekt erklärt die Anzeige, welche Seite repariert werden muss, statt dort weiter nur die Hitze zu zeigen.

Eine lokale Ansicht braucht ihr eigenes HUD, ihren eigenen Ton und ihren eigenen Bildausschnitt. Die zweite Ansicht ist kein halbiertes Einzelbild. Online und im Splitscreen sind menschliche Spieler auf der Karte von den Gegnern unterscheidbar. [Ansichten und Sitzplätze](docs/regeln/ui.md)

## Strecken und Orientierung

Die Strecken sind asymmetrisch. Eine lange Sichtachse, enge Kurven, Gabelungen und Höhenwechsel schaffen einen Rhythmus. Kein Umriss bildet bloß den Namen der Strecke ab. Erst die Hauptlinie festlegen, dann die Abzweige und zuletzt die Kulisse. Bei einer Kreuzung muss klar sein, welche Ebene befahrbar ist.

Bernsteinfarbene Kurvenleittafeln zeigen die Richtung. Pfeiltafel und Flutlicht kündigen eine Nebenstrecke an. Vor Gabelungen, Portalen und Sprüngen bleiben Sicht und Landefläche frei. Hindernisse sollen durch Material, Bewegung oder Vorwarnung von reiner Dekoration zu unterscheiden sein.

| Schauplatz | Orientierung und Untergrund |
|---|---|
| Tatooine | Rennlager und Wimpel in der Wüste, rote Tafelberge am Dünenpass. Sand geht ohne gemalte Asphaltkante in Fels über. |
| Ando Prime | Lauflicht an den Schneestangen. Eis lässt den Pod nachrutschen, Pulverschnee zeigt ausgefahrene Spuren. |
| Mustafar | Basalt, Lavakruste und helle Schmelze. Der Hitzeschild muss gegen die Lava erkennbar bleiben. |
| Baroonda | Baumkronen staffeln die Höhe, Bäume stehen in Gruppen. Wurzeln, Pfahlbauten und Leuchtpilze lassen die Fahrspur frei. Am Dschungelfluss begleitet Wasser die Piste, Türme aus Kalkquadern und Lichterleinen geben Halt für das Auge. |
| Aquilaris | Seezeichen, Riff, Brücken und die Glaskuppel im Hufeisenriff-Sprint trennen Wasser- und Tunnelpassagen. |
| Oovo IV | Der Rundkurs läuft zu zwei Dritteln im Inneren von Block 07 (sechseckige Kapseln, helles Blech, etwas Ocker, je Halle eine eigene Lampenfarbe). Draußen ist man nur an Sprüngen, Kreuzungen und Gabelungen. Im Sprint liegt Block 12, dort überwiegt Regolith. Warme Grubenlichter und Suchscheinwerfer führen durch die dunkle Landschaft. |
| Ilum | Wegkristalle markieren den Lauf zwischen Wänden und Spiegelseen. Die Silhouette der nächsten Kehre bleibt sichtbar. |
| Malastare | Pumpstationen, Gasfackeln und Methanregen unterscheiden die Welt von einer gewöhnlichen Regentour. |

Wasser ist eine befahrbare Oberfläche. Die Ausweichlinie in einer Höhle muss nicht schneller sein als die Hauptröhre. Die Entwurfsziele für längere Nebenstrecken stehen in den [Streckenregeln](docs/regeln/strecken.md).

## Welt und Material

1. **Landschaft hat eine Geschichte.** Wasser, Wind oder Lava haben sie geformt. Rinnen laufen bergab, Schutt liegt am Hangfuß, Sand sammelt sich im Windschatten.
2. **Jede Welt hat eigene Formen.** Gestein, Bergsilhouette, Startanlage und Requisiten eines Planeten kommen auf keinem anderen vor. Keine Form steht im selben Bild zweimal in gleicher Haltung.
3. **Nichts ist neu.** Abrieb an Kanten, Schmutz in Vertiefungen, Laufspuren, Staub auf Oberseiten. Auch die Rückseite einer Tafel wird gesehen.
4. **Texturen verzerren nicht.** Die Körnung bleibt auf Hang, Wand und Fels gleich groß.
5. **Streu hat einen Grund.** Jedes Teil gehört zu einem Ereignis: Bruch, Rast, Unfall, Bau. Etwa alle 400 m steht ein Blickfang.
6. **Der Maßstab stimmt.** Neben jedem neuen Bau steht in der Probe eine Figur von 1,80 m.
7. **Eigene Entwürfe.** Bauten, Wracks, Tiere und Fahrer bekommen eigene Formen und Namen.

Fahrbahnstriche und gelbe Mittellinien entfallen mit Schritt 2C. Die Fahrlinie zeigt sich an verdichtetem Boden, Spurrillen und losen Schultern.

## Licht, Bewegung und Ton

Tageszeit und Wetter beeinflussen Himmel, Gelände, Sicht und Motorkühlung gemeinsam. Die Farbe einer Szene kommt vom Himmel, nicht von eingefärbten Lichtern. Schatten haben Zeichnung, helle Flächen auch. In der Nacht bleiben Fahrbahnränder und Gefahren lesbar. Die Kamera kann noch unter dem Dach sein, während der Pod schon im Freien ist: Helligkeit weich anpassen.

Glanz folgt der Oberfläche. Pfützen, Wasser und Eis spiegeln, trockener Fels nicht. Partikel beginnen an den Austritten oder am überflogenen Untergrund und werden vom Licht am Ort beleuchtet. **Kein Filmkorn, keine überstrahlten Flächen, kein dominanter Bloom.** Bei knapper Leistung zuerst Dichte und Entfernung von Details staffeln, nie die Fahrsignale.

Bewegungsunschärfe trifft den Boden, nicht den eigenen Pod. Kamerawackeln hat eine Ursache und lässt sich abstellen.

Der eigene Antrieb bleibt hörbar, auch wenn sich das Feld verdichtet. Beim Überholen folgen Pegel und Richtung der Bewegung. Der Boostalarm setzt sich vom Motor ab. Im Splitscreen liegen die persönlichen Signale auf verschiedenen Seiten, gemeinsame Ereignisse erklingen einmal.

[Grafikregeln](docs/regeln/grafik.md) · [Umwelt und Audio](docs/regeln/umwelt.md) · [Frühere Entwürfe und Messnotizen](docs/verlauf/archiv/handbuch/gestaltung.md)
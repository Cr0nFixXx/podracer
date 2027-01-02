# Begriffe

Verwende die deutschen Bezeichnungen in Menüs und Dokumentation. Die Namen in `Code` bezeichnen die zugehörigen Daten, nicht zusätzliche Spielmodi. [Spielanleitung](README.md) · [Gestaltungsziele](DESIGN.md)

## Racer und Ausstattung

| Begriff | Bedeutung |
|---|---|
| **Pod** | Fahrzeug aus zwei oder mehr Triebwerken, Energiebinder, Steuerkabeln und Cockpit. Podracer ist der Spieltitel. |
| **Racer** | Pod samt Pilot. Die 26 Einträge in `PODS` verweisen über `pilotId` auf `PILOTS`. Cinder CX-32 (`cinder`, Yara Venn) und CODEX-01 (`codex`, Sena Ryde) sind getrennte Einträge. |
| **Gegner** | KI-gesteuerter Racer. Ein menschlicher Mitspieler ist kein KI-Gegner. |
| **Cockpit** | Die ganze Gondel des Piloten. Die Kanzel ist nur ihre Verglasung. |
| **Motorsattel / Winde** | Kabelaufnahme am Triebwerk bzw. am Cockpit. Die Kabel verbinden die Gondel mit den Motoren, der Energiebinder verbindet Motoren miteinander. |
| **Bank** | Triebwerke einer Seite, auch bei mehr als zwei Motoren. Die Zustandswerte `hpL` und `hpR` gehören zu den Bänken. |
| **Spinner** | Mitdrehende Kappe auf der Rotorwelle. Das Muster gehört zur Lackierung. |
| **Lenkklappe / Düse** | Die Klappe erzeugt beim Einlenken und Bremsen sichtbaren Widerstand. Die Düsenblätter verändern den Austrittsquerschnitt, der sich unter Schub verengt. |
| **Boostdruck** | `boostSpool` baut sich nach Öffnen des Ventils auf und nach dem Schließen ab. `heat` ist die Temperaturanzeige, nicht der Druck. |
| **Lackierung** | Farben, Muster und Finish. Der Leuchtfarbton kann die Werksfarbe des Binders ersetzen. |
| **Tuning / Tuning-Teil** | Sieben Leistungswerte mit Stufen 0 bis 5. Das sichtbare Teil folgt der Ausbaustufe. |
| **Style-Teil** | Unabhängige Wahl für Finnen, Einlass, Düse oder Kanzel. Je zwölf Optionen einschließlich der Grundausführung. Kein Einfluss auf die Werte. |

## Schaden

| Begriff | Bedeutung |
|---|---|
| **Schadensmodell** | Panzerzonen und Bruchteile eines Racers, definiert in [podDamage.ts](src/game/podDamage.ts). |
| **Panzerzone** | Front, Seite, Oberseite, Bauch oder Hitze. Ihre Faktoren bestimmen, wie viel Schaden die betroffene Bank erhält. |
| **Bruchteil** | Bauteil, das beim Unterschreiten seiner Zustandsschwelle abreißt. Hat keine eigenen Trefferpunkte. Fehlende Teile ändern Schutz oder Fahrverhalten. |
| **Trümmerteil** | Abgelöste Geometrie auf der Strecke. Optischer Rest eines Bauteils, kein neues Kollisionshindernis. |
| **Treffermarke** | Brandspur oder freigelegtes Metall am Einschlag. Die Verformung der Hülle ist davon unabhängig. |
| **Reset / Respawn** | Manuelles Zurücksetzen behält Schaden, Hitze und verlorene Teile. Ein regulärer Wiedereinstieg nach einem Ausfall stellt Teile wieder her. |

## Strecke

| Begriff | Bedeutung |
|---|---|
| **Strecke / Thema** | `TRACKS` enthält 17 Kurse auf acht Planeten. `THEMES` enthält neun Umgebungen: Auf Tatooine gibt es Wüste und Rote Tafelberge. |
| **Passage / Untergrund** | Abschnitt mit eigener Oberfläche. `Sample.surf` verweist auf die Daten für Haftung, Tempo, Wärme und optische Spur. |
| **Sample / Pfad** | Stützstelle im Abstand `DS` von 2 m. Pfad 0 ist die Hauptstrecke, weitere Pfade zweigen ab und münden wieder ein. |
| **Nebenstrecke** | Längere, gezielt entworfene Alternative (`alt`): Hochbahn `deck`, Stollen `mine`, Seitenschlucht `gorge` oder Seeröhre `tube`. |
| **Abkürzung** | Vom Builder aus einem Hinweis erzeugte Verbindung, weder Nebenstrecke noch Höhlenabzweig. |
| **Höhlenabzweig** | Zweite Röhre innerhalb einer Höhle (`isCave`). Der Zeitgewinn einer Nebenstrecke ist hier keine Anforderung. |
| **Weitsprung / Klippe** | Lange Rampe mit weiter Lücke. Die Klippe ist die gegenüberliegende Wand, die der Pod bei unzureichender Höhe trifft. |
| **Abwurf** | Abfall der Fahrbahn hinter einer sanften Steigung. Kein zweiter Begriff für die Klippe. |
| **Tunneldeck / Unterführung** | Obere Fahrebene eines Tunnels bzw. tiefer liegende Passage unter einer kreuzenden Fahrbahn. `upper` hält die Ebenen auseinander. |
| **Set-Piece** | Ereignis mit eigener Bewegung oder Zustandsfolge, etwa ein Tor. Anders als Kulisse kann es die Fahrt beeinflussen. |
| **Kurvenleittafel / Pfeiltafel** | Laufende Zeichen an der Kurvenaußenseite bzw. Hinweis vor der Gabelung einer Nebenstrecke. |
| **Offenes Land / Lichtung / Ufer** | Befahrbare Fläche neben der Straße, trocken (`glade`) oder mit Fluss (`shore`). Endet an einer festen Felsreihe. |
| **Felsgrenze / Felsreihe / Bucht** | Glatte Kollisionslinie, sichtbare Reihe von Felsen und lokale Verbreiterung zwischen zwei solchen Grenzen. |
| **Schneedecke / Verwehung** | Pflügbarer Pulverschnee mit fahrwirksamer Spur bzw. ruhende Schneeansammlung am Rand. Schneefegen entsteht durch Wind. |
| **Furche / Staubfahne** | Vertiefung im Boden bzw. aufgewirbelte Teilchen. Mondstaub heißt im Code `regolith`. Schadensrauch kommt aus dem Motor. |
| **Dünung / Kielwasser / Gischt** | Windgetriebene Welle, Reaktion auf einen vorbeifliegenden Pod und aufgeworfene Tropfen. |

### Eigennamen

Die Reihenfolge der drei benannten Nebenstrecken entspricht `TrackDef.alts`. Die Nummer eines tatsächlich gebauten Pfades kann wegen weiterer Abzweige abweichen.

| Strecke | Namen |
|---|---|
| Kronendach-Ring | Kronenpfad, Wurzelstollen, Farnklamm |
| Methan-Derby | Pipeline-Trasse, Nordklamm, Pumpstollen |
| Malastare-100-Sprint | Raffineriebrücke, Förderstollen, Sumpfklamm |
| Prismen-Ring | Splitterklamm, Gratbahn, Prismenstollen |
| Kristallschlucht-Sprint | Kehrenklamm, Kristallstollen, Schluchtbahn |
| Hufeisenriff-Sprint | Riffsteg, Riffkanal, Lagunenröhre. Die Tiefseeröhre mit Glaskuppel liegt dagegen auf der Hauptstrecke. |

In der Kristallwelt sind **Hallen** und **Wachpfeiler** die Bauten eines verschwundenen Volkes, **Lager** und **Eisfrachter** gehören einer Expedition. Die Torschleuse bei 43 % der Kristallschlucht hat ebenfalls die Expedition gebaut.

Auf Oovo IV ist die **Station** die durchfahrbare Gefängnisanlage. Sie besteht aus **Zellentrakt**, **Erzwerk** und **Docks**. Hallen öffnen sich zu **Schächten**, hinter Gittern liegen **Seitenschiffe**. **Erzkaverne** heißt das Bergwerk auf der Hauptstrecke, **Halde** seine äußere Felsabdeckung. Wachtürme mit Suchscheinwerfern sind eigenständige Bauten.

Im Dschungel wohnen die **Baumleute**. Von ihnen stammen Weiler, Stege und Steinköpfe, auf dem offenen Land **Trockenhaus** (Pfahlhaus mit Früchten), **Gestell** (Stoffbahnen über Körben) und **Wegfahne**. Aquilaris fährt auf **Pontons** durch eine schwimmende Stadt, die **Seeröhre** aus Glas führt an einer versunkenen vorbei. Ando Prime hat **Druckmodule** statt Holzhäuser.

## Spieler und Netzwerk

| Begriff | Bedeutung |
|---|---|
| **Spieler** | Menschlicher Teilnehmer (`Human`), nicht die Pilotenfigur. |
| **Ansicht** | Kamera, Effekte, Ton, HUD und Karte eines lokalen Spielers (`PlayerView`). Der Rückblick ist eine vorübergehende Kamerarichtung innerhalb einer Ansicht. |
| **Splitscreen** | Zwei lokale Ansichten einer Simulation, übereinander oder nebeneinander. Keine zwei Rechner. |
| **Raum / Lobby / Platz** | Der Raum besitzt einen vierstelligen Code, die Lobby ist der Wartebildschirm. Ein Platz (`Seat`) ist nicht die spätere Position im Startfeld. |
| **Host / Gast** | Platz 0 eröffnet den Raum und berechnet Gegner und Ergebnis. Die übrigen Plätze melden ihre eigenen Pods und ihre Bereitschaft. |
| **Relay** | [Node-Server](server/relay.mjs) für Räume, Nachrichten und Zeitabgleich. Er berechnet nicht die Fahrphysik. |
| **Fremder Pod** | Auf einem anderen Rechner berechneter Pod (`remote`). Für einen Gast gehören dazu auch die Gegner. |

[Ausführliche frühere Wortliste mit Kulissen und verworfenen Bezeichnungen](docs/verlauf/archiv/handbuch/begriffe.md)
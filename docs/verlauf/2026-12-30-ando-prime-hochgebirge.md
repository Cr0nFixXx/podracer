# Ando Prime neu: Hochgebirge statt Schlucht

30.12.2026, Schritt 2LR, Sitzungen 50 bis 57. [Stand](../../STATE.md) · [Regeln für Strecken](../regeln/strecken.md) · Vorgabe: Rückmeldungen des Auftraggebers in [Issue #37](https://github.com/Cr0nFixXx/podracer/issues/37)

**Das Urteil des Auftraggebers steht aus.**

## Ergebnis

![Links vorher, rechts nachher, dieselben Blickwinkel. Radeon Pro VII, mittags, Ultra](2026-12-30-ando-prime-hochgebirge/vorher_nachher.jpg)

| Rückmeldung | Jetzt |
|---|---|
| Bergiger, Himalaya kommt nicht rüber | Gipfel bis 720 m über der Bahn, gefaltete Gesteinslagen, Schneeflanken, Bergtempel, Schreine, Leinen mit Klangplatten |
| Mehr Erzählorte, offenere Gebiete | Tempel, Schrein, Warte, Kernbohrer und Schlitten je an eigenem Platz, 18 Aussichten auf den Hängen |
| Tunnel und Höhlen zu einfach | Vier Hallen aus Blender (Firneis, Stufen, Klamm, Eiszapfen) und zwei eigene Lawinengalerien |
| „Wasserfälle“ am Rand | keine mehr. Die Bauteile sind seit dem 29.12. entfernt, dazu zwei weiße Bahnen im Fels, die genauso aussahen (siehe unten) |
| Gondel passt nicht | entfernt, auch die eingefrorene Seilbahn neben der Strecke. Ein Test wacht darüber |
| Bausteine teilen sich zu viel | Brücken, Pfeiler, Tore, Joche, Kurventafeln, Weiser, Masten, Ränder und Portale je Strecke eigen |

## Zwei Bauweisen, alles eigene Entwürfe

`tools/blender/hochland.py`, gesetzt aus dem Bausatz:

| | Frostspalt-Ring | Heulerschlucht |
|---|---|---|
| Idee | Kragwerk: Balken stehen Lage um Lage weiter vor, bis sie sich treffen | Windharfe: gespannte Saiten nehmen dem Sturm die Kraft |
| Werkstoff | Schiefer, dunkles Holz, Kupferrohre halten die Bahn eisfrei | Stahl, farbige Blechklingen am Rand lassen den Wind durch |

## Was in Sitzung 52 dazukam

| Was zu sehen war | Ursache | Lösung |
|---|---|---|
| Neben dem Hochweg am Frostspalt-Ring stieg eine glatte Ebene mit 50 Grad auf | Der Freiraum neben der Brücke schnitt das Land mit genau 1,2 m je Meter ab | Rinnen und Sporne, immer unterhalb der alten Ebene (`spurs` in `terrain.ts`) |
| Felswand mit senkrechter Schnittkante, 193 m hoch | Die Grenze endete 80 m neben der Brücke von einem Punkt zum nächsten | Sie biegt sich nach außen auf, bis sie nichts mehr begrenzt |
| Eine Schutthalde lief quer über den Hochweg, größtes Dreieck 117 m | Der Fels kannte nur Straßen am Boden | Schutt und Punktdichte rechnen mit dem Abstand zu Hochwegen (`deckGap`) |
| Weiße Bahnen hingen über 100 m hoch im Fels, wie gefrorene Wasserfälle | Schutt lief immer waagerecht vom Fuß der Wand weg, auch über Abgründe. Sein Rand hing in der Luft oder als Vorhang bis ins Tal | Schutt folgt dem Hang und endet, wo das Land wegbricht. Gilt auch für die Wüste |
| Hinter den Galerieöffnungen nur Weiß | Die Kulisse hatte volles Tageslicht, im Tunnel öffnet die Belichtung | Drei Bergketten im Dunst, davor eine Schneewächte, gedämpft gemalt |
| Am Frostspalt-Ring nur zwei Aussichten | Gesucht wurde eine Felskante, die es im Gebirge nicht gibt | Sie stehen auf dem Hang, 9 bis 38 m über der Bahn |

## Was in Sitzung 57 dazukam

| Was zu sehen war | Ursache | Lösung |
|---|---|---|
| Gipfel von 190 m bei 24 bis 26 % des Frostspalt-Rings glatt und grau wie ein Kühlturm | Eine einzige Wandebene, Schnee nur auf flachen Simsen | Berge schicken Sporne ins Tal, ab 55 m über der Strecke liegt Schnee in senkrechten Rinnen |
| Fels 14 m hoch auf dem zweiten Weg des Frostspalt-Rings (vom Test gefunden, nie veröffentlicht) | Ein Wandende tauchte 38 m in den Hang, dahinter verläuft die Straße | Wandenden enden vor der nächsten Straße |

## Was dabei auffiel

- **Der Test für freie Fahrbahnen kannte nur die drei Wüstenstrecken** und sah nur Eckpunkte. Das Dreieck quer über der Bahn hatte alle Ecken daneben. Er prüft jetzt fünf Strecken, geht lange Dreiecke Schritt für Schritt ab und meldet im Gebirge jede senkrechte Fläche über 25 m.
- Verlauf, Breite, Kollision und Fahrwerte sind unverändert.
- Bildrate und Ladezeit sind nicht gemessen, das ist für Teil 4 vorgesehen. Auf der GPU-Sandbox lädt eine der beiden Strecken in Ultra rund 3 min, davon entfällt der größte Teil auf die Felsen.

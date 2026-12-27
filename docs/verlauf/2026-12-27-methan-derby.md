# Methan-Derby: Orte der Strecke

27.12.2026, Schritt 2MB. [Stand](../../STATE.md) · [Weltsatz Malastare](2026-12-27-malastare.md) · [Regeln für die Umwelt](../regeln/umwelt.md)

## Ergebnis

Sechs Orte, jeder ein eigener Entwurf:

1. **Gaskaverne (Höhle, 1204 m):** 20 Teppiche aus leuchtenden Blasen, drei von zehn füllen sich und platzen. Dazwischen hängen Harzstränge, am Fuß stehen sieben Bohrköpfe.
2. **Hochtrasse:** Die Straße läuft zwischen zwei Hauptleitungen. Zweimal tauschen sie über der Fahrbahn die Seite, Ventile blasen reihum ab.
3. **Nordklamm:** 13 erstarrte Fälle aus Kondensat an geborstenen Rohren, sechs Rohrbrücken mit Zapfen, Kältenebel am Boden.
4. **Pumpstollen:** Kolbenpumpen mit drehenden Kurbelwellen und Schwungrädern.
5. **Arbeitersiedlung am See:** halb versunkene Tonnenhäuser, Wasserturm, ein Schuppen mit Schutzanzügen an Haken.
6. **Druckkapseln:** 18 Kapseln mit Zuschauern an der Zielgeraden.

![Alle Orte, unten rechts bei Nacht, Radeon Pro VII](2026-12-27-methan-derby/orte.jpg)

Alles ist Kulisse. Streckenverlauf, Kollision und Fahrwerte sind unverändert.

## Gefunden und behoben

- **Ein Hügel verdeckte die Hochtrasse:** Unter ihr liegt eine Unterführung der Hauptstrecke. Deren Felshaube kippt mit der Neigung der Straße und stand an einer Seite bis zu 11 m höher, also über der Trasse. `wallLid.ts` hält Hauben und Schluchtwände jetzt auf allen 17 Strecken unter jeder höheren Straße.
- **Methan stand im Pumpstollen:** Der See lief durch den Fels in den tiefer liegenden Stollen. `dryTunnels.ts` schneidet ihn dort aus.
- **Sternmuster auf Kuppeln:** Die Textur lief am Pol zusammen, die Schattierung ebenso. Das galt für jeden Tank im Baukasten. Kappen bekommen ihre Textur jetzt flach aufgelegt, Lehmkuppeln behalten ihre Ziegelreihen.
- **Dampf leuchtete im Dunkeln:** Unter Tage zählt jetzt das Lampenlicht statt des Tageslichts (`inside` in `plumes.ts`).

## Bitten aus Teil 3

Agent 1 hatte zwei, beide sind im Code: ausgefranster Staub (`wakeThin`, Schritt 2L) und ein Messlauf, der nicht vom Modellbau abhängt (`Bench.aside`, Schritt 2MA). Agent 2 hat keine.

## Abnahme

- Sieben neue Modultests, darunter: kein Fels über einer Fahrbahn auf allen Strecken, Textur auf Kuppeln höchstens 1,5-fach gestaucht.
- Bildproben bei Tag, Nacht und Gewitter auf der GPU-Sandbox ohne Meldung.
- Bildzeit an der Hochtrasse nach dem Einschwingen: vorher 39 bis 41 ms, jetzt 41 bis 42 ms. Direkt nach dem Laden an vier weiteren Stellen 1 bis 4 ms mehr.

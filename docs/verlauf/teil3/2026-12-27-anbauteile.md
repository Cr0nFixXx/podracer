# 3L: Tuning- und Style-Teile

Stand 27.12.2026. Plan: [3L](../../../PLAN.PART3.md), Regeln: [pods.md](../../regeln/pods.md#cockpit-teile-und-auswahl).

![Acht Racer mit vollem Tuning und je einem Style-Satz, rechts teils mit offenen Klappen](2026-12-27-anbauteile/racer.jpg)

## Was sich ändert

1. **Funktion ist erkennbar.** Sieben Tuningwerte, je zwei Ausbaustufen:

   | Wert | Schritt 2 bis 3 | Schritt 4 bis 5 |
   |---|---|---|
   | Höchstgeschwindigkeit | Düsenring mit Kraftstoffleitung und Einspritzern | dazu Rippen, zweiter Glutring, zwei Boost-Flaschen |
   | Beschleunigung | vier Hutzen mit Einlasskante | dazu zwei Schneckenverdichter mit Laufrad und Druckrohr |
   | Kühlung | Kühlrippen zwischen zwei Reifen | dazu zwei Kühlerpakete auf Stützen mit Schläuchen |
   | Wendigkeit | zwei Canards auf Drehtellern | dazu vier Steuerflossen mit Hydraulik an der Düse |
   | Traktion | Schwebekiel mit Leuchtfeldern und Kufen | dazu vier Ausleger mit Ringstrahler |
   | Reparatur | verschraubte Panzerplatten | dazu Werkzeugkasten mit Klapparm und Löschflasche |
   | Luftbremse | größere Klappen (3C) | zweistufige Klappen |

2. **33 Style-Teile** in derselben Bauweise: Flügelprofile mit getrenntem Ruder, Ringe mit Profil, Kühlerpakete, Ringspule, Hydraulik. Namen und Reihenfolge sind unverändert.
3. **Teile brechen mit ihrem Blech.** Jedes Teil kennt seine Füße. Steht es auf einem Bruchteil, fliegt es mit ihm ab. Auf der Außenseite reißt es mit dem nächsten Bruchteil seiner Schadensstufe ab. Alles andere bleibt am Rumpf und verbeult mit ihm.
4. **Teile weichen den Klappen aus.** `podKeepOut.ts` merkt sich, wo die Klappen eines Triebwerks schwingen. Jedes Teil sucht sich daneben einen Platz.

## Messwerte

| Prüfung | Vorher | Jetzt |
|---|---:|---:|
| Teile im Weg einer Klappe (26 Racer, 39 Teile einzeln) | 204 Fälle | 22 Fälle |
| größte Berührung, ohne Nautil | 2,6 m² | unter 0,15 m² je Ausrüstung |
| Tuning-Teile im Einlass, Teile zwischen den Düsenblättern | 0 | 0 |
| Spieler, Ultra, mit vollem Satz | höchstens 494.276 Dreiecke | höchstens 499.000 von 500.000 |
| Höhe der Tunnelhülle | | nirgends höher, meist 3 bis 5 cm niedriger |

Die Hülle ist neu gemessen (`podHulls.json`). Nach innen wächst sie bei Khepra (80 cm), Bastion (29 cm) und Cinder (25 cm), weil Finnen dort zur Innenseite ausweichen. Nach außen wächst sie nicht. Kollisionsformen und Fahrwerte sind unverändert.

## Bekannte Grenzen

- **Nautil:** Seine Bremsklappen reichen über den Düsenrand. Düsenteile berühren dort die hintere Klappenkante (höchstens 0,1 m²).
- **Manta:** Einige Einlassteile streifen wie bisher den Bereich vor den kleinen Fans.
- **Gasvaro** (sechs Triebwerke) bekommt schlichte Gehäuse ohne Schrauben, **Cinder** die mittlere Stufe: Ihre Werksmodelle verbrauchen das Budget fast allein.
- Findet sich auf der Außenseite kein Platz, entfällt das Teil dort. Auf der Innenseite bleibt es.

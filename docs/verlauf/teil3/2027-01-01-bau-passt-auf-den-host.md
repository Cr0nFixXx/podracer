# 3ZZG: Der Bau passt wieder auf den Host, Rennen und Hangar starten

**Anlass:** [Issue 64](https://github.com/Cr0nFixXx/podracer/issues/64), Auftraggeber, 01.01.2027: Rennen brechen mit `Bausatz nicht geladen (404): …/triebwerk-b51113fe30.1.json` ab, der Hangar zeigt nur das Werksbild.

## Ursache, am Host gemessen

Alle 260 Dateien desselben Commits einzeln abgefragt:

| | Dateien | Größe |
|---|---:|---:|
| vorhanden | 247 | 119,0 MiB |
| fehlend | 13 | 51,1 MiB |

Es fehlten `tatooine.1` bis `.10` und alle drei Teile von `triebwerk`, also das Ende der Namensreihe. Dateien mit 4 MiB lagen auf dem Host. Die Grenze gilt damit für den **ganzen Bau** und liegt zwischen 119,0 und 122,4 MiB (die kleinste fehlende Datei hatte 3,4 MiB).

- **Die Lösung aus Issue 57 traf die Ursache nicht.** Sie teilte große Dateien, die Summe blieb gleich.
- **Mit dem Entfernen von WebGL2 hat der Fehler nichts zu tun.** Es war in diesem Stand noch nicht enthalten. Der Hinweis im Hangar („3D braucht WebGPU oder WebGL 2“) war falsch: Er erschien bei jedem Fehler.

## Lösung

Die Bausätze werden beim Bauen als Netze gepackt, verlustfrei ([ADR 0036](../../adr/0036-kits-are-packed-as-meshes.md)).

| Bausatz | vorher | jetzt |
|---|---:|---:|
| `fels` | 48,8 MB | 30,1 MB |
| `tatooine` | 45,9 MB | 14,1 MB |
| `gezeiten` | 12,3 MB | 4,0 MB |
| `triebwerk` | 11,9 MB | 8,6 MB |
| `baumleute` | 11,0 MB | 4,5 MB |
| `kalk` | 6,1 MB | 3,7 MB |
| `haftmond` | 2,7 MB | 0,8 MB |
| **ganzer Bau** | **171 MiB** | **101 MiB** |

Entpacken auf derselben Maschine (Node, 2 Kerne): `tatooine` 1,5 statt 3,6 s, `fels` 1,5 statt 3,8 s, `triebwerk` 0,8 s wie vorher.

**Dateiendung:** Die gepackten Dateien heißen `.woff2`, obwohl es keine Schriften sind. Der Host liefert Schriften, Bilder und JSON nachweislich Byte für Byte aus (26 Dateien verglichen). Eine unbekannte Endung wie `.bin` hat er noch nie ausgeliefert.

## Geprüft

- **Nachgestellter Host** (`/root/bin/host64.mjs`, 119 MiB für den ganzen Bau, Rest in Namensreihenfolge weg), Radeon Pro VII, WebGPU, „Hoch“: alle 245 Dateien passen, Vorschau in 3D nach 3 bis 5 s. Je ein Rennen auf den Strecken, die zusammen alle sieben Bausätze laden, ohne fehlende Datei und ohne Meldung: `boonta`, `reef`, `oovo`, `canopy`.
- **Der alte Bau** verliert dort dieselben Dateien wie am echten Host, seine Vorschau startet nicht.
- **Verlustfrei:** 1.122 Teile Byte für Byte gleich, bei jedem neuen Packen geprüft.
- **Speicher:** Der Bau läuft auf einer Maschine mit 2 GB, 593 MB blieben frei.

**Nicht geprüft:** der echte Host selbst. Er bekommt den neuen Bau erst nach dieser Sitzung.

# Podracer: Hyperspeed Legends

Fliege mit einem von **26 Racern** auf **17 Strecken**. Das Spiel läuft im Browser: solo, zu zweit am selben Bildschirm oder mit bis zu vier Spielern online. **Es braucht einen Browser mit WebGPU** (aktuelles Chrome oder Edge, Safari ab 26) und eine Adresse mit `https://` oder `http://localhost`. Ohne WebGPU nennt die Startseite die nötigen Schritte.

## Schnellstart

Mit Node.js 20 (ab 20.19) oder mindestens 22.12 und npm im Projektordner:

```sh
npm ci
npm run dev
```

Öffne die Adresse, die Vite ausgibt. Wenn du die fertige Einzeldatei hast, öffne stattdessen `dist/index.html` direkt im Browser. Für ein lokales Rennen brauchst du keinen Server.

1. Wechsle im Hauptmenü mit **Pfeil links/rechts** den Racer. Ein neues Profil ohne Spielstand startet mit GPT-01.
2. Wähle **Rennen starten**, eine Strecke und **Start**. Du kannst 0 bis 10 Gegner und vier Schwierigkeitsstufen wählen. Rundkurse haben 1 bis 7 Runden, Sprints ein festes Ziel.
3. Beende den Einführungsflug mit **Enter** oder **A** und gib nach dem Countdown mit **W** oder **RT** Schub. Beim Neustart entfällt der Flug.

## Cinder CX-32

Wähle **Hangar & Tuning → Racer → Cinder CX-32 → Diesen Pod fahren**. Yara Venn fliegt zwei Axialturbinen mit je 32 Schaufeln und einem violetten Energiebinder. Die starke Luftbremse hilft vor engen Kurven. Die außen liegenden Stellzylinder können bei Treffern abreißen.

Cinder ist der letzte Eintrag im Hangar. **CODEX-01** von Sena Ryde bleibt ein eigener Racer mit separater Lackierung und eigenem Tuning. [Cinder im Werkszustand](src/assets/lineup/cinder.webp) · [Alle Racer und Strecken](src/game/data.ts)

## Steuerung

Standardbelegung im Rennen. Unter **Einstellungen → Steuerung** kannst du Tasten und Gamepads neu belegen. Die Vorlage **Klassisch** benutzt die Pfeile zum Fahren und `I/K` sowie `J/L` für die Fluglage.

| Aktion | Tastatur | Gamepad |
|---|---|---|
| Schub / Bremse und Umkehrschub | `W` / `S` | RT / LT |
| Lenken | `A` / `D` | Linker Stick |
| Boost | `Shift` | A |
| Luftbremse / Slide | Leertaste | B, LB oder RB |
| Nase senken / heben | Pfeil hoch / runter | Rechter Stick vor / zurück |
| Nach links / rechts rollen | Pfeil links / rechts | Rechter Stick links / rechts |
| Reparieren | `R` halten | X halten |
| Kamera wechseln | `C` | Y |
| Rückblick | `V` halten | R3 halten |
| Zurück auf die Strecke | Rücktaste | Back / Select |
| Pause | `Esc` oder `P` | Start |

`C` wechselt zwischen Verfolger, Verfolger (fern), Cockpit, Motorhaube, TV-Kamera und Kino-Orbit. Beim Loslassen des Rückblicks kehrst du zur gewählten Kamera zurück. Bei älteren Profilen bleibt eine schon anderweitig belegte Taste erhalten. Wähle dann unter **Rückblick (halten)** eine freie Taste.

Im Menü bewegst du die Auswahl mit Steuerkreuz oder linkem Stick. **A** bestätigt, **B** geht zurück. Ziehe in der Modellansicht mit der Maus, zoome mit dem Rad und setze die Ansicht mit Doppelklick zurück. Im Hangar dreht auch der rechte Stick den Pod.

## Hangar und Rennen

**Ausstattung.** Die sieben Tuningwerte haben je fünf Ausbaustufen. Tuning-Teile werden ab Stufe 2 und 4 sichtbar. Die Style-Teile für Finnen, Einlass, Düse und Kanzel ändern nur das Aussehen. Mit **Triebwerk testen** hörst du den gewählten Antrieb, ohne ein Rennen zu starten. Die Schadens-Vorschau beschädigt den gespeicherten Pod nicht.

**Boost und Reparatur.** Halte unter Schub bei mehr als 35 m/s den Boost. Der Balken zeigt die Hitze. Zu lange im roten Bereich kostet Triebwerkszustand. Nach einer Überhitzung muss die Hitze unter 55 % fallen. Meldet das HUD einen Defekt, ist eine Seite unter 20 % gefallen: Repariere, bis beide Seiten mindestens 35 % erreichen, und lass die Reparaturtaste los. Die Reparatur bremst und ersetzt keine abgerissenen Teile. Auch das manuelle Zurücksetzen repariert nicht.

**Strecke lesen.** Auf der Karte ist die Hauptstrecke weiß, eine Abkürzung gelb, ein Höhlenabzweig hellblau und eine Nebenstrecke violett. Nimm vor einer engen Kurve mit der Luftbremse Tempo heraus. Für einen weiten Sprung die Nase anheben. Eis rutscht nach, eine Spur im Pulverschnee erleichtert die Weiterfahrt, über Lava heizen die Triebwerke besonders schnell auf.

**Oovo IV.** Der Rundkurs **Oovo-IV-Gefängnis** läuft zu zwei Dritteln **in** der Station: Zellentrakte, Kapselhafen, Luftwerk und Umwälzwerk, dazwischen Zellenhof, Schwerelosigkeitsröhren und Erzkaverne. Der **Henker-Sprint** führt durch den stillgelegten Tagebau daneben. Steuere dort auch in der Höhe, um Asteroiden auszuweichen. Tageszeit und Wetter richten sich auf diesem Mond immer nach der Weltvorgabe.

## Mehrspieler

### Splitscreen

Wähle **Splitscreen** und schließe mindestens ein Gamepad an. Drücke eine Taste, damit der Browser es erkennt. Mit einem Pad spielt Spieler 1 auf der Tastatur und Spieler 2 am Pad. **Tauschen** kehrt diese Zuordnung um. Bei zwei Pads werden nur die Pads getauscht, die Tastatur bleibt bei Spieler 1. Im Hangar und bei der Gamepad-Belegung kannst du zwischen Spieler 1 und 2 wechseln.

Beide können denselben Racer wählen. Jeder steuert seine eigene Kamera und seinen Rückblick. Geht ein zugewiesenes Pad verloren, pausiert das Rennen. Nach dem ersten Zieleinlauf bleiben höchstens 45 Sekunden für den zweiten Spieler. Die Bildhälften liegen wahlweise über- oder nebeneinander. Kaskadenschatten und die Dynamik von Sand, Wasser und Lava sind hier aus.

### Online

1. Auf einem Rechner `npm run build:web` und anschließend `npm run server` ausführen. Der Server liefert Spiel und Relay standardmäßig auf Port `8787` aus. Mit `npm run server -- 9000` wählst du einen anderen Port.
2. Auf jedem Rechner dieselbe ausgegebene HTTP-Adresse öffnen. Unter **Online** die Server-Adresse leer lassen, wenn der Relay die Seite ausliefert. Bei einer separat geöffneten Datei die Adresse des Relay-Rechners eintragen.
3. Der Host wählt **Raum öffnen** und teilt den vierstelligen Code. Gäste wählen **Beitreten**, ihren Racer und **Bereit**. Der Host legt das Rennen fest und startet es.

Online pausiert nur deine Eingabe, nicht das Rennen. Verlässt der Host den Raum, schließt er für alle. Während des Rennens gibt es weder Beitritt noch Wiederverbindung. Online spielt eine Person pro Rechner. Nur Einzelrennen schreiben Bestzeiten.

Der mitgelieferte Relay spricht HTTP und WebSocket ohne TLS. Eine HTTPS-Seite braucht einen erreichbaren `wss://`-Endpunkt, etwa über einen Reverse-Proxy. Statisches Hosting allein stellt keine Räume bereit.

## Grafik und Profil

Unter **Einstellungen → Grafik & Ton** stehen Niedrig, Mittel, Hoch und Ultra zur Wahl. Hoch ist der Standard. Bei niedriger Bildrate zuerst die Render-Skalierung senken. Für Änderungen etwa an Texturen, Geometrie, Spiegelungen oder Renderer das Rennen neu starten. Die Anzeige im Rennen nennt das verwendete Grafiksystem.

Die Auswahl, beide Hangars, Steuerung, Grafik und Bestzeiten speichert der Browser lokal. Andere Browser, Serveradressen und die Einzeldatei teilen diesen Speicher nicht automatisch.

## Entwicklung

| Befehl | Ergebnis |
|---|---|
| `npm run build` | Ordner `dist/` für einen Webserver, Dateien bis 4 MiB; lokal mit `npm run preview` ansehen |
| `npm run build -- --einzeldatei` | eine einzige `dist/index.html` für den Offline-Start (über 90 MiB) |
| `npm run build:web` | Ordner `build/` für einen Webserver; lokal mit `npm run preview:web` ansehen |
| `npm run check` | TypeScript, Unit-Tests, Pod-Audit, Streckensimulation und Relay-Test |
| `npm run harness:build` | Browser-Prüfseiten in `tools/harness/out/` |
| `?bench=boonta` an der Adresse | Messlauf über eine Minute mit Text und JSON, siehe [Messlauf](docs/regeln/tests.md) |
| `npm run check:gpu` | Separater WebGPU-Check mit Puppeteer, siehe [Testaufbau](docs/regeln/tests.md) |

[Übergabe und Git-Stand](HANDOFF.md) · [Offene Arbeit](TODO.md) · [Gestaltung](DESIGN.md) · [Begriffe](CONTEXT.md) · [Verlauf und Archiv](docs/verlauf/README.md)

## Bildnachweis

- [Poly Haven](https://polyhaven.com) (CC0): `aerial_beach_01`, `sandstone_cracks`, `cliff_side`, `mud_cracked_dry_03`, `burned_ground_01`, `moon_02`, `brown_mud_02`, `forest_floor`, `river_small_rocks`, `metal_plate_02`, `coast_land_rocks_01`.
- [Poly Haven](https://polyhaven.com) (CC0), Himmel der neuen Grafik-Engine: `belfast_sunset_puresky`, `evening_road_01_puresky`, `industrial_sunset_02_puresky`, `industrial_sunset_puresky`, `kloofendal_28d_misty_puresky`, `kloofendal_48d_partly_cloudy_puresky`, `kloofendal_misty_morning_puresky`, `kloofendal_overcast_puresky`, `kloppenheim_02_puresky`, `kloppenheim_06_puresky`, `kloppenheim_07_puresky`, `mud_road_puresky`, `overcast_soil_puresky`, `qwantani_dawn_puresky`, `qwantani_dusk_1_puresky`, `qwantani_dusk_2_puresky`, `qwantani_moon_noon_puresky`, `qwantani_moonrise_puresky`, `qwantani_night_puresky`, `qwantani_sunset_puresky`, `rosendal_park_sunset_puresky`, `snow_field_2_puresky`, `snow_field_puresky`, `syferfontein_18d_clear_puresky`, `syferfontein_6d_clear_puresky`, `table_mountain_2_puresky`, `wasteland_clouds_puresky`. [Aufbereitung](tools/photos/sky.mjs).
- [ambientCG](https://ambientcg.com) (CC0): `Ice003`, `Lava001`, `Snow010A`, `Snow008A`.
- Pexels: Alfo Medeiros (Fels), Marina Leonova (Rinde), Alejandro Henriquez (Sand) und Engin Akyurt (Boden).

Die Karte `wash` kombiniert Sand aus dem eigenen CODEX-01-Modell mit dem Sandscan. Die Basis (1024) liegt als AVIF im Spiel, die HQ-Klasse (2048) in `public/hq`. [Aufbereitung beider Klassen](tools/photos/pbr.mjs), Ursprung der Basis: [pbr.py](tools/photos/pbr.py).
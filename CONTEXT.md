# Podracer – Glossary (`CONTEXT.md`)

Domain glossary for the browser podracing game. Use these terms consistently in docs, code comments and German UI text. Architectural decisions live in `docs/adr/`. (Pre-cleanup version: [docs/archiv/2026-12-23/CONTEXT.md](docs/archiv/2026-12-23/CONTEXT.md).)

## Racer & Pod

| Term | Meaning | Avoid |
|---|---|---|
| **Pod** | The vehicle: two or more engines, energy binder(s), control cables and one cockpit. | Podracer (that is the game), ship, car |
| **Racer** | One pod together with its pilot. There are **25** (all unlocked). | Fahrer, character, pod (when pilot is meant) |
| **Cockpit** | The gondola the pilot sits in, hanging on the cables behind the engines. | Kanzel (glass only), capsule, cabin |
| **Motorsattel** | Low load-bearing fitting on a turbine housing the cable gland. The cockpit counterpart is the **Winde**. | – |
| **Spinner** | Painted centre cap on the rotor shaft; turns with the blades. Cosmetic option (6 looks) in the Lack tab. | – |
| **Lenkklappe** | Curved, articulated side leaf hugging a turbine. Steering opens the inside bank, braking both, boost tucks them. Separate from nozzle petals. | – |
| **Scheinwerfer** | Bespoke 3D front headlight housing + multi-optic lens on each pod (`podLights.ts`), paired with flush port/starboard **Positionslichter**. | Suchscheinwerfer (that is on an Oovo IV Wachturm) |
| **Boostdruck** | Pressure (`boostSpool`) that builds after opening the boost valve and decays after closing it; drives thrust and effects. Distinct from engine heat. | – |
| **Rückansicht** | Look-back camera: hold action (`V`/`B`, `R3`) or selectable camera mode 6 (`CAMERA_NAMES[6]`). | – |
| **Gegner** | A racer flown by the AI. | Rival, Opponent (in UI text), Bot |

## Look & Customization

| Term | Meaning | Avoid |
|---|---|---|
| **Lackierung** | A pod's colours, pattern (6) and finish (3). | Skin, Livery (in UI text), Design |
| **Tuning** | The seven stat steps (0–5) of a pod. | Upgrade, Aufwertung |
| **Tuning-Teil** | Visible part mounted on the engine from a tuning tier (steps 2–3 small, 4–5 large). | Upgrade-Teil |
| **Style-Teil** | Cosmetic part in one of the four slots Finnen, Einlass, Düse, Kanzel (12 choices each). Changes no stat. | Kit, Bodykit, Zubehör |

## Damage

| Term | Meaning | Avoid |
|---|---|---|
| **Schadensmodell** | How one racer takes damage: its Panzerzonen and Bruchteile (`podDamage.ts`). | Schadensprofil, damage profile (in UI text) |
| **Panzerzone** | Hit direction (`front`, `side`, `top`, `belly`, `heat`) and the racer's damage factor there. | Trefferzone, hitbox |
| **Bruchteil** | Part that breaks off (or becomes `ausgefallen` / `instabil`) when an engine side's HP drops below 50 / 35 / 20 %. Returns only on crash respawn. | Schadensteil, break part (in UI text) |
| **Trümmerteil** | Separated, deformed component (incl. large curved cowling panels) that tumbles and settles on solid ground (max 128). Visual only, no collision. | – |
| **Treffermarke** | Burn and bare-metal mark on the hull where a hit landed. | Delle, dent |
| **Boost-Ausfall** | Afterburner lockout (`boostOut`) on severe damage (`< 28 %` one engine or `< 38 %` both); cleared by repairing both to `≥ 45 %` or crash respawn. | – |

## Track, Routes & Signage

| Term | Meaning | Avoid |
|---|---|---|
| **Untergrund** | What the track runs over in one passage: built deck or natural ground (25 total in `surfaces.ts`). Changes look, grip, top speed and heat. | Belag, Textur, surface (in UI text) |
| **Passage** | A stretch of track with one Untergrund. | Abschnitt, Sektor |
| **Nebenstrecke** | Long designer-drawn alternative route (`TrackDef.alts`). Four kinds: **Hochbahn** (`deck`, gantry on piers, may cross roads), **Stollen** (`mine`, roofed rock gallery), **Seitenschlucht** (`gorge`, open canyon), **Seeröhre** (`tube`, glass tube under the sea on Aquilaris). | Abkürzung, Alternativroute, Umleitung |
| **Abkürzung** | Short builder-found chord between two nearby stretches of the main road. | Nebenstrecke, Shortcut (in UI text) |
| **Höhlenabzweig** | Side tube leaving a cave and rejoining it further on (`Path.isCave`). | Nebenstrecke, Seitenstollen |
| **Weitsprung** | Jump over a gap `> 90 m` from a 56 m / 6 m ramp (114–116 m). Cleared at full speed; too slow hits the far cliff (`WIDE_GAP` > 50 m). | Sprung alone, Mega-Sprung, Boost-Sprung |
| **Abwurf** | Edge after a gentle climb where the road drops 12–18 m lower (`TrackDef.drops`). | Klippe, Stufe, Drop (in UI text) |
| **Kehrtunnel** | Long tunnel around a hairpin inside rock (`TrackDef.tunnels.at`). | Kehre alone |
| **Wendel** | Main-road helix winding a full turn or more over/under itself (e.g. inside the Wendelhöhle). | Helix (in UI text), Spirale, Schleife |
| **Tiefseeröhre** | Long main-road underwater tube placed via `TrackDef.seaTube` (Hufeisenriff-Sprint: 1.29 km, floor 41 m below sea). | Seeröhre (Nebenstrecke), Unterwassertunnel alone |
| **Glaskuppel** | Glass-vaulted dome (38 m, steel crown spine, road +22 % wider) in the middle of a Tiefseeröhre. | Kuppel alone, Dom |
| **Gefängnisblock** | Drive-through cell/transfer complex on Oovo IV (`detention.ts`): Block 07 (circuit, 432 m), Block 12 (Henker-Sprint, 264 m). | – |
| **Erzkaverne** | Main-road mine cave on both Oovo IV tracks (steel arches, sodium lamps). | Höhle (on Oovo IV), Tunnel |
| **Halde** | Single-sided rock spoil ridge covering an Oovo IV Stollen or Erzkaverne from outside. | Berm, Hügel, Massiv |
| **Kurvenleittafel** | Amber board outside a bend with six running chevrons; blue forward markers indicate straight crossings on lakes/plateaus. | Pfeiltafel |
| **Pfeiltafel** | Violet board with running chevrons before a Nebenstrecke fork. | Kurventafel, Schild |
| **Flutlicht** | Two fixed 3-head lamp masts at a Nebenstrecke fork (cold white at Hochbahn, sodium yellow at Stollen; always on at Oovo IV, else follows time of day). | Suchscheinwerfer |
| **Felsgrenze** / **Felsreihe** | Solid physics border of an open natural passage / the visible row of individual rocks along it. | Felswand, Leitplanke, Bande, Felsband |
| **Schulter** | Natural road surface extending past the edge down into the terrain and fading out. | Randstreifen, Bankett, Böschung |
| **Verwehung** | Static sand or snow blown against a border, thinning towards the road centre. | Düne, Schneewehe |
| **Lavagraben** | Trench on both sides of every Vulkanwelt road (4–30 m past edge, 14 m deep). | Graben (snow trench), Furche, Rinne |

### Named Nebenstrecken & Caves

| Track | Nebenstrecken | Named cave / tube |
|---|---|---|
| Oovo-IV-Gefängnis | Kraterquerung (Hochbahn), Alter Stollen (Stollen) | Erzkaverne |
| Magma-Inferno | Lavaröhre (Stollen), Hochbahn | – |
| Aquilaris-Küstenlauf | Seebrücke (Hochbahn), Seeröhre | Unterwassertunnel |
| Hufeisenriff-Sprint | Riffsteg (Hochbahn), Riffkanal (Seitenschlucht), Lagunenröhre (Seeröhre, longest Seeröhre) | Tiefseeröhre + Glaskuppel |
| Kronendach-Ring | Kronenpfad (Hochbahn), Wurzelstollen (Stollen), Farnklamm (Seitenschlucht) | Wurzelhöhle |
| Methan-Derby | Pipeline-Trasse (Hochbahn), Nordklamm (Seitenschlucht), Pumpstollen (Stollen) | Gasspeicher-Kaverne |
| Malastare-100-Sprint | Raffineriebrücke (Hochbahn), Förderstollen (Stollen, 2.46 km – tied with Mos-Espa as longest Stollen), Sumpfklamm (Seitenschlucht) | – |
| Prismen-Ring | Splitterklamm (Seitenschlucht), Gratbahn (Hochbahn), Prismenstollen (Stollen) | Kristalldom |
| Kristallschlucht-Sprint | Kehrenklamm (Seitenschlucht), Kristallstollen (Stollen), Schluchtbahn (Hochbahn) | Wendelhöhle |

## World Ambience & Surface Effects

| Term | Meaning | Avoid |
|---|---|---|
| **Rennlager** | Roadside race-day camp (`ambience.ts`) with **Wimpelmasten**, **Lichterkette** and fire bowl (Tatooine: tents/awning; Ando Prime: **Schneekuppel**; Vulkanwelt: **Schutzbunker** + gold-foil **Hitzeschild**). | Camp, Zeltlager, Iglu, Fahnenmast, Girlande |
| **Ausguck** | Row of Wimpelmasten, Lichterketten and fire baskets on a canyon/Seitenschlucht rim. | Wachturm, Tribüne |
| **Wachturm** / **Suchscheinwerfer** | Oovo IV roadside guard tower and its sweeping lamp that tracks passing pods (player first). | Gefängnisturm (skyline), Spot, Scheinwerfer |
| **Schneestange** / **Lauflicht** | Ando Prime striped marker pole (amber left, sea green right) and its forward-running light wave. | Leitpfosten, Bake |
| **Polarlicht** | Green-to-violet night-sky curtains on Ando Prime (`sky.ts`). | Aurora (that is Aurora XR-7), Nordlicht |
| **Glutkegel**, **Glutader**, **Lavafontäne** | Vulkanwelt roadside spatter cone (7–28 m), glowing lava vein, and decorative rising/falling lava lumps. | Vulkan (landmark), Lava-Schlot (hazard), Ausbruch |
| **Pfahldorf**, **Pfahlhütte**, **Einbaum** | Dschungelmond camp on stilts with dugout boat; roadside **Leuchtpilz** clumps emit **Leuchtsporen**. | Baumhaus, Kanu, Riesenpilz, Glühwürmchen |
| **Küstenwache-Posten**, **Sonnensegel**, **Seezeichen**, **Leuchtbake** | Aquilaris beach post (shade sails, hauled-ashore sea marks) and alternating fairway beacons (red can left, green cone right, double flash). | Strandlager, Plane, Boje, Leuchtturm |
| **Schürferlager**, **Bohrturm**, **Wohnkapsel**, **Kristallkiste**, **Wegkristall** | Kristallschluchten prospector camp and socketed cut roadside crystals glowing in a wave against the race. | Mine, Bohrinsel, Container, Stele (in UI) |
| **Pumpstation**, **Fackelturm**, **Kugeltank**, **Ventilkreuz**, **Gasfackel**, **Irrlicht** | Malastare methane-worker station (orange flare stack, no fire bowl), roadside blue-flame pipes, and blue marsh-gas flames on swamp/methane basins. | Schornstein, Gastank, Sumpflicht |
| **Schneedecke** | 1–3 m 3D powder-snow drifts (`snowField.ts`); pods plough trenches (fresh 86 % / trench 99 % top speed). | Schneeschicht, Pulverschnee (Untergrund) |
| **Furche** | 3D trough + low rims pressed into loose ground by an engine bank (`sandField.ts`, look only). | Fahrspur (flat stripe), Graben, Rille |
| **Sandschleier** / **Schneefegen** | Wind-driven thin veil of grains over loose ground / snow and ice. | Verwehung, Staubwolke, Schneetreiben |
| **Kielwasser**, **Dünung**, **Gischt**, **Seespiegel** | Pod wake + foam on liquid; wind-driven open-water waves; airborne spray (sheet/drops/mist); extra planar reflection of nearby pods/beacons on lakes. | Spur, Seegang, Heckwelle |
| **Staubfahne** / **Mondstaub** | Wake whirled up from loose ground (look only) / Oovo IV's `regolith` and its slow-sinking whirling wake. | Staubwolke, Rauch (damaged engine), Sand (on Oovo IV) |

## Multiplayer

| Term | Meaning | Avoid |
|---|---|---|
| **Spieler** | A human in a race (`Human` in `RaceSession`; single player: „Du", splitscreen: 2, online: up to 4). | Player (in UI), Mensch, User, Pilot |
| **Ansicht** | One Spieler's camera, PostFX, HUD, minimap, audio and `CanvasTarget` (`PlayerView`). | Viewport, Kamera, Bildschirmhälfte |
| **Splitscreen** | Two Spieler on one screen (Übereinander / Nebeneinander, WebGPU only, no best times). | geteilter Bildschirm, Couch-Koop |
| **Host** / **Gast** | Online: Platz 0 (opens Raum, computes Gegner/start/finish/result) / Platz 1–3 (computes own pod, presses „Bereit"). | Server, Leiter, Client (in UI), Mitspieler |
| **Raum** / **Platz** | Online session with 4-char code (no 0/O, 1/I/L), locked in race / one of its 4 seats (white, yellow, cyan, pink). | Lobby (the screen), Match, Slot (in UI) |
| **Relay** | Small Node WebSocket server (`server/relay.mjs`, `npm run server`); holds Räume, relays messages, provides clock, optionally serves `build/`. | Host, Spielserver |
| **Fremder Pod** | Online pod computed on another machine (`PodState.remote`), buffered 100 ms; never stepped/pushed/damaged locally. | Netzwerk-Pod, Geist, Remote-Pod |

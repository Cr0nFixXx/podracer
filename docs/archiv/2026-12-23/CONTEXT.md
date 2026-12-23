> **Archiviert am 2026-12-23** (Stand `492ae6d`, vor der Doku-Aufräumung). Historischer Stand, nicht mehr gepflegt – aktuelle Fassung: [`CONTEXT.md`](../../../CONTEXT.md).

# Podracer

A browser podracing game: racers fly pods over tracks on several planets. This glossary fixes the words for pods, their look, their damage and the ground they fly over.

## Language

### Racer

**Pod**:
The vehicle: two or more engines, the energy binder between them, the control cables and one cockpit.
_Avoid_: Podracer (that is the game), ship, car

**Racer**:
One pod together with its pilot. There are 22.
_Avoid_: Fahrer, character, pod (when the pilot is meant too)

**Cockpit**:
The gondola the pilot sits in; it hangs on the cables behind the engines.
_Avoid_: Kanzel (that is only the glass), capsule, cabin

**Motorsattel**:
The low load-bearing part on a turbine that houses the cable gland. The matching attachment on the cockpit is the Winde.

**Boostdruck**:
The pressure that builds after opening the boost valve and decays after closing it. It drives thrust and effects. It is not the measured engine heat.

**Kurvenleittafel**:
An amber board outside a bend. Six running chevrons follow the turn. A blue forward marker indicates a straight crossing, not a turn or a fork.

**Spinner**:
The painted centre cap on the rotor shaft. It turns with the blades; the pattern is a cosmetic option in the Lack tab.

**Lenkklappe**:
An articulated side leaf on a turbine. Steering opens the inside bank, braking both. This is separate from the nozzle petals that open under boost.

**Gegner**:
A racer flown by the AI.
_Avoid_: Rival, Opponent (in UI text), Bot

### Look

**Lackierung**:
A pod's colours, pattern and finish.
_Avoid_: Skin, Livery (in UI text), Design

**Tuning**:
The seven stat steps (0–5) of a pod.
_Avoid_: Upgrade, Aufwertung

**Tuning-Teil**:
A visible part on the pod that follows a tuning step.
_Avoid_: Upgrade-Teil

**Style-Teil**:
A freely chosen look part in one of the slots Finnen, Einlass, Düse, Kanzel. It changes no stat.
_Avoid_: Kit, Bodykit, Zubehör

### Damage

**Schadensmodell**:
How one racer takes damage: its Panzerzonen and its Bruchteile.
_Avoid_: Schadensprofil, damage profile (in UI text)

**Panzerzone**:
A direction a hit comes from (front, side, top, belly, heat) together with the racer's toughness there.
_Avoid_: Trefferzone, hitbox

**Bruchteil**:
A part that breaks off when an engine side's health falls through a step. It stays gone until respawn.
_Avoid_: Schadensteil, break part (in UI text)

**Trümmerteil**:
A piece of the actual deformed component after separation. It can settle on the surface and remain there on later laps. It is visual, not a collision obstacle.

**Gefängnisblock**:
The drive-through cell and transfer complex on a main Oovo IV route. Block 07 is on the circuit; Block 12 is on Henker-Sprint. It is separate from the towers and the orbital stations.

**Treffermarke**:
A burn and bare-metal mark on the hull where a hit landed.
_Avoid_: Delle, dent

### Track

**Untergrund**:
What the track runs over in one passage: the built deck or a natural ground (sand, rock, snow, ice, mud …). It changes look, grip, top speed and engine heat.
_Avoid_: Belag, Textur (that is only its picture), surface (in UI text)

**Passage**:
A stretch of track with one Untergrund.
_Avoid_: Abschnitt (that is any stretch), Sektor

**Nebenstrecke**:
A long alternative route the designer draws: it leaves the main road at a fork, runs on a level of its own and comes back at a merge. Four kinds: **Hochbahn** (a gantry on piers; it may cross over other roads), **Stollen** (a roofed gallery in the rock), **Seitenschlucht** (an open gorge between canyon walls) and **Seeröhre** (a glass tube under the sea; only on a world with a sea).
_Avoid_: Abkürzung (that is the short chord between two points of the main road), Alternativroute, Umleitung

**Abkürzung**:
A short chord between two nearby stretches of the main road. The builder finds it; a hint in the track definition says where to look.
_Avoid_: Nebenstrecke (that is long and drawn by hand), Shortcut (in UI text)

**Höhlenabzweig**:
A side tube that leaves a cave and joins it again further on.
_Avoid_: Nebenstrecke, Seitenstollen

**Weitsprung**:
A jump over a gap wider than 90 m from a long, high ramp (Kronendach-Ring and Methan-Derby: 116 m, Malastare-100-Sprint, Prismen-Ring, Kristallschlucht-Sprint and Hufeisenriff-Sprint: 114 m). A pod clears it at full speed; one that arrives too slow (80 m/s) hits the cliff on the far side and comes back behind the gap.
_Avoid_: Sprung alone (that is any ramp jump), Mega-Sprung, Boost-Sprung

**Abwurf**:
An edge where the road ends after a gentle climb and goes on 12–18 m lower; the pod flies off it and comes down about 130 m further on.
_Avoid_: Klippe (that is the far side of a wide gap), Stufe, Drop (in UI text)

**Kronenpfad**, **Wurzelstollen**, **Farnklamm**:
The three Nebenstrecken of the Kronendach-Ring (2026-12-12): a Hochbahn on piers in the tree tops through the east bow, a Stollen across the south loop, a Seitenschlucht past the first S. Its cave is the **Wurzelhöhle** (six chambers, two Höhlenabzweige).
_Avoid_: Flussklamm (the name in the design sheet)

**Pipeline-Trasse**, **Nordklamm**, **Pumpstollen**:
The three Nebenstrecken of the Methan-Derby (2026-12-12): a Hochbahn past the south-west corner and over the cross-drive, a Seitenschlucht across the north bow (cave, methane lake and Weitsprung stay on the main road), a Stollen in a wave through the inside of the west ear. Its cave is the **Gasspeicher-Kaverne** in the north bow (five chambers, one Höhlenabzweig) – the first cave on Malastare.
_Avoid_: Kaverne alone (the Erzkaverne is on Oovo IV)

**Raffineriebrücke**, **Förderstollen**, **Sumpfklamm**:
The three Nebenstrecken of the Malastare-100-Sprint (2026-12-12): a Hochbahn across the east loop and over the S of lane 3, a Stollen that snakes through the middle of the braid between lane 1 and lane 3 (2.46 km – the longest Nebenstrecke of the game), a Seitenschlucht out of the straight before the swamp hairpin and down the inside of it.
_Avoid_: Raffinerie alone (the refinery is the theme, not a site)

**Splitterklamm**, **Gratbahn**, **Prismenstollen**:
The three Nebenstrecken of the Prismen-Ring (2026-12-19): a Seitenschlucht across the south-west hook, a Hochbahn across the west turn that ends on the third leg, a Stollen that bypasses the ridge (Weitsprung and ridge tunnel). Its cave is the **Kristalldom** in the summit loop (six chambers, one Höhlenabzweig).

**Kehrenklamm**, **Kristallstollen**, **Schluchtbahn**:
The three Nebenstrecken of the Kristallschlucht-Sprint (2026-12-19): a Seitenschlucht from the second hairpin to the swan-neck straight, a Stollen across the swan neck, a Hochbahn from the bottom of the sack over the way home and past the Abwurf. Its cave is the **Wendelhöhle** – a Wendel of 316 m radius that winds down 38 m and leaves under its own entry (five chambers, two Höhlenabzweige).
_Avoid_: Nordklamm (the name on the design sheet; that is the Methan-Derby's), Spiralhöhle

**Kehrtunnel**:
A long tunnel round a hairpin inside the rock, set with a wanted place (`TrackDef.tunnels.at`, 2026-12-19): the east hairpin of the Prismen-Ring (476 m) and the dent of the swan neck on the Kristallschlucht-Sprint (520 m).
_Avoid_: Kehre alone (that is the hairpin itself)

**Halde**:
The ridge of rock that covers a Stollen or the Erzkaverne on Oovo IV from outside – the moon has no mountain over its caves.
_Avoid_: Berm (that is the earth bank beside a built tunnel), Hügel, Massiv

**Erzkaverne**:
The cave on the main road of both Oovo IV tracks: a mine with steel arches and sodium lamps.
_Avoid_: Höhle (on Oovo IV), Tunnel

**Wachturm**:
A guard tower beside the open main road of an Oovo IV track; it carries one Suchscheinwerfer.
_Avoid_: Gefängnisturm (that is one of the five big towers of the skyline), Mast

**Suchscheinwerfer**:
The lamp of a Wachturm: its spot sweeps a stretch of road and holds a pod that enters it – the player's pod first.
_Avoid_: Spot, Scheinwerfer (that is the player's head lamp)

**Flutlicht**:
The fixed lamps at the fork of a Nebenstrecke: two masts with three lamp heads each – cold white at a Hochbahn, sodium yellow at a Stollen. On Oovo IV they always burn; on every other world they follow the time of day.
_Avoid_: Suchscheinwerfer (that one moves)

**Pfeiltafel**:
The violet board with running chevrons before the fork of a Nebenstrecke; it points to the side the route leaves.
_Avoid_: Kurventafel (the yellow arrow board on the outside of a corner), Schild

**Seitenschlucht**:
A Nebenstrecke that runs open between canyon walls of its own, away from the main road.
_Avoid_: Canyon (that is a walled stretch of the main road), Schlucht alone, Stollen (that one has a roof)

**Rennlager**:
A race-day camp beside the open main road: Wimpelmasten with a Lichterkette between them and a fire bowl – on Tatooine with a sun awning and round tents, on Ando Prime with Schneekuppeln, drums and crates, on the Vulkanwelt with Schutzbunker, Hitzeschilde, drums and crates (a volcano watch). On the Dschungelmond its place is taken by the Pfahldorf, on Aquilaris by the Küstenwache-Posten, in the Kristallschluchten by the Schürferlager, on Malastare by the Pumpstation.
_Avoid_: Camp, Zeltlager, Dorf (the settlements are landmarks)

**Ausguck**:
A row of Wimpelmasten with Lichterketten and fire baskets on the rim of a canyon or a Seitenschlucht (Tatooine, Ando Prime, Vulkanwelt, Dschungelmond, Kristallschluchten, Malastare) – what a pod down in the canyon sees against the sky.
_Avoid_: Wachturm (Oovo IV), Tribüne (the built grandstands)

**Wimpelmast**, **Lichterkette**:
A mast (wood on Tatooine, metal on Ando Prime and the Vulkanwelt, bamboo on the Dschungelmond, painted white on Aquilaris, pale steel in the Kristallschluchten, weathered steel on Malastare) with two or three pennants · a sagging wire with coloured lamps between two masts. The lamps glow faintly by day and burn at night.
_Avoid_: Fahnenmast, Girlande

**Schneekuppel**:
The hut of a Rennlager on Ando Prime: a low dome of snow with a porch; warm light falls out of its doorway.
_Avoid_: Iglu, Zelt

**Schneestange**, **Lauflicht**:
A striped marker pole beside the open main road of Ando Prime with a lamp on top – amber on the left of the road, sea green on the right · the lamps of the Schneestangen flashing one after the other: a light that runs ahead along the road.
_Avoid_: Leitpfosten, Bake (the beacons on the road border), Lichterkette (that one hangs between masts)

**Schutzbunker**:
The hut of a Rennlager on the Vulkanwelt: a ribbed half barrel of concrete with a dark doorway, cold light behind it and a lamp over the door.
_Avoid_: Bunker alone, Hütte, Zelt

**Hitzeschild**:
A panel of gold foil leaning back on struts; three in a row shield a Rennlager on the Vulkanwelt.
_Avoid_: Plasma-Hitzeschild (that is the glow under a pod over the lava lake), Schutzwand

**Glutkegel**:
A spatter cone beside the open main road of the Vulkanwelt, 7–28 m high: black slag, a ragged rim, a glowing crater with lava in it.
_Avoid_: Vulkan (the volcanoes are landmarks), Schlot, Lava-Schlot (that is the hazard on the road)

**Glutader**:
A vein of glowing lava – down the flank of a Glutkegel, and in the rock of the caves of the Vulkanwelt.
_Avoid_: Lavastrom, Riss

**Lavafontäne**:
The lumps of glowing lava a Glutkegel throws up and lets fall, again and again. Look only.
_Avoid_: Ausbruch (that is the hazard on the road), Funken

**Lavaröhre**:
The Stollen of Magma-Inferno: it runs under the shore of the lava lake.
_Avoid_: Lavatunnel, Höhle (that is the cave of the main road)

**Lavagraben**:
The trench on both sides of every road of the Vulkanwelt: it starts 4 m beyond the road edge and is 14 m deep 30 m beyond it – the road runs on a dam. Whatever stands beside the road stands beyond it.
_Avoid_: Graben alone (that is the trench a pod cuts into powder snow), Furche (that is pressed by an engine bank), Rinne

**Pfahldorf**:
The village of the river people beside the open main road of the Dschungelmond – the Rennlager of that world: one or two Pfahlhütten (never none), an Einbaum, a fire bowl, baskets and crates, bamboo masts with pennants and lantern strings.
_Avoid_: Rennlager (on the Dschungelmond), Dorf alone (the settlements are landmarks), Camp

**Pfahlhütte**:
A hut on stilts in a Pfahldorf: cane walls, a lit door, a two-tier roof of palm leaves, a ladder, a lantern. The stilts lift its floor about to the height of the road.
_Avoid_: Hütte alone, Baumhaus, Zelt

**Einbaum**:
The dugout boat that lies on two logs between the huts of a Pfahldorf.
_Avoid_: Kanu, Boot

**Leuchtpilz**:
A glowing mushroom beside the open main road of the Dschungelmond, in clumps of one big and two small ones; its gills shine jade or violet. A young relative of the giant mushrooms of that moon.
_Avoid_: Riesenpilz (that is the landmark-sized decor), Pilzlampe

**Leuchtspore**:
A glowing spore that drifts up from a big Leuchtpilz. Look only.
_Avoid_: Funken, Glühwürmchen

**Seeröhre**:
A Nebenstrecke that dives under the sea: behind its portals it ramps down until its roof lies 3.2 m below the water, runs as a glass tube (21 m high, no walls) and comes up again before the merge. Only on a world with a sea (Aquilaris). The main road of each Aquilaris track has its own underwater tunnel as well (on the Hufeisenriff-Sprint since 2026-12-19: the Tiefseeröhre).
_Avoid_: Unterwassertunnel (that is the tube of the main road), Röhre alone (the zero-g tubes of Oovo IV and Executioner), Stollen

**Seebrücke**:
The Hochbahn of the Aquilaris-Küstenlauf: it flies over the harbour bay.
_Avoid_: Skyway, Viadukt (that is where the main road crosses itself)

**Riffkanal**:
The Seitenschlucht of the Hufeisenriff-Sprint: since 2026-12-19 it crosses the base of the spit (Landzunge) in a double S (1.93 km). Until then it cut straight through the reef island of the old horseshoe.
_Avoid_: Kanal alone, Riffschlucht

**Riffsteg**:
The Hochbahn of the Hufeisenriff-Sprint (2026-12-19): a gantry over the lagoon beside the Tiefseeröhre (1.32 km).
_Avoid_: Seebrücke (that is the Hochbahn of the Küstenlauf), Steg alone

**Lagunenröhre**:
The Seeröhre of the Hufeisenriff-Sprint (2026-12-19): under the lagoon from the north-west into the east flank, 1.65 km under glass – the longest Seeröhre of the game.
_Avoid_: Tiefseeröhre (that is the tube of the main road)

**Tiefseeröhre**:
The long sea tube of a main road, set with a wanted place (`TrackDef.seaTube`, 2026-12-19): on the Hufeisenriff-Sprint it runs 1.29 km round the north of the lagoon island, its floor 41 m under the sea, with a Glaskuppel in its middle. It takes the room of the two short underwater tunnels the builder places by itself.
_Avoid_: Seeröhre (that is the Nebenstrecke), Unterwassertunnel alone (the short tubes of the main road)

**Glaskuppel**:
The glass dome in the middle of a Tiefseeröhre: the roof rises to the wanted height (38 m on the Hufeisenriff-Sprint), the whole vault is glass down to the window sill except a steel spine at the crown that carries the lamps, and the road is 22 % wider under it.
_Avoid_: Kuppel alone, Dom (the Kristalldom is a cave)

**Küstenwache-Posten**:
The post of the coast guard on the beach beside the open main road of Aquilaris – the Rennlager of that world: white Wimpelmasten with Lichterketten, two Sonnensegel, one or two Seezeichen on their cradle, a boat with a white hull on two logs, a fire bowl, drums and crates. Nothing of it stands lower than 1.2 m above the sea.
_Avoid_: Rennlager (on Aquilaris), Hafen (that is a loop of the Küstenlauf), Strandlager

**Sonnensegel**:
A triangular shade sail spanned on posts of different height – the low one towards the road; two stand in a Küstenwache-Posten. (Tatooine's camps have a striped sun awning instead.)
_Avoid_: Plane, Zelt

**Seezeichen**:
A sea mark hauled ashore and standing on its cradle in a Küstenwache-Posten: a float in the colour of a fairway below and white above, a small tower, a top mark (can = red, cone = green) and a lamp that still flashes.
_Avoid_: Boje alone, Leuchtbake (that one stands beside the road)

**Leuchtbake**:
A beacon beside the open main road of Aquilaris, about every 120 m, sides alternating as in a fairway: red with a can on the left of the direction of travel, green with a cone on the right. White column on a concrete footing, two bands, a gallery, top mark and lamp; its foot may stand in the shallows. Its lamp flashes twice per period.
_Avoid_: Bake alone (the beacons on the road border), Leuchtturm, Schneestange

**Prismen-Ring**:
The circuit of the Kristallschluchten (`prism`, added 2026-12-11; redrawn 2026-12-19): a mountain of crystal – three legs up, each a storey higher, the summit loop through the Kristalldom, the Weitsprung on the ridge and the plunge under all three legs. Until 2026-12-19 it was the six-sided cross-section of a rock crystal with a Wendel at its east and its west corner.
_Avoid_: Prisma alone, Kristall-Ring, Hexagon

**Wendel**:
A stretch where the main road winds round in a helix – a full turn or more – and passes over or under itself (the Prismen-Ring of 2026-12-11: 420° to the left on a tightening radius, 46 m up or down; the Kristallschlucht-Sprint since 2026-12-19: a Wendel of 316 m radius inside the Wendelhöhle, it winds down 38 m and leaves under its own entry)._Avoid_: Helix (in UI text), Spirale, Schleife (that is any loop of a track)

**Schürferlager**:
The camp of crystal prospectors beside the open main road of the Kristallschluchten – the Rennlager of that world: a Bohrturm, one or two Wohnkapseln, Kristallkisten, a bowl of embers, drums and crates, masts of pale steel with lime, white, teal, copper and graphite pennants.
_Avoid_: Rennlager (in the Kristallschluchten), Mine, Bergwerk (that is Oovo IV), Camp

**Bohrturm**:
The drill rig of a Schürferlager: a machine house, a slim four-sided tower with two iron bands, crown block and jib, a red lamp on top that flashes twice and pauses.
_Avoid_: Bohrinsel, Förderturm, Mast

**Wohnkapsel**:
The living capsule of a Schürferlager: a six-sided drum on four legs with a coloured band, a lit door, a ramp and a dish.
_Avoid_: Container, Hütte, Kuppel

**Kristallkiste**:
An open crate of glowing raw crystal in a Schürferlager.
_Avoid_: Kiste alone (the plain crates), Erzkiste

**Wegkristall**:
A single cut six-sided crystal, upright in a dark metal socket with three claws, beside the open main road of the Kristallschluchten – violet or ice blue; its glow swells and fades in a wave that runs against the race. Something made, not a natural crystal.
_Avoid_: Kristall alone, Kristallcluster (the natural decor), Stele (in UI text), Leuchtbake

**Pumpstation**:
The station of the methane workers beside the open main road of Malastare – the Rennlager of that world: two Wimpelmasten with a Lichterkette, a Fackelturm in place of the third mast, one or two Kugeltanks, one or two Ventilkreuze, drums and crates. Its fire is the flame on the Fackelturm – it has no ember bowl.
_Avoid_: Rennlager (on Malastare), Raffinerie (the refinery is the theme, not a site), Pumpe alone

**Fackelturm**:
The flare stack of a Pumpstation: a tapering pipe of dark rusty steel on a concrete foot, with struts, a gallery under the tip and a flared burner on which an orange flame burns; a knock-out drum stands beside it.
_Avoid_: Schornstein, Lava-Schlot (the hazard on the road), Gasfackel (that one is small and blue)

**Kugeltank**:
A ball tank of a Pumpstation on six legs, with a band round its middle, a ladder and a valve dome with an amber lamp; on low ground it stands high like a water tower.
_Avoid_: Tank alone, Gastank, Kessel

**Ventilkreuz**:
A valve of a Pumpstation: a pipe on a concrete sleeper, the valve with a lime hand wheel, and a post with a green or amber pressure light facing the road.
_Avoid_: Ventil alone, Hahn, Schieber

**Gasfackel**:
A small blue methane flame on a pipe out of a concrete cone beside the open main road of Malastare, about every 72 m on alternating sides. It belongs to the road, not to a site.
_Avoid_: Fackelturm (that is part of a Pumpstation), Fackel alone, Gasflamme

**Irrlicht**:
A small blue flame of marsh gas that burns ON a lake basin of Malastare – the swamp and the methane lake –, over the road and out on the liquid beyond its edge.
_Avoid_: Sumpflicht, Leuchtspore (that is the Dschungelmond), Gasfackel

**Polarlicht**:
The curtains of green and violet light in the night sky of Ando Prime; they come and go with the stars.
_Avoid_: Aurora (that is a pod: Aurora XR-7), Nordlicht

**Felsgrenze**:
The solid border of a natural passage where no canyon wall stands: one line for the physics, as high as the rocks are tall.
_Avoid_: Felswand (that is a canyon wall), Leitplanke, Bande

**Felsreihe**:
The row of single rocks the player sees along a Felsgrenze.
_Avoid_: Felsband, Felsmauer

**Schulter**:
The ground of a natural road beyond the road edge: it comes down to the terrain and thins out into it.
_Avoid_: Randstreifen, Bankett, Böschung (that is the terrain's own slope)

**Verwehung**:
Sand or snow the wind has blown against a border; it thins out towards the middle of the road.
_Avoid_: Düne (that is an Untergrund), Schneewehe

**Schneedecke**:
The layer of loose snow on a powder snow field. Pods press trails into it; a firm trail is faster.
_Avoid_: Schneeschicht, Pulverschnee (that is the Untergrund)

**Furche**:
The trough an engine bank presses into loose ground (sand, moon dust), with a low rim on each side. On sand the wind fills it; on moon dust it stays for the race. Look only.
_Avoid_: Fahrspur (that is the flat stripe drawn where the relief is not shown), Graben, Rille

**Sandschleier**:
A thin veil of grains the wind drives over loose ground.
_Avoid_: Verwehung (that lies still against a border), Staubwolke (that is thrown up by a Racer)

**Kielwasser**:
What a Racer leaves on a liquid: the dimple under each engine bank, the bow wave on each side of it, the waves that run off behind, and the foam. Look only.
_Avoid_: Spur, Furche (those are on solid ground), Heckwelle

**Dünung**:
The waves of open water that travel with the wind, whether a Racer is there or not.
_Avoid_: Seegang, Wellengang

**Gischt**:
The spray thrown into the air beside an engine bank: a short sheet, falling drops and drifting mist. Schaum stays on the surface.

**Seespiegel**:
The extra reflection of nearby Racers and beacons on a lake. It is filtered on water and a little more on ice. Only frozen ground also softens the screen-space reflection of the scenery.

**Schneefegen**:
A thin veil of snow the wind drives over snow and ice – the Sandschleier of the ice world.
_Avoid_: Verwehung (that lies still against a border), Schneetreiben (that is the snow falling)

**Staubfahne**:
What a Racer whirls up from loose ground behind each engine bank; over a liquid it is spray. Look only.
_Avoid_: Staubwolke, Rauch (that comes from a damaged engine), Sandschleier (that one is the wind's)

**Mondstaub**:
The loose Untergrund of Oovo IV (`regolith` in the code) and the Staubfahne over it: fine grains that whirl round the wake and sink slowly.
_Avoid_: Sand (on Oovo IV), Asche

### Multiplayer

**Spieler**:
A human who flies in a race (Spieler 1, Spieler 2; online up to four). Each has a racer, a hangar of its own (paint, Teile, tuning) and a gamepad layout of its own; in the code a `Human` of the `RaceSession`. In single player the one human is shown as „Du".
_Avoid_: Player (in UI text), Mensch, User, Pilot (that is the racer's character)

**Ansicht**:
What one Spieler sees at this screen: camera, effects, HUD, minimap, sound – drawn into a canvas of its own (`PlayerView`). Single player has one, splitscreen two.
_Avoid_: Viewport, Kamera (that is only the camera mode inside an Ansicht), Bildschirmhälfte

**Splitscreen**:
Two Spieler at one screen, each in an Ansicht of its own – Übereinander (default) or Nebeneinander. Spieler 1 flies with the keyboard (and, with two gamepads, the first one), Spieler 2 with a gamepad; „Tauschen" swaps the devices. Writes no best times.
_Avoid_: geteilter Bildschirm, Couch-Koop, lokaler Mehrspieler

**Host**:
In an online race (`docs/adr/0004`): the Spieler who opened the Raum – Platz 0. That machine computes the Gegner, the race clock, start, finish and result; its lobby is the race setup. When the Host leaves, the Raum closes.
_Avoid_: Server (that only passes messages on), Leiter, Admin

**Gast**:
A Spieler who joined a Raum with its code (Platz 1–3). Computes only its own pod, picks its racer and presses „Bereit"; the Host decides everything else.
_Avoid_: Client (that is `NetClient`, the connection), Mitspieler, Teilnehmer

**Raum**:
An online race that waits for its Spieler, found by a **Code** of four characters (letters and digits without 0/O, 1/I/L) on the Relay; four Plätze, the Host picks track, laps, Gegner, Stufe, time of day and weather. Locked while a race runs.
_Avoid_: Lobby (that is the waiting screen of a Raum), Session (that is `RaceSession` in the code), Match

**Platz**:
One of the four seats of a Raum (`slot` 0–3, `Seat` in the code): name, racer, paint, „bereit". Platz 0 is the Host. Each Platz has its colour (white, yellow, cyan, pink – `HUMAN_COLORS`).
_Avoid_: Slot (in UI text), Startplatz (that is the place on the grid)

**Relay**:
The own small Node server of online play (`server/relay.mjs`, `npm run server`): keeps the Räume, passes messages on, gives its clock for the start. Knows no rules of the game. May serve the web build too.
_Avoid_: Host (that is a Spieler), Spielserver, Lobby-Server

**Fremder Pod**:
Online: a pod computed on another machine (`PodState.remote`) – the pods of the other Spieler, and for a Gast also every Gegner. Drawn 100 ms in the past from the states that come in; never stepped, pushed, damaged or put back here.
_Avoid_: Netzwerk-Pod, Geist, Remote-Pod (in UI text)

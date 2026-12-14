// ===== Podracer / Pilot / Track / Theme definitions =====

export type StatKey = 'topSpeed' | 'accel' | 'turn' | 'traction' | 'airbrake' | 'cooling' | 'repair';
export const STAT_KEYS: StatKey[] = ['topSpeed', 'accel', 'turn', 'traction', 'airbrake', 'cooling', 'repair'];
export const STAT_LABELS: Record<StatKey, string> = {
  topSpeed: 'Höchstgeschw.',
  accel: 'Beschleunigung',
  turn: 'Wendigkeit',
  traction: 'Traktion',
  airbrake: 'Luftbremse',
  cooling: 'Kühlung',
  repair: 'Reparatur',
};

/** The first eight styles are variants of the round turbine builder (podParts.ts); the Session 20 pods have builders of their own
 *  (podEngines.ts): `rotor` open propfan in a guard hoop · `hoop` slim core in a ring wing · `slab` flat plate · `cage` open truss. */
export type ArenaEngine = 'sail' | 'vortex' | 'forge' | 'spiral';
export type EngineStyle = 'turbine' | 'long' | 'split' | 'heavy' | 'needle' | 'quad' | 'ring' | 'blade' | 'rotor' | 'hoop' | 'slab' | 'cage' | ArenaEngine;

export interface PodDef {
  id: string;
  /** The four additions in the Arena hangar. */
  arena?: boolean;
  name: string;
  pilotId: string;
  desc: string;
  stats: Record<StatKey, number>; // 0..1
  colors: [string, string, string]; // primary, secondary, glow
}

/** head / helmet variant of the pilot figure (podCockpits.ts → pilot) */
export type PilotHead = 'goggles' | 'snout' | 'crest' | 'aero' | 'dome' | 'maul' | 'veil' | 'horn' | 'optic';

export interface PilotDef {
  id: string;
  name: string;
  species: string;
  head: PilotHead;
  /** skin tone of the pilot figure (heads that show skin: goggles, snout, crest, maul, veil, horn – not the closed helmets aero, dome, optic) */
  skin: string;
  skill: number; // 0..1
  aggression: number; // 0..1
  color: string;
}

export const PILOTS: PilotDef[] = [
  { id: 'kai', name: 'Kai Varrin', species: 'Mensch', head: 'goggles', skin: '#b98c68', skill: 0.9, aggression: 0.4, color: '#4aa3ff' },
  { id: 'zeb', name: 'Zebulox Vrak', species: 'Dugkin', head: 'snout', skin: '#b5673a', skill: 0.95, aggression: 0.95, color: '#ff9a2e' },
  { id: 'gas', name: 'Gasvaro Ten', species: 'Xantori', head: 'crest', skin: '#7fb6a8', skill: 0.8, aggression: 0.3, color: '#3fe0a0' },
  { id: 'bom', name: 'Bomquad Rii', species: 'Lurbani', head: 'dome', skin: '#8fa3b5', skill: 0.55, aggression: 0.2, color: '#e3e04a' },
  { id: 'mav', name: 'Mavik Hollo', species: 'Gurrani', head: 'aero', skin: '#a4b06a', skill: 0.75, aggression: 0.6, color: '#ff4a6e' },
  { id: 'rat', name: 'Rattis Tyr', species: 'Aleeni', head: 'crest', skin: '#a99bc0', skill: 0.7, aggression: 0.8, color: '#b46bff' },
  { id: 'ald', name: 'Aldo Beerak', species: 'Kraveen', head: 'aero', skin: '#c9a15a', skill: 0.85, aggression: 0.7, color: '#7fd3ff' },
  { id: 'tee', name: 'Teemo Pagali', species: 'Vexi', head: 'dome', skin: '#b8795a', skill: 0.65, aggression: 0.5, color: '#ff7b2e' },
  { id: 'ela', name: 'Elana Mak', species: 'Mensch', head: 'goggles', skin: '#b98c68', skill: 0.78, aggression: 0.35, color: '#ff5ad1' },
  { id: 'ody', name: 'Odo Mandrel', species: 'Erriton', head: 'aero', skin: '#8f9a8a', skill: 0.6, aggression: 0.55, color: '#9fff5a' },
  { id: 'cle', name: 'Clegg Halden', species: 'Mensch', head: 'goggles', skin: '#b98c68', skill: 0.68, aggression: 0.45, color: '#ffd27a' },
  // Session 20: the pilots of the four new pods
  { id: 'bra', name: 'Brask Tarn', species: 'Ursk', head: 'maul', skin: '#7b5a3c', skill: 0.72, aggression: 0.65, color: '#c8743a' },
  { id: 'sir', name: 'Sira Lyss', species: 'Nerai', head: 'veil', skin: '#8fc9cf', skill: 0.88, aggression: 0.3, color: '#7af0e0' },
  { id: 'hav', name: 'Havo Dorn', species: 'Brakkan', head: 'horn', skin: '#8a7361', skill: 0.8, aggression: 0.85, color: '#d1a43a' },
  { id: 'ixo', name: 'Ixo Quill', species: 'Synth', head: 'optic', skin: '#9aa3ad', skill: 0.82, aggression: 0.5, color: '#8f7bd6' },
  { id: 'nara', name: 'Nara Vey', species: 'Mensch', head: 'aero', skin: '#a16e53', skill: 0.91, aggression: 0.56, color: '#f9ae32' },
  { id: 'sael', name: 'Sael Oryn', species: 'Velari', head: 'veil', skin: '#83bcd1', skill: 0.87, aggression: 0.31, color: '#b392ff' },
  { id: 'ruk', name: 'Ruk Karo', species: 'Kharun', head: 'horn', skin: '#a56e51', skill: 0.77, aggression: 0.86, color: '#ee7140' },
  { id: 'eon', name: 'Eon Dax', species: 'Synth', head: 'optic', skin: '#53787f', skill: 0.82, aggression: 0.62, color: '#56e6c4' },
];

export const PODS: PodDef[] = [
  {
    id: 'aurora', name: 'Aurora XR-7', pilotId: 'kai', desc: 'Ausgewogener Allrounder mit großen Turbinen-Triebwerken.',
    stats: { topSpeed: 0.7, accel: 0.75, turn: 0.75, traction: 0.65, airbrake: 0.7, cooling: 0.7, repair: 0.6 },
    colors: ['#2d6fd6', '#d9dde3', '#4ad2ff'],
  },
  {
    id: 'brute', name: 'Vrak Splitter-X', pilotId: 'zeb', desc: 'Riesige Split-X Triebwerke – brutale Geschwindigkeit.',
    stats: { topSpeed: 0.95, accel: 0.8, turn: 0.45, traction: 0.55, airbrake: 0.5, cooling: 0.55, repair: 0.5 },
    colors: ['#d07a1c', '#3a3a3a', '#ffb347'],
  },
  {
    id: 'gasvaro', name: 'Tenroc 6-Fach', pilotId: 'gas', desc: 'Sechs Triebwerke, extreme Beschleunigung, empfindlich.',
    stats: { topSpeed: 0.8, accel: 0.95, turn: 0.6, traction: 0.6, airbrake: 0.65, cooling: 0.45, repair: 0.45 },
    colors: ['#27a36d', '#e8d27a', '#5affb4'],
  },
  {
    id: 'bomquad', name: 'Quadra Lumber', pilotId: 'bom', desc: 'Vier schlanke Triebwerke im Quadrat, gekoppelt über ein X aus Energieblitzen. Wild, aber schnell.',
    stats: { topSpeed: 0.85, accel: 0.55, turn: 0.4, traction: 0.4, airbrake: 0.45, cooling: 0.8, repair: 0.7 },
    colors: ['#c9b23a', '#5d4a2c', '#fff07a'],
  },
  {
    id: 'mavik', name: 'Hollo Needle', pilotId: 'mav', desc: 'Schlanke Nadel-Triebwerke für maximale Wendigkeit.',
    stats: { topSpeed: 0.6, accel: 0.7, turn: 0.95, traction: 0.85, airbrake: 0.85, cooling: 0.65, repair: 0.6 },
    colors: ['#c2263f', '#efe9e1', '#ff5a7a'],
  },
  {
    id: 'rattis', name: 'Tyr Vespa', pilotId: 'rat', desc: 'Klein, leicht und agil – hohe Traktion.',
    stats: { topSpeed: 0.65, accel: 0.85, turn: 0.85, traction: 0.9, airbrake: 0.75, cooling: 0.6, repair: 0.55 },
    colors: ['#8a3ad6', '#20212a', '#c48bff'],
  },
  {
    id: 'aldo', name: 'Beerak Fireflare', pilotId: 'ald', desc: 'Hochleistungskühlung – Dauer-Boost-Spezialist.',
    stats: { topSpeed: 0.75, accel: 0.65, turn: 0.6, traction: 0.7, airbrake: 0.6, cooling: 0.95, repair: 0.75 },
    colors: ['#2a8fb5', '#c7c2b8', '#7fe8ff'],
  },
  {
    id: 'teemo', name: 'Pagali Ironclad', pilotId: 'tee', desc: 'Schwer gepanzert – steckt Kollisionen weg.',
    stats: { topSpeed: 0.7, accel: 0.5, turn: 0.5, traction: 0.75, airbrake: 0.55, cooling: 0.7, repair: 0.95 },
    colors: ['#7a4a2a', '#b5b5b5', '#ff8c3a'],
  },
  {
    id: 'elana', name: 'Mak Starling', pilotId: 'ela', desc: 'Elegant und präzise – perfekte Luftbremse.',
    stats: { topSpeed: 0.72, accel: 0.72, turn: 0.8, traction: 0.75, airbrake: 0.95, cooling: 0.6, repair: 0.6 },
    colors: ['#e6e6ee', '#d63aa8', '#ff7ae0'],
  },
  {
    id: 'odo', name: 'Mandrel Ram', pilotId: 'ody', desc: 'Rammbock mit Turbinen – aggressive Rennen.',
    stats: { topSpeed: 0.78, accel: 0.6, turn: 0.55, traction: 0.6, airbrake: 0.5, cooling: 0.75, repair: 0.85 },
    colors: ['#4c7a1e', '#2b2b2b', '#b4ff5a'],
  },
  // ---- Session 20: four new pods (keep the ten above first – the old CI grid and saved profiles count on their order) ----
  {
    id: 'cyclone', name: 'Tarn Cyclone', pilotId: 'bra', desc: 'Zwei offene Riesenrotoren in Schutzringen – saugt sich förmlich an der Piste fest.',
    stats: { topSpeed: 0.64, accel: 0.88, turn: 0.7, traction: 0.92, airbrake: 0.72, cooling: 0.62, repair: 0.6 },
    colors: ['#b08d57', '#3b4032', '#ffc94a'],
  },
  {
    id: 'halo', name: 'Lyss Halo-9', pilotId: 'sir', desc: 'Schlanke Kerntriebwerke in großen Ringflügeln – tanzt durch jede Kurve und steht auf der Bremse.',
    stats: { topSpeed: 0.68, accel: 0.68, turn: 0.9, traction: 0.74, airbrake: 0.9, cooling: 0.66, repair: 0.55 },
    colors: ['#cfeee6', '#1c3558', '#9bfff0'],
  },
  {
    id: 'manta', name: 'Dorn Manta', pilotId: 'hav', desc: 'Flache Triebwerksplatten mit Schlitzdüsen – auf der Geraden kaum zu halten, in Kurven träge.',
    stats: { topSpeed: 0.97, accel: 0.72, turn: 0.42, traction: 0.58, airbrake: 0.55, cooling: 0.6, repair: 0.55 },
    colors: ['#26282e', '#c99a2e', '#ff5f2e'],
  },
  {
    id: 'volt', name: 'Quill Voltspire', pilotId: 'ixo', desc: 'Reaktor-Triebwerke mit vergittertem Plasmafenster und drei Energiebögen – reißt aus dem Stand davon, verträgt aber wenig.',
    stats: { topSpeed: 0.74, accel: 0.92, turn: 0.66, traction: 0.62, airbrake: 0.6, cooling: 0.9, repair: 0.4 },
    colors: ['#34407a', '#c7ccd4', '#b79bff'],
  },
  // Arena: append only. Older grids, the second player and saved races use the original order.
  {
    id: 'sirocco', arena: true, name: 'Vey Sirocco', pilotId: 'nara', desc: 'Zwei Langstreckenturbinen mit geteilten Luftschaufeln. Schnell auf der Geraden, kurze Bremswege.',
    stats: { topSpeed: 0.9, accel: 0.73, turn: 0.65, traction: 0.66, airbrake: 0.85, cooling: 0.61, repair: 0.49 },
    colors: ['#e98312', '#f3e6c4', '#45dcff'],
  },
  {
    id: 'vesper', arena: true, name: 'Oryn Vesper', pilotId: 'sael', desc: 'Hohle Wirbelrotoren und hohe Sichelsegel. Leicht und flink, aber empfindlich gegen Seitentreffer.',
    stats: { topSpeed: 0.63, accel: 0.77, turn: 0.96, traction: 0.82, airbrake: 0.83, cooling: 0.72, repair: 0.47 },
    colors: ['#563395', '#dddaff', '#51fff2'],
  },
  {
    id: 'kiln', arena: true, name: 'Karo Kiln', pilotId: 'ruk', desc: 'Schwere Achtkantöfen mit Wabeneinlass und Keramikplatten. Bleibt auch unter Last kühl.',
    stats: { topSpeed: 0.8, accel: 0.56, turn: 0.51, traction: 0.82, airbrake: 0.6, cooling: 0.94, repair: 0.81 },
    colors: ['#b9321b', '#39353a', '#ff9324'],
  },
  {
    id: 'helix', arena: true, name: 'Dax Helix', pilotId: 'eon', desc: 'Vier versetzte Impulstriebwerke mit offenen Spulen. Enormer Antritt, wenig Reserve beim Bremsen.',
    stats: { topSpeed: 0.77, accel: 0.97, turn: 0.78, traction: 0.69, airbrake: 0.46, cooling: 0.57, repair: 0.57 },
    colors: ['#0f987e', '#e8fcda', '#99ff63'],
  },
];

// ===================== THEMES =====================
export type TexKind = 'sand' | 'rock' | 'road' | 'snow' | 'ice' | 'jungle' | 'basalt' | 'metal' | 'crystal' | 'lavaRoad' | 'cityRoad' | 'mud' | 'oovoRoad' | 'oovoWall' | 'gravel' | 'cracked';
export type DecorKind = 'rocks' | 'spires' | 'mesas' | 'cacti' | 'iceSpikes' | 'pines' | 'trees' | 'ferns' | 'lavaRocks' | 'crystals' | 'wrecks' | 'flyers' | 'pylons' | 'asteroids' | 'cells' | 'satellites' | 'antennas' | 'debris';

export interface ThemeDef {
  id: string;
  name: string;
  skyTop: string;
  skyHorizon: string;
  sunColor: string;
  sunElev: number; // degrees
  sunAz: number; // degrees
  clouds: number;
  fogColor: string;
  fogDensity: number;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  exposure: number;
  road: TexKind;
  wall: TexKind;
  ground: TexKind;
  palette: { road: string[]; wall: string[]; ground: string[] };
  decor: DecorKind[];
  ambient: 'dust' | 'snow' | 'embers' | 'spores' | 'rain' | 'sparkle';
  terrain: 'dunes' | 'mountains' | 'lava' | 'jungle' | 'canyon' | 'prison' | 'ocean';
  emissiveGround?: string;
  barrierColor: string;
  stars?: number; // 0..1 night starfield (set by environment.ts)
}

/** Worlds whose wall is BUILT – metal plates with hazard marks (Aquilaris), station plating with lights (Oovo IV) – not rock.
 *  That texture is right for wall sheets, tunnel vaults and piers and wrong for everything that grew: boulders, rock rows,
 *  arches, stones, steep land. Those take the world's own rock set (`rockTex` in `world.ts`). */
export const hasBuiltWall = (t: ThemeDef) => t.wall === 'metal' || t.wall === 'oovoWall';
export const THEMES: Record<string, ThemeDef> = {
  gazza: {
    id: 'gazza', name: 'Mon Gazza', skyTop: '#41596d', skyHorizon: '#f9b779', sunColor: '#ffe4bd', sunElev: 23, sunAz: 126, clouds: 0.48,
    fogColor: '#dca17b', fogDensity: 0.00064, sunIntensity: 4.1, hemiSky: '#c8dbec', hemiGround: '#a36647', exposure: 0.94,
    road: 'cityRoad', wall: 'rock', ground: 'gravel',
    palette: { road: ['#302d2c', '#62574e', '#9f8d79'], wall: ['#302324', '#744a3b', '#b87f58'], ground: ['#482a24', '#955438', '#cb8c58'] },
    decor: ['rocks', 'wrecks', 'pylons', 'antennas'], ambient: 'dust', terrain: 'canyon', barrierColor: '#47dbe6',
  },
  desert: {
    id: 'desert', name: 'Tatooine', skyTop: '#3d7fd0', skyHorizon: '#f2d6a8', sunColor: '#fff1d0', sunElev: 28, sunAz: 40, clouds: 0.25,
    fogColor: '#e8c9a0', fogDensity: 0.00055, sunIntensity: 4.2, hemiSky: '#bcd5ff', hemiGround: '#b08050', exposure: 0.95,
    road: 'road', wall: 'rock', ground: 'sand',
    palette: { road: ['#8a6a48', '#b08d64', '#cfae80'], wall: ['#7a4a2c', '#b8743f', '#e0a86a'], ground: ['#b88a58', '#d8ae78', '#efcf9a'] },
    decor: ['rocks', 'spires', 'mesas', 'wrecks', 'flyers'], ambient: 'dust', terrain: 'canyon', barrierColor: '#ffb040',
  },
  ice: {
    id: 'ice', name: 'Ando Prime', skyTop: '#5a7fa8', skyHorizon: '#dde8f2', sunColor: '#e8f2ff', sunElev: 14, sunAz: 120, clouds: 0.55,
    fogColor: '#c8d8e8', fogDensity: 0.0008, sunIntensity: 3.0, hemiSky: '#cfe2ff', hemiGround: '#8aa0b8', exposure: 1.0,
    road: 'ice', wall: 'snow', ground: 'snow',
    palette: { road: ['#6f93b4', '#9fc2de', '#d8ecff'], wall: ['#7d8fa3', '#c5d4e3', '#ffffff'], ground: ['#a8bccf', '#dce7f2', '#ffffff'] },
    decor: ['iceSpikes', 'pines', 'rocks', 'pylons'], ambient: 'snow', terrain: 'mountains', barrierColor: '#5ad8ff',
  },
  lava: {
    id: 'lava', name: 'Vulkanwelt', skyTop: '#1a0a08', skyHorizon: '#a03a14', sunColor: '#ff9a50', sunElev: 10, sunAz: 300, clouds: 0.7,
    fogColor: '#4a1a0e', fogDensity: 0.0009, sunIntensity: 2.4, hemiSky: '#ff7a40', hemiGround: '#3a0a04', exposure: 1.15,
    road: 'lavaRoad', wall: 'basalt', ground: 'basalt',
    palette: { road: ['#1e1814', '#3a2c24', '#5a4434'], wall: ['#141010', '#2e2420', '#4a3a30'], ground: ['#100c0a', '#241a16', '#3a2a22'] },
    decor: ['lavaRocks', 'spires', 'wrecks'], ambient: 'embers', terrain: 'lava', emissiveGround: '#ff4a10', barrierColor: '#ff6a1a',
  },
  jungle: {
    id: 'jungle', name: 'Dschungelmond', skyTop: '#4a8ab8', skyHorizon: '#d8eac8', sunColor: '#fff4c8', sunElev: 35, sunAz: 80, clouds: 0.6,
    fogColor: '#a8c8a0', fogDensity: 0.0009, sunIntensity: 3.6, hemiSky: '#c8ffd0', hemiGround: '#3a5a20', exposure: 0.95,
    road: 'mud', wall: 'rock', ground: 'jungle',
    palette: { road: ['#4a3a24', '#6a5434', '#8a7048'], wall: ['#3a4a30', '#5a6a48', '#8a9070'], ground: ['#1e3a12', '#3a6020', '#5a8a30'] },
    decor: ['trees', 'rocks', 'wrecks'], ambient: 'spores', terrain: 'jungle', barrierColor: '#9aff4a',
  },
  aquilaris: {
    id: 'aquilaris', name: 'Wasserwelt', skyTop: '#4aa0d8', skyHorizon: '#d8f0ff', sunColor: '#fff6e0', sunElev: 32, sunAz: 60, clouds: 0.45,
    fogColor: '#b8d8ec', fogDensity: 0.0005, sunIntensity: 3.6, hemiSky: '#c8e8ff', hemiGround: '#3a6a5a', exposure: 1.0,
    road: 'cityRoad', wall: 'metal', ground: 'sand',
    palette: { road: ['#2a3848', '#3a4a5c', '#5a6a7c'], wall: ['#3a4a5a', '#5a6a7a', '#8aa0b0'], ground: ['#c8b898', '#e0d0b0', '#f0e4c8'] },
    decor: ['rocks', 'wrecks', 'flyers', 'pylons'], ambient: 'rain', terrain: 'ocean', barrierColor: '#3ad8ff',
  },
  oovo: {
    // Session 20: the sun stands higher (8° → 19°) and the fill light is a little stronger – the track now runs over a real moon surface
    id: 'oovo', name: 'Oovo IV', skyTop: '#02030a', skyHorizon: '#1a2440', sunColor: '#e8e0d0', sunElev: 19, sunAz: 200, clouds: 0.0,
    fogColor: '#0a0e18', fogDensity: 0.00035, sunIntensity: 2.6, hemiSky: '#3a4468', hemiGround: '#14161c', exposure: 1.05,
    road: 'oovoRoad', wall: 'oovoWall', ground: 'oovoWall',
    palette: { road: ['#2a2e38', '#3a404c', '#5a6270'], wall: ['#1a1e28', '#2e3444', '#4a5468'], ground: ['#10141c', '#1a1e28', '#2a3040'] },
    decor: ['asteroids', 'cells', 'satellites', 'antennas', 'debris'], ambient: 'sparkle', terrain: 'prison', barrierColor: '#3ad8ff',
  },
  crystal: {
    id: 'crystal', name: 'Kristallschluchten', skyTop: '#1a1a4a', skyHorizon: '#c88ad8', sunColor: '#e0d0ff', sunElev: 18, sunAz: 200, clouds: 0.3,
    fogColor: '#6a4a8a', fogDensity: 0.0008, sunIntensity: 3.0, hemiSky: '#b0a0ff', hemiGround: '#40205a', exposure: 1.05,
    road: 'road', wall: 'crystal', ground: 'rock',
    palette: { road: ['#4a3a5a', '#6a5a7a', '#8a7a9a'], wall: ['#3a2a5a', '#6a4a9a', '#a07ad8'], ground: ['#2a1a3a', '#4a3a5a', '#6a5a7a'] },
    decor: ['crystals', 'spires', 'rocks'], ambient: 'sparkle', terrain: 'mountains', barrierColor: '#c87aff',
  },
  malastare: {
    // 2026-11-23 (user: "Setting etwas düsterer"): about 30 % less light than before – sun 3.4 → 2.4, sky, fill lights and haze 15 %
    // lower in sRGB (= 30 % less light). The exposure stays: it must not make up for it. (Before: #4f6b5a, #e2cf96, #a8a880, #d8e8c0, #4a4a2a.)
    id: 'malastare', name: 'Malastare', skyTop: '#435b4d', skyHorizon: '#c0b080', sunColor: '#fff0c8', sunElev: 22, sunAz: 150, clouds: 0.55,
    fogColor: '#8f8f6d', fogDensity: 0.0008, sunIntensity: 2.4, hemiSky: '#b8c5a3', hemiGround: '#3f3f24', exposure: 1.0,
    road: 'cityRoad', wall: 'rock', ground: 'jungle', // Session 16: panelled metal race deck with light lines (methane refinery world)
    palette: { road: ['#4a4436', '#665e4a', '#8a8064'], wall: ['#3e3a2e', '#625a46', '#8e8466'], ground: ['#3a4422', '#566230', '#7a8240'] },
    decor: ['rocks', 'spires', 'wrecks', 'pylons'], ambient: 'spores', terrain: 'jungle', barrierColor: '#c8ff3a',
  },
  mesa: {
    id: 'mesa', name: 'Rote Tafelberge', skyTop: '#2a6ab0', skyHorizon: '#ffc890', sunColor: '#ffd8a0', sunElev: 12, sunAz: 270, clouds: 0.35,
    fogColor: '#e0a070', fogDensity: 0.0006, sunIntensity: 3.8, hemiSky: '#b0c8ff', hemiGround: '#a05030', exposure: 1.0,
    road: 'road', wall: 'rock', ground: 'sand',
    palette: { road: ['#7a4a30', '#a06040', '#c08058'], wall: ['#6a2a18', '#a8482a', '#d87a4a'], ground: ['#a05a38', '#c87a50', '#e8a070'] },
    decor: ['mesas', 'spires', 'rocks', 'cacti', 'flyers'], ambient: 'dust', terrain: 'canyon', barrierColor: '#ffa040',
  },
};

// ===================== TRACKS =====================
// Control points: [x (100m), z (100m), height m, width m]
export type CP = [number, number, number, number];

/** 2026-12-05 – Nebenstrecke: a long alternative route that leaves the main road and rejoins it much later, on a level of its own
 *  (`trackBuilder.ts`, block "Nebenstrecken"). Unlike a shortcut (`shortcuts`: the builder looks for a chord that cuts a bend) its
 *  course is drawn by the designer – read the points off the map of `tools/ci/map.ts`.
 *  `pts`: [x, z, y] – x and z in the units of `TrackDef.pts`, y = the height in metres as the map prints it ("sample/height"); the
 *  first and the last point lie ON the main road (fork and merge: the nearest main sample counts, their y is ignored). The builder
 *  limits the grade to 12 % and lifts a deck that crosses another road until 30 m of air lie between them.
 *  `kind`: 'deck' = a steel gantry on piers, may cross over other roads (they pass below as underpasses) · 'mine' = a roofed gallery
 *  in the rock on natural ground, may not cross anything · 'gorge' = a side canyon under the open sky, between rock walls on natural
 *  ground, may not cross anything either · 'tube' (2026-12-08, only on a world with a sea) = a glass tube under the sea: the builder
 *  dives it by itself (the heights `y` are ignored), it may not come near another road. `hw` = half width in metres (default 14). */
export interface AltDef { pts: [number, number, number][]; kind: 'deck' | 'mine' | 'gorge' | 'tube'; hw?: number }
export interface TrackDef {
  id: string;
  name: string;
  planet: string;
  theme: string;
  type: 'circuit' | 'sprint';
  desc: string;
  pts: CP[];
  canyons: [number, number][]; // fractions with tall rock walls
  /** jump ramps: where (0 … 1 of the lap; the builder takes the straightest stretch near it), length and height of the ramp (m),
   *  length of the gap behind it (m, 0 = none). 2026-11-25: 2–2.6 m high instead of 4–6 m – see `rampProfile` (trackBuilder.ts). */
  ramps: { at: number; len: number; h: number; gap: number; /** magnetic lift at a mine chasm */ lift?: boolean }[];
  shortcuts: number[]; // control point index hints
  /** Nebenstrecken: long alternative routes drawn by the designer (2026-12-05) */
  alts?: AltDef[];
  obstacles: [number, number, number][]; // from, to, count
  arches: number;
  difficulty: number; // 1..5
  hazards?: [number, number, number][]; // from, to, count – periodic geysers / vents
  setPieces?: { rotor?: number[]; gate?: number[]; arch?: number[]; boulder?: number[]; bridge?: number[]; icefall?: number[] }; // track fractions
}

export const TRACKS: TrackDef[] = [
  {
    // A figure of eight with two curls (2026-12-05): the viaduct (+18 m) crosses the canyon tunnel (-14 m) at (9.2, 6.4); the south-east curl climbs
    // over its own road, the west corkscrew dives into a tunnel under its own road. Nebenstrecken: a gorge east around the south-east curl,
    // a gantry across the north-west. The shortcut cuts the first bend (hint 2 – a hint decides where the two open flats go).
    id: 'boonta', name: 'Boonta-Kessel', planet: 'Tatooine', theme: 'desert', type: 'circuit', difficulty: 2, setPieces: { arch: [0.41], boulder: [0.645], gate: [0.52, 0.905], rotor: [0.955] },
    desc: 'Der Klassiker als große Acht: Viadukt über dem eigenen Canyon-Tunnel, zwei Kehrschleifen und die Todesschanze – dazu Seitenschlucht und Hochbahn als Nebenstrecken.',
    pts: [[0,0,0,36],[5,0,2,32],[6.6,1.6,2,28],[7.6,4.4,-6,26],[9.2,6.4,-14,26],[11.2,8.6,-12,26],[12.8,11.2,-8,26],[15.6,12.6,-4,28],[19.2,12.6,-4,26],[20.7,13.7,2,24],[20.4,15.5,10,24],[18.6,15.9,18,24],[17.5,14.4,24,24],[18.0,12.6,28,24],[19.0,10.4,26,24],[20.6,8.2,22,26],[21.2,5.4,20,26],[19.6,2.6,18,26],[16.6,1.2,18,26],[13.4,1.8,18,26],[11.4,4.2,18,26],[9.2,6.4,18,26],[7.0,8.6,16,26],[5.0,10.8,10,28],[1.6,12.2,8,30],[-2.4,12.2,8,26],[-4.0,13.2,2,24],[-4.2,15.0,-6,24],[-2.6,15.9,-14,24],[-1.2,14.6,-20,24],[-1.6,12.2,-24,24],[-2.6,10.0,-20,24],[-4.0,8.0,-12,26],[-4.4,5.0,-4,26],[-3.0,2.0,2,28],[-1.4,0.4,0,32]],
    canyons: [[0.105, 0.2], [0.215, 0.275], [0.385, 0.432], [0.625, 0.715], [0.8, 0.885]],
    ramps: [{ at: 0.235, len: 40, h: 2.6, gap: 46 }, { at: 0.445, len: 30, h: 2, gap: 0 }, { at: 0.565, len: 36, h: 2.4, gap: 40 }],
    shortcuts: [2],
    obstacles: [[0.45, 0.53, 9], [0.66, 0.7, 5], [0.9, 0.97, 7]],
    arches: 12,
    alts: [
      { kind: 'gorge', hw: 13, pts: [[19.46,12.697,0],[20.38,12.52,1],[21.7,11.86,2.5],[22.95,11.06,4.5],[24.06,10.09,6],[24.91,8.88,7.5],[25.29,7.46,9],[25.31,5.98,10.5],[25.18,4.51,12],[24.85,3.07,14],[24,1.87,15.5],[22.74,1.11,17],[21.33,0.67,18.5],[19.87,0.44,20],[18.39,0.42,22],[17.487,1.071,0]] },
      { kind: 'deck', hw: 13, pts: [[7.974,7.513,0],[7.09,7.73,18],[6.28,8.72,17],[5.93,9.95,29],[5.88,10.39,29],[5.84,11.24,28.5],[5.85,12.53,16.5],[5.9,13.82,16],[5.9,15.11,15],[5.73,16.39,13],[4.95,17.35,10.5],[3.68,17.29,7.5],[2.51,16.76,3.5],[1.41,16.08,0],[0.37,15.31,-3],[-0.6,14.45,-5.5],[-1.178,13.723,0]] },
    ],
  },
  {
    // 2026-12-05 – three crossings on two levels: the high north loop (+19 … +26 m) passes over the first leg (−12 … −8 m) at
    // (12.2, −1) and (7, −1.1), the glacier bridge (+18 m, west along z ≈ 5) over the return from the ice lake (−14 m) at (7, 5.1).
    // The powder field lies on the east lobe (seg 5→6), the ice lake on the south lobe (pts 19 … 21). The west hairpin (pts 31 … 40)
    // is there for the Seitenschlucht: it cuts across its inside. The Hochbahn leaves at the tip of the east lobe and joins the
    // north loop at its height – it saves the turn back and the first crossing.
    id: 'frost', name: 'Frostspalt-Ring', planet: 'Ando Prime', theme: 'ice', type: 'circuit', difficulty: 3, setPieces: { icefall: [0.11, 0.47], rotor: [0.65], gate: [0.705] },
    desc: 'Fünfzehn Kilometer Eis mit drei Kreuzungen: Gletscherbrücke, Pulverschneefeld, Eissee und verzweigte Eishöhle – dazu eine Seitenschlucht im Gletscher und die Hochbahn als Nebenstrecken.',
    pts: [[0,0,0,34],[4.8,0,-4,30],[8,-1.6,-10,26],[10.8,-0.8,-14,24],[13.6,-1.2,-12,26],[16.2,-0.5,-8,26],[17.4,2.9,-2,26],[16.4,5.2,6,26],[14.4,5.8,12,26],[12.64,4.4,16,26],[12.24,2,19,26],[12.16,-3.2,22,26],[10.4,-4.8,24,26],[8,-4.4,26,26],[6.8,-2.8,26,26],[7.2,1.2,24,26],[8.16,3.2,20,26],[8.48,5.12,18,26],[4.64,4.96,18,26],[3.6,7.6,10,28],[2.8,10,4,28],[4,12.4,-2,28],[6.8,13.2,-8,26],[9.2,12,-12,26],[9.84,9.6,-14,26],[8.64,7.84,-14,26],[7.36,6.72,-14,26],[6.56,2.88,-14,26],[4.16,2.24,-8,26],[2.24,4.16,-2,26],[0,5.6,2,28],[-2.4,6.3,4,26],[-4.8,6.5,4,26],[-7.2,6.5,4,26],[-9.4,5.9,4,26],[-10.9,4.4,3,26],[-11.2,2.4,2,26],[-10.1,0.8,1,26],[-8,0.2,0,26],[-5.6,0.1,0,28],[-3.4,0.05,0,30],[-1.5,0,0,34]],
    canyons: [[0.095, 0.125], [0.19, 0.225], [0.345, 0.4], [0.44, 0.49], [0.6, 0.7], [0.74, 0.826]],
    ramps: [{ at: 0.24, len: 36, h: 2.3, gap: 40 }, { at: 0.34, len: 30, h: 2, gap: 0 }],
    shortcuts: [28],
    obstacles: [[0.03, 0.09, 5], [0.34, 0.42, 8], [0.58, 0.64, 7]],
    arches: 6,
    alts: [
      { kind: 'gorge', hw: 13, pts: [[-5.767,6.544,0],[-6.54,6.05,-1],[-7.68,5.48,-0.5],[-8.77,4.84,0.5],[-9.73,4.01,1],[-10.06,2.83,2],[-9.27,1.86,3],[-8.11,1.33,3.5],[-6.89,0.97,4.5],[-5.67,0.62,5],[-4.906,0.081,0]] },
      { kind: 'deck', hw: 13, pts: [[17.403,2.885,0],[16.66,3.48,3],[15.59,3.88,7.5],[14.48,3.71,13.5],[13.84,2.79,19],[13.74,1.65,24],[13.79,0.51,27.5],[13.81,-0.64,29],[13.78,-1.16,29.5],[13.67,-1.78,30],[13.24,-2.83,31],[12.47,-3.68,33],[11.604,-4.024,0]] },
    ],
  },
  {
    // 2026-12-05 – a plateau cut by an L-shaped gorge, and the road bridges it three times: the outbound leg runs through the gorge
    // (pts 9 … 13, −13 m), the return leg on the plateau (+20 … +22 m) crosses it at (14.4, 3.4), (7, 3.3) and (4.8, 5.1). The lava
    // lake lies in the south-east (seg 4→5), the ash field in the north (seg 16→17), the cave system in the west arc (pts 26 … 32).
    // Nebenstrecken: the lava tube (a Stollen) cuts under the shore of the lake, the Hochbahn runs straight across the plateau –
    // over gorge and viaduct, up to 57 m above the start.
    // Two ramps only (2026-12-08): a third one late in the lap landed on the last straight, 500 m before the grid. Between its level
    // stretch and the level stretch of the grid the rolling hills cut a hollow 17 m deep, and a boosted pod flew 255 m into it.
    id: 'magma', name: 'Magma-Inferno', planet: 'Vulkanwelt', theme: 'lava', type: 'circuit', difficulty: 4, setPieces: { arch: [0.16], boulder: [0.5], gate: [0.44], rotor: [0.36] },
    desc: 'Fast fünfzehn Kilometer Glut: Lavasee, Basaltklamm mit drei Brücken, Aschefeld und ein verzweigtes Höhlensystem mit fünf Kammern – dazu die Lavaröhre unter dem Seeufer und die Hochbahn über die Klamm als Nebenstrecken.',
    pts: [[0,0,0,32],[4.5,0,-2,30],[7.5,-1.5,-6,26],[9.5,-4.5,-10,26],[12.5,-7,-12,26],[17.1,-6.6,-12,26],[19.2,-4,-11,26],[19.5,-0.8,-10,26],[18,2,-10,26],[15,3.4,-12,26],[11.6,3.2,-13,24],[8.2,3.4,-13,24],[5.2,3.3,-13,24],[4.6,6,-12,24],[6,9,-4,26],[8.5,11.2,6,26],[11,12,12,26],[15.6,12.4,14,26],[18,10.6,18,26],[18.4,7.6,20,26],[16.8,5.6,20,26],[14.6,3.6,21,26],[12.4,1.8,21,26],[10,1.2,22,26],[8,2.2,22,26],[5.9,4.6,21,26],[3.2,5.8,20,26],[0,6.6,16,26],[-3.2,6.6,12,26],[-6,5.4,8,26],[-7.6,3,4,26],[-7.4,0.4,2,26],[-5,-0.4,0,28],[-2.5,0,0,30]],
    canyons: [[0.05, 0.1], [0.3, 0.46], [0.62, 0.66], [0.86, 0.92]],
    ramps: [{ at: 0.2, len: 36, h: 2.6, gap: 44 }, { at: 0.6, len: 36, h: 2.6, gap: 44 }],
    shortcuts: [7],
    obstacles: [[0.44, 0.52, 9], [0.82, 0.9, 5]],
    arches: 7,
    hazards: [[0.1, 0.9, 10]],
    alts: [
      { kind: 'mine', hw: 13, pts: [[7.854,-1.64,0],[8.78,-1.6,10],[9.87,-2.04,5.5],[10.97,-2.48,0.5],[12.12,-2.7,-4.5],[13.29,-2.83,-9.5],[14.43,-3.13,-12.5],[15.42,-3.76,-15],[16.27,-4.58,-16.5],[17.2,-5.3,-18],[18.34,-5.31,-20.5],[19.118,-4.84,0]] },
      { kind: 'deck', hw: 13, pts: [[16.034,4.758,0],[15.11,4.7,24.5],[13.9,4.74,25.5],[12.7,4.86,27.5],[11.5,5,30],[10.3,5.16,32.5],[9.1,5.33,34.5],[7.9,5.51,35],[6.71,5.7,35],[5.51,5.89,43],[4.88,6,51],[4.32,6.09,57],[3.77,6.18,57],[3.12,6.29,56.5],[1.93,6.49,47.5],[0.74,6.69,32],[-0.205,6.728,0]] },
    ],
  },
  {
    // Sprint down from the plateaus (2026-12-05): a first loop crosses over its own tunnel at (19, 11.5), a second, falling loop passes under
    // its own road at (25.2, 19.6); a long final arc with the finish jump. Nebenstrecken: a gorge that cuts off the first bends, a gallery
    // through the rock inside the final arc. No shortcut. No rotor on the road beside a Nebenstrecke (a pod that hits it loses 5 s).
    id: 'dunepass', name: 'Dünenpass-Sprint', planet: 'Tatooine', theme: 'mesa', type: 'sprint', difficulty: 2, setPieces: { boulder: [0.2, 0.86], rotor: [0.43], arch: [0.535], gate: [0.625] },
    desc: 'Von den Hochplateaus hinab durch rote Tafelberge: zwei Schleifen über und unter der eigenen Bahn, der Zielsprung – mit Seitenschlucht und Stollen als Nebenstrecken.',
    pts: [[0,0,0,36],[5,0,-2,34],[9,2,-8,28],[11,5,-14,26],[10,8.5,-22,26],[12.5,11.5,-30,28],[16,11.5,-42,26],[21.8,11.5,-44,26],[24.5,9.2,-34,26],[23.5,6.2,-22,26],[19.5,6.5,-12,26],[18.8,9,-12,26],[18.8,14.2,-14,26],[19.6,17.4,-22,26],[22.2,19.4,-30,26],[25.2,19.6,-34,26],[27.8,19.2,-38,26],[29.7,17.4,-44,26],[29.4,15.0,-50,26],[27.4,14.2,-55,26],[25.7,15.4,-60,26],[25.2,17.6,-64,26],[25.2,19.6,-66,26],[25.6,22.4,-70,26],[27.2,25.2,-74,26],[30.6,26.8,-78,28],[34.4,26.2,-82,28],[36.8,23.6,-84,30],[39.4,21.6,-86,34],[43.6,21.2,-88,36]],
    canyons: [[0.09, 0.135], [0.24, 0.305], [0.48, 0.555], [0.61, 0.71], [0.775, 0.815]],
    ramps: [{ at: 0.287, len: 40, h: 2.6, gap: 46 }, { at: 0.415, len: 30, h: 2, gap: 0 }, { at: 0.972, len: 40, h: 2.6, gap: 48 }],
    shortcuts: [],
    obstacles: [[0.35, 0.4, 8], [0.53, 0.56, 6], [0.84, 0.89, 8]],
    arches: 12,
    alts: [
      { kind: 'gorge', hw: 13, pts: [[8.192,0.973,0],[9.12,1.15,-20],[10.33,1.27,-22.5],[11.55,1.38,-25.5],[12.75,1.61,-28.5],[13.89,2.05,-31],[14.84,2.81,-34],[15.45,3.86,-37],[15.74,5.04,-39.5],[15.83,6.26,-42.5],[15.83,7.48,-45.5],[15.84,8.7,-48],[15.95,9.92,-51],[16.44,11.02,-54],[17.125,11.635,0]] },
      { kind: 'mine', hw: 13, pts: [[25.271,21.03,0],[25.89,21.7,-79],[26.97,22.14,-80.5],[28.03,21.64,-82.5],[28.86,20.78,-84.5],[29.6,19.84,-87],[30.34,18.9,-89],[31.16,18.03,-90.5],[32.2,17.47,-91.5],[33.35,17.67,-92],[34.29,18.4,-91.5],[35.1,19.28,-91.5],[35.91,20.16,-91],[36.82,20.93,-91],[37.95,21.3,-91.5],[38.82,21.677,0]] },
    ],
  },
  {
    // 2026-12-08 – rebuilt: a river from the highland to the delta, 104 m down with a climb of 40 m in the middle and three crossings.
    // Loop 1 (pts 3 … 10) comes back under its own entry; the viaduct loop (pts 14 … 21) climbs and flies over the river gorge it
    // came through (the old track's signature); the last dive passes under the first eastbound leg. The swamp lies on the south
    // side of loop 1 (seg 5→6, the longest open segment), the gravel bank on the northern descent (seg 23→24). All x and z are the
    // drawn layout × 0.8.
    id: 'jungle', name: 'Dschungelfluss-Sprint', planet: 'Dschungelmond', theme: 'jungle', type: 'sprint', difficulty: 3, setPieces: { boulder: [0.075, 0.77], arch: [0.41] },
    desc: 'Vom Hochland hinab ins Delta: Sumpf, Karsthöhlen, der Viadukt hoch über der eigenen Flussschlucht und drei Kreuzungen.',
    pts: [[0.0,0.0,60,34],[3.6,0.16,56,30],[6.4,1.28,50,26],[8.32,3.36,44,26],[8.96,5.92,38,26],[7.84,8.32,32,26],[4.32,9.44,26,26],[2.56,7.68,20,26],[2.4,5.44,14,26],[4.0,3.84,8,26],[6.4,4.0,5,26],[10.0,4.48,2,26],[12.64,4.0,-2,26],[14.88,2.56,-4,26],[17.12,1.44,0,26],[19.36,2.08,8,26],[20.64,4.16,16,26],[19.84,6.4,24,26],[17.6,7.2,30,26],[15.2,6.4,34,26],[13.76,4.48,36,26],[13.28,1.92,36,26],[14.08,-0.32,32,26],[16.16,-1.44,26,26],[19.52,-1.28,20,26],[21.28,-0.16,14,26],[22.88,1.6,8,26],[23.68,4.16,2,26],[23.04,6.72,-4,26],[21.12,8.32,-10,26],[18.56,9.12,-16,26],[16.0,8.96,-21,26],[13.44,8.16,-26,26],[11.68,6.24,-30,26],[10.56,2.72,-33,26],[10.4,0.0,-36,26],[11.52,-2.4,-38,26],[13.92,-3.68,-40,26],[16.8,-4.0,-42,30],[19.84,-3.84,-44,34]],
    canyons: [[0.06, 0.12], [0.3, 0.36], [0.44, 0.495], [0.56, 0.62], [0.86, 0.92]],
    ramps: [{ at: 0.4, len: 36, h: 2.6, gap: 44 }, { at: 0.965, len: 36, h: 2.6, gap: 48 }],
    shortcuts: [],
    obstacles: [[0.12, 0.2, 6], [0.45, 0.52, 6], [0.76, 0.84, 5]],
    arches: 8,
    alts: [
      { kind: 'deck', hw: 13, pts: [[2.677,7.905,0],[2.91,7.02,28],[3.71,6,33.5],[4.96,5.62,47.5],[6.28,5.51,61],[7.6,5.47,75],[8.43,5.43,79.5],[8.93,5.4,79.5],[10.24,5.26,71.5],[10.83,5.16,65.5],[11.54,5.02,58.5],[12.82,4.67,72.5],[13.49,4.44,76],[14.07,4.23,76],[15.29,3.72,66.5],[16.51,3.2,52.5],[17.75,2.76,39],[19.06,2.61,25],[20.004,2.743,0]] },
      { kind: 'gorge', hw: 13, pts: [[13.382,1.235,0],[14.09,0.67,49],[15.12,0.05,45],[16.3,0.01,41],[17.49,0.21,37],[18.68,0.09,33],[19.88,0,29],[20.91,0.54,25],[21.41,1.63,21],[21.76,2.78,17],[22.34,3.83,13],[22.99,4.83,9],[23,6.03,5],[22.826,6.938,0]] },
    ],
  },
  {
    // Clover over the ocean (2026-12-08): three island lobes round a triangle of skyways – every skyway starts as the upper road of one
    // crossing and ends as the lower road of the next (three viaducts). South-west lobe 'Hafen': grid, half-round bay with a sea flat (its
    // widths are set by hand: no segment there reaches 330 m, so the builder adds no meander), a swerve before the first viaduct (the one
    // meander – it makes the meander of the second sea flat bulge outwards). South-east lobe 'Riff': jump, sea flat, the one sea tube of
    // the main road. North lobe 'Lagune': a high rim road with the second jump. Nebenstrecken: the sea bridge across the harbour bay and
    // the sea tube ('tube') under the lagoon. No shortcut. Rotor, swing bridge and lock gate stand outside both bypassed stretches.
    id: 'aquilaris', name: 'Aquilaris-Küstenlauf', planet: 'Aquilaris', theme: 'aquilaris', type: 'circuit', difficulty: 3, setPieces: { bridge: [0.33], rotor: [0.62], gate: [0.955] },
    desc: 'Fünfzehn Kilometer Kleeblatt über dem Ozean: drei Inselschleifen um ein Dreieck aus Hochstraßen, zwei Meeresflächen und eine Seeröhre am Riff – dazu die Seeröhre unter der Lagune und die Seebrücke über die Hafenbucht als Nebenstrecken.',
    pts: [[8.37,19.27,5.5,36],[4.77,19.27,-12,32],[2.97,19.27,-17,28],[0.81,19.27,-14.9,26],[-1.55,19.27,-6.9,26],[-2.94,18.99,-6.2,26],[-4.12,18.2,-5.6,32],[-4.91,17.02,-5.6,44],[-5.19,15.62,-2.8,44],[-5.19,13.19,-1.7,44],[-4.91,11.79,-2.3,44],[-4.12,10.61,1.7,32],[-2.94,9.82,7,26],[-1.55,9.54,13.1,26],[0.81,9.54,13.8,26],[3.15,9.54,13.2,26],[7.48,9.54,10.8,26],[9.64,9.54,18.1,26],[12.6,9.54,-13.9,26],[15.56,9.54,-9.5,26],[17.37,9.54,-9.3,26],[19.17,9.54,-8.8,26],[20.87,9.54,11.4,26],[22.53,10.22,15.6,26],[23.21,11.88,-2,26],[23.21,16.61,0,26],[22.53,18.27,-5.3,26],[20.87,18.95,-7.2,26],[18.63,18.95,-10.5,26],[16.43,18.95,-13.1,26],[15.25,18.64,-11.7,26],[14.4,17.78,-7,26],[13.5,16.23,11.1,26],[12.6,14.67,18.1,26],[11.12,12.11,1,26],[9.64,9.54,-9.9,26],[8.74,7.98,-3.3,26],[8.15,6.66,11.8,26],[8.06,5.31,10.9,26],[8.06,3.78,6.5,26],[8.06,2.25,2.2,26],[8.75,0.3,5.2,26],[10.4,-0.39,1.4,26],[12.6,-0.54,-2.4,26],[14.8,-0.39,-5.3,26],[16.45,0.3,-7.7,26],[17.14,1.95,-17.6,26],[17.14,3.51,-18.3,26],[17.14,5.04,-15.7,26],[17.05,6.66,-4.4,26],[16.46,7.98,13.6,26],[15.56,9.54,18.8,26],[14.08,12.11,14.1,26],[12.6,14.67,-9.8,26],[11.7,16.23,-2.6,26],[10.62,18.1,10.8,28],[9.77,18.95,6.9,32]],
    canyons: [[0.395, 0.425], [0.665, 0.686], [0.853, 0.875], [0.955, 0.985]],
    ramps: [{ at: 0.372, len: 36, h: 2.6, gap: 44 }, { at: 0.77, len: 36, h: 2.6, gap: 44 }],
    shortcuts: [],
    obstacles: [[0.245, 0.285, 6], [0.43, 0.465, 5], [0.905, 0.93, 5]],
    arches: 8,
    alts: [
      { kind: 'tube', hw: 13, pts: [[8.054,4.603,0],[8.58,3.85,-14.5],[9.22,2.86,-14],[9.94,1.93,-14],[10.77,1.11,-14],[11.79,0.54,-14],[12.95,0.43,-13.5],[14.05,0.82,-13.5],[15.01,1.49,-13.5],[15.86,2.3,-13],[16.61,3.21,-13],[17.143,3.961,0]] },
      { kind: 'deck', hw: 13, pts: [[0.9,19.269,0],[-1.336,18.425,4.7],[-2.351,17.885,6.6],[-3.349,17.137,8.3],[-4.072,16.121,9.4],[-4.452,14.933,10],[-4.452,13.685,9.9],[-4.072,12.497,9.1],[-3.349,11.481,7.8],[-2.351,10.733,6],[0.541,9.54,0]] },
    ],
  },
  {
    // 2026-12-05 – rebuilt as a trefoil: three lobes, three crossings on two levels round the middle (see `docs/verlauf/2026-12-05-nextgen-grafik-oovo.md`)
    id: 'oovo', name: 'Oovo-IV-Gefängnis', planet: 'Oovo IV', theme: 'oovo', type: 'circuit', difficulty: 4, setPieces: { gate: [0.38, 0.72] },
    desc: 'Hochsicherheits-Gefängnismond: drei Schleifen, die sich auf zwei Ebenen kreuzen, zwei Schwerelosigkeitsröhren, eine Erzkaverne – und zwei lange Nebenstrecken: die Kraterquerung auf Stelzen und der Alte Stollen durch den Fels.',
    pts: [[10,0,0,36],[14.6,0.1,0,30],[18,1.9,-3,26],[19.3,5.6,-8,24],[17.8,10.3,-14,24],[15.9,15.6,2,24],[12.1,20.2,18,24],[8.6,22.6,14,24],[4.6,23.2,10,26],[1.2,21.6,6,26],[-0.4,18.2,2,26],[0.4,14.6,-4,24],[3.2,11.9,-10,24],[6.3,10.1,-14,24],[12,9,2,24],[17.7,10.1,18,24],[21.4,11.4,12,24],[23.4,12.8,8,24],[23.2,14.4,6,24],[21.2,14.5,4,24],[19,14.4,2,24],[17.4,16,0,24],[19,17.6,-2,24],[22,17.6,-4,24],[23.9,19.5,-6,26],[22,21.4,-8,26],[17,22.2,-10,26],[13.9,21.4,-12,24],[11.9,20.1,-14,24],[8.1,15.7,2,24],[6.2,10.3,18,24],[6.4,5.2,10,26],[6.3,2.2,4,28],[7.6,0.25,0,34]],
    canyons: [[0.05,0.118],[0.45,0.51],[0.83,0.885]],
    ramps: [{ at: 0.3, len: 36, h: 2.6, gap: 44 }, { at: 0.93, len: 36, h: 2.6, gap: 44 }],
    shortcuts: [9],
    obstacles: [[0.14,0.2,6],[0.74,0.8,6]],
    arches: 8,
    alts: [
      { kind: 'deck', hw: 13, pts: [[22.0,14.56,0],[21.2,15.35,17],[20.95,16.2,23],[21.35,16.95,30],[22.0,17.45,37.5],[22.35,18.1,39],[22.35,18.75,37],[21.75,19.15,32],[20.6,19.15,25.9],[19.4,19.15,19.6],[18.15,19.15,13],[17.87,19.27,11.3],[17.75,19.55,9.7],[17.87,19.83,8],[18.15,19.95,6.4],[19.3,19.95,0.3],[20.4,19.95,-5.5],[20.72,20.08,-7.4],[20.85,20.4,-9.3],[20.72,20.72,-11.1],[20.4,20.85,-13],[19.5,20.72,-19.5],[18.75,20.55,-25],[18.15,20.65,-30],[17.5,21.87,0]] },
      { kind: 'mine', hw: 13, pts: [[6.7,23.6,0],[5.75,22.7,4],[5.3,21.4,1],[5.25,20.0,-3],[4.5,18.6,-5.5],[3.75,17.3,-6],[3.3,16.1,-4],[2.5,15.1,0],[1.8,14.3,5],[1.45,13.75,9],[1.5,12.55,0]] },
    ],
  },
  {
    // 2026-12-11 – redrawn as a pointed arch with a crossbar (it was a zigzag with one loop, 8.9 km, no Nebenstrecke): start west on
    // the bar on the canyon floor, a tunnel under the left flank, the heart of the arch (the mirror lake on its two longest segments,
    // jump 1), a tunnel under the right flank, a right-hand loop of 250° that climbs onto the right flank and over the bar, up the
    // flank round a bay, the summit hairpin in a notch, down the left flank round a second bay (jump 2 on a level terrace in its
    // middle), over the bar, the crystal cave and the finish at the left foot. Nebenstrecken: the side canyon ('gorge') is the chord
    // of the right bay, the gallery ('mine') the chord of the left one – a bay with a sagitta of 0.36 (right) / 0.35 (left) of its
    // chord. No shortcut. Rotor and gate stand in the loop, before the first fork.
    id: 'crystal', name: 'Kristallschlucht-Sprint', planet: 'Kristallschluchten', theme: 'crystal', type: 'sprint', difficulty: 5, setPieces: { arch: [0.045], rotor: [0.275], gate: [0.41] },
    desc: 'Ein Spitzbogen aus Kristall: durch das Herz des Bogens, in weiter Schleife hinauf auf die Flanke, über den Gipfel und wieder hinab – zweimal über die eigene Bahn.',
    pts: [[-5.85,-8.1,-9.2,34],[-4.14,-8.1,-9.2,32],[-2.16,-8.1,-19.7,28],[-0.18,-8.1,-29.3,26],[2.95,-8.1,-14.1,26],[5.19,-8.1,-21.2,26],[7.43,-8.1,-16.1,26],[9.68,-8.1,-16.2,26],[11.92,-8.1,-10.7,26],[14.17,-8.1,-10.4,26],[16.41,-8.1,-15.5,26],[18.65,-8.1,-14.8,26],[20.71,-8.1,-6.7,26],[22.77,-8.1,-6.6,26],[24.45,-7.56,-12.4,26],[25.5,-6.14,-14,26],[25.52,-4.37,-10.4,26],[24.5,-2.92,-5.1,26],[22.84,-2.34,-3,26],[21.14,-2.84,-5.3,26],[20.06,-4.24,-8.4,26],[19.36,-6.17,9.1,26],[18.65,-8.1,21.2,26],[18.16,-9.45,23,26],[17.67,-10.8,27.1,26],[17.18,-12.15,33.1,26],[18.44,-13.46,36.2,26],[19.29,-15.07,37.6,26],[19.66,-16.85,42.1,26],[19.53,-18.66,51,26],[18.91,-20.37,60.7,26],[17.85,-21.84,65.7,26],[16.42,-22.97,63.1,26],[14.73,-23.65,55.7,26],[12.93,-23.85,49.6,26],[12.5,-25.03,48.7,26],[12.07,-26.21,51.3,26],[11.57,-26.86,51.9,26],[10.8,-27.1,52.6,26],[10.03,-26.86,53,26],[9.53,-26.21,52.6,26],[9.1,-25.03,47.5,26],[8.67,-23.85,41.2,26],[6.89,-23.62,31.7,26],[5.23,-22.92,25.9,26],[3.82,-21.8,26.6,26],[2.77,-20.33,35.1,26],[2.15,-18.64,40.8,26],[2.02,-16.84,40.6,26],[2.37,-15.08,41.3,26],[3.19,-13.47,36.2,26],[4.42,-12.15,36.8,26],[3.93,-10.8,38.7,26],[3.44,-9.45,23.6,26],[2.95,-8.1,19.2,26],[2.36,-6.48,18.2,26],[1.77,-4.86,24.7,26],[1.18,-3.24,12.2,26],[0.59,-1.62,3.3,26],[0,-0,5.5,26],[-0.5,1.35,4.1,30]],
    canyons: [[0.02, 0.07], [0.26, 0.31], [0.63, 0.68], [0.925, 0.975]],
    ramps: [{ at: 0.2137, len: 36, h: 2.6, gap: 44 }, { at: 0.795, len: 36, h: 2.6, gap: 44 }],
    shortcuts: [],
    obstacles: [[0.165, 0.19, 5], [0.33, 0.375, 6], [0.53, 0.58, 5], [0.74, 0.775, 4]],
    arches: 8,
    alts: [
      { kind: 'gorge', hw: 13, pts: [[17.989,-9.921,0],[17.19,-10.45,32.5],[16.37,-11.3,34.5],[15.64,-12.24,37],[14.98,-13.22,39],[14.39,-14.25,41.5],[13.86,-15.31,43.5],[13.39,-16.4,46],[12.98,-17.51,48],[12.64,-18.65,50],[12.36,-19.8,52.5],[12.16,-20.97,54.5],[12.05,-22.15,57],[12.03,-23.34,59],[12.13,-24.52,61.5],[12.378,-25.396,0]] },
      { kind: 'mine', hw: 13, pts: [[9.295,-25.624,0],[9.56,-24.74,66],[9.52,-23.53,63],[8.72,-22.57,59],[8.29,-21.43,55],[8.52,-20.2,51],[8.83,-18.99,47.5],[8.64,-17.77,44],[7.82,-16.84,41.5],[6.86,-16.03,39.5],[6.15,-15.02,38],[5.95,-13.79,36.5],[5.86,-12.54,35],[5.3,-11.44,33.5],[4.42,-10.55,31],[3.643,-10.01,0]] },
    ],
  },
  {
    // 2026-12-11 – redrawn as a square spiral, the pipe run of a refinery (it was a zigzag of 14 points with one shortcut, no
    // Nebenstrecke): start in the north-west, east along the top (jump 1), then five right-hand corners of 90° inwards – south (a canyon,
    // the swamp on the lower half of the east side), west (the viaduct over the way out), north (a canyon, the rotor), east across the
    // methane lake in the heart (the longest segment of the track) – and straight out to the south: jump 2, down into a trench, under the
    // own road (the only crossing), jump 3 behind the tunnel, the finish. Every corner is an arc of two chords of 179 m: a chord under
    // 135 m would count as a crossing span and keep the lake off the neighbouring straight. Nebenstrecken: the gantry ('deck') is the chord
    // of the first corner – it climbs over the second leg and joins it from outside; the gallery ('mine') is the chord of the third corner.
    // No shortcut. The gate stands behind the grid, the rotor behind the gallery's merge.
    id: 'malastare', name: 'Malastare-100-Sprint', planet: 'Malastare', theme: 'malastare', type: 'sprint', difficulty: 4, setPieces: { gate: [0.035], rotor: [0.647] },
    desc: 'Die Rohrtrasse einer Raffinerie als eckige Spirale: fünf rechte Winkel nach innen, über den Methansee im Herzen und unter der eigenen Bahn hindurch ins Ziel – die Hochbahn schneidet die erste Ecke, der Stollen die dritte.',
    pts: [[0,0,20.6,34],[2.25,0,20,26],[4.32,0,28.1,26],[5.4,0,20.5,26],[6.48,0,20.6,26],[7.65,0,20.6,26],[9.9,0,29,26],[11.7,0,30.4,26],[13.05,0,33.9,26],[14.4,0,37.7,26],[16.2,0,39.3,26],[18,0,34.4,26],[19.8,0,24.2,26],[21.07,0.53,16.1,26],[21.6,1.8,10.2,26],[21.6,4.05,7.5,26],[21.6,6.3,9.6,26],[21.6,7.65,9.5,26],[21.6,8.55,8,26],[21.6,9.45,5.6,26],[21.6,11.25,-0.3,26],[21.6,13.5,-3.4,26],[21.6,18,19.6,26],[21.6,19.8,25.2,26],[21.07,21.07,25.5,26],[19.8,21.6,21.7,26],[18.45,21.6,11.3,26],[17.1,21.6,10.6,26],[15.75,21.6,9.8,26],[14.85,21.6,16.1,26],[13.95,21.6,24.4,26],[13.05,21.6,26.2,26],[11.7,21.6,26.7,26],[9.9,21.6,21.6,26],[8.55,21.6,13.9,26],[7.2,21.6,4.9,26],[5.93,21.07,-2.7,26],[5.4,19.8,-7.1,26],[5.4,17.55,-8.5,26],[5.4,15.3,-7.8,26],[5.4,13.95,-9.8,26],[5.4,13.05,-12.4,26],[5.4,12.15,-15.8,26],[5.4,10.8,-20.7,26],[5.4,9.45,-23.7,26],[5.4,8.1,-23.1,26],[5.93,6.83,-19,26],[7.2,6.3,-12.5,26],[8.37,6.3,-1.9,26],[14.13,6.3,2.5,26],[15.3,6.3,-0.7,26],[16.57,6.83,2,26],[17.1,8.1,4.5,26],[17.1,9.18,-9.1,26],[17.1,10.35,-9.4,26],[17.1,11.52,-9.5,26],[17.1,12.78,0.8,26],[17.1,15.3,-17.6,26],[17.1,18.45,-30.1,26],[17.1,21.6,-21.1,26],[17.1,22.95,-21.1,26],[17.1,23.62,-21.1,26],[17.1,24.3,-21.1,26],[17.1,24.98,-23.8,26],[17.1,25.65,-34,26],[17.1,26.46,-38.6,26],[17.1,27.27,-36.4,26],[17.1,28.08,-23.6,26],[17.1,28.89,-21.1,26],[17.1,29.7,-21.1,34]],
    canyons: [[0.224, 0.262], [0.557, 0.6], [0.866, 0.915]],
    ramps: [{ at: 0.0585, len: 36, h: 2.6, gap: 44 }, { at: 0.814, len: 36, h: 2.6, gap: 44 }, { at: 0.9424, len: 30, h: 2.3, gap: 0 }],
    shortcuts: [],
    obstacles: [[0.075, 0.1, 6], [0.3, 0.325, 6], [0.84, 0.862, 5]],
    arches: 7,
    hazards: [[0.08, 0.95, 12]],
    alts: [
      { kind: 'deck', hw: 13, pts: [[11.996,0,0],[12.78,0.49,24.5],[13.94,0.89,25],[15.08,1.37,26.5],[16.08,2.08,28.5],[16.88,3,30],[17.6,4,30.5],[18.41,4.93,30.5],[19.4,5.65,42.5],[20.51,6.2,58.5],[21.15,6.53,62.5],[21.57,6.81,61],[21.89,7.13,55],[22.21,7.84,53.5],[22.1,9.05,38],[21.6,9.824,0]] },
      { kind: 'mine', hw: 13, pts: [[14.98,21.6,0],[14.22,21.08,10],[13.24,20.48,8],[12.22,19.95,6],[11.12,19.59,3.5],[10,19.33,1],[8.88,19.06,-1],[7.83,18.61,-2.5],[7.04,17.78,-3],[6.68,16.7,-3],[6.57,15.55,-3],[6.53,14.4,-2.5],[6.39,13.26,-2.5],[5.95,12.2,-3],[5.4,11.447,0]] },
    ],
  },
  {
    // A roller coaster in front of Mos Espa (2026-12-05): a helix east of the first canyon (bridge over its own tunnel at (15.05, 7.4)), a
    // climbing loop in the middle that leaves over the Grand Prix bridge at (6.44, 12.18), a wide arc west back to the arena. Nebenstrecken:
    // a gantry from the first bend over the canyon into the helix (a 70 m hump), a gallery inside the west arc. Shortcut across the loop.
    id: 'mosespa', name: 'Mos-Espa-Arena', planet: 'Tatooine', theme: 'desert', type: 'circuit', difficulty: 3, setPieces: { arch: [0.14], gate: [0.3], rotor: [0.4], boulder: [0.555], bridge: [0.96] },
    desc: 'Achterbahn vor Mos Espa: Helix über dem eigenen Tunnel, Wüstenschleuse und Grand-Prix-Brücke – die Hochbahn fliegt über die Schlucht, der Stollen kürzt den Westbogen ab.',
    pts: [[0,0,0,40],[5.5,0,0,38],[8.8,-0.8,4,30],[11.4,0.4,8,26],[12.9,2.7,12,26],[12.9,5.4,16,26],[14.4,7.3,18,26],[16.7,7.7,18,26],[18.2,6.2,12,26],[17.8,3.9,2,26],[15.9,3.1,-8,26],[14.6,4.6,-14,26],[15.05,7.4,-20,26],[15.8,10,-22,26],[14.6,12.3,-22,26],[11.9,13.5,-18,26],[8.5,13.1,-12,26],[5.8,11.9,-8,26],[3.1,10.8,-4,26],[1.5,8.5,2,26],[2.7,6.2,8,26],[5.4,5,14,26],[8.1,6.2,20,26],[8.9,8.9,26,26],[6.44,12.18,30,26],[5,14.1,30,26],[1.6,15.4,24,26],[-2,14.6,18,28],[-4.6,12,12,28],[-5.6,8,8,28],[-4.8,4.2,4,30],[-2.7,1.3,2,34]],
    canyons: [[0.1, 0.19], [0.265, 0.325], [0.437, 0.47], [0.52, 0.62], [0.8, 0.87]],
    ramps: [{ at: 0.445, len: 40, h: 2.6, gap: 46 }, { at: 0.61, len: 30, h: 2, gap: 0 }, { at: 0.845, len: 36, h: 2.4, gap: 40 }],
    shortcuts: [19],
    obstacles: [[0.4, 0.44, 7], [0.63, 0.68, 6], [0.88, 0.93, 7]],
    arches: 12,
    alts: [
      { kind: 'deck', hw: 13, pts: [[7.874,-1.116,0],[8.79,-1.39,-6.5],[9.96,-1.09,7],[10.97,-0.44,20.5],[11.39,0,24.5],[11.74,0.49,31],[11.98,0.9,36],[12.31,1.57,44.5],[12.5,1.99,49],[12.77,2.69,54.5],[12.96,3.18,57.5],[13.21,3.82,57.5],[13.72,4.92,44],[14.11,5.54,36],[14.42,5.91,30.5],[14.76,6.21,25.5],[15.44,6.55,17],[16.63,6.58,10],[17.69,6,11],[18.268,5.297,0]] },
      { kind: 'mine', hw: 13, pts: [[5.504,13.477,0],[4.61,13.73,37.5],[3.35,14.07,35.5],[2.25,13.48,33],[1.26,12.67,30.5],[-0.04,12.59,28],[-1.34,12.74,25.5],[-2.65,12.75,23.5],[-3.57,11.92,22.5],[-3.6,10.62,21.5],[-3.45,9.31,21.5],[-3.49,8.01,21.5],[-4.29,7,21.5],[-4.89,5.92,21.5],[-4.5,4.67,20.5],[-4.173,3.807,0]] },
    ],
  },
  {
    // 2026-12-05 – 116 m downhill (+60 … −56 m) with three crossings: the way back from the east loop passes under the first
    // descent at (7.8, 10.3), the dive to the south-east under the west bend at (1, 12.7) and under the entry of the east loop
    // at (5.9, 19.5). The ice lake lies on the first bend (seg 2→3), the powder field on the bottom of the U (seg 25→26). The U
    // (pts 22 … 29) is there for the Stollen: it cuts across its open side. The Hochbahn leaves before the east loop and climbs
    // 72 m over three roads to the west leg.
    id: 'howler', name: 'Heulerschlucht-Sprint', planet: 'Ando Prime', theme: 'ice', type: 'sprint', difficulty: 4, setPieces: { icefall: [0.2, 0.6], gate: [0.66] },
    desc: '116 Höhenmeter bergab mit drei Kreuzungen: Eissee, vereiste Klammen, verzweigte Eishöhle und ein Pulverschneefeld im Kessel – dazu die Hochbahn über drei Fahrbahnen und ein Stollen als Nebenstrecken.',
    pts: [[0,0,60,34],[5,0.5,54,30],[8.5,2.5,48,26],[10,6,42,26],[9,9.5,36,26],[6,11.5,30,26],[2.5,11.5,26,26],[0,13.5,22,26],[-0.5,16.5,16,26],[1.5,19,10,26],[5,19.8,6,26],[8.5,18.5,2,26],[10.5,15.5,0,26],[9,12.3,-2,26],[7.2,9.2,-4,26],[5,7,-8,26],[1.5,7.2,-14,26],[-0.8,8.6,-18,26],[-0.8,11,-22,26],[2.2,13.8,-28,26],[3.8,16.3,-31,26],[5.8,17.4,-33,26],[6,21,-36,26],[6.3,24,-38,26],[7.6,26.6,-40,26],[9.6,27.9,-42,26],[14.2,28.2,-44,26],[16.6,27,-46,26],[17.9,24.4,-48,26],[18,21.4,-50,26],[17.4,18.6,-52,28],[18.2,15.6,-54,30],[20.5,13.5,-56,34]],
    canyons: [[0.05, 0.11], [0.18, 0.27], [0.36, 0.44], [0.55, 0.62], [0.9, 0.97]],
    ramps: [{ at: 0.27, len: 36, h: 2.6, gap: 44 }, { at: 0.955, len: 36, h: 2.6, gap: 48 }],
    shortcuts: [],
    obstacles: [[0.15, 0.25, 6], [0.45, 0.55, 6], [0.75, 0.85, 5]],
    arches: 10,
    alts: [
      { kind: 'deck', hw: 13, pts: [[2.33,19.455,0],[3.19,19.09,11],[4.62,18.54,11.5],[6.02,17.94,13.5],[6.54,17.7,14],[7.4,17.28,15.5],[8.73,16.54,17.5],[9.97,15.64,23],[10.38,15.23,23],[10.89,14.44,20],[10.82,12.96,25],[9.84,11.81,45],[8.58,10.94,64.5],[8.09,10.65,71.5],[7.72,10.45,72],[7.24,10.21,70.5],[5.86,9.55,50.5],[4.47,8.93,31],[3.08,8.29,14],[2.468,7.591,0]] },
      { kind: 'mine', hw: 13, pts: [[5.81,23.415,0],[6.75,23.53,-37.5],[7.9,23.18,-41],[9.03,22.78,-45.5],[10.22,22.63,-50],[11.38,22.92,-54.5],[12.39,23.56,-58],[13.3,24.34,-60.5],[14.19,25.15,-62],[15.17,25.85,-63],[16.31,26.18,-64.5],[17.43,25.8,-66.5],[18.013,25.116,0]] },
    ],
  },
  {
    // 2026-12-11 – redrawn as a cross, four arms of a refinery (it was an oval of 22 points with one shortcut, no Nebenstrecke): the
    // road runs round the outline of a plus sign – at the end of every arm it turns back in two corners of 90° (234 m of straight between
    // them), in every notch between two arms it turns the other way. Start on the south arm heading north (a jump behind the grid), the
    // methane lake on the south side of the east arm (the longest segment of the lap), the boom bridge at the east end, the north arm
    // with the gate at its end and the second jump behind it, down a canyon to the swamp on the north side of the west arm, the rotor at
    // the west end, back along the south arm. The road never crosses itself. Nebenstrecken: the side canyon ('gorge') is the chord of the
    // north-east notch; the gantry ('deck') is the chord of the south-west notch – it climbs over the south arm and joins it from outside.
    // No shortcut. Every arm end but the one with the grid carries one set piece; none of them stands beside a bypassed stretch.
    id: 'methane', name: 'Methan-Derby', planet: 'Malastare', theme: 'malastare', type: 'circuit', difficulty: 3, setPieces: { bridge: [0.21], gate: [0.457], rotor: [0.711] },
    desc: 'Ein Kreuz aus vier Raffinerie-Armen: Kehre an jedem Ende, rechter Winkel in jeder Kerbe – über den Methansee und durch den Sumpf; Seitenschlucht und Hochbahn schneiden je eine Kerbe ab.',
    pts: [[2.7,12.6,-3,34],[2.7,10.8,-3.1,26],[2.7,9.18,-3,26],[2.7,8.1,-3,26],[2.7,7.02,0.5,26],[2.7,5.76,5.5,26],[2.7,4.5,8.9,26],[3.23,3.23,10.6,26],[4.5,2.7,11.1,26],[5.67,2.7,13.7,26],[12.78,2.7,-11.8,26],[13.95,2.7,-19.5,26],[15.22,2.17,-22.1,26],[15.75,0.9,-22.9,26],[15.75,-0.9,-22.3,26],[15.22,-2.17,-20.6,26],[13.95,-2.7,-19.1,26],[12.6,-2.7,-17.1,26],[11.25,-2.7,-16.1,26],[10.35,-2.7,-15.8,26],[9.27,-2.7,-15.7,26],[7.65,-2.7,-15.4,26],[6.03,-2.7,-13.8,26],[4.5,-2.7,-10.1,26],[3.23,-3.23,-5.9,26],[2.7,-4.5,0,26],[2.7,-6.12,9.2,26],[2.7,-7.74,18.3,26],[2.7,-9.36,25.6,26],[2.7,-10.35,28.7,26],[2.7,-11.25,30.4,26],[2.7,-12.15,31,26],[2.7,-13.14,30.7,26],[2.7,-13.95,29.7,26],[2.17,-15.22,25.8,26],[0.9,-15.75,21.5,26],[-0.9,-15.75,16.7,26],[-2.17,-15.22,14.4,26],[-2.7,-13.95,13.2,26],[-2.7,-12.87,12.1,26],[-2.7,-11.79,12,26],[-2.7,-10.71,12,26],[-2.7,-9.63,12.1,26],[-2.7,-8.19,7.6,26],[-2.7,-6.75,0.9,26],[-2.7,-5.49,-5.5,26],[-2.7,-4.5,-10.6,26],[-3.23,-3.23,-15.8,26],[-4.5,-2.7,-20,26],[-5.67,-2.7,-23,26],[-7.38,-2.7,-25.1,26],[-12.78,-2.7,-0.3,26],[-13.95,-2.7,3.6,26],[-15.22,-2.17,6.6,26],[-15.75,-0.9,7.7,26],[-15.75,0.9,7,26],[-15.22,2.17,5.7,26],[-13.95,2.7,4.7,26],[-12.6,2.7,4.7,26],[-11.25,2.7,5.5,26],[-10.35,2.7,6.6,26],[-9.27,2.7,8,26],[-7.65,2.7,10,26],[-6.03,2.7,10.5,26],[-4.5,2.7,8.9,26],[-3.23,3.23,5,26],[-2.7,4.5,-0.6,26],[-2.7,6.12,-8.3,26],[-2.7,7.74,-15.7,26],[-2.7,9.36,-21.3,26],[-2.7,10.35,-23.3,26],[-2.7,11.25,-24.1,26],[-2.7,12.15,-23.8,26],[-2.7,13.14,-22.4,26],[-2.7,13.95,-20.6,26],[-2.17,15.22,-16.6,26],[-0.9,15.75,-12.3,26],[0.9,15.75,-7.6,26],[2.17,15.22,-5.3,26],[2.7,13.95,-3.7,26]],
    canyons: [[0.268, 0.3], [0.36, 0.392], [0.53, 0.575], [0.79, 0.82], [0.855, 0.885]],
    ramps: [{ at: 0.027, len: 36, h: 2.6, gap: 44 }, { at: 0.507, len: 36, h: 2.6, gap: 44 }],
    shortcuts: [],
    obstacles: [[0.275, 0.29, 6], [0.545, 0.56, 5], [0.795, 0.81, 6], [0.935, 0.948, 5]],
    arches: 6,
    hazards: [[0.1, 0.95, 14]],
    alts: [
      { kind: 'gorge', hw: 13, pts: [[11.879,-2.7,0],[11.09,-3.19,-7.5],[9.99,-3.64,-5.5],[9.1,-4.41,-3.5],[8.54,-5.47,-2],[7.84,-6.42,0],[6.79,-6.97,2],[5.66,-7.36,3.5],[4.77,-8.13,5.5],[4.39,-9.25,7.5],[4.02,-10.38,9],[3.24,-11.28,11],[2.7,-12.024,0]] },
      { kind: 'deck', hw: 13, pts: [[-12.059,2.7,0],[-11.28,3.21,-5],[-10.12,3.56,-4],[-9.02,4.05,-2],[-8.09,4.82,0],[-7.29,5.72,2],[-6.47,6.6,3.5],[-5.49,7.31,3.5],[-4.41,7.84,14],[-3.3,8.33,29],[-2.83,8.61,29],[-2.36,9.07,29],[-2,10.2,20],[-2.21,11.38,4.5],[-2.7,12.155,0]] },
    ],
  },
  {
    // 2026-12-05 – rebuilt: down from the orbital deck into the pit. The loop crosses its own road at (15, 7.4): the leg 4→5 runs
    // below (-13 m), the leg 12→13 above it (+17 m).
    id: 'executioner', name: 'Henker-Sprint', planet: 'Oovo IV', theme: 'oovo', type: 'sprint', difficulty: 5, setPieces: { gate: [0.2, 0.62], rotor: [0.9] },
    desc: 'Vom Orbitaldeck hinab in die Grube: eine Schleife, die sich selbst überquert, zwei Schwerelos-Röhren, drei Abgrund-Sprünge – und zwei lange Nebenstrecken durch den Stollen und über die Hochbahn.',
    pts: [[0,0,0,34],[5,0,-2,30],[9.5,0.8,-6,26],[13,3,-10,26],[15,7,-13,24],[14.5,11,-12,26],[11.5,14,-6,26],[7.5,14.5,0,26],[4.5,12,6,24],[4.0,10.2,8,24],[4.2,8.4,10,24],[7,6.2,14,26],[11,6.6,18,26],[17.5,8.5,14,24],[20.5,11.5,6,26],[21,15.5,-2,26],[18.5,18.5,-10,24],[19.5,21.5,-16,24],[23,22.5,-22,26],[27,21,-26,28],[30.5,22.5,-30,30],[34,25,-34,34]],
    canyons: [[0.05, 0.14], [0.47, 0.54], [0.8, 0.86]],
    ramps: [{ at: 0.31, len: 36, h: 2.6, gap: 46 }, { at: 0.7, len: 36, h: 2.6, gap: 50 }, { at: 0.93, len: 30, h: 2.3, gap: 40 }],
    shortcuts: [], // (the two Nebenstrecken are the choices of this track; a builder-found chord would run through the merge of the gallery)
    obstacles: [[0.16, 0.22, 6], [0.86, 0.92, 6]],
    alts: [
      { kind: 'mine', hw: 13, pts: [[14.25,11.77,0],[13.13,12.34,-13],[12.25,12.5,-14],[11.07,12.3,-16],[9.85,11.86,-18],[8.6,11.55,-19],[7.4,11.75,-19],[6.3,12.0,-18],[5.5,11.75,-16],[4.85,11.15,-13],[3.99,10.07,0]] },
      { kind: 'deck', hw: 13, pts: [[21.33,14.77,0],[21.6,16.3,-5],[22.1,17.5,0],[22.75,18.8,3],[22.9,20.3,5],[22.65,21.6,6],[22.5,22.7,6.5],[22.6,23.9,4],[23.3,24.85,-2],[24.6,25.25,-11],[25.9,24.9,-21],[27.0,24.1,-31],[27.9,23.3,-41],[29.49,22.45,0]] },
    ],
    arches: 6,
  },
  {
    // 2026-12-05 – new: the sprint of the Vulkanwelt, 122 m down the flank of the volcano with four crossings. Loop 1 (pts 3 … 12)
    // comes back under the start leg; loop 2 (pts 15 … 24) is the rim of a crater and dives under its own road; after the lava lake
    // (seg 27→28, the longest open segment: the builder gives the lake to the longest) the road turns back and runs across the crater
    // floor, under the rim road twice – in the middle of seg 16→17 and of seg 20→21. The ash field lies on the east rim of the crater
    // (seg 18→19); it is a wide flat only because no neighbouring segment comes within 135 m of another road. All x and z are the
    // drawn layout × 0.93 (the builder adds a meander to every segment of 330 m and more).
    // Nebenstrecken: a Seitenschlucht straight through loop 1 (the main road beside it runs through the cave), and the Hochbahn over
    // the crater rim instead of the tunnel under it.
    id: 'ashfall', name: 'Aschefall-Sprint', planet: 'Vulkanwelt', theme: 'lava', type: 'sprint', difficulty: 4, setPieces: { boulder: [0.56], arch: [0.52], rotor: [0.62], gate: [0.9] },
    desc: '122 Höhenmeter die Vulkanflanke hinab mit vier Kreuzungen: Kraterrand mit Aschefeld, Lavasee und der Durchstich über den Kraterboden – dazu eine Seitenschlucht an der Höhle vorbei und die Hochbahn über den Kraterrand als Nebenstrecken.',
    pts: [[0.0,0.0,70,34],[3.53,0.28,66,30],[6.14,1.4,60,26],[8.0,3.35,54,26],[8.46,5.77,50,26],[8.56,8.0,48,26],[8.0,10.04,46,26],[6.42,11.72,42,26],[3.91,12.18,38,26],[2.05,10.6,34,26],[1.86,8.18,31,26],[3.07,5.95,29,26],[4.74,3.91,27,26],[6.7,2.05,26,26],[8.74,0.19,24,26],[10.97,-1.12,20,26],[13.58,-1.12,15,26],[16.37,0.19,10,26],[17.21,2.42,7,26],[17.02,6.14,3,26],[15.07,7.81,-1,26],[12.46,7.81,-5,26],[11.07,5.95,-9,26],[11.25,3.53,-13,26],[12.28,0.74,-17,26],[12.65,-2.05,-20,26],[14.69,-4.0,-24,26],[17.11,-4.84,-28,26],[21.76,-4.56,-30,26],[23.16,-2.7,-31,26],[21.86,-0.84,-32,26],[19.34,-0.84,-33,26],[16.74,-1.86,-34,26],[14.32,0.37,-35,26],[13.86,3.16,-36,26],[13.76,5.77,-37,26],[13.58,8.93,-39,26],[14.14,11.35,-42,26],[16.18,12.65,-45,26],[18.97,12.83,-48,28],[22.13,12.65,-52,34]],
    canyons: [[0.06, 0.1], [0.27, 0.33], [0.6, 0.66], [0.9, 0.96]],
    ramps: [{ at: 0.38, len: 36, h: 2.6, gap: 44 }, { at: 0.97, len: 36, h: 2.6, gap: 48 }],
    shortcuts: [],
    obstacles: [[0.12, 0.2, 6], [0.44, 0.52, 6], [0.76, 0.84, 5]],
    arches: 8,
    hazards: [[0.08, 0.94, 10]],
    alts: [
      { kind: 'gorge', hw: 13, pts: [[6.54,11.613,0],[5.59,11.68,30],[4.41,11.21,30.5],[4,10.05,31],[4.44,8.84,31.5],[5.02,7.68,31.5],[5.41,6.46,32],[5.46,5.17,32.5],[5.41,3.89,33],[5.586,2.991,0]] },
      { kind: 'deck', hw: 13, pts: [[22.725,-1.636,0],[22.58,-0.71,-11.5],[22.2,0.38,-13.5],[21.51,1.29,-10],[20.48,1.79,2],[19.34,1.97,13.5],[18.19,2.05,25],[17.6,2.11,25],[17.05,2.21,25.5],[16.49,2.37,26.5],[15.97,2.62,24.5],[15.14,3.41,12.5],[14.62,4.43,1],[14.23,5.52,-10.5],[13.788,6.378,0]] },
    ],
  },
  {
    // 2026-12-11 – redrawn as a crown (it lay like the Boonta-Kessel, a lying eight): the base along the river with the grid in its
    // middle (west half: the swamp, east half: the gravel bank – the two longest open segments), the west side north with the cave and
    // a jump, three spikes with a loop on each tip – west and east: up and over the own road (viaducts in the tree tops), middle: down
    // the river spiral and under the own road – two valleys between them and the east side down to the second jump. Nebenstrecken:
    // the gantry ('deck') straight across the first valley and over the road that climbs out of it, the gallery ('mine') through the
    // hill in the second valley. No control point may come within 135 m of a point two segments away on the base: the builder then
    // takes the segments beside it for crossing spans and the swamp moves into a valley.
    id: 'canopy', name: 'Kronendach-Ring', planet: 'Dschungelmond', theme: 'jungle', type: 'circuit', difficulty: 3, setPieces: { arch: [0.07], boulder: [0.835] },
    desc: 'Eine Krone im Blätterdach: am Fluss entlang durch Sumpf und Kiesbank, drei Zacken hinauf in die Wipfel und auf jeder Spitze eine Schleife über oder unter der eigenen Bahn.',
    pts: [[11.16,0,-9.3,36],[9.95,0,-9.3,34],[8.74,0,-8.3,32],[4.65,0,-8.3,30],[3.26,0,-7.9,28],[1.86,0,-9.7,26],[0.54,-0.54,-13,26],[0,-1.86,-16.9,26],[0,-3.81,-23,26],[0,-5.77,-26.8,26],[0,-7.72,-6.6,26],[0,-9.67,-6.4,26],[0,-11.62,-6.4,26],[0,-14.96,9.6,26],[-0.24,-15.69,17.5,26],[-0.86,-16.12,24.2,26],[-1.62,-16.1,30,26],[-2.22,-15.63,35.1,26],[-2.42,-14.9,39.4,26],[-2.14,-14.19,43,26],[0,-11.62,29.8,26],[1.19,-9.84,29.3,26],[2.48,-8.14,26.5,26],[3.92,-6.56,18.1,26],[5.46,-5.07,7.2,26],[6.76,-4.58,0.5,26],[7.83,-5.45,-2.6,26],[8.88,-7.49,-3.1,26],[9.8,-9.58,6.4,26],[10.54,-11.74,25.2,26],[11.16,-13.95,26.9,26],[12.42,-17.16,45.5,26],[12.46,-18.02,39.6,26],[11.97,-18.73,33.2,26],[11.16,-19,26,26],[10.35,-18.73,18.5,26],[9.86,-18.02,10.9,26],[9.9,-17.16,3.5,26],[11.16,-13.95,-4.2,26],[11.78,-11.74,-3.9,26],[12.52,-9.58,-8.5,26],[13.44,-7.49,-16.7,26],[14.49,-5.45,-25.3,26],[15.56,-4.58,-28.7,26],[16.86,-5.07,-27.4,26],[18.4,-6.56,-19.6,26],[19.84,-8.14,-6.2,26],[21.13,-9.84,-2.4,26],[22.32,-11.62,-4.3,26],[24.46,-14.19,10.9,26],[24.74,-14.9,13.9,26],[24.54,-15.63,17,26],[23.94,-16.1,19.9,26],[23.18,-16.12,23.3,26],[22.56,-15.69,27,26],[22.32,-14.96,30.9,26],[22.32,-11.62,27.3,26],[22.32,-9.67,25.7,26],[22.32,-7.72,4.2,26],[22.32,-5.77,-4.8,26],[22.32,-3.81,-6.3,26],[22.32,-1.86,-28,26],[21.78,-0.54,-25.9,26],[20.46,-0,-20.7,26],[19.07,0,-12.7,28],[17.67,0,-4.4,30],[14.69,0,8.4,30],[13.58,0,9.1,32],[12.37,0,-2.2,34]],
    canyons: [[0.112, 0.16], [0.635, 0.66], [0.815, 0.85]],
    ramps: [{ at: 0.172, len: 36, h: 2.6, gap: 44 }, { at: 0.875, len: 36, h: 2.6, gap: 44 }],
    shortcuts: [],
    obstacles: [[0.075, 0.105, 5], [0.47, 0.53, 6], [0.93, 0.965, 5]],
    arches: 8,
    alts: [
      { kind: 'deck', hw: 13, pts: [[1.825,-8.97,0],[2.73,-8.73,30.5],[3.91,-8.55,33],[5.08,-8.3,37],[6.2,-7.89,41],[7.31,-7.43,45],[8.47,-7.18,53],[8.99,-7.28,53.5],[9.54,-7.65,54],[10.15,-8.67,42.5],[10.47,-9.82,31],[10.221,-10.75,0]] },
      { kind: 'mine', hw: 13, pts: [[11.854,-11.502,0],[12.62,-10.94,-7],[13.31,-9.9,-8.5],[13.83,-8.75,-11],[14.37,-7.62,-13],[15.24,-6.75,-14],[16.45,-6.86,-14],[17.54,-7.5,-12],[18.58,-8.2,-10.5],[19.69,-8.79,-9.5],[20.574,-9.076,0]] },
    ],
  },
  {
    // Horseshoe round a bay (2026-12-08, the sprint of Aquilaris): left leg north with a cliff road swung west round a reef islet (jump),
    // the bay as half a circle with a sea flat on its first third (widths set by hand – no segment reaches 330 m, so the builder adds no
    // meander anywhere), the one sea tube of the main road, right leg south with a curl east of the road (under itself first, back over
    // a viaduct), a second sea flat on a soft swerve and the finish jump. Nebenstrecken: the reef channel ('gorge') straight through the
    // islet and the sea tube ('tube') under the bay. No shortcut. Swing bridge, rotor and lock gate stand behind the second merge.
    id: 'reef', name: 'Hufeisenriff-Sprint', planet: 'Aquilaris', theme: 'aquilaris', type: 'sprint', difficulty: 4, setPieces: { bridge: [0.49], rotor: [0.69], gate: [0.815] },
    desc: 'Ein Hufeisen um die Perlbucht: Klippenstraße um die Riffinsel, Meeresfläche im Buchtbogen, Seeröhre, Korkenzieher-Schleife über das eigene Viadukt und Zielsprung – dazu der Riffkanal durch die Insel und die Seeröhre unter der Bucht als Nebenstrecken.',
    pts: [[0,19,1.5,36],[0,16.8,6.7,32],[0,14.6,17.6,28],[0,12.5,12.1,26],[-1,10.7,9.6,26],[-2.8,9.4,10.4,26],[-4.2,7.6,12.2,26],[-4.6,5.6,9.4,26],[-4.2,3.6,5.5,26],[-2.8,1.8,4.3,26],[-1,0.5,-20,26],[0,-1.4,-16.9,26],[0,-3.5,-7.8,26],[0,-5.6,-0.3,26],[0,-7.8,1.8,26],[0.39,-10.02,-3.2,32],[1.52,-11.98,-6.5,44],[3.25,-13.43,-1.5,44],[5.37,-14.2,-1.5,44],[7.63,-14.2,11.8,32],[9.75,-13.43,8,26],[11.48,-11.98,-1.1,26],[12.61,-10.02,-14.6,26],[13,-7.8,-21.7,26],[13,-5.7,-20,26],[13,-3.5,-15.9,26],[13.05,-1.4,-15,26],[14,1,-11.6,26],[14.64,2.1,-10.8,26],[16.54,3.2,-8.1,26],[18.45,2.1,9,26],[18.45,-0.1,26,26],[16.54,-1.2,34.9,26],[14.64,-0.1,15.8,26],[14,1,16.7,26],[13,2.73,13.3,26],[12.55,4.8,-1.3,26],[12.5,7,-10.5,26],[13.4,9,-16,32],[14.2,11.1,-6.5,44],[14.2,13.3,-6.5,44],[13.4,15.4,-11.5,44],[12.6,17.4,-9,30],[12.5,19.6,-7.5,34],[12.5,21.8,-7.5,36]],
    canyons: [[0.152, 0.186], [0.482, 0.505], [0.775, 0.838]],
    ramps: [{ at: 0.159, len: 36, h: 2.6, gap: 44 }, { at: 0.965, len: 36, h: 2.6, gap: 48 }],
    shortcuts: [],
    obstacles: [[0.025, 0.065, 5], [0.66, 0.73, 6], [0.89, 0.925, 5]],
    arches: 8,
    alts: [
      { kind: 'gorge', hw: 13, pts: [[-0.47,11.419,0],[-0.48,10.48,6],[-0.44,9.24,6],[-0.3,8.01,6],[-0.11,6.79,6],[0.09,5.57,5.5],[0.29,4.35,5.5],[0.47,3.12,5.5],[0.63,1.9,5.5],[0.74,0.66,5.5],[0.75,-0.57,5.5],[0.55,-1.79,5.5],[0.053,-2.57,0]] },
      { kind: 'tube', hw: 13, pts: [[0,-4.721,0],[0.56,-5.46,0],[1.46,-6.3,-0.5],[2.17,-7.29,-0.5],[2.68,-8.41,-1],[3.21,-9.51,-1],[4,-10.44,-1],[5.07,-11.03,-1.5],[6.24,-11.39,-1.5],[7.41,-11.78,-2],[8.5,-12.33,-2],[9.63,-12.79,-2.5],[10.571,-12.865,0]] },
    ],
  },
  {
    // 2026-12-11 – new: the circuit of the Kristallschluchten. The six-sided cross-section of a rock crystal, driven counter-clockwise:
    // the grid on the canyon floor (south-east side), the east helix (420° to the left – 210° on a wide circle, 210° on a tight one
    // inside it – up 46 m and over the own road), the plateau with jump 1, the top side with jump 2 and the crystal field, the mirror
    // lake before the west helix (down again, under the own road), the canyon with the crystal cave on the bottom side. Nebenstrecken:
    // the gallery ('mine') under the plateau and the side canyon ('gorge') in the south each cut two 120° corners of the hexagon.
    // The two lake points are set by hand (the levelling leaves them alone): the basin lies level with the road before and behind it.
    id: 'prism', name: 'Prismen-Ring', planet: 'Kristallschluchten', theme: 'crystal', type: 'circuit', difficulty: 4, setPieces: { gate: [0.06], arch: [0.405], rotor: [0.555] },
    desc: 'Der Querschnitt eines Bergkristalls: unten durch die Schlucht, oben über die Hochebene – und an zwei Ecken windet sich die Bahn in einer Wendel über sich selbst.',
    pts: [[10,5.72,-12.8,32],[11.19,3.65,-7.7,26],[12.35,1.64,-0.8,26],[13.52,-0.37,2.3,26],[13.8,-1.42,2.6,26],[13.52,-2.46,-1.2,26],[12.75,-3.23,-8.8,26],[11.71,-3.51,-7.6,26],[10.66,-3.23,-6.3,26],[9.9,-2.46,-9,26],[9.62,-1.42,-24.2,26],[9.86,-0.66,-20.7,26],[10.49,-0.17,-15.6,26],[11.29,-0.13,-8.9,26],[11.96,-0.56,-1,26],[12.27,-1.3,13.1,26],[12.1,-2.08,25.5,26],[11.1,-3.81,25.9,26],[10.1,-5.53,26.2,26],[9.11,-7.26,32.1,26],[8.11,-8.99,34.8,26],[7.12,-10.71,38.3,26],[6.76,-11.14,39.5,26],[6.27,-11.42,37.6,26],[5.72,-11.52,30.6,26],[3.54,-11.52,27.2,26],[2.46,-11.52,31,26],[1.37,-11.52,32.3,26],[-1.37,-11.52,12.2,26],[-2.46,-11.52,7.3,26],[-3.54,-11.52,5.2,26],[-5.72,-11.52,9.8,26],[-6.27,-11.42,12.5,26],[-6.76,-11.14,15.4,26],[-7.12,-10.71,18.5,26],[-8.2,-8.83,28.7,26],[-9.29,-6.94,33.3,26],[-10.38,-5.06,34.5,26],[-11.72,-2.73,34.2,26],[-12.62,-1.18,39.5,26],[-13.52,0.37,40.6,26],[-13.8,1.42,37.5,26],[-13.52,2.46,29.3,26],[-12.75,3.23,21.5,26],[-11.71,3.51,20.2,26],[-10.66,3.23,18.9,26],[-9.9,2.46,15.4,26],[-9.62,1.42,-3.6,26],[-9.86,0.66,-10.5,26],[-10.49,0.17,-14.5,26],[-11.29,0.13,-16.9,26],[-11.96,0.56,-18.2,26],[-12.27,1.3,-16,26],[-12.1,2.08,-13.3,26],[-11.1,3.81,-12.9,26],[-10.1,5.53,-8.1,26],[-9.11,7.26,-6.1,26],[-8.11,8.99,-5.2,26],[-7.12,10.71,-1.8,26],[-6.76,11.14,-1,26],[-6.27,11.42,-0.3,26],[-5.72,11.52,0.3,26],[-3.81,11.52,-0.5,26],[-1.91,11.52,-8.2,26],[0,11.52,-20.8,26],[1.91,11.52,-32.2,26],[3.81,11.52,-36.5,26],[5.72,11.52,-31.9,26],[6.27,11.42,-29,26],[6.76,11.14,-25.8,26],[7.12,10.71,-22.4,26],[8.1,9.01,-12.4,26],[9.05,7.37,-7.3,26]],
    canyons: [[0.84, 0.895]],
    ramps: [{ at: 0.229, len: 36, h: 2.6, gap: 44 }, { at: 0.3165, len: 36, h: 2.6, gap: 44 }],
    shortcuts: [],
    obstacles: [[0.35, 0.385, 6], [0.722, 0.742, 4], [0.895, 0.92, 4]],
    arches: 8,
    alts: [
      { kind: 'mine', hw: 13, pts: [[8.487,-8.338,0],[7.64,-8.71,31],[6.33,-9.02,30.5],[5.13,-9.59,29.5],[3.99,-10.3,28],[2.7,-10.5,27],[1.53,-9.85,25.5],[0.41,-9.13,25],[-0.9,-9.07,25],[-2.13,-9.61,25.5],[-3.42,-9.91,26.5],[-4.63,-9.37,28],[-5.67,-8.53,29.5],[-6.86,-7.92,30],[-8.17,-7.63,30.5],[-9.075,-7.313,0]] },
      { kind: 'gorge', hw: 13, pts: [[-8.646,8.064,0],[-7.72,8.39,-16.5],[-6.61,8.83,-16.5],[-5.46,9.18,-16.5],[-4.29,9.45,-16.5],[-3.12,9.68,-16.5],[-1.93,9.86,-16.5],[-0.74,9.98,-16.5],[0.45,10.06,-16.5],[1.65,10.09,-16.5],[2.84,10.06,-16],[4.04,9.95,-16],[5.22,9.76,-16],[6.38,9.46,-16],[7.48,9,-16],[8.324,8.624,0]] },
    ],
  },
  // Mon Gazza: outer benches spiral inward; a radial return climbs across two earlier traverses.
  {
    id: 'auger', name: 'Kesselspirale', planet: 'Mon Gazza', theme: 'gazza', type: 'circuit', difficulty: 4,
    desc: 'Vom Rand der Erzgrube in die Tiefe. Unterquere die Ausfahrt, bevor es über zwei Förderbrücken zurück zum Schmelzwerk geht.',
    pts: [
      [-3.548,12.418,44,32], [-1.508,12.418,44,26], [0.532,12.418,44,26], [2.661,12.418,44,26], [4.435,12.365,43,26],
      [5.925,11.921,38,26], [7.202,10.804,32,26], [7.85,9.393,27,26], [8.267,7.903,23,26], [9.296,6.83,21,26],
      [11.043,6.138,21,26], [12.826,5.278,21,26], [13.678,3.787,21,26], [13.748,2.084,21,26], [12.861,0.488,19,26],
      [11.229,-0.532,14,26], [9.189,-1.659,11,26], [8.302,-3.104,12,26], [7.912,-4.914,19,26], [7.238,-6.857,24,26],
      [6.174,-8.489,29,26], [4.683,-9.562,30,26], [2.803,-10.014,30,26], [0.807,-10.041,30,26], [-1.313,-10.041,30,26],
      [-3.397,-10.041,30,26], [-5.384,-10.041,30,26], [-7.211,-9.588,26,26], [-8.79,-8.453,18,26], [-9.349,-6.901,11,26],
      [-9.491,-5.278,9,26], [-10.334,-3.912,8,26], [-11.637,-2.696,4,26], [-12.844,-1.552,-1,26], [-13.305,0.195,-7,26],
      [-13.225,1.996,-11,26], [-12.551,3.752,-16,26], [-11.008,5.038,-18,26], [-9.216,5.668,-18,26], [-7.167,5.836,-18,26],
      [-5.145,5.836,-18,26], [-3.104,5.836,-18,26], [-1.011,5.836,-18,26], [0.958,5.854,-18,26], [2.927,5.561,-18,26],
      [4.408,4.559,-20,26], [5.278,2.98,-25,26], [5.393,1.304,-31,26], [4.754,-0.231,-34,26], [4.346,-1.916,-39,26],
      [3.69,-3.752,-43,26], [2.297,-5.118,-43,26], [0.497,-5.774,-43,26], [-1.526,-5.996,-43,26], [-3.22,-5.606,-44,26],
      [-4.781,-4.781,-48,26], [-6.147,-3.513,-50,26], [-7.007,-1.88,-51,26], [-7.211,-0.346,-51,26], [-6.582,0.985,-51,26],
      [-5.242,1.747,-51,26], [-3.397,1.792,-51,26], [-1.597,1.792,-51,26], [0.053,1.668,-46,26], [1.224,0.852,-39,26],
      [1.543,-0.506,-25,26], [0.772,-1.756,-11,26], [-0.559,-2.209,1,26], [-1.872,-2.12,9,26], [-2.98,-0.958,13,26],
      [-3.167,0.594,16,26], [-3.175,2.448,19,26], [-3.175,4.329,22,26], [-3.184,6.174,23,26], [-3.823,7.939,24,26],
      [-5.437,8.808,24,26], [-7.504,8.923,24,26], [-9.243,8.852,25,26], [-11.212,8.604,33,26], [-13.207,8.48,39,26],
      [-14.689,9.101,44,26], [-15.132,10.511,44,26], [-14.511,11.779,44,26], [-12.853,12.409,44,26], [-10.759,12.418,44,26],
      [-8.923,12.418,44,26], [-7.096,12.418,44,26], [-5.322,12.418,44,26],
    ],
    canyons: [[0.09, 0.19], [0.331, 0.448], [0.526, 0.692], [0.79, 0.82]],
    ramps: [
      { at: 0.037, len: 48, h: 3.38, gap: 86, lift: true },
      { at: 0.278, len: 48, h: 3.38, gap: 94, lift: true },
      { at: 0.473, len: 48, h: 3.38, gap: 84, lift: true },
      { at: 0.915, len: 48, h: 3.38, gap: 96, lift: true },
    ],
    shortcuts: [], obstacles: [[0.05, 0.078, 5], [0.225, 0.247, 5], [0.521, 0.544, 5], [0.687, 0.776, 8], [0.854, 0.906, 7]], arches: 4,
    setPieces: { gate: [0.068, 0.864], rotor: [0.71], arch: [0.54], boulder: [0.727] },
    alts: [
      { kind: 'mine', hw: 13, pts: [[6.728,11.328,0], [6.78,10.39,59.5], [6.56,9.17,54], [6.28,7.96,46], [6.47,6.74,37.5], [7.11,5.67,28], [7.86,4.67,20], [8.4,3.56,14], [8.32,2.33,10], [7.73,1.23,8.5], [7.03,0.2,9], [6.47,-0.91,10.5], [6.45,-2.14,11.5], [6.95,-3.28,11.5], [7.5,-4.39,9.5], [7.817,-5.251,0]] },
      { kind: 'deck', hw: 13, pts: [[-6.22,-9.905,0], [-7.11,-10.16,27], [-8.36,-9.75,41], [-9.21,-8.71,54.5], [-9.48,-8.17,54.5], [-9.74,-7.48,54], [-10.06,-6.17,51], [-10.25,-4.83,61], [-10.3,-4.24,62], [-10.33,-3.49,62], [-10.31,-2.14,55], [-10.2,-0.8,41], [-9.99,0.53,27], [-9.68,1.84,13], [-9.23,3.11,-1], [-8.59,4.3,-13.5], [-7.69,5.29,-19], [-6.954,5.843,0]] },
    ],
  },
  // Mon Gazza: downhill ore run: a breaking zigzag across the ledges, ending on the dismantling quay.
  {
    id: 'slag', name: 'Schrottfall-Sprint', planet: 'Mon Gazza', theme: 'gazza', type: 'sprint', difficulty: 5,
    desc: 'Vom Hochofen über drei Abbaustufen bis zum Schiffsfriedhof. Zwei Kehren kreuzen die eigene Spur.',
    pts: [
      [14.624,-19.194,114,34], [12.504,-19.194,114,26], [10.374,-19.194,114,26], [8.263,-19.194,114,26], [6.133,-19.194,114,26],
      [4.479,-18.518,110,26], [3.318,-17.074,105,26], [2.76,-15.355,101,26], [1.426,-13.984,98,26], [-0.347,-13.271,96,26],
      [-2.349,-13.344,96,26], [-3.747,-14.313,96,26], [-4.689,-16.041,96,26], [-6.16,-17.11,96,26], [-8.226,-17.265,96,26],
      [-10.173,-16.717,90,26], [-11.654,-15.355,83,26], [-12.385,-13.445,73,26], [-12.366,-11.48,65,26], [-11.471,-10.081,58,26],
      [-9.953,-9.487,56,26], [-7.998,-9.496,56,26], [-6.124,-9.496,56,26], [-4.003,-9.496,56,26], [-2.139,-9.496,56,26],
      [-0.174,-9.496,56,26], [1.727,-9.35,53,26], [3.428,-8.582,58,26], [5.228,-7.065,64,26], [6.736,-5.85,66,26],
      [8.391,-5.585,66,26], [9.88,-6.325,62,26], [10.365,-7.742,54,26], [9.752,-9.213,41,26], [8.226,-9.679,26,26],
      [6.709,-8.921,14,26], [6.005,-7.422,9,26], [5.987,-5.338,8,26], [5.987,-3.373,4,26], [6.956,-1.919,1,26],
      [8.473,-1.188,1,26], [10.465,-0.996,1,26], [12.037,-0.128,0,26], [12.531,1.508,-4,26], [11.416,2.852,-10,26],
      [9.387,2.961,-17,26], [7.504,2.413,-19,26], [5.566,2.075,-19,26], [3.683,2.203,-19,26], [1.919,2.87,-19,26],
      [0.53,4.204,-21,26], [-0.256,5.859,-23,26], [-1.27,7.55,-25,26], [-2.843,8.528,-25,26], [-4.862,8.61,-25,26],
      [-6.919,8.61,-25,26], [-8.893,8.61,-25,26], [-10.931,8.61,-25,26], [-12.485,7.806,-28,26], [-13.107,6.233,-34,26],
      [-12.951,4.314,-41,26], [-11.864,2.97,-52,26], [-10.136,2.916,-63,26], [-9.085,4.159,-72,26], [-8.829,6.142,-81,26],
      [-8.829,7.943,-87,26], [-8.829,10.017,-94,26], [-8.235,11.864,-97,26], [-6.508,12.65,-98,26], [-4.533,13.006,-97,26],
      [-2.925,14.204,-97,26], [-1.462,15.511,-97,26], [0.494,16.032,-97,26], [2.477,16.032,-97,26], [4.671,16.032,-97,26],
      [6.828,16.032,-97,26], [9.012,16.032,-97,26], [11.151,16.032,-97,26],
    ],
    canyons: [[0.089, 0.24], [0.36, 0.42], [0.52, 0.67], [0.81, 0.913]],
    ramps: [
      { at: 0.025, len: 48, h: 3.38, gap: 94, lift: true },
      { at: 0.3, len: 48, h: 3.38, gap: 98, lift: true },
      { at: 0.685, len: 48, h: 3.38, gap: 82, lift: true },
      { at: 0.951, len: 48, h: 3.38, gap: 106, lift: true },
    ],
    shortcuts: [], obstacles: [[0.23, 0.267, 6], [0.354, 0.407, 7], [0.487, 0.498, 3], [0.748, 0.792, 6], [0.865, 0.919, 7]], arches: 4,
    setPieces: { rotor: [0.395], gate: [0.47, 0.856], boulder: [0.368], arch: [0.898] },
    alts: [
      { kind: 'mine', hw: 13, pts: [[4.195,-18.272,0], [3.28,-18.06,108], [2.04,-18.02,107.5], [0.8,-18.08,105.5], [-0.43,-18.15,102.5], [-1.67,-18.22,99.5], [-2.91,-18.28,97.5], [-4.15,-18.32,96.5], [-5.39,-18.32,97.5], [-6.62,-18.28,100.5], [-7.86,-18.16,105], [-9.08,-17.95,110], [-10.25,-17.57,115], [-11.29,-16.9,119], [-11.91,-15.85,121.5], [-11.908,-14.917,0]] },
      { kind: 'gorge', hw: 13, pts: [[7.92,-1.37,0], [8.51,-0.64,-1], [8.91,0.49,-3.5], [8.19,1.4,-7], [6.97,1.5,-11.5], [5.75,1.32,-16], [4.55,1.06,-20], [3.34,0.81,-22.5], [2.12,0.65,-24.5], [0.89,0.72,-25], [-0.18,1.28,-24.5], [-0.77,2.35,-23], [-0.96,3.57,-22.5], [-0.96,4.8,-22], [-0.92,6.03,-22.5], [-0.82,6.94,0]] },
    ],
  },
];

export const DIFFICULTIES = [
  { id: 'easy', name: 'Leicht', speed: 0.8, skill: 0.55 },
  { id: 'normal', name: 'Normal', speed: 0.9, skill: 0.75 },
  { id: 'hard', name: 'Schwer', speed: 0.98, skill: 0.9 },
  { id: 'insane', name: 'Wahnsinn', speed: 1.05, skill: 1.0 },
];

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
export type EngineStyle = 'turbine' | 'long' | 'split' | 'heavy' | 'needle' | 'quad' | 'ring' | 'blade' | 'rotor' | 'hoop' | 'slab' | 'cage' | 'sunburst' | 'talon'
  | 'compressor' | 'scythe' | 'stack' | 'cryofan' | 'triad' | 'gyre' | 'vortex' | 'carapace' | 'induction' | 'axial';

export interface PodDef {
  id: string;
  name: string;
  pilotId: string;
  desc: string;
  stats: Record<StatKey, number>; // 0..1
  colors: [string, string, string]; // primary, secondary, glow
  binder?: string; // factory discharge colour, overridden by a custom glow
}

export function binderTint(pod: PodDef, glow: string) {
  return glow === pod.colors[2] ? pod.binder ?? glow : glow;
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
  { id: 'ney', name: 'Neya Sorn', species: 'Mensch', head: 'aero', skin: '#a56848', skill: 0.92, aggression: 0.57, color: '#ffad29' },
  { id: 'ril', name: 'Ril Vey', species: 'Nerai', head: 'veil', skin: '#79b4c6', skill: 0.85, aggression: 0.75, color: '#d77dff' },
  { id: 'sen', name: 'Sena Ryde', species: 'Mensch', head: 'aero', skin: '#ad7159', skill: 0.89, aggression: 0.51, color: '#ff7132' },
  { id: 'oru', name: 'Oru Nahl', species: 'Ithari', head: 'crest', skin: '#7ad6c2', skill: 0.94, aggression: 0.31, color: '#34ebbe' },
  { id: 'dag', name: 'Dagan Vosch', species: 'Brakkan', head: 'horn', skin: '#af8b6c', skill: 0.77, aggression: 0.88, color: '#ff6043' },
  { id: 'iri', name: 'Iri Kaan', species: 'Synth', head: 'optic', skin: '#809bb2', skill: 0.87, aggression: 0.42, color: '#ff6b26' },
  { id: 'zen', name: 'Zenn Vael', species: 'Veyr', head: 'veil', skin: '#9379ad', skill: 0.92, aggression: 0.68, color: '#bf8afb' },
  { id: 'tal', name: 'Tala Ruun', species: 'Pelagi', head: 'crest', skin: '#61bfc8', skill: 0.89, aggression: 0.32, color: '#43dfb2' },
  { id: 'ryn', name: 'Ryn Korda', species: 'Mensch', head: 'aero', skin: '#aa7253', skill: 0.89, aggression: 0.58, color: '#ff551b' },
  { id: 'siv', name: 'Siva Rekk', species: 'Brakkan', head: 'horn', skin: '#806656', skill: 0.79, aggression: 0.83, color: '#eab033' },
  { id: 'eko', name: 'Eko Saan', species: 'Synth', head: 'optic', skin: '#8d9cb0', skill: 0.91, aggression: 0.44, color: '#35ecce' },
  { id: 'yra', name: 'Yara Venn', species: 'Mensch', head: 'aero', skin: '#905d4a', skill: 0.87, aggression: 0.61, color: '#ff641d' },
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
    id: 'bomquad', name: 'Quadra Lumber', pilotId: 'bom', desc: 'Vier frei schwebende Turbinen. Gekreuzte Energiebrücken halten den Verbund ohne starres Gerüst.',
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
  {
    id: 'kestrel', name: 'Kestrel VX-9', pilotId: 'ney', desc: 'Zweistufige Verdichter und offene Turbinen. Schnell auf langen Geraden.',
    stats: { topSpeed: 0.91, accel: 0.82, turn: 0.64, traction: 0.67, airbrake: 0.71, cooling: 0.57, repair: 0.58 },
    colors: ['#ffac14', '#262b32', '#55caff'],
  },
  {
    id: 'vanta', name: 'Vanta Rift', pilotId: 'ril', desc: 'Geteilte Plasmaklauen und Doppelbogen. Agil in engen Schluchten.',
    stats: { topSpeed: 0.66, accel: 0.83, turn: 0.94, traction: 0.78, airbrake: 0.84, cooling: 0.6, repair: 0.49 },
    colors: ['#e5e3d9', '#a81835', '#cd6aff'],
  },
  {
    id: 'codex', name: 'CODEX-01', pilotId: 'sen', desc: 'Zwei offene Verdichter, kurzer Schubaufbau und viel Zug aus der Kurve.',
    stats: { topSpeed: 0.84, accel: 0.89, turn: 0.72, traction: 0.73, airbrake: 0.66, cooling: 0.68, repair: 0.5 },
    colors: ['#ff5615', '#fff1d5', '#4cabff'],
  },
  {
    id: 'vesper', name: 'Vesper K-6', pilotId: 'oru', desc: 'Sichelflügel und zwei schlanke Feldspulen. Wechselt flink die Linie, verträgt wenig Hitze.',
    stats: { topSpeed: 0.73, accel: 0.77, turn: 0.97, traction: 0.81, airbrake: 0.88, cooling: 0.46, repair: 0.56 },
    colors: ['#00888e', '#efd68a', '#55ffb9'],
  },
  {
    id: 'bastion', name: 'Bastion R-4', pilotId: 'dag', desc: 'Gepanzerte Doppelschächte aus einer Erzfähre. Hält lange Boosts und harte Kontakte aus.',
    stats: { topSpeed: 0.8, accel: 0.56, turn: 0.52, traction: 0.88, airbrake: 0.58, cooling: 0.86, repair: 0.83 },
    colors: ['#e4dfcb', '#b12424', '#ff6620'],
  },
  {
    id: 'gpt01', name: 'GPT-01', pilotId: 'iri', desc: 'Zwei Kryoturbinen aus Ando Prime. Die Kupferkühler halten den Schub auch auf langen Geraden.',
    stats: { topSpeed: 0.86, accel: 0.76, turn: 0.62, traction: 0.75, airbrake: 0.65, cooling: 0.92, repair: 0.48 },
    colors: ['#ff580c', '#fff6e5', '#38ceff'],
  },
  {
    id: 'silex', name: 'Silex V3', pilotId: 'zen', desc: 'Drei offene Induktionsschienen je Turbine. Enormer Topspeed, aber wenig Reserve beim Bremsen.',
    stats: { topSpeed: 0.96, accel: 0.81, turn: 0.57, traction: 0.6, airbrake: 0.47, cooling: 0.63, repair: 0.53 },
    colors: ['#6823ac', '#ebc77d', '#deff52'],
  },
  {
    id: 'nautil', name: 'Nautil IX', pilotId: 'tal', desc: 'Offene Kolbenbänke, Kupferleitungen und tiefe Leitkiele. Ein wendiger Küstenrenner mit kräftigen Luftbremsen.',
    stats: { topSpeed: 0.68, accel: 0.84, turn: 0.82, traction: 0.94, airbrake: 0.96, cooling: 0.49, repair: 0.54 },
    colors: ['#008b83', '#ffdf94', '#ff505d'],
  },
  {
    id: 'vortex', name: 'VORTEX-09', pilotId: 'ryn', desc: 'Zwei 28-Blatt-Verdichter aus Oovo IV. Zieht schnell aus der Kurve, die offenen Zuleitungen vertragen aber keine Rempler.',
    stats: { topSpeed: 0.85, accel: 0.93, turn: 0.73, traction: 0.7, airbrake: 0.66, cooling: 0.69, repair: 0.45 },
    colors: ['#eee7d5', '#fb4814', '#ff891b'], binder: '#9665ff',
  },
  {
    id: 'khepra', name: 'Khepra S6', pilotId: 'siv', desc: 'Überlappende Panzerschalen und geschmiedete Stoßhörner. Siva hält selbst im Gedränge die Spur, muss aber früher einlenken.',
    stats: { topSpeed: 0.71, accel: 0.62, turn: 0.56, traction: 0.96, airbrake: 0.79, cooling: 0.71, repair: 0.91 },
    colors: ['#244796', '#ffb523', '#45efff'],
  },
  {
    id: 'helix', name: 'Helix Q-7', pilotId: 'eko', desc: 'Die offenen Feldspulen kühlen im Fahrtwind. Auf langen Geraden kaum einzuholen, beim Bremsen braucht Eko Platz.',
    stats: { topSpeed: 0.97, accel: 0.74, turn: 0.67, traction: 0.59, airbrake: 0.53, cooling: 0.87, repair: 0.44 },
    colors: ['#10c8ab', '#f7f3dd', '#ff4399'],
  },
  {
    id: 'cinder', name: 'Cinder CX-32', pilotId: 'yra', desc: 'Zwei Axialturbinen mit je 32 Schaufeln. Yara bremst spät und startet schnell, muss aber die offenen Stellzylinder schützen.',
    stats: { topSpeed: 0.79, accel: 0.92, turn: 0.69, traction: 0.78, airbrake: 0.91, cooling: 0.62, repair: 0.48 },
    colors: ['#fb5419', '#ebeae3', '#ff741f'], binder: '#ad67ff',
  },
];

// ===================== THEMES =====================
export type TexKind = 'sand' | 'rock' | 'road' | 'snow' | 'ice' | 'jungle' | 'basalt' | 'metal' | 'crystal' | 'lavaRoad' | 'cityRoad' | 'mud' | 'oovoRoad' | 'oovoWall' | 'gravel' | 'cracked';
export type DecorKind = 'rocks' | 'spires' | 'mesas' | 'bare' | 'iceSpikes' | 'pines' | 'trees' | 'ferns' | 'lavaRocks' | 'crystals' | 'wrecks' | 'flyers' | 'pylons' | 'asteroids' | 'cells' | 'satellites' | 'antennas' | 'debris';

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
  desert: {
    id: 'desert', name: 'Tatooine', skyTop: '#3d7fd0', skyHorizon: '#f2d6a8', sunColor: '#fff1d0', sunElev: 28, sunAz: 40, clouds: 0.25,
    fogColor: '#e0ccaf', fogDensity: 0.00055, sunIntensity: 4.2, hemiSky: '#bcd5ff', hemiGround: '#a08a6e', exposure: 0.95,
    road: 'road', wall: 'rock', ground: 'sand',
    // (step 2K: dune sand 0.42/0.33/0.22, banded sandstone 0.38/0.25/0.16 as linear albedo – the rock used to be plain orange)
    palette: { road: ['#7d6a54', '#a38c70', '#c4af90'], wall: ['#705846', '#ad9073', '#d5bf9f'], ground: ['#8f7a5e', '#b39d7d', '#d2bf9f'] },
    decor: ['rocks', 'spires', 'mesas', 'wrecks', 'flyers'], ambient: 'dust', terrain: 'canyon', barrierColor: '#ffb040',
  },
  ice: {
    id: 'ice', name: 'Ando Prime', skyTop: '#5a7fa8', skyHorizon: '#dde8f2', sunColor: '#e8f2ff', sunElev: 14, sunAz: 120, clouds: 0.55,
    fogColor: '#c8d8e8', fogDensity: 0.0008, sunIntensity: 3.0, hemiSky: '#cfe2ff', hemiGround: '#8aa0b8', exposure: 1.0,
    road: 'ice', wall: 'snow', ground: 'snow',
    palette: { road: ['#6f93b4', '#9fc2de', '#d8ecff'], wall: ['#2e3136', '#5d6167', '#94999f'], ground: ['#a8bccf', '#dce7f2', '#ffffff'] },
    decor: ['iceSpikes', 'pines', 'rocks', 'pylons'], ambient: 'snow', terrain: 'mountains', barrierColor: '#5ad8ff',
  },
  lava: {
    id: 'lava', name: 'Mustafar', skyTop: '#1c1918', skyHorizon: '#7a5a44', sunColor: '#ffc48c', sunElev: 10, sunAz: 300, clouds: 0.7,
    fogColor: '#4a413b', fogDensity: 0.0009, sunIntensity: 2.4, hemiSky: '#b3a598', hemiGround: '#2e1c14', exposure: 1.15, // (2N: smoke and basalt; the melt brings the red, not the light)
    road: 'lavaRoad', wall: 'basalt', ground: 'basalt',
    palette: { road: ['#1a1918', '#33312f', '#524e4a'], wall: ['#131313', '#2a2928', '#474441'], ground: ['#0f0f0f', '#22201f', '#393634'] },
    decor: ['lavaRocks', 'wrecks'] /* (2NR: 'spires' were the same mushrooms of rock as in two other worlds) */, ambient: 'embers', terrain: 'lava', emissiveGround: '#ff4a10', barrierColor: '#ff6a1a',
  },
  jungle: {
    id: 'jungle', name: 'Baroonda', skyTop: '#4a8ab8', skyHorizon: '#d8eac8', sunColor: '#fff4c8', sunElev: 35, sunAz: 80, clouds: 0.6,
    fogColor: '#a4bba0', fogDensity: 0.00092, sunIntensity: 3.5, hemiSky: '#dbe8dc', hemiGround: '#424a2e', exposure: 0.95, // (2OC: moist air between the trees, light thrown back by leaves)
    road: 'mud', wall: 'rock', ground: 'jungle', // (step 2O: limestone, brown soil and clay. The green belongs to what grows on them)
    palette: { road: ['#3d2f1e', '#5a472d', '#78613f'], wall: ['#3a3a31', '#686657', '#9b9681'], ground: ['#231f15', '#443e29', '#665d3f'] },
    decor: ['trees', 'rocks', 'wrecks'], ambient: 'spores', terrain: 'jungle', barrierColor: '#ffc27d', // (the light of lanterns, it was poison green)
  },
  aquilaris: {
    id: 'aquilaris', name: 'Wasserwelt', skyTop: '#3b4a54', skyHorizon: '#93a2a8', sunColor: '#e6ecec', sunElev: 32, sunAz: 60, clouds: 0.8, // (Issue #71, 2PJ: too friendly and too bright. A closed ceiling of cloud, cold light, black sand, wet slate)
    fogColor: '#66767d', fogDensity: 0.0006, sunIntensity: 2.1, hemiSky: '#9fb1ba', hemiGround: '#35443f', exposure: 1.0,
    road: 'cityRoad', wall: 'rock', ground: 'sand', // (2P: cliffs of chalk instead of plates of steel, planks and shell lime instead of asphalt, `quayPan`)
    palette: { road: ['#2f3538', '#4a5256', '#6c757a'], wall: ['#30363a', '#515a5f', '#7d878b'], ground: ['#45474a', '#64676a', '#878a8b'] },
    decor: ['rocks', 'wrecks', 'flyers'], ambient: 'rain', terrain: 'ocean', barrierColor: '#a9dbe6',
  },
  oovo: {
    // Session 20: the sun stands higher (8° → 19°) and the fill light is a little stronger – the track now runs over a real moon surface
    id: 'oovo', name: 'Oovo IV', skyTop: '#02030a', skyHorizon: '#10141f', sunColor: '#f4efe6', sunElev: 19, sunAz: 200, clouds: 0.0,
    fogColor: '#0a0e18', fogDensity: 0.00004, sunIntensity: 4.9, hemiSky: '#aba095', hemiGround: '#5c564f', exposure: 1.05, // (2QC: the light of the great planet. Without it the road was black wherever the sun did not reach it)
    road: 'oovoRoad', wall: 'rock', ground: 'oovoWall', // (2Q: gorges and tunnels are cut from the rock of the moon, not lined with plates of the station)
    palette: { road: ['#37363a', '#4c4b4c', '#6b6968'], wall: ['#35373b', '#565960', '#84878d'], ground: ['#1b1a19', '#2a2826', '#403d3a'] },
    decor: ['asteroids', 'cells', 'satellites', 'antennas', 'debris'], ambient: 'sparkle', terrain: 'prison', barrierColor: '#ffcf9a', // (2Q: few warm lamps, no blue strips)
  },
  crystal: {
    id: 'crystal', name: 'Ilum', skyTop: '#44688f', skyHorizon: '#d3dfe9', sunColor: '#fff1df', sunElev: 10, sunAz: 200, clouds: 0.35,
    fogColor: '#b7c7d5', fogDensity: 0.0008, sunIntensity: 3.1, hemiSky: '#c6d9ec', hemiGround: '#8495a6', exposure: 1.0, // (2R: pale, far and still. It was violet from the sky down to the road)
    road: 'road', wall: 'snow', ground: 'snow',
    palette: { road: ['#8fa1af', '#b6c5cf', '#e0e9ef'], wall: ['#2a2d33', '#4f535b', '#82878f'], ground: ['#a6b8c8', '#d9e3ec', '#fcfdff'] },
    decor: ['rocks'], ambient: 'snow', terrain: 'mountains', barrierColor: '#9ccbe8',
  },
  malastare: {
    // 2026-11-23 (user: "Setting etwas düsterer"): about 30 % less light than before – sun 3.4 → 2.4, sky, fill lights and haze 15 %
    // lower in sRGB (= 30 % less light). The exposure stays: it must not make up for it. (Before: #4f6b5a, #e2cf96, #a8a880, #d8e8c0, #4a4a2a.)
    id: 'malastare', name: 'Malastare', skyTop: '#4c5850', skyHorizon: '#bcaa7e', sunColor: '#fff0c8', sunElev: 22, sunAz: 150, clouds: 0.55,
    fogColor: '#8d846a', fogDensity: 0.0008, sunIntensity: 2.4, hemiSky: '#bdb9a2', hemiGround: '#433c29', exposure: 1.0,
    road: 'cityRoad', wall: 'rock', ground: 'jungle', // Session 16: panelled metal race deck with light lines (methane refinery world)
    // (step 2M: oily rock 0.09 / 0.09 / 0.07, crusted ground 0.16 / 0.14 / 0.08, PLAN.WORLDS.md)
    palette: { road: ['#4a4436', '#665e4a', '#8a8064'], wall: ['#312f27', '#545146', '#7e7966'], ground: ['#514a36', '#726b4f', '#9e9172'] },
    decor: ['rocks', 'wrecks'] /* (2MR: no mushrooms of rock, no pylons) */, ambient: 'spores', terrain: 'jungle', barrierColor: '#f2bd4c', // (step 2M: sodium light, it was poison green and coloured every cave)
  },
  mesa: {
    id: 'mesa', name: 'Rote Tafelberge', skyTop: '#2a6ab0', skyHorizon: '#ffc890', sunColor: '#ffd8a0', sunElev: 12, sunAz: 135, clouds: 0.35,
    fogColor: '#d3ab8a', fogDensity: 0.0006, sunIntensity: 3.8, hemiSky: '#b0c8ff', hemiGround: '#8d6a55', exposure: 1.0,
    road: 'road', wall: 'rock', ground: 'sand',
    // (dark table rock 0.22/0.12/0.08 with veins of iron, sand a shade redder than in the basin)
    palette: { road: ['#6a5346', '#8f7362', '#b09480'], wall: ['#513a30', '#876a5a', '#b3937c'], ground: ['#7d6350', '#a2866e', '#c6aa8e'] },
    decor: ['mesas', 'spires', 'rocks', 'bare', 'flyers'], ambient: 'dust', terrain: 'canyon', barrierColor: '#ffa040',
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
export interface AltDef {
  /** the route keeps the height of the main road until the two have parted – for a fork on a steep stretch */ hug?: boolean; pts: [number, number, number][]; kind: 'deck' | 'mine' | 'gorge' | 'tube'; hw?: number }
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
  ramps: { at: number; len: number; h: number; gap: number }[];
  /** Abwürfe (2026-12-12): the road climbs gently by `h` metres (12–18) over `rise` metres (default 260), ends at an edge and goes
   *  on `h` metres lower – the pod flies off the edge and comes down about 130 m behind it. `at` = where the edge is (0 … 1 of the
   *  lap; the builder takes the straightest stretch near it, as for a ramp). */
  drops?: { at: number; h: number; rise?: number }[];
  /** the cave of THIS track's main road (default: the one of its world, `CAVES` in trackBuilder.ts): length in samples of 2 m,
   *  depth below the profile (m), number of chambers (from 5 on the cave gets two branch tubes); `at` = lap fraction near which the
   *  builder looks first (2026-12-12) */
  cave?: { len: number; depth: number; chambers: number; at?: number };
  /** the standard tunnels of THIS track (default: the count of its world, each 260–550 m): `n` tunnels in all; the first ones are
   *  as long as `long` says (metres each), the others 260–550 m (2026-12-12); `at` = for each long tunnel the lap fraction its
   *  middle belongs at – the builder looks there first (within 2 % of the lap, then 6 %), without it on the straightest walled
   *  stretch (2026-12-19) */
  /** 2QF (2027-01-01) – lap ranges of the main road that lie in halls of a station, with the kind of each (stationHalls.ts). The road is a built deck there: no dust, no border of rock. */
  halls?: [number, number, 'cells' | 'dock' | 'air' | 'works'][];
  tunnels?: { n: number; long?: number[]; at?: number[]; /** lap ranges in which no tunnel may stand: something else is built there (2QA: the cell courtyards) */ keep?: [number, number][] };
  /** 2026-12-12 – lap ranges without the rolling gradients (the hills the builder adds to every road): the road keeps the
   *  designer's height there. For a stretch between two places that are level anyway (a crossing and a ramp, 200 m apart): the
   *  hills come back half way between them and leave a hollow of a few metres with a crest at its end – on the Methan-Derby a pod
   *  took off there, at the fork of the Pumpstollen. */
  level?: [number, number][];
  /** 2026-12-12 – the surfaces of the two open flats of this track, the one of the longer flat first (ids of surfaces.ts; without the
   *  entry those of the theme, `THEME_SURFACES[theme].open`). On the Malastare-100-Sprint the swamp lies in the hairpin, the longer
   *  flat, and the methane lake behind the Weitsprung – the theme gives the longer flat to the lake. */
  open?: [string, string];
  /** 2026-12-19 – Aquilaris: ONE long sea tube of the main road where the designer wants it (the builder's own sea tubes are
   *  300–900 m long and stand where the road is lowest): `at` = the lap fraction its middle belongs at (looked for within 2 % of
   *  the lap, then 6 %), `len` = metres from portal to portal, `dome` = the roof height (m) of a glass dome in its middle – the
   *  whole tube lies as deep as the dome needs. Left out with a warning where it does not fit. The two short tubes come as before. */
  seaTube?: { at: number; len: number; dome?: number };
  shortcuts: number[]; // control point index hints
  /** Nebenstrecken: long alternative routes drawn by the designer (2026-12-05) */
  alts?: AltDef[];
  /** 2OC, 2026-12-30: stretches of the river beside the road that can be flown, with their coves (riverRun.ts) */
  streams?: StreamDef[];
  /** 2OD: stretches whose land beside the road can be flown (openLand.ts), found with tools/ci/seitenland.ts */
  free?: FreeDef[];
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
    desc: 'Große Acht durch die Flussschlucht: Viadukt über dem eigenen Tunnel, zwei Kehrschleifen und in der Mitte eine Gabelung mit vier Wegen – Hauptstrecke, Seitenschlucht und zwei Brücken aus Wrackrumpf.',
    pts: [[0,0,0,36],[5,0,2,32],[6.6,1.6,2,28],[7.6,4.4,-6,26],[9.2,6.4,-14,26],[11.2,8.6,-12,26],[12.8,11.2,-8,26],[15.6,12.6,-4,28],[19.2,12.6,-4,26],[20.7,13.7,2,24],[20.4,15.5,10,24],[18.6,15.9,18,24],[17.5,14.4,24,24],[18.0,12.6,28,24],[19.0,10.4,26,24],[20.6,8.2,22,26],[21.2,5.4,20,26],[19.6,2.6,18,26],[16.6,1.2,18,26],[13.4,1.8,18,26],[11.4,4.2,18,26],[9.2,6.4,18,26],[7.0,8.6,16,26],[5.0,10.8,10,28],[1.6,12.2,8,30],[-2.4,12.2,8,26],[-4.0,13.2,2,24],[-4.2,15.0,-6,24],[-2.6,15.9,-14,24],[-1.2,14.6,-20,24],[-1.6,12.2,-24,24],[-2.6,10.0,-20,24],[-4.0,8.0,-12,26],[-4.4,5.0,-4,26],[-3.0,2.0,2,28],[-1.4,0.4,0,32]],
    canyons: [[0.105, 0.2], [0.215, 0.275], [0.385, 0.432], [0.625, 0.715], [0.8, 0.885]],
    ramps: [{ at: 0.235, len: 40, h: 2.6, gap: 46 }, { at: 0.445, len: 30, h: 2, gap: 0 }, { at: 0.565, len: 36, h: 2.4, gap: 40 }],
    shortcuts: [2],
    obstacles: [[0.45, 0.53, 9], [0.66, 0.7, 5], [0.9, 0.97, 7]],
    arches: 0,
    alts: [
      // 2KT (2026-12-28): a fork of four ways – the main road and three others –, wide enough for two racers side by side and as fast within a few
      // seconds. Found and flown by tools/ci/gabeln.ts.
      { kind: 'gorge', hw: 17, pts: [[20.584,13.497,0],[21.64,14.06,7.7],[22.55,14.06,7.9],[23.62,13.87,8.3],[24.6,13.49,8.8],[25.25,12.94,9.4],[25.46,12.23,10.3],[25.24,11.4,11.3],[24.7,10.5,12.5],[24.03,9.58,13.9],[23.39,8.68,15.6],[22.87,7.86,17.3],[22.47,7.14,19.2],[22.16,6.55,21.2],[21.402,5.768,0]] },
      { kind: 'deck', hw: 17, pts: [[19.843,15.821,0],[18.97,15.37,39],[18.6,14.95,39.5],[18.37,14.38,39.9],[18.41,13.66,40],[18.79,12.82,39.7],[19.47,11.9,39.1],[20.26,10.91,38],[20.91,9.89,36.4],[21.21,8.85,45.9],[21.08,7.84,51.3],[20.58,6.86,46],[19.94,5.95,34.1],[19.44,5.14,23],[19.656,3.807,0]] },
      { kind: 'deck', hw: 17, pts: [[17.844,15.194,0],[16.9,14.69,50.9],[16.08,14.42,51.4],[15.03,14.09,51.8],[13.9,13.69,52.1],[12.89,13.18,52.2],[12.16,12.54,52],[11.81,11.78,51.7],[11.87,10.9,51],[12.29,9.92,50.1],[12.96,8.88,49],[13.73,7.83,47.5],[14.47,6.8,45.8],[15.05,5.84,43.9],[15.42,4.97,41.8],[15.57,4.2,39.4],[15.5,3.56,37],[15.25,3.03,34.4],[14.461,2.1,0]] },
    ],
  },
  {
    // 2026-12-05 – three crossings on two levels: the high north loop (+19 … +26 m) passes over the first leg (−12 … −8 m) at
    // (12.2, −1) and (7, −1.1), the glacier bridge (+18 m, west along z ≈ 5) over the return from the ice lake (−14 m) at (7, 5.1).
    // The powder field lies on the east lobe (seg 5→6), the ice lake on the south lobe (pts 19 … 21). The west hairpin (pts 31 … 40)
    // is there for the Seitenschlucht: it cuts across its inside. The Hochbahn leaves at the tip of the east lobe and joins the
    // north loop at its height – it saves the turn back and the first crossing.
    id: 'frost', name: 'Frostspalt-Ring', planet: 'Ando Prime', theme: 'ice', type: 'circuit', difficulty: 3, setPieces: { icefall: [0.092, 0.47], rotor: [0.65], gate: [0.705] },
    desc: 'Fünfzehn Kilometer Eis mit drei Kreuzungen: Gletscherbrücke, Pulverschneefeld, Eissee und verzweigte Eishöhle – dazu eine Seitenschlucht im Gletscher und die Hochbahn als Nebenstrecken.',
    pts: [[0,0,0,34],[4.8,0,-4,30],[8,-1.6,-10,26],[10.8,-0.8,-14,24],[13.6,-1.2,-12,26],[16.2,-0.5,-8,26],[17.4,2.9,-2,26],[16.4,5.2,6,26],[14.4,5.8,12,26],[12.64,4.4,16,26],[12.24,2,19,26],[12.16,-3.2,22,26],[10.4,-4.8,24,26],[8,-4.4,26,26],[6.8,-2.8,26,26],[7.2,1.2,24,26],[8.16,3.2,20,26],[8.48,5.12,18,26],[4.64,4.96,18,26],[3.6,7.6,10,28],[2.8,10,4,28],[4,12.4,-2,28],[6.8,13.2,-8,26],[9.2,12,-12,26],[9.84,9.6,-14,26],[8.64,7.84,-14,26],[7.36,6.72,-14,26],[6.56,2.88,-14,26],[4.16,2.24,-8,26],[2.24,4.16,-2,26],[0,5.6,2,28],[-2.4,6.3,4,26],[-4.8,6.5,4,26],[-7.2,6.5,4,26],[-9.4,5.9,4,26],[-10.9,4.4,3,26],[-11.2,2.4,2,26],[-10.1,0.8,1,26],[-8,0.2,0,26],[-5.6,0.1,0,28],[-3.4,0.05,0,30],[-1.5,0,0,34]],
    canyons: [[0.095, 0.125], [0.19, 0.215], [0.345, 0.345], [0.44, 0.476], [0.6, 0.7], [0.74, 0.826]], // (the one at 0.6 leads into the Seitenschlucht, without it rivals arrive too fast · the empty one keeps the dice of the others · 2LW: shorter defiles, high mountains between them)
    ramps: [{ at: 0.24, len: 36, h: 2.3, gap: 40 }, { at: 0.34, len: 30, h: 2, gap: 0 }],
    shortcuts: [28],
    obstacles: [[0.03, 0.09, 5], [0.34, 0.42, 8], [0.58, 0.64, 7]],
    arches: 6,
    alts: [
      { kind: 'gorge', hw: 17, pts: [[-5.767,6.544,0],[-6.54,6.05,-1],[-7.68,5.48,-0.5],[-8.77,4.84,0.5],[-9.73,4.01,1],[-10.06,2.83,2],[-9.27,1.86,3],[-8.11,1.33,3.5],[-6.89,0.97,4.5],[-5.67,0.62,5],[-4.906,0.081,0]] },
      // 2LT (2026-12-29): a fork of three ways on the east lobe, found and flown by tools/ci/gabeln.ts: both bridges are as wide as two racers need and as
      // fast as the main road within a second. They took the place of a single narrow one.
      { kind: 'deck', hw: 17, pts: [[15.539,5.677,0],[14.5,5.11,19.8],[14.12,4.45,22.6],[13.86,3.58,25.2],[13.67,2.55,27.5],[13.48,1.45,32],[13.21,0.36,43.5],[12.84,-0.68,55.1],[12.34,-1.6,60.4],[11.72,-2.4,60.7],[11.03,-3.05,49.8],[10.32,-3.57,38.3],[9.64,-3.95,31.7],[9.06,-4.21,30.7],[8.08,-4.444,0]] },
      { kind: 'deck', hw: 17, pts: [[13.511,5.358,0],[12.51,5.14,27.6],[11.88,4.87,29.7],[11.21,4.44,31.6],[10.66,3.77,33.2],[10.34,2.83,34.4],[10.28,1.65,35.3],[10.36,0.34,35.6],[10.44,-0.93,35.6],[10.33,-2.02,35.1],[9.96,-2.81,34.2],[9.33,-3.26,32.9],[8.57,-3.42,31.4],[7.82,-3.34,29.7],[6.802,-2.798,0]] },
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
    id: 'magma', name: 'Magma-Inferno', planet: 'Mustafar', theme: 'lava', type: 'circuit', difficulty: 4, setPieces: { arch: [0.16], boulder: [0.5], gate: [0.44], rotor: [0.36] },
    desc: 'Fast fünfzehn Kilometer Glut: Lavasee, Basaltklamm mit drei Brücken, Aschefeld und ein verzweigtes Höhlensystem mit fünf Kammern – dazu die Lavaröhre unter dem Seeufer und die Hochbahn über die Klamm als Nebenstrecken. Unter der Hochbahn warten ein Weitsprung und gleich dahinter ein Abwurf.',
    pts: [[0,0,0,32],[4.5,0,-2,30],[7.5,-1.5,-6,26],[9.5,-4.5,-10,26],[12.5,-7,-12,26],[17.1,-6.6,-12,26],[19.2,-4,-11,26],[19.5,-0.8,-10,26],[18,2,-10,26],[15,3.4,-12,26],[11.6,3.2,-13,24],[8.2,3.4,-13,24],[5.2,3.3,-13,24],[4.6,6,-12,24],[6,9,-4,26],[8.5,11.2,6,26],[11,12,12,26],[15.6,12.4,14,26],[18,10.6,18,26],[18.4,7.6,20,26],[16.8,5.6,20,26],[14.6,3.6,21,26],[12.4,1.8,21,26],[10,1.2,22,26],[8,2.2,22,26],[5.9,4.6,21,26],[3.2,5.8,20,26],[0,6.6,16,26],[-3.2,6.6,12,26],[-6,5.4,8,26],[-7.6,3,4,26],[-7.4,0.4,2,26],[-5,-0.4,0,28],[-2.5,0,0,30]],
    canyons: [[0.05, 0.1], [0.3, 0.46], [0.62, 0.66], [0.86, 0.92]],
    ramps: [{ at: 0.2, len: 36, h: 2.6, gap: 44 }, { at: 0.6, len: 36, h: 2.6, gap: 44 }, { at: 0.7, len: 56, h: 6, gap: 114 }],
    // (2NV, 2026-12-31: the long level stretch beside the high road was the dullest of the course. A Weitsprung now, and 300 m behind its landing the road falls away)
    drops: [{ at: 0.715, h: 13, rise: 200 }],
    shortcuts: [7],
    obstacles: [[0.44, 0.52, 9], [0.82, 0.9, 5]],
    arches: 7,
    hazards: [[0.1, 0.9, 10]],
    alts: [
      // (31.12.2026: a gentler way in, a rival keeps 97 % of its speed instead of 70 and no longer touches the wedge)
      { kind: 'mine', hw: 17, pts: [[8.052,-1.626,0],[8.796,-1.643,10],[9.859,-1.905,5.5],[10.97,-2.48,0.5],[12.12,-2.7,-4.5],[13.29,-2.83,-9.5],[14.43,-3.13,-12.5],[15.42,-3.76,-15],[16.27,-4.58,-16.5],[17.2,-5.3,-18],[18.34,-5.31,-20.5],[19.118,-4.84,0]] },
      { kind: 'deck', hw: 17, hug: true, pts: [[16.034,4.758,0],[15.11,4.7,24.5],[13.9,4.74,25.5],[12.7,4.86,27.5],[11.5,5,30],[10.3,5.16,32.5],[9.1,5.33,34.5],[7.9,5.51,35],[6.71,5.7,35],[5.51,5.89,43],[4.88,6,51],[4.32,6.09,57],[3.77,6.18,57],[3.12,6.29,56.5],[1.93,6.49,47.5],[0.74,6.69,32],[-0.205,6.728,0]] },
      // (2NR: with the next one three ways side by side, both flown by a rival. Found with tools/ci/gabeln.ts)
      { kind: 'gorge', hw: 17, pts: [[18.842,-3.07,0],[17.79,-2.32,-22.1],[17.04,-2.08,-22.2],[16.15,-1.96,-22.3],[15.15,-1.92,-22.3],[14.07,-1.93,-22.2],[12.97,-1.91,-22],[11.86,-1.83,-21.6],[10.79,-1.66,-21.2],[9.79,-1.36,-20.6],[8.87,-0.94,-19.9],[8.05,-0.4,-19],[7.32,0.21,-18],[6.69,0.86,-16.9],[6.15,1.5,-15.8],[5.71,2.09,-14.5],[5.37,2.59,-13.2],[4.957,3.587,0]] },
      { kind: 'deck', hw: 17, pts: [[19.335,-1.161,0],[20.15,-0.28,-20.3],[20.27,0.32,-8.4],[20.2,0.98,3.5],[19.95,1.68,15.4],[19.54,2.4,27.2],[18.96,3.11,39.1],[18.23,3.78,51],[17.36,4.38,62.9],[16.35,4.91,70.3],[15.24,5.35,61.2],[14.04,5.68,49.3],[12.79,5.94,37.5],[11.51,6.13,25.6],[10.27,6.28,13.7],[9.09,6.42,1.8],[8.04,6.59,-10.1],[7.15,6.82,-15.6],[6.48,7.15,-16.4],[6.06,7.6,-17.3],[5.877,8.755,0]] },
    ],
  },
  {
    // Sprint down from the plateaus (2026-12-05): a first loop crosses over its own tunnel at (19, 11.5), a second, falling loop passes under
    // its own road at (25.2, 19.6); a long final arc with the finish jump. Nebenstrecken: a gorge that cuts off the first bends, a gallery
    // through the rock inside the final arc. No shortcut. No rotor on the road beside a Nebenstrecke (a pod that hits it loses 5 s).
    id: 'dunepass', name: 'Dünenpass-Sprint', planet: 'Tatooine', theme: 'mesa', type: 'sprint', difficulty: 2, setPieces: { boulder: [0.2, 0.86], rotor: [0.43], arch: [0.535], gate: [0.625] },
    desc: 'Von den Hochplateaus hinab durch rote Tafelberge: gleich oben eine Gabelung mit drei Wegen – Hauptstrecke, Felsbrücke und Seitenschlucht –, dann zwei Schleifen, ein Stollen und der Zielsprung.',
    pts: [[0,0,0,28],[5,0,-2,24],[9,2,-8,18],[11,5,-14,17],[10,8.5,-22,17],[12.5,11.5,-30,18],[16,11.5,-42,17],[21.8,11.5,-44,17],[24.5,9.2,-34,17],[23.5,6.2,-22,17],[19.5,6.5,-12,17],[18.8,9,-12,17],[18.8,14.2,-14,17],[19.6,17.4,-22,17],[22.2,19.4,-30,17],[25.2,19.6,-34,17],[27.8,19.2,-38,17],[29.7,17.4,-44,17],[29.4,15,-50,17],[27.4,14.2,-55,17],[25.7,15.4,-60,17],[25.2,17.6,-64,17],[25.2,19.6,-66,17],[25.6,22.4,-70,17],[27.2,25.2,-74,17],[30.6,26.8,-78,18],[34.4,26.2,-82,18],[36.8,23.6,-84,20],[39.4,21.6,-86,24],[43.6,21.2,-88,28]],
    canyons: [[0.09, 0.135], [0.24, 0.305], [0.48, 0.555], [0.61, 0.71], [0.775, 0.815]],
    ramps: [{ at: 0.287, len: 40, h: 2.6, gap: 46 }, { at: 0.415, len: 30, h: 2, gap: 0 }, { at: 0.972, len: 40, h: 2.6, gap: 48 }],
    shortcuts: [],
    obstacles: [[0.35, 0.4, 8], [0.53, 0.56, 6], [0.84, 0.89, 8]],
    arches: 0,
    alts: [
      // 2KT (2026-12-28): a fork of three ways on the high plateau – the main road, a bridge of red rock and a gorge –, all as wide as the main road (17 m to
      // either side) and as fast within a few seconds. Found and flown by tools/ci/gabeln.ts.
      { kind: 'deck', hw: 17, pts: [[9.15,2.514,0],[9.86,3.39,-23.4],[10.49,3.6,-23.5],[11.29,3.62,-23.8],[12.24,3.5,-24.1],[13.27,3.31,-24.6],[14.35,3.11,-25.2],[15.43,2.97,-26],[16.46,2.95,-27],[17.41,3.1,-28.3],[18.25,3.45,-19.4],[18.97,4.01,-7.8],[19.57,4.76,3.7],[20.05,5.66,10.5],[20.46,6.67,9],[20.81,7.71,-2.5],[21.15,8.72,-14.1],[21.51,9.6,-25.6],[21.93,10.31,-37.1],[22.42,10.77,-48.7],[23.5,10.998,0]] },
      { kind: 'gorge', hw: 17, pts: [[10.253,4.472,0],[11.4,4.41,-28.5],[12.33,4.34,-31.5],[13.36,4.41,-34.3],[14.2,4.81,-37],[14.7,5.62,-39.4],[14.88,6.76,-41.5],[14.92,8.03,-43.4],[15.03,9.2,-45],[15.33,10.11,-46.4],[15.81,10.73,-47.6],[16.32,11.12,-48.6],[17.151,11.636,0]] },
      { kind: 'mine', hw: 17, pts: [[25.271,21.03,0],[25.89,21.7,-79],[26.97,22.14,-80.5],[28.03,21.64,-82.5],[28.86,20.78,-84.5],[29.6,19.84,-87],[30.34,18.9,-89],[31.16,18.03,-90.5],[32.2,17.47,-91.5],[33.35,17.67,-92],[34.29,18.4,-91.5],[35.1,19.28,-91.5],[35.91,20.16,-91],[36.82,20.93,-91],[37.95,21.3,-91.5],[38.82,21.677,0]] },
    ],
  },
  {
    // 2026-12-08 – rebuilt: a river from the highland to the delta, 104 m down with a climb of 40 m in the middle and three crossings.
    // Loop 1 (pts 3 … 10) comes back under its own entry; the viaduct loop (pts 14 … 21) climbs and flies over the river gorge it
    // came through (the old track's signature); the last dive passes under the first eastbound leg. The swamp lies on the south
    // side of loop 1 (seg 5→6, the longest open segment), the gravel bank on the northern descent (seg 23→24). All x and z are the
    // drawn layout × 0.8.
    id: 'jungle', name: 'Dschungelfluss-Sprint', planet: 'Baroonda', theme: 'jungle', type: 'sprint', difficulty: 3, setPieces: { boulder: [0.075, 0.77], arch: [0.41] },
    desc: 'Vom Hochland hinab ins Delta: Sumpf, Karsthöhlen, der Viadukt hoch über der eigenen Flussschlucht und drei Kreuzungen.',
    pts: [[0.0,0.0,60,34],[3.6,0.16,56,30],[6.4,1.28,50,26],[8.32,3.36,44,26],[8.96,5.92,38,26],[7.84,8.32,32,26],[4.32,9.44,26,26],[2.56,7.68,20,26],[2.4,5.44,14,26],[4.0,3.84,8,26],[6.4,4.0,5,26],[10.0,4.48,2,26],[12.64,4.0,-2,26],[14.88,2.56,-4,26],[17.12,1.44,0,26],[19.36,2.08,8,26],[20.64,4.16,16,26],[19.84,6.4,24,26],[17.6,7.2,30,26],[15.2,6.4,34,26],[13.76,4.48,36,26],[13.28,1.92,36,26],[14.08,-0.32,32,26],[16.16,-1.44,26,26],[19.52,-1.28,20,26],[21.28,-0.16,14,26],[22.88,1.6,8,26],[23.68,4.16,2,26],[23.04,6.72,-4,26],[21.12,8.32,-10,26],[18.56,9.12,-16,26],[16.0,8.96,-21,26],[13.44,8.16,-26,26],[11.68,6.24,-30,26],[10.56,2.72,-33,26],[10.4,0.0,-36,26],[11.52,-2.4,-38,26],[13.92,-3.68,-40,26],[16.8,-4.0,-42,30],[19.84,-3.84,-44,34]],
    canyons: [[0.06, 0.12], [0.3, 0.36], [0.44, 0.495], [0.56, 0.62], [0.86, 0.92]],
    ramps: [{ at: 0.4, len: 36, h: 2.6, gap: 44 }, { at: 0.965, len: 36, h: 2.6, gap: 48 }],
    shortcuts: [],
    obstacles: [[0.12, 0.2, 6], [0.45, 0.52, 6], [0.76, 0.84, 5]],
    arches: 8,
    // 2OC (2026-12-30, Issue #39): where the river can be flown, and its coves. Stretches of plain road whose edge does not stand high over the water.
    streams: [
      { from: 0.2511, to: 0.2750, side: -1, hw: 15, coves: [[0.52, 11, 80]] },
      { from: 0.3615, to: 0.3988, side: 1, hw: 15, coves: [[0.36, 14, 92], [0.76, 8, 56]] },
      { from: 0.4280, to: 0.4473, side: 1, hw: 14, coves: [[0.5, 8, 60]] },
      { from: 0.5717, to: 0.6254, side: 1, hw: 15, coves: [[0.43, 15, 104], [0.82, 9, 62]] },
      { from: 0.7928, to: 0.8237, side: 1, hw: 15, coves: [[0.42, 14, 96]] },
      { from: 0.9352, to: 0.9575, side: 1, hw: 14, coves: [[0.5, 10, 72]] },
    ],
    // 2OD (2026-12-30, Issue #39): where the land beside the road can be flown, left and right. Found with `node tools/ci/out/seitenland.mjs jungle liste`; how far out is
    // measured in the game against the land that is drawn (openLand.ts).
    free: [ // (2OH, 2027-01-01: paved ground counts as well and 140 m are asked for instead of 92. Not at the grid and not at the goal: pits and stands are built there)
      [0.0196, 0.0416, -1], [0.1203, 0.2757, -1], [0.3144, 0.3202, -1], [0.3377, 0.3464, -1], [0.3528, 0.4392, -1], [0.5207, 0.6083, -1], [0.6203, 0.6428, -1], [0.6553, 0.6712, -1], [0.6831, 0.7462, -1], [0.7743, 0.8336, -1], [0.8528, 0.9704, -1],
      [0.0196, 0.0416, 1], [0.1214, 0.1728, 1], [0.1792, 0.2090, 1], [0.2221, 0.2757, 1], [0.3605, 0.4153, 1], [0.4278, 0.4476, 1], [0.4823, 0.4932, 1], [0.5196, 0.5316, 1], [0.5435, 0.5505, 1], [0.5630, 0.6428, 1], [0.6553, 0.6890, 1], [0.7004, 0.7474, 1], [0.7727, 0.8336, 1], [0.8528, 0.8597, 1], [0.9201, 0.9704, 1],
    ],

    alts: [
      // 2OA (2026-12-29, found and flown by tools/ci/gabeln.ts): the aqueduct over the first loop, and behind the cave a fork of three ways: a side gorge and a bridge over the
      // valley beside the road. All 17 m wide to each side (13 before), 11 to 24 % shorter than the road and three to six seconds faster.
      { kind: 'deck', hw: 17, pts: [[2.269,6.283,0],[3.11,5.37,38.5],[3.74,5.03,39.1],[4.52,4.82,43.2],[5.41,4.74,54.8],[6.41,4.75,66.5],[7.48,4.8,78.1],[8.62,4.87,83.7],[9.8,4.92,80.8],[10.99,4.92,69.2],[12.19,4.86,69.3],[13.36,4.73,78.2],[14.5,4.55,78],[15.59,4.33,67.4],[16.6,4.11,55.8],[17.52,3.93,44.1],[18.34,3.83,32.5],[19.04,3.84,28.1],[19.6,4.02,25.9],[20.01,4.38,23.8],[20.41,5.48,0]] },
      { kind: 'gorge', hw: 17, pts: [[13.5,0.79,0],[14.61,0.22,47.6],[15.4,0.15,42.8],[16.3,0.25,38.1],[17.28,0.51,33.6],[18.3,0.9,29.2],[19.32,1.41,25.1],[20.3,2,21.2],[21.2,2.66,17.6],[21.99,3.36,14.2],[22.61,4.09,10.9],[23.04,4.81,7.8],[23.24,5.52,4.8],[23.041,6.72,0]] },
      { kind: 'deck', hw: 17, pts: [[14.794,-0.849,0],[15.89,-0.55,44.3],[16.61,-0.36,43.1],[17.48,-0.1,41.6],[18.47,0.23,39.6],[19.52,0.63,37.1],[20.58,1.09,34],[21.59,1.59,30.3],[22.51,2.15,30.6],[23.29,2.74,31.3],[23.88,3.36,20.4],[24.22,4.02,10.4],[24.023,5.241,0]] },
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
    desc: 'Fünfzehn Kilometer Kleeblatt über dem Ozean: drei Inselschleifen um ein Dreieck aus Hochstraßen, zwei Meeresflächen und eine Seeröhre am Riff – dazu eine Gabelung mit vier Wegen um die Lagune (Bahn, Seeröhre, Kreideklamm, Segelsteg) und die Seebrücke über die Hafenbucht.',
    pts: [[8.37,19.27,5.5,36],[4.77,19.27,-12,27],[2.97,19.27,-17,23],[0.81,19.27,-14.9,21],[-1.55,19.27,-6.9,21],[-2.94,18.99,-6.2,21],[-4.12,18.2,-5.6,27],[-4.91,17.02,-5.6,44],[-5.19,15.62,-2.8,44],[-5.19,13.19,-1.7,44],[-4.91,11.79,-2.3,44],[-4.12,10.61,1.7,27],[-2.94,9.82,7,21],[-1.55,9.54,13.1,21],[0.81,9.54,13.8,21],[3.15,9.54,13.2,21],[7.48,9.54,10.8,21],[9.64,9.54,18.1,21],[12.6,9.54,-13.9,21],[15.56,9.54,-9.5,21],[17.37,9.54,-9.3,21],[19.17,9.54,-8.8,21],[20.87,9.54,11.4,21],[22.53,10.22,15.6,21],[23.21,11.88,-2,21],[23.21,16.61,0,21],[22.53,18.27,-5.3,21],[20.87,18.95,-7.2,21],[18.63,18.95,-10.5,21],[16.43,18.95,-13.1,21],[15.25,18.64,-11.7,21],[14.4,17.78,-7,21],[13.5,16.23,11.1,21],[12.6,14.67,18.1,21],[11.12,12.11,1,21],[9.64,9.54,-9.9,21],[8.74,7.98,-3.3,21],[8.15,6.66,11.8,21],[8.06,5.31,10.9,21],[8.06,3.78,6.5,21],[8.06,2.25,2.2,21],[8.75,0.3,5.2,21],[10.4,-0.39,1.4,21],[12.6,-0.54,-2.4,21],[14.8,-0.39,-5.3,21],[16.45,0.3,-7.7,21],[17.14,1.95,-17.6,21],[17.14,3.51,-18.3,21],[17.14,5.04,-15.7,21],[17.05,6.66,-4.4,21],[16.46,7.98,13.6,21],[15.56,9.54,18.8,21],[14.08,12.11,14.1,21],[12.6,14.67,-9.8,21],[11.7,16.23,-2.6,21],[10.62,18.1,10.8,23],[9.77,18.95,6.9,27]],
    canyons: [[0.395, 0.425], [0.665, 0.686], [0.853, 0.875], [0.955, 0.985]],
    ramps: [{ at: 0.372, len: 36, h: 2.6, gap: 44 }, { at: 0.77, len: 36, h: 2.6, gap: 44 }],
    shortcuts: [],
    obstacles: [[0.245, 0.285, 6], [0.43, 0.465, 5], [0.905, 0.93, 5]],
    arches: 8,
    alts: [
      { kind: 'tube', hw: 17, pts: [[8.054,4.603,0],[8.58,3.85,-14.5],[9.22,2.86,-14],[9.94,1.93,-14],[10.77,1.11,-14],[11.79,0.54,-14],[12.95,0.43,-13.5],[14.05,0.82,-13.5],[15.01,1.49,-13.5],[15.86,2.3,-13],[16.61,3.21,-13],[17.143,3.961,0]] },
      { kind: 'deck', hw: 17, pts: [[0.9,19.269,0],[-1.336,18.425,4.7],[-2.351,17.885,6.6],[-3.349,17.137,8.3],[-4.072,16.121,9.4],[-4.452,14.933,10],[-4.452,13.685,9.9],[-4.072,12.497,9.1],[-3.349,11.481,7.8],[-2.351,10.733,6],[0.541,9.54,0]] },
      // (2PA: found and flown with tools/ci/gabeln.ts. Together with the sea tube the main road has three ways beside it round the lagoon)
      { kind: 'gorge', hw: 17, pts: [[8.067,5.845,0],[8.63,4.83,-13.3],[9.06,4.08,-14.2],[9.61,3.21,-15],[10.24,2.33,-15.6],[10.96,1.58,-16.1],[11.74,1.06,-16.5],[12.55,0.86,-16.6],[13.39,1.01,-16.5],[14.2,1.47,-16.3],[14.98,2.16,-15.8],[15.67,2.95,-15.2],[16.23,3.72,-14.5],[16.65,4.33,-13.7],[17.138,5.177,0]] },
      { kind: 'deck', hw: 17, pts: [[8.02,2.771,0],[8.66,1.99,-10.7],[9.24,1.48,-8.2],[10.01,0.91,-6.1],[10.91,0.42,-4.5],[11.91,0.1,-3.6],[12.95,0.01,-3.4],[13.99,0.18,-3.9],[14.95,0.53,-5.1],[15.78,0.97,-6.8],[16.42,1.39,-8.9],[17.163,2.103,0]] },
    ],
  },
  {
    // 2026-12-05 – rebuilt as a trefoil: three lobes, three crossings on two levels round the middle (see `docs/verlauf/2026-12-05-nextgen-grafik-oovo.md`)
    id: 'oovo', name: 'Oovo-IV-Gefängnis', planet: 'Oovo IV', theme: 'oovo', type: 'circuit', difficulty: 4, setPieces: { gate: [0.38, 0.72] },
    desc: 'Mitten durch Block 07 des Hochsicherheitsgefängnisses: Zellentrakte, Kapselhafen, Luftwerk und Umwälzwerk, dazwischen der Zellenhof, zwei Schwerelosigkeitsröhren und die Erzkaverne. Nach draußen geht es nur an Sprüngen, Kreuzungen und der Gabelung mit drei Wegen: Bahn, Hochbrücke und Kraterquerung.',
    pts: [[10,0,0,36],[14.6,0.1,0,30],[18,1.9,-3,26],[19.3,5.6,-8,24],[17.8,10.3,-14,24],[15.9,15.6,2,24],[12.1,20.2,18,20],[8.6,22.6,14,20],[4.6,23.2,10,21],[1.2,21.6,6,21],[-0.4,18.2,2,21],[0.4,14.6,-4,20],[3.2,11.9,-10,20],[6.3,10.1,-14,20],[12,9,2,24],[17.7,10.1,18,24],[21.4,11.4,12,24],[23.4,12.8,8,24],[23.2,14.4,6,24],[21.2,14.5,4,20],[19,14.4,2,20],[17.4,16,0,20],[19,17.6,-2,20],[22,17.6,-4,20],[23.9,19.5,-6,21],[22,21.4,-8,21],[17,22.2,-10,21],[13.9,21.4,-12,20],[11.9,20.1,-14,20],[8.1,15.7,2,20],[6.2,10.3,18,20],[6.4,5.2,10,21],[6.3,2.2,4,23],[7.6,0.25,0,34]],
    canyons: [[0.05,0.118],[0.45,0.51],[0.83,0.885]], tunnels: { n: 4, keep: [[0.1756, 0.2070]] },
    // (2QF, issue #60: most of the lap runs through the station. The halls stop where the road forks, jumps or crosses itself, there one sees the moon)
    halls: [[0.11943, 0.13052, 'dock'], [0.13698, 0.17487, 'cells'], [0.20767, 0.21506, 'works'], [0.23146, 0.24255, 'dock'], [0.25826, 0.26888, 'air'], [0.33056, 0.35736, 'works'], [0.36290, 0.38970, 'dock'], [0.39871, 0.43105, 'cells'], [0.44213, 0.44953, 'dock'], [0.51028, 0.51860, 'works'], [0.53477, 0.54770, 'air'], [0.55694, 0.59252, 'cells'], [0.60037, 0.60961, 'works'], [0.61954, 0.63433, 'dock'], [0.64103, 0.64934, 'air'], [0.68145, 0.71841, 'works'], [0.71841, 0.75537, 'dock'], [0.76577, 0.80434, 'cells'], [0.81728, 0.83160, 'air'], [0.88565, 0.89397, 'dock'], [0.90968, 0.92354, 'works'], [0.93440, 0.96327, 'air'], [0.96327, 0.99099, 'cells']],
    ramps: [{ at: 0.3, len: 36, h: 2.6, gap: 44 }, { at: 0.93, len: 36, h: 2.6, gap: 44 }],
    shortcuts: [9],
    obstacles: [[0.14,0.2,6],[0.74,0.8,6]],
    arches: 8,
    alts: [
      { kind: 'deck', hw: 17, pts: [[22.0,14.56,0],[21.2,15.35,17],[20.95,16.2,23],[21.35,16.95,30],[22.0,17.45,37.5],[22.35,18.1,39],[22.35,18.75,37],[21.75,19.15,32],[20.6,19.15,25.9],[19.4,19.15,19.6],[18.15,19.15,13],[17.87,19.27,11.3],[17.75,19.55,9.7],[17.87,19.83,8],[18.15,19.95,6.4],[19.3,19.95,0.3],[20.4,19.95,-5.5],[20.72,20.08,-7.4],[20.85,20.4,-9.3],[20.72,20.72,-11.1],[20.4,20.85,-13],[19.5,20.72,-19.5],[18.75,20.55,-25],[18.15,20.65,-30],[17.5,21.87,0]] },
      { kind: 'mine', hw: 17, pts: [[6.7,23.6,0],[5.75,22.7,4],[5.3,21.4,1],[5.25,20.0,-3],[4.5,18.6,-5.5],[3.75,17.3,-6],[3.3,16.1,-4],[2.5,15.1,0],[1.8,14.3,5],[1.45,13.75,9],[1.5,12.55,0]] },
      // (2QA: found and flown with tools/ci/gabeln.ts. A bridge high over the yard. Together with the crater crossing the main road has two ways beside it)
      { kind: 'deck', hw: 17, pts: [[20.912,11.168,0],[21.44,12.2,23.2],[21.37,12.95,30.7],[20.81,13.55,42.7],[19.74,13.86,49.3],[18.45,14.02,49],[17.39,14.32,38.5],[16.86,14.89,26.5],[16.83,15.61,17.2],[17.636,16.497,0]] },
    ],
  },
  {
    // 2026-12-19 – redrawn (user: the pointed arch was "zu einfach, zu symmetrisch" – two long straights, 3.6 km almost without
    // steering): a chain of canyons, downhill from the grid (60 m) to the finish (8 m), and no figure in it. From the grid in the
    // north-east west into hairpin 1 (a tunnel), the chicane of leg 2, hairpin 2 (486 m south – the fork of the Kehrenklamm 290 m behind the corner: a rival sent
    // onto it cut a corner 210 m before the fork and scraped the inside wall),
    // leg 3 west across the crystal field, an S, and 692 m north-west into the swan neck: a loop to the left with a dent in its west side
    // (the Kehrtunnel – `tunnels.at`). South-east out of it and down the east side of the sack (jump 1, the viaduct over the way home),
    // its bottom (the fork of the Schluchtbahn), its west side (a viaduct again) and the north run; 606 m north-west with the Abwurf of
    // 14 m, a corner, and south over the viaduct into the spiral: a true circle of 316 m radius, 258 degrees, 30 m down – 1.28 km of
    // cave in five chambers with two branch tubes (a tube needs a bend of even curvature: on the first, uneven polygon one of them had a
    // kink) – out west under the own viaduct. The west bulge (the mirror lake on its longest segment), 633 m east with the Weitsprung
    // (114 m), and the way home in a zigzag: under the west side of the sack, through the gorge inside it (the rotor), under its east
    // side, the last jump. Three crossings, all three tunnels through the rock (the builder's rule for this track).
    // Nebenstrecken: the Kehrenklamm ('gorge': from hairpin 2 an S through the cleft between leg 2 and leg 3 into the swan-neck straight,
    // 1.3 km for 1.7 km), the Kristallstollen ('mine': a C and an S through the inside of the swan-neck loop, 1.8 km for 2.0 km – it
    // passes the Kehrtunnel) and the Schluchtbahn ('deck': from the bottom of the sack north over the way home, 30 m over the west side,
    // through the gap between the north run and the spiral, beside the Abwurf straight and with a hook of 124 m radius into the south
    // straight (rivals at 125 m/s ran into the rail of a hook of 77 m) – 2.2 km for 2.7 km; it passes the Abwurf). Mouths: the first and the last inner point of a Nebenstrecke lie 130 m along
    // the main road and 85 m beside it (the builder leaves the road over 60 m to 45 m beside it – a point nearer makes an S of R 29 m),
    // and both mouths lie on straight, unbanked road (beside a banked bend the route climbs up to 5 m to the road's edge).
    // Straights: a line of four collinear points has only its middle part exactly straight – a jump takes the straightest 230 m within
    // 16 % of the lap around its `at`, so `at` names the place the builder finds. `level`: from behind hairpin 1 to the finish – the
    // storeys of the sack, the spiral and the way home lie over each other, every one keeps its height; the cave dips 3 m only.
    // All segments but the crossing spans are under 330 m (no meander of the builder); the two longest free ones are the west bulge
    // (306 m: the mirror lake) and leg 3 (261 m: the crystal field).
    id: 'crystal', name: 'Kristallschlucht-Sprint', planet: 'Ilum', theme: 'crystal', type: 'sprint', difficulty: 5, setPieces: { arch: [0.045], gate: [0.425], rotor: [0.915] },
    desc: 'Eine Schluchtenkette bergab: zwei Kehren, der Schwanenhals mit dem Kehrtunnel, der tiefe Sack, der Abwurf vor der Wendel – eine Höhle, die sich einmal um sich selbst dreht und unter dem eigenen Viadukt hinausführt –, Weitsprung hinter dem Spiegelsee und die Heimfahrt im Zickzack zweimal unter dem Sack hindurch; dazu Kehrenklamm, Kristallstollen und Schluchtbahn als Nebenstrecken.',
    pts: [[20.19,0.13,50,34],[18.71,0.13,50,32],[17.23,0,50,28],[15.76,0.65,49.2,24],[15.32,2.13,48.3,24],[16.54,3.04,47.5,24],[17.76,2.44,47.5,24],[18.97,3.04,47.1,24],[20.28,3.31,46.7,24],[20.28,4.55,46.4,24],[20.28,5.8,46.1,24],[20.28,7.05,45.8,24],[19.67,8.18,45.4,24],[17.76,8.79,45,24],[16.1,9.05,44.6,24],[15.06,8.18,44.2,24],[14.88,6.87,43.9,24],[14.62,5.74,43.7,24],[13.93,4.79,43.3,24],[12.97,3.86,43.1,24],[12.01,2.94,42.9,24],[11.06,2.01,42.7,24],[10.1,1.09,42.5,24],[8.71,0.43,42.5,24],[7.32,1.04,42.1,24],[6.45,2.17,41.7,24],[7.23,3.39,41.4,24],[6.79,4.61,41.2,24],[7.84,5.66,40.8,24],[9.75,6.26,40.4,24],[11.14,6.61,40,24],[12.32,7.57,39.6,24],[13.49,8.53,39.2,24],[14.06,9.48,39.2,24],[13.91,10.92,39.2,24],[13.75,12.35,39.2,24],[13.41,13.57,38.8,24],[13.14,14.79,38.3,24],[12.88,15.92,37.9,24],[12.19,16.96,37.5,24],[10.8,16.96,37.5,24],[9.4,16.96,37.5,24],[8.62,16.18,37.5,24],[8.71,14.96,37.9,24],[8.97,13.31,37.9,24],[9.67,11.57,38.3,24],[9.58,10.01,38.3,24],[9.23,8.53,38.3,24],[8.27,7.39,38.3,24],[7.03,6.47,38.3,24],[5.78,5.54,38.3,24],[4.53,4.61,38.3,24],[3.31,4.52,38.3,24],[2.79,5.57,37.9,24],[2.79,7.02,37.6,24],[2.79,8.47,37.4,24],[2.79,9.92,37.1,24],[3.09,11.37,35.8,24],[3.97,12.58,33.3,24],[5.4,13.05,30,24],[6.83,12.58,26.2,24],[7.72,11.37,22.5,24],[7.72,9.86,18.8,24],[6.83,8.64,15,24],[5.15,8.19,10,24],[1.57,9.48,4.6,24],[0.36,10.7,4.3,24],[0.18,13.05,4.2,24],[1.14,14.36,4.2,24],[2.44,15.05,4.2,24],[3.66,15.05,4.2,24],[4.88,15.05,4.2,24],[6.1,15.05,4.2,24],[7.32,15.05,4.2,24],[8.27,14.44,4.6,24],[10.1,13.57,4.6,24],[11.32,14.44,5,24],[12.28,13.75,5,24],[14.45,14.36,5.4,24],[15.84,14.88,5.8,24],[17.32,14.31,6.2,24],[18.8,13.75,6.7,24],[20.19,13.75,6.7,24],[21.32,13.83,6.7,24]],
    canyons: [[0.02, 0.066], [0.158, 0.19], [0.462, 0.498], [0.6, 0.65], [0.892, 0.93]],
    ramps: [{ at: 0.39, len: 36, h: 3, gap: 70 }, { at: 0.849, len: 56, h: 6, gap: 114 }, { at: 0.962, len: 36, h: 3, gap: 75 }],
    drops: [{ at: 0.562, h: 14, rise: 196 }], // (2RA: 250 until the high road joined 200 m before the edge, a mouth and the climb must not overlap)
    level: [[0.085, 0.985]],
    cave: { len: 640, depth: 3, chambers: 5, at: 0.72 },
    tunnels: { n: 3, long: [520], at: [0.31] },
    shortcuts: [],
    obstacles: [[0.066, 0.08, 3], [0.13, 0.148, 5], [0.34, 0.354, 3], [0.5, 0.522, 4]],
    arches: 8,
    alts: [
      { kind: 'gorge', hw: 17, pts: [[20.279,5.551,0],[19.626,6.569,55],[18.8,7.004,53.8],[17.843,6.873,52.3],[17.19,6.046,50.8],[16.973,5.046,49.5],[16.277,4.133,48.8],[15.32,3.915,49.2],[14.38,4.176,50.3],[12.971,3.863,0]] },
      { kind: 'mine', hw: 17, pts: [[11.057,2.01,0],[9.883,1.783,51],[8.882,1.914,50.7],[8.186,2.61,50.4],[8.099,3.654,50.1],[8.534,4.611,49.8],[9.491,5.089,49.5],[10.448,4.785,49.2],[11.144,4.089,48.9],[11.927,3.915,48.6],[12.449,4.524,48.3],[12.319,5.524,48],[11.997,6.386,47.8],[12.436,7.665,0]] },
      { kind: 'deck', hw: 17, pts: [[10.97,16.965,0],[9.97,16.312,48.5],[9.578,15.486,54],[9.752,14.529,60],[10.013,13.572,66.5],[9.883,12.702,72.5],[9.23,12.093,77],[8.708,11.31,77],[8.708,10.353,74],[8.621,9.396,70],[8.099,8.613,65.5],[7.316,7.917,61.5],[6.489,7.134,57],[5.62,6.351,52.5],[4.706,5.594,48.8],[4.184,5.438,47.6],[3.705,5.568,46.7],[3.34,5.942,46],[2.792,6.786,0]] },
      // (2RA: found and flown with tools/ci/gabeln.ts. The Hochweg leaves right behind the Kehrenklamm, so three ways run side by side there, the second one beside the Schluchtbahn likewise)
      { kind: 'deck', hw: 17, pts: [[20.3,4.299,0],[19.63,5.2,57.1],[19.16,5.48,64.5],[18.59,5.56,76.4],[17.99,5.37,88.2],[17.38,4.87,100.1],[16.81,4.04,111.9],[16.26,2.96,118.5],[15.71,1.73,120.7],[15.13,0.52,115.7],[14.47,-0.51,105.2],[13.69,-1.21,93.3],[12.8,-1.54,81.5],[11.84,-1.51,69.6],[10.85,-1.21,57.8],[9.92,-0.77,54.7],[9.13,-0.31,52.8],[8.132,0.558,0]] },
      { kind: 'deck', hw: 17, pts: [[12.942,15.747,0],[11.92,16.28,47.9],[11.29,16.24,50.1],[10.74,15.89,52],[10.5,15.2,53.5],[10.63,14.18,54.4],[11.01,12.96,54.8],[11.38,11.68,54.5],[11.48,10.5,53.7],[11.2,9.54,52.3],[10.59,8.81,50.4],[9.86,8.3,48.3],[8.691,7.804,0]] },
    ],
  },
  {
    // 2026-12-12 – redrawn again (user: the square spiral was "zu einfach" – almost only straights and right angles): a braid of three
    // lanes that wind round each other, no figure in it. Lane 1 runs east in waves from the grid in the west: jump 1 on the opening
    // straight, the viaduct A (lane 2 passes it in a tunnel), a long tunnel in the canyon, down into a tunnel under lane 2 (B), up on to
    // the viaducts round the east loop (C and D – lane 3 passes below). Lane 2 comes back west: over B, the Weitsprung (114 m – its far
    // side is a cliff) out on to the methane lake, a right angle south, the tunnel under A, the west bulge with the second long tunnel,
    // the hairpin through the swamp in the south-west. Lane 3 goes east again along the south: the Abwurf of 14 m behind the hairpin,
    // jump 3, a corner of 66° and the S through the east loop, under two of its own lanes, to the finish in the north-east. Four
    // crossings: two viaducts over an open road, two over a tunnel. Nebenstrecken: the Raffineriebrücke ('deck', a gantry across the
    // east loop, over the S of lane 3 – that is why the S runs below: the sketch had it on top), the Förderstollen ('mine', a snake of
    // long waves through the middle of the braid, between lane 1 and lane 3: the longest Nebenstrecke of the game; a smooth one gains
    // 7 s; it goes on straight behind its fork – a rival comes in at 155 m/s) and the Sumpfklamm ('gorge', drawn by hand: out of the
    // straight before the hairpin, down the inside of it and in from the north-west, 36 m lower – the Abwurf stays on the main road).
    // That straight is 420 m in four control points: with 348 m in three the spline swung right behind the corner, the road banked up
    // on the side the gorge leaves on, and a rival took off there and flew 170 m. `level`: the east loop rides on viaducts, without
    // the hills of the builder, and the S of lane 3 is a level trench below them. `open`: the hairpin is the longer flat and gets the
    // swamp, the methane lake lies behind the Weitsprung. Straights for the jumps and the Abwurf are three to five control points in
    // one line; the first canyon is the wall the long tunnel looks for (680 m; a second long one finds no place: it may not end right before a fork). The rotor stands in the right angle behind the lake: in the
    // west bulge it cost the main road 2 s, and the Förderstollen gained 7 s.
    id: 'malastare', name: 'Malastare-100-Sprint', planet: 'Malastare', theme: 'malastare', type: 'sprint', difficulty: 4, setPieces: { gate: [0.068], rotor: [0.509], bridge: [0.955] },
    desc: 'Ein Geflecht aus drei Bahnen zwischen Raffinerie und Sumpf: Viadukt, Tunnel unter der eigenen Bahn, die Ostschleife auf Stelzen, Weitsprung auf den Methansee hinaus, Abwurf hinter der Sumpf-Haarnadel und das S unter zwei eigenen Spuren hindurch ins Ziel – dazu Raffineriebrücke, Förderstollen und Sumpfklamm als Nebenstrecken. Vor dem Ziel gabelt sich die Bahn in drei Wege: unten durch das S, außen zwischen Destillierkolonnen, innen an der tropfenden Laugenleitung.',
    pts: [[0,3.81,16,34],[1.6,4.34,16,26],[3.21,4.88,16,26],[4.81,5.42,16,26],[6.41,5.95,16,26],[7.84,7.62,20,26],[10.17,9.32,14,26],[12.92,9.53,8,26],[15.25,8.05,2,26],[16.94,5.93,-8,26],[19.06,4.24,-4,26],[20.43,3.92,3,26],[21.81,3.6,10,26],[24.57,4.45,12,26],[26.26,6.57,12,26],[26.4,8.6,12,26],[25.77,9.48,12,26],[25.13,10.37,12,26],[24.5,11.25,12,26],[21.6,10.38,12,26],[19.48,8.68,14,26],[18,6.57,18,26],[15.88,5.08,14,26],[14.53,5.13,12.9,26],[13.19,5.19,11.8,26],[11.84,5.24,10.7,26],[8.6,5.36,8,26],[8.75,6.85,0,26],[7.84,9.53,-6,26],[5.93,11.22,-2,26],[4.76,11.86,0,26],[3.6,12.5,2,26],[2.33,14.83,6,26],[2.67,15.85,7.3,26],[3.02,16.87,8.7,26],[3.36,17.89,10,26],[5.4,18.6,12,26],[8.47,17.58,12,26],[9.74,16.79,9,26],[11.01,15.99,6,26],[12.28,15.2,3,26],[13.55,14.4,0,26],[15.04,14.09,-1,26],[16.52,13.77,-2,26],[17.8,14.04,-2,26],[19.09,14.32,-2,26],[20.37,14.59,-2,26],[21.6,12.92,-6,26],[22.45,10.54,-10,26],[21.39,8.68,-10,26],[21.81,6.78,-10,26],[23.3,5.82,-10,26],[23.61,4.13,-10,26],[24.36,1.69,-6,26],[25.63,0.84,-4,26],[26.9,0,-2,26],[29.86,0.21,0,26]],
    canyons: [[0.1, 0.175], [0.268, 0.318]],
    ramps: [{ at: 0.035, len: 36, h: 3, gap: 70 }, { at: 0.47, len: 56, h: 6, gap: 114 }, { at: 0.8, len: 36, h: 3, gap: 70 }],
    drops: [{ at: 0.7, h: 14 }],
    level: [[0.2, 0.44], [0.838, 0.935]],
    tunnels: { n: 3 /* (2MV: four until the fork before the finish, one of its merges lies where the fourth stood) */, long: [800] },
    open: ['swamp', 'methane'],
    shortcuts: [],
    obstacles: [[0.548, 0.568, 5], [0.955, 0.98, 5]],
    hazards: [[0.08, 0.95, 12]],
    arches: 6,
    alts: [
      { kind: 'deck', hw: 17, pts: [[19.876,4.014,0],[20.74,4.34,6.5],[22,4.47,11],[23.23,4.75,18],[23.67,4.94,18],[24.33,5.37,19.5],[25.11,6.36,20],[25.52,7.55,18],[25.63,8.81,17],[25.581,9.743,0]] },
      { kind: 'mine', hw: 17, pts: [[20.733,9.862,0],[19.81,9.8,16.5],[19.3,9.8,17.5],[18.78,9.77,16.5],[18.26,9.87,15.9],[17.85,10.21,15.5],[17.54,10.74,15.1],[17.17,11.19,14.6],[16.65,11.27,14.2],[16,11.03,13.8],[15.36,10.74,13.3],[14.85,10.71,12.9],[14.46,11.02,12.5],[14.07,11.6,12],[13.6,12.15,11.5],[13.09,12.38,11.1],[12.57,12.19,11],[12.05,11.71,11.1],[11.54,11.22,11.4],[11.04,11.01,11.7],[10.54,11.21,12.1],[10.03,11.7,12.5],[9.52,12.19,13],[9.02,12.41,13.5],[8.52,12.21,14],[8,11.72,14.7],[7.48,11.32,15.3],[6.96,11.43,16],[6.48,11.77,17.3],[5.99,11.89,16.5],[5.078,11.71,0]] },
      { kind: 'gorge', hw: 17, pts: [[2.62,15.73,0],[3.375,16.22,30],[4.4,16.72,30.5],[5.6,16.62,26.5],[6.6,16.3,22],[8.2,15.5,14.5],[10,14.4,6.5],[11.7,13.55,-2],[13.2,13.7,-8.5],[14.32,14.21,0]] },
      // (2MV, 2026-12-31: a fork of three ways before the finish, two high roads over the web of lanes. Found with gabeln.ts and flown by a rival)
      { kind: 'deck', hw: 17, pts: [[15.276,14.032,0],[15.92,13.08,-9.4],[16.21,12.36,-3.3],[16.78,11.76,8.7],[17.79,11.44,20.7],[19.02,11.24,32.8],[20.01,10.82,44.8],[20.42,9.92,52.7],[20.3,8.62,50.5],[20.07,7.32,38.5],[20.18,6.44,26.5],[20.75,6.14,14.5],[21.48,6.19,2.5],[22.519,6.315,0]] },
      { kind: 'deck', hw: 17, pts: [[16.709,13.783,0],[18.13,13.25,-0.1],[18.91,12.82,10.7],[19.62,12.31,22.7],[20.33,11.77,34.7],[21.06,11.21,46.8],[21.8,10.65,52.4],[22.53,10.05,48.4],[23.17,9.37,36.4],[23.68,8.59,24.4],[24.05,7.71,36.4],[24.3,6.74,48.4],[24.49,5.72,54.9],[24.68,4.7,52.5],[24.9,3.72,48.4],[25.18,2.78,36.4],[25.52,1.89,24.4],[26.063,0.498,0]] },
    ],
  },
  {
    // A roller coaster in front of Mos Espa (2026-12-05): a helix east of the first canyon (bridge over its own tunnel at (15.05, 7.4)), a
    // climbing loop in the middle that leaves over the Grand Prix bridge at (6.44, 12.18), a wide arc west back to the arena. Nebenstrecken:
    // a gantry from the first bend over the canyon into the helix (a 70 m hump), a gallery inside the west arc. Shortcut across the loop.
    id: 'mosespa', name: 'Mos-Espa-Arena', planet: 'Tatooine', theme: 'desert', type: 'circuit', difficulty: 3, setPieces: { arch: [0.14], gate: [0.3], rotor: [0.4], boulder: [0.555], bridge: [0.96] },
    desc: 'Achterbahn über dem Abgrund: Helix über dem eigenen Tunnel, dahinter eine Gabelung mit vier Wegen – Hauptstrecke, Außenschlucht und zwei Lehmbrücken –, im Westen ein Stollen.',
    pts: [[0,0,0,30],[5.5,0,0,27],[8.8,-0.8,4,20],[11.4,0.4,8,17],[12.9,2.7,12,17],[12.9,5.4,16,17],[14.4,7.3,18,17],[16.7,7.7,18,17],[18.2,6.2,12,17],[17.8,3.9,2,17],[15.9,3.1,-8,17],[14.6,4.6,-14,17],[15.05,7.4,-20,17],[15.8,10,-22,17],[14.6,12.3,-22,17],[11.9,13.5,-18,22],[8.5,13.1,-12,22],[5.8,11.9,-8,22],[3.1,10.8,-4,22],[1.5,8.5,2,17],[2.7,6.2,8,17],[5.4,5,14,17],[8.1,6.2,20,17],[8.9,8.9,26,17],[6.44,12.18,30,17],[5,14.1,30,17],[1.6,15.4,24,17],[-2,14.6,18,18],[-4.6,12,12,18],[-5.6,8,8,18],[-4.8,4.2,4,20],[-2.7,1.3,2,24]],
    canyons: [[0.1, 0.19], [0.265, 0.325], [0.437, 0.47], [0.52, 0.62], [0.8, 0.87]],
    ramps: [{ at: 0.445, len: 40, h: 2.6, gap: 46 }, { at: 0.61, len: 30, h: 2, gap: 0 }, { at: 0.845, len: 36, h: 2.4, gap: 40 }],
    shortcuts: [19],
    obstacles: [[0.4, 0.44, 7], [0.63, 0.68, 6], [0.88, 0.93, 7]],
    arches: 0,
    alts: [
      // 2KT (2026-12-28): a fork of four ways behind the helix – the main road, a long gorge round its outside and two bridges of clay –, all as wide as
      // the main road (17 m to either side) and as fast within a few seconds. Found and flown by tools/ci/gabeln.ts.
      { kind: 'gorge', hw: 17, pts: [[17.498,7.208,0],[18.5,7.11,23.2],[19.12,7.56,21.4],[19.83,8.32,19.6],[20.54,9.3,17.9],[21.15,10.36,16.2],[21.55,11.39,14.6],[21.67,12.29,13.2],[21.46,13,11.8],[20.92,13.5,10.5],[20.1,13.81,9.3],[19.08,13.95,8.3],[17.92,13.99,7.3],[16.73,13.98,6.5],[15.57,13.97,5.7],[14.51,13.97,5],[13.58,14,4.4],[12.78,14.04,3.9],[12.15,14.09,3.3],[11.056,13.9,0]] },
      { kind: 'deck', hw: 17, pts: [[18.28,5.599,0],[17.62,4.81,16.1],[16.98,4.49,20.7],[16.15,4.24,32],[15.23,4.1,43.3],[14.31,4.11,54.7],[13.47,4.33,66],[12.8,4.77,73.5],[12.34,5.44,74.2],[12.1,6.33,63.8],[12.05,7.38,52.5],[12.13,8.51,41.2],[12.28,9.64,29.8],[12.41,10.66,18.5],[12.47,11.51,7.2],[12.453,12.788,0]] },
      { kind: 'deck', hw: 17, pts: [[17.026,3.327,0],[16.33,2.68,0.5],[15.79,2.39,12.2],[15.07,2.06,23.8],[14.22,1.74,35.5],[13.27,1.46,43.6],[12.27,1.27,40.1],[11.28,1.21,29],[10.35,1.33,17.3],[9.5,1.66,8.4],[8.76,2.2,20.1],[8.16,2.97,31.8],[7.68,3.92,43.4],[7.31,5.03,51.3],[7.02,6.22,45.7],[6.79,7.44,34],[6.57,8.6,22.4],[6.32,9.64,10.7],[6.01,10.48,-1],[5.61,11.07,-3.9],[4.582,11.507,0]] },
      { kind: 'mine', hw: 17, pts: [[5.504,13.477,0],[4.61,13.73,37.5],[3.35,14.07,35.5],[2.25,13.48,33],[1.26,12.67,30.5],[-0.04,12.59,28],[-1.34,12.74,25.5],[-2.65,12.75,23.5],[-3.57,11.92,22.5],[-3.6,10.62,21.5],[-3.45,9.31,21.5],[-3.49,8.01,21.5],[-4.29,7,21.5],[-4.89,5.92,21.5],[-4.5,4.67,20.5],[-4.173,3.807,0]] },
    ],
  },
  {
    // 2026-12-05 – 116 m downhill (+60 … −56 m) with three crossings: the way back from the east loop passes under the first
    // descent at (7.8, 10.3), the dive to the south-east under the west bend at (1, 12.7) and under the entry of the east loop
    // at (5.9, 19.5). The ice lake lies on the first bend (seg 2→3), the powder field on the bottom of the U (seg 25→26). The U
    // (pts 22 … 29) is there for the Stollen: it cuts across its open side. The Hochbahn leaves before the east loop and climbs
    // 72 m over three roads to the west leg.
    id: 'howler', name: 'Heulerschlucht-Sprint', planet: 'Ando Prime', theme: 'ice', type: 'sprint', difficulty: 4, setPieces: { icefall: [0.2, 0.6], gate: [0.66] },
    desc: '116 Höhenmeter bergab mit drei Kreuzungen: Eissee, vereiste Klammen, verzweigte Eishöhle, ein Weitsprung über die Klamm und ein Pulverschneefeld im Kessel. Zwei Gabelungen mit je drei Wegen: Brücken links und rechts der Bahn, später eine Schieferschlucht und der Kristallstollen.',
    pts: [[0,0,60,34],[5,0.5,54,30],[8.5,2.5,48,26],[10,6,42,26],[9,9.5,36,26],[6,11.5,30,26],[2.5,11.5,26,26],[0,13.5,22,26],[-0.5,16.5,16,26],[1.5,19,10,26],[5,19.8,6,26],[8.5,18.5,2,26],[10.5,15.5,0,26],[9,12.3,-2,26],[7.2,9.2,-4,26],[5,7,-8,26],[1.5,7.2,-14,26],[-0.8,8.6,-18,26],[-0.8,11,-22,26],[2.2,13.8,-28,26],[3.8,16.3,-31,26],[5.8,17.4,-33,26],[6,21,-36,26],[6.3,24,-38,26],[7.6,26.6,-40,26],[9.6,27.9,-42,26],[14.2,28.2,-44,26],[16.6,27,-46,26],[17.9,24.4,-48,26],[18,21.4,-50,26],[17.4,18.6,-52,28],[18.2,15.6,-54,30],[20.5,13.5,-56,34]],
    canyons: [[0.08, 0.11], [0.19, 0.27], [0.36, 0.36], [0.55, 0.62], [0.9, 0.96]], // (the empty one keeps the dice of the others · 2LW: shorter defiles, high mountains between them)
    ramps: [{ at: 0.27, len: 36, h: 2.6, gap: 44 }, { at: 0.955, len: 36, h: 2.6, gap: 48 }, { at: 0.606, len: 56, h: 6, gap: 118 }], // (the last one: 2LZF, a Weitsprung that costs no tunnel and no side road, found with tools/ci/spruenge.ts. The road falls away behind it: 114 m would be cleared at 80 m/s)
    shortcuts: [],
    obstacles: [[0.15, 0.25, 6], [0.45, 0.55, 6], [0.75, 0.85, 5]],
    arches: 10,
    alts: [
      { kind: 'mine', hw: 13, pts: [[5.81,23.415,0],[6.75,23.53,-37.5],[7.9,23.18,-41],[9.03,22.78,-45.5],[10.22,22.63,-50],[11.38,22.92,-54.5],[12.39,23.56,-58],[13.3,24.34,-60.5],[14.19,25.15,-62],[15.17,25.85,-63],[16.31,26.18,-64.5],[17.43,25.8,-66.5],[18.013,25.116,0]] },
      // 2LT (2026-12-29, found and flown by tools/ci/gabeln.ts): two forks of three ways. Behind the lake a bridge on either side of the road; at the powder field a gorge
      // in the slate and the old mine. The new ones are 17 m wide to each side, 14 to 18 % shorter than the road and three to five seconds faster.
      { kind: 'deck', hw: 17, pts: [[9.33,6.835,0],[8.46,7.19,43],[8.16,7.56,43.7],[7.8,8.01,44.2],[7.3,8.49,44.6],[6.62,8.93,44.8],[5.73,9.29,44.7],[4.66,9.59,44.3],[3.52,9.87,43.7],[2.43,10.22,42.7],[1.52,10.71,41.5],[0.91,11.39,50],[0.62,12.27,61.4],[0.63,13.32,62.6],[0.84,14.46,55],[1.12,15.56,43.6],[1.34,16.51,32.2],[1.236,17.839,0]] },
      { kind: 'deck', hw: 17, pts: [[8.953,8.572,0],[9.62,9.4,37.2],[9.88,10.08,37.5],[10.11,10.93,37.7],[10.2,11.84,37.7],[10.03,12.71,37.5],[9.54,13.45,37.1],[8.71,14.01,36.4],[7.6,14.42,35.4],[6.32,14.74,34.1],[5.03,15.03,32.5],[3.85,15.37,30.6],[2.92,15.83,28.4],[2.26,16.4,25.9],[1.89,17.06,23.3],[1.77,17.74,20.5],[1.85,18.39,17.6],[2.33,19.455,0]] },
      { kind: 'gorge', hw: 17, pts: [[6.938,24.438,0],[8.1,24.27,-32.8],[8.81,24.11,-36.5],[9.67,23.93,-40],[10.6,23.85,-43.2],[11.53,23.99,-46],[12.42,24.37,-48.4],[13.25,24.94,-50.5],[14,25.59,-52.2],[14.68,26.18,-53.7],[15.797,26.978,0]] },
    ],
  },
  {
    // 2026-12-12 – redrawn again (user: the cross was "zu einfach, zu symmetrisch"): a knot with no figure in it. From the grid in the
    // south west along the bottom, a tight corner north, over two viaducts (the cross-drive and the west ear pass below), the north bow
    // with the gas cavern (the first cave on Malastare: five chambers, one branch tube), the methane lake and behind it the Weitsprung
    // (116 m – its far side is a cliff), round the east tip into the Kringel (a clockwise loop with a jump that comes back over its own
    // entry), the cross-drive west (tunnel, under the last diagonal, the Abwurf of 13 m in a canyon, under the first viaduct), the west
    // ear with a jump and the swamp, back east under the first road and down the diagonal over the cross-drive to the grid. Four
    // crossings, each on another height. Nebenstrecken: the Pipeline-Trasse ('deck', a gantry past the south-west corner and over the
    // cross-drive), the Nordklamm ('gorge', the chord of the north bow – cave, lake and Weitsprung stay on the main road) and the
    // Pumpstollen ('mine', a wave through the inside of the west ear: the planner's curve pushed west until it was 1200 m long).
    // The three are waves of R 53–105 m: the main road beside them is slow, a route flown flat out would gain 5 s and more. Straights
    // for the jumps and the Abwurf are four to six control points in one line; corners 2, 16, 21 and 28 of the sketch are sharpened
    // by hand (two helper points 140–180 m from the apex). Two stretches are level (`level`): the road between the two
    // viaducts (the hills of the builder dug a hollow of 29 m between them, and the Pipeline-Trasse met the main road with a kink) and
    // the west ear, which lies low (between the underpass, the jump and the fork of the Pumpstollen the hills left a hollow with a
    // crest, and a pod took off at the fork).
    id: 'methane', name: 'Methan-Derby', planet: 'Malastare', theme: 'malastare', type: 'circuit', difficulty: 4, setPieces: { gate: [0.52], rotor: [0.612], bridge: [0.848] },
    desc: 'Verknotet zwischen Raffinerie und Sumpf: viermal über oder unter der eigenen Bahn, die Gasspeicher-Kaverne im Nordbogen, Weitsprung hinter dem Methansee, der Kringel mit Sprung, Abwurf auf der Querfahrt und der Sprung in den Westbogen – dazu Pipeline-Trasse, Nordklamm und Pumpstollen als Nebenstrecken. An der Nordklamm eine Gabelung mit drei Wegen, der dritte ist eine Hochbahn an Gasblasen.',
    pts: [[12.7,14.29,0,34],[9.19,14.5,0,26],[6.74,14.55,4.5,26],[5.68,14.57,6.5,26],[4.3,14.6,9,26],[4.41,13.22,9.3,26],[4.67,9.92,10,26],[4.94,8.46,11.5,26],[5.21,6.99,13,26],[5.49,4.04,13,26],[7.78,1.69,4,26],[9.38,0.84,2,26],[10.98,0,0,26],[12.9,0.03,0,26],[14.82,0.06,0,26],[16.02,1.35,1,26],[17.23,2.65,2,26],[19.42,4.67,2,26],[20.4,5.59,2,26],[21.39,6.51,2,26],[22.37,7.43,2,26],[21.18,10.4,-6,26],[21.48,12.59,-6,26],[22.79,15.21,-2,26],[25.41,16.25,4,26],[26.66,15.23,6.4,26],[27.5,14.55,8,26],[27.32,13.33,8,26],[27.13,12.12,8,26],[26.95,10.9,8,26],[25.01,10.49,14,26],[22.66,10.89,17,26],[19.25,11.02,16,26],[17.37,9.64,9.2,26],[16.5,9,6,26],[15.59,9.58,2,26],[13.75,10.75,-6,26],[10.87,10.36,-6,26],[9.46,10.59,-6.5,26],[8.05,10.82,-7,26],[6.65,11.05,-7.5,26],[5.24,11.28,-8,26],[2.75,11.67,-16.5,26],[1.86,11.03,-16.5,26],[0.97,10.38,-16.5,26],[0.07,9.74,-16.5,26],[-0.82,9.09,-16.5,26],[-1.71,8.45,-16.5,26],[-1.4,5.47,-16.5,26],[0.45,5.08,-16.5,26],[1.5,4.86,-16.5,26],[2.58,4.86,-16.7,26],[3.93,4.86,-17,26],[7.2,4.99,-9,26],[9.3,6.96,8,26],[10.87,9.05,18,26],[12.97,12.06,18,26],[15.06,13.24,8,26],[15.98,14.68,2,26],[14.67,15.6,0,26]],
    canyons: [[0.3, 0.335], [0.655, 0.7], [0.933, 0.958]],
    ramps: [{ at: 0.335, len: 56, h: 6, gap: 116 }, { at: 0.48, len: 36, h: 3, gap: 70 }, { at: 0.742, len: 36, h: 3, gap: 70 }],
    drops: [{ at: 0.657, h: 13, rise: 220 }],
    level: [[0.03, 0.165], [0.699, 0.826]],
    cave: { len: 650, depth: 10, chambers: 5, at: 0.225 },
    tunnels: { n: 3 },
    shortcuts: [],
    obstacles: [[0.395, 0.425, 4], [0.94, 0.962, 4]],
    arches: 6,
    alts: [
      { kind: 'deck', hw: 17, pts: [[7.516,14.539,0],[6.75,14.02,5],[5.8,13.26,9],[5.64,12.68,12.9],[5.38,12.12,17.2],[5.31,11.48,20.7],[5.7,10.96,22],[6.12,10.48,21.7],[6.13,9.83,21],[6.12,9.22,20],[6.2,8.62,19],[5.71,7.51,17.5],[5.237,6.676,0]] },
      { kind: 'gorge', hw: 13 /* (2MR: wider, and the cavern loses its branch tube) */, pts: [[7.174,2.16,0],[8.09,2.14,15.5],[9.25,2.28,13.5],[10.06,2.34,12.5],[10.82,2.63,11.5],[11.53,3.05,10.4],[12.36,3.07,9],[13.2,3.09,7.8],[13.89,3.55,6.8],[14.58,4.02,5.4],[15.4,4.09,4.2],[16.23,4.19,3.2],[16.89,4.71,2.2],[17.53,5.24,0.9],[18.34,5.39,-0.4],[19.15,5.59,-1.4],[19.73,6.2,-2.4],[20.32,6.75,-3.6],[20.98,7.2,-5],[21.59,8.19,-6.5],[21.72,9.096,0]] },
      { kind: 'mine', hw: 17, pts: [[1.533,10.791,0],[1.19,9.94,-20.6],[0.86,9.32,-20.6],[0.31,8.89,-20.6],[-0.34,8.5,-20.7],[-0.36,7.71,-20.7],[-0.02,7.1,-20.8],[-0.02,6.41,-20.8],[0.44,5.78,-20.8],[1.2,5.8,-20.9],[1.89,5.72,-20.9],[2.49,5.35,-20.9],[3.258,4.856,0]] },
      // (2MV, 2026-12-31: the third way at the fork of the Nordklamm, a high road over the cavern. Found with gabeln.ts: 3.1 instead of 3.6 km, flown by a rival)
      { kind: 'deck', hw: 17, hug: true, pts: [[5.946,3.338,0],[7.28,3.04,12.8],[7.99,3.04,12.1],[8.65,3.17,11.4],[9.32,3.32,10.7],[10.04,3.44,9.9],[10.84,3.49,10.5],[11.72,3.48,22.3],[12.61,3.47,34.1],[13.44,3.57,42.2],[14.14,3.9,41.3],[14.64,4.53,40.4],[14.91,5.5,28.9],[14.98,6.77,40.3],[14.94,8.22,52.1],[14.88,9.7,60.3],[14.95,11.02,55.3],[15.23,12.03,43.5],[15.78,12.67,31.7],[16.62,12.9,20],[17.64,12.86,8.2],[18.75,12.71,-3.6],[19.77,12.65,-15.3],[20.58,12.89,-27],[21.421,14.032,0]] },
    ],
  },
  {
    // 2026-12-05 – rebuilt: down from the orbital deck into the pit. The loop crosses its own road at (15, 7.4): the leg 4→5 runs
    // below (-13 m), the leg 12→13 above it (+17 m).
    id: 'executioner', name: 'Henker-Sprint', planet: 'Oovo IV', theme: 'oovo', type: 'sprint', difficulty: 5, setPieces: { gate: [0.2, 0.62], rotor: [0.9] },
    desc: 'Vom Orbitaldeck durch den Gefangenentransfer von Block 12 hinab in die Grube. Zwei Schwerelosigkeitsröhren, drei Abgrundsprünge, ein alter Stollen und hinter der Kreuzung eine Gabelung mit vier Wegen: Bahn, zwei Klammen und die Hochbahn.',
    pts: [[0,0,0,34],[5,0,-2,30],[9.5,0.8,-6,26],[13,3,-10,26],[15,7,-13,24],[14.5,11,-12,21],[11.5,14,-6,21],[7.5,14.5,0,21],[4.5,12,6,20],[4.0,10.2,8,24],[4.2,8.4,10,24],[7,6.2,14,26],[11,6.6,18,26],[17.5,8.5,14,20],[20.5,11.5,6,21],[21,15.5,-2,21],[18.5,18.5,-10,20],[19.5,21.5,-16,20],[23,22.5,-22,21],[27,21,-26,23],[30.5,22.5,-30,25],[34,25,-34,34]],
    canyons: [[0.05, 0.14], [0.47, 0.54], [0.8, 0.86]], tunnels: { n: 3, keep: [[0.597, 0.634]] },
    ramps: [{ at: 0.31, len: 36, h: 2.6, gap: 46 }, { at: 0.7, len: 36, h: 2.6, gap: 50 }, { at: 0.93, len: 30, h: 2.3, gap: 40 }],
    shortcuts: [], // (the two Nebenstrecken are the choices of this track; a builder-found chord would run through the merge of the gallery)
    obstacles: [[0.16, 0.22, 6], [0.86, 0.92, 6]],
    alts: [
      { kind: 'mine', hw: 17, pts: [[14.25,11.77,0],[13.13,12.34,-13],[12.25,12.5,-14],[11.07,12.3,-16],[9.85,11.86,-18],[8.6,11.55,-19],[7.4,11.75,-19],[6.3,12.0,-18],[5.5,11.75,-16],[4.85,11.15,-13],[3.99,10.07,0]] },
      { kind: 'deck', hw: 17, pts: [[21.33,14.77,0],[21.6,16.3,-5],[22.1,17.5,0],[22.75,18.8,3],[22.9,20.3,5],[22.65,21.6,6],[22.5,22.7,6.5],[22.6,23.9,4],[23.3,24.85,-2],[24.6,25.25,-11],[25.9,24.9,-21],[27.0,24.1,-31],[27.9,23.3,-41],[29.49,22.45,0]] },
      // (2QB: found and flown with tools/ci/gabeln.ts. Behind the crossing the pit divides: two gorges, the old high road and the course itself, four ways side by side)
      { kind: 'gorge', hw: 17, pts: [[19.345,10.964,0],[20.51,10.75,-14.8],[21.29,10.61,-17.2],[22.2,10.44,-19.5],[23.21,10.27,-21.8],[24.28,10.12,-24],[25.37,10.03,-26.2],[26.43,10.02,-28.3],[27.41,10.13,-30.3],[28.28,10.38,-32.3],[29.01,10.81,-34.2],[29.59,11.41,-36],[29.99,12.18,-37.8],[30.24,13.11,-39.4],[30.34,14.18,-41],[30.32,15.33,-42.5],[30.24,16.54,-43.9],[30.12,17.75,-45.3],[30.02,18.9,-46.6],[29.97,19.96,-47.9],[30.02,20.87,-49.1],[30.19,21.59,-50.3],[30.84,22.645,0]] },
      { kind: 'gorge', hw: 17, pts: [[21.029,12.188,0],[22.08,12.65,-23.1],[22.86,12.71,-25.1],[23.85,12.66,-27.2],[24.98,12.53,-29.1],[26.17,12.4,-31],[27.31,12.33,-32.8],[28.3,12.38,-34.5],[29.08,12.6,-36.1],[29.59,13.01,-37.5],[29.81,13.64,-38.9],[29.76,14.45,-40.1],[29.48,15.42,-41.2],[29.05,16.48,-42.2],[28.55,17.56,-43.1],[28.07,18.6,-43.9],[27.71,19.52,-44.7],[27.53,20.27,-45.4],[27.592,21.514,0]] },
    ],
    arches: 6,
  },
  {
    // 2026-12-05 – new: the sprint on Mustafar, 122 m down the flank of the volcano with four crossings. Loop 1 (pts 3 … 12)
    // comes back under the start leg; loop 2 (pts 15 … 24) is the rim of a crater and dives under its own road; after the lava lake
    // (seg 27→28, the longest open segment: the builder gives the lake to the longest) the road turns back and runs across the crater
    // floor, under the rim road twice – in the middle of seg 16→17 and of seg 20→21. The ash field lies on the east rim of the crater
    // (seg 18→19); it is a wide flat only because no neighbouring segment comes within 135 m of another road. All x and z are the
    // drawn layout × 0.93 (the builder adds a meander to every segment of 330 m and more).
    // Nebenstrecken: a Seitenschlucht straight through loop 1 (the main road beside it runs through the cave), and the Hochbahn over
    // the crater rim instead of the tunnel under it.
    id: 'ashfall', name: 'Aschefall-Sprint', planet: 'Mustafar', theme: 'lava', type: 'sprint', difficulty: 4, setPieces: { boulder: [0.56], arch: [0.52], rotor: [0.62], gate: [0.9] },
    desc: '122 Höhenmeter die Vulkanflanke hinab mit vier Kreuzungen: Kraterrand mit Aschefeld, Lavasee und der Durchstich über den Kraterboden – dazu eine Seitenschlucht an der Höhle vorbei und die Hochbahn über den Kraterrand als Nebenstrecken.',
    pts: [[0.0,0.0,70,34],[3.53,0.28,66,30],[6.14,1.4,60,26],[8.0,3.35,54,26],[8.46,5.77,50,26],[8.56,8.0,48,26],[8.0,10.04,46,26],[6.42,11.72,42,26],[3.91,12.18,38,26],[2.05,10.6,34,26],[1.86,8.18,31,26],[3.07,5.95,29,26],[4.74,3.91,27,26],[6.7,2.05,26,26],[8.74,0.19,24,26],[10.97,-1.12,20,26],[13.58,-1.12,15,26],[16.37,0.19,10,26],[17.21,2.42,7,26],[17.02,6.14,3,26],[15.07,7.81,-1,26],[12.46,7.81,-5,26],[11.07,5.95,-9,26],[11.25,3.53,-13,26],[12.28,0.74,-17,26],[12.65,-2.05,-20,26],[14.69,-4.0,-24,26],[17.11,-4.84,-28,26],[21.76,-4.56,-30,26],[23.16,-2.7,-31,26],[21.86,-0.84,-32,26],[19.34,-0.84,-33,26],[16.74,-1.86,-34,26],[14.32,0.37,-35,26],[13.86,3.16,-36,26],[13.76,5.77,-37,26],[13.58,8.93,-39,26],[14.14,11.35,-42,26],[16.18,12.65,-45,26],[18.97,12.83,-48,28],[22.13,12.65,-52,34]],
    canyons: [[0.06, 0.1], [0.27, 0.33], [0.6, 0.66], [0.9, 0.96]],
    ramps: [{ at: 0.38, len: 36, h: 2.6, gap: 44 }, { at: 0.97, len: 36, h: 2.6, gap: 48 }],
    shortcuts: [],
    obstacles: [[0.12, 0.2, 6], [0.44, 0.52, 6], [0.76, 0.84, 5]],
    arches: 8,
    hazards: [[0.08, 0.94, 10]],
    alts: [
      { kind: 'gorge', hw: 17, pts: [[6.54,11.613,0],[5.59,11.68,30],[4.41,11.21,30.5],[4,10.05,31],[4.44,8.84,31.5],[5.02,7.68,31.5],[5.41,6.46,32],[5.46,5.17,32.5],[5.41,3.89,33],[5.586,2.991,0]] },
      { kind: 'deck', hw: 17, pts: [[22.725,-1.636,0],[22.58,-0.71,-11.5],[22.2,0.38,-13.5],[21.51,1.29,-10],[20.48,1.79,2],[19.34,1.97,13.5],[18.19,2.05,25],[17.6,2.11,25],[17.05,2.21,25.5],[16.49,2.37,26.5],[15.97,2.62,24.5],[15.14,3.41,12.5],[14.62,4.43,1],[14.23,5.52,-10.5],[13.788,6.378,0]] },
      // (2NR: a second canyon and a second high road, both flown by a rival. Found with tools/ci/gabeln.ts)
      { kind: 'gorge', hw: 17, pts: [[14.105,-3.505,0],[15.24,-3.44,-41.6],[15.93,-3.09,-40.1],[16.76,-2.74,-38.5],[17.76,-2.65,-36.6],[18.87,-2.84,-34.5],[19.97,-3.13,-32],[20.92,-3.23,-29.2],[21.58,-2.96,-26.1],[21.91,-2.35,-22.7],[21.93,-1.65,-19.2],[21.365,-0.711,0]] },
      { kind: 'deck', hw: 17, pts: [[16.938,6.632,0],[15.84,6.94,18.5],[15.21,6.89,17.2],[14.4,6.76,15.7],[13.38,6.61,20],[12.26,6.42,32.2],[11.23,6.11,34.7],[10.53,5.56,30.3],[10.31,4.7,21.6],[10.56,3.58,9.4],[11.11,2.41,-2.8],[11.65,1.45,-14.9],[12.283,0.434,0]] },
    ],
  },
  {
    // 2026-12-12 – redrawn again (user: the crown was "zu einfach, zu symmetrisch" – it looked like its name): a nested lap with no
    // figure in it. From the grid in the west round the narrow west bow (swamp), an S through the middle to the south-west (two tight
    // corners, two viaducts over the later road), over a third viaduct to the Weitsprung (116 m – its far side is a cliff), the south
    // loop with the gravel flat and a jump, a second S back through the middle (under the first one twice), the Abwurf (15 m) into the
    // east bow with the root cave (six chambers, two branch tubes) and its bays, and from the east under the own road back to the grid.
    // Four crossings, each on another height. Nebenstrecken: the Kronenpfad ('deck', a wave of R 60–100 m through the inside of the
    // east bow – the main road is slow there, a route flown flat out would gain 8 s), the Wurzelstollen ('mine') across the south loop
    // and the Farnklamm ('gorge') past the first S. Corners 6, 8, 17 and 23 are sharpened by hand (two helper points 180 m from the
    // apex): bends of R 250–500 m are flown flat out. The points come from the approved sketch and were tuned by hand.
    id: 'canopy', name: 'Kronendach-Ring', planet: 'Baroonda', theme: 'jungle', type: 'circuit', difficulty: 4, setPieces: { arch: [0.235], boulder: [0.56] },
    desc: 'Verschlungen unter dem Blätterdach: zweimal im S quer durch die Mitte, viermal über oder unter der eigenen Bahn, Weitsprung über die Schlucht, Abwurf in den Ostbogen und der Kalksteindom, in den Licht und Regen fallen – davor eine Gabelung mit drei Wegen (Nordsteg und Kronenpfad), dazu Wurzelstollen und Farnklamm.',
    pts: [[1.84,11.05,-2,31],[0,8.39,0,20],[0.2,5.12,2,20],[2.25,2.25,6,20],[4.71,1.43,12,20],[6.75,2.87,22,20],[9.02,4.27,24.6,20],[10.2,5,26,20],[9.52,6.2,25.2,20],[8.39,8.19,24,20],[8.12,9.83,19.6,20],[7.9,11.2,16,20],[6.52,11.12,16,20],[5.32,11.05,16,20],[4.09,12.49,18,20],[1.12,15.17,18,20],[1.23,17.19,8,20],[3.28,19.65,-4,20],[6.75,20.26,-4,20],[8.59,19.86,-4,20],[10.44,19.45,-4,20],[12.23,18.8,3,20],[13.71,17.6,10,20],[14.32,16.51,13.8,20],[15,15.3,18,20],[13.92,14.44,20.6,20],[12.49,13.3,24,20],[12.08,10.85,18,20],[10.64,9.01,6,20],[8.39,8.19,-8,20],[6.35,7.37,-8,20],[5.5,6.56,-6.6,20],[4.5,5.6,-5,20],[5.28,4.46,-5.8,20],[5.53,4.09,-6,20],[6.75,2.87,-10,20],[10.8,-0.8,-8,20],[12.2,-0.78,-8,20],[13.6,-0.75,-8,20],[15.35,0.82,-6,20],[17.81,2.87,-8,20],[17.4,5.53,-10,20],[19.45,7.37,-8,20],[20.47,10.03,-4,20],[18.63,12.28,0,20],[15.97,11.87,0,20],[14.12,12.28,-4,20],[12.49,13.3,-6,20],[10.23,14.12,-6,20],[7.98,14.94,-6,20],[5.73,14.12,-10,20],[4.09,12.49,-12,20]],
    canyons: [[0.1, 0.128], [0.555, 0.6], [0.94, 0.968]],
    ramps: [{ at: 0.272, len: 56, h: 6, gap: 116 }, { at: 0.4, len: 36, h: 3, gap: 70 }, { at: 0.915, len: 36, h: 3, gap: 74 }],
    drops: [{ at: 0.64, h: 15 }],
    cave: { len: 320, depth: 8, chambers: 3, at: 0.777 } /* (2OB: between the two places where the northern way crosses over; the old one, 640 long, lay right under both) */,
    tunnels: { n: 2 },
    shortcuts: [],
    obstacles: [[0.5, 0.53, 4], [0.66, 0.685, 4], [0.945, 0.968, 4]],
    arches: 8,
    alts: [
      // (2OB, 2026-12-29: three ways out of one glade, before the cave: the ring goes down into it, one way runs on trunks round the north, the other through the crowns in the south)
      { kind: 'deck', hw: 17, pts: [[11.619,-0.855,0],[12.45,-0.04,5.1],[12.63,0.7,6.7],[12.67,1.65,8.2],[12.68,2.71,9.6],[12.78,3.8,10.9],[13.09,4.85,11.9],[13.65,5.81,12.8],[14.48,6.65,13.5],[15.53,7.37,13.9],[16.68,8,14],[17.81,8.58,13.9],[18.8,9.16,14.8],[19.55,9.76,26.5],[20.01,10.38,29.5],[20.16,11.01,28.2],[20.05,11.6,16.5],[19.72,12.1,9.1],[19.26,12.46,7.8],[18.089,12.614,0]] },
      { kind: 'deck', hw: 17, pts: [[14.25,-0.342,0],[15.45,0.04,-11.5],[15.96,0.62,-8.9],[16.4,1.42,-1.6],[16.82,2.34,5.1],[17.3,3.29,6.8],[17.88,4.22,13.9],[18.56,5.06,9.2],[19.3,5.82,-0.9],[20.01,6.51,-4],[20.59,7.17,-5.4],[20.92,7.83,-7.2],[20.719,9.041,0]] },
      { kind: 'mine', hw: 17, pts: [[1.13,16.692,0],[1.81,17.33,9.5],[2.97,17.85,8.5],[4.22,18.13,7],[5.49,18.3,5.5],[6.76,18.4,5.5],[8.04,18.45,6.5],[9.32,18.47,9],[10.6,18.46,11.5],[11.88,18.42,13],[12.791,18.435,0]] },
      { kind: 'gorge', hw: 17, pts: [[4.438,1.33,0],[4.85,2.12,21.5],[4.74,3.29,22],[4.26,4.38,23],[3.79,5.47,23.5],[3.73,6.63,24],[4.55,7.45,25],[5.64,7.93,25.5],[6.74,8.39,26],[7.65,9.13,27],[8.109,9.924,0]] },
    ],
  },
  {
    // 2026-12-19 – redrawn (user: the horseshoe was "zu einfach, zu symmetrisch"): a crooked atoll, and no figure in it. From the grid on
    // the reef crest in the west over the own west flank (a viaduct) down into the lagoon; 433 m east-south-east (the fork of the
    // Riffsteg) and into the deep-sea tube (`seaTube`: 1.29 km, 41 m under the sea at its deepest, a glass dome of 38 m in its middle)
    // that runs round the north of the lagoon island – left, then right – and comes up on the island's east shore, heading south (the
    // merge of the Riffsteg). West over the water of the south shore (sea flat 1), a U-turn on the water and east again: jump 1, out to
    // the open sea under the final descent, the east hook with the Weitsprung over the surf (114 m, heading south), back west under the
    // final descent a second time (the hook closes in a corner), the Abwurf from the reef edge (13 m), the fork of the Riffkanal, round the tip of the spit on the water
    // (sea flat 2) and up its west shore. The west flank with a kink – out to the right and back in a corner – (the merge of the Riffkanal), under the own entry, 416 m north-east
    // (the fork of the Lagunenröhre), up to the cape (46 m over the lagoon), the bay with a corner at its bottom, the second, tighter cape and down the east flank (the
    // merge of the Lagunenröhre); an S with a corner up to the viaduct over the outward road, a second S inside the hook, the viaduct over the south side,
    // down, the jump before the finish. Three crossings, all three open viaducts (the builder's rule for Aquilaris).
    // Heights by hand, `level` over the whole lap (a ramp, an Abwurf, a fork and a sea tube of 51 m need the road they were measured
    // on). The lagoon roads lie 10 m above the sea (sea level = mean height − 24 m: the north side is raised to 46 m for it) – from
    // there the deep-sea tube needs ramps of 464 m at 9 m per metre of depth; the builder's own two short sea tubes find no free 800 m
    // any more and are gone. Straights of three parts (414 m and more, exactly straight between the two inner points) carry the forks,
    // the Weitsprung, the Abwurf and the finish jump; straights of two parts (305–330 m) the merges and jump 1.
    // Nebenstrecken: the Riffsteg ('deck': a gantry over the lagoon south of the tube, a flat S into the east shore), the Riffkanal
    // ('gorge': from the south side in a double S across the base of the spit into the west flank, behind its kink – 1.93 km for 2.2 km) and
    // the Lagunenröhre ('tube': from the north-west under the lagoon, between the bay of the north side and the apex of the deep-sea
    // tube, in a flat S into the east flank – 1.65 km under glass). Swing bridge, lock gate and rotor stand outside the three bypassed stretches.
    // Second pass the same day: six bends drawn as corners (hook, west flank, bay, second cape, east flank) – bends under 150 m on 5 % of
    // the lap instead of 2 %; the Riffkanal got its second S for it (the main road round the spit became slower, the gain was 6–7 s).
    id: 'reef', name: 'Hufeisenriff-Sprint', planet: 'Aquilaris', theme: 'aquilaris', type: 'sprint', difficulty: 4, setPieces: { bridge: [0.288], gate: [0.845], rotor: [0.9] },
    desc: 'Ein schiefes Atoll: über das Riff in die Lagune, durch die Tiefseeröhre mit Glaskuppel um die Laguneninsel, eine Kehre auf dem Wasser, Weitsprung über die Brandung am Osthaken, Abwurf von der Riffkante, dann außen herum – Landzunge, Kap und Bucht – und zweimal über die eigene Spur hinunter ins Ziel. Dazu Riffsteg, Riffkanal und Lagunenröhre als Nebenstrecken.',
    pts: [[0,7.05,33.3,34],[1.48,7.05,33.3,32],[2.96,6.87,33.3,23],[4.26,6.18,30,21],[5.31,5.31,21.7,21],[6.53,5.22,12.5,21],[7.57,5.6,8.6,21],[8.61,5.97,4.7,21],[9.66,6.35,0.8,21],[10.88,6.18,0,21],[12.01,5.48,0,21],[12.96,4.52,0,21],[14.27,4,0,21],[15.57,4.44,0,21],[16.27,5.31,0,21],[16.44,6.44,0,21],[16.44,7.7,0,21],[16.44,8.96,0,21],[16.09,10.09,0,34],[15.05,10.61,-0.8,44],[13.66,10.7,-1.7,44],[12.18,10.7,-1.7,44],[11.22,11.28,-1.7,44],[11.28,12.4,-1.7,44],[12.26,12.87,-0.8,40],[13.4,12.88,0,30],[14.53,12.88,0.8,21],[15.75,12.79,0.8,21],[16.96,12.7,0.8,21],[18.1,12.35,1.7,21],[19.23,11.92,2.5,21],[20.45,11.57,3.3,21],[21.58,11.74,4.2,21],[22.36,12.53,4.2,21],[22.62,13.66,4.2,21],[22.62,14.79,4.2,21],[22.62,15.92,4.2,21],[22.62,17.05,4.2,21],[22.53,18.36,4.2,21],[21.32,18.7,4.2,21],[20.1,18.75,4.2,21],[18.79,18.44,4.2,21],[17.72,18.24,4.2,21],[16.65,18.04,4.2,21],[15.57,17.84,4.2,21],[14.4,17.66,4.2,21],[13.31,17.88,4.2,21],[12.27,18.4,4.2,21],[11.31,18.89,3.9,21],[10.35,19.39,3.6,21],[9.4,19.88,3.3,21],[8.27,20.58,2.5,36],[7.05,20.79,-1.7,44],[5.92,20.45,-1.7,44],[5.05,19.66,-1.7,44],[4.48,18.62,-1.7,44],[4.18,17.4,1.7,36],[4.7,16.27,3.3,21],[5.39,15.14,4.2,21],[6,14.09,5,21],[5.05,13.22,5.8,21],[4.61,12.09,6.7,21],[4.65,10.92,7.5,21],[4.7,9.74,8.3,21],[4,8.7,9.2,21],[3.57,7.48,10,21],[3.74,6.22,10,21],[4.44,5.05,10.4,21],[5.39,3.74,10.8,21],[6.15,2.99,11.4,21],[6.9,2.23,11.9,21],[7.66,1.48,12.5,21],[8.7,0.52,18.3,21],[10.01,0,25.8,21],[11.22,0.7,32.5,21],[11.88,1.7,36.7,21],[12.7,2.44,38.3,21],[13.83,1.83,37.5,21],[14.7,0.87,34.2,21],[15.83,0.17,29.2,21],[17.05,0,24.2,21],[18.01,0.78,19.2,21],[18.79,1.57,16.7,21],[19.49,2.44,15,21],[19.75,3.61,15.4,21],[20.01,4.79,15.8,21],[20.45,5.92,17.5,21],[20.97,7.05,20,21],[20.01,7.92,22.5,21],[19.05,8.79,25,21],[19.14,10.09,28.3,21],[19.92,11.48,31.7,21],[20.79,12.62,31.7,21],[21.4,13.83,31.7,21],[21.23,15.14,31.7,21],[20.53,16.18,31.7,21],[20.27,17.49,31.7,21],[20.53,18.88,31.7,21],[20.45,20.1,27.5,21],[19.66,21.05,21.7,21],[18.27,21.62,15.8,21],[17.2,21.66,15.6,21],[16.12,21.71,15.3,21],[15.05,21.75,15,30],[13.83,21.75,15,34]],
    canyons: [[0.04, 0.058], [0.55, 0.578], [0.68, 0.712], [0.815, 0.85]],
    ramps: [{ at: 0.2606, len: 36, h: 3, gap: 70 }, { at: 0.334, len: 56, h: 6, gap: 114 }, { at: 0.957, len: 36, h: 3, gap: 75 }],
    drops: [{ at: 0.4035, h: 13, rise: 200 }],
    level: [[0.03, 0.985]],
    seaTube: { at: 0.1135, len: 1300, dome: 38 },
    shortcuts: [],
    obstacles: [[0.425, 0.445, 5], [0.596, 0.612, 3], [0.812, 0.832, 4], [0.945, 0.963, 4]],
    arches: 8,
    alts: [
      { kind: 'deck', hw: 17, pts: [[7.934,5.729,0],[8.72,6.52,9],[9.95,6.98,11],[11.27,7.18,12],[12.62,7.02,12],[13.84,6.64,11],[14.9,6.52,9],[15.82,6.94,5],[16.443,7.95,0]] },
      { kind: 'gorge', hw: 17, pts: [[10.975,19.066,0],[9.787,18.943,5],[8.613,18.618,5.2],[7.612,17.922,5.5],[6.96,16.878,5.8],[7.308,15.704,6.1],[8.091,15.138,6.4],[8.744,14.477,6.7],[8.987,13.546,7],[8.439,12.763,7.2],[7.673,12.632,7.4],[6.612,12.659,7.6],[5.275,11.824,8],[4.659,10.801,0]] },
      { kind: 'tube', hw: 17, pts: [[6.412,2.723,0],[7.581,2.479,0],[8.874,2.871,0],[10.179,2.393,0],[11.484,2.784,0],[12.789,3.567,0],[14.094,3.132,0],[15.399,2.48,0],[16.704,2.218,0],[17.922,2.393,0],[18.92,2.894,0],[19.775,3.728,0]] },
      // (2PB: a fork of three ways over the cape, found and flown with tools/ci/gabeln.ts)
      { kind: 'gorge', hw: 17, pts: [[9.073,0.296,0],[9.77,-0.43,23.4],[10.4,-0.68,22.5],[11.22,-0.89,21.7],[12.16,-1.06,21.3],[13.18,-1.17,21.3],[14.21,-1.2,21.6],[15.2,-1.14,22.3],[16.08,-0.96,23.4],[16.79,-0.66,24.6],[17.534,0.31,0]] },
      { kind: 'deck', hw: 17, pts: [[10.79,0.344,0],[11.81,0.53,49.6],[12.53,0.64,61.1],[13.46,0.77,72.6],[14.54,0.94,77.3],[15.7,1.17,73.6],[16.87,1.5,62],[17.99,1.94,50.5],[19.02,2.5,53.4],[19.9,3.18,53.3],[20.62,3.93,47],[21.16,4.74,36.7],[21.51,5.54,34.9],[21.66,6.28,32.9],[21.62,6.9,30.8],[21.37,7.35,28.4],[20.361,7.658,0]] },
    ],
  },
  {
    // 2026-12-19 – redrawn (user: the hexagon with its two helices was "zu einfach, zu symmetrisch" – 51 % straights): a mountain, and no
    // figure in it. From the grid in the south the road runs west into the south-west hook (the mirror lake on its outer arc) and climbs
    // three legs, each a storey higher: leg 1 east (a viaduct over the descent, jump 1 at its end), the east hairpin inside the rock (the
    // Kehrtunnel – `tunnels.at`), leg 2 west (a viaduct), the west turn across the plateau (the crystal field), leg 3 east (a viaduct, the
    // Abwurf of 14 m behind the merge of the gantry). Under the ridge road into the summit loop: the Kristalldom, 1.3 km of cave in six
    // chambers with one branch tube; the loop has a dent in its south side, its east and west side are gentle (a branch tube gets a kink
    // on the inside of a bend). Out of the cave over the own road, north along the east flank, west along the ridge with the Weitsprung
    // (114 m) and the ridge tunnel, and then the plunge: 920 m in one line – level at its top with the Abwurf of 13 m, 2.5 % down in
    // its landing zone, 6.5 % below it –, under leg 3; the
    // descent winds on south under leg 2 and leg 1, jump 2, the last S. Four crossings, two of them tunnels through the mountain.
    // Nebenstrecken: the Splitterklamm ('gorge': an S with a hairpin through the inside of the hook, 1.5 km for 2.2 km), the Gratbahn
    // ('deck': from leg 2 along the terrace between storeys 2 and 3, over the descent, on to leg 3 – 1.4 km for 2.0 km; the sheet had it
    // end at the summit, but only a gantry may cross a road, and it would have had to pass 30 m over the ridge approach and come down
    // 25 %) and the Prismenstollen ('mine': an arc under the north flank from the east flank to the plunge – it passes the Weitsprung and
    // the second Abwurf). `level`: the whole mountain – three storeys lie within 600 m of each other, every one keeps its height; the cave
    // dips 3 m only (10 m are 13 % at each mouth, too steep inside a level range). The hook, the west turn and the summit loop are
    // drawn with segments under 330 m (no meander of the builder) but for the lake arc; the west turn is the longest free segment
    // (303 m), so the crystal field lies on the plateau and not behind jump 2.
    // Abwürfe: the road is level through the climb before the edge (the builder adds the climb, behind the edge the drawn profile goes
    // on) and falls 3 % at most in the 230 m behind it – on a steeper landing zone the flight with boost passes 200 m. The bump of the
    // crossing under the ridge road still tilts the landing zone of the first one: 14 m there, not 15.
    id: 'prism', name: 'Prismen-Ring', planet: 'Ilum', theme: 'crystal', type: 'circuit', difficulty: 4, setPieces: { gate: [0.148], rotor: [0.499], arch: [0.6] },
    desc: 'Ein Berg aus Kristall: drei Kehren hinauf, jede eine Etage höher, die Gipfelschleife durch den Kristalldom, Weitsprung auf dem Grat und der Sturz quer unter allen drei Kehren hindurch – dazu Splitterklamm, Gratbahn und Prismenstollen als Nebenstrecken.',
    pts: [[12.99,17.01,0,34],[10.3,17.4,0,24],[8.9,17.4,0,24],[7.5,17.4,0,24],[6.1,17.4,0,24],[3.75,18,0,24],[1.2,17,0,24],[0.2,14.3,1.7,24],[1.5,12.7,5.8,24],[4,12.9,10.8,24],[5.07,13,13.1,24],[6.13,13.11,15.3,24],[7.2,13.21,17.5,24],[9.91,14.11,25,24],[11.02,13.64,26.7,24],[12.13,13.17,28.3,24],[13.24,12.7,30,24],[14.6,11.35,31.7,24],[13.5,9.85,33.3,24],[10.46,9.59,34.2,24],[8.7,10.3,35.8,24],[7.63,10.23,36.7,24],[6.57,10.17,37.5,24],[5.5,10.1,38.3,24],[3.65,8.75,40,24],[3.65,6.42,44.2,24],[5.2,5.2,47.5,24],[7.4,5.15,50,24],[9.9,5.4,50,24],[10.95,5.18,42.9,24],[12,4.97,36.2,24],[13.05,4.75,35.4,24],[14.12,4.83,35.4,24],[15.18,4.92,35.4,24],[16.25,5,32.1,24],[17.9,5.1,25.8,24],[20.04,6.15,26.7,24],[20.47,7.38,28.1,24],[20.9,8.6,29.6,24],[20.4,10.4,32.5,24],[19.3,10.3,35,24],[18.4,11.2,37.5,24],[17,10.8,41.7,24],[16.45,9.7,44.6,24],[15.9,8.6,47.5,24],[16.17,7.38,50.8,24],[16.43,6.15,54.2,24],[17.15,4.79,58.3,24],[17.22,3.71,57.9,24],[17.28,2.64,57.5,24],[17.35,1.56,57.1,24],[17,-0.6,55,24],[15.6,-2,53.8,24],[14.47,-2,53.4,24],[13.35,-2,53.1,24],[12.22,-2,52.8,24],[11.1,-2,52.5,24],[9.85,-1.65,48.3,24],[9.26,-1.1,45,24],[9.08,0.02,45,24],[8.87,1.28,43.3,24],[8.69,2.4,40.2,24],[8.52,3.45,32.9,24],[8.35,4.5,25.4,24],[8.12,5.9,18.8,24],[8.47,6.88,16.7,24],[9.73,8.14,11.2,24],[10.09,9.72,3.3,24],[9.73,11.22,1.7,24],[8.47,12.12,-1.7,24],[7.92,13.48,-5.8,24],[8.47,15.02,-4.2,24],[10.28,15.74,-2.5,24],[11.61,15.5,-1.9,24],[12.93,15.26,-1.4,24],[14.26,15.02,-0.8,24],[15.35,15.38,-0.4,24],[16.43,15.74,0,24],[17.15,17.55,0,24],[15.7,18.45,0,24]],
    canyons: [[0.235, 0.272], [0.7125, 0.733]],
    ramps: [{ at: 0.222, len: 36, h: 3, gap: 70 }, { at: 0.67, len: 56, h: 6, gap: 114 }, { at: 0.9, len: 36, h: 3, gap: 75 }],
    drops: [{ at: 0.448, h: 14, rise: 156 }, { at: 0.715, h: 13, rise: 240 }], // (2RB: 260 until the high road at the summit joined 160 m before the first edge)
    level: [[0.02, 0.94]],
    cave: { len: 700, depth: 3, chambers: 6, at: 0.53 },
    tunnels: { n: 2, long: [560,330], at: [0.259,0.7225] },
    shortcuts: [],
    obstacles: [[0.342, 0.378, 6], [0.804, 0.82, 3], [0.935, 0.96, 4]],
    arches: 6,
    alts: [
      { kind: 'gorge', hw: 17, pts: [[7.957,17.4,0],[7.01,16.52,-1],[6.57,15.64,-2.6],[6,14.82,-4],[5.14,14.4,-5],[4.05,14.42,-5.6],[2.92,14.61,-6],[1.99,14.63,-5],[1.4,14.35,-1.6],[1.13,13.88,2.2],[1.171,12.895,0]] },
      { kind: 'deck', hw: 17, pts: [[7.3,10.2,0],[6.5,9.75,45],[5.6,8.95,46],[5.15,7.9,47],[5.5,6.95,48],[6.6,6.6,49.5],[8,6.5,50.5],[9.4,6.2,51],[10.3,5.8,51],[11.02,5.169,0]] },
      { kind: 'mine', hw: 17, pts: [[17.245,3.25,0],[16.8,2.5,67],[16,1.6,64.5],[14.9,1.2,62],[13.9,0.4,59.5],[13,-0.6,57],[11.9,-0.9,54.5],[10.9,-0.3,52],[10.4,0.8,49.5],[9.85,1.8,47],[9.3,2.3,44.5],[8.56,3.2,0]] },
      // (2RB: found and flown with tools/ci/gabeln.ts. The first of them runs beside the Gratbahn, so three ways lead round the summit; the second climbs over the first hairpin)
      { kind: 'deck', hw: 17, pts: [[4.744,9.739,0],[4.52,8.49,53.3],[4.6,7.75,64.6],[4.87,6.93,76],[5.34,6.13,87.3],[5.98,5.43,95.6],[6.8,4.89,98.7],[7.76,4.54,96.2],[8.79,4.39,84.9],[9.81,4.38,73.5],[10.74,4.46,62.2],[11.47,4.57,50.8],[12.448,4.861,0]] },
      { kind: 'deck', hw: 17, pts: [[2.338,12.621,0],[3.44,12.11,13.1],[4.14,11.67,16.9],[4.94,11.2,20.6],[5.85,10.86,24.1],[6.88,10.77,27.3],[7.99,10.97,30.2],[9.13,11.4,35.8],[10.26,11.91,34.7],[11.29,12.31,36.4],[12.15,12.45,37.7],[12.81,12.26,38.7],[13.24,11.79,39.4],[13.43,11.16,39.8],[13.4,10.53,40.1],[12.802,9.615,0]] },
    ],
  },
];

export const DIFFICULTIES = [
  { id: 'easy', name: 'Leicht', speed: 0.8, skill: 0.55 },
  { id: 'normal', name: 'Normal', speed: 0.9, skill: 0.75 },
  { id: 'hard', name: 'Schwer', speed: 0.98, skill: 0.9 },
  { id: 'insane', name: 'Wahnsinn', speed: 1.05, skill: 1.0 },
];import type { FreeDef } from './openLand';
import type { StreamDef } from './riverRun';

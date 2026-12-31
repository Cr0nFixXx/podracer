// ===== Rock modelled in Blender (tools/blender/fels.py, 2026-12-29) =====
// Meshes taken from a volume of beds and joints: the gallery under the Arena and the spires of the desert. Every corner knows how much sky it
// sees, the gallery also how much light its lamps throw on it, shadows included.
import file from '../assets/kits/fels.json';
import lime from '../assets/kits/kalk.json';
import { kitData } from './kitFile';

export interface RockMesh { pos: Float32Array; nor: Float32Array; /** light of the lamps 0 … 1 */ lit: Float32Array; /** 1 = open, 0 = deep in a crack */ open: Float32Array; idx: Uint32Array }
type File = { parts: Record<string, string> };
const meshes = new Map<string, RockMesh>(); let job: Promise<void> | null = null;

async function unpack(text: string): Promise<RockMesh> {
  const zip = Uint8Array.from(atob(text), c => c.charCodeAt(0)), raw = await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  // written by `squeeze` in fels.py: every row holds the step from the value before it, low and high bytes in rows of their own
  const [n, m] = new Uint32Array(raw, 0, 2), box = new Float32Array(raw, 8, 6), B = new Uint8Array(raw); let at = 32; const row = (k: number) => { const r = B.subarray(at, at + k); at += k; return r; };
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), lit = new Float32Array(n), open = new Float32Array(n), idx = new Uint32Array(m);
  for (let a = 0; a < 3; a++) { const lo = row(n), hi = row(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + lo[i] + hi[i] * 256) & 65535; pos[i * 3 + a] = box[a] + v / 65535 * box[3 + a]; } }
  for (let a = 0; a < 3; a++) { const d = row(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + d[i]) & 255; nor[i * 3 + a] = (v > 127 ? v - 256 : v) / 127; } }
  { const d = row(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + d[i]) & 255; lit[i] = v / 255; } } { const d = row(n); let v = 0; for (let i = 0; i < n; i++) { v = (v + d[i]) & 255; open[i] = 1 - v / 255; } }
  { const a = row(m), b = row(m), c = row(m), d = row(m); let v = 0; for (let i = 0; i < m; i++) { const z = a[i] + b[i] * 256 + c[i] * 65536 + d[i] * 16777216; v += z % 2 ? -(z + 1) / 2 : z / 2; idx[i] = v; } }
  return { pos, nor, lit, open, idx };
}
/** The caves, each a straight piece that repeats: mesh of the rock, its fittings (kits.ts), half width, height and length it was built in (m).
 *  `gang` = the quarried gallery of the Arena. Under the Boonta-Kessel: `klamm` = washed out by water, `zisterne` = an old water house hewn into
 *  the rock, `riff` = the reef of a sea that is gone, laid bare by those who dig for its shells, `salz` = the workings at the edge of the salt pan. `deep` = its bays reach further out than the plain tube, which is left out there.
 *  The side ways have caves of their own (tools/blender/gaenge.py): `bohr` = bored by a machine, `ader` = a vein of ore taken out upwards, `wind` =
 *  hollowed by the wind, `quader` = a quarry, `krug` = a hewn vault with niches. `turns` = how a piece may be hung up beside its neighbour:
 *  1 = also back to front, 2 = also as its mirror image. Both ends of such a piece have the same section, left like right. `side` = its chambers lie
 *  to the right only: every piece is hung so that they point to where the hood has more rock.
 *  The main road of the pass and of the Arena (tools/blender/saele.py): `spalt` = a fault tore the mountain open, `kristall` = gypsum grew in its
 *  hollows, `orgel` = basalt that cooled in columns · `saeulen` = a hall on pillars, `kachel` = the vaulted way into the market.
 *  Ando Prime (tools/blender/berg.py): `firn` = washed out of a glacier by meltwater, `stufen` = a hall of slate whose ceiling climbs in steps ·
 *  `klemm` = a rift with boulders wedged in it, `zapfen` = a hall between pillars of ice.
 *  Baroonda (tools/blender/kalk.py): `dom` = dripstone grown together in a cavern, `wurzel` = the forest above came through the joints ·
 *  `spuel` = a tube the rains fill to the roof. */
export interface Cave { rock: string; fittings: string; wide: number; high: number; long: number; deep?: boolean; turns?: number; side?: boolean; /** a second mesh with a look of its own: what grew on that rock */ extra?: string }
export const CAVES = { gang: { rock: 'gang', fittings: 'stollen', wide: 20.4, high: 27, long: 72 }, klamm: { rock: 'klamm', fittings: 'lager', wide: 34.5, high: 27, long: 72 },
  zisterne: { rock: 'zisterne', fittings: 'wasserhaus', wide: 34.5, high: 27, long: 72, deep: true }, salz: { rock: 'salz', fittings: 'salzwerk', wide: 34.5, high: 27, long: 72, deep: true },
  bohr: { rock: 'bohr', fittings: 'bohrring', wide: 15.4, high: 25, long: 72, deep: true, turns: 1 }, ader: { rock: 'ader', fittings: 'stempel', wide: 28.4, high: 25, long: 72, deep: true, turns: 1, side: true },
  wind: { rock: 'wind', fittings: 'windlicht', wide: 20.4, high: 21, long: 72, deep: true, turns: 3 }, quader: { rock: 'quader', fittings: 'steinlicht', wide: 15.4, high: 25, long: 72, deep: true, turns: 1 },
  krug: { rock: 'krug', fittings: 'kruglicht', wide: 20.4, high: 21, long: 72, deep: true, turns: 3 },
  spalt: { rock: 'spalt', fittings: 'klammern', wide: 23.5, high: 26, long: 72, deep: true, turns: 3 }, kristall: { rock: 'kristall', fittings: 'drusen', wide: 23.5, high: 26, long: 72, deep: true, turns: 3, extra: 'gips' },
  orgel: { rock: 'orgel', fittings: 'pflasterwerk', wide: 23.5, high: 26, long: 72, deep: true, turns: 3 }, saeulen: { rock: 'saeulen', fittings: 'saalgut', wide: 20.4, high: 27, long: 72, deep: true, turns: 3 },
  kachel: { rock: 'kachel', fittings: 'kachelwerk', wide: 20.4, high: 27, long: 72, deep: true, turns: 3 }, riff: { rock: 'riff', fittings: 'riffgut', wide: 34.5, high: 27, long: 72, deep: true, turns: 3 },
  firn: { rock: 'firn', fittings: 'firnlicht', wide: 34.5, high: 27, long: 72, deep: true, turns: 3 }, stufen: { rock: 'stufen', fittings: 'stufenlicht', wide: 34.5, high: 27, long: 72, deep: true, turns: 3 },
  klemm: { rock: 'klemm', fittings: 'klemmlicht', wide: 34.5, high: 27, long: 72, deep: true, turns: 3 }, zapfen: { rock: 'zapfen', fittings: 'zapfenlicht', wide: 34.5, high: 27, long: 72, deep: true, turns: 3 },
  dom: { rock: 'dom', fittings: 'domgut', wide: 34.5, high: 27, long: 72, deep: true, turns: 3 }, wurzel: { rock: 'wurzel', fittings: 'wurzelgut', wide: 34.5, high: 27, long: 72, deep: true, turns: 3 },
  spuel: { rock: 'spuel', fittings: 'spuelgut', wide: 34.5, high: 27, long: 72, deep: true, turns: 3 } } satisfies Record<string, Cave>;
/** The rock arch over the road of one course in its five pieces (0 and 4 the sides, 1 … 3 the crown that comes down), built with a radius of `ARCH_R` m. */
export const ARCH_R = 32;
export const rockArch = (course: string): RockMesh[] | undefined => levels(`bogen_${course}`, 5);
export const SPIRES = 8, SPIRE_LEVELS = 4;
const take = (from: unknown) => kitData<File>(from).then(f => Promise.all(Object.entries(f.parts).map(async ([n, t]) => { meshes.set(n, await unpack(t)); }))).then(() => undefined);
/** The limestone of Baroonda has a file of its own, only its courses fetch it (as in kits.ts). */
const LIME = ['canopy']; let limeJob: Promise<void> | null = null;
export function loadRocks(course?: string): Promise<void> {
  job ??= take(file).catch(e => { job = null; throw e; }); if (!course || !LIME.includes(course)) return job;
  limeJob ??= take(lime).catch(e => { limeJob = null; throw e; }); return Promise.all([job, limeJob]).then(() => undefined);
}
export const rockMesh = (name: string): RockMesh | undefined => meshes.get(name);
/** a spire in its levels, near to far; `undefined` until `loadRocks` is through */
function levels(name: string, n: number): RockMesh[] | undefined { const out = Array.from({ length: n }, (_, k) => meshes.get(`${name}.${k}`)); return out.every(Boolean) ? out as RockMesh[] : undefined; }
export const spire = (i: number) => levels(`nadel_${i % SPIRES}`, SPIRE_LEVELS);
/** Ribs of beds that come out of a hillside. Unit about 10 m, x uphill, z along the hill; they were modelled on a slope of `RIB_RISE`. */
export const RIBS = 3, RIB_LEVELS = 3, RIB_RISE = 0.8;
export const rib = (i: number) => levels(`rippe_${i % RIBS}`, RIB_LEVELS);

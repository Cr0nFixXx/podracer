// ===== Scenery that belongs to one course only (plan steps 2KA to 2NR) =====
import type { TerrainField } from '../terrain';
import type { TrackData } from '../trackBuilder';
import { andoPlaces } from './ando';
import { Gezeitenkueste, onTide, tidePlaces } from './aquilaris';
import { baroondaPlaces, baroondaSolids, Flusstal } from './baroonda';
import { Kronenring, ringPlaces } from './canopy';
import { Aschegrund, ashfallLand, ashfallPlaces } from './ashfall';
import { BoontaKessel, boontaPlaces } from './boonta';
import { derbyPlaces, Gasspeicher } from './derby';
import type { DuneMap } from '../duneSand';
import { Dunepass, dunepassPlaces, duneLand, dunepassSand } from './dunepass';
import { frostPlaces, Frostspalt } from './frost';
import { Heulerschlucht, howlerLand, howlerPlaces } from './howler';
import { magmaPlaces, Schmelzgrund } from './magma';
import { dryBed, MosEspa, mosespaPlaces } from './mosespa';
import { pipeworksLand, pipeworksPlaces, Rohrwerk } from './pipeworks';
import { landPlaces } from './tatooine';
import { Frostreich, onIlum } from './ilum';
import { onMalastare, planned } from './malastare';
import { onMustafar } from './mustafar';
import { Mondgrund, onMoon } from './oovo';
import type { CourseSet, Input, Place } from './shared';

/** ground the course wants for itself: rocks, stories and people keep clear of it */
/** Buildings a pod can fly round, now that the land beside the road is open (2OD): what stands alone in the swamp. Everything else a course has built is in
 *  `coursePlaces` and ends the open land before it. */
export const courseSolids = (td: TrackData): (Place & { breakable?: boolean })[] => (td.def.id === 'jungle' ? baroondaSolids(td) : []);
/** What ends the open land before it. On a course whose buildings are bodies of their own (`courseSolids`): nothing. */
export const courseBlocks = (td: TrackData): Place[] => (td.def.id === 'jungle' ? [] : coursePlaces(td));
export function coursePlaces(td: TrackData): Place[] { return td.def.id === 'boonta' ? [...boontaPlaces(td), ...landPlaces(td)] : td.def.id === 'mosespa' ? [...mosespaPlaces(td), ...landPlaces(td)] : td.def.id === 'dunepass' ? [...dunepassPlaces(td), ...landPlaces(td)] : td.def.id === 'frost' ? [...frostPlaces(td), ...andoPlaces(td)] : td.def.id === 'howler' ? [...howlerPlaces(td), ...andoPlaces(td)] : onMalastare(td) || onMustafar(td) ? [...(td.def.id === 'magma' ? magmaPlaces : td.def.id === 'malastare' ? pipeworksPlaces : td.def.id === 'methane' ? derbyPlaces : ashfallPlaces)(td), ...tidePlaces(td)] : td.def.id === 'jungle' ? baroondaPlaces(td) : td.def.id === 'canopy' ? ringPlaces(td) : onTide(td) || onMoon(td) || onIlum(td) ? tidePlaces(td) : []; }
/** what the course does to the land itself, never close to a road */
export function courseLand(td: TrackData, field: TerrainField): TerrainField { return td.def.id === 'mosespa' ? dryBed(td, field) : td.def.id === 'dunepass' ? duneLand(td, field) : td.def.id === 'howler' ? howlerLand(td, field) : td.def.id === 'malastare' ? pipeworksLand(td, field) : td.def.id === 'ashfall' ? ashfallLand(td, field) : field; }
export function buildCourse(o: Input): BoontaKessel | CourseSet | null { const id = o.td.def.id; return id === 'boonta' ? new BoontaKessel(o) : id === 'mosespa' ? new MosEspa(o) : id === 'dunepass' ? new Dunepass(o) : id === 'frost' ? new Frostspalt(o) : id === 'howler' ? new Heulerschlucht(o) : id === 'magma' ? planned(new Schmelzgrund(o), o) : id === 'malastare' ? planned(new Rohrwerk(o), o) : id === 'methane' ? planned(new Gasspeicher(o), o) : id === 'ashfall' ? planned(new Aschegrund(o), o) : id === 'jungle' ? new Flusstal(o) : id === 'canopy' ? new Kronenring(o) : onTide(o.td) ? new Gezeitenkueste(o) : onMoon(o.td) ? new Mondgrund(o) : onIlum(o.td) ? new Frostreich(o) : null; }
/** soft sand on the ground of a course, for the terrain material */
export function courseSand(td: TrackData): DuneMap | undefined { return td.def.id === 'dunepass' ? dunepassSand(td) : undefined; }

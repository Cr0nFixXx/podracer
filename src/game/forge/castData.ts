// The data of the parts modelled in Blender (gondel.py and triebwerk.py in src/assets/pods/blender), kept apart from cast.ts, which unpacks them: the rock worker
// reaches cast.ts through the layouts of the racers and never builds a pod, yet it carried 8 MB of engines (issue 49). podAssembly.ts brings the data in.
// In the tests, the harness and the dev server the import is the data itself. A build for a web server hands out the address of a file (kitFile.ts,
// tools/kitAssets.mjs): then `loadCasts` has to be through before the first pod is built. Game.ts and showroom.ts wait for it.
import GONDOLAS from '../../assets/pods/blender/gondel.json';
import ENGINES from '../../assets/kits/triebwerk.json';
import { kitData } from '../kitFile';
import { addCasts, type CastFile } from './cast';

addCasts(GONDOLAS as unknown as CastFile);
if (typeof (ENGINES as unknown) !== 'string') addCasts(ENGINES as unknown as CastFile);
let job: Promise<void> | undefined;
export function loadCasts(): Promise<void> { return job ??= kitData<CastFile>(ENGINES).then(addCasts, e => { job = undefined; throw e; }); }

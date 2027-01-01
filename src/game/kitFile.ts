// ===== Where the parts made in Blender come from (2026-12-30, issue #42) =====
// `import file from '../assets/kits/x.json'` is the data itself in the tests, the harness and the dev server. The build for a web server hands out the
// address of a file instead (tools/kitAssets.mjs): 84 MB of data are fetched when a world needs them, not read as a script before the menu shows.
// Large ones come in parts of at most 4 MiB, their addresses joined by a space (issue #57): many web hosts drop a file of 49 MB without a word.
// Since issue #64 those files are packed as meshes (tools/kitPack.mjs, kitPack.ts), less than half the size: the host took 119 MiB of the game and no more.
// They are called .woff2 because that is a binary type the host is known to hand out untouched (KIT_TYPE in tools/kitAssets.mjs).
// The build of one single file puts the data at the end of the page and hands out the `#id` of that block.
import { openKit } from './kitPack';

export async function kitData<T>(file: unknown): Promise<T> {
  if (typeof file !== 'string') return file as T;
  if (file.startsWith('#')) { const e = document.getElementById(file.slice(1)); if (!e) throw new Error(`Bausatz ${file} fehlt in der Seite`); const t = e.textContent ?? ''; e.remove(); return JSON.parse(t) as T; }
  const parts = await Promise.all(file.split(' ').map(async part => { const r = await fetch(part); if (!r.ok) throw new Error(`Bausatz nicht geladen (${r.status}): ${part}`); return r.arrayBuffer(); }));
  const whole = new Blob(parts); return file.includes('.json') ? await new Response(whole).json() as T : openKit<T>(await whole.arrayBuffer()); // (bytes first, text after: a part may end in the middle of a character)
}

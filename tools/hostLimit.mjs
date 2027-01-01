// Passt der fertige Bau auf den Host des Auftraggebers? (4CJ, 01.01.2027, Issues #57, #64, #65, gemessen von Agent 7E)
import { readdirSync, statSync } from 'node:fs';
import path from 'node:path';

/** Was der Host des Auftraggebers annimmt, in Bytes: zusammen rund 119 MiB, den Rest laesst er in der Reihenfolge der Namen weg (#64). Einzelne Dateien bis 25 MiB (#57). */
export const HOST = { all: 118 * 2 ** 20, one: 25 * 2 ** 20 };
const list = d => readdirSync(d, { withFileTypes: true }).flatMap(e => { const f = path.join(d, e.name); return e.isDirectory() ? list(f) : [[f, statSync(f).size]]; });
/** sagt, was gebaut wurde, und warnt, bevor auf dem Host still etwas fehlt */
export function weigh(dir = 'dist', say = console) {
  const files = list(dir), sum = files.reduce((a, [, b]) => a + b, 0), top = files.reduce((a, b) => (b[1] > a[1] ? b : a), ['', 0]), mib = b => (b / 2 ** 20).toFixed(1).replace('.', ',');
  say.log(`${dir}/: ${files.length} Dateien, ${mib(sum)} MiB, groesste ${path.basename(top[0])} mit ${mib(top[1])} MiB`);
  if (sum > HOST.all) say.error(`FAIL Hostgrenze: ${mib(sum)} MiB, der Host nimmt rund 119. Was alphabetisch zuletzt kommt, fehlt dort, und Rennen starten nicht.`); else if (sum > HOST.all * 0.92) say.warn(`Achtung: ${mib(sum)} von rund 119 MiB. Der naechste Bausatz kann zu viel sein.`);
  if (top[1] > HOST.one) say.error(`FAIL Dateigrenze: ${path.basename(top[0])} hat ${mib(top[1])} MiB, Webhosts lassen Dateien ueber 25 MiB weg.`);
  return { files: files.length, sum, top: top[1], ok: sum <= HOST.all && top[1] <= HOST.one };
}

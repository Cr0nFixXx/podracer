// Vite-Erweiterung: ein Bausatz aus Blender (`src/assets/kits/*.json`) wird im Web-Bau eine eigene Datei statt ein Teil des Skripts. Der Import liefert
// dann ihre Adresse, `kitData` in src/game/kitFile.ts laedt sie. Gilt fuer jeden Bausatz, auch fuer kuenftige (`triebwerk` aus Teil 3).
import { readFileSync } from 'node:fs';

const MARK = '\0bausatz:';
export function kitAssets() {
  let serve = false;
  return {
    name: 'bausaetze-als-dateien', enforce: 'pre',
    configResolved(c) { serve = c.command === 'serve'; },
    async resolveId(source, importer) {
      if (serve || !/[\\/]kits[\\/][\w-]+\.json$/.test(source)) return null;
      const r = await this.resolve(source, importer, { skipSelf: true }); return r && MARK + r.id.replace(/\.json$/, ''); // (ohne Endung: Vites JSON-Schritt laesst sie dann in Ruhe)
    },
    load(id) {
      if (!id.startsWith(MARK)) return null;
      const file = `${id.slice(MARK.length)}.json`, text = readFileSync(file, 'utf8'); JSON.parse(text); // (bricht hier ab, wenn die Datei beschaedigt ist, nicht erst im Spiel)
      const ref = this.emitFile({ type: 'asset', name: file.split(/[\\/]/).pop(), source: text });
      return { code: `export default import.meta.ROLLUP_FILE_URL_${ref};`, map: null };
    },
  };
}

// A picture of every rock of a world without a browser: a small software renderer for judging SHAPES (2B). Light from the upper left.
//   npx esbuild tools/ci/rocksheet.ts --bundle --platform=node --format=esm --outfile=tools/ci/out/rocksheet.mjs --log-level=error
//   node tools/ci/out/rocksheet.mjs desert /tmp/desert.ppm [tower,stone,table,shelf] [cell]
import fs from 'node:fs';
import { carve, FAMILY_SIZE, rockOf, type Family } from '../../src/game/rockField';

const [theme = 'desert', out = '/tmp/rocks.ppm', fams = 'tower,stone', size = '0'] = process.argv.slice(2), S = 300, rows = fams.split(',') as Family[], cols = 8;
const W = cols * S, H = rows.length * S, img = new Uint8Array(W * H * 3).fill(34), depth = new Float32Array(W * H).fill(-1e9);
rows.forEach((fam, row) => {
  for (let i = 0; i < cols; i++) {
    const n = FAMILY_SIZE[fam], turn = i < n ? 0.5 : 2.3, rock = rockOf(theme, fam, i % n), cell = +size || (fam === 'tower' ? 0.05 : fam === 'table' ? 0.024 : 0.045), t0 = performance.now(), g = carve(rock, cell), ms = performance.now() - t0;
    let y1 = 0, wide = 0; for (let k = 0; k < g.pos.length; k += 3) { y1 = Math.max(y1, g.pos[k + 1]); wide = Math.max(wide, Math.hypot(g.pos[k], g.pos[k + 2])); }
    console.log(`${rock.name.padEnd(28)} ${String(g.idx.length / 3).padStart(6)} Dreiecke ${ms.toFixed(0).padStart(4)} ms  hoch ${y1.toFixed(2)} weit ${wide.toFixed(2)}`);
    const sc = S * 0.86 / Math.max(y1 + 0.5, wide * 2), ca = Math.cos(turn), sa = Math.sin(turn), ct = Math.cos(0.32), st = Math.sin(0.32), m = g.pos.length / 3, X = new Float32Array(m), Y = new Float32Array(m), Z = new Float32Array(m);
    const view = (x: number, y: number, z: number) => { const a = x * ca + z * sa, b = -x * sa + z * ca; return [a, y * ct - b * st, y * st + b * ct]; };
    for (let k = 0; k < m; k++) { const [a, b, c] = view(g.pos[k * 3], g.pos[k * 3 + 1], g.pos[k * 3 + 2]); X[k] = i * S + S / 2 + a * sc; Y[k] = row * S + S * 0.93 - (b + 0.3) * sc; Z[k] = c; }
    const light = (k: number) => { const [a, b, c] = view(g.nor[k * 3], g.nor[k * 3 + 1], g.nor[k * 3 + 2]); return Math.min(1, (Math.max(0, a * -0.55 + b * 0.55 + c * 0.63) * 0.86 + 0.2 + 0.1 * b) * (0.25 + 0.75 * g.open[k])); };
    for (let t = 0; t < g.idx.length; t += 3) {
      const a = g.idx[t], b = g.idx[t + 1], c = g.idx[t + 2], ar = (X[b] - X[a]) * (Y[c] - Y[a]) - (X[c] - X[a]) * (Y[b] - Y[a]); if (ar >= 0) continue;
      const la = light(a), lb = light(b), lc = light(c), x0 = Math.max(i * S, Math.floor(Math.min(X[a], X[b], X[c]))), x1 = Math.min(i * S + S - 1, Math.ceil(Math.max(X[a], X[b], X[c]))), y0 = Math.max(row * S, Math.floor(Math.min(Y[a], Y[b], Y[c]))), y2 = Math.min(row * S + S - 1, Math.ceil(Math.max(Y[a], Y[b], Y[c])));
      for (let y = y0; y <= y2; y++) for (let x = x0; x <= x1; x++) {
        const u = ((X[b] - x) * (Y[c] - y) - (X[c] - x) * (Y[b] - y)) / ar, v = ((X[c] - x) * (Y[a] - y) - (X[a] - x) * (Y[c] - y)) / ar, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue;
        const z = u * Z[a] + v * Z[b] + w * Z[c], p = y * W + x; if (z <= depth[p]) continue; depth[p] = z; const l = Math.sqrt(u * la + v * lb + w * lc); img[p * 3] = 235 * l; img[p * 3 + 1] = 205 * l; img[p * 3 + 2] = 175 * l;
      }
    }
  }
});
fs.writeFileSync(out, Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`), Buffer.from(img)]));

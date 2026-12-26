// Measures the pictures of a contact sheet against the limits of the plan (2026-12-26, plan step 1P).
//   SHARP_DIR=/root/pw node tools/harness/messbogen.mjs <folder with <track>_<view>.jpg> [out.json]
// Same figures as ref.mjs, but for pictures that exist already and without a browser. `kante` = mean of the strongest 2 % of all gradients,
// `spanne` = light range in stops (P10 … P90), `schatten` = stops between the lit and the dark half of the lower picture (the ground).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)), sharp = createRequire(path.join(process.env.SHARP_DIR ?? process.cwd(), 'x.js'))('sharp'), [dir, out] = process.argv.slice(2);
const VIEWS = ['start', 'tempo', 'kurve', 'landschaft'], DEMO = { start: '05-verfolger.jpg', tempo: '05-verfolger.jpg', kurve: '06-cockpit.jpg', landschaft: '01-totale.jpg' };
const lin = v => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), W = 960, H = 540, r = (v, k) => Math.round(v * k) / k;
async function measure(file) {
  const d = await sharp(file).resize(W, H, { fit: 'cover' }).removeAlpha().raw().toBuffer(), n = W * H, L = new Float32Array(n), Y = new Float32Array(n); let burnt = 0, black = 0, sat = 0;
  for (let i = 0; i < n; i++) { const a = d[i * 3], g = d[i * 3 + 1], b = d[i * 3 + 2], hi = Math.max(a, g, b), lo = Math.min(a, g, b); if (lo >= 250) burnt++; if (hi <= 5) black++; sat += hi ? (hi - lo) / hi : 0; L[i] = 0.2126 * lin(a / 255) + 0.7152 * lin(g / 255) + 0.0722 * lin(b / 255); Y[i] = 0.299 * a + 0.587 * g + 0.114 * b; }
  const grad = []; for (let y = 1; y < H - 1; y++) for (let q = 1; q < W - 1; q++) { const i = y * W + q; grad.push(Math.hypot(Y[i + 1] - Y[i - 1], Y[i + W] - Y[i - W])); }
  grad.sort((a, b) => b - a); const top = grad.slice(0, Math.floor(grad.length * 0.02)), s = Float32Array.from(L).sort(), q = (t, p) => Math.max(1e-4, t[Math.floor(p * (t.length - 1))]), low = L.slice(n / 2).sort();
  return { ausgebrannt: r(burnt / n * 100, 100), schwarz: r(black / n * 100, 100), spanne: r(Math.log2(q(s, 0.9) / q(s, 0.1)), 10), schatten: r(Math.log2(q(low, 0.85) / q(low, 0.15)), 10), saettigung: r(sat / n, 100), kante: r(top.reduce((a, b) => a + b, 0) / top.length, 10) };
}
const demo = {}; for (const v of VIEWS) demo[v] = await measure(path.join(HERE, '../../reference/pod-demo/shots', DEMO[v]));
const tracks = [...new Set(fs.readdirSync(dir).map(f => /^([a-z]{4,})_(start|tempo|kurve|landschaft)\.jpg$/.exec(f)?.[1]).filter(Boolean))], data = { demo, strecken: {} }, bad = [];
for (const t of tracks) for (const v of VIEWS) {
  const m = await measure(path.join(dir, `${t}_${v}.jpg`)); m.kante_zu_demo = Math.round(m.kante / demo[v].kante * 100); (data.strecken[t] ??= {})[v] = m;
  const why = [m.ausgebrannt > 0.5 && `ausgebrannt ${m.ausgebrannt} %`, m.schwarz > 2 && `schwarz ${m.schwarz} %`, m.spanne < 1.5 && `Spanne ${m.spanne} EV`, m.kante_zu_demo < 90 && `Schärfe ${m.kante_zu_demo} %`].filter(Boolean); if (why.length) bad.push(`${t}/${v}: ${why.join(', ')}`);
}
for (const [t, a] of Object.entries(data.strecken)) console.log(t.padEnd(12), VIEWS.map(v => `${v} ${a[v].spanne} EV · Boden ${a[v].schatten} EV · Schärfe ${a[v].kante_zu_demo} %`).join(' | '));
console.log(`${tracks.length * 4} Bilder, ${bad.length} außerhalb der Grenzen${bad.length ? ':\n  ' + bad.join('\n  ') : ''}`);
if (out) fs.writeFileSync(out, JSON.stringify(data, null, 1));

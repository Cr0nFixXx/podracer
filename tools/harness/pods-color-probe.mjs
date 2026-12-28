// 3B-6b / 3B-6d: je Racer und Stufe (nah / mittel / fern) ein Farbbild und eine Silhouette bei gleicher Kamera, fuer pods-color-eval.py.
// usage: node tools/harness/pods-color-probe.mjs <Baum> <Tag> <webgpu|webgl> <idx...>
// Voraussetzung: `npm run harness:build` im Baum, Playwright mit Chromium (auf dem GPU-Rechner in /root/pw: `cd /root/pw && node <Pfad>/pods-color-probe.mjs ...`).
// Ausgabe: $OUT/col_<Tag>_<Modus>_<col|sil>_<Stufe>_<idx>.png (Standard $OUT = /root/out), danach `python3 tools/harness/pods-color-eval.py <Tag> <Modus> <idx...>`.
import { chromium } from "playwright";
const OUT = process.env.OUT || "/root/out";
const [tree, tag, mode, ...idxs] = process.argv.slice(2);
const b = await chromium.launch({ channel: "chromium", headless: true, args: ["--no-sandbox","--ignore-gpu-blocklist","--allow-file-access-from-files","--enable-unsafe-webgpu","--enable-features=Vulkan","--use-angle=vulkan"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.addInitScript(() => { if (navigator.gpu) { const o = navigator.gpu.requestAdapter.bind(navigator.gpu); navigator.gpu.requestAdapter = (x = {}) => { const { featureLevel, ...r } = x; void featureLevel; return o(r); }; } });
const bad = [];
p.on("console", m => { if (m.type() === "error" || (m.type() === "warning" && !/deprecated/.test(m.text()))) bad.push(m.text().slice(0, 160)); });
p.on("pageerror", e => bad.push("PAGEERROR " + e.message));
await p.goto(`file://${tree}/tools/harness/out/pods.html` + (mode === "webgl" ? "?webgl" : ""));
await p.waitForFunction(() => typeof window.show === "function", null, { timeout: 240000 });
for (const i of idxs) {
  for (const lod of ["near", "mid", "far"]) for (const sil of [false, true]) {
    const info = await p.evaluate(([i, lod, sil]) => window.lodView(+i, lod, 22, { angle: 35, silhouette: sil }), [i, lod, sil]);
    await p.screenshot({ path: `${OUT}/col_${tag}_${mode}_${sil ? "sil" : "col"}_${lod}_${i}.png`, timeout: 240000 });
    if (!sil && lod === "near") console.log(tag, mode, "idx", i, String(info).slice(0, 70));
  }
}
console.log(tag, mode, "Konsole/Seitenfehler:", bad.length ? bad.slice(0, 4).join(" | ") : "keine");
await b.close();

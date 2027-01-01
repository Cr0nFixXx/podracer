// 3D-2b-2: Abgasstrahl. usage: STATES="run boost" VIEWS="mont chase" JET=1 TIME=1 node probe_jet.mjs <Baum> <Tag> <webgpu|webgl> <idx...>
import { chromium } from "playwright";
// 3D-1: usage: STATES="rest run boost jump" VIEWS="nozzle full" node probe_petal3d.mjs <Baum> <Tag> <webgpu|webgl> <idx...>   (eine Browsersitzung fuer alle Zustaende)
// rest = Schub 0 (Kontrolle), run = Schub 1 (nur Versatz), boost = Boost (Flattern), jump = Schub 0 -> 1, ein Bild danach (Verzoegerung)
const [tree, tag, mode, ...idxs] = process.argv.slice(2);
const states = (process.env.STATES || "run boost").split(" "), views = (process.env.VIEWS || "mont chase").split(" ");
const OPTS = { rest: { throttle: 0 }, run: {}, half: { throttle: 0.5 }, boost: { boost: true } };
const b = await chromium.launch({ channel: "chromium", headless: true, args: ["--no-sandbox","--ignore-gpu-blocklist","--allow-file-access-from-files","--enable-unsafe-webgpu","--enable-features=Vulkan","--use-angle=vulkan"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.addInitScript(() => { if (navigator.gpu) { const o = navigator.gpu.requestAdapter.bind(navigator.gpu); navigator.gpu.requestAdapter = (x = {}) => { const { featureLevel, ...r } = x; void featureLevel; return o(r); }; } });
const bad = [];
p.on("console", m => { if (m.type() === "error" || (m.type() === "warning" && !/deprecated/.test(m.text()))) bad.push(m.text().slice(0, 160)); });
p.on("pageerror", e => bad.push("PAGEERROR " + e.message));
await p.goto(`file://${tree}/tools/harness/out/pods.html` + (mode === "webgl" ? "?webgl" : ""));
await p.waitForFunction(() => typeof window.show === "function", null, { timeout: 240000 });

const JET = process.env.JET === "0" ? false : true;
for (const st of states) for (const v of views) for (const i of idxs) {
  const o = { ...OPTS[st], jet: JET, dusk: process.env.DUSK === "1", ...(process.env.JETALL === "1" ? { jetAll: true } : {}) }; // JETALL=1 (3D-2b-3-5e-2): every engine gets its jet (default: the first only)
  const info = await p.evaluate(async ([i, o, v]) => v === "chase" ? await window.chase1(+i, 3, o, 75) : await window.show(+i, 1, 3, o), [i, o, v]);
  console.log(tag, mode, st, v, "idx", i, String(info).slice(0, 80));
  await p.screenshot({ path: `/root/out/jet_${tag}${process.env.DUSK === "1" ? "d" : ""}_${mode}_${st}_${v}_${i}.png`, timeout: 240000 });
}
if (process.env.TIME === "1") for (const st of states) for (const i of idxs) {
  const t = await p.evaluate(async ([i, o, c]) => await window.jetTime(+i, 120, o, c), [i, OPTS[st], process.env.CLOSE === "1"]);
  console.log("ZEIT", tag, mode, st, "idx", i, t);
}
console.log(tag, mode, "Konsole/Seitenfehler:", bad.length ? bad.slice(0, 6).join(" | ") : "keine");
await b.close();

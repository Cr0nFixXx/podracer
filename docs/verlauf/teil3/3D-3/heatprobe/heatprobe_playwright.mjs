import { chromium } from "playwright";
const b = await chromium.launch({ channel: "chromium", headless: true, args: ["--no-sandbox","--ignore-gpu-blocklist","--allow-file-access-from-files","--enable-unsafe-webgpu","--enable-features=Vulkan","--use-angle=vulkan"] });
const p = await b.newPage({ viewport: { width: 1280, height: 720 } });
await p.addInitScript(() => { if (navigator.gpu) { const o = navigator.gpu.requestAdapter.bind(navigator.gpu); navigator.gpu.requestAdapter = (x = {}) => { const { featureLevel, ...r } = x; void featureLevel; return o(r); }; } });

const bad = [];
p.on("console", m => { if (m.type() === "error" || (m.type() === "warning" && !/deprecated/.test(m.text()))) bad.push(m.text().slice(0, 300)); });
p.on("pageerror", e => bad.push("PAGEERROR " + e.message));
await p.goto((process.env.P || "file:///root/heatprobe/index.html") + (process.env.Q || ""));
await p.waitForFunction(() => window.__result !== null, null, { timeout: 200000 }).catch(e => bad.push("TIMEOUT " + e.message.slice(0, 80)));
console.log(JSON.stringify(await p.evaluate(() => window.__result), null, 1));
console.log("Konsole/Seitenfehler:", bad.length ? bad.slice(0, 6).join(" | ") : "keine");
await b.close();

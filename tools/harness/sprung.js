// sprung.js: wie stark springt das Bild, wenn Landschaft ihre Detailstufe wechselt? (Schritt 4B, Punkt 4)
// Gleiche Kamera, angehaltene Zeit. Erst mit den eingestellten Grenzen, dann mit Grenzen, die um SCHRITT kürzer sind: Alles, was in
// diesem schmalen Ring um die Kamera liegt, wechselt dann die Stufe. Der Unterschied beider Bilder ist der Sprung, den man in der Fahrt
// sieht. Als Grundrauschen dient dieselbe Aufnahme ein zweites Mal.
//   live.mjs shot <strecke> chase_600 /tmp/x.jpg, danach   live.mjs eval "globalThis.__AT=[0,60,60]; $(cat tools/harness/sprung.js)"
// Ergebnis je Halt: Punkte über 8 von 255 Stufen in Promille (rausch = ohne Wechsel, fels = nur Felsfelder,
// zellen = nur Dekozellen, pflanzen = nur Pflanzen, die ihre Stufen Punkt für Punkt überblenden, alles). Fünf Bilder je Aufnahme (__BILDER) reichen.
const SCHRITT = globalThis.__SCHRITT ?? 0.03, HALTE = globalThis.__AT ?? [0], BILDER = globalThis.__BILDER ?? 5;
const r = g.renderer, w = g.world, W = () => new Promise(q => requestAnimationFrame(q)), frame = r._nodes?.nodeFrame ?? r.nodes?.nodeFrame;
const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }); c.width = r.domElement.width; c.height = r.domElement.height;
const shot = async () => { for (let i = 0; i < BILDER; i++) { g.render(0); if (i < BILDER - 1) await W(); } x.drawImage(r.domElement, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; await W(); return d; };
const diff = (a, b) => { let n = 0, sum = 0, most = 0; for (let i = 0; i < a.length; i += 4) { const e = Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])); sum += e; if (e > 8) n++; if (e > most) most = e; } const p = a.length / 4; return { promille: +(n / p * 1000).toFixed(2), mittel: +(sum / p).toFixed(3), groesster: most }; };
const out = [], bias = (g.gfx ?? g.profile?.gfx ?? g.settings)?.lodBias ?? 1, view = w.view, real = w.rocks.map(f => f.update.bind(f));
// (NodeFrame zählt seine Zeit selbst weiter: für die Aufnahmen bleibt sie stehen)
let still = false; const tick = frame?.update; if (frame) frame.update = function () { const t = this.time; tick.call(this); if (still) { this.time = t; this.deltaTime = 0; } };
try {
  for (const at of HALTE) {
    for (let i = 0; i < at; i++) g.update(1 / 60);
    still = true; await W();
    w.setLodBias(bias); await shot();
    // Vergleich immer mit der Aufnahme direkt davor: Laub und Wolken laufen weiter, eine ältere Aufnahme zeigt vor allem deren Weg
    const paar = async (an, aus) => { const vor = await shot(); an(); const nach = await shot(); aus(); await shot(); return diff(vor, nach); }, kurz = bias * (1 - SCHRITT); let rock = bias;
    w.rocks.forEach((f, k) => { f.update = (eye, _l, sh) => real[k](eye, rock * rock, sh); });
    const rausch = await paar(() => {}, () => {}), fels = await paar(() => { rock = kurz; }, () => { rock = bias; });
    const zellen = await paar(() => { w.setLodBias(kurz); w.plants?.setReach(bias); }, () => w.setLodBias(bias)), pflanzen = await paar(() => w.plants?.setReach(kurz), () => w.plants?.setReach(bias));
    const alles = await paar(() => { rock = kurz; w.setLodBias(kurz); }, () => { rock = bias; w.setLodBias(bias); });
    still = false; out.push({ at, rausch, fels, zellen, pflanzen, alles, stufen: w.rocks.map(f => f.counts().join('/')) });
  }
} finally { w.rocks.forEach(f => { delete f.update; }); w.view = view; w.setLodBias(bias); if (frame) delete frame.update; }
return out;

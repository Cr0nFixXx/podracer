// 3D-2b-3-5d-2: wer baut im Splitscreen jedes Bild Shader neu, und woran scheitert der Cache? Zaehlt createNodeBuilder und protokolliert je Bild
// (Umgebungsschluessel, renderer.contextNode.id, renderer.contextNode.version). Kein Eingriff in den Spielcode, nur Zaehler in der Seite.
const r = g.renderer, dev = r.backend.device, Nn = r._nodes;
let frame = 0;
const rec = { builds: 0, byMat: {}, seq: [] };
const ob = r.backend.createNodeBuilder.bind(r.backend);
r.backend.createNodeBuilder = function (o, rr) { rec.builds++; const m = o.material; const n = ((m && (m.name || m.type)) || '?') + ' | ' + (o.name || o.type || '?'); rec.byMat[n] = (rec.byMat[n] || 0) + 1; return ob(o, rr); };
const og = Nn.getCacheKey.bind(Nn);
Nn.getCacheKey = function (s, l) { const k = og(s, l); const c = r.contextNode; rec.seq.push([frame, k, c ? c.id : null, c ? c.version : null]); return k; };
for (let i = 0; i < 3; i++) { g.render(1 / 60); await dev.queue.onSubmittedWorkDone(); } // Anlauf ohne Zaehlung der Bilder
rec.builds = 0; rec.byMat = {}; rec.seq = [];
const perFrame = [];
for (let i = 0; i < 3; i++) { frame = i; const b0 = rec.builds, s0 = rec.seq.length; const t0 = performance.now(); g.render(1 / 60); const t1 = performance.now(); await dev.queue.onSubmittedWorkDone(); perFrame.push({ frame: i, builds: rec.builds - b0, keyCalls: rec.seq.length - s0, cpuMs: +(t1 - t0).toFixed(0) }); }
const tup = {};
for (const [f, k, id, v] of rec.seq) { const key = 'env=' + k + ' ctx=' + id + '/' + v; const t = (tup[f] = tup[f] || {}); t[key] = (t[key] || 0) + 1; }
const top = Object.entries(rec.byMat).sort((a, b) => b[1] - a[1]).slice(0, 10);
return JSON.stringify({ ansichten: g.views.length, split: g.split, perFrame, tuples: tup, top });

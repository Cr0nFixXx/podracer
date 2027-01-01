// 3D-2b-3-5d-2 (zweiter Lauf): wird im Splitscreen dasselbe Renderobjekt im naechsten Bild neu ANGELEGT (andere renderObject.id) oder baut es nur seinen Zustand neu?
// Protokolliert je Build: renderObject.id, Objekt, renderContext.id, renderer.contextNode.id. Nur Zaehler in der Seite, kein Eingriff in den Spielcode.
const r = g.renderer, dev = r.backend.device, Nn = r._nodes;
let frame = 0, builds = 0; const recs = [];
const ob = r.backend.createNodeBuilder.bind(r.backend);
r.backend.createNodeBuilder = function (o, rr) { builds++; return ob(o, rr); };
const gf = Nn.getForRender.bind(Nn);
Nn.getForRender = function (ro) { const b0 = builds; const res = gf(ro); if (builds > b0) recs.push({ f: frame, ro: ro.id, obj: String(ro.object.uuid || '').slice(0, 6), rc: ro.context && ro.context.id, cn: r.contextNode && r.contextNode.id, mat: (ro.material && (ro.material.name || ro.material.type)) || '?' }); return res; };
for (let i = 0; i < 3; i++) { g.render(1 / 60); await dev.queue.onSubmittedWorkDone(); }
recs.length = 0;
for (let i = 0; i < 3; i++) { frame = i; g.render(1 / 60); await dev.queue.onSubmittedWorkDone(); }
const by = [[], [], []]; recs.forEach(x => by[x.f].push(x));
const f0 = new Map(by[0].map(x => [x.obj + '/' + x.mat, x]));
const vs = { sameObjectRebuiltInFrame1: 0, renderObjectIdSame: 0, renderObjectIdNew: 0, contextNodeSame: 0, contextNodeOther: 0, notBuiltAgain: 0 };
for (const x of by[1]) { const y = f0.get(x.obj + '/' + x.mat); if (!y) { vs.notBuiltAgain++; continue; } vs.sameObjectRebuiltInFrame1++; (y.ro === x.ro ? vs.renderObjectIdSame++ : vs.renderObjectIdNew++); (y.cn === x.cn ? vs.contextNodeSame++ : vs.contextNodeOther++); }
const cnt = {}; by[0].forEach(x => { const k = x.obj + '/' + x.mat; cnt[k] = (cnt[k] || 0) + 1; });
const ctxs = {}; by[0].forEach(x => { const k = 'renderContext=' + x.rc + ' contextNode=' + x.cn; ctxs[k] = (ctxs[k] || 0) + 1; });
return JSON.stringify({ buildsJeBild: by.map(a => a.length), verschiedeneObjekteBild0: f0.size, mehrfachGebautImBild0: Object.values(cnt).filter(n => n > 1).length, kontexte: ctxs, gegenBild1: vs, beispiel: by[0].slice(0, 5) });

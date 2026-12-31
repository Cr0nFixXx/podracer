// 3D-2b-3-4c: Wer setzt die Sichtbarkeit der Strahl-Netze zurueck? Hypothese: nicht `render`, sondern die Spielschleife,
// die laeuft, solange `g.paused = false` ist (drive.js stellt das ein): `update` -> `updateVisuals` -> `PodJets.update(…)` mit `shown` = true.
const cnt = () => [...g.jets.values()].reduce((n, j) => n + j.jets.filter((x) => x.vol.mesh.visible).length, 0);
const all = (f) => { for (const pj of g.jets.values()) for (const x of pj.jets) f(x.vol.mesh); };
const out = ['Start: sichtbar=' + cnt() + ' paused=' + g.paused];
g.paused = false; all((m) => { m.visible = false; });
out.push('versteckt, nicht pausiert (sofort): ' + cnt());
await new Promise((r) => setTimeout(r, 400));
out.push('nach 400 ms Spielschleife: ' + cnt());
g.paused = true; all((m) => { m.visible = false; });
await new Promise((r) => setTimeout(r, 400)); g.render(1 / 60); await new Promise((r) => setTimeout(r, 200));
out.push('versteckt, pausiert, nach 400 ms und g.render: ' + cnt());
return out.join(' | ');

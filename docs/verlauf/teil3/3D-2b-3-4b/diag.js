const st = (t) => { const rows = []; for (const [v, pj] of g.jets) rows.push((v === g.player.visual ? 'H' : 'R') + pj.jets.length + ':' + pj.jets.map(x => (x.vol.mesh.visible ? 'sichtbar' : 'versteckt') + (x.vol.mesh.frustumCulled ? '+cull' : '+nocull') + (x.vol.mesh.parent === g.scene ? '+inSzene' : '+draussen')).join(',')); return t + ' | scene.children=' + g.scene.children.length + ' | ' + rows.join(' ; '); };
const out = [st('nach Fahrt')];
for (const pj of g.jets.values()) pj.update(g.clock, 0, 0, false); g.render(1 / 60); await new Promise(r => setTimeout(r, 120));
out.push(st('nach update(false)+render'));
for (const pj of g.jets.values()) for (const x of pj.jets) g.scene.remove(x.vol.mesh); g.render(1 / 60); await new Promise(r => setTimeout(r, 120));
out.push(st('nach scene.remove+render'));
return out.join('\n');

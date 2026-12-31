g.paused = false; g.keys = new Set([g.keymap.thrust[0]]); g.state = 'race'; g.countdown = 0;
for (let i = 0; i < 150; i++) g.update(1 / 60);
g.camMode = __CAM__; if (__REAR__) g.keys.add(g.keymap.rear[0]); g.update(1 / 60);
if (__HELD__) for (const p of g.pods) if (!p.isPlayer) { p.visual.group.visible = false; const j = g.jets.get(p.visual); if (j) j.update(g.clock, 0, 0, false); }
g.render(1 / 60); await new Promise(r => setTimeout(r, 200));
const on = [...g.jets.values()].filter(j => j.jets && j.jets.some(x => x.vol.mesh.visible)).length;
return 'cam=' + g.camMode + ' rear=' + g.cur.rearView + ' held=' + __HELD__ + ' v=' + g.player.vel.length().toFixed(1) + ' thr=' + g.player.input.throttle + ' jets=' + g.jets.size + ' sichtbar=' + on;

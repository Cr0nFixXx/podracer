g.paused = false; g.keys = new Set([g.keymap.thrust[0]]); g.state = 'race'; g.countdown = 0;
if (window.__fakePad) { window.__fakePad.buttons[7].value = 1; window.__fakePad.buttons[7].pressed = true; }
for (let i = 0; i < 150; i++) g.update(1 / 60);
g.paused = true; // Game.loop rechnet bei paused=false in Echtzeit weiter (3D-2b-3-5a): der Zustand steht still
return 'gefahren ansichten=' + g.views.length + ' podJets=' + g.profile.gfx.podJets + ' jets=' + g.jets.size;

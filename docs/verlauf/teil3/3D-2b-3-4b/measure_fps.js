const T = []; let last = performance.now();
for (let i = 0; i < 150; i++) {
  g.update(1 / 60); g.render(1 / 60);
  await new Promise(r => requestAnimationFrame(r));
  const n = performance.now(); if (i >= 25) T.push(n - last); last = n;
}
const s = [...T].sort((a, b) => a - b), at = f => s[Math.floor(s.length * f)], mean = T.reduce((a, b) => a + b, 0) / T.length;
return 'backend=' + (g.renderer.backend.isWebGLBackend ? 'WebGL2' : 'WebGPU') + ' Bildabstand median=' + at(0.5).toFixed(2) + ' p10=' + at(0.1).toFixed(2) + ' p90=' + at(0.9).toFixed(2) + ' mittel=' + mean.toFixed(2) + ' ms (' + (1000 / mean).toFixed(1) + ' B/s) n=' + T.length;

const be = g.renderer.backend, gl = be.gl, ext = gl ? gl.getExtension('EXT_disjoint_timer_query_webgl2') : null;
const T = [], C = [];
for (let i = 0; i < 80; i++) {
  const t0 = performance.now(); g.render(1 / 60); const t1 = performance.now(); if (gl) gl.finish(); const t2 = performance.now();
  if (i >= 12) { T.push(t2 - t0); C.push(t1 - t0); }
  await new Promise(r => setTimeout(r, 0));
}
const U = []; for (let i = 0; i < 70; i++) { const t0 = performance.now(); g.update(1 / 60); U.push(performance.now() - t0); }
const med = a => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; }, q = (a, f) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length * f)]; };
return 'backend=' + (be.isWebGLBackend ? 'WebGL2' : be.isWebGPUBackend ? 'WebGPU' : '?') + ' timerExt=' + !!ext + ' bild(Wand) median=' + med(T).toFixed(2) + ' p10=' + q(T, 0.1).toFixed(2) + ' p90=' + q(T, 0.9).toFixed(2) + ' ms | cpu(render-Aufruf) median=' + med(C).toFixed(2) + ' ms | update() median=' + med(U).toFixed(3) + ' ms p90=' + q(U, 0.9).toFixed(3) + ' ms';

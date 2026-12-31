const be = g.renderer.backend, gl = be.gl, ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
if (!ext) return 'keine Timer-Erweiterung';
const R = []; let lost = 0, err = '';
for (let i = 0; i < 56; i++) {
  const q = gl.createQuery(); gl.beginQuery(ext.TIME_ELAPSED_EXT, q); g.render(1 / 60); gl.endQuery(ext.TIME_ELAPSED_EXT);
  let got = false;
  for (let k = 0; k < 400 && !got; k++) { await new Promise(r => setTimeout(r, 5)); if (gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE)) { got = true; const bad = gl.getParameter(ext.GPU_DISJOINT_EXT); const ns = gl.getQueryParameter(q, gl.QUERY_RESULT); if (bad) lost++; else if (i >= 8) R.push(ns / 1e6); } }
  if (!got) lost++;
  gl.deleteQuery(q);
  const e = gl.getError(); if (e && !err) err = 'glError=' + e;
}
const s = [...R].sort((a, b) => a - b), at = f => s[Math.floor(s.length * f)];
return s.length ? 'GPU(WebGL2, ganzes Bild) median=' + at(0.5).toFixed(2) + ' p10=' + at(0.1).toFixed(2) + ' p90=' + at(0.9).toFixed(2) + ' ms n=' + s.length + ' verloren=' + lost + ' ' + err : 'keine Werte verloren=' + lost + ' ' + err;

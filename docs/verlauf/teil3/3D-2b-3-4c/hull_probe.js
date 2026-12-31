// 3D-2b-3-4c: Geometrie-Probe. Liegt die Kamera in der Huelle eines Strahls, und wie viel vom Bild deckt die Huelle ab?
// Laeuft im Spiel (`g` = Game) per `live.mjs eval`, nach `drive.js` (Kamera steht). Kein Zeitwert, nur Geometrie.
// Huelle = CylinderGeometry(1, 1, 1): lokal Radius 1, Achse Y, y in [-0.5, 0.5], nach Welt ueber matrixWorld skaliert.
const cam = g.camera; cam.updateMatrixWorld(true);
const V3 = cam.position.constructor;
const W = 48, H = 27;
const rows = [];
for (const [v, pj] of g.jets) {
  const hero = v === g.player.visual;
  pj.jets.forEach((x, k) => {
    const m = x.vol.mesh; m.updateMatrixWorld(true);
    const o = m.worldToLocal(cam.position.clone());
    const inside = Math.hypot(o.x, o.z) < 1 && Math.abs(o.y) < 0.5;
    let hit = 0, tot = 0;
    for (let iy = 0; iy < H; iy++) for (let ix = 0; ix < W; ix++) {
      const nx = ((ix + 0.5) / W) * 2 - 1, ny = 1 - ((iy + 0.5) / H) * 2;
      const far = new V3(nx, ny, 0.5).unproject(cam);
      const d = m.worldToLocal(far).sub(o); // Richtung des Sehstrahls im Hüllenraum (ungleichmaessige Skala egal: nur der Parameter t zaehlt)
      const a = d.x * d.x + d.z * d.z, b = 2 * (o.x * d.x + o.z * d.z), c = o.x * o.x + o.z * o.z - 1;
      let t0 = -Infinity, t1 = Infinity, ok = true;
      if (a < 1e-12) { if (c > 0) ok = false; }
      else { const D = b * b - 4 * a * c; if (D < 0) ok = false; else { const s = Math.sqrt(D); t0 = (-b - s) / (2 * a); t1 = (-b + s) / (2 * a); } }
      if (ok) {
        if (Math.abs(d.y) < 1e-9) { if (Math.abs(o.y) > 0.5) ok = false; }
        else { const u0 = (-0.5 - o.y) / d.y, u1 = (0.5 - o.y) / d.y; t0 = Math.max(t0, Math.min(u0, u1)); t1 = Math.min(t1, Math.max(u0, u1)); }
      }
      tot++; if (ok && t1 > Math.max(t0, 0)) hit++;
    }
    const wp = m.getWorldPosition(new V3());
    rows.push((hero ? 'H' : 'R') + k + ' sichtbar=' + m.visible + ' drin=' + inside + ' Bildanteil=' + ((100 * hit) / tot).toFixed(1) + '% Skala=' + m.scale.toArray().map((n) => n.toFixed(2)).join('x') + ' Abstand=' + wp.distanceTo(cam.position).toFixed(1) + 'm culled=' + m.frustumCulled);
  });
}
return rows.join('\n');

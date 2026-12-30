// What hangs in the air? (2026-12-29, issue #33) For `live.mjs eval`: measures every mesh and instance of the land against the ground.
//  frei   = the whole thing hangs: its lowest point is this many metres above the ground under it
//  kante  = open edges (no underside, cut off there) above the ground: count, largest gap, where
// Usage: node tools/harness/live.mjs eval "$(cat tools/harness/schwebt.js)"
const W = g.world, H = W.heightAt, T = g.td, rows = new Map(), seen = [], V = new (g.camera.position.constructor)(), skip = /^(terrain|terrainNear|landRim|wallDrift|road|ground|surf|fade|melt|sky|Himmel|dust|Staub|vaultLamp|mineLamp|shoulderScree|groundTracks|Rieselsand|Sandfahne)/i;
const roads = T.paths.flatMap(p => p.samples.filter((_, i) => i % 6 === 0)), near = (x, z) => { let d = 1e9; for (const s of roads) { const q = Math.hypot(s.x - x, s.z - z) - s.hw; if (q < d) d = q; } return d; };
const at = (x, z) => { const M = T.main.samples; let b = 0, d = 1e9; for (let i = 0; i < M.length; i += 6) { const q = (M[i].x - x) ** 2 + (M[i].z - z) ** 2; if (q < d) { d = q; b = i; } } return +(b / M.length * 100).toFixed(1); };
W.group.updateMatrixWorld(true);
const edgesOf = new Map(); // open edges of a geometry, vertices welded by place
const open = geo => { let e = edgesOf.get(geo); if (e) return e; const P = geo.attributes.position, I = geo.index, n = I ? Math.min(I.count, geo.userData.whole ?? Infinity) : P.count, key = new Map(), id = new Int32Array(P.count), cnt = new Map();
  for (let i = 0; i < P.count; i++) { const k = `${Math.round(P.getX(i) * 50)},${Math.round(P.getY(i) * 50)},${Math.round(P.getZ(i) * 50)}`; let j = key.get(k); if (j === undefined) key.set(k, j = i); id[i] = j; }
  for (let i = 0; i + 2 < n; i += 3) { const t = [0, 1, 2].map(k => id[I ? I.getX(i + k) : i + k]); if (t[0] === t[1] || t[1] === t[2] || t[0] === t[2]) continue; for (let k = 0; k < 3; k++) { const a = Math.min(t[k], t[(k + 1) % 3]), b = Math.max(t[k], t[(k + 1) % 3]), q = a * 4194304 + b; cnt.set(q, (cnt.get(q) || 0) + 1); } }
  const s = new Set(); for (const [q, c] of cnt) if (c === 1) { s.add(Math.floor(q / 4194304)); s.add(q % 4194304); } e = [...s]; if (e.length > 6000) e = e.filter((_, i) => i % Math.ceil(e.length / 6000) === 0); edgesOf.set(geo, e); return e; };
const probe = (o, m, name) => { const geo = o.geometry, P = geo.attributes.position; geo.computeBoundingSphere(); const r = geo.boundingSphere.radius * m.getMaxScaleOnAxis(); if (r < 1.2 || r > 4000) return;
  const n = P.count, st = Math.max(1, Math.floor(n / 3000)); let low = 1e9, lx = 0, lz = 0, top = -1e9; for (let i = 0; i < n; i += st) { V.fromBufferAttribute(P, i).applyMatrix4(m); const q = V.y - H(V.x, V.z); if (q < low) { low = q; lx = V.x; lz = V.z; } if (V.y > top) top = V.y; }
  let c = 0, big = 0, bx = 0, bz = 0; for (const i of open(geo)) { V.fromBufferAttribute(P, i).applyMatrix4(m); const q = V.y - H(V.x, V.z); if (q > 0.5) { c++; if (q > big) { big = q; bx = V.x; bz = V.z; } } }
  if (low > 0.35 || c > 3) seen.push({ name, r: +r.toFixed(1), frei: low > 0.35 ? +low.toFixed(1) : 0, kante: c, spalt: +big.toFixed(1), x: Math.round(c ? bx : lx), z: Math.round(c ? bz : lz) }); };
const M4 = W.group.matrixWorld.clone().constructor, tmp = new M4(), full = new M4(); let all = 0;
W.group.traverse(o => { if (!o.isMesh || skip.test(o.name || '') || skip.test(o.material?.name || '')) return; const name = `${o.name || '-'}/${[].concat(o.material)[0]?.name || '-'}`;
  if (o.isInstancedMesh) { for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, tmp); full.multiplyMatrices(o.matrixWorld, tmp); all++; probe(o, full, name); } } else { all++; probe(o, o.matrixWorld, name); } });
for (const s of seen) { const q = rows.get(s.name) || { n: 0, frei: 0, kante: 0, max: 0, wo: [] }; q.n++; if (s.frei) q.frei++; if (s.kante) q.kante++; q.max = Math.max(q.max, s.frei, s.spalt); s.d = Math.round(near(s.x, s.z)); if (s.d < 140) q.wo.push(s); rows.set(s.name, q); }
return { geprueft: all, teile: [...rows].sort((a, b) => b[1].wo.length - a[1].wo.length).slice(0, 26).map(([n, q]) => `${n}: ${q.n} (frei ${q.frei}, Kante ${q.kante}, nah ${q.wo.length}) max ${q.max} | ${q.wo.sort((a, b) => Math.max(b.frei, b.spalt) - Math.max(a.frei, a.spalt)).slice(0, 5).map(s => `${at(s.x, s.z)}% d${s.d} ${s.frei ? 'frei ' + s.frei : 'spalt ' + s.spalt} r${s.r} (${s.x},${s.z})`).join('; ')}`) };

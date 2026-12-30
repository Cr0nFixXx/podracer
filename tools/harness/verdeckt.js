// verdeckt.js: welche im Hauptbild gezeichneten Objekte sind ganz verdeckt? Kaesten gegen die Tiefe des Vorpasses, mit 0/4/8/16 m Zugabe. Zahl der Aufrufe und Dreiecke.
const r = g.renderer, b = r.backend, dev = b.device, T = g.THREE ?? globalThis.THREE, pass = g.post.pre.pass, W = () => new Promise(q => requestAnimationFrame(q));
const seen = new Map(), old = r._renderObjectDirect; const tri = (o, q, grp) => { const c = grp ? grp.count : Math.min(q.index ? q.index.count : q.attributes.position.count, Number.isFinite(q.drawRange.count) ? q.drawRange.count : 1e12); return c / 3 * (o.isInstancedMesh ? o.count : 1); };
const res = []; const N = globalThis.__AT ?? [0];
const grow = [0, 4, 8, 16];
const wgsl = `struct U{vp:mat4x4f,eye:vec4f}; @group(0) @binding(0) var<uniform> u:U; @group(0) @binding(1) var<storage,read> box:array<vec4f>; struct O{@builtin(position) p:vec4f};
@vertex fn v(@builtin(vertex_index) i:u32,@builtin(instance_index) k:u32)->O{ var ix=array<u32,36>(0,1,2,2,1,3,4,6,5,5,6,7,0,4,1,1,4,5,2,3,6,6,3,7,0,2,4,4,2,6,1,5,3,3,5,7); let c=ix[i]; let a=box[k*2u].xyz; let e=box[k*2u+1u].xyz; let s=vec3f(f32(c&1u),f32((c>>1u)&1u),f32((c>>2u)&1u)); var o:O; o.p=u.vp*vec4f(mix(a,e,s),1.0); return o; }`;
const mod = dev.createShaderModule({ code: wgsl }); let pipe = null, fmt = null;
for (const at of N) {
  for (let i = 0; i < at; i++) g.update(1 / 60); await W(); g.render(1 / 60); await W();
  seen.clear(); let on = false; const ub = pass.updateBefore; pass.updateBefore = f => { on = true; try { return ub.call(pass, f); } finally { on = false; } };
  r._renderObjectDirect = function (o, m, sc, cam, l, grp) { if (on && !cam.isOrthographicCamera) { const e = seen.get(o) ?? [0, 0]; e[0]++; e[1] += tri(o, o.geometry, grp); seen.set(o, e); } return old.apply(this, arguments); };
  try { g.render(1 / 60); } finally { delete r._renderObjectDirect; pass.updateBefore = ub; }
  const cam = pass.camera, objs = [...seen.keys()], depth = pass.renderTarget.depthTexture, tex = b.get(depth).texture; if (!tex) return 'keine Tiefe';
  if (fmt !== tex.format + tex.sampleCount) { fmt = tex.format + tex.sampleCount; pipe = dev.createRenderPipeline({ layout: 'auto', vertex: { module: mod, entryPoint: 'v' }, primitive: { topology: 'triangle-list' }, depthStencil: { format: tex.format, depthWriteEnabled: false, depthCompare: 'less-equal' }, multisample: { count: tex.sampleCount } }); }
  const V3 = cam.position.constructor, M4 = cam.matrixWorld.constructor, vp = new M4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse), row = { at, objekte: objs.length, aufrufe: 0, mtri: 0 };
  const boxOf = o => { let B; if (o.isInstancedMesh) { if (!o.boundingBox) o.computeBoundingBox(); B = o.boundingBox.clone(); } else { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); B = o.geometry.boundingBox.clone(); } return B.applyMatrix4(o.matrixWorld); };
  for (const e of seen.values()) { row.aufrufe += e[0]; row.mtri += e[1] / 1e6; }
  const eye = new V3().setFromMatrixPosition(cam.matrixWorld);
  for (const gr of grow) {
    const data = new Float32Array(objs.length * 8), inside = []; objs.forEach((o, i) => { const B = boxOf(o).expandByScalar(gr); data.set([B.min.x, B.min.y, B.min.z, 0, B.max.x, B.max.y, B.max.z, 0], i * 8); inside[i] = B.clone().expandByScalar(1).containsPoint(eye); });
    const ub2 = dev.createBuffer({ size: 80, usage: 72 }), sb = dev.createBuffer({ size: Math.max(32, data.byteLength), usage: 136 }); dev.queue.writeBuffer(ub2, 0, new Float32Array([...vp.elements, eye.x, eye.y, eye.z, 1])); dev.queue.writeBuffer(sb, 0, data);
    const qs = dev.createQuerySet({ type: 'occlusion', count: objs.length }), out = dev.createBuffer({ size: objs.length * 8, usage: 512 | 4 }), read = dev.createBuffer({ size: objs.length * 8, usage: 1 | 8 }), enc = dev.createCommandEncoder();
    const p = enc.beginRenderPass({ colorAttachments: [], occlusionQuerySet: qs, depthStencilAttachment: { view: tex.createView(), depthReadOnly: true } }); p.setPipeline(pipe); p.setBindGroup(0, dev.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ub2 } }, { binding: 1, resource: { buffer: sb } }] }));
    objs.forEach((o, i) => { p.beginOcclusionQuery(i); p.draw(36, 1, 0, i); p.endOcclusionQuery(); }); p.end(); enc.resolveQuerySet(qs, 0, objs.length, out, 0); enc.copyBufferToBuffer(out, 0, read, 0, objs.length * 8); dev.queue.submit([enc.finish()]); await read.mapAsync(1); const v = new BigUint64Array(read.getMappedRange()); let n = 0, t = 0, c = 0; const wer = {};
    objs.forEach((o, i) => { if (v[i] === 0n && !inside[i]) { const e = seen.get(o); n++; c += e[0]; t += e[1]; const k = (o.name || o.material?.name || o.type).replace(/\d+/g, '#'); wer[k] = (wer[k] ?? 0) + e[1] / 1e6; } });
    row['verdeckt_' + gr] = `${c} Aufrufe, ${(t / 1e6).toFixed(2)} M`; if (gr === 8) row.wer = Object.entries(wer).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, x]) => k + ' ' + x.toFixed(2)).join(', '); read.unmap(); [ub2, sb, out, read, qs].forEach(x => x.destroy());
  }
  row.mtri = +row.mtri.toFixed(2); res.push(row);
}
return { tiefe: fmt, res, grenzen: Object.fromEntries(['maxSampledTexturesPerShaderStage', 'maxSamplersPerShaderStage', 'maxStorageBuffersPerShaderStage', 'maxStorageTexturesPerShaderStage', 'maxColorAttachmentBytesPerSample'].map(k => [k, [b.device.limits[k], b.device.adapterInfo ? undefined : 0]])), karte: await navigator.gpu.requestAdapter().then(a => Object.fromEntries(['maxSampledTexturesPerShaderStage', 'maxSamplersPerShaderStage', 'maxStorageBuffersPerShaderStage', 'maxStorageTexturesPerShaderStage', 'maxColorAttachments'].map(k => [k, a.limits[k]]).concat([['features', [...a.features].join(' ')]]))) };

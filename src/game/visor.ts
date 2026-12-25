import * as THREE from 'three/webgpu';

const fields = new Map<string, THREE.DataTexture>();
/** How much of the view one tile covers (in heights of the picture, across and down). */
export const VISOR_FIELD = { classic: [2.4, 1.2], fine: [2, 1] } as const;

export function retainedWater(previous: number, rain: number, spray: number, dt: number) {
  const source = Math.min(1, Math.max(0, rain, spray));
  const seconds = Math.max(0, dt);
  return source > previous ? source + (previous - source) * Math.exp(-6.3 * seconds)
    : Math.max(source, previous - seconds * 0.145);
}

/** A sheet of irregular refraction lenses, not one dot per screen cell.
 * RG = signed lens slope, B = coverage, A = drop phase. Premultiplying
 * by coverage keeps both the silhouette and phase stable through mip levels.
 * `fine` (next chain, plan step 1L): what stands on glass in rain is mostly mist-fine, a few beads, and now and then one that runs and leaves
 * a thin trail. The largest is a good third of what it was (2 % of the picture's height instead of 5.5 %). */
export function visorTile(moving: boolean, fine = false) {
  const id = `${moving}${fine}`, cached = fields.get(id);
  if (cached) return cached;
  const h = fine ? 768 : moving ? 512 : 640, w = 2*h;
  const bytes = new Uint8Array(w*h*4);
  for (let i=0; i<bytes.length; i+=4) bytes[i] = bytes[i+1] = 128;
  let seed = moving ? 24537 : 71012;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;

  function stamp(x: number, y: number, r: number, tail: number) {
    const phase = rand(), lean = rand()-0.5, skew = rand()-0.5;
    const sy = (0.88 + rand()*0.34 + (tail ? 0.54 : 0))*r;
    const refract = Math.min(1, r/(fine ? 6 : 9) + 0.31);
    for (let j=Math.floor(y-sy-tail); j<=y+sy; j++) {
      const v = (j-y)/sy, t = tail ? Math.min(1, Math.max(0, (y-j)/tail)) : 0;
      const axis = x + r*(lean*Math.min(1, Math.abs(v))*0.27 + t*Math.sin(5*t+phase*6.28)*0.51);
      for (let i=Math.floor(axis-r*1.3); i<=axis+r*1.3; i++) {
        const u = (i-axis)/r;
        const d = u*u*(1 + skew*v*0.62) + v*v;
        const head = Math.max(0, Math.min(1, (1-d)*4.25));
        const run = t > 0 ? Math.max(0, 1-t-6*u*u)*0.46 : 0;
        const mask = Math.max(head, run);
        if (!mask) continue;
        const k = 4*(((j+h)%h)*w + (i+w)%w);
        if (mask*255 <= bytes[k+2]) continue;
        bytes[k] = 128 + Math.round(114*u*mask*refract);
        bytes[k+1] = 128 + Math.round(112*v*head*refract);
        bytes[k+2] = Math.round(255*mask);
        bytes[k+3] = Math.round(255*mask*phase);
      }
    }
  }

  for (let i=0; i<(fine ? (moving ? 46 : 1450) : moving ? 87 : 695); i++) {
    const x = rand()*w, y = rand()*h, r = fine ? (moving ? 2.1+rand()*2.7 : 1.1+rand()**4*4) : moving ? 2.9+rand()*7.9 : 1.84+rand()**2.5*12.75;
    stamp(x,y,r,moving ? (fine ? 40+rand()**2*120 : 9+rand()**2*61) : 0);
    if (r > (fine ? 3.4 : 5)) {
      const dir = rand()*Math.PI*2, offset = r*(1.45+rand()*1.4);
      stamp(x+offset*Math.cos(dir),y+offset*Math.sin(dir),r*(0.19+rand()*0.24),0);
    }
  }
  const map = new THREE.DataTexture(bytes,w,h);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true; map.needsUpdate = true;
  fields.set(id,map);
  return map;
}
import * as THREE from 'three/webgpu';

const fields = new Map<boolean, THREE.DataTexture>();

/** Exhaust heat-haze UV amplitude (calibrated down from 0.00275 for crisp, subtle supersonic shimmer). */
export const HEAT_HAZE_AMP = 0.00125;

export interface LensWetState {
  /** Total water clinging to the lens (0..1). Persists when entering a tunnel and dries slowly. */
  wet: number;
  /** Accumulated birth clock for stationary droplets (pauses under a roof so no new drops spawn). */
  birth: number;
  /** Active incoming water (0..1, rain outside + wake spray). */
  feed: number;
}

/**
 * Pure per-frame lens-wetness integrator (2026-12-21):
 *  - Open rain and lake/puddle spray wet the visor quickly (~0.55 s).
 *  - Entering a tunnel (`cover -> 1`) stops *new* raindrops from spawning (`birth` pauses),
 *    while existing droplets cling to the glass and slowly blow off / evaporate over ~10–22 s
 *    depending on airspeed (still ~80 % present 2 s into a tunnel!).
 *  - Quick dry-weather lake/puddle spray clears somewhat faster (~4–6 s) once back on dry open road.
 */
export function stepLensWet(
  prev: LensWetState,
  rain: number,
  splash: number,
  cover: number,
  speedMs: number,
  dt: number,
  snap = false,
): LensWetState {
  const c = Math.max(0, Math.min(1, cover));
  const r = Math.max(0, Math.min(1, rain));
  const sp = Math.max(0, Math.min(1, splash));
  const rainIn = r * (1 - c);
  const feed = Math.max(rainIn, sp);
  if (snap || dt <= 0) {
    return { wet: snap ? feed : prev.wet, birth: prev.birth, feed };
  }
  const d = Math.min(0.25, dt);
  const spdN = Math.max(0, Math.min(1.25, (Number.isFinite(speedMs) ? speedMs : 0) / 150));
  let wet = prev.wet;
  if (feed > wet) {
    wet += (feed - wet) * (1 - Math.exp(-d * 4.4));
  } else {
    // Under a roof during rain (tunnel) or right after rain: slow, realistic slipstream blow-off.
    const inTunnelOrRain = c > 0.35 || r > 0.05;
    const rate = inTunnelOrRain ? (0.038 + 0.052 * spdN) : (0.095 + 0.065 * spdN);
    wet = Math.max(feed, wet - rate * d);
  }
  // Freeze new bead births in a dry tunnel; only active incoming water (or tiny drift) cycles beads.
  const birthRate = 0.22 * feed + (c < 0.5 && r > 0.05 ? 0.015 * (1 - c) : 0);
  return { wet, birth: prev.birth + d * birthRate, feed };
}

/** A sheet of irregular spherical-cap refraction lenses, not one dot per screen cell.
 * RG = signed lens slope (steep meniscus near rim), B = coverage, A = drop phase.
 * Premultiplying by coverage keeps both the silhouette and phase stable through mip levels. */
export function visorTile(moving: boolean) {
  const cached = fields.get(moving);
  if (cached) return cached;
  const h = moving ? 512 : 640, w = 2*h;
  const bytes = new Uint8Array(w*h*4);
  for (let i=0; i<bytes.length; i+=4) bytes[i] = bytes[i+1] = 128;
  let seed = moving ? 24537 : 71012;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;

  function stamp(x: number, y: number, r: number, tail: number) {
    const phase = rand(), lean = rand()-0.5, skew = rand()-0.5;
    const sy = (0.9 + rand()*0.36 + (tail ? 0.62 : 0))*r;
    const refract = Math.min(1, r/7.5 + 0.36);
    for (let j=Math.floor(y-sy-tail); j<=y+sy; j++) {
      const v = (j-y)/sy, t = tail ? Math.min(1, Math.max(0, (y-j)/tail)) : 0;
      const axis = x + r*(lean*Math.min(1, Math.abs(v))*0.29 + t*Math.sin(5.4*t+phase*6.28)*0.56);
      // Slight beading along running rivulet tails
      const bead = tail ? 0.78 + 0.28 * Math.sin(t * 22 + phase * 19) : 1;
      for (let i=Math.floor(axis-r*1.35); i<=axis+r*1.35; i++) {
        const u = (i-axis)/r;
        const d = u*u*(1 + skew*v*0.58) + v*v;
        // Crisp meniscus edge with plump convex dome interior
        const head = Math.max(0, Math.min(1, (1-d)*3.6));
        const run = t > 0 ? Math.max(0, 1-t*0.92-4.8*u*u)*0.64*bead : 0;
        const mask = Math.max(head, run);
        if (!mask) continue;
        const k = 4*(((j%h)+h)%h*w + ((i%w)+w)%w);
        if (mask*255 <= bytes[k+2]) continue;
        // Spherical-cap lens slope: steeper toward the droplet rim for vivid refraction & specular crescent
        const dome = head > 0 ? 1 / Math.sqrt(Math.max(0.28, 1 - Math.min(0.96, d) * 0.62)) : 1.0;
        const su = Math.max(-1, Math.min(1, u * dome * 0.88)) * mask * refract;
        const sv = Math.max(-1, Math.min(1, v * dome * 0.88)) * head * refract;
        bytes[k] = 128 + Math.round(122 * su);
        bytes[k+1] = 128 + Math.round(122 * sv);
        bytes[k+2] = Math.round(255*mask);
        bytes[k+3] = Math.round(255*mask*phase);
      }
    }
  }

  for (let i=0; i<(moving ? 96 : 450); i++) {
    const x = rand()*w, y = rand()*h;
    // Clean, realistic size hierarchy: a few crisp hero droplets, sleek medium beads & fine spray (no cloudy clumping)
    const hero = !moving && i < 18;
    const r = moving ? 2.8+rand()**1.4*7.2 : hero ? 7.6+rand()*4.8 : 1.6+rand()**2.4*8.2;
    stamp(x,y,r,moving ? 18+rand()**1.6*84 : 0);
    if (r > 6.0) {
      const nSat = hero ? 2 : 1;
      for (let s = 0; s < nSat; s++) {
        const dir = rand()*Math.PI*2, offset = r*(1.4+rand()*1.35);
        stamp(x+offset*Math.cos(dir),y+offset*Math.sin(dir),r*(0.2+rand()*0.24),0);
      }
    }
  }
  const map = new THREE.DataTexture(bytes,w,h);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.minFilter = THREE.LinearMipmapLinearFilter; map.magFilter = THREE.LinearFilter;
  map.generateMipmaps = true; map.needsUpdate = true;
  fields.set(moving,map);
  return map;
}
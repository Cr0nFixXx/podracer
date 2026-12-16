import { TileNoise, clamp01, sstep } from './texCore';

/** One seamless linear tile. RG: signed capillary slopes in the wind frame,
 * B: local elevation, A: the curved walls of bubbles in breaking foam. */
export function capillaryTile(n: number) {
  const size = n*n, mask = n-1;
  const along = new Float32Array(size), across = new Float32Array(size), level = new Float32Array(size);
  const sin = Float32Array.from({ length: n }, (_,i) => Math.sin(2*Math.PI*i/n));
  let seed = 193733;
  const random = () => (seed = (Math.imul(seed,1664525)+1013904223) >>> 0) / 4294967296;
  // Integer wave vectors close over the tile. Short waves have less height,
  // but span a broader fan about the wind than the long swells do.
  for (let j=0; j<48; j++) {
    // A gravity/capillary spectrum, not constant energy per octave. The shortest
    // bands contribute to roughness, rather than turning into bright individual pixels.
    const f = 4*Math.pow(13,j/48), angle = (random()-0.5)*(0.72+j/24);
    const kx = Math.round(f*Math.cos(angle)), ky = Math.round(f*Math.sin(angle));
    const offset = Math.floor(n*random()), strength = (0.53+0.62*random()) / (1 + (f/13)**2);
    const ax = strength*kx/f, az = strength*ky/f, height = strength*6/f;
    for (let y=0; y<n; y++) {
      let phase = offset+y*ky;
      for (let i=y*n; i<(y+1)*n; i++, phase+=kx) {
        const slope = sin[(phase+n/4)&mask];
        along[i] += ax*slope;
        across[i] += az*slope;
        level[i] += height*sin[phase&mask];
      }
    }
  }
  const byte = (v: number) => Math.round(Math.max(0,Math.min(255,v)));
  const cells = 32, points = Float32Array.from({length: cells*cells*2}, () => 0.07 + 0.86*random());
  const pixels = new Uint8Array(size*4);
  for (let y=0,i=0; y<n; y++) for (let x=0; x<n; x++,i++) {
    const u = x*cells/n + along[i]*0.031, v = y*cells/n + across[i]*0.049;
    const cx = Math.floor(u), cy = Math.floor(v);
    let nearest = 8, second = 8;
    for (let b=cy-1; b<=cy+1; b++) for (let a=cx-1; a<=cx+1; a++) {
      const index = 2*((b & 31)*cells+(a & 31));
      const d = (u-a-points[index])**2 + (v-b-points[index+1])**2;
      if (d < nearest) { second = nearest; nearest = d; }
      else if (d < second) second = d;
    }
    pixels[4*i] = byte(128 + along[i]*16);
    pixels[4*i+1] = byte(128 + across[i]*31);
    pixels[4*i+2] = byte(128 + level[i]*29);
    pixels[4*i+3] = byte(255 - (Math.sqrt(second)-Math.sqrt(nearest))*1060);
  }
  return pixels;
}

/** Folded basalt rafts: RG contains the lip normal, B the open joints, A a
 * slightly different thermal mass for each plate. No image-space noise. */
export function crustTile(n: number) {
  const noise = new TileNoise(5721), points = [0,0,0,0];
  const pixels = new Uint8Array(4*n*n), height = new Float32Array(n*n);
  for (let y=0,i=0; y<n; y++) for (let x=0; x<n; x++,i++) {
    const u = x/n, v = y/n;
    const fold = noise.fbm(u,v,5,5), twist = noise.fbm(u+0.42,v-0.13,7,4);
    const a = u + 0.061*(fold-0.5), b = v + 0.066*(twist-0.5);
    noise.worley(a-Math.floor(a),b-Math.floor(b),11,points);
    const edge = points[1]-points[0];
    const seam = 1-sstep(0.013,0.094+0.127*twist,edge);
    const bulk = clamp01(0.15+points[2]*0.54+fold*0.36-0.16*twist);
    height[i] = (1-seam*0.87)*(bulk+0.09*twist);
    pixels[4*i+2] = Math.round(255*seam);
    pixels[4*i+3] = Math.round(255*bulk);
  }
  for (let y=0,i=0; y<n; y++) for (let x=0; x<n; x++,i++) {
    const dx = height[y*n+(x+n-1)%n]-height[y*n+(x+1)%n];
    const dz = height[((y+n-1)%n)*n+x]-height[((y+1)%n)*n+x];
    const k = 127/Math.sqrt(0.058+dx*dx+dz*dz);
    pixels[4*i] = 128 + Math.round(k*dx);
    pixels[4*i+1] = 128 + Math.round(k*dz);
  }
  return pixels;
}
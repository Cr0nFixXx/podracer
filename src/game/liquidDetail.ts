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
    const f = 5*Math.pow(20,j/48), angle = (random()-0.5)*(0.61+j/23);
    const kx = Math.round(f*Math.cos(angle)), ky = Math.round(f*Math.sin(angle));
    const offset = Math.floor(n*random()), strength = (0.53+0.62*random()) * (1-0.42*j/48);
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
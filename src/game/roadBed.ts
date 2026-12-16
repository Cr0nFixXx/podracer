import type { Sample } from './trackBuilder';
import { SURF, SURFACES } from './surfaces';

function ease(x: number) {
  const f = Math.min(1, Math.max(0, x));
  return f*f*(3-2*f);
}

/** The snow deck, liquid basins and built features already own their heights. */
function dryRoad(s: Sample) {
  // Tunnel decks stay level even if the ceiling is open or lifted independently.
  return !(s.gap || s.lake || s.lvl || s.zeroG || s.ramp || s.tun || s.roof || s.bridge || s.underpass || s.openL || s.openR ||
    SURFACES[s.surf]?.flat || s.surf === SURF.ice || s.surf === SURF.powder || s.surf === SURF.deck);
}

export function canScatter(s: Sample) {
  return dryRoad(s) && s.surf !== SURF.road && s.surf !== SURF.snow && s.surf !== SURF.dunes &&
    Math.abs(((s.s + 1300) % 1400)-700) > 12;
}

/** Shallow erosion measured in metres. The mesh and the player's suspension
 * read the same world-space function; the collision envelope stays conservative. */
export function bedHeight(s: Sample, x: number, z: number, lat: number) {
  if (!dryRoad(s)) return 0;
  const edge = Math.abs(lat) / s.hw;
  if (edge >= 0.928) return 0;
  // Flatten at the maintenance strips, which repeat every 1.4 km after 800 m.
  const pad = ease((Math.abs(((s.s + 1300) % 1400)-700)-7)/13);
  const along = 0.184*x + 0.097*z, cross = 0.142*z - 0.069*x;
  const folded = Math.sin(along + 1.31*Math.sin(cross*0.684));
  const runnel = Math.sin(cross*2.19 + 0.473*folded + Math.sin(along*0.76));
  const wash = (folded*0.52 + runnel*0.29 + Math.cos(0.316*x - 0.195*z + runnel)*0.19);
  const depth = s.surf === SURF.road ? 0.32 : s.surf === SURF.snow ? 0.54 :
    s.surf === SURF.dunes || s.surf === SURF.sand || s.surf === SURF.regolith ? 0.71 : 1;
  const h = 0.121*wash - 0.036 - 0.021*Math.max(0, -runnel);
  return Math.min(0.059,h)*depth*pad*ease((0.928-edge)/0.2);
}

/** A seamless bed of embedded rock fragments, not a repeating road atlas.
 * RG slope, B mineral colour and A the fraction of exposed aggregate. */
export function gritTile(n: number) {
  const h = new Float32Array(n*n), tone = new Float32Array(n*n);
  let seed = 245192;
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const at = (x: number, y: number) => ((y+n)%n)*n + (x+n)%n;
  for (let k=0; k<3400; k++) {
    const x = rnd()*n, y = rnd()*n, a = rnd()*Math.PI;
    const co = Math.cos(a), si = Math.sin(a);
    const r = (0.0038+0.017*rnd()**3)*n, ratio = 1.06 + rnd()*1.65;
    const shade = rnd(), lift = (0.4+0.6*rnd())*Math.min(1,r*55/n);
    for (let j=Math.ceil(y-r); j<=y+r; j++) for (let i=Math.ceil(x-r); i<=x+r; i++) {
      const u = ((i-x)*co+(j-y)*si)/r, v = ((j-y)*co-(i-x)*si)*ratio/r;
      const d = Math.max(u*u+v*v, Math.abs(u*0.73+v*0.93));
      const p = at(i,j), raised = lift*ease((1-d)*1.68);
      if (raised > h[p]) { h[p]=raised; tone[p]=shade; }
    }
  }
  const out = new Uint8Array(n*n*4);
  for (let y=0; y<n; y++) for (let x=0; x<n; x++) {
    const i = y*n + x;
    out[i*4] = 128 + Math.round(95*(h[at(x-1,y)]-h[at(x+1,y)]));
    out[i*4+1] = 128 + Math.round(95*(h[at(x,y-1)]-h[at(x,y+1)]));
    out[i*4+2] = 255*tone[i]; out[i*4+3] = 255*h[i];
  }
  return out;
}
import { DS, frameAt, nearestOnPath, type Path, type Sample } from './trackBuilder';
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

/** Natural rock caves (tun === 3) may also hold fallen floor scree & rubble; built tunnels and open roofs stay clear. */
function caveFloor(s: Sample) {
  return s.tun === 3 && s.roof > 0 && !(s.gap || s.lake || s.lvl || s.zeroG || s.ramp || s.bridge || s.underpass || s.openL || s.openR ||
    SURFACES[s.surf]?.flat || s.surf === SURF.ice || s.surf === SURF.powder || s.surf === SURF.deck);
}

export function canScatter(s: Sample) {
  return (dryRoad(s) || caveFloor(s)) && s.surf !== SURF.snow &&
    Math.abs(((s.s + 1300) % 1400)-700) > 12;
}

/** Measure across the actual parent road, not along the branch. Its material
 * runs onto the spur until both decks have separated, even on a banked turn. */
export function forkSoil(main: Path, path: Path, i: number, x: number, z: number, y: number) {
  if (path.alt !== 'mine' && path.alt !== 'gorge') return null;
  const tail = path.samples.length - 1 - i, inward = Math.min(i, tail);
  if (inward >= 70) return null;
  const start = i < tail, s = path.samples[i];
  const soil = path.samples[start ? 0 : path.samples.length - 1].surf;
  if (!soil || !s.surf || s.roof || s.gap || s.bridge || s.ramp || s.lake) return null;
  const guess = start ? path.mainFrom + i : path.mainTo - tail;
  const idx = nearestOnPath(main, x, z, guess, 42, 42);
  const f = frameAt(main, idx, x, z);
  if (f.s.surf !== soil || f.gap || f.s.lake || f.s.bridge) return null;
  const edge = Math.abs(f.lat) - f.hw;
  const k = ease((70-inward)/14);
  const cover = k * (1 - ease((edge-1.3)/10));
  if (edge >= 11.3) return { y, cover: 0 };
  // Extend the bank's tangent over the join. The old nearest-row step cut
  // visible teeth through the branch wherever the parent was climbing.
  const next = main.samples[(idx + (f.along >= 0 ? 1 : -1) + main.samples.length) % main.samples.length];
  const t = Math.min(1, Math.abs(f.along) / DS);
  const bank = f.s.bank + t * (next.bank - f.s.bank);
  const level = f.s.y + t * (next.y - f.s.y) - f.lat * bank;
  const tucked = Math.min(y, level - 0.12);
  // Only cut into a raised branch. Never lift a low spur to a higher road.
  const seam = Math.min(y, tucked + (level - tucked) * ease((edge + 4) / 4));
  return { y: y + (seam-y) * k * (1-ease(edge/9)), cover };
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
  // Broken cross-ridges in the hardpan and small channels in the loose layer.
  // Keep the same spatial phase at a change of material, not one phase per tile.
  const bars = Math.sin(0.43*x - 0.689*z + folded*1.71 + runnel);
  const cut = Math.max(0, Math.sin(0.817*x + 0.346*z - 1.46*runnel) - 0.26);
  const loose = s.surf === SURF.dunes || s.surf === SURF.sand || s.surf === SURF.regolith;
  const rocky = s.surf === SURF.rock || s.surf === SURF.basalt || s.surf === SURF.gravel || s.surf === SURF.crust || s.surf === SURF.reef;
  const depth = s.surf === SURF.road ? 0.78 : s.surf === SURF.snow ? 0.62 : rocky ? 1.18 : loose ? 1.02 : 1.05;
  // Cross-cut the wash with shorter wind shelves, broken bedrock humps and shallow eroded ruts/potholes.
  const shelf = Math.sin(0.692*x + 0.826*z + 1.2*folded - 0.81*runnel);
  const fluting = (shelf - 0.28*shelf*shelf)*(0.038 + 0.018*runnel);
  const hump = Math.max(0, Math.sin(0.51*x + 0.29*z + 1.1*bars) - 0.18);
  const pit = Math.max(0, Math.cos(0.63*z - 0.44*x + 0.9*shelf) - 0.42);
  const h = 0.195*wash - 0.025 + bars*(0.072 + 0.020*folded) - cut*cut*0.135 + fluting + hump*hump*0.145 - pit*pit*0.16;
  // Tracked surfaces have a 14 cm decal allowance. Roll off the deepest
  // channels before they can pull a corner of a strip under the nominal deck (positive humps still read boldly!).
  const tracked = loose || s.surf === SURF.beach || s.surf === SURF.ash;
  let y = Math.max(-0.245, Math.min(0.155, h * depth));
  if (tracked && y < -0.09) y = -0.09 + 0.036 * Math.tanh((y + 0.09) / 0.036);
  return y*pad*ease((0.928-edge)/0.2);
}

/** A seamless bed of embedded rock fragments, not a repeating road atlas.
 * RG slope, B mineral colour and A the fraction of exposed aggregate. */
export function gritTile(n: number) {
  const h = new Float32Array(n*n), tone = new Float32Array(n*n);
  let seed = 245192;
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  const at = (x: number, y: number) => ((y+n)%n)*n + (x+n)%n;
  // Wide, cleaved slabs embedded among smaller chips. The upper face is
  // chipped along its edge rather than a smooth radial hump.
  for (let k=0; k<6600; k++) {
    const x = rnd()*n, y = rnd()*n, a = rnd()*Math.PI;
    const co = Math.cos(a), si = Math.sin(a);
    const flake = k % 5 === 0;
    const r = (0.0038+(flake ? 0.037 : 0.014)*rnd()**3)*n, ratio = (flake ? 1.66 : 1.06) + rnd()*1.65;
    const shade = rnd(), lift = (0.43+0.57*rnd())*Math.min(1,r*68/n);
    for (let j=Math.ceil(y-r); j<=y+r; j++) for (let i=Math.ceil(x-r); i<=x+r; i++) {
      const u = ((i-x)*co+(j-y)*si)/r, v = ((j-y)*co-(i-x)*si)*ratio/r;
      const edge = flake ? Math.max(0.23-u*0.59+v*0.92,0.19+u*0.91-v*0.56) : 0;
      const d = Math.max(u*u+v*v, Math.abs(u*0.73+v*0.93), edge);
      const split = flake ? 1-0.43*ease(1-Math.abs((u-0.41*v+shade-0.5)*8)) : 1;
      const p = at(i,j), raised = lift*ease((1-d)*(flake ? 4.2 : 1.83))*(0.83+0.17*u)*split;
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
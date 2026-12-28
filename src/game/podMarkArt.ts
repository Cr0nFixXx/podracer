// What is printed on the engine cells (plan step 3T): one sheet per racer with its own emblem, name, warnings and type plate, worn by the wind.
// Every emblem is drawn for this game. Places on the skin: podMarks.ts.
import * as THREE from 'three/webgpu';
import * as TSLn from 'three/tsl';
import { PILOTS, PODS, type PodDef } from './data';
import { podLayout } from './podLayouts';
import { SHEET, SHEET_H, SHEET_W, type Mark } from './podMarks';
import { coated } from './render/coat';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const { float, texture, uv } = TSLn as any;
const INK = '#14171b', PAPER = '#f0eadd', TAU = Math.PI * 2;

/** Draws in units of 1/100 of the badge radius, middle at 0, y down. */
class Pen {
  constructor(readonly g: CanvasRenderingContext2D, readonly hot: string) {}
  fill(d: string, c = PAPER) { this.g.fillStyle = c; this.g.fill(new Path2D(d)); }
  line(d: string, w: number, c = PAPER) { const g = this.g; g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(new Path2D(d)); }
  disc(x: number, y: number, r: number, c = PAPER) { const g = this.g; g.fillStyle = c; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); }
  ring(r: number, w: number, c = PAPER) { const g = this.g; g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, 0, TAU); g.stroke(); }
  turn(n: number, fn: (i: number) => void, from = 0) { for (let i = 0; i < n; i++) { this.g.save(); this.g.rotate(from + i / n * TAU); fn(i); this.g.restore(); } }
  both(fn: () => void) { fn(); this.g.save(); this.g.scale(-1, 1); fn(); this.g.restore(); }
}
type Badge = 'disc' | 'hex' | 'shield' | 'rhomb' | 'square' | 'drop' | 'oct';
const BADGE: Record<Badge, string> = {
  disc: 'M96 0A96 96 0 1 1 -96 0A96 96 0 1 1 96 0Z', hex: 'M0 -98L85 -49V49L0 98L-85 49V-49Z', shield: 'M-80 -88H80V8C80 56 38 84 0 98C-38 84 -80 56 -80 8Z', rhomb: 'M0 -98L98 0L0 98L-98 0Z',
  square: 'M-84 -92H84L92 -84V84L84 92H-84L-92 84V-84Z', drop: 'M0 -98C44 -60 92 -34 92 20C92 66 50 97 0 97C-50 97 -92 66 -92 20C-92 -34 -44 -60 0 -98Z', oct: 'M-40 -96H40L96 -40V40L40 96H-40L-96 40V-40Z',
};
const EMBLEM: Record<string, [Badge, (p: Pen) => void]> = {
  aurora: ['disc', p => { for (const [x, h, c] of [[-50, 34, 0], [-25, 62, 1], [0, 74, 0], [25, 58, 1], [50, 36, 0]]) p.line(`M${x} 34C${x + 12} ${34 - h * 0.4} ${x - 12} ${34 - h * 0.8} ${x + 4} ${34 - h * 1.35}`, 11, c ? p.hot : PAPER); p.line('M-66 50H66', 7); }],
  brute: ['hex', p => { p.ring(66, 11); p.turn(6, () => { p.fill('M-8 -60H8L6 -18H-6Z'); p.disc(0, -44, 9, p.hot); }); p.disc(0, 0, 19); p.disc(0, 0, 8, INK); }],
  gasvaro: ['disc', p => { p.line('M0 -56L-46 42M0 -56L46 42', 8); p.line('M-58 38A96 96 0 0 0 58 38', 10); for (const a of [-40, -20, 20, 40]) p.line(`M${a} ${56 - Math.abs(a) * 0.14}V${66 - Math.abs(a) * 0.16}`, 5); p.line('M0 -56L20 62', 7, p.hot); p.disc(0, -56, 11); }],
  bomquad: ['oct', p => { p.turn(4, i => p.fill('M-6 -13L-10 -40Q-14 -60 -30 -72H30Q14 -60 10 -40L6 -13Z', i % 2 ? p.hot : PAPER)); p.disc(0, 0, 10); }],
  mavik: ['rhomb', p => { p.fill('M0 -80L11 -22L8 10H-8L-11 -22Z'); p.fill('M-32 12H32L25 23H-25Z', p.hot); p.fill('M-5 25H5V58H-5Z'); p.disc(0, 65, 8); }],
  rattis: ['drop', p => { p.both(() => { p.fill('M-5 -32C-34 -48 -76 -4 -62 60C-38 44 -12 16 -5 -6Z'); p.line('M-14 -14C-34 -10 -50 16 -54 44', 4, INK); }); p.fill('M0 -58C13 -58 14 -32 11 0C9 32 4 54 0 68C-4 54 -9 32 -11 0C-14 -32 -13 -58 0 -58Z', p.hot); }],
  aldo: ['square', p => { p.line('M-66 -26H18A20 20 0 1 0 -2 -46', 11); p.line('M-66 4H44A22 22 0 1 1 22 26', 11, p.hot); p.line('M-66 34H-6A17 17 0 1 1 -23 51', 11); }],
  teemo: ['shield', p => { p.line('M0 -66V74M-58 -12H58', 9); for (const x of [-36, 36]) for (const y of [-50, 18]) p.disc(x, y, 9, p.hot); }],
  elana: ['disc', p => { p.fill('M-74 -10C-44 -42 -16 -34 0 -8C16 -34 44 -42 74 -10C44 -18 24 -10 13 12L7 52L0 66L-7 52L-13 12C-24 -10 -44 -18 -74 -10Z'); p.disc(0, -30, 9, p.hot); }],
  odo: ['shield', p => { p.both(() => p.line('M-8 -24C-40 -66 -74 -24 -58 10C-46 32 -22 20 -30 0', 13)); p.fill('M-15 -18H15L10 40L0 58L-10 40Z', p.hot); }],
  cyclone: ['disc', p => { p.turn(5, i => p.fill('M0 -9C22 -22 30 -50 10 -74C-8 -52 -9 -28 0 -9Z', i ? PAPER : p.hot)); p.disc(0, 0, 11); }],
  halo: ['hex', p => { p.ring(44, 12); p.line('M-80 8A82 24 -14 1 0 80 -8A82 24 -14 1 0 -80 8Z', 7, p.hot); }],
  manta: ['rhomb', p => { p.fill('M0 -50C24 -30 50 -16 76 4C46 8 25 17 8 34L0 80L-8 34C-25 17 -46 8 -76 4C-50 -16 -24 -30 0 -50Z'); p.both(() => p.disc(-13, -14, 5, p.hot)); }],
  volt: ['square', p => { p.fill('M14 -80L-38 10H-5L-16 80L40 -14H6Z', p.hot); p.line('M-66 -46V46M66 -46V46', 8); }],
  kestrel: ['drop', p => { p.fill('M0 -74C10 -52 14 -34 14 -20L66 30L21 17L11 68L0 52L-11 68L-21 17L-66 30L-14 -20C-14 -34 -10 -52 0 -74Z'); p.disc(0, -36, 6, p.hot); }],
  vanta: ['oct', p => { for (const [x, c] of [[-34, 0], [4, 1], [42, 0]]) p.fill(`M${x - 22} -66C${x + 6} -34 ${x + 4} 22 ${x - 28} 70C${x + 14} 34 ${x + 22} -34 ${x - 22} -66Z`, c ? p.hot : PAPER); }],
  codex: ['square', p => { p.line('M-34 -44L-68 0L-34 44M34 -44L68 0L34 44', 13); p.line('M12 -56L-12 56', 11, p.hot); }],
  vesper: ['disc', p => { p.fill('M20 -74A76 76 0 1 0 20 74A58 58 0 1 1 20 -74Z'); p.turn(4, () => p.fill('M0 -20L5 -5H-5Z', p.hot)); }],
  bastion: ['shield', p => { p.fill('M-50 -64H-28V-44H-11V-64H11V-44H28V-64H50V-20H38V60H-38V-20H-50Z'); p.fill('M-14 60V24A14 14 0 0 1 14 24V60Z', p.hot); }],
  gpt01: ['hex', p => { p.turn(6, i => p.line('M0 -14V-74M0 -42L-17 -59M0 -42L17 -59', 8, i % 2 ? p.hot : PAPER)); p.disc(0, 0, 10); }],
  silex: ['rhomb', p => { p.fill('M0 -84L36 8L20 42L11 32V66H-11V32L-20 42L-36 8Z'); p.line('M0 -56L10 0L0 26M0 -56L-12 4', 5, p.hot); }],
  nautil: ['disc', p => { p.line('M66 22C48 66 -20 76 -52 38C-78 4 -56 -50 -8 -56C32 -58 52 -20 34 8C20 30 -12 28 -17 4C-19 -13 -2 -21 9 -11', 12); p.disc(9, -11, 8, p.hot); }],
  vortex: ['oct', p => { p.turn(3, i => p.line('M0 -14C34 -22 58 -48 32 -80', 14, i ? PAPER : p.hot)); p.disc(0, 0, 13); }],
  khepra: ['drop', p => { p.disc(0, -48, 22, p.hot); p.fill('M0 -20C40 -20 54 12 46 44C38 70 16 80 0 80C-16 80 -38 70 -46 44C-54 12 -40 -20 0 -20Z'); p.line('M0 -16V78M-44 14C-20 4 20 4 44 14', 6, INK); }],
  helix: ['square', p => { for (const y of [-56, -30, 4, 34, 60]) p.line(`M-22 ${y}H22`, 5); p.line('M-34 -78C48 -46 -48 -4 34 28C50 40 30 66 -30 80', 11); p.line('M34 -78C-48 -46 48 -4 -34 28C-50 40 -30 66 30 80', 11, p.hot); }],
  cinder: ['disc', p => { p.fill('M0 -80C8 -50 50 -28 41 20C36 52 16 70 0 70C-25 70 -46 48 -41 16C-37 -8 -20 -14 -18 -36C-2 -28 -7 -58 0 -80Z'); p.fill('M3 2C18 20 20 40 5 56C-18 54 -24 30 3 2Z', p.hot); }],
};

const rough = (seed: number) => () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

function paint(def: PodDef, k: number) {
  const c = document.createElement('canvas'); c.width = SHEET_W * k; c.height = SHEET_H * k; const g = c.getContext('2d')!; g.scale(k, k); g.textBaseline = 'middle';
  const hot = '#' + new THREE.Color(def.colors[2]).lerp(new THREE.Color('#ffffff'), 0.12).getHexString(), pilot = PILOTS.find(p => p.id === def.pilotId)!, engines = podLayout(def).engines.length;
  const on = (m: Mark, fn: (w: number, h: number) => void) => { const [x, y, w, h] = SHEET[m]; g.save(); g.translate(x, y); g.beginPath(); g.rect(0, 0, w, h); g.clip(); fn(w, h); g.restore(); };
  const type = (s: string, x: number, y: number, size: number, o: { c?: string; w?: number; rim?: number; to?: CanvasTextAlign; fit?: number } = {}) => {
    g.font = `${o.w ?? 700} ${size}px Rajdhani, "Arial Narrow", sans-serif`; const wide = g.measureText(s).width, sq = o.fit && wide > o.fit ? o.fit / wide : 1; g.save(); g.translate(x, y); g.scale(sq, 1); g.textAlign = o.to ?? 'left';
    if (o.rim) { g.strokeStyle = INK; g.lineWidth = o.rim; g.lineJoin = 'round'; g.strokeText(s, 0, 0); } g.fillStyle = o.c ?? PAPER; g.fillText(s, 0, 0); g.restore();
  };
  const card = (w: number, h: number, c = INK) => { g.fillStyle = c; g.beginPath(); g.roundRect(3, 3, w - 6, h - 6, 10); g.fill(); };
  const sign = (x: number, y: number, s: number) => { g.fillStyle = hot; g.beginPath(); g.moveTo(x + s / 2, y); g.lineTo(x + s, y + s * 0.88); g.lineTo(x, y + s * 0.88); g.closePath(); g.fill(); g.fillStyle = INK; g.fillRect(x + s * 0.455, y + s * 0.3, s * 0.09, s * 0.3); g.fillRect(x + s * 0.455, y + s * 0.67, s * 0.09, s * 0.09); };

  // two lines: the word in big letters, under it a bar in the glow colour and the type code
  const full = def.name.toUpperCase(), cut = full.includes(' ') ? full.lastIndexOf(' ') : full.lastIndexOf('-'), word = cut > 0 ? full.slice(0, cut) : full, code = cut > 0 ? full.slice(cut + 1) : '';
  on('name', w => {
    type(word, 26, 142, 268, { rim: 18, fit: w - 52 }); g.font = '700 150px Rajdhani, "Arial Narrow", sans-serif'; const cw = Math.min(w * 0.55, g.measureText(code).width);
    g.fillStyle = INK; g.fillRect(20, 300, w - cw - 86, 62); g.fillStyle = hot; g.fillRect(28, 308, w - cw - 102, 46); type(code, w - 26, 334, 150, { to: 'right', rim: 14, fit: w * 0.55 });
  });
  on('line', (w, h) => type(full, w / 2, h / 2 + 6, 158, { to: 'center', rim: 12, fit: w - 30 }));
  on('crew', (w, h) => type(pilot.name.toUpperCase(), w / 2, h / 2 + 3, 90, { to: 'center', rim: 9, fit: w - 30, w: 600 }));
  on('emblem', w => { g.translate(w / 2, w / 2); g.scale(w / 212, w / 212); const [badge, draw] = EMBLEM[def.id] ?? EMBLEM.aurora, edge = new Path2D(BADGE[badge]); g.fillStyle = INK; g.fill(edge); g.strokeStyle = PAPER; g.lineWidth = 6; g.lineJoin = 'round'; g.stroke(edge); g.save(); g.scale(0.94, 0.94); draw(new Pen(g, hot)); g.restore(); });
  on('intake', (w, h) => { card(w, h); sign(18, 24, 150); type('ACHTUNG', 188, 52, 72, { c: hot }); type('TRIEBWERKSEINLASS', 188, 105, 45, { fit: 404 }); type('8 M ABSTAND HALTEN', 188, 149, 45, { fit: 404, w: 600 }); });
  on('step', (w, h) => { card(w, h); sign(14, 14, 74); type('BREMSKLAPPE, NICHT BETRETEN', 104, h / 2 + 3, 52, { fit: 616 }); });
  on('lift', (w, h) => { card(w, h); type('HEBEPUNKT', w / 2, h / 2 + 3, 58, { to: 'center', fit: w - 30 }); });
  on('ground', (w, h) => { card(w, h); type('ERDUNG HIER', w / 2, h / 2 + 3, 54, { to: 'center', fit: w - 30 }); });
  on('fuel', (w, h) => { card(w, h, hot); type('NUR REINZELLEN', w / 2, h / 2 + 3, 56, { to: 'center', c: INK, fit: w - 30 }); });
  on('arrow', (_w, h) => { g.fillStyle = PAPER; g.strokeStyle = INK; g.lineWidth = 8; g.lineJoin = 'round'; const a = new Path2D(`M14 ${h / 2 - 13}H250V${h / 2 - 34}L366 ${h / 2}L250 ${h / 2 + 34}V${h / 2 + 13}H14Z`); g.stroke(a); g.fill(a); });
  on('volt', (w, h) => { card(w, h); g.save(); g.translate(60, h / 2); g.scale(0.78, 0.78); g.fillStyle = hot; g.fill(new Path2D('M14 -80L-38 10H-5L-16 80L40 -14H6Z')); g.restore(); type('HOCHSPANNUNG', 112, 56, 46, { fit: 276 }); type('ENERGIE-BINDER', 112, 104, 40, { fit: 276, w: 600 }); });
  on('plate', (w, h) => {
    const m = g.createLinearGradient(0, 0, w, h); m.addColorStop(0, '#c9c6bd'); m.addColorStop(0.5, '#a9a69c'); m.addColorStop(1, '#c2beb3'); g.fillStyle = m; g.beginPath(); g.roundRect(4, 4, w - 8, h - 8, 14); g.fill(); g.strokeStyle = '#5b5850'; g.lineWidth = 5; g.stroke();
    for (const x of [24, w - 24]) for (const y of [24, h - 24]) { g.fillStyle = '#4c4a44'; g.beginPath(); g.arc(x, y, 8, 0, TAU); g.fill(); }
    type(def.name.toUpperCase(), 48, 52, 54, { c: INK, fit: w - 96 }); g.fillStyle = '#5b5850'; g.fillRect(48, 82, w - 96, 4);
    [['FAHRER', pilot.name.toUpperCase()], ['TRIEBWERKE', String(engines)], ['HYDRAULIK', '280 BAR'], ['BINDER', '90 KV']].forEach(([a, b], i) => { type(a, 48, 116 + i * 42, 36, { c: '#4a4740', w: 600 }); type(b, w - 48, 116 + i * 42, 38, { c: INK, to: 'right', fit: 220 }); });
  });
  on('hazard', (w, h) => { g.fillStyle = hot; g.fillRect(0, 0, w, h); g.fillStyle = INK; for (let x = -h; x < w + h; x += 92) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + h, 0); g.lineTo(x + h + 46, 0); g.lineTo(x + 46, h); g.fill(); } });
  on('bars', (w, h) => { for (let i = 0; i < 11; i++) { g.fillStyle = i % 3 === 1 ? hot : i % 2 ? PAPER : INK; g.fillRect(i * w / 11 + 8, 0, w / 11 - 26, h); } });
  on('tick', (w, h) => { g.fillStyle = PAPER; g.fillRect(0, h * 0.3, w * 0.7, h * 0.4); g.fillStyle = hot; g.fillRect(w * 0.72, h * 0.3, w * 0.16, h * 0.4); g.fillRect(w * 0.9, h * 0.3, w * 0.06, h * 0.4); });

  // the wind of many races: fine scratches along the flight and flaked spots
  const r = rough([...def.id].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7)); g.globalCompositeOperation = 'destination-out'; g.strokeStyle = g.fillStyle = '#000';
  for (let i = 0; i < 1500; i++) {
    const x = r() * SHEET_W, y = r() * SHEET_H; g.globalAlpha = 0.25 + r() * 0.65; g.beginPath();
    if (i % 3) { g.ellipse(x, y, 0.8 + r() * r() * 6, 0.6 + r() * r() * 3, r() * 3, 0, TAU); g.fill(); } else { g.lineWidth = 0.6 + r() * 1.6; g.moveTo(x, y); g.lineTo(x + (r() - 0.5) * 170, y + (r() - 0.5) * 18); g.stroke(); }
  }
  return c;
}

const sheets = new Map<string, THREE.CanvasTexture>();
/** The sheet of a racer; the last four stay in memory (hangar, two players). */
function sheetOf(def: PodDef, big: boolean) {
  const key = `${def.id}|${def.colors[2]}|${big}`; let t = sheets.get(key);
  if (!t) { t = new THREE.CanvasTexture(paint(def, big ? 1 : 0.5)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.name = `Beschriftung ${def.id}`; }
  sheets.delete(key); sheets.set(key, t); for (const [k, old] of sheets) { if (sheets.size <= 4) break; sheets.delete(k); old.dispose(); }
  return t;
}

export const markMaterial = (def: PodDef, big: boolean) => markFilm(sheetOf({ ...(PODS.find(p => p.id === def.id) ?? def), colors: def.colors }, big));
/** Paint film on the paint: takes the same dust, frost and rain as the hull under it. */
export function markFilm(sheet: THREE.Texture) {
  const m = new THREE.MeshStandardNodeMaterial({ transparent: true, depthWrite: false });
  m.polygonOffset = true; m.polygonOffsetFactor = -1.5; m.polygonOffsetUnits = -1.5; m.name = 'Beschriftung';
  const t = texture(sheet, uv()), c = coated({ colour: t.rgb, rough: float(0.46), metal: float(0), hollow: float(0.1), noise: float(0.5) });
  m.colorNode = c.colour as never; m.roughnessNode = c.rough as never; m.metalnessNode = float(0); m.opacityNode = t.a; return m;
}

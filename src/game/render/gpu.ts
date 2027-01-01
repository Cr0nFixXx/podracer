// ===== The graphics card (2027-01-01, issue #46: the game runs on WebGPU alone) =====
// One place asks for the card, says why there is none, and opens every renderer. Until now three fell back to WebGL2 on its own: two
// backends to draw and to test, and no effect could count on compute shaders, storage buffers or more than 16 textures per stage.
import * as THREE from 'three/webgpu';

/** Why the game cannot draw here: the page is not served securely · the browser knows no WebGPU · it found no card that is allowed */
export type GpuTrouble = 'insecure' | 'browser' | 'card';
type Limits = Record<string, number>;
export interface GpuCard { trouble: GpuTrouble | null; /** what a shader of this card may bind at most, 0 without a card */ limits: Limits }

/** What the game asks for beyond the guarantee of WebGPU – never more than the card offers, so a small card still starts.
 *  A material that NEEDS more than 16 textures stays black on such a card: ask `roomFor` first and leave the extra layers out.
 *  (Samplers are no help here: every card offers 16. Textures that share filter and wrapping have to share one, or be read with textureLoad.) */
export const WISH: Limits = {
  maxSampledTexturesPerShaderStage: 48, maxStorageBuffersPerShaderStage: 16, maxStorageTexturesPerShaderStage: 8,
  maxColorAttachmentBytesPerSample: 128, maxTextureDimension2D: 16384, maxTextureArrayLayers: 2048,
  maxBufferSize: 2 ** 31, maxStorageBufferBindingSize: 2 ** 31 - 4, maxComputeInvocationsPerWorkgroup: 1024, maxComputeWorkgroupStorageSize: 32768,
};
export const BASE_TEXTURES = 16;

/** the smaller of wish and offer, and only what goes beyond the guarantee (`offer` without a name: the browser does not know that limit) */
export function askFor(offer: Limits, wish = WISH): Limits {
  const out: Limits = {}; for (const [k, v] of Object.entries(wish)) if (offer[k] !== undefined) out[k] = Math.min(v, offer[k]);
  return out;
}

interface Gpu { requestAdapter(o?: object): Promise<{ limits: Limits } | null> }
let card: Promise<GpuCard> | null = null;
/** Asked once per page. `where` is for the tests. */
export function findCard(where: { navigator?: { gpu?: unknown }; isSecureContext?: boolean } = globalThis as never): Promise<GpuCard> {
  const look = async (): Promise<GpuCard> => {
    const gpu = where.navigator?.gpu as Gpu | undefined; if (!gpu) return { trouble: where.isSecureContext === false ? 'insecure' : 'browser', limits: {} };
    try {
      const a = await gpu.requestAdapter({ powerPreference: 'high-performance' }); if (!a) return { trouble: 'card', limits: {} };
      const limits: Limits = {}; for (const k in WISH) { const v = a.limits[k]; if (v !== undefined) limits[k] = v; }
      return { trouble: null, limits };
    } catch { return { trouble: 'card', limits: {} }; }
  };
  return where === globalThis ? (card ??= look()) : look();
}

let textures = BASE_TEXTURES;
/** Whether a material may bind this many textures per shader stage (16 are always there). Valid after the first `openRenderer`. */
export const roomFor = (n: number) => n <= textures;

/** The one way to a renderer. Not initialised yet: `await r.init()` as before. Throws when there is no WebGPU – never draws with WebGL2. */
export async function openRenderer(options: object = {}): Promise<THREE.WebGPURenderer> {
  const c = await findCard(); if (c.trouble) throw new Error(TROUBLE[c.trouble].title);
  const requiredLimits = askFor(c.limits); textures = requiredLimits.maxSampledTexturesPerShaderStage ?? BASE_TEXTURES;
  const r = new THREE.WebGPURenderer({ powerPreference: 'high-performance', ...options, requiredLimits } as object);
  (r as unknown as { _getFallback: unknown })._getFallback = null; // (three would quietly start its WebGL2 backend)
  return r;
}

/** What the page says instead of a black picture (ui/NoGpu.tsx) */
export const TROUBLE: Record<GpuTrouble, { title: string; steps: string[] }> = {
  insecure: { title: 'WebGPU ist auf dieser Adresse gesperrt', steps: ['Öffne das Spiel über https:// oder über http://localhost.', 'Browser geben WebGPU nur auf sicheren Seiten frei, eine Adresse wie http://192.168.… zählt nicht dazu.'] },
  browser: { title: 'Dieser Browser kann kein WebGPU', steps: ['Aktualisiere den Browser oder nimm ein aktuelles Chrome oder Edge.', 'Auf Apple-Geräten braucht es Safari 26 oder neuer.'] },
  card: { title: 'Keine passende Grafikkarte gefunden', steps: ['Schalte in den Browser-Einstellungen die Hardwarebeschleunigung (Grafikbeschleunigung) ein und starte den Browser neu.', 'Aktualisiere den Grafiktreiber.', 'In Chrome und Edge zeigt die Seite chrome://gpu, ob WebGPU aktiv ist.'] },
};

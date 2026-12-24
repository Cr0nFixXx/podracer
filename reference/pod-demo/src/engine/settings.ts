/** Grafik- und Szenen-Einstellungen inkl. Qualitätsstufen und Persistenz. */

export type Preset = "low" | "medium" | "high" | "ultra";
export type SkyId = "gold" | "noon" | "dusk" | "storm";
export type CamId = "orbit" | "chase" | "cockpit" | "engine" | "binder" | "nozzle" | "flaps" | "track" | "drone" | "cinema";

export interface Settings {
  preset: Preset | "custom";
  backend: "auto" | "webgl";
  renderScale: number;
  textureSize: 1024 | 2048 | 4096;
  anisotropy: number;
  geometry: number;
  parallax: number;
  shadowRes: 0 | 1024 | 2048 | 4096;
  shadowSoftness: number;
  contactShadows: boolean;
  gi: "off" | "gtao" | "ssgi";
  ssr: "off" | "mirror" | "stochastic";
  volumetrics: boolean;
  volumeSteps: number;
  fogDensity: number;
  godrays: number;
  bloom: number;
  dof: boolean;
  motionBlur: number;
  aa: "off" | "fxaa" | "smaa" | "traa";
  sharpen: number;
  particles: number;
  heatHaze: boolean;
  exposure: number;
  tonemap: "agx" | "aces" | "neutral";
  contrast: number;
  saturation: number;
  vignette: number;
  chroma: number;
  sky: SkyId;
  wind: number;
}

type Tier = Omit<
  Settings,
  | "preset" | "backend" | "sky" | "wind" | "exposure" | "tonemap" | "contrast" | "saturation" | "vignette" | "chroma"
  | "fogDensity" | "godrays" | "bloom" | "sharpen" | "motionBlur" | "dof"
>;

export const TIERS: Record<Preset, Tier> = {
  low: {
    renderScale: 0.7, textureSize: 1024, anisotropy: 4, geometry: 0.45, parallax: 0,
    shadowRes: 1024, shadowSoftness: 1, contactShadows: false, gi: "off", ssr: "off",
    volumetrics: true, volumeSteps: 12, aa: "fxaa", particles: 0.35, heatHaze: false,
  },
  medium: {
    renderScale: 0.85, textureSize: 2048, anisotropy: 8, geometry: 0.7, parallax: 10,
    shadowRes: 2048, shadowSoftness: 1.4, contactShadows: false, gi: "gtao", ssr: "mirror",
    volumetrics: true, volumeSteps: 20, aa: "traa", particles: 0.7, heatHaze: true,
  },
  high: {
    renderScale: 1, textureSize: 2048, anisotropy: 16, geometry: 1, parallax: 18,
    shadowRes: 2048, shadowSoftness: 1.7, contactShadows: true, gi: "gtao", ssr: "stochastic",
    volumetrics: true, volumeSteps: 32, aa: "traa", particles: 1, heatHaze: true,
  },
  ultra: {
    renderScale: 1, textureSize: 4096, anisotropy: 16, geometry: 1.45, parallax: 32,
    shadowRes: 4096, shadowSoftness: 2, contactShadows: true, gi: "gtao", ssr: "stochastic",
    volumetrics: true, volumeSteps: 48, aa: "traa", particles: 1.5, heatHaze: true,
  },
};

export const LOOK = {
  exposure: 0,
  tonemap: "agx" as const,
  contrast: 1.09,
  saturation: 1.05,
  vignette: 0.18,
  chroma: 0.12,
  fogDensity: 1,
  godrays: 1,
  bloom: 0.16,
  sharpen: 0.35,
  motionBlur: 0.45,
  dof: true,
};

/** Standard „Hoch"; URL-Parameter überschreiben Werte, z. B. ?preset=ultra&sky=storm&backend=webgl */
export function loadSettings(): Settings {
  const s: Settings = { preset: "high", backend: "auto", sky: "gold", wind: 0.5, ...LOOK, ...TIERS.high };
  const q = new URLSearchParams(location.search);
  const p = q.get("preset") as Preset | null;
  if (p && TIERS[p]) Object.assign(s, TIERS[p], { preset: p });
  for (const k of Object.keys(s) as (keyof Settings)[]) {
    const v = q.get(k);
    if (v === null || k === "preset") continue;
    const cur = s[k];
    (s as unknown as Record<string, unknown>)[k] =
      typeof cur === "number" ? Number(v) : typeof cur === "boolean" ? v === "1" || v === "true" : v;
  }
  return s;
}

/** Änderungen an diesen Feldern bauen nur die Render-Pipeline neu. */
export const PIPELINE_KEYS: (keyof Settings)[] = [
  "gi", "ssr", "volumetrics", "volumeSteps", "aa", "dof", "contactShadows", "heatHaze", "tonemap",
];

// ===== The loading bar says how much of the time is over (plan step 4C, 31.12.2026) =====
// It used to be at 92 % after two thirds of the time and stood at 96 % for the last ten seconds. The marks below are times: how much of the
// loading was over when a stage began, first start on Ultra. There are two kinds of courses: with a rim of rock beside the road (measured on
// Boonta-Kessel and Dschungelfluss-Sprint) and without one (Magma-Inferno, Hufeisenriff-Sprint), where a worker makes the land (4CE). With enough
// cores a worker makes it on the first kind as well (4CF, Boonta-Kessel, Dschungelfluss-Sprint and Frostspalt-Ring).
export interface LoadBar { /** stage of `buildWorld`, 0 to 1 */ world(p: number): number; /** the pods are built */ pods: number; /** the warm-up, 0 to 1 */ warm(done: number): number }
interface Marks { world: readonly (readonly [number, number])[]; pods: number; warm: number }
const RIM: Marks = { world: [[0, 0.01], [0.05, 0.025], [0.12, 0.03], [0.25, 0.13], [0.35, 0.2], [0.55, 0.35], [0.8, 0.45], [0.82, 0.46], [0.9, 0.55], [0.92, 0.61], [0.95, 0.655], [1, 0.69]], pods: 0.69, warm: 0.766 };
const BESIDE: Marks = { world: [[0, 0.01], [0.05, 0.032], [0.12, 0.042], [0.25, 0.15], [0.35, 0.214], [0.5, 0.333], [0.55, 0.384], [0.8, 0.392], [0.82, 0.398], [0.9, 0.482], [0.92, 0.557], [0.95, 0.607], [1, 0.647]], pods: 0.647, warm: 0.733 };
const OPEN: Marks = { world: [[0, 0.01], [0.05, 0.023], [0.12, 0.03], [0.25, 0.15], [0.35, 0.22], [0.5, 0.33], [0.55, 0.42], [0.8, 0.43], [0.82, 0.44], [0.9, 0.49], [0.92, 0.54], [0.95, 0.61], [1, 0.64]], pods: 0.64, warm: 0.74 };
const unit = (v: number) => Math.min(1, Math.max(0, v));

/** `rim`: the course has a rim of rock (`hasRim`, landWork.ts), `beside`: a worker makes the land all the same (`groundBeside`) */
export function loadBar(rim: boolean, beside = false): LoadBar {
  const m = !rim ? OPEN : beside ? BESIDE : RIM;
  return {
    pods: m.pods, warm: d => m.warm + (1 - m.warm) * unit(d),
    world(p) { const at = unit(p); let k = 1; while (k < m.world.length - 1 && m.world[k][0] < at) k++; const [a, x] = m.world[k - 1], [b, y] = m.world[k]; return x + (y - x) * (at - a) / (b - a); },
  };
}

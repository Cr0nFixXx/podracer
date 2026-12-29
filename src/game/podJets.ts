// What leaves the exhaust of each racer (issue 32, 2026-12-29: „der abgasstrahl liegt deutlich vor dem auslass. muss realistisch austreten. Passe den
// Abgasstrahl je Pod an“). Until then all 26 burned the same jet: half as wide as the opening, faded before it had left it. Now a jet starts at the
// measured lip of its nozzle (`markOutlet`), fills it from wall to wall, and what it does behind it follows from the form of that nozzle.
// Plain numbers, free of three/webgpu: the node audit reads them as well.
export interface JetLook {
  /** how far it widens on its length, in outlet radii: 0.25 a lance, 1 a trumpet */ wide: number;
  /** shock diamonds standing in it under thrust */ cells: number;
  /** eddies at its edge: 0.3 smooth, 1.4 torn */ rag: number;
  /** share of the outlet that stays dark in the middle, where a spike or a hub stands */ hollow: number;
  /** turns of the streaks along the jet */ twist: number;
  /** lobes round its edge, taken over from the lip, and how deep they cut */ folds: number; deep: number;
  /** length against the plain flame */ long: number;
  /** share of white fire */ hot: number;
}
const jet = (wide: number, cells: number, o: Partial<JetLook> = {}): JetLook => ({ wide, cells, rag: 0.7, hollow: 0, twist: 0, folds: 0, deep: 0, long: 1, hot: 1, ...o });

export const JETS: Record<string, JetLook> = {
  cinder:  jet(0.42, 5, { rag: 0.6, hot: 1.1 }),                                     // hinged flaps, a clean fighter flame
  aurora:  jet(0.30, 6, { rag: 0.35, long: 1.15, hot: 0.95 }),                       // cold bypass air round a hot core: smooth and long
  brute:   jet(0.50, 3, { rag: 0.95, long: 1.1, hot: 0.55 }),                         // six pipes, a flame behind each
  gasvaro: jet(0.60, 4, { rag: 0.8, folds: 6, deep: 0.20 }),                        // the mixer folds it into six lobes
  bomquad: jet(1.05, 2, { rag: 0.9, long: 0.85, hot: 0.85 }),                       // a horn lets it spread at once
  mavik:   jet(0.24, 7, { rag: 0.4, hollow: 0.50, long: 1.3 }),                     // slides down its spike, closes behind the tip
  rattis:  jet(0.50, 5, { rag: 0.75, folds: 4, deep: 0.12 }),
  aldo:    jet(0.80, 2, { rag: 1.1, long: 0.8, hot: 0.8 }),                         // cut up by the slats
  teemo:   jet(0.62, 2, { rag: 1.2, long: 1.05, hot: 0.7 }),                        // two sooty flames, one above the other
  elana:   jet(0.38, 5, { rag: 0.5, folds: 2, deep: 0.26 }),
  odo:     jet(0.55, 4, { rag: 0.9 }),
  cyclone: jet(0.75, 3, { rag: 0.9, twist: 2.4 }),
  halo:    jet(0.34, 6, { rag: 0.4 }),
  volt:    jet(0.50, 4, { rag: 1.4, twist: 0.6, hot: 1.25 }),                       // plasma, restless
  vanta:   jet(0.45, 5, { rag: 1.0, folds: 2, deep: 0.30, hot: 1.1 }),
  codex:   jet(0.36, 6, { rag: 0.35 }),                                             // straightened by the honeycomb
  vesper:  jet(0.60, 4, { rag: 0.7, folds: 5, deep: 0.26 }),
  bastion: jet(0.62, 3, { rag: 1.0 }),
  silex:   jet(0.46, 5, { rag: 0.8, folds: 3, deep: 0.18 }),
  nautil:  jet(0.50, 4, { rag: 0.75 }),
  vortex:  jet(0.90, 3, { rag: 0.95, twist: 4.5, hollow: 0.28 }),                   // leaves the blades in a spin
  khepra:  jet(0.55, 4, { rag: 0.8, folds: 2, deep: 0.10 }),
  helix:   jet(0.28, 7, { rag: 0.45, twist: 1.3, long: 1.2 }),
  kestrel: jet(0.34, 6, { rag: 0.55, folds: 15, deep: 0.05, long: 1.2, hot: 1.1 }),
  gpt01:   jet(0.62, 4, { rag: 0.7 }),
  manta:   jet(0.50, 4, { rag: 0.7 }),                                              // a flat sheet
};
export const jetLook = (id: string): JetLook => { const l = JETS[id]; if (!l) throw new Error(`podJets: no jet for racer "${id}"`); return l; };

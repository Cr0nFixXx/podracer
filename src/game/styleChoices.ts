/** Save and network ids are array indices. Append options; never reorder them. */
export const styleChoices = {
  fins: ['Werk', 'Haifinne', 'Doppelleitwerk', 'Pfeilflügel', 'Delta', 'Bogen', 'Gabelkiel', 'Brücke', 'Dreizack', 'Gleiter', 'Radiator', 'Orbit'],
  intake: ['Werk', 'Gitter', 'Langer Dorn', 'Irisblende', 'Speichen', 'Halo', 'Schaufeln', 'Windfang', 'Linsenring', 'Visier', 'Wabe', 'Klammer'],
  nozzle: ['Werk', 'Lang', 'Vektorpaddel', 'Zackenkrone', 'Ionenring', 'Fächer', 'Wirbel', 'Schubkäfig', 'Doppelkranz', 'Schubgabel', 'Kühlrohre', 'Helix'],
  canopy: ['Klar', 'Rauch', 'Bernstein', 'Spiegel', 'Polar', 'Violett', 'Smaragd', 'Rubin', 'Gold', 'Kupfer', 'Tiefsee', 'Opal'],
} as const;
export type StyleSlot = keyof typeof styleChoices;/** Sheets and flaps to take off or swap (podTrim.ts), saved and sent like the parts above: append, never reorder. `skin` only where a racer still has its older design. */
const SHEETS = ['Werk', 'Abgenommen', 'Blankes Titan', 'Sichtcarbon', 'Vollverkleidung'] as const;
export const trimChoices = { skin: ['Neu', 'Klassik'], nose: SHEETS, mid: SHEETS, stern: SHEETS, flaps: ['Werk', 'Wabengitter', 'Pfeillamellen', 'Krallen'] } as const;
export type TrimSlot = keyof typeof trimChoices;
export const TRIM_LABELS: Record<TrimSlot, string> = { skin: 'Look', nose: 'Bug', mid: 'Rumpf', stern: 'Heck', flaps: 'Klappen' };
/** Racers with extra sheets for the bare places of their engines (`Bau.cover`, schwingen.py), and where those sit: only there „Vollverkleidung“ is offered. */
export const COVERED: Readonly<Record<string, readonly string[]>> = { nautil: ['nose', 'mid', 'stern'], helix: ['nose', 'mid'], kestrel: ['nose', 'mid'], odo: ['nose', 'mid'], cinder: ['stern'], brute: ['nose', 'stern'], teemo: ['stern'], aldo: ['mid', 'stern'], vanta: ['mid', 'stern'], codex: ['mid', 'stern'], gpt01: ['stern'], vortex: ['stern'], khepra: ['stern'] };
/** Racers with an older design to choose (podClassics.ts). */
export const CLASSIC_LOOKS: readonly string[] = ['aurora', 'mavik', 'aldo', 'elana', 'vanta', 'codex', 'gpt01', 'vortex', 'khepra', 'bastion', 'silex', 'vesper', 'volt', 'cyclone', 'halo', 'manta'];

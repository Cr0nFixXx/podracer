/** Save and network ids are array indices. Append options; never reorder them. */
export const styleChoices = {
  fins: ['Werk', 'Haifinne', 'Doppelleitwerk', 'Pfeilflügel', 'Delta', 'Bogen', 'Gabelkiel', 'Brücke', 'Dreizack', 'Gleiter', 'Radiator', 'Orbit'],
  intake: ['Werk', 'Gitter', 'Langer Dorn', 'Irisblende', 'Speichen', 'Halo', 'Schaufeln', 'Windfang', 'Linsenring', 'Visier', 'Wabe', 'Klammer'],
  nozzle: ['Werk', 'Lang', 'Vektorpaddel', 'Zackenkrone', 'Ionenring', 'Fächer', 'Wirbel', 'Schubkäfig', 'Doppelkranz', 'Schubgabel', 'Kühlrohre', 'Helix'],
  canopy: ['Klar', 'Rauch', 'Bernstein', 'Spiegel', 'Polar', 'Violett', 'Smaragd', 'Rubin', 'Gold', 'Kupfer', 'Tiefsee', 'Opal'],
} as const;
export type StyleSlot = keyof typeof styleChoices;
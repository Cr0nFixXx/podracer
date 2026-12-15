/** Save and network ids are array indices. Append options; never reorder them. */
export const styleChoices = {
  fins: ['Werk', 'Haifinne', 'Doppelleitwerk', 'Pfeilflügel', 'Delta', 'Bogen', 'Gabelkiel', 'Brücke', 'Dreizack'],
  intake: ['Werk', 'Gitter', 'Langer Dorn', 'Irisblende', 'Speichen', 'Halo', 'Schaufeln', 'Windfang', 'Linsenring'],
  nozzle: ['Werk', 'Lang', 'Vektorpaddel', 'Zackenkrone', 'Ionenring', 'Fächer', 'Wirbel', 'Schubkäfig', 'Doppelkranz'],
  canopy: ['Klar', 'Rauch', 'Bernstein', 'Spiegel', 'Polar', 'Violett', 'Smaragd', 'Rubin', 'Gold'],
} as const;
export type StyleSlot = keyof typeof styleChoices;
import { KIT_SLOTS, PART_COLOR, type PodKit } from '../game/settings';
import { useState } from 'react';
import { CLASSIC_LOOKS, COVERED, styleChoices, TRIM_LABELS, trimChoices, type StyleSlot, type TrimSlot } from '../game/styleChoices';

/** Orthographic outlines identify the parts even on a pod fitted with another kit. */
const diagrams: Record<Exclude<StyleSlot, 'canopy'>, string[]> = {
  fins: [
    'M2 14H30', 'M3 14 10 2 15 2 29 14Z', 'M12 14 4 3H8L16 14 24 3H28L20 14Z',
    'M2 3 14 10H18L30 3 22 14H10Z', 'M2 14 4 2 28 14Z M7 4 6 14', 'M4 14Q16 -8 28 14M7 14Q16 -3 25 14',
    'M5 2H9L17 11 24 2H27L19 14H12Z', 'M3 4H29V7H3ZM9 7V14M23 7V14M9 10H23', 'M3 14 6 5 12 14 14 2H17L21 14 25 5 29 14Z',
    'M2 4V9L16 13 30 9V4H27L25 7H7L5 4ZM14 7V14H18V7', 'M2 14H30M7 14 4 7H7L11 14 9 4H12L16 14 14 2H17L21 14 20 5H23L26 14', 'M5 14H27M8 8A8 6 0 1 0 24 8A8 6 0 1 0 8 8ZM10 8H22',
  ],
  intake: [
    'M5 3H22L27 8 22 13H5Z', 'M6 2H26V14H6ZM12 2V14M20 2V14M6 8H26', 'M6 2H14V5L30 8 14 11V14H6Z',
    'M9 8A7 7 0 1 0 23 8A7 7 0 1 0 9 8M13 9L15 5H19L20 9 16 12Z', 'M10 8A6 6 0 1 0 22 8A6 6 0 1 0 10 8M16 2V8L10 11M16 8L22 11', 'M9 8A7 7 0 1 0 23 8A7 7 0 1 0 9 8M11 8A5 5 0 1 0 21 8A5 5 0 1 0 11 8',
    'M5 13 9 3H14L10 13ZM13 13 17 3H22L18 13ZM21 13 25 3H30L26 13Z', 'M3 12 14 4H29L26 11H12L10 14H3Z M14 7H24', 'M7 8A9 6 0 1 0 25 8A9 6 0 1 0 7 8M3 8H7M25 8H29M16 2V0M16 14V16',
    'M4 3H28L24 9H8ZM5 12H27M12 6H20', 'M12 8 14 4H18L20 8 18 12H14ZM12 8H8L6 4 8 1H12L14 4M20 8H24L26 12 24 15H20L18 12', 'M12 2H6L3 8 6 14H12M20 2H26L29 8 26 14H20M7 5V11M25 5V11',
  ],
  nozzle: [
    'M7 3 25 5V11L7 13Z', 'M2 3 10 5H29V11H10L2 13ZM10 5V11', 'M3 4H14L26 1M3 12H14L26 15M3 8H21',
    'M5 2H24L21 5 27 8 21 11 24 14H5Z', 'M3 5H21V11H3ZM21 1H25V15H21Z', 'M4 5 28 1M4 8H24M4 11 28 15',
    'M4 5 27 1 23 5H4M4 9 25 5 21 10H4M4 14 22 10 19 14H4', 'M4 2H9V14H4ZM23 3H26V13H23ZM9 4H23M9 8H23M9 12H23', 'M3 5H27V11H3ZM13 1H16V15H13ZM23 1H26V15H23Z',
    'M3 5H9L29 1 25 6H12V10H25L29 15 9 11H3Z', 'M4 5H12Q15 5 15 2H27M4 11H12Q15 11 15 14H27M4 8H24', 'M3 11Q8 -5 13 8T23 8L28 2M3 3Q8 19 13 8T23 8L28 14',
  ],
};
const tints = ['#9fd4ff', '#546170', '#ffab3d', '#dfe9f2', '#13cfeb', '#8b41c6', '#1eb999', '#bb1736', '#ffcb64', '#d86f46', '#12376c', '#b4f8de'];

const SHEET_SIGNS = ['M5 4H27V12H5Z', 'M5 4H9M13 4H19M23 4H27M5 12H9M13 12H19M23 12H27M5 7V9M27 7V9', 'M5 4H27V12H5ZM8 8H24', 'M5 4H27V12H5ZM10 4 5 9M16 4 8 12M22 4 14 12M27 5 20 12', 'M2 3H30V13H2ZM9 3V13M16 3V13M23 3V13'];
const TRIM_SIGNS: Record<TrimSlot, string[]> = {
  skin: ['M3 8H29M7 3V13M13 4V12M19 3V13M25 5V11', 'M3 8Q16 -1 29 8Q16 17 3 8Z'], nose: SHEET_SIGNS, mid: SHEET_SIGNS, stern: SHEET_SIGNS,
  flaps: ['M5 13 24 3 28 5 9 15Z', 'M5 13 24 3 28 5 9 15ZM12 11.6h.3M16 9.6h.3M20 7.4h.3M24 5.4h.3', 'M4 13H15M8 10H19M12 7H23M16 4H27', 'M4 11 21 2M6 14 27 3M11 15 28 7'],
};
/** What the camera of the hangar looks at while a sheet or a flap is chosen. */
const TRIM_VIEW: Record<TrimSlot, StyleSlot | 'flaps'> = { skin: 'fins', nose: 'intake', mid: 'fins', stern: 'nozzle', flaps: 'flaps' };

interface Props {
  podId: string;
  slot: StyleSlot;
  onSlot: (slot: StyleSlot | 'flaps') => void;
  kit?: PodKit;
  select: (key: keyof PodKit, i: number) => void;
  swatches: string[];
  color?: string;
  setColor: (value: string) => void;
  reset: () => void;
}

export function StyleParts({ podId, slot, onSlot, kit, select, swatches, color, setColor, reset }: Props) {
  const [trim, setTrim] = useState<TrimSlot>(), slots = (Object.keys(trimChoices) as TrimSlot[]).filter(k => k !== 'skin' || CLASSIC_LOOKS.includes(podId)), at = trim && slots.includes(trim) ? trim : undefined;
  const paint = KIT_SLOTS.find(s => s.key === 'paint')!;
  return <div className="style-options">
    <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="Steckplatz">
      {KIT_SLOTS.map(({ key, label, choices }) => key === 'paint' ? null :
        <button key={key} data-slot={key} aria-pressed={!at && slot === key} onClick={() => { setTrim(undefined); onSlot(key); }}>
          <span className="uppercase tracking-[0.17em] text-[11px] font-semibold">{label}</span>
          <span className="block text-xs text-stone-200">{choices[kit?.[key] ?? 0]}</span>
        </button>)}
    </div>
    <div className="grid gap-1.5 mt-1" style={{ gridTemplateColumns: `repeat(${slots.length}, minmax(0, 1fr))` }} role="group" aria-label="Karosserie und Klappen">
      {slots.map(key => <button key={key} data-slot={key} aria-pressed={at === key} onClick={() => { setTrim(key); onSlot(TRIM_VIEW[key]); }}>
        <span className="uppercase tracking-[0.17em] text-[11px] font-semibold">{TRIM_LABELS[key]}</span>
        <span className="block text-xs text-stone-200 truncate">{trimChoices[key][kit?.[key] ?? 0]}</span>
      </button>)}
    </div>
    {at ? <div className="grid grid-cols-2 gap-1 mt-2" role="group" aria-label={TRIM_LABELS[at]} key={at}>
      {trimChoices[at].map((name, i) => name === 'Vollverkleidung' && !COVERED[podId]?.includes(at) ? null : <button key={name} data-kit={`${at}:${i}`} aria-pressed={(kit?.[at] ?? 0) === i} onClick={() => select(at, i)} className="flex items-center gap-2">
        <svg viewBox="0 0 32 16" width="26" height="14" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" strokeLinecap="round" fill="none" aria-hidden="true"><path d={TRIM_SIGNS[at][i]} /></svg>
        {name}
      </button>)}
    </div> : <div className="grid grid-cols-3 gap-1 mt-2" role="group" aria-label="Style-Teile" key={slot}>
      {styleChoices[slot].map((name, i) => <button key={name} data-kit={`${slot}:${i}`} aria-pressed={(kit?.[slot] ?? 0) === i}
        onClick={() => select(slot, i)} className="flex items-center gap-2">
        {slot === 'canopy' ? <span className="glass-sample" style={{ backgroundColor: tints[i] }} /> :
          <svg viewBox="0 0 32 16" width="26" height="14" stroke="currentColor" strokeWidth="1.45" strokeLinejoin="round" fill="none" aria-hidden="true"><path d={diagrams[slot][i]} /></svg>}
        {name}
      </button>)}
    </div>}
    <div className="flex items-center justify-between mt-2 gap-2">
      <span className="text-[11px] shrink-0 uppercase tracking-widest text-stone-300">{paint.label}</span>
      <div className="flex gap-1">
        {paint.choices.map((name, i) => <button key={name} data-kit={`paint:${i}`} aria-pressed={(kit?.paint ?? 0) === i}
          onClick={() => select('paint', i)}>{name}</button>)}
      </div>
      <button onClick={reset} className="shrink-0">Alles Werk</button>
    </div>
    <div className="h-[29px] mt-1.5 flex items-center text-[11px] text-stone-400">
      {kit?.paint === 3 ? <div className="flex items-center gap-2.5" data-part-color>
        <input type="color" aria-label="Farbe der Teile" value={color ?? PART_COLOR} onChange={e => setColor(e.target.value)} className="w-7 h-7 bg-transparent cursor-pointer" />
        <div className="flex gap-1">{swatches.map(sw => <button key={sw} aria-label={`Teile: ${sw}`} aria-pressed={color === sw}
          onClick={() => setColor(sw)} className="w-5 h-5" style={{ backgroundColor: sw }} />)}</div>
        <span className="uppercase font-semibold">{color ?? PART_COLOR}</span>
      </div> : <span>Style-Teile &auml;ndern nur die Optik. Tuning-Teile wachsen ab Stufe 2 und 4.</span>}
    </div>
  </div>;
}
import { PILOTS } from './data';

/** Portraits, taken from the drivers' own models (`driverFrame(id)` in tools/harness/lineup.ts). Named after the pilot, with a transparent background. */
const faces = import.meta.glob<string>('../assets/pods/fahrer/*.avif', { eager: true, query: '?url', import: 'default' });

/** Head and shoulders of a driver on his own colour. Without a picture his initial stands in. */
export function PilotFace({ id, className = '' }: { id: string; className?: string }) {
  const pilot = PILOTS.find(p => p.id === id); if (!pilot) return null;
  const src = faces[`../assets/pods/fahrer/${id}.avif`];
  return (
    <span className={`relative inline-flex shrink-0 items-end justify-center overflow-hidden bg-stone-900 ${className}`} style={{ boxShadow: `inset 0 -3px 0 ${pilot.color}`, backgroundImage: `linear-gradient(180deg, ${pilot.color}2e, ${pilot.color}8c)` }}>
      {src ? <img alt="" src={src} draggable={false} className="pointer-events-none h-full w-full object-contain" /> : <span className="m-auto font-display text-white">{pilot.name[0]}</span>}
    </span>
  );
}

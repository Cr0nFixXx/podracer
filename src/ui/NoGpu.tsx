import { useEffect, useState, type ReactNode } from 'react';
import { findCard, TROUBLE, type GpuTrouble } from '../game/render/gpu';

/** The game runs on WebGPU alone (issue #46). Without it the page says what to do – before the hangar or a race ends in a black picture. */
export function NeedsGpu({ children }: { children: ReactNode }) {
  const [trouble, setTrouble] = useState<GpuTrouble | null | undefined>(undefined);
  useEffect(() => { let on = true; void findCard().then(c => { if (on) setTrouble(c.trouble); }); return () => { on = false; }; }, []);
  if (trouble === undefined) return <div className="w-screen h-screen bg-black" />;
  if (trouble === null) return <>{children}</>;
  const t = TROUBLE[trouble];
  return (
    <main className="w-screen min-h-screen bg-black text-stone-200 flex flex-col justify-center px-6 sm:px-16 py-10" role="alert">
      <h1 className="text-3xl sm:text-5xl font-bold text-amber-400 max-w-3xl leading-tight">{t.title}</h1>
      <p className="mt-4 max-w-2xl text-lg">Das Rennspiel zeichnet ausschließlich mit WebGPU.</p>
      <ol className="mt-6 max-w-2xl list-decimal pl-5 space-y-2">{t.steps.map(s => <li key={s}>{s}</li>)}</ol>
      <button type="button" autoFocus onClick={() => location.reload()} className="mt-8 self-start border border-amber-400 text-amber-300 px-6 py-3 hover:bg-amber-400 hover:text-black focus-visible:outline-2 focus-visible:outline-amber-200">Noch einmal prüfen</button>
    </main>
  );
}

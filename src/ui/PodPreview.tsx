import { useEffect, useRef } from 'react';
import { PODS } from '../game/data';
import { lookKey, tuneTiers } from '../game/podKitParts';
import { openRenderer } from '../game/render/gpu';
import { showroom, type Inspection, type PreviewLook } from '../game/showroom';
import type { TestStandClock } from '../game/soundDesign';

interface Props extends PreviewLook { health?: number; className?: string; autoRotate?: boolean; outside?: boolean; inspect?: Inspection; testClock?: TestStandClock }
const frames = import.meta.glob<string>('../assets/lineup/*.avif', { eager: true, query: '?url', import: 'default' });

export default function PodPreview({ podId, colors, pattern, finish, kit, tune, partColor, health = 100, className, autoRotate = true, outside = false, inspect, testClock }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof showroom> | null>(null), note = useRef<HTMLSpanElement>(null);
  const tiers = tuneTiers(tune);
  const def = PODS.find(p => p.id === podId)!;
  const frame = frames[`../assets/lineup/${podId}.avif`];
  const stock = !!frame && pattern === undefined && !finish && colors.every((c, i) => c === def.colors[i])
    && !Object.values(kit ?? {}).some(Boolean) && !Object.values(tiers).some(Boolean);
  const current = useRef({ look: { podId, colors, pattern, finish, kit, tune, partColor }, health, stock, inspect });
  const key = lookKey(podId, kit, tiers, partColor);

  useEffect(() => {
    const el = ref.current!;
    let live = true;
    // The picture of the factory stays, and the note says what is really wrong: once it blamed the card for a file that was missing (issue #64).
    const offline = (why: unknown) => { if (!live) return; el.dataset.driver = 'offline'; if (note.current) note.current.textContent = `Vorschau in Werkslackierung. ${why instanceof Error ? why.message : String(why)}`; };
    const launch = async (again: boolean) => {
      let renderer: Awaited<ReturnType<typeof openRenderer>>;
      try { renderer = await openRenderer({ alpha: true, antialias: true }); } catch (e) { offline(e); return; }
      if (!live) { renderer.dispose(); return; }
      const stage = showroom(el, outside, autoRotate, renderer, testClock);
      const close = () => { if (stage !== view.current) return false; view.current = null; stage.dispose(); return live; };
      view.current = stage;
      try { await stage.start(() => { if (close()) { if (again) offline('Die Grafikkarte hat die Verbindung verloren.'); else void launch(true); } }); } catch (e) { if (close()) offline(e); return; }
      if (live && stage === view.current) {
        stage.show(current.current.look, current.current.stock && !current.current.inspect); stage.damage(current.current.health);
        if (current.current.inspect) stage.inspect(current.current.inspect);
      }
    };
    // Don't compile a renderer during a discarded mount, or before the menu can paint.
    const first = requestAnimationFrame(() => void launch(false));
    return () => { live = false; cancelAnimationFrame(first); view.current?.dispose(); view.current = null; };
  }, [outside, autoRotate, testClock]);

  useEffect(() => {
    current.current.look = { podId, colors, pattern, finish, kit, tune, partColor };
    current.current.stock = stock;
    if (ref.current?.dataset.driver) view.current?.show(current.current.look, stock && !inspect && health === 100);
  }, [key, colors, pattern, finish, partColor, stock]); // geometry depends on the tuning tier, not every stat step
  useEffect(() => { current.current.health = health; view.current?.damage(health); }, [health]);
  useEffect(() => {
    current.current.inspect = inspect;
    view.current?.inspect(inspect);
  }, [inspect, podId]);

  return <div ref={ref} data-pod-look={key} className={`pod-preview ${className ?? ''}`} aria-label={`${def.name}, 3D-Ansicht`}>
    {frame && <img key={podId} alt="" fetchPriority="high" src={frame} draggable={false} className="factory-frame pointer-events-none absolute inset-0 h-full w-full object-contain"/>}
    <span ref={note} className="offline-note" role="status"/>
  </div>;
}
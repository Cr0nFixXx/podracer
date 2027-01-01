import { useEffect, useRef } from 'react';
import { PODS, STAT_KEYS } from '../game/data';
import { styleKey, tuneTiers } from '../game/podKitParts';
import { showroom, type Inspection, type PreviewLook } from '../game/showroom';
import type { TestStandClock } from '../game/soundDesign';

interface Props extends PreviewLook { health?: number; className?: string; autoRotate?: boolean; outside?: boolean; inspect?: Inspection; testClock?: TestStandClock }
const frames = import.meta.glob<string>('../assets/lineup/*.webp', { eager: true, query: '?url', import: 'default' });

export default function PodPreview({ podId, colors, pattern, finish, kit, tune, partColor, health = 100, className, autoRotate = true, outside = false, inspect, testClock }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof showroom> | null>(null);
  const tiers = tuneTiers(tune);
  const def = PODS.find(p => p.id === podId)!;
  const frame = frames[`../assets/lineup/${podId}.webp`];
  const stock = !!frame && pattern === undefined && !finish && colors.every((c, i) => c === def.colors[i])
    && !Object.values(kit ?? {}).some(Boolean) && !Object.values(tiers).some(Boolean);
  const current = useRef({ look: { podId, colors, pattern, finish, kit, tune, partColor }, health, stock, inspect });
  const key = `${podId}|${styleKey(kit)}|${STAT_KEYS.map(k => tiers[k]).join('')}|${kit?.canopy ?? 0}${kit?.spinner ? `|hub ${kit.spinner}` : ''}${kit?.paint ? `|paint ${kit.paint}${kit.paint === 3 ? ' ' + (partColor ?? '') : ''}` : ''}`;

  useEffect(() => {
    const el = ref.current!;
    let live = true;
    const launch = async () => {
      if (!live) return;
      const stage = showroom(el, outside, autoRotate, testClock);
      // no card or a lost device: the factory picture stays (there is no second way to draw)
      const offline = () => {
        if (!live || stage !== view.current) return;
        view.current = null; stage.dispose();
        el.dataset.driver = 'offline';
      };
      view.current = stage;
      try { await stage.start(offline); } catch { offline(); return; }
      if (live && stage === view.current) {
        stage.show(current.current.look, current.current.stock && !current.current.inspect); stage.damage(current.current.health);
        if (current.current.inspect) stage.inspect(current.current.inspect);
      }
    };
    // Don't compile a renderer during a discarded mount, or before the menu can paint.
    const first = requestAnimationFrame(() => void launch());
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
    <span className="offline-note">Vorschau in Werkslackierung. 3D braucht WebGPU.</span>
  </div>;
}
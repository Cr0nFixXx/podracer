import { useEffect, useRef, useState } from 'react';
import { AudioLines, Square, VolumeX } from 'lucide-react';
import type { PodDef } from '../game/data';
import { AudioFX } from '../game/audio';

/** Audition the actual drive and its pressure transitions. A preview never
 * changes the active racer, starts a race, or overrides the player's mute. */
export function EngineTest({ pod, health, volume }: { pod: PodDef; health: number; volume: number }) {
  const live = useRef<AudioFX | null>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const audio = live.current;
    if (!audio || !playing) return;
    const stop = () => setPlaying(false);
    const end = window.setTimeout(stop, 4250);
    document.addEventListener('visibilitychange', stop);
    return () => {
      window.clearTimeout(end);
      document.removeEventListener('visibilitychange', stop);
      audio.setVolume(0); window.setTimeout(() => audio.dispose(), 92);
      live.current = null;
    };
  }, [playing]);

  function toggle() {
    if (playing) { setPlaying(false); return; }
    const fx = new AudioFX(volume, pod);
    if (!fx.ctx) { setFailed(true); return; }
    live.current = fx; fx.audition(health); setFailed(false); setPlaying(true);
  }
  const text = !volume ? 'Spielton aus' : failed ? 'Kein Audio' : playing ? 'Test stoppen' : 'Triebwerk testen';
  const Icon = !volume ? VolumeX : playing ? Square : AudioLines;
  return <button type="button" data-engine-test aria-pressed={playing} disabled={!volume}
    title={volume ? 'Leerlauf, Beschleunigung und Boost des angezeigten Racers' : 'Spielton im Hauptmen\u00fc einschalten'}
    className="absolute top-3 right-4 inline-flex items-center gap-2 border border-amber-400/30 bg-black/40 px-3 py-1.5 text-xs font-semibold tracking-wide text-amber-100 hover:border-amber-300 aria-pressed:bg-amber-400/15 aria-pressed:text-amber-300 aria-pressed:border-amber-300 disabled:opacity-60"
    onClick={toggle}><Icon size={14} fill={playing ? 'currentColor' : 'none'}/>{text}</button>;
}
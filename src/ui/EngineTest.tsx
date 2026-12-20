import { useEffect, useRef, useState } from 'react';
import { AudioLines, Square, VolumeX } from 'lucide-react';
import type { PodDef } from '../game/data';
import { AudioFX } from '../game/audio';
import { TEST_SECONDS, unit, type TestStandClock } from '../game/soundDesign';

/** Audition the actual drive and its pressure transitions. A preview never
 * changes the active racer, starts a race, or overrides the player's mute. */
export function EngineTest({ pod, health, volume, clock }: {
  pod: PodDef; health: number; volume: number; clock: TestStandClock;
}) {
  const live = useRef<AudioFX | null>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const audio = live.current, elapsed = clock.current;
    if (!audio || !elapsed || !playing) return;
    const stop = () => setPlaying(false);
    let frame = 0;
    const advance = () => {
      const fraction = unit(elapsed() / TEST_SECONDS);
      if (progress.current) progress.current.style.transform = `scaleX(${fraction})`;
      if (fraction < 1) frame = requestAnimationFrame(advance);
      else stop();
    };
    frame = requestAnimationFrame(advance);
    // A suspended or denied context never reaches the end of its audio clock.
    const end = window.setTimeout(stop, (TEST_SECONDS + 1) * 1000);
    document.addEventListener('visibilitychange', stop);
    return () => {
      cancelAnimationFrame(frame);
      window.clearTimeout(end);
      document.removeEventListener('visibilitychange', stop);
      if (clock.current === elapsed) clock.current = null;
      if (elapsed() < TEST_SECONDS) audio.setVolume(0);
      window.setTimeout(() => audio.dispose(), 92);
      live.current = null;
    };
  }, [playing, clock]);

  function toggle() {
    if (playing) { setPlaying(false); return; }
    const fx = new AudioFX(volume, pod);
    const elapsed = fx.audition(health);
    if (!elapsed) { fx.dispose(); setFailed(true); return; }
    live.current = fx; clock.current = elapsed; setFailed(false); setPlaying(true);
  }
  const text = !volume ? 'Spielton aus' : failed ? 'Kein Audio' : playing ? 'Test stoppen' : 'Triebwerk testen';
  const Icon = !volume ? VolumeX : playing ? Square : AudioLines;
  return <button type="button" data-engine-test aria-pressed={playing} disabled={!volume}
    title={volume ? 'Leerlauf, Beschleunigung und Boost des angezeigten Racers' : 'Spielton im Hauptmen\u00fc einschalten'}
    className="absolute top-3 right-4 inline-flex items-center gap-2 border border-amber-400/30 bg-black/40 px-3 py-1.5 text-xs font-semibold tracking-wide text-amber-100 hover:border-amber-300 aria-pressed:bg-amber-400/15 aria-pressed:text-amber-300 aria-pressed:border-amber-300 disabled:opacity-60"
    onClick={toggle}>
    <Icon size={14} fill={playing ? 'currentColor' : 'none'}/>{text}
    {playing && <span aria-hidden="true" ref={progress} style={{ transform: 'scaleX(0)' }} className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-amber-400" />}
  </button>;
}
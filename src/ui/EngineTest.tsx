import { useEffect, useRef, useState } from 'react';
import { AudioLines, Square, VolumeX } from 'lucide-react';
import type { PodDef } from '../game/data';
import { AudioFX } from '../game/audio';
import { BOOST_TRIP } from '../game/failure';
import { TEST_SECONDS, unit, type TestStandClock } from '../game/soundDesign';

/** Read the two post-volume channels without connecting a second output. */
function stereoMeter(audio: AudioFX, container: HTMLElement) {
  const ctx = audio.ctx;
  if (!ctx || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const split = ctx.createChannelSplitter(2);
  audio.master.connect(split);
  const samples = new Float32Array(1024);
  const channels = Array.from(container.querySelectorAll<HTMLElement>('[data-level]'), (bar, side) => {
    const analyser = ctx.createAnalyser(); analyser.fftSize = samples.length;
    split.connect(analyser, side);
    return { analyser, bar, level: 0 };
  });
  return {
    draw() {
      for (const ch of channels) {
        ch.analyser.getFloatTimeDomainData(samples);
        let sum = 0;
        for (const value of samples) sum += value * value;
        ch.level = Math.max(ch.level * 0.91, unit(Math.sqrt(sum / samples.length) * 3.5));
        ch.bar.style.transform = `scaleX(${ch.level})`;
      }
    },
    dispose() { audio.master.disconnect(split); split.disconnect(); },
  };
}

/** Audition the actual drive and its pressure transitions. A preview never
 * changes the active racer, starts a race, or overrides the player's mute. */
export function EngineTest({ pod, health, volume, clock }: {
  pod: PodDef; health: number; volume: number; clock: TestStandClock;
}) {
  const live = useRef<AudioFX | null>(null);
  const progress = useRef<HTMLSpanElement>(null);
  const meters = useRef<HTMLSpanElement>(null);
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const audio = live.current, elapsed = clock.current;
    if (!audio || !elapsed || !playing) return;
    const stop = () => setPlaying(false);
    const meter = meters.current && stereoMeter(audio, meters.current);
    let frame = 0;
    const advance = () => {
      const fraction = unit(elapsed() / TEST_SECONDS);
      meter?.draw();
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
      meter?.dispose();
      if (clock.current === elapsed) clock.current = null;
      if (elapsed() < TEST_SECONDS) audio.setVolume(0);
      window.setTimeout(() => audio.dispose(), 92);
      live.current = null;
    };
  }, [playing, clock]);

  function toggle() {
    if (playing) { setPlaying(false); return; }
    const fx = new AudioFX(volume, pod);
    const elapsed = fx.audition(health, clock);
    if (!elapsed) { fx.dispose(); setFailed(true); return; }
    live.current = fx; clock.current = elapsed; setFailed(false); setPlaying(true);
  }
  const text = !volume ? 'Spielton aus' : failed ? 'Kein Audio' : playing ? 'Test stoppen' : 'Triebwerk testen';
  const Icon = !volume ? VolumeX : playing ? Square : AudioLines;
  return <button type="button" data-engine-test aria-pressed={playing} disabled={!volume}
    title={volume ? 'Leerlauf, Lastwechsel, Boost, Druckabbau und Luftbremse' : 'Spielton im Hauptmen\u00fc einschalten'}
    className="absolute top-3 right-4 inline-flex items-center gap-2 border border-amber-400/30 bg-black/40 px-3 py-1.5 text-xs font-semibold tracking-wide text-amber-100 hover:border-amber-300 aria-pressed:bg-amber-400/15 aria-pressed:text-amber-300 aria-pressed:border-amber-300 disabled:opacity-60"
    onClick={toggle}>
    <Icon size={14} fill={playing ? 'currentColor' : 'none'}/>{text}
    {health < BOOST_TRIP && <span className="text-orange-300">Boost defekt</span>}
    {playing && <span ref={meters} aria-hidden="true" className="ml-1 grid grid-cols-[8px_44px] items-center gap-x-1 text-[9px] leading-[10px] motion-reduce:hidden">
      {['L','R'].map(side => <span className="contents" key={side}>
        <span>{side}</span><span className="h-[3px] bg-amber-100/20"><span data-level={side} style={{ transform: 'scaleX(0)' }} className="block h-full origin-left bg-amber-300" /></span>
      </span>)}
    </span>}
    {playing && <span aria-hidden="true" ref={progress} style={{ transform: 'scaleX(0)' }} className="absolute inset-x-0 bottom-0 h-0.5 origin-left bg-amber-400" />}
  </button>;
}
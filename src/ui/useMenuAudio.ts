import { useEffect, useRef } from 'react';
import { AudioKit, gain, ping } from '../game/audioKit';
import { PODS } from '../game/data';
import { driveVoice } from '../game/soundDesign';

/** Short, crisp mechanical cockpit confirmations. No hover sounds and no implicit
 * engine playback. Release the context before a race opens its listeners. */
export function useMenuAudio(volume: number) {
  const level = useRef(volume);
  level.current = volume;
  const enabled = volume > 0;
  useEffect(() => {
    if (!enabled || !window.AudioContext) return;
    let ctx: AudioContext | undefined, out: GainNode | undefined, kit: AudioKit | undefined, last = -1;
    function confirm(e: Event) {
      const el = e.target instanceof Element ? e.target.closest('button, select') : null;
      if (!el || el.matches('[data-engine-test], :disabled, [data-game-mute]') || !level.current) return;
      try {
        if (!ctx) {
          ctx = new AudioContext();
          out = gain(ctx, ctx.destination);
          kit = new AudioKit(ctx);
        }
        if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
        const t = ctx.currentTime;
        if (t - last < 0.048 || !out || !kit) return;
        last = t;
        out.gain.value = level.current;
        const back = el.hasAttribute('data-pad-back');
        const id = el.getAttribute('data-pod') ?? el.getAttribute('data-audio-pod');
        const pod = id && PODS.find(p => p.id === id);
        // Crisp tactile switch micro-click + warm harmonic confirmation.
        kit.burst(out, t, back ? 1850 : 3100, back ? 520 : 980, 0.028, 0.032, 0, 0.001, 1.4, 'white');
        if (back) {
          ping(ctx, out, t, 460, 210, 0.095, 0.044, 0, 0.002, kit.brass);
          ping(ctx, out, t + 0.012, 190, 96, 0.08, 0.028, 0, 0.003, 'sine');
        } else if (pod) {
          // A short latch and two resonances of the selected drive, not an auto-start.
          const v = driveVoice(pod), tone = 2.8 * (v.idle + v.range);
          ping(ctx, out, t, v.idle * 3.4, 74, 0.13, 0.04 + v.pulse * 0.022, 0, 0.003);
          ping(ctx, out, t + 0.008, tone * 0.8, tone * 1.19, 0.13, 0.044, -0.24, 0.004, v.field > 0.6 ? kit.bell : kit.brass);
          ping(ctx, out, t + 0.04, tone * 1.59, tone * 1.55, 0.092 + v.spool, 0.02 + v.whistle * 0.01, 0.24);
        } else if (el.hasAttribute('data-action')) {
          ping(ctx, out, t, 260, 154, 0.145, 0.037, 0, 0.004, kit.grit);
          ping(ctx, out, t + 0.014, 622, 932, 0.172, 0.033, -0.24, 0.009, kit.bell, 0.24);
        } else {
          ping(ctx, out, t, 690, 880, 0.085, 0.038, 0, 0.002, kit.bell);
          ping(ctx, out, t + 0.01, 240, 130, 0.072, 0.024, 0, 0.002, 'sine');
        }
      } catch { /* audio is optional on terminals without a sound device */ }
    }
    document.addEventListener('click', confirm, true);
    return () => {
      document.removeEventListener('click', confirm, true);
      if (ctx && ctx.state !== 'closed') void ctx.close();
    };
  }, [enabled]);
}

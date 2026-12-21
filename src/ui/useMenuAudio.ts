import { useEffect, useRef } from 'react';
import { AudioKit, gain, ping } from '../game/audioKit';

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
        if (ctx.state === 'suspended') void ctx.resume();
        const t = ctx.currentTime;
        if (t - last < 0.048 || ctx.state !== 'running' || !out || !kit) return;
        last = t;
        out.gain.value = level.current;
        const back = el.hasAttribute('data-pad-back');
        const pod = el.hasAttribute('data-pod');
        // Crisp tactile switch micro-click + warm harmonic confirmation.
        kit.burst(out, t, back ? 1850 : 3100, back ? 520 : 980, 0.028, 0.032, 0, 0.001, 1.4, 'white');
        if (back) {
          ping(ctx, out, t, 460, 210, 0.095, 0.044, 0, 0.002, kit.brass);
          ping(ctx, out, t + 0.012, 190, 96, 0.08, 0.028, 0, 0.003, 'sine');
        } else if (pod) {
          // Deeper mechanical bay-lock servo click + bright harmonic chime when picking a racer.
          ping(ctx, out, t, 148, 86, 0.12, 0.048, 0, 0.003, 'sine');
          ping(ctx, out, t + 0.008, 340, 510, 0.135, 0.046, 0, 0.004, kit.bell);
          ping(ctx, out, t + 0.036, 680, 680, 0.11, 0.022, 0, 0.004, 'sine');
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

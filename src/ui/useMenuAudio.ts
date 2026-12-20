import { useEffect, useRef } from 'react';
import { gain, ping } from '../game/audioKit';

/** Short, quiet mechanical confirmations. No hover sounds and no implicit
 * engine playback. Release the context before a race opens its listeners. */
export function useMenuAudio(volume: number) {
  const level = useRef(volume);
  level.current = volume;
  const enabled = volume > 0;
  useEffect(() => {
    if (!enabled || !window.AudioContext) return;
    let ctx: AudioContext | undefined, out: GainNode | undefined, last = -1;
    function confirm(e: Event) {
      const el = e.target instanceof Element ? e.target.closest('button, select') : null;
      if (!el || el.matches('[data-engine-test], :disabled, [data-game-mute]') || !level.current) return;
      try {
        ctx ??= new AudioContext();
        if (ctx.state === 'suspended') void ctx.resume();
        const t = ctx.currentTime;
        if (t - last < 0.048 || ctx.state !== 'running') return;
        last = t;
        out ??= gain(ctx, ctx.destination);
        out.gain.value = level.current;
        const back = el.hasAttribute('data-pad-back');
        const f = back ? 495 : el.hasAttribute('data-pod') ? 327 : 725;
        ping(ctx, out, t, f, back ? 218 : f * 1.26, 0.106, 0.051, 0, 0.003, 'triangle');
        ping(ctx, out, t + 0.014, f * 0.38, f * 0.21, 0.087, 0.038);
      } catch { /* audio is optional on terminals without a sound device */ }
    }
    document.addEventListener('click', confirm, true);
    return () => {
      document.removeEventListener('click', confirm, true);
      if (ctx && ctx.state !== 'closed') void ctx.close();
    };
  }, [enabled]);
}
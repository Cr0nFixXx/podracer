// Two machines of an online race and what they make of the same news (plan step 2H): used by net.mjs, which sends them through the real relay.
import * as THREE from 'three/webgpu';
import { Breakage, type TrackEvent } from '../../src/game/breakage';
import { THEMES, TRACKS } from '../../src/game/data';
import { buildTrack } from '../../src/game/trackBuilder';
import { trackEvent } from '../../src/net/protocol';

export function machine(track: string, slot: number, /** geometry setting: must make no difference */ quality: number) {
  const td = buildTrack(TRACKS.find(t => t.id === track)!), tex = () => { const t = new THREE.DataTexture(new Uint8Array(4).fill(128), 1, 1); return t; }, B = new Breakage(td, THEMES[td.def.theme], { map: tex(), normalMap: tex(), rhMap: tex() }, quality);
  const thing = (kind: string, n = 0) => B.things.filter(t => t.kind === kind && t.obstacle?.breakable)[n];
  return {
    /** a pod of this machine goes through a thing */ hit(kind: string, n: number, ms: number, speed: number): TrackEvent { const t = thing(kind, n), s = td.paths[t.path].samples[t.idx], e = B.broke(t.obstacle!, { x: s.tx * speed, y: 0.3, z: s.tz * speed }, -s.tx, -s.tz, ms, slot); if (!e) throw new Error('not hit'); return e; },
    /** a pod blows up beside it */ blast(kind: string, n: number, ms: number): TrackEvent[] { const t = thing(kind, n); return B.blast(t.stand.x + 2, t.stand.y + 1, t.stand.z + 3, 15, 24, ms, slot); },
    take(d: unknown, from: number) { const e = trackEvent(d); if (!e) throw new Error('dropped ' + JSON.stringify(d)); B.take(e, from); },
    step(ms: number, dt: number) { B.step(ms, dt, [], slot); },
    /** what lies where, and which obstacles are gone */ sum: () => B.things.filter(t => t.pile.blow).map(t => `${t.id}:${t.pile.print}`).sort().join(' ') + ' | ' + td.obstacles.map((o, i) => (o.broken ? i : -1)).filter(i => i >= 0).join(','),
  };
}

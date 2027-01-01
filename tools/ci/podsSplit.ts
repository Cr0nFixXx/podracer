// ===== 3D-2b-3-5d: der Splitscreen im Harness (tools/harness/game.ts: split=1, layout=side|stack, fakepad=1) =====
// Teil der Modultests von Teil 3 (aufgerufen aus unitPods.ts). Gemessen vor dem Bauen (3D-2b-3-5d-0): das Harness baute `new Game(div, prof, cb)` ohne Session
// (immer solo); die App uebergibt `splitSession(profile, connectedPads())` (RaceView.tsx). Mensch 2 fliegt mit einem Pad, ohne verbundenes Pad pausiert das Rennen.
// Dieser Test haelt fest: (1) die drei Parameter stehen in game.ts und wirken nur auf das erste `new Game(` (window.track), das zweite bleibt solo; (2) die Attrappe
// ist ein verbundenes Standard-Pad Index 0 mit Taste 7 = Schub und Achse 0 = lenken, so wie die Standardbelegung sie liest; (3) mit genau diesem Pad ist die Session
// bereit (`splitReady`), ohne Pad nicht; (4) Annahmen des Plans, die im Spielcode liegen und nicht von uns stammen: Split unter WebGL2 wirft mit Meldung,
// `Game.splitGfx` laesst `podJets` stehen.
import { readFileSync } from 'node:fs';
import { defaultPad, padValue } from '../../src/game/keymap';
import { assignDevices, splitLock, splitReady, splitSession } from '../../src/game/session';
import { defaultProfile } from '../../src/game/settings';
import type { Bench } from './unitPods';

const strip = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
const count = (s: string, re: RegExp) => (s.match(re) ?? []).length;

export function splitTests({ test, ok, eq }: Bench) {
  // the stand-in exactly as game.ts builds it (the guard below pins the text, this pins what the game reads from it)
  const fakePad = () => ({ id: 'Harness fake pad', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) });

  test('pods: 3D-2b-3-5d the harness starts a splitscreen race: split, layout and fakepad in game.ts, only on the first new Game(', () => {
    const src = strip(readFileSync('tools/harness/game.ts', 'utf8'));
    ok(/import \{ connectedPads, splitSession \} from '\.\.\/\.\.\/src\/game\/session';/.test(src), 'game.ts imports connectedPads and splitSession from session.ts');
    eq(count(src, /new Game\(/g), 2, 'new Game( in game.ts:'); // window.track and the second, solo one
    const first = src.indexOf('new Game('), second = src.indexOf('new Game(', first + 1);
    const call = (from: number) => src.slice(from, src.indexOf(');', from) + 2);
    const c1 = call(first), c2 = call(second);
    ok(/new URLSearchParams\(location\.search\)\.has\('split'\) \? splitSession\(prof, connectedPads\(\)\) : undefined\)/.test(c1), 'the first new Game( gets splitSession(prof, connectedPads()) as fourth parameter, only with split');
    ok(!/splitSession|connectedPads/.test(c2), 'the second new Game( stays solo (no session)');
    ok(/get\('layout'\);\s*if \(lay\) prof\.split\.layout = lay as never;/.test(src), 'layout=side|stack sets prof.split.layout');
    ok(/has\('fakepad'\)/.test(src), 'fakepad is read from the query');
    ok(/Object\.defineProperty\(navigator, 'getGamepads', \{ value: \(\) => \[fake\], configurable: true \}\)/.test(src), 'fakepad replaces navigator.getGamepads with one pad');
    ok(/connected: true/.test(src) && /index: 0/.test(src) && /mapping: 'standard'/.test(src), 'the stand-in is a connected standard pad with index 0');
    ok(/buttons: Array\.from\(\{ length: 17 \}/.test(src), 'the stand-in has the 17 buttons of a standard pad (button 7 = thrust, 9 = start)');
    ok(/__fakePad/.test(src), 'its state is reachable as window.__fakePad');
    // the fake is installed when the module loads, i.e. before window.track builds the game and asks connectedPads()
    ok(src.indexOf("has('fakepad')") > 0 && src.indexOf("has('fakepad')") < src.indexOf('.track = async'), 'the stand-in is installed before window.track');
  });

  test('pods: 3D-2b-3-5d the stand-in pad is read like a real one: button 7 is thrust, axis 0 steers, and with it a split session is ready', () => {
    const pad = defaultPad(), gp = fakePad();
    eq(padValue(gp as unknown as Gamepad, pad.thrust), 0, 'thrust at rest:');
    gp.buttons[7].value = 1; gp.buttons[7].pressed = true;
    eq(padValue(gp as unknown as Gamepad, pad.thrust), 1, 'thrust with button 7:');
    gp.axes[0] = 1;
    ok(padValue(gp as unknown as Gamepad, pad.right) > 0.99 && padValue(gp as unknown as Gamepad, pad.left) === 0, 'axis 0 steers right');
    gp.axes[0] = -1;
    ok(padValue(gp as unknown as Gamepad, pad.left) > 0.99, 'axis 0 steers left');
    // the session built from that one pad (connectedPads() gives [0]): player 1 keyboard, player 2 the pad
    const p = defaultProfile(), s = splitSession(p, [0]);
    eq(s.humans.length, 2, 'two humans:');
    eq(s.humans[0].device, { keyboard: true, pad: null }, 'player 1:');
    eq(s.humans[1].device, { keyboard: false, pad: 0 }, 'player 2 flies with pad 0:');
    eq(s.layout, p.split.layout, 'the layout is the profile\'s:');
    ok(splitReady(s.humans.map((h) => h.device)), 'with the stand-in a split race is ready');
    ok(!splitReady(assignDevices([], false)), 'without any pad player 2 has nothing to steer with (why the harness needs fakepad)');
    for (const layout of ['side', 'stack'] as const) eq(splitSession({ ...p, split: { ...p.split, layout } }, [0]).layout, layout, `layout ${layout}:`);
  });

  test('pods: 3D-2b-3-5d what the plan relies on in the game code: split throws without WebGPU, splitGfx keeps podJets, WebGL2 is locked in the menu', () => {
    const game = strip(readFileSync('src/game/Game.ts', 'utf8'));
    ok(/if \(this\.split && this\.backend !== 'WebGPU'\) \{ r\.dispose\(\); throw new Error\('Splitscreen braucht WebGPU/.test(game), 'Game throws for split without WebGPU, with the message');
    const i = game.indexOf('static splitGfx('), body = game.slice(i, game.indexOf('\n', i));
    ok(i > 0 && /csm: false, surfaceSim: 0/.test(body), 'splitGfx turns off csm and surfaceSim');
    ok(!/podJets/.test(body), 'splitGfx does not touch podJets (the jets stay on in splitscreen)');
    ok(splitLock(true, 'auto') === '', 'WebGPU: no lock');
    ok(/WebGPU/.test(splitLock(false, 'auto')) && /WebGPU/.test(splitLock(true, 'webgl')), 'no WebGPU or WebGL2 forced: locked with a message');
  });
}

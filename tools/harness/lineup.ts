import { PODS } from '../../src/game/data';
import { showroom } from '../../src/game/showroom';

// Generate each menu image from the real stock assembly with a fresh motion
// clock. Only the harness needs a capture surface; never load it in the game.
const stage = document.createElement('div');
stage.style.cssText = 'width:1496px;height:1056px';
document.body.style.margin = '0';
document.body.appendChild(stage);
const room = showroom(stage, true, 'capture', !location.search.includes('webgpu'));
await room.start(() => { throw new Error('Factory renderer lost'); });

function factoryFrame(id: string) {
  const pod = PODS.find(p => p.id === id);
  if (!pod) throw new Error(`Unknown racer: ${id}`);
  room.show({ podId: id, colors: pod.colors });
  return room.capture();
}

Object.assign(window, { factoryFrame, factoryIds: PODS.map(p => p.id) });
window.addEventListener('pagehide', () => room.dispose(), { once: true });
factoryFrame('gpt01');
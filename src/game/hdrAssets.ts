import * as THREE from 'three';
import { radianceValue } from './radiance';
import desert from '../assets/radiance/desert.jpg';
import ice from '../assets/radiance/ice.jpg';
import lava from '../assets/radiance/lava.jpg';
import jungle from '../assets/radiance/jungle.jpg';
import aquilaris from '../assets/radiance/aquilaris.jpg';
import oovo from '../assets/radiance/oovo.jpg';
import crystal from '../assets/radiance/crystal.jpg';
import malastare from '../assets/radiance/malastare.jpg';
import mesa from '../assets/radiance/mesa.jpg';
import hangar from '../assets/radiance/hangar.jpg';
import dusk from '../assets/radiance/dusk.jpg';

const urls: Record<string, string> = { desert, ice, lava, jungle, aquilaris, oovo, crystal, malastare, mesa, hangar, dusk };
const linear = Uint16Array.from({ length: 256 }, (_, i) => THREE.DataUtils.toHalfFloat(radianceValue(i)));
const cache = new Map<string, Promise<Uint16Array>>();

async function decode(url: string) {
  const image = new Image(); image.src = url; await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth; canvas.height = image.naturalHeight;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  const src = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const data = new Uint16Array(src.length);
  // Equirectangular textures use +Y at v=1. Store rows in GPU order.
  for (let y = 0; y < canvas.height; y++) {
    let j = (canvas.height - 1 - y) * canvas.width * 4;
    for (let i = y * canvas.width * 4, end = i + canvas.width * 4; i < end; i += 4) {
      data[j++] = linear[src[i]]; data[j++] = linear[src[i+1]]; data[j++] = linear[src[i+2]]; data[j++] = 0x3c00;
    }
  }
  return data;
}

/** Keep two decoded probes for menu/garage swaps and race restarts. Each
 * renderer owns its GPU texture, so disposing one view never invalidates another. */
export async function radianceMap(id: string) {
  try {
    let source = cache.get(id);
    if (!source) {
      if (!urls[id]) throw new Error(`Missing radiance image: ${id}`);
      source = decode(urls[id]);
      if (cache.size >= 2) cache.delete(cache.keys().next().value!);
      cache.set(id, source);
    }
    const data = await source;
    const width = Math.sqrt(data.length / 2);
    const map = new THREE.DataTexture(data, width, width / 2, THREE.RGBAFormat, THREE.HalfFloatType);
    map.name = `radiance:${id}`; map.colorSpace = THREE.LinearSRGBColorSpace;
    map.wrapS = THREE.RepeatWrapping;
    map.minFilter = map.magFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    return map;
  } catch (error) {
    cache.delete(id);
    console.warn('Podracer: using procedural lighting', error);
    return undefined;
  }
}
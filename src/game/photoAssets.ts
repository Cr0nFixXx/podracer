// Real photo textures (bundled as data URLs). Imported by the app entry and by the test harness – never by the node CI.
// Detail photos (luminance only): Pexels (free licence) – rock: Alfo Medeiros, bark: Marina Leonova, sand: Alejandro Henriquez, soil: Engin Akyurt.
// Session 20 – full PBR sets (albedo / normal / AO-roughness-height, 1024²), all CC0: Poly Haven (polyhaven.com) and ambientCG (ambientcg.com).
// The basis, 1024². Sources, the 2K class in public/hq and how both are made: tools/photos/pbr.mjs.
import rock from '../assets/tex/rock.jpg';
import bark from '../assets/tex/bark.jpg';
import sand from '../assets/tex/sand.jpg';
import soil from '../assets/tex/soil.jpg';
import { registerPhotos } from './photoTex';
import { registerPbr, type PbrUrls } from './pbrTex';
import sand_c from '../assets/pbr/sand_c.avif';
import sand_n from '../assets/pbr/sand_n.avif';
import sand_p from '../assets/pbr/sand_p.avif';
import wash_c from '../assets/pbr/wash_c.avif';
import wash_n from '../assets/pbr/wash_n.avif';
import wash_p from '../assets/pbr/wash_p.avif';
import rock_c from '../assets/pbr/rock_c.avif';
import rock_n from '../assets/pbr/rock_n.avif';
import rock_p from '../assets/pbr/rock_p.avif';
import cliff_c from '../assets/pbr/cliff_c.avif';
import cliff_n from '../assets/pbr/cliff_n.avif';
import cliff_p from '../assets/pbr/cliff_p.avif';
import cracked_c from '../assets/pbr/cracked_c.avif';
import cracked_n from '../assets/pbr/cracked_n.avif';
import cracked_p from '../assets/pbr/cracked_p.avif';
import snow_c from '../assets/pbr/snow_c.avif';
import snow_n from '../assets/pbr/snow_n.avif';
import snow_p from '../assets/pbr/snow_p.avif';
import powder_c from '../assets/pbr/powder_c.avif';
import powder_n from '../assets/pbr/powder_n.avif';
import powder_p from '../assets/pbr/powder_p.avif';
import ice_c from '../assets/pbr/ice_c.avif';
import ice_n from '../assets/pbr/ice_n.avif';
import ice_p from '../assets/pbr/ice_p.avif';
import lava_c from '../assets/pbr/lava_c.avif';
import lava_n from '../assets/pbr/lava_n.avif';
import lava_p from '../assets/pbr/lava_p.avif';
import lava_e from '../assets/pbr/lava_e.avif';
import ash_c from '../assets/pbr/ash_c.avif';
import ash_n from '../assets/pbr/ash_n.avif';
import ash_p from '../assets/pbr/ash_p.avif';
import regolith_c from '../assets/pbr/regolith_c.avif';
import regolith_n from '../assets/pbr/regolith_n.avif';
import regolith_p from '../assets/pbr/regolith_p.avif';
import mud_c from '../assets/pbr/mud_c.avif';
import mud_n from '../assets/pbr/mud_n.avif';
import mud_p from '../assets/pbr/mud_p.avif';
import soil_c from '../assets/pbr/soil_c.avif';
import soil_n from '../assets/pbr/soil_n.avif';
import soil_p from '../assets/pbr/soil_p.avif';
import gravel_c from '../assets/pbr/gravel_c.avif';
import gravel_n from '../assets/pbr/gravel_n.avif';
import gravel_p from '../assets/pbr/gravel_p.avif';
import plate_c from '../assets/pbr/plate_c.avif';
import plate_n from '../assets/pbr/plate_n.avif';
import plate_p from '../assets/pbr/plate_p.avif';
import reef_c from '../assets/pbr/reef_c.avif';
import reef_n from '../assets/pbr/reef_n.avif';
import reef_p from '../assets/pbr/reef_p.avif';

const PBR: Record<string, PbrUrls> = {
  sand: { c: sand_c, n: sand_n, p: sand_p },
  wash: { c: wash_c, n: wash_n, p: wash_p },
  rock: { c: rock_c, n: rock_n, p: rock_p },
  cliff: { c: cliff_c, n: cliff_n, p: cliff_p },
  cracked: { c: cracked_c, n: cracked_n, p: cracked_p },
  snow: { c: snow_c, n: snow_n, p: snow_p },
  powder: { c: powder_c, n: powder_n, p: powder_p },
  ice: { c: ice_c, n: ice_n, p: ice_p },
  lava: { c: lava_c, n: lava_n, p: lava_p, e: lava_e },
  ash: { c: ash_c, n: ash_n, p: ash_p },
  regolith: { c: regolith_c, n: regolith_n, p: regolith_p },
  mud: { c: mud_c, n: mud_n, p: mud_p },
  soil: { c: soil_c, n: soil_n, p: soil_p },
  gravel: { c: gravel_c, n: gravel_n, p: gravel_p },
  plate: { c: plate_c, n: plate_n, p: plate_p },
  reef: { c: reef_c, n: reef_n, p: reef_p },
};

export const loadPhotoTextures = () => { registerPbr(PBR); return registerPhotos({ rock, bark, sand, soil }); };

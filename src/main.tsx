import TexWorker from './game/texWorker?worker&inline';
import LandWorker from './game/landWorker?worker';
import { setLandWorkerFactory } from './game/landWork';
import { setTextureCacheEnabled, setTextureWorkerFactory } from './game/textures';
import { loadPhotoTextures } from './game/photoAssets';
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App";
import { NeedsGpu } from "./ui/NoGpu";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <NeedsGpu><App /></NeedsGpu>
  </StrictMode>
);

// Procedural textures are synthesised in parallel Web Workers (inlined into the single-file build)
if (!location.search.includes('noworkers')) setTextureWorkerFactory(() => new TexWorker()); // ?noworkers = main-thread fallback (for measuring)
if (!location.search.includes('noworkers')) setLandWorkerFactory(() => new LandWorker()); // (a file of its own: the rock beside the road, landWork.ts. Where it cannot be loaded the page does the work itself)
setTextureCacheEnabled(!location.search.includes('nocache')); // persistent texture cache (IndexedDB)
void loadPhotoTextures(); // real photo detail textures (rock, bark, sand, soil)

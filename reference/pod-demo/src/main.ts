import * as THREE from "three/webgpu";
import { CAMS } from "./engine/cameras";
import { Lab } from "./engine/lab";
import { loadSettings, type SkyId } from "./engine/settings";

const canvas = document.querySelector("canvas")!, note = document.querySelector("p")!;
const lab = new Lab(canvas, loadSettings());
const sim = (s: number) => { for (let i = 0; i < s * 60; i++) lab.step(1 / 60); };
const at = (a: number[], fov = 38) => {
  lab.cams.set("orbit");
  const c = lab.drive.center(new THREE.Vector3());
  lab.cams.look(c.clone().add(new THREE.Vector3(a[0], a[1], a[2])), c.clone().add(new THREE.Vector3(a[3], a[4], a[5])));
  lab.cams.fovScale = fov / 38;
};

/** Feste Referenzansichten in dieser Reihenfolge; Grundlage der Vergleiche aus PLAN.PART1.md, Schritt 1A. */
const VIEWS: Record<string, () => void | Promise<void>> = {
  "01-totale": () => { lab.cams.home(); },
  "02-klappen": () => { lab.flapTest = 0.92; sim(1.2); lab.camera("flaps"); sim(1.2); },
  "03-binder": () => { lab.camera("binder"); sim(1.2); },
  "04-cockpitgondel": () => { lab.flapTest = -1; sim(1); at([2.5, 1.15, -3.3, 0.05, 0.15, -5.05], 36); },
  "05-verfolger": () => { lab.cams.fovScale = 1; lab.mode("auto"); sim(6.4); },
  "06-cockpit": () => { lab.camera("cockpit"); sim(3); },
  "07-regen": async () => { lab.reset(); await lab.apply({ sky: "storm" }, true); at([7.4, 0.9, -13.2, -0.4, -0.25, 0.4]); sim(0.4); },
};

/** Stellt eine Ansicht ein, lässt die zeitliche Kantenglättung einschwingen und liefert ein JPEG als Data-URL. */
async function shot(name: string, frames = 8) {
  await VIEWS[name]();
  let url = "";
  for (let i = 0; i < frames; i++) {
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    lab.step(1 / 60); lab.draw();
    if (i === frames - 1) url = canvas.toDataURL("image/jpeg", 0.86);
    await lab.gpuIdle();
  }
  return url;
}
Object.assign(window, { lab, shot, views: Object.keys(VIEWS) });

const SKY: SkyId[] = ["gold", "noon", "dusk", "storm"];
addEventListener("keydown", (e) => {
  const c = CAMS.find((x) => x.key === e.key);
  if (c) lab.camera(c.id);
  else if (e.code === "KeyO") lab.mode("auto");
  else if (e.code === "KeyR") lab.reset();
  else if (e.code === "KeyB") lab.flapTest = lab.flapTest < 0 ? 0.92 : -1;
  else if (e.code === "KeyL") void lab.apply({ sky: SKY[(SKY.indexOf(lab.settings.sky) + 1) % SKY.length] });
  else if (e.code === "KeyH") note.hidden = !note.hidden;
});

lab.init((label, f) => { note.textContent = `${label} ${Math.round(f * 100)} %`; })
  .then(() => {
    note.textContent = "1 bis 0 Kameras · O Autopilot · W A S D fliegen · R Box · B Klappen · L Licht · H Text ausblenden";
    // ?still hält die Szene an, damit nur shot() Bilder zeichnet
    if (!new URLSearchParams(location.search).has("still")) lab.run();
    Object.assign(window, { ready: true });
  })
  .catch((e: unknown) => { console.error(e); note.textContent = `Start fehlgeschlagen: ${e instanceof Error ? e.message : String(e)}`; Object.assign(window, { ready: "Fehler" }); });

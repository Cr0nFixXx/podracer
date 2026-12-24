import * as THREE from "three/webgpu";

/** Eigene, abgeschrägte Schablonenschrift: Linienzüge auf einem 4x6-Raster. */
const GLYPH: Record<string, number[][]> = {
  C: [[4, 0.9, 3.1, 0, 0.9, 0, 0, 0.9, 0, 5.1, 0.9, 6, 3.1, 6, 4, 5.1]],
  L: [[0, 0, 0, 6, 3.7, 6]],
  A: [[0, 6, 0, 1.6, 1.4, 0, 2.6, 0, 4, 1.6, 4, 6], [0.9, 3.7, 3.1, 3.7]],
  U: [[0, 0, 0, 5.1, 0.9, 6, 3.1, 6, 4, 5.1, 4, 0]],
  D: [[0, 0, 0, 6, 2.7, 6, 4, 4.7, 4, 1.3, 2.7, 0, 0.9, 0]],
  E: [[3.8, 0, 0, 0, 0, 6, 3.8, 6], [0.9, 3, 3.1, 3]],
  M: [[0, 6, 0, 0, 2, 2.6, 4, 0, 4, 6]],
  K: [[0, 0, 0, 6], [3.8, 0, 1, 3, 3.8, 6]],
  I: [[0, 0, 0, 6]],
  B: [[0, 0, 0, 6, 3, 6, 4, 5.1, 4, 3.9, 3.1, 3, 0.9, 3], [3.1, 3, 3.7, 2.2, 3.7, 0.9, 2.8, 0, 0.9, 0]],
  S: [[3.9, 0.9, 3, 0, 0.9, 0, 0, 0.9, 0, 2.1, 0.9, 3, 3.1, 3, 4, 3.9, 4, 5.1, 3.1, 6, 0.9, 6, 0, 5.1]],
  T: [[0, 0, 4, 0], [2, 0.9, 2, 6]],
  R: [[0, 6, 0, 0, 3.1, 0, 4, 0.9, 4, 2.4, 3.1, 3.3, 0.9, 3.3], [2.2, 3.4, 4, 6]],
  N: [[0, 6, 0, 0, 4, 6, 4, 0]],
  G: [[4, 1, 3.1, 0, 0.9, 0, 0, 0.9, 0, 5.1, 0.9, 6, 3.1, 6, 4, 5.1, 4, 3.2, 2.4, 3.2]],
  "0": [[0.9, 0, 3.1, 0, 4, 0.9, 4, 5.1, 3.1, 6, 0.9, 6, 0, 5.1, 0, 0.9, 0.9, 0]],
  "1": [[0.4, 1.3, 2, 0, 2, 6]],
  "-": [[0.4, 3, 2.4, 3]],
};
const WIDTH: Record<string, number> = { I: 0, "-": 2.8, "1": 2.4, L: 3.7, " ": 1.6 };

export function drawWord(c: CanvasRenderingContext2D, word: string, x: number, y: number, h: number, weight = 1.05, gap = 1.75) {
  const u = h / (6 + weight);
  c.save();
  c.translate(x + (weight / 2) * u, y + (weight / 2) * u);
  c.scale(u, u);
  c.lineWidth = weight;
  c.lineCap = "butt";
  c.lineJoin = "miter";
  let pen = 0;
  for (const ch of word) {
    for (const p of GLYPH[ch] ?? []) {
      c.beginPath();
      for (let i = 0; i < p.length; i += 2) {
        if (i) c.lineTo(pen + p[i], p[i + 1]);
        else c.moveTo(pen + p[i], p[i + 1]);
      }
      c.stroke();
    }
    pen += (WIDTH[ch] ?? 4) + gap;
  }
  c.restore();
  return (pen - gap + weight) * u;
}

export type DecalId = "name" | "mk" | "num" | "step" | "volt" | "hyd" | "tow" | "plate" | "hex" | "vent" | "stripe";
export type Rect = [number, number, number, number];
const W = 2048, H = 1024;

export function decalAtlas(): { tex: THREE.Texture; rect: Record<DecalId, Rect> } {
  const cv = document.createElement("canvas");
  cv.width = W; cv.height = H;
  const c = cv.getContext("2d")!;
  const dark = "#23262a", clay = "#b9532f", bone = "#e9e1d2", warn = "#d9a52b";
  const rect = {} as Record<DecalId, Rect>;
  const cell = (id: DecalId, x: number, y: number, w: number, h: number, f: () => void) => {
    c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.translate(x, y); f(); c.restore();
    rect[id] = [x / W, 1 - (y + h) / H, (x + w) / W, 1 - y / H];
  };
  const small = (t: string, x: number, y: number, s: number, col = dark, w = 700) => {
    c.fillStyle = col; c.font = `${w} ${s}px "Bahnschrift","DIN Alternate","Roboto Condensed","Arial Narrow",Arial,sans-serif`; c.fillText(t, x, y);
  };
  cell("name", 0, 0, 1400, 300, () => { c.strokeStyle = dark; drawWord(c, "CLAUDE", 24, 20, 256, 1.18); });
  cell("mk", 1408, 0, 620, 300, () => { c.strokeStyle = clay; drawWord(c, "MK-I", 24, 40, 210, 1.1); });
  cell("num", 0, 310, 480, 480, () => {
    c.fillStyle = dark; c.beginPath(); c.moveTo(70, 10); c.lineTo(470, 10); c.lineTo(470, 410); c.lineTo(410, 470); c.lineTo(10, 470); c.lineTo(10, 70); c.fill();
    c.strokeStyle = bone; drawWord(c, "01", 76, 76, 330, 1.25, 1.9);
  });
  cell("volt", 500, 310, 420, 230, () => {
    c.fillStyle = warn; c.beginPath(); c.moveTo(100, 18); c.lineTo(186, 170); c.lineTo(14, 170); c.fill();
    c.fillStyle = dark; c.beginPath(); c.moveTo(108, 60); c.lineTo(76, 116); c.lineTo(98, 116); c.lineTo(86, 156); c.lineTo(126, 98); c.lineTo(103, 98); c.fill();
    small("BINDER", 204, 74, 54); small("28 kV  NICHT", 204, 118, 32); small("BERÜHREN", 204, 154, 32);
  });
  cell("step", 940, 310, 460, 110, () => { small("KEIN TRITT", 14, 80, 84, clay, 800); });
  cell("hyd", 940, 430, 460, 110, () => { small("HYDRAULIK  280 BAR", 12, 48, 42); small("VOR WARTUNG DRUCKLOS MACHEN", 12, 88, 25); });
  cell("tow", 1420, 310, 300, 230, () => {
    c.strokeStyle = clay; c.lineWidth = 14; c.beginPath(); c.moveTo(30, 60); c.lineTo(180, 60); c.moveTo(140, 24); c.lineTo(184, 60); c.lineTo(140, 96); c.stroke();
    small("ZUGPUNKT", 20, 152, 48); small("MAX 42 kN", 20, 196, 38);
  });
  cell("plate", 500, 560, 420, 230, () => {
    c.fillStyle = "#8d8f8e"; c.fillRect(6, 6, 408, 218); c.strokeStyle = dark; c.lineWidth = 4; c.strokeRect(14, 14, 392, 202);
    small("CLAUDE MK-I", 30, 60, 40); small("TURBINE  L/R   Nr. 0001", 30, 100, 27, dark, 500); small("SCHUB  61 kN   N1  14 200", 30, 134, 27, dark, 500);
    for (let i = 0; i < 46; i++) { c.fillStyle = dark; if ((i * 7919) % 5 > 1) c.fillRect(30 + i * 7.6, 154, ((i * 31) % 3) * 1.6 + 2, 44); }
  });
  cell("hex", 940, 560, 230, 230, () => {
    c.translate(115, 115); c.strokeStyle = clay; c.lineWidth = 15; c.lineJoin = "miter";
    for (const r of [92, 46]) { c.beginPath(); for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + (r < 50 ? Math.PI / 6 : 0); c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.stroke(); }
  });
  cell("vent", 1190, 560, 530, 230, () => { small("HEISSLUFT", 14, 74, 72, clay, 800); small("ABSTAND 6 m BEI LAUFENDER TURBINE", 14, 116, 29); c.strokeStyle = clay; c.lineWidth = 10; for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(20 + i * 62, 150); c.lineTo(62 + i * 62, 180); c.lineTo(20 + i * 62, 210); c.stroke(); } });
  cell("stripe", 0, 810, 2048, 200, () => { for (let i = -2; i < 24; i++) { c.fillStyle = i % 2 ? dark : warn; c.beginPath(); c.moveTo(i * 100, 200); c.lineTo(i * 100 + 100, 200); c.lineTo(i * 100 + 220, 0); c.lineTo(i * 100 + 120, 0); c.fill(); } });
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 16;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  return { tex, rect };
}

/** Cockpit-Anzeigen: wird mit reduzierter Rate neu gezeichnet. */
export class Dash {
  cv = document.createElement("canvas");
  tex: THREE.CanvasTexture;
  private c: CanvasRenderingContext2D;
  constructor() {
    this.cv.width = 1024; this.cv.height = 256;
    this.c = this.cv.getContext("2d")!;
    this.tex = new THREE.CanvasTexture(this.cv);
    this.tex.colorSpace = THREE.SRGBColorSpace;
    this.tex.generateMipmaps = false;
    this.tex.minFilter = THREE.LinearFilter;
    this.draw(0, 0, 0, 0, 0, 1);
  }
  draw(kmh: number, thr: number, brake: number, steer: number, alt: number, bind: number) {
    const c = this.c, amb = "#ffb27a", teal = "#8fe6de", dim = "#33413f";
    c.fillStyle = "#04080a"; c.fillRect(0, 0, 1024, 256);
    const t = (s: string, x: number, y: number, z: number, col: string, al: CanvasTextAlign = "left") => { c.fillStyle = col; c.textAlign = al; c.font = `600 ${z}px "Bahnschrift","DIN Alternate","Arial Narrow",Arial,sans-serif`; c.fillText(s, x, y); };
    // links: Triebwerke
    for (let e = 0; e < 2; e++) {
      const x = 40 + e * 140;
      t(e ? "TW R" : "TW L", x, 40, 24, teal);
      for (let i = 0; i < 18; i++) { c.fillStyle = i / 18 < thr * (1 + (e ? 1 : -1) * steer * 0.18) ? (i > 14 ? "#ff6a3a" : amb) : dim; c.fillRect(x, 224 - i * 9.6, 92, 6); }
    }
    // Mitte: Tempo
    t(String(Math.round(kmh)).padStart(3, "0"), 512, 150, 132, "#f3e8d6", "center"); t("km/h", 512, 190, 30, amb, "center");
    c.strokeStyle = dim; c.lineWidth = 8; c.beginPath(); c.moveTo(372, 224); c.lineTo(652, 224); c.stroke();
    c.strokeStyle = amb; c.beginPath(); c.moveTo(512, 224); c.lineTo(512 + steer * 140, 224); c.stroke();
    // rechts: Höhe, Klappen, Binder
    t("HÖHE", 720, 44, 24, teal); t(alt.toFixed(2) + " m", 990, 44, 34, "#f3e8d6", "right");
    t("KLAPPEN", 720, 104, 24, teal); t(Math.round(brake * 58) + "°", 990, 104, 34, brake > 0.05 ? "#ff6a3a" : "#f3e8d6", "right");
    t("BINDER", 720, 164, 24, teal); t(Math.round(bind * 100) + " %", 990, 164, 34, "#f3e8d6", "right");
    c.fillStyle = dim; c.fillRect(720, 196, 270, 14); c.fillStyle = teal; c.fillRect(720, 196, 270 * bind, 14);
    this.tex.needsUpdate = true;
  }
}

/** Beschilderung des Starttors. */
export function signTexture() {
  const cv = document.createElement("canvas");
  cv.width = 2048; cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#1b1e21"; c.fillRect(0, 0, 2048, 256);
  c.strokeStyle = "#e9e1d2"; c.lineJoin = "miter";
  const w = drawWord(c, "BASALTRING", 80, 58, 140, 1.15);
  c.fillStyle = "#c25a34"; c.fillRect(0, 0, 2048, 14); c.fillRect(0, 242, 2048, 14);
  c.font = '600 52px "Bahnschrift","DIN Alternate","Arial Narrow",Arial,sans-serif'; c.fillText("START / ZIEL", 130 + w, 112);
  c.fillStyle = "#a9a294"; c.fillText("SEKTOR 1   2,3 km", 130 + w, 182);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  return t;
}

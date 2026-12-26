import * as THREE from "three";
import { MAT, MB, type Mat } from "./geo";

/**
 * Scharnier der Schmiede. Drehachse = lokale X-Achse durch den Ursprung, Lappen A zeigt nach +Z.
 * Lappen B liegt bei `open` = 0 zugeklappt auf A und dreht sich mit wachsendem Winkel um die Achse (π = flach).
 * Rollen wechseln zwischen A und B, ein Stift mit Köpfen hält sie zusammen, auf jedem Lappen sitzen zwei Schrauben.
 */
export interface HingeOpts {
  /** Länge der Drehachse in Metern. */
  len: number;
  /** Radius der Rollen, Standard 0,012 m. */
  r?: number;
  /** Anzahl Rollen, Standard aus der Länge (mindestens 3). */
  knuckles?: number;
  /** Lappenbreite quer zur Achse, Standard 0,05 m. */
  leaf?: number;
  /** Lappenstärke, Standard 0,004 m. */
  th?: number;
  /** Winkel zwischen den Lappen in Radiant: 0 zugeklappt, π flach. */
  open?: number;
  body?: Mat;
  pin?: Mat;
  screw?: Mat;
  /** Hitzemaske 0..1 auf den Lappen. */
  heat?: number;
}

/** Drehpunkt und Richtungen im Raum des Aufrufers, für Servo und Kolben. */
export interface HingePoint {
  pivot: THREE.Vector3;
  axis: THREE.Vector3;
  leafA: THREE.Vector3;
  leafB: THREE.Vector3;
}

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);

export function hinge(mb: MB, o: HingeOpts): HingePoint {
  const r = o.r ?? 0.012, th = o.th ?? 0.004, lw = o.leaf ?? 0.05, open = o.open ?? 0;
  const n = Math.max(3, o.knuckles ?? Math.round(o.len / (r * 3.2)));
  const gap = 0.0012, kl = (o.len - (n - 1) * gap) / n;
  const bodyMat = o.body ?? MAT.steel, pinMat = o.pin ?? MAT.chrome, screwMat = o.screw ?? MAT.chrome, heat = o.heat ?? 0;
  const pivot = V().applyMatrix4(mb.m);
  const axis = V(1, 0, 0).transformDirection(mb.m);
  const leafA = V(0, 0, 1).transformDirection(mb.m);
  const leafB = V(0, 0, 1).applyAxisAngle(V(1, 0, 0), open).transformDirection(mb.m);

  const side = (own: 0 | 1, yOff: number) => {
    // Lappenplatte über die volle Länge, daneben die Laschen der eigenen Rollen
    mb.use(bodyMat, heat);
    mb.at(0, yOff, r * 0.9 + lw / 2);
    mb.box(o.len, th, lw, Math.min(th * 0.4, 0.0016), 1);
    mb.pop();
    for (let i = own; i < n; i += 2) {
      const xc = -o.len / 2 + kl / 2 + i * (kl + gap);
      mb.at(xc, yOff * 0.5, r * 0.55);
      mb.box(kl, th, r * 1.1, 0.0012, 1);
      mb.pop();
    }
    mb.use(screwMat);
    for (const z of [r * 0.9 + lw * 0.3, r * 0.9 + lw * 0.78]) {
      for (const x of [-o.len * 0.3, o.len * 0.3]) mb.bolt(V(x, yOff + th / 2, z), V(0, 1, 0), Math.min(0.006, th * 1.4));
    }
  };

  // Rollen, entlang X (lokal +Z der Drehkörper zeigt nach +X)
  mb.use(bodyMat, heat);
  for (let i = 0; i < n; i++) {
    const xc = -o.len / 2 + kl / 2 + i * (kl + gap);
    mb.at(xc, 0, 0, 0, Math.PI / 2, 0);
    mb.cyl(r, -kl / 2, kl / 2, 18, Math.min(0.0016, r * 0.2));
    mb.pop();
  }
  // Lappen A
  side(0, 0);
  // Lappen B um die Achse gedreht, leicht angehoben, damit zugeklappt nichts verschmilzt
  mb.at(0, 0, 0, open, 0, 0);
  side(1, th * 1.15);
  mb.pop();
  // Stift und Köpfe
  mb.use(pinMat);
  mb.at(0, 0, 0, 0, Math.PI / 2, 0);
  mb.cyl(r * 0.42, -o.len / 2 - 0.002, o.len / 2 + 0.002, 12, 0.0008);
  for (const s of [-1, 1]) mb.cyl(r * 0.64, s * (o.len / 2 + 0.002) - 0.0015, s * (o.len / 2 + 0.002) + 0.0015, 14, 0.0006);
  mb.pop();
  return { pivot, axis, leafA, leafB };
}

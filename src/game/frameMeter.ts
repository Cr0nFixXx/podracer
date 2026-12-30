/** Bilder je Sekunde, wie sie wirklich ankommen. Bis 30.12.2026 zählte die Anzeige die für die Simulation gekappte Zeit (höchstens 0,05 s je
 *  Bild) und konnte deshalb nie unter 20 fallen (Issue #33). Hier zählt die ungekappte Zeit. Eine Lücke über zwei Sekunden ist kein Bild,
 *  sondern ein Wechsel des Browserfensters. */
export class FrameMeter {
  fps = 60; private time = 0; private count = 0;
  tick(seconds: number): number {
    if (!(seconds > 0) || seconds > 2) { this.time = this.count = 0; return this.fps; }
    this.time += seconds; this.count++;
    if (this.time > 0.5) { this.fps = Math.round(this.count / this.time); this.time = this.count = 0; }
    return this.fps;
  }
}

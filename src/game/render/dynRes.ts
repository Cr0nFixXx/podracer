// ===== Dynamic resolution: what gives way when the card misses the wanted frame rate (plan step 4E, 2027-01-01) =====
// Order of the plan: particles, steps through the lit air, rays of the reflections, and only then the size the picture is computed at (down to 50 %, TAAU brings it
// back to the size of the window). Signals of the race – lamps, signs, the HUD – are never touched.
// The governor only acts where it helps. Each frame it knows how long the processor drew and how long the card went on after that (`tail`). A card that is done with
// the processor is not the brake: a smaller picture would be blurred for nothing. That was the case on most courses of the test machine (plan step 4B).

/** share of what the settings ask for, 1 = all of it */
export interface Ease { particles: number; air: number; rays: number; scale: number }
export const SMALLEST = 0.5;
const STEPS: Ease[] = [{ particles: 1, air: 1, rays: 1, scale: 1 }, { particles: 0.7, air: 1, rays: 1, scale: 1 }, { particles: 0.7, air: 0.6, rays: 1, scale: 1 }, { particles: 0.7, air: 0.6, rays: 0.6, scale: 1 }];
for (let k = 19; k >= SMALLEST * 20; k--) STEPS.push({ particles: 0.55, air: 0.6, rays: 0.6, scale: k / 20 });
/** the last level, and the last one that leaves the resolution alone (for a chain without TAAU) */
export const LOWEST = STEPS.length - 1, LAST_SHARP = 3;
export const easeOf = (level: number): Readonly<Ease> => STEPS[Math.max(0, Math.min(LOWEST, Math.round(level)))];

/** seconds: how long it has to be late before something gives way, calm before it comes back, and the pause after a step that had to be taken back */
const LATE = 0.7, CALM = 3, PAUSE = 5, PAUSE_MOST = 60;

export class DynRes {
  level = 0; /** wanted pictures per second */ goal = 60; /** how far down it may go */ floor = LOWEST;
  private gap = 0; private cpu = 0; private card = 0; private late = 0; private calm = 0; private hold = 0; private pause = PAUSE; private raised = 1e9; private seen: number[] = [];

  /** How long (ms) the card worked on after the processor was done. The answer can only arrive late, when the page is busy, never early: the least of the last six counts. */
  tail(ms: number): void { this.seen.push(ms); if (this.seen.length > 6) this.seen.shift(); this.card = this.seen.length < 3 ? 0 : Math.min(...this.seen); }
  reset(): void { this.level = 0; this.gap = this.cpu = this.card = this.late = this.calm = this.hold = 0; this.pause = PAUSE; this.raised = 1e9; this.seen = []; }

  /** One frame: seconds since the last one, ms the processor needed to draw it. True if the level changed. */
  tick(gap: number, cpu: number): boolean {
    if (!(gap > 0) || gap > 0.25) { this.late = this.calm = 0; return false; } // (a pause, another tab, a course that loads)
    const T = 1 / this.goal, k = 1 - Math.exp(-gap / 0.25), was = this.level; this.gap = this.gap ? this.gap + (gap - this.gap) * k : gap; this.cpu = this.cpu ? this.cpu + (cpu - this.cpu) * k : cpu;
    this.hold = Math.max(0, this.hold - gap); this.raised += gap; const tail = this.card / 1000, work = this.cpu / 1000 + tail;
    // the card is the brake: the picture is late, and the card still had a good part of it to do when the processor was done
    const brake = this.gap > T * 1.1 && tail > T * 0.25; this.late = brake ? this.late + gap : Math.max(0, this.late - gap * 2);
    // room: both together would fit well into the time of a picture, or the card waits for the processor anyway
    const room = this.gap < T * 1.06 ? work < T * 0.72 : tail < T * 0.1; this.calm = room ? this.calm + gap : 0;
    if (this.late > LATE && this.level < this.floor) {
      // far off the goal it takes several steps at once, each is worth about a tenth of the work of the card
      this.level = Math.min(this.floor, this.level + Math.max(1, Math.min(4, Math.ceil(Math.log(work / (T * 0.95)) / 0.1)))); this.late = 0; this.calm = 0;
      if (this.raised < 4) this.pause = Math.min(PAUSE_MOST, this.pause * 2); this.hold = this.pause; this.seen = [];
    } else if (this.calm > CALM && !this.hold && this.level > 0) { this.level--; this.calm = CALM * 0.5; this.raised = 0; this.seen = []; if (!this.level) this.pause = PAUSE; }
    if (this.level > this.floor) this.level = this.floor;
    return this.level !== was;
  }
}

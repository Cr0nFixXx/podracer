// ===== Dynamic resolution: what gives way when the card misses the wanted frame rate (plan step 4E, 2027-01-01) =====
// Order of the plan: particles, steps through the lit air, rays of the reflections, and only then the size the picture is computed at (down to 50 %, TAAU brings it
// back to the size of the window). Signals of the race – lamps, signs, the HUD – are never touched.
// The governor only acts where it helps. Each frame it knows how long the processor drew and how long the card went on after that (`tail`). A card that is done with
// the processor is not the brake: a smaller picture would be blurred for nothing. That was the case on most courses of the test machine (plan step 4B). And a smaller
// picture has to show that it helps, side by side with the sharp one, or it is taken back (`compare`).

/** share of what the settings ask for, 1 = all of it */
export interface Ease { particles: number; air: number; rays: number; scale: number }
export const SMALLEST = 0.5;
const STEPS: Ease[] = [{ particles: 1, air: 1, rays: 1, scale: 1 }, { particles: 0.7, air: 1, rays: 1, scale: 1 }, { particles: 0.7, air: 0.6, rays: 1, scale: 1 }, { particles: 0.7, air: 0.6, rays: 0.6, scale: 1 }];
for (let k = 19; k >= SMALLEST * 20; k--) STEPS.push({ particles: 0.55, air: 0.6, rays: 0.6, scale: k / 20 });
/** the last level, and the last one that leaves the resolution alone (for a chain without TAAU) */
export const LOWEST = STEPS.length - 1, LAST_SHARP = 3;
export const easeOf = (level: number): Readonly<Ease> => STEPS[Math.max(0, Math.min(LOWEST, Math.round(level)))];

/** the first level that is small enough to measure a difference */
const FIRST = STEPS.findIndex(e => e.scale <= 0.8);
/** seconds: how long it has to be late before something gives way, calm before it comes back, and the pause after a step that had to be taken back */
const LATE = 0.7, CALM = 3, PAUSE = 5, PAUSE_MOST = 60;
/** A smaller picture only helps where the card spends its time on pixels, and on a busy machine every card looks like the brake. So each part of the way down (more than `FURTHER` levels) is
 *  compared in quick turns: small, sharp, small, sharp, small, `LOOK` seconds each. Before against after does not count: once the race has started the load falls by itself, and the governor took that for
 *  its own doing (both counter tests of 2027-01-01). Less than a third of what the pixels alone would save: back to the last size that helped, and the next try comes later each time. */
const FURTHER = 2, WORTH = 0.33, LEAST = 0.1, VAIN = 45, VAIN_MOST = 300;
/** seconds after a step before the turns begin · of a turn that belong to the change of size · that count · how long a proof holds after the picture was sharp again */
const SETTLE = 0.5, SWAP = 0.15, LOOK = 0.4, TRUST = 120;
/** pictures of a turn that are left out (the card is up to three behind, the first ones of a turn still show what the other size cost), and that count */
const BEHIND = 4, ENOUGH = 8;
/** turns: at least, at most, and how many times its own error the difference has to be away from the mark before the answer counts (a machine that stutters gets more turns, not a guess) */
const TURNS = 5, TURNS_MOST = 11, SURE = 2;
/** Mean of a turn without its slowest sixth, and its error squared (half as much again for what was left out): a shader that is built or the garbage of the script says nothing about the size of the picture. */
const calmMean = (l: number[]) => { const s = [...l].sort((a, b) => a - b), n = Math.max(1, Math.round(s.length * 5 / 6)), c = s.slice(0, n), m = c.reduce((a, b) => a + b, 0) / n; return [m, 1.5 * c.reduce((a, b) => a + (b - m) ** 2, 0) / n / n]; };
/** What the small turns (0, 2, 4 …) save against the sharp ones between them, and its error. Each sharp turn only against its two neighbours: a load that falls meanwhile is the same for all three. */
const savedBy = (turns: number[][]) => {
  const m = turns.map(calmMean), last = m.length - 1, n = last / 2; let gain = 0, error = 0, sharp = 0; for (let i = 1; i < last; i += 2) { gain += 1 - (m[i - 1][0] + m[i + 1][0]) / 2 / m[i][0]; sharp += m[i][0] / n; }
  m.forEach((q, i) => { error += q[1] * (i % 2 || (i && i < last) ? 1 : 0.25); }); return { gain: gain / n, error: Math.sqrt(error) / n / sharp, sharp, small: m[last][0], each: m.map(q => Math.round(q[0] * 1000)) };
};

export class DynRes {
  level = 0; /** wanted pictures per second */ goal = 60; /** how far down it may go */ floor = LOWEST;
  private gap = 0; private cpu = 0; private card = 0; private late = 0; private calm = 0; private hold = 0; private pause = PAUSE; private raised = 1e9; private seen: number[] = [];
  /** the lowest level that has shown that it helps */ private safe = LAST_SHARP; private trust = 0; private since = 0; private vain = 0; private wait = VAIN;
  /** what each comparison came to, one line, for the console */ tell: (line: string) => void = () => { /* nobody asked */ };
  private turns: { at: number; turn: number; t: number; n: number; got: number[][] } | null = null;

  /** How long (ms) the card worked on after the processor was done. The answer can only arrive late, when the page is busy, never early: the least of the last six counts. */
  tail(ms: number): void { this.seen.push(ms); if (this.seen.length > 6) this.seen.shift(); this.card = this.seen.length < 3 ? 0 : Math.min(...this.seen); }
  reset(): void { this.level = 0; this.gap = this.cpu = this.card = this.late = this.calm = this.hold = 0; this.pause = PAUSE; this.raised = 1e9; this.seen = []; this.safe = LAST_SHARP; this.trust = this.since = this.vain = 0; this.wait = VAIN; this.turns = null; }
  /** the size to tell the player: while it compares, the one under test, or the number would flicker */
  get scale(): number { return easeOf(this.turns ? this.turns.at : this.level).scale; }

  /** One frame: seconds since the last one, ms the processor needed to draw it. True if the level changed. */
  tick(gap: number, cpu: number): boolean {
    if (!(gap > 0) || gap > 0.25) { this.late = this.calm = 0; if (this.turns) this.turns.t = this.turns.n = 0; return false; } // (a pause, another tab, a course that loads)
    const T = 1 / this.goal, k = 1 - Math.exp(-gap / 0.25), was = this.level; this.gap = this.gap ? this.gap + (gap - this.gap) * k : gap; this.cpu = this.cpu ? this.cpu + (cpu - this.cpu) * k : cpu;
    this.hold = Math.max(0, this.hold - gap); this.vain = Math.max(0, this.vain - gap); this.trust = Math.max(0, this.trust - gap); this.raised += gap; this.since += gap;
    if (this.turns) return this.compare(gap);
    if (this.level > this.safe + FURTHER && this.level >= FIRST) { if (this.since > SETTLE) this.turns = { at: this.level, turn: 0, t: 0, n: 0, got: [[]] }; return false; }
    const tail = this.card / 1000, work = this.cpu / 1000 + tail, floor = this.vain > 0 ? Math.min(this.floor, this.safe) : this.floor;
    // the card is the brake: the picture is late, and the card still had a good part of it to do when the processor was done
    const brake = this.gap > T * 1.1 && tail > Math.max(T * 0.25, this.cpu * 0.0003); this.late = brake ? this.late + gap : Math.max(0, this.late - gap * 2);
    // room: both together would fit well into the time of a picture, or the card waits for the processor anyway
    const room = this.gap < T * 1.06 ? work < T * 0.72 : tail < T * 0.1; this.calm = room ? this.calm + gap : 0;
    if (this.late > LATE && this.level < floor) {
      if (this.level <= LAST_SHARP && !this.trust) this.safe = LAST_SHARP;
      // far off the goal it takes several steps at once, each is worth about a tenth of the work of the card
      this.since = 0; this.level = Math.min(floor, this.level + Math.max(1, Math.min(4, Math.ceil(Math.log(work / (T * 0.95)) / 0.1)))); this.late = 0; this.calm = 0;
      if (this.level > LAST_SHARP && this.safe === LAST_SHARP) this.level = Math.min(floor, Math.max(this.level, FIRST)); // (no size without a proof)
      if (this.raised < 4) this.pause = Math.min(PAUSE_MOST, this.pause * 2); this.hold = this.pause; this.seen = [];
    } else if (this.calm > CALM && !this.hold && this.level > 0) { this.level--; this.calm = CALM * 0.5; this.raised = 0; this.seen = []; if (!this.level) this.pause = PAUSE; }
    if (this.level > this.floor) this.level = this.floor;
    return this.level !== was;
  }

  /** The turns: this size against the last one that helped. Ends small if it is worth it, else back there. */
  private compare(gap: number): boolean {
    const q = this.turns!, back = Math.min(this.floor, this.safe); if (q.at > this.floor) { this.turns = null; this.level = this.floor; return true; }
    q.t += gap; q.n++; if (q.t > SWAP && q.n > BEHIND) q.got[q.turn].push(gap); if (q.t < SWAP + LOOK || q.n < BEHIND + ENOUGH) return false;
    q.t = q.n = 0; q.turn++; const next = () => { q.got.push([]); this.level = q.turn % 2 ? back : q.at; return true; }; if (q.turn < TURNS || q.turn % 2 === 0) return next();
    const { gain, error, sharp, small, each } = savedBy(q.got), part = easeOf(q.at).scale / easeOf(back).scale, need = Math.max(LEAST, WORTH * (1 - part * part)), over = gain - need, sure = Math.abs(over) > SURE * error, helps = over > (sure ? 0 : error) /* (in doubt sharp) */, pc = (v: number) => (v * 100).toFixed(0);
    if (!sure && q.turn < TURNS_MOST) return next();
    this.tell(`[dynRes] ${pc(easeOf(q.at).scale)} % gegen ${pc(easeOf(back).scale)} %: ${each.join(', ')} ms, spart ${pc(gain)} % (Fehler ${pc(error)}), noetig ${pc(need)} %: ${helps ? 'hilft' : 'bleibt schaerfer'}`);
    this.turns = null; this.late = this.calm = this.since = 0; this.seen = []; if (helps) { this.safe = q.at; this.trust = TRUST; this.wait = VAIN; this.gap = small; return false; }
    this.level = back; this.vain = this.wait; this.wait = Math.min(VAIN_MOST, this.wait * 2); this.gap = sharp; return true;
  }
}

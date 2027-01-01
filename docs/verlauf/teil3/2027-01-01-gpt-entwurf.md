# GPT-01: Entwurf, noch nicht eingebaut

**Stand:** Die 21 Blender-Teile sind fertig modelliert (`gpt_…` in `block_c.py`, `gpt_innen` in `innenleben.py`). Im Spiel fliegt weiter der alte GPT-01. Gerendert wurde der Entwurf nur auf einer Kopie. Alle Teile sind eigene Entwürfe.

![Entwurf: Bug, Türen offen, Heck, ohne Karosserie](2027-01-01-gpt-entwurf/entwurf.jpg)

## Idee: eine Kältemaschine wie ein Transformator

1. **Triebwerk:** ein blanker, kalter Kessel in einem Korb aus gebogenen Kühlrohren.
2. **Klappen:** vier Türen aus Wellblech, 1,32 × 2,56 m, innen Verdampferschlangen aus Kupfer.
3. **Lenkklappen und Verkleidung** tragen dieselben Wellen.

## Einbauen

1. Teile backen: `back7e.sh gpt_kern,gpt_technik,… gpt_tuer1,… gpt_innen` (GPU-Maschine, rund 20 s).
2. Alten Bauplan `gpt01` aus `podCells.ts` nach `podClassics.ts` legen, ID in `CLASSIC_LOOKS` und `COVERED` (`stern`), dazu `BODIES` und `MIDDLE` in `unitPods.ts`.
3. Bauplan unten in `podCells3.ts` einsetzen.
4. **Düse neu wählen.** `lance` mit sechs Klappen hat abstehende Stäbe, das sieht falsch aus. Frei sind noch `jet` und `lance`. Die alte Düse gehört in `CLASSIC_NOZZLES`, die Zählung in `unit.ts` ändert sich mit.
5. Messen und prüfen: `van_alles.sh gpt01 <ausgabe> …`, dabei `refit`, `servos`, `nozzle`, `Zellen` und `Beschriftung` mitfahren.

## Bauplan

```ts
  // ---------------------------------------------------------------- GPT-01: cold. A polished vessel in a basket of bent cooler tubes, like a transformer. Four doors of corrugated sheet with evaporator coils inside
  gpt01: () => {
    const skin = new Cell([[-2.96, 0.76, 0.76, 2], [-2.2, 0.98, 0.98, 2], [-1.2, 1.15, 1.15, 2.1], [0, 1.25, 1.24, 2.4], [1.2, 1.27, 1.26, 2.65], [2.2, 1.25, 1.25, 2.6], [2.96, 1.17, 1.17, 2.3]]);
    const door = (name: string, a: number, s: number, gain: number, lag: number): Klappe => leaf(num(name, s), s * a * D, polar(s * a, 1.248, 1.845), 1.32, 2.56, gain, { lag, inside: 'rohr', bar: 0.026, struts: [[polar(s * a, 0.86, 0.62), [-0.24, -0.084, -1.05]], [polar(s * a, 0.86, 0.62), [0.24, -0.084, -1.05]]] });
    const flaps: Klappe[] = [
      ...SIDES.map(s => door('gpt_tuer', 45, s, s > 0 ? 0.84 : 0.46, 0)), ...SIDES.map(s => door('gpt_bodentuer', 135, s, s > 0 ? 0.66 : 0.38, 0.1)),
      ...SIDES.map(s => leaf(num('gpt_lenk', s), s * 90 * D, polar(s * 90, 1.183, -0.795), 1.10, 0.90, 0.72, { drive: 'lenk', bar: 0.018, struts: [[polar(s * 90, 0.95, -0.94), [0, -0.078, -0.42]]] })),
      ...SIDES.map(s => rudder('gpt_ruder', s * 38 * D, polar(s * 38, 0.87, -1.84), 0.34, 0.44, 0.5)),
    ];
    const on = (mark: Plate['mark'], a: number, z: number, w: number, r: number, lean: number, sheets: [string, string]): Plate => ({ mark, p: polar(a, r, z), n: [sin(a * D), cos(a * D), lean], up: [-cos(a * D), sin(a * D), 0], w, bend: r, on: sheets });
    return { skin, flaps, core: 0.82, paint: { front: null, rear: null }, plates: [on('name', 30, 2.31, 0.50, 1.248, 0.075, ['gpt_stirn', 'gpt_stirn']), on('intake', 114, 2.50, 0.26, 1.223, 0.08, ['gpt_kinn', 'gpt_kinn']), { mark: 'emblem', p: [0, 1.248, 2.31], n: [0, 1, 0.075], up: [0, 0, 1], w: 0.28, on: ['gpt_stirn', 'gpt_stirn'] }], build: b => {
      b.body('gpt_kern'); b.body('gpt_technik'); if (b.q >= 2) b.body('gpt_innen'); guides(b, [[2.39, 30, 0.40, 1.02]], [0.12, 0.14], [-0.20, -0.44], ALLOY.titan);
      for (const [n, hold] of [['stirn', 0.9], ['kinn', 0.9], ['grat', 1.3], ['kiel', 1.2], ['flanke1', 1.15], ['flanke2', 1.15], ['heck', 1.25], ['heckboden', 1]] as const) b.sheet(`gpt_${n}`, hold);
      for (const s of SIDES) { b.cover(num('gpt_voll_mantel', s), 0.9); b.pb.brk(pm('foil', s), () => b.body('gpt_flosse', b.at(s * HALF, 0, 0))); vent(b, s, M4.trs(s * 0.872, 0, -2.27, 0, s * 0.17), 0.24, 1.06); }
      b.probe(0.25, 2.55); electrode(b, 1.5, 0.16, 1.62, 0.62, 5, 0.10); const lug = towLug(b, 1.143, -1.22, 0.9), fanZ = 2.60; jacks(b, 0.725, -2.82, 6);
      return { fan: wheels(b, fanZ, [{ z: fanZ, n: 25, r0: 0.34, r1: 1.018, chord: [0.24, 0.29], tw: [0.50, 1.08] }, ...stages([[2.20, 32, 0.42, 1.022]], [0.13, 0.16])]), fanZ, fanMat: 'steel', fanSpin: 0.86, openRotor: true,
        spinner: lathe(prof([[0.32, 2.07, 1], [0.35, 2.36], [0.35, 2.66], [0.31, 2.83, 1], [0.25, 2.87, 1], [0.16, 3.07], [0, 3.21]]), b.q >= 3 ? 40 : 12, 0), binder: V(1.46, 0.16, 1.62), frontZ: 3.21, ...lug, throat: 0.66,
        hard: kitPoints(E(5.93, 1.27), { open: 0.89, throat: 0.66, tip: 0.51, mouth: 1.18, mouthZ: 2.92, ri: 1.0, spike: 3.21, zA: -1.62, zB: -0.78, r: 1.12, spineA: 1.95, spineB: 2.66, spineY: 1.25, tailZ: -1.9, tailY: 0.94, side: 1.55, bottom: 1.38 }) };
    } };
  },
```

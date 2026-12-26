// Who works where while part 2 (tracks) and part 3 (pods) run side by side (2026-12-26). Prints what a branch changed against its base
// and fails when it touched files that belong to the other part. Files nobody claimed belong to part 2.
//
//   node tools/ci/bereiche.mjs teil3 [base]      base: a branch or a commit, default origin/Claude_part3_base
//   node tools/ci/bereiche.mjs wem src/game/rotor.ts tools/ci/unit.ts      whose file is it?
import { execFileSync } from 'node:child_process';

const TEIL3 = [
  'PART3.*', 'PLAN.PART3.md', 'STATE.PART3.md', 'docs/regeln/pods.md', 'docs/regeln/physik-steuerung.md', 'docs/verlauf/teil3/**', 'docs/adr/003*',
  'src/game/forge/**', 'src/game/pod*', 'src/game/pilot*', 'src/game/gauges*', 'src/game/crash*',
  'src/game/{physics,rotor,failure,softBody,softSkin,wreckage,cinder,vortex,inductionEngines,driveLoad,styleChoices,showroom,heatShield,lights,raceLights,soundDesign,driveAudio}.ts',
  'src/game/render/{coat,heat,exhaust}.ts', 'src/ui/{PodPreview,EngineTest,Fit,StyleParts}.tsx', 'src/assets/lineup/**', 'src/assets/pods/**',
  'tools/ci/pods*', 'tools/ci/unitPods.ts', 'tools/ci/hull.ts', 'tools/harness/pods*', 'tools/harness/lineup.ts',
];
/** both may write here, each only what the note says */
const GETEILT = {
  'src/game/Game.ts': 'Nur Aufrufe. Neue Logik in eigene Module, nichts umstellen oder neu formatieren.',
  'src/game/particles.ts': 'Teil 3: exhaust, flameTrail, sparks, smoke, fire, explosion, debris, shimmer. Teil 2: der Rest, auch vent (Geysire).',
  'src/game/settings.ts': 'Nur neue Felder ergänzen, eigene Zeile je Teil. GFX_REV erhöht, wer zusammenführt.',
  'src/game/data.ts': 'Teil 3: PILOTS, PODS (Werte bleiben). Teil 2: Themen, TRACKS.',
  'src/game/render/grade.ts': 'Teil 3: nur der Block heat.',
  'src/game/render/pipeline.ts': 'Teil 3: nur eine Zeile je neuem Durchgang.',
  'src/ui/GfxPanels.tsx': 'Je Teil ein eigener Abschnitt.', 'src/ui/screens.tsx': 'Teil 3: Hangar.', 'src/ui/RaceView.tsx': 'Nur Aufrufe.',
  'tools/ci/unit.ts': 'Teil 3: nur vorhandene Pod-Tests anpassen, neue in unitPods.ts.', 'tools/ci/shaderlimits.ts': 'Teil 3: Pod-Materialien in der Liste ergänzen.',
  'tools/harness/game.ts': 'Nur neue Parameter ergänzen.', 'tools/harness/build.mjs': 'Nur neue Seiten ergänzen.', 'package.json': 'Nur nach Absprache mit dem Auftraggeber.', 'package-lock.json': 'Nur nach Absprache mit dem Auftraggeber.',
};

const rule = g => new RegExp('^' + g.replace(/[.+^$()|[\]\\]/g, '\\$&').replace(/\{([^}]*)\}/g, (_, l) => `(?:${l.split(',').join('|')})`).replace(/\*\*/g, '\u0000').replace(/\*/g, '[^/]*').replace(/\u0000/g, '.*') + '$');
const RULES = TEIL3.map(rule);
export const owner = f => (f in GETEILT ? 'geteilt' : RULES.some(r => r.test(f)) ? 'teil3' : 'teil2');

const [who, ...rest] = process.argv.slice(2);
if (who === 'wem') for (const f of rest) console.log(`${owner(f).padEnd(8)} ${f}${GETEILT[f] ? `   ${GETEILT[f]}` : ''}`);
else if (who === 'teil2' || who === 'teil3') {
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim(), base = rest[0] ?? 'origin/Claude_part3_base', from = git('merge-base', base, 'HEAD');
  const files = [...new Set([...git('diff', '--name-only', from).split('\n'), ...git('ls-files', '--others', '--exclude-standard').split('\n')])].filter(Boolean);
  const shared = files.filter(f => owner(f) === 'geteilt'), foreign = files.filter(f => !['geteilt', who].includes(owner(f)));
  console.log(`${who} gegen ${base} (${from.slice(0, 7)}): ${files.length} Dateien, ${files.length - shared.length - foreign.length} eigene, ${shared.length} geteilte, ${foreign.length} fremde`);
  for (const f of shared) console.log(`  geteilt  ${f}   ${GETEILT[f]}`);
  for (const f of foreign) console.log(`  FREMD    ${f}   gehört ${owner(f)}`);
  process.exit(foreign.length ? 1 : 0);
} else { console.error('Aufruf: node tools/ci/bereiche.mjs teil2|teil3 [Basis]   oder   wem <Datei …>'); process.exit(2); }

import { useState, type ReactNode } from 'react';
import { podGeometryOf, PRESETS, type GfxSettings, type Preset, type Profile } from '../game/settings';
import { Btn, Panel, Slider, Toggle } from './common';

type Upd = (fn: (p: Profile) => Profile) => void;
/** Changing one of these keeps the selected preset; everything else switches it to "Benutzerdefiniert". */
const KEEP: (keyof GfxSettings)[] = ['fov', 'showFps', 'bloomStrength', 'backend', 'engine', 'brightness', 'contrast', 'saturation', 'tone', 'camShake', 'camTilt', 'hoverLife', 'crashCam'];
const NAMES: Record<Preset, string> = { low: 'Niedrig', medium: 'Mittel', high: 'Hoch', ultra: 'Ultra', extreme: 'Extrem' };
const TABS = [['bild', 'Bild'], ['licht', 'Licht'], ['flaeche', 'Oberfläche'], ['luft', 'Luft & Effekte'], ['kamera', 'Kamera'], ['welt', 'Welt & System']] as const;
type Tab = (typeof TABS)[number][0];
/** remembered while the program runs: the pause menu opens where the player left it */
let lastTab: Tab = 'bild';

const pct = (v: number) => `${Math.round(v * 100)} %`, off = (v: number) => (v === 0 ? 'Aus' : pct(v));

/** One choice out of a few, as a row of buttons. */
function Choice<T extends string | number>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (v: T) => void }) {
  return (
    <div className="mb-2" role="group" aria-label={label}>
      <div className="text-[11px] uppercase tracking-widest text-stone-300 mb-1.5">{label}</div>
      <div className="flex flex-wrap gap-2">{options.map(([k, l]) => <Btn key={String(k)} active={value === k} onClick={() => onChange(k)}>{l}</Btn>)}</div>
    </div>
  );
}
const Note = ({ children }: { children: ReactNode }) => <p className="text-[12px] leading-snug text-stone-400 mt-2">{children}</p>;

/** All graphics panels (shared by the settings screen and the pause menu). Render inside a 3-column grid. */
export function GfxPanels({ profile, update }: { profile: Profile; update: Upd }) {
  const [tab, setTab] = useState<Tab>(lastTab);
  const g = profile.gfx, next = g.engine === 'next';
  const set = <K extends keyof GfxSettings>(k: K, v: GfxSettings[K]) => update(p => ({ ...p, gfx: { ...p.gfx, [k]: v, preset: KEEP.includes(k) ? p.gfx.preset : 'custom' } }));
  const many = (v: Partial<GfxSettings>) => update(p => ({ ...p, gfx: { ...p.gfx, ...v, preset: 'custom' } }));
  // („Extrem“ is made of what only the next engine can draw)
  const preset = (n: Preset) => update(p => ({ ...p, gfx: { ...p.gfx, ...PRESETS[n], preset: n, ...(n === 'extreme' ? { engine: 'next' as const } : {}) } }));
  const webgpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
  const open = (t: Tab) => { lastTab = t; setTab(t); };
  const occlusion = g.ssgi && next && g.aa === 'smaa' ? 'ssgi' : g.ao ? 'ao' : 'none';
  return (
    <>
      <div className="col-span-3 flex flex-wrap gap-2 items-center">
        {(Object.keys(NAMES) as Preset[]).map(n => <Btn key={n} active={g.preset === n} onClick={() => preset(n)}>{NAMES[n]}</Btn>)}
        {g.preset === 'custom' && <span className="text-xs text-cyan-300 uppercase tracking-widest ml-2">Benutzerdefiniert</span>}
        <span className="ml-auto text-[11px] text-stone-400 uppercase tracking-widest">Renderer: {g.backend === 'webgl' ? 'WebGL2 erzwungen' : webgpu ? 'WebGPU HDR-Pipeline' : 'WebGL2 Fallback'}</span>
      </div>
      <div className="col-span-3 flex flex-wrap gap-x-1 border-b border-amber-500/25" role="tablist" aria-label="Grafikbereiche">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} onClick={() => open(k)} className={`font-display uppercase tracking-[0.14em] text-xs px-3 py-2 -mb-px border-b-2 transition-colors ${tab === k ? 'border-amber-400 text-amber-200' : 'border-transparent text-stone-400 hover:text-stone-100'}`}>{l}</button>
        ))}
      </div>

      {tab === 'bild' && <>
        <Panel title="Schärfe">
          <Slider label="Render-Skalierung" cost={3} value={g.renderScale} min={0.5} max={1.5} step={0.05} onChange={v => set('renderScale', v)} fmt={pct} />
          <Choice label="Kantenglättung" value={g.aa} options={[['none', 'Aus'], ['fxaa', 'FXAA'], ['smaa', next ? 'TRAA' : 'SMAA']]} onChange={v => set('aa', v)} />
          {next && g.aa === 'smaa' && <Slider label="Nachschärfen" cost={1} value={g.sharpness ?? 0.72} min={0} max={1} step={0.04} onChange={v => set('sharpness', v)} fmt={off} />}
          <Slider label="Sichtfeld (FOV)" value={g.fov} min={60} max={100} step={1} onChange={v => set('fov', v)} fmt={v => v + '°'} />
        </Panel>
        <Panel title="Farbe">
          {next ? <>
            <Choice label="Farbwiedergabe" value={g.tone ?? 'agx'} options={[['agx', 'AgX'], ['aces', 'ACES'], ['neutral', 'Neutral']]} onChange={v => set('tone', v)} />
            <Slider label="Helligkeit" value={g.brightness ?? 0} min={-1.5} max={1.5} step={0.1} onChange={v => set('brightness', v)} fmt={v => `${v > 0 ? '+' : ''}${v.toFixed(1).replace('.', ',')} EV`} />
            <Slider label="Kontrast" value={g.contrast ?? 1} min={0} max={2} step={0.05} onChange={v => set('contrast', v)} fmt={pct} />
            <Slider label="Sättigung" value={g.saturation ?? 1} min={0} max={1.6} step={0.05} onChange={v => set('saturation', v)} fmt={pct} />
          </> : <Note>Farbwiedergabe, Helligkeit, Kontrast und Sättigung gibt es mit der neuen Grafik-Engine (Reiter „Welt &amp; System“).</Note>}
          <Toggle label="Kino-Shader (CA, Grading, Vignette)" cost={1} value={g.cinematic} onChange={v => set('cinematic', v)} />
        </Panel>
        <Panel title="Leuchten und Anzeige">
          <Toggle label="Bloom" cost={1} value={g.bloom} onChange={v => set('bloom', v)} />
          <Slider label="Bloom-Stärke" value={g.bloomStrength ?? 0.5} min={0} max={1.5} step={0.05} onChange={v => set('bloomStrength', v)} fmt={pct} />
          <Toggle label="FPS anzeigen" value={g.showFps} onChange={v => set('showFps', v)} />
        </Panel>
      </>}

      {tab === 'licht' && <>
        <Panel title="Schatten">
          <Slider label="Schattenqualität" cost={2} value={g.shadows} min={0} max={3} step={1} onChange={v => set('shadows', v)} fmt={v => (next ? ['Aus', '1536', '3072', '4096'] : ['Aus', '2048 · 195 m', '3072 · 245 m', '4096 · 295 m'])[v]} />
          {next ? <>
            <Slider label="Weiche Ränder" value={g.shadowSoft ?? 1} min={0.4} max={2.5} step={0.1} onChange={v => set('shadowSoft', v)} fmt={pct} />
            <Slider label="Reichweite (ab nächstem Rennen)" cost={2} value={g.shadowReach ?? 1} min={0.6} max={1.4} step={0.05} onChange={v => set('shadowReach', v)} fmt={v => `${Math.round(700 * v)} m`} />
            <Toggle label="Kontaktschatten" cost={1} value={g.contactShadows ?? true} onChange={v => set('contactShadows', v)} />
          </> : <Toggle label="Kaskaden-Schatten (weit)" cost={2} value={!!g.csm} onChange={v => set('csm', v)} />}
        </Panel>
        <Panel title="Umgebungslicht">
          {next ? <>
            <Choice label="Globale Beleuchtung" value={occlusion} options={[['none', 'Aus'], ['ao', 'Verdeckung'], ['ssgi', 'Farbstreuung']]} onChange={v => many(v === 'ssgi' ? { ssgi: true, ao: true, aa: 'smaa' } : { ssgi: false, ao: v === 'ao' })} />
            <Note>Farbstreuung (SSGI) lässt Flächen ihr Licht aneinander abgeben. Kosten hoch, sie braucht TRAA und schaltet es ein.</Note>
          </> : <Toggle label="Ambient Occlusion" cost={2} value={g.ao} onChange={v => set('ao', v)} />}
        </Panel>
        <Panel title="Spiegelungen">
          <Toggle label="Spiegelungen im Bild (SSR)" cost={2} value={g.ssr} onChange={v => set('ssr', v)} />
          {next && <Slider label="Güte" cost={2} value={g.reflQuality ?? 1} min={0} max={2} step={1} onChange={v => set('reflQuality', v)} fmt={v => ['Schnell', 'Fein', 'Voll'][v] ?? ''} />}
          <Slider label="Auflösung" cost={2} value={g.reflRes ?? 1} min={0.35} max={1} step={0.05} onChange={v => set('reflRes', v)} fmt={pct} />
        </Panel>
      </>}

      {tab === 'flaeche' && <>
        <Panel title="Texturen">
          <Slider label="Texturauflösung" cost={2} value={g.texRes} min={512} max={4096} step={512} onChange={v => set('texRes', v > 2048 ? 4096 : v > 1024 ? 2048 : v)} fmt={v => v >= 4096 ? '4096 (4K-Scans)' : v >= 2048 ? '2048 (UHD)' : String(v)} />
          <Choice label="Texturklasse (ab nächstem Rennen)" value={g.hqTextures ?? true ? 'hq' : 'base'} options={[['base', 'Basis 1K'], ['hq', 'HQ 2K']]} onChange={v => set('hqTextures', v === 'hq')} />
          <Slider label="Textur-Filter (Anisotrop)" cost={1} value={g.anisotropy ?? 8} min={1} max={16} step={1} onChange={v => set('anisotropy', [1, 4, 8, 16].reduce((b, x) => Math.abs(x - v) < Math.abs(b - v) ? x : b))} fmt={v => v + 'x'} />
          <Note>Die HQ-Klasse liegt nur im Web-Build bei. Ohne sie nimmt das Spiel still die Basis.</Note>
        </Panel>
        <Panel title="Relief">
          <Toggle label="Parallax-Occlusion-Mapping" cost={2} value={g.parallax} onChange={v => set('parallax', v)} />
          {next && g.parallax && <Slider label="Tiefe des Bodens" value={g.reliefDepth ?? 1} min={0} max={1.5} step={0.05} onChange={v => set('reliefDepth', v)} fmt={off} />}
          <Toggle label="Bump-Mapping" cost={1} value={g.bumpMapping ?? true} onChange={v => set('bumpMapping', v)} />
          <Slider label="Tessellation" cost={1} value={g.tessellation ?? 1} min={0} max={2} step={1} onChange={v => set('tessellation', v)} fmt={v => ['Aus', 'Mittel', 'Hoch'][v]} />
          {next && <Toggle label="Feiner Boden um die Kamera" cost={1} value={!!g.nearGround} onChange={v => set('nearGround', v)} />}
          <Slider label="Shader-Details" cost={2} value={g.shaderDetail ?? 1} min={0} max={2} step={1} onChange={v => set('shaderDetail', v)} fmt={v => ['Niedrig', 'Mittel', 'Hoch'][v]} />
        </Panel>
        <Panel title="Alterung und Nässe">
          {next && <>
            <Slider label="Verwitterung am Fels" value={g.weathering ?? 1} min={0} max={1.5} step={0.05} onChange={v => set('weathering', v)} fmt={off} />
            <Slider label="Pfützen bei Regen" value={g.puddles ?? 1} min={0} max={1.5} step={0.05} onChange={v => set('puddles', v)} fmt={off} />
          </>}
          <Slider label="Dynamik: Sand, Wasser, Lava" cost={2} value={g.surfaceSim ?? 0} min={0} max={2} step={1} onChange={v => set('surfaceSim', v)} fmt={v => ['Aus', 'Ein', 'Fein'][v]} />
        </Panel>
      </>}

      {tab === 'luft' && <>
        <Panel title="Luft">
          <Slider label={next ? 'Volumetrie' : 'Volumetrie (Nebel, Lichtkegel, Sonnenstrahlen)'} cost={2} value={g.volumetrics ?? 2} min={0} max={3} step={1} onChange={v => set('volumetrics', v)} fmt={v => ['Aus', 'Einfach', 'Voll', next ? 'Voll + Bänke' : 'Voll + Sonnenstrahlen'][v]} />
          {next && (g.volumetrics ?? 2) > 0 && <>
            <Choice label="Nebelschritte" value={g.airSteps ?? 22} options={[[14, '14'], [22, '22'], [34, '34'], [48, '48']]} onChange={v => set('airSteps', v)} />
            <Slider label="Lichtschächte" value={g.shafts ?? 1} min={0} max={1.5} step={0.05} onChange={v => set('shafts', v)} fmt={off} />
            <Slider label="Örtlicher Nebel" cost={1} value={g.mist ?? 1} min={0} max={1.5} step={0.05} onChange={v => set('mist', v)} fmt={off} />
          </>}
          {next && <Slider label="Dunstdichte" value={g.haze ?? 1} min={0.6} max={1.4} step={0.05} onChange={v => set('haze', v)} fmt={pct} />}
          <Toggle label="God Rays" cost={1} value={g.godRays} onChange={v => set('godRays', v)} />
        </Panel>
        <Panel title="Partikel">
          <Slider label="Menge" cost={2} value={g.particles} min={0.2} max={1.5} step={0.1} onChange={v => set('particles', v)} fmt={pct} />
          {next && <>
            <Toggle label="Staub im Schatten (ab nächstem Rennen)" cost={1} value={g.cloudShadows ?? true} onChange={v => set('cloudShadows', v)} />
            {(g.lensFx ?? true) && <Slider label="Hitzeflimmern" cost={1} value={g.heatHaze ?? 1} min={0} max={1.5} step={0.05} onChange={v => set('heatHaze', v)} fmt={off} />}
          </>}
        </Panel>
        <Panel title="Wetter und Linse">
          <Slider label="Wetter-Effekte" cost={2} value={g.weatherFx ?? 2} min={0} max={2} step={1} onChange={v => set('weatherFx', v)} fmt={v => ['Aus', 'Reduziert', 'Voll'][v]} />
          <Toggle label={next ? 'Linseneffekte (Blendung, Hitze)' : 'Linseneffekte (Blendung, Regentropfen)'} cost={1} value={g.lensFx ?? true} onChange={v => set('lensFx', v)} />
          {next && (g.lensFx ?? true) && <Toggle label="Tropfen und Reif auf der Linse" cost={1} value={g.lensDrops ?? true} onChange={v => set('lensDrops', v)} />}
          <Note>Wetter-Effekte ändern nur das Bild. Haftung und Wind bleiben auf jeder Stufe gleich.</Note>
        </Panel>
      </>}

      {tab === 'kamera' && <>
        <Panel title="Bewegung">
          <Slider label="Kamerawackeln" value={g.camShake ?? 1} min={0} max={1.5} step={0.05} onChange={v => set('camShake', v)} fmt={off} />
          <Slider label="Kameraneigung" value={g.camTilt ?? 1} min={0} max={1.5} step={0.05} onChange={v => set('camTilt', v)} fmt={off} />
          <Slider label="Schwebeunruhe der Pods" value={g.hoverLife ?? 1} min={0} max={2} step={0.05} onChange={v => set('hoverLife', v)} fmt={off} />
          <Toggle label="Schadenskamera nach einem Ausfall" value={g.crashCam ?? true} onChange={v => set('crashCam', v)} />
        </Panel>
        <Panel title="Unschärfe" className="col-span-2">
          <Toggle label={next ? 'Bewegungsunschärfe' : 'Geschwindigkeits-Unschärfe'} cost={1} value={g.motionBlur} onChange={v => set('motionBlur', v)} />
          {next && g.motionBlur && <Slider label="Länge der Bewegungsunschärfe" value={g.blurAmount ?? 1} min={0} max={1.5} step={0.05} onChange={v => set('blurAmount', v)} fmt={off} />}
          {next && <Toggle label="Tiefenschärfe (TV, Orbit, Einflug)" cost={1} value={g.depthOfField ?? true} onChange={v => set('depthOfField', v)} />}
        </Panel>
      </>}

      {tab === 'welt' && <>
        <Panel title="Landschaft">
          <Slider label="Geometrie-Detail" cost={2} value={g.geometry} min={1} max={3} step={1} onChange={v => set('geometry', v)} fmt={v => ['Niedrig', 'Hoch', 'Ultra (High-Poly)'][v - 1]} />
          <Slider label="Detaildichte" cost={2} value={g.detail} min={0.2} max={1.6} step={0.1} onChange={v => set('detail', v)} fmt={pct} />
          <Slider label="Sichtweite" cost={2} value={g.drawDistance} min={0.5} max={1.5} step={0.1} onChange={v => set('drawDistance', v)} fmt={pct} />
        </Panel>
        <Panel title="Pods">
          <Slider label="Pod-Geometrie (ab nächstem Rennen)" cost={2} value={podGeometryOf(g)} min={1} max={4} step={1} onChange={v => set('podGeometry', v)} fmt={v => ['Niedrig', 'Hoch', 'Ultra', 'Extrem'][v - 1]} />
        </Panel>
        <Panel title="Entfernungen">
          <Slider label="LOD-Distanz (Landschaft)" cost={2} value={g.lodBias ?? 1} min={0.5} max={2} step={0.1} onChange={v => set('lodBias', v)} fmt={pct} />
          <Slider label="Gegner-Pod-Detail (Sichtweite)" cost={2} value={g.podDetail ?? 1} min={0.5} max={3} step={0.1} onChange={v => set('podDetail', v)} fmt={v => Math.round(48 * v) + ' m'} />
        </Panel>
        <Panel title="System">
          <Toggle label="Neue Grafik-Engine (ab nächstem Rennen)" cost={2} value={next} onChange={v => set('engine', v ? 'next' : 'classic')} />
          <Toggle label="WebGL2 erzwingen (statt WebGPU)" value={g.backend === 'webgl'} onChange={v => set('backend', v ? 'webgl' : 'auto')} />
          <Toggle label="Static Batching" value={g.batching ?? true} onChange={v => set('batching', v)} />
          <Slider label="Lautstärke" value={profile.volume} min={0} max={1} step={0.05} onChange={v => update(p => ({ ...p, volume: v }))} fmt={pct} />
        </Panel>
      </>}
    </>
  );
}

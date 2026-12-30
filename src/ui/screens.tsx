import { Fit } from './Fit';
import { GfxPanels } from './GfxPanels';
import { KeyBindings, PadBindings } from './KeyBindings';
import { rearBindings } from '../game/keymap';
import { resolveEnvironment, sanitizeEnv, timeOptionsFor, weatherOptionsFor, type TimeOfDay, type WeatherKind } from '../game/environment';
import { useEffect, useMemo, useRef, useState } from 'react';
import { DIFFICULTIES, PILOTS, PODS, STAT_KEYS, STAT_LABELS, THEMES, TRACKS, type StatKey } from '../game/data';
import { SPINNER_LOOKS, spinnerPixels } from '../game/rotor';
import { effectiveStats, LIVERY_PATTERNS, MAX_LAPS, MAX_OPPONENTS, PAINT_FINISHES, type PaintFinish, type PodKit, type Profile } from '../game/settings';
import { buildTrack, type TrackData } from '../game/trackBuilder';
import { damageModel } from '../game/podDamage';
import { CAMERA_NAMES, fmt } from '../game/Game';
import { assignDevices, connectedPads, deviceLabel, HUMAN_COLORS, splitLock, splitReady } from '../game/session';
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsRight, Columns2, CornerDownLeft, Globe, Maximize, Minimize, Settings, Volume2, VolumeX, Wrench } from 'lucide-react';
import dusk from '../assets/arena-dusk.jpg';
import { Btn, Panel, Slider, StatBar } from './common';
import { PilotFace } from '../game/pilotFace';
import PodPreview from './PodPreview';
import { EngineTest } from './EngineTest';
import type { TestStandClock } from '../game/soundDesign';
import { StyleParts } from './StyleParts';
import { styleChoices, type StyleSlot } from '../game/styleChoices';
import { OnlineSeats, hostCanStart } from './Online';
import type { OnlineLobby } from '../net/lobby';
import bg from '../assets/menu-bg.jpg';

/** Curated livery presets (primary, secondary, engine glow + pattern & finish) */
const LIVERIES: { name: string; colors: [string, string, string]; pattern: number; finish: PaintFinish }[] = [
  { name: 'Dünengold', colors: ['#d8a21c', '#24201c', '#ffd24a'], pattern: 1, finish: 1 },
  { name: 'Tarnkappe', colors: ['#1c2028', '#424c5c', '#4ad2ff'], pattern: 4, finish: 2 },
  { name: 'Schmugglergrün', colors: ['#527426', '#d2aa4c', '#b4ff5a'], pattern: 2, finish: 0 },
  { name: 'Nachtwache', colors: ['#dce0e8', '#1e222a', '#ff4a4a'], pattern: 3, finish: 0 },
  { name: 'Hafenrost', colors: ['#a8502a', '#dfd0b2', '#ff9a3a'], pattern: 0, finish: 2 },
  { name: 'Seechrom', colors: ['#cfd8e6', '#d8a828', '#68e8ff'], pattern: 1, finish: 1 },
  { name: 'Gletscher', colors: ['#cfe8f8', '#2466cc', '#7fe8ff'], pattern: 4, finish: 0 },
  { name: 'Apex-Rallye', colors: ['#c21c22', '#f2eee6', '#ffb347'], pattern: 5, finish: 0 },
];

type Upd = (fn: (p: Profile) => Profile) => void;

/** `Gamepad.index` of the connected pads, kept current (a browser lists a pad only after one of its buttons was pressed). */
function usePads() {
  const [pads, setPads] = useState<number[]>(() => connectedPads());
  useEffect(() => {
    const upd = () => setPads(old => { const n = connectedPads(); return n.join() === old.join() ? old : n; });
    const t = setInterval(upd, 400);
    window.addEventListener('gamepadconnected', upd); window.addEventListener('gamepaddisconnected', upd);
    return () => { clearInterval(t); window.removeEventListener('gamepadconnected', upd); window.removeEventListener('gamepaddisconnected', upd); };
  }, []);
  return pads;
}

export function Background({ dim = 0.55 }: { dim?: number }) {
  return (
    <div className="absolute inset-0 -z-0 overflow-hidden">
      <img src={bg} className="absolute inset-0 w-full h-full object-cover scale-110 animate-[kenburns_40s_ease-in-out_infinite_alternate]" alt="" />
      <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, rgba(0,0,0,${dim + 0.3}) 0%, rgba(0,0,0,${dim}) 50%, rgba(0,0,0,${dim + 0.2}) 100%)` }} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(0,0,0,0.7)_100%)]" />
    </div>
  );
}

function RaceFlag() {
  return <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
    <path d="m2.5 22 5-20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
    <path d="M9 3c5-2.9 8.5 3 14 .3L20.5 14c-5.1 2.8-9.2-3.2-14-.3L9 3Z" fill="none" stroke="currentColor" strokeWidth="1.2"/>
    <path d="m9 3 3.8-.6-1 3.8-3.7.4zm6.9.4 3.7.7-.9 3.5-3.6-.6zM11.8 6l3.3.9-.8 3.5-3.4-.9zM18.7 7.6l3.5-.6-.8 3.6-3.6.5zM7.4 10l3.5-.5-.9 3.6-3.5.6zm6.9.4 3.5.7-.9 3.5-3.5-.6z"/>
  </svg>;
}

const startItems = [
  { id: 'solo', title: 'Rennen starten', Icon: RaceFlag },
  { id: 'split', title: 'Splitscreen', Icon: Columns2 },
  { id: 'online', title: 'Online', Icon: Globe },
  { id: 'garage', title: 'Hangar & Tuning', Icon: Wrench },
  { id: 'settings', title: 'Einstellungen', Icon: Settings },
];

export function MainMenu({ profile, update, go }: { profile: Profile; update: Upd; go: (s: string) => void }) {
  const index = PODS.findIndex(p => p.id === profile.podId), pod = PODS[index];
  const custom = profile.custom[pod.id];
  const lock = splitLock('gpu' in navigator, profile.gfx.backend);
  const [full, setFull] = useState(!!document.fullscreenElement);
  const [wide, setWide] = useState(false);
  const [active, setActive] = useState('solo');
  const nav = useRef<HTMLElement>(null), volume = useRef(profile.volume || 0.6);
  const switchPod = (delta: number) => update(p => {
    const k = PODS.findIndex(d => d.id === p.podId);
    return { ...p, podId: PODS[(k + delta + PODS.length) % PODS.length].id };
  });
  const expand = async () => {
    if (wide) { setWide(false); return; }
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch { setWide(true); }
  };
  useEffect(() => {
    const refresh = () => setFull(!!document.fullscreenElement);
    const keys = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === 'Escape') setWide(false);
      const choices = Array.from(nav.current?.querySelectorAll('button:not([disabled])') ?? []) as HTMLButtonElement[];
      if (!choices.length || wide) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const c = choices.findIndex(b => b.dataset.action === active);
        choices[(c + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length].focus();
      } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault(); switchPod(e.key === 'ArrowLeft' ? -1 : 1);
      } else if (e.key === 'Enter' && document.activeElement === document.body) choices.find(b => b.dataset.action === active)?.click();
    };
    window.addEventListener('keydown', keys); document.addEventListener('fullscreenchange', refresh);
    return () => { window.removeEventListener('keydown', keys); document.removeEventListener('fullscreenchange', refresh); };
  }, [active, wide]);

  return <main className={`arena absolute inset-0 isolate overflow-hidden select-none ${wide ? 'cinema' : ''}`}>
    <img className="arena-landscape absolute inset-0 h-full w-full object-cover" src={dusk} alt="" fetchPriority="high"/>
    <div className="arena-shade absolute inset-0" />
    <div className="arena-wind pointer-events-none absolute inset-0" aria-hidden="true" />
    <Fit>
      <div className="launch absolute inset-0">
        <div className="arena-heading absolute z-10">
          <div className="arena-kicker flex items-center"><span aria-hidden="true"/>Outer Rim Championship</div>
          <h1 className="w-max">PODRACER</h1>
          <div className="arena-subtitle">Hyperspeed Legends</div>
        </div>
        <PodPreview outside podId={pod.id} colors={custom.colors} pattern={custom.pattern} finish={custom.finish} kit={custom.kit} tune={custom.tuning} partColor={custom.partColor} className="launch-model absolute" />
        <nav ref={nav} className="launch-nav absolute flex flex-col" onMouseLeave={() => setActive((document.activeElement as HTMLElement)?.dataset.action ?? 'solo')} aria-label="Hauptmenü">
          {startItems.map(({ id, Icon, title }) => <button type="button" key={id} data-action={id}
            data-pad-default={id === 'solo' ? '' : undefined} data-pad-start={id === 'solo' ? '' : undefined}
            className={`launch-item ${active === id ? 'highlight' : ''}`} onFocus={() => setActive(id)} onMouseEnter={() => setActive(id)}
            onClick={() => go(id)} disabled={id === 'split' && !!lock} title={id === 'split' && lock ? lock : undefined}>
            <Icon/><span>{title}</span><ChevronsRight className="launch-chevron"/>
          </button>)}
          {lock && <div data-split-lock>{lock}</div>}
        </nav>
        <div className="launch-tools absolute flex">
          <button type="button" data-game-mute title={profile.volume ? 'Spielton aus' : 'Spielton an'} onClick={() => {
            if (profile.volume) volume.current = profile.volume;
            update(p => ({ ...p, volume: p.volume ? 0 : volume.current }));
          }}>{profile.volume ? <Volume2/> : <VolumeX/>}</button>
          <button type="button" title={wide || full ? 'Vollbild verlassen' : 'Vollbild'} onClick={expand}>{wide || full ? <Minimize/> : <Maximize/>}</button>
        </div>
        <div className="quick-select absolute flex items-center justify-center">
          <button type="button" onClick={() => switchPod(-1)} data-audio-pod={PODS[(index + PODS.length - 1) % PODS.length].id} aria-label="Vorheriger Pod"><ChevronLeft/></button>
          <div className="pod-caption text-center">
            <div className="pod-caption-label">Aktueller Pod</div>
            <div aria-live="polite" className="pod-caption-name"><span key={pod.id}>{pod.name}</span></div>
          </div>
          <button type="button" onClick={() => switchPod(1)} data-audio-pod={PODS[(index + 1) % PODS.length].id} aria-label="Nächster Pod"><ChevronRight/></button>
        </div>
        <div className="menu-keys absolute flex items-center" aria-hidden="true">
          <kbd><ArrowUp/></kbd><kbd><ArrowDown/></kbd>Auswahl
          <kbd><CornerDownLeft/></kbd>Bestätigen
        </div>
      </div>
    </Fit>
  </main>;
}

const trackCache = new Map<string, TrackData>();
function getTrack(id: string) { if (!trackCache.has(id)) trackCache.set(id, buildTrack(TRACKS.find(t => t.id === id)!)); return trackCache.get(id)!; }

export function TrackMap({ id, className }: { id: string; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const td = getTrack(id); const c = ref.current!; const ctx = c.getContext('2d')!;
    const W = c.width, H = c.height; ctx.clearRect(0, 0, W, H);
    const b = td.bounds; const pad = 18; const s = Math.min((W - pad * 2) / (b.maxX - b.minX), (H - pad * 2) / (b.maxZ - b.minZ));
    const ox = (W - (b.maxX - b.minX) * s) / 2, oz = (H - (b.maxZ - b.minZ) * s) / 2;
    const X = (x: number) => W - (ox + (x - b.minX) * s), Z = (z: number) => oz + (z - b.minZ) * s;
    const minY = b.minY, maxY = Math.max(b.maxY, minY + 1);
    for (const path of td.paths) {
      for (let i = 0; i < path.samples.length - 4; i += 4) {
        const a = path.samples[i], bb = path.samples[i + 4];
        if (path.id === 0 && a.bridge) continue; // bridges drawn cleanly on top below
        const t = (a.y - minY) / (maxY - minY);
        ctx.strokeStyle = a.gap ? 'rgba(255,60,60,0.9)' : path.isCave ? '#67e8f9' : path.alt ? '#c4b5fd' : path.id ? '#ffd27a' : `hsl(${40 - t * 30}, 90%, ${52 + t * 26}%)`;
        ctx.lineWidth = path.id ? 2.2 : 4; ctx.setLineDash(path.id ? [3, 3] : []);
        ctx.beginPath(); ctx.moveTo(X(a.x), Z(a.z)); ctx.lineTo(X(bb.x), Z(bb.z)); ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    // Overdraw elevated viaduct bridges with dark casing so self-crossings are unmistakable
    const ms = td.main.samples;
    for (const [col, lw] of [['rgba(0,0,0,0.92)', 8], ['#7dd3fc', 4.4]] as const) {
      ctx.strokeStyle = col; ctx.lineWidth = lw;
      for (let i = 0; i < ms.length - 4; i += 4) {
        if (!ms[i].bridge) continue;
        ctx.beginPath(); ctx.moveTo(X(ms[i].x), Z(ms[i].z)); ctx.lineTo(X(ms[i + 4].x), Z(ms[i + 4].z)); ctx.stroke();
      }
    }
    const st = td.main.samples[td.startIdx]; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(X(st.x), Z(st.z), 6, 0, Math.PI * 2); ctx.fill();
    if (!td.main.closed) { const f = td.main.samples[td.finishIdx]; ctx.fillStyle = '#4ade80'; ctx.beginPath(); ctx.arc(X(f.x), Z(f.z), 6, 0, Math.PI * 2); ctx.fill(); }
  }, [id]);
  return <canvas ref={ref} width={520} height={400} className={className} />;
}

export function RaceSetup({ profile, update, go, start, split = false, online = null }: { profile: Profile; update: Upd; go: (s: string) => void; start: () => void; split?: boolean; /** 2026-12-12: the host's lobby of an online room */ online?: OnlineLobby | null }) {
  const r = profile.race;
  const pads = usePads(), devices = assignDevices(pads, profile.split.swap), ready = online ? hostCanStart(online) : !split || splitReady(devices);
  const [filter, setFilter] = useState<'all' | 'circuit' | 'sprint'>('all');
  const [planet, setPlanet] = useState('all'); const planets = [...new Set(TRACKS.map(t => t.planet))];
  const track = TRACKS.find(t => t.id === r.trackId)!;
  const theme = THEMES[track.theme];
  const set = (k: keyof Profile['race'], v: number | string) => update(p => ({ ...p, race: { ...p.race, [k]: v } }));
  const td = useMemo(() => getTrack(track.id), [track.id]);
  const best = profile.best[track.id];
  const rear = rearBindings(profile.keys, profile.pad);
  return (
    <div className="relative w-full h-full overflow-hidden">
      <Background dim={0.7} />
      <Fit>
      <div className="relative z-10 flex-1 flex flex-col min-h-0 w-full p-6 max-w-[1720px] mx-auto">
        <div className="flex items-center justify-between mb-4 shrink-0">
          <h2 className="font-display text-3xl text-amber-200 tracking-[0.3em]">{online ? <>ONLINE · RAUM <span className="text-amber-100" data-room-code>{online.code}</span></> : split ? 'SPLITSCREEN' : 'RENNEN'}</h2>
          {online ? <Btn pad="back" onClick={() => { online.leave(); go('online'); }}>Raum schließen</Btn> : <Btn pad="back" onClick={() => go('menu')}>‹ Zurück</Btn>}
        </div>
        <div className="grid grid-cols-[330px_1fr_330px] gap-4 flex-1 min-h-0">
          <Panel title="Strecken">
            <div className="flex gap-2 mb-4">{(['all', 'circuit', 'sprint'] as const).map(f => <Btn key={f} active={filter === f} onClick={() => setFilter(f)}>{f === 'all' ? 'Alle' : f === 'circuit' ? 'Rundkurs' : 'Sprint'}</Btn>)}</div>
            <select value={planet} onChange={e => setPlanet(e.target.value)} aria-label="Planet" className="w-full bg-black/60 border border-stone-600 text-amber-100 p-2 mb-3 text-sm">
              <option value="all">Alle Planeten</option>
              {planets.map(pl => <option key={pl} value={pl}>{pl}</option>)}
            </select>
            {/* 17 tracks since 2026-12-05: one line of 22 px each, 3 px apart – the list must fit without scrolling (docs/regeln/ui.md) */}
            <div className="flex flex-col gap-[3px]">
              {TRACKS.filter(t => (filter === 'all' || t.type === filter) && (planet === 'all' || t.planet === planet)).map(t => (
                <button key={t.id} onClick={() => set('trackId', t.id)} title={`${t.planet} · ${t.type === 'circuit' ? 'Rundkurs' : 'Sprint'}`} className={`text-left px-2.5 py-[1px] border transition flex items-center gap-2 ${t.id === r.trackId ? 'border-amber-300 bg-amber-400/15' : 'border-stone-700 bg-black/30 hover:border-amber-500/60'}`}>
                  <span className={`w-1.5 h-4 shrink-0 ${t.type === 'circuit' ? 'bg-cyan-400' : 'bg-rose-400'}`} />
                  <span className="font-display text-amber-100 tracking-wider text-[12px] leading-[18px] truncate flex-1 min-w-0">{t.name}</span>
                  <span className="text-[9px] text-stone-400 uppercase tracking-wider truncate max-w-[84px]">{t.planet}</span>
                  <span className="text-amber-400 text-[10px] shrink-0">{'◆'.repeat(t.difficulty)}<span className="text-stone-700">{'◆'.repeat(5 - t.difficulty)}</span></span>
                </button>
              ))}
            </div>
          </Panel>
          <Panel title={track.name}>
            <div className="relative h-[330px] w-full rounded overflow-hidden" style={{ background: `radial-gradient(ellipse at 30% 20%, ${theme.skyHorizon}33, ${theme.skyTop}22 60%, #000a)` }}>
              <TrackMap id={track.id} className="w-full h-full" />
              <div className="absolute top-3 left-3 text-[10px] uppercase tracking-widest text-stone-300 bg-black/50 px-2 py-1">● Start {track.type === 'sprint' && <span className="text-green-400 ml-2">● Ziel</span>} <span className="text-amber-300 ml-2">┅ Abkürzung</span> {td.paths.some(p => p.alt) && <span className="text-violet-300 ml-2">┅ Nebenstrecke</span>} {td.crossings.length > 0 && <span className="text-sky-300 ml-2">▬ Brücke</span>} {td.paths.some(p => p.isCave) && <span className="text-cyan-300 ml-2">┅ Höhle</span>} <span className="text-red-400 ml-2">▬ Sprung</span></div>
            </div>
            <p className="text-stone-300 mt-4 leading-relaxed">{track.desc}</p>
            <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3 mt-4 text-center">
              {[['Länge', (td.main.length / 1000).toFixed(2) + ' km'], ['Sprünge', String(track.ramps.length)], ['Abkürzungen', String(td.paths.length - 1)], ['Bestzeit', best ? fmt(best) : '—']].map(([a, b]) => (
                <div key={a} className="bg-black/40 border border-stone-700 p-2"><div className="text-[10px] uppercase tracking-widest text-stone-400">{a}</div><div className="font-display text-amber-200 text-lg">{b}</div></div>
              ))}
            </div>
          </Panel>
          <Panel title="Renneinstellungen">
            {track.type === 'circuit' ? <Slider label="Runden" value={r.laps} min={1} max={MAX_LAPS} step={1} onChange={v => set('laps', v)} /> : <div className="text-[11px] uppercase tracking-widest text-stone-400 mb-3">Sprint – Punkt zu Punkt</div>}
            <Slider label="Gegner" value={r.opponents} min={0} max={MAX_OPPONENTS} step={1} onChange={v => set('opponents', v)} />
            <div className="text-[11px] uppercase tracking-widest text-stone-300 mb-2">Schwierigkeit</div>
            <div className="grid grid-cols-2 gap-2 mb-4">{DIFFICULTIES.map((d, i) => <Btn key={d.id} active={r.difficulty === i} onClick={() => set('difficulty', i)}>{d.name}</Btn>)}</div>
            <div className="grid grid-cols-2 gap-2 mb-4">
              <div>
                <div className="text-[11px] uppercase tracking-widest text-stone-300 mb-2">Tageszeit</div>
                <select value={sanitizeEnv(track.theme, r.timeOfDay, r.weather)[0]} onChange={e => set('timeOfDay', e.target.value as TimeOfDay)} className="w-full bg-black/60 border border-stone-600 text-amber-100 p-2 text-sm">
                  {timeOptionsFor(track.theme).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                </select>
              </div>
              <div>
                {/* 2026-11-22: climate, time of day and weather change how fast the engines heat up while boosting – shown beside the label
                    (no line of its own: the setup screen has no height to spare at 1280 × 720) */}
                {(() => {
                  const [tod, wx] = sanitizeEnv(track.theme, r.timeOfDay, r.weather), hf = resolveEnvironment(THEMES[track.theme], tod, wx).fx.heat, pct = Math.round(Math.abs(hf - 1) * 100);
                  return <div className="flex justify-between items-baseline text-[11px] uppercase tracking-widest text-stone-300 mb-2">
                    <span>Wetter</span>
                    <span data-heat-env={hf.toFixed(2)} className={`normal-case tracking-normal ${pct < 3 ? 'text-stone-500' : hf < 1 ? 'text-cyan-300' : 'text-orange-300'}`}
                      title={pct < 3 ? 'Klima, Tageszeit und Wetter ändern die Boost-Hitze hier nicht.' : hf < 1 ? `Kühle Luft: die Triebwerke heizen beim Boosten ${pct} % langsamer auf und kühlen schneller ab.` : `Heiße Luft: die Triebwerke heizen beim Boosten ${pct} % schneller auf und kühlen langsamer ab.`}>
                      Boost-Hitze {pct < 3 ? '±0' : `${hf < 1 ? '−' : '+'}${pct}`} %</span>
                  </div>;
                })()}
                <select value={sanitizeEnv(track.theme, r.timeOfDay, r.weather)[1]} onChange={e => set('weather', e.target.value as WeatherKind)} className="w-full bg-black/60 border border-stone-600 text-amber-100 p-2 text-sm">
                  {weatherOptionsFor(track.theme).map(([v, n]) => <option key={v} value={v}>{n}</option>)}
                </select>
              </div>
            </div>
            {online ? <OnlineSeats lobby={online} profile={profile} update={update} go={go} /> : split ? <SplitPlayers profile={profile} update={update} go={go} pads={pads} /> : (<>
            <div className="flex items-baseline gap-2 justify-between text-[11px] text-stone-300 mb-2">
              <label htmlFor="start-camera" className="uppercase tracking-widest">Startkamera</label>
              {rear && <span className="truncate text-stone-300" data-rear-hint title={`Rückblick: ${rear} halten`}>Rückblick: <strong className="text-cyan-200">{rear}</strong> halten</span>}
            </div>
            <select id="start-camera" value={r.camera} onChange={e => set('camera', parseInt(e.target.value))} className="w-full bg-black/60 border border-stone-600 text-amber-100 p-2 mb-5 text-sm">
              {CAMERA_NAMES.map((c, i) => <option key={c} value={i}>{c}</option>)}
            </select>
            <div className="border-t border-stone-700 pt-4 mb-4">
              <div className="text-[11px] uppercase tracking-widest text-stone-400">Dein Pod</div>
              <div className="font-display text-amber-200 text-lg">{PODS.find(p => p.id === profile.podId)!.name}</div>
              <button onClick={() => go('garage')} className="text-xs text-cyan-300 hover:underline">Pod wechseln / tunen ›</button>
            </div>
            </>)}
            {online && !ready && <div className="text-[11px] text-amber-300 mb-2 leading-snug" data-online-wait>Warte, bis alle Gäste „Bereit" gedrückt haben.</div>}
            {!online && !ready && <div className="text-[11px] text-red-300 mb-2 leading-snug" data-split-missing>{devices[0].keyboard || devices[0].pad !== null ? 'Spieler 2' : 'Spieler 1'} hat kein Gamepad – eins anschließen und eine Taste darauf drücken.</div>}
            <Btn big pad="default start" className="w-full" disabled={!ready} onClick={() => { if (online) online.startRace(); else start(); }}>▶ Start</Btn>
          </Panel>
        </div>
      </div>
      </Fit>
    </div>
  );
}

/** The splitscreen block of the race setup (2026-12-12): racer and device of each player, „Tauschen", and how the screen is shared.
 *  Stands where single player has „Startkamera" and „Dein Pod" – about as high, so the setup still fits 1280 × 720 without scrolling. */
function SplitPlayers({ profile, update, go, pads }: { profile: Profile; update: Upd; go: (s: string) => void; pads: number[] }) {
  const devices = assignDevices(pads, profile.split.swap);
  const setSplit = (k: keyof Profile['split'], v: boolean | string) => update(p => ({ ...p, split: { ...p.split, [k]: v } }));
  const rows = [
    { id: profile.podId, set: (id: string) => update(p => ({ ...p, podId: id })) },
    { id: profile.player2.podId, set: (id: string) => update(p => ({ ...p, player2: { ...p.player2, podId: id } })) },
  ];
  return (
    <div className="border-t border-stone-700 pt-3 mb-3" data-split-players>
      <div className="flex items-center gap-2 mb-1.5">
        <span className="text-[11px] uppercase tracking-widest text-stone-300 mr-auto">Spieler</span>
        <button onClick={() => go('garage')} className="text-[11px] text-cyan-300 hover:underline">Hangar ›</button>
        <button onClick={() => setSplit('swap', !profile.split.swap)} title="Tauscht die Geräte der beiden Spieler" className="px-2 py-0.5 border border-stone-600 text-[10px] uppercase tracking-widest text-stone-300 hover:border-amber-500">⇄ Tauschen</button>
      </div>
      {rows.map((row, i) => (
        <div key={i} className="mb-1.5">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: HUMAN_COLORS[i] }} />
            <select value={row.id} onChange={e => row.set(e.target.value)} aria-label={`Racer Spieler ${i + 1}`} className="flex-1 min-w-0 bg-black/60 border border-stone-600 text-amber-100 px-2 py-1 text-sm">
              {PODS.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
            </select>
          </div>
          <div className={`pl-[18px] text-[10px] uppercase tracking-wider ${devices[i].keyboard || devices[i].pad !== null ? 'text-stone-400' : 'text-red-300'}`} data-device={i + 1}>Spieler {i + 1} · {deviceLabel(devices[i], pads)}</div>
        </div>
      ))}
      <div className="flex items-center gap-1 mt-2">
        <span className="text-[11px] uppercase tracking-widest text-stone-300 mr-auto">Bild</span>
        {(['stack', 'side'] as const).map(l => (
          <button key={l} data-layout={l} onClick={() => setSplit('layout', l)} className={`px-2 py-0.5 border text-[10px] uppercase tracking-widest ${profile.split.layout === l ? 'border-amber-300 bg-amber-400/15 text-amber-200' : 'border-stone-700 text-stone-400 hover:border-stone-400'}`}>{l === 'stack' ? 'Übereinander' : 'Nebeneinander'}</button>
        ))}
      </div>
    </div>
  );
}

const SWATCHES = ['#c2263f', '#d07a1c', '#e8c24a', '#27a36d', '#2d6fd6', '#8a3ad6', '#e6e6ee', '#3a3a3a', '#7a4a2a', '#1fb5c8', '#ff5ad1', '#9fff5a'];

function SpinnerSample({ id }: { id: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const image = ctx.createImageData(64,64);
    image.data.set(spinnerPixels(id,64));
    ctx.putImageData(image,0,0);
  }, [id]);
  const sample = 'size-[17px] shrink-0 rounded-full border border-stone-500';
  if (!id) return <span aria-hidden="true" className={sample} style={{background:'conic-gradient(#c9cbcf,#494d52,#c6c7be,#333a47,#c9cbcf)'}} />;
  return <canvas ref={ref} width={64} height={64} aria-hidden="true" className={sample} />;
}

export function Garage({ profile, update, go }: { profile: Profile; update: Upd; go: (s: string) => void }) {
  // 2026-12-12 (splitscreen): player 2 has a hangar of its own – the switch in the header picks whose pods (paint, Teile, tuning) and
  // whose racer this screen shows and changes: player 1 = profile.podId / profile.custom, player 2 = profile.player2
  const [who, setWho] = useState<1 | 2>(1);
  const lens = who === 1 ? { podId: profile.podId, custom: profile.custom } : profile.player2;
  const [sel, setSel] = useState(profile.podId);
  const pod = PODS.find(p => p.id === sel)!;
  const pilot = PILOTS.find(p => p.id === pod.pilotId)!;
  const custom = lens.custom[sel];
  const eff = effectiveStats(sel, custom);
  const setCustom = (c: typeof custom) => update(p => who === 1 ? { ...p, custom: { ...p.custom, [sel]: c } } : { ...p, player2: { ...p.player2, custom: { ...p.player2.custom, [sel]: c } } });
  const choose = (id: string) => update(p => who === 1 ? { ...p, podId: id } : { ...p, player2: { ...p.player2, podId: id } });
  const pickWho = (n: 1 | 2) => { setWho(n); setSel(n === 1 ? profile.podId : profile.player2.podId); };
  const setColor = (i: number, v: string) => { const cols = [...custom.colors] as [string, string, string]; cols[i] = v; setCustom({ ...custom, colors: cols }); };
  const setTune = (k: StatKey, v: number) => setCustom({ ...custom, tuning: { ...custom.tuning, [k]: Math.max(0, Math.min(5, v)) } });
  const [inspect, setInspect] = useState<StyleSlot | 'flaps'>();
  const [detail, setDetail] = useState<'pilot' | 'spinner'>();
  const pilotView = detail === 'pilot';
  const setKit = (k: keyof PodKit, v: number) => {
    setDetail(k === 'spinner' ? 'spinner' : undefined);
    if (k in styleChoices || k === 'flaps') setInspect(k as StyleSlot | 'flaps');
    setCustom({ ...custom, kit: { fins: 0, intake: 0, nozzle: 0, canopy: 0, paint: 0, ...(custom.kit ?? {}), [k]: v } });
  };
  const [tab, setTab] = useState<'lack' | 'teile'>('lack');
  // Schadens-Vorschau: engine health of the preview pod (both sides) and the racer's Bruchteile per step
  const [health, setHealth] = useState(100);
  const testClock = useRef<TestStandClock>({ current: null }).current;
  const breaks = useMemo(() => [50, 35, 20].map(step => ({ step, label: [...new Set(damageModel(sel).parts.filter(b => b.step === step).map(b => b.label))].join(' / ') })), [sel]);
  return (
    <div className="relative w-full h-full overflow-hidden">
      <Background dim={0.75} />
      <Fit>
      <div className="relative z-10 flex-1 flex flex-col min-h-0 w-full p-6 max-w-[1720px] mx-auto">
        <div className="flex items-center justify-between mb-4 shrink-0">
          <h2 className="font-display text-3xl text-amber-200 tracking-[0.3em]">HANGAR</h2>
          <div className="flex gap-2">
            <div className="flex mr-2" data-garage-player>{([1, 2] as const).map(n => <Btn key={n} active={who === n} onClick={() => pickWho(n)}>Spieler {n}</Btn>)}</div>
            <Btn active={lens.podId === sel} onClick={() => choose(sel)}>{lens.podId === sel ? '✓ Ausgewählt' : 'Diesen Pod fahren'}</Btn><Btn pad="back" onClick={() => go('menu')}>‹ Zurück</Btn>
          </div>
        </div>
        <div className="grid grid-cols-[230px_1fr_320px] gap-4 flex-1 min-h-0">
          <Panel title="Racer">
            <div className="grid gap-px">
              {PODS.map(p => (
                <button key={p.id} onClick={() => setSel(p.id)} aria-pressed={p.id === sel} data-pod={p.id} data-pad-default={p.id === sel ? '' : undefined} className={`min-w-0 text-left px-2 py-px border transition flex items-center gap-2 ${p.id === sel ? 'border-amber-300 bg-amber-400/15' : 'border-stone-800 bg-black/30 hover:border-amber-500/50'}`}>
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: lens.custom[p.id].colors[0], boxShadow: `0 0 8px ${p.colors[2]}` }} />
                  <span className="font-display font-semibold text-[12px] leading-4 text-amber-100 whitespace-nowrap">{p.name}</span>
                  <span className="flex-1 text-right text-[9px] leading-4 text-stone-400 whitespace-nowrap overflow-hidden text-ellipsis">{PILOTS.find(x => x.id === p.pilotId)!.name.split(' ')[0]}</span>
                  {lens.podId === p.id && <span className="text-amber-300 text-[10px] leading-4">●</span>}
                </button>
              ))}
            </div>
          </Panel>
          <div className="flex flex-col gap-4 min-h-0">
            <div className="relative flex-1 min-h-[210px] border border-amber-500/20 bg-black/40 clip-corner overflow-hidden">
              <PodPreview podId={sel} colors={custom.colors} pattern={custom.pattern} finish={custom.finish} kit={custom.kit} tune={custom.tuning} partColor={custom.partColor} health={health} testClock={testClock} inspect={detail ?? (tab === 'teile' ? inspect : undefined)} className="absolute inset-0" />
              <div className="absolute top-3 left-4 pointer-events-none">
                <div className="font-display text-2xl text-amber-100">{pod.name}</div>
              </div>
              <EngineTest key={`${who}:${sel}:${health}:${profile.volume}`} clock={testClock} pod={pod} health={health} volume={profile.volume} />
              <div className="pointer-events-none absolute bottom-2.5 right-3 text-[10px] uppercase tracking-widest text-stone-300">Drehen: Ziehen · Rechter Stick</div>
              {/* Schadens-Vorschau: what this racer loses at 50 / 35 / 20 % engine health */}
              <div className="absolute bottom-2 left-3 w-[250px]" data-damage-preview hidden={pilotView}>
                <div className="flex items-center gap-2 text-[10px] uppercase tracking-widest text-stone-300">
                  <span className="shrink-0">Schadens-Vorschau</span>
                  <input type="range" min={0} max={100} step={5} value={100 - health} onChange={e => setHealth(100 - parseInt(e.target.value))} className="flex-1 min-w-0 accent-red-500" aria-label="Schadens-Vorschau" />
                  <span className={`shrink-0 w-9 text-right tabular-nums ${health < 50 ? 'text-red-300' : 'text-stone-300'}`}>{health} %</span>
                </div>
                <div className="mt-0.5 text-[9px] leading-[1.35] text-stone-400">
                  {breaks.map(b => <div key={b.step} className={health < b.step ? 'text-red-300' : ''}><span className="inline-block w-8 tabular-nums">{b.step} %</span>{b.label}</div>)}
                </div>
              </div>
            </div>
            <Panel title="Lackierung & Design" action={
              <div className="ml-auto flex items-center gap-1 font-sans">
                {(['lack', 'teile'] as const).map(t => (
                  <button key={t} data-tab={t} aria-pressed={tab === t} onClick={() => { setTab(t); setDetail(undefined); }} className={`px-4 py-1 border text-[11px] font-semibold uppercase tracking-widest ${tab === t ? 'border-amber-300 bg-amber-400/15 text-amber-200' : 'border-stone-700 text-stone-400 hover:border-stone-400'}`}>{t === 'lack' ? 'Lack' : 'Teile'}</button>
                ))}
              </div>
            }>
              {tab === 'lack' ? (<>
              <div className="grid grid-cols-3 gap-3">
                {['Primär', 'Sekundär', 'Glühen'].map((l, i) => (
                  <div key={l}>
                    <div className="flex items-center justify-between mb-1"><span className="text-[10px] uppercase tracking-widest text-stone-300">{l}</span><input type="color" value={custom.colors[i]} onChange={e => setColor(i, e.target.value)} className="w-6 h-6 bg-transparent cursor-pointer" /></div>
                    <div className="flex flex-wrap gap-1">{SWATCHES.map(s => <button key={s} onClick={() => setColor(i, s)} className={`w-5 h-5 border ${custom.colors[i] === s ? 'border-white scale-110' : 'border-black/50'}`} style={{ background: s }} />)}</div>
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-between gap-2 mt-2.5">
                <div className="flex items-center gap-1 flex-wrap">
                  <span className="text-[10px] uppercase tracking-widest text-stone-400 mr-1">Muster</span>
                  {LIVERY_PATTERNS.map((pn, i) => (
                    <button key={pn} onClick={() => setCustom({ ...custom, pattern: i })} className={`px-1.5 py-0.5 border text-[10px] ${custom.pattern === i ? 'border-amber-300 bg-amber-400/15 text-amber-200' : 'border-stone-700 text-stone-300 hover:border-stone-400'}`}>{pn}</button>
                  ))}
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  {PAINT_FINISHES.map((fn, i) => (
                    <button key={fn} onClick={() => setCustom({ ...custom, finish: i as PaintFinish })} className={`px-1.5 py-0.5 border text-[10px] ${(custom.finish ?? 0) === i ? 'border-cyan-400 bg-cyan-400/15 text-cyan-200' : 'border-stone-700 text-stone-400 hover:border-stone-400'}`}>{fn}</button>
                  ))}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5 mt-2">
                {LIVERIES.map(l => (
                  <button key={l.name} onClick={() => setCustom({ ...custom, colors: [...l.colors] as [string, string, string], pattern: l.pattern, finish: l.finish })} title={l.name}
                    className={`flex items-center gap-1.5 px-1.5 py-1 border text-[10px] ${custom.colors.join() === l.colors.join() && custom.pattern === l.pattern ? 'border-amber-400 text-amber-200' : 'border-stone-700 text-stone-300 hover:border-stone-400'}`}>
                    <span className="flex">{l.colors.map((c, i) => <span key={i} className="w-3 h-3 border border-black/50" style={{ background: c }} />)}</span>{l.name}
                  </button>
                ))}
                <button onClick={() => setCustom({ ...custom, colors: [...pod.colors] as [string, string, string], pattern: undefined, finish: 0 })}
                  className={`px-1.5 py-1 border text-[10px] ${custom.colors.join() === pod.colors.join() && custom.pattern === undefined && (custom.finish ?? 0) === 0 ? 'border-amber-400 text-amber-200' : 'border-stone-700 text-stone-300 hover:border-stone-400'}`}>Werk</button>
              </div>
              <div className="flex items-center gap-1 mt-2" role="group" aria-label="Spinner-Textur">
                <span className="text-[10px] uppercase tracking-widest text-stone-400 mr-1">Spinner</span>
                {SPINNER_LOOKS.map((label, i) => <button key={label} data-spinner={i} aria-pressed={(custom.kit?.spinner ?? 0) === i}
                  className="flex flex-1 items-center justify-center gap-1 py-1 border text-[11px] text-stone-300 border-stone-700 hover:border-white aria-pressed:border-amber-300 aria-pressed:text-amber-300 aria-pressed:bg-amber-400/15"
                  onClick={() => setKit('spinner', i)}><SpinnerSample id={i} />{label}</button>)}
                <button type="button" data-spinner-camera aria-pressed={detail === 'spinner'} onClick={() => setDetail(detail === 'spinner' ? undefined : 'spinner')}
                  className="w-[76px] border border-amber-400/40 py-1 text-[11px] font-semibold text-amber-100 hover:bg-amber-400/15">
                  {detail === 'spinner' ? 'Gesamtansicht' : 'Nahansicht'}
                </button>
              </div>
              </>) : (
                <StyleParts podId={sel} slot={!inspect || inspect === 'flaps' ? 'fins' : inspect} onSlot={slot => { setDetail(undefined); setInspect(slot); }} kit={custom.kit} select={setKit}
                  swatches={SWATCHES} color={custom.partColor} setColor={partColor => setCustom({ ...custom, partColor })}
                  reset={() => { setCustom({ ...custom, kit: undefined }); setInspect(undefined); }} />
              )}
            </Panel>
          </div>
          <div className="flex flex-col gap-5">
            <Panel title="Pilot" action={
              <button type="button" data-pilot-camera aria-pressed={pilotView} onClick={() => setDetail(pilotView ? undefined : 'pilot')}
                className="ml-auto border border-amber-400/40 px-3 py-1 font-sans text-xs font-semibold tracking-wide text-amber-100 hover:bg-amber-400/15 aria-pressed:bg-amber-400 aria-pressed:text-black">
                {pilotView ? 'Gesamtansicht' : 'Nahansicht'}
              </button>
            }>
              <div className="flex items-center gap-4">
                <PilotFace id={pilot.id} className="h-24 w-24 text-3xl" />
                <div><div className="font-display text-amber-100 text-lg">{pilot.name}</div><div className="text-xs text-stone-400">{pilot.species} · Können {Math.round(pilot.skill * 100)} · Aggression {Math.round(pilot.aggression * 100)}</div></div>
              </div>
              <p className="mt-2.5 text-stone-300 text-xs leading-[1.24]">{pod.desc}</p>
            </Panel>
            <Panel title="Leistung & Tuning">
              {STAT_KEYS.map(k => (
                <div key={k} className="flex items-center gap-3">
                  <div className="flex-1"><StatBar label={STAT_LABELS[k]} value={pod.stats[k]} bonus={eff[k] - pod.stats[k]} /></div>
                  <div className="flex items-center gap-1">
                    <button onClick={() => setTune(k, custom.tuning[k] - 1)} className="w-6 h-6 bg-stone-800 hover:bg-stone-700 text-amber-200">−</button>
                    <div className="flex gap-0.5">{[0, 1, 2, 3, 4].map(i => <span key={i} className={`w-1.5 h-4 ${i < custom.tuning[k] ? 'bg-cyan-400' : 'bg-stone-700'}`} />)}</div>
                    <button onClick={() => setTune(k, custom.tuning[k] + 1)} className="w-6 h-6 bg-stone-800 hover:bg-stone-700 text-amber-200">+</button>
                  </div>
                </div>
              ))}
              <div className="flex gap-2 mt-3">
                <Btn onClick={() => setCustom({ ...custom, tuning: Object.fromEntries(STAT_KEYS.map(k => [k, 5])) as Record<StatKey, number> })}>Alles Max</Btn>
                <Btn onClick={() => setCustom({ ...custom, tuning: Object.fromEntries(STAT_KEYS.map(k => [k, 0])) as Record<StatKey, number> })}>Zurücksetzen</Btn>
              </div>
              <p className="text-[11px] text-stone-500 mt-2">Alle Teile freigeschaltet. Jede Stufe verbessert den Wert um 5 %.</p>
            </Panel>
          </div>
        </div>
      </div>
      </Fit>
    </div>
  );
}

export function SettingsScreen({ profile, update, go }: { profile: Profile; update: Upd; go: (s: string) => void }) {
  const [tab, setTab] = useState<'gfx' | 'keys'>('gfx');
  return (
    <div className="relative w-full h-full overflow-hidden">
      <Background dim={0.8} />
      <Fit>
      <div className="relative z-10 flex-1 flex flex-col min-h-0 w-full p-6 max-w-[1720px] mx-auto">
        <div className="flex items-center justify-between mb-4 shrink-0">
          <h2 className="font-display text-3xl text-amber-200 tracking-[0.3em]">EINSTELLUNGEN</h2>
          <div className="flex gap-2"><Btn onClick={() => go('bench')}>Messlauf (1 Minute)</Btn><Btn active={tab === 'gfx'} onClick={() => setTab('gfx')}>Grafik &amp; Ton</Btn><Btn active={tab === 'keys'} onClick={() => setTab('keys')}>Steuerung</Btn><Btn pad="back" onClick={() => go('menu')}>‹ Zurück</Btn></div>
        </div>
        <div className="grid grid-cols-3 gap-4 content-start">
          {tab === 'gfx' && <GfxPanels profile={profile} update={update} />}
          {tab === 'keys' && <Panel title="Steuerung" className="col-span-3">
            <KeyBindings profile={profile} update={update} />
            <PadBindings profile={profile} update={update} />
          </Panel>}
        </div>
      </div>
      </Fit>
    </div>
  );
}

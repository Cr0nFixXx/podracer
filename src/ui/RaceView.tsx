import { keysLabel, normalizeKeys, rearBindings, type Action } from '../game/keymap';
import { useEffect, useRef, useState } from 'react';
import { Game, fmt, type HudState, type RaceResult } from '../game/Game';
import { THEMES, TRACKS } from '../game/data';
import type { Profile } from '../game/settings';
import { Btn } from './common';
import { Fit } from './Fit';
import { GfxPanels } from './GfxPanels';
import { PadLegend } from './usePadNav';
import { Background } from './screens';
import { Hud } from './Hud';
import { connectedPads, onlineSession, splitSession, viewRects } from '../game/session';
import type { OnlineLobby } from '../net/lobby';
import { Bench, benchProfile, type BenchResult } from '../game/bench';
import { BenchPanel } from './BenchPanel';

interface Props { profile: Profile; update: (fn: (p: Profile) => Profile) => void; onExit: () => void; onBest: (trackId: string, t: number) => void; /** 2026-12-12: two humans on one screen */ split?: boolean; /** 2026-12-12: a race of an online room */ online?: OnlineLobby | null; /** the test run instead of a race (bench.ts) */ bench?: { track: string; seconds: number } | null }

export default function RaceView({ profile: own, update, onExit, onBest, split = false, online = null, bench = null }: Props) {
  // online: the host's race settings, the player's own camera, graphics and controls
  const net = online?.race ?? null;
  const profile = bench ? benchProfile(own, bench.track) : net ? { ...own, race: { ...own.race, ...net.cfg } } : own;
  const [benchAt, setBenchAt] = useState(0); const [benchResult, setBenchResult] = useState<BenchResult | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const mapEls = useRef<(HTMLCanvasElement | null)[]>([]);
  const gameRef = useRef<Game | null>(null);
  const [loading, setLoading] = useState<{ p: number; msg: string } | null>({ p: 0, msg: 'Starte …' });
  const [huds, setHuds] = useState<(HudState | null)[]>([]);
  const hud = huds[0] ?? null;
  const [paused, setPaused] = useState(false);
  const [results, setResults] = useState<RaceResult[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [runId, setRunId] = useState(0);
  const [showGfx, setShowGfx] = useState(false);
  const startGfx = useRef(profile.gfx);
  // HUD scales with the window (reference 1280 × 720) so nothing overlaps on small or very large screens
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });
  useEffect(() => { const on = () => setVp({ w: window.innerWidth, h: window.innerHeight }); window.addEventListener('resize', on); return () => window.removeEventListener('resize', on); }, []);
  const layout = split ? profile.split.layout : 'solo';
  const rects = viewRects(hud?.intro ? 'solo' : layout, vp.w, vp.h); // (the intro flight is full screen in view 1 – as in Game.layoutViews)
  // graphics changes from the pause menu: live ones are applied at once, the rest needs a restart of the race
  useEffect(() => { gameRef.current?.applyLiveGfx(profile.gfx, profile.volume); }, [profile.gfx, profile.volume]);
  const needRestart = (Object.keys({ ...startGfx.current, ...profile.gfx }) as (keyof typeof profile.gfx)[]).some(k => !Game.LIVE_GFX.includes(k) && startGfx.current[k] !== profile.gfx[k]);
  const track = TRACKS.find(t => t.id === profile.race.trackId)!;

  useEffect(() => {
    const run = bench ? new Bench(bench.seconds, setBenchResult) : null; setBenchResult(null); setBenchAt(0);
    const g = new Game(ref.current!, profile, {
      intro: runId === 0 && !net && !bench, // the flight over the track comes before the first start only – „Neustart" and „Nochmal" go straight to the grid (online: never – the host gives the start)
      onHud: (h, i) => setHuds(prev => { const n = prev.slice(); n[i] = h; return n; }),
      onLoading: (p, msg) => setLoading({ p, msg }),
      onReady: () => setLoading(null),
      onPause: setPaused,
      onFinish: (r) => {
        setResults(r);
        const me = r.find(x => x.isPlayer);
        if (!split && !net && me && me.time && TRACKS.find(t => t.id === profile.race.trackId)) onBest(profile.race.trackId, me.time); // (splitscreen and online write no best times)
      },
    }, net ? onlineSession(profile, net.net) : split ? splitSession(profile, connectedPads()) : undefined);
    g.bench = run; gameRef.current = g; startGfx.current = profile.gfx;
    const handle = window as unknown as { __podracer?: Game }; handle.__podracer = g; // debug / test handle
    g.start().catch(e => { console.error(e); setError(String(e?.message ?? e)); });
    const poll = run ? setInterval(() => setBenchAt(run.progress), 500) : undefined;
    return () => { clearInterval(poll); run?.dispose(); g.dispose(); gameRef.current = null; if (handle.__podracer === g) delete handle.__podracer; /* (4D: the handle kept the whole race in memory, some 440 MB, until the next one began) */ };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [runId]);

  useEffect(() => { const g = gameRef.current; if (g) g.views.forEach((v, i) => { v.minimap = mapEls.current[i] ?? null; }); });

  // 4CD (31.12.2026): the course stays loaded, only the race begins anew. Changed graphics, the test run and online races load it as before.
  const restart = () => {
    setShowGfx(false); setResults(null); setHuds([]); setPaused(false); setLoading({ p: 0, msg: 'Starte neu …' });
    const g = gameRef.current, load = () => setRunId(x => x + 1); if (!g || needRestart || bench || net) { load(); return; }
    void g.again().then(ok => { if (!ok && gameRef.current === g) load(); });
  };
  const theme = THEMES[track.theme];
  const h = hud;
  const km = normalizeKeys(profile.keys); const kl = (a: Action) => keysLabel(km[a]);
  const rear = loading && !split ? rearBindings(km, profile.pad) : '';

  return (
    <div className="relative w-full h-full bg-black overflow-hidden select-none">
      <div ref={ref} className="absolute inset-0" />

      {/* 2026-11-23 – intro flight: the camera flies over the track until „Rennen starten" (Game.beginRace; also Enter, gamepad A / Start) */}
      {h && h.intro && !loading && !results && !paused && (
        <div className="absolute inset-0 z-10" data-intro="1">
          <PadLegend />
          <Fit>
            <div className="mt-auto p-6 flex items-end justify-between gap-6">
              <div className="bg-black/60 border border-amber-500/25 clip-corner px-6 py-4 backdrop-blur-sm">
                <div className="font-display text-amber-400/80 tracking-[0.5em] text-xs mb-1">{theme.name.toUpperCase()} · {track.type === 'circuit' ? 'RUNDKURS' : 'SPRINT'}</div>
                <h2 className="font-display text-4xl text-amber-100 tracking-widest">{track.name}</h2>
                <div className="flex gap-8 mt-3 text-[11px] uppercase tracking-widest text-stone-400">
                  {[['Länge', h.trackKm.toFixed(2).replace('.', ',') + ' km'], ['Runden', h.sprint ? '– (Sprint)' : String(h.laps)], ['Wetter', h.env || '—'], ['Gegner', String(h.total - 1)]].map(([a, b]) => (
                    <div key={a}>{a}<div className="font-display text-base text-amber-200 normal-case tracking-wider">{b}</div></div>
                  ))}
                </div>
              </div>
              <div className="text-center">
                <Btn big autoFocus pad="default start" onClick={() => gameRef.current?.beginRace()}>▶ Rennen starten</Btn>
                <div className="mt-2 text-[11px] uppercase tracking-[0.25em] text-white" style={{ textShadow: '0 1px 3px #000, 0 0 6px #000' }}>Enter · Gamepad A</div>
              </div>
            </div>
          </Fit>
        </div>
      )}

      {!loading && !results && huds.map((hv, i) => hv && !hv.intro && rects[i] && <Hud key={i} h={hv} rect={rects[i]} showFps={profile.gfx.showFps && i === 0} mapRef={c => { mapEls.current[i] = c; const g = gameRef.current; if (g && g.views[i]) g.views[i].minimap = c; }} />)}
      {/* splitscreen: a thin line between the two views */}
      {!loading && split && rects.length > 1 && <div className="absolute bg-black pointer-events-none z-[5]" style={layout === 'side' ? { left: rects[1].x - 1, top: 0, width: 2, height: vp.h } : { left: 0, top: rects[1].y - 1, width: vp.w, height: 2 }} />}

      {bench && !loading && <BenchPanel progress={benchAt} seconds={bench.seconds} result={benchResult} onExit={onExit} onAgain={restart} />}

      {loading && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center">
          <Background dim={0.65} />
          <div className="relative z-10 text-center">
            <div className="font-display text-amber-400/80 tracking-[0.5em] text-xs mb-2">{theme.name.toUpperCase()} · {track.type === 'circuit' ? 'RUNDKURS' : 'SPRINT'}</div>
            <div className="font-display text-5xl text-amber-100 mb-8 tracking-widest">{track.name}</div>
            <div className="w-96 h-2 bg-white/10 overflow-hidden mx-auto"><div className="h-full origin-left bg-gradient-to-r from-amber-600 to-amber-300 transition-transform duration-300 ease-linear" style={{ transform: `scaleX(${loading.p})` }} /></div>
            <div className="mt-3 text-stone-300 text-sm tracking-widest">{loading.msg}</div>
            <div className="mt-10 text-stone-300 text-xs max-w-md mx-auto leading-relaxed">
              {rear && <p className="mb-2">Für den Rückblick <strong className="text-cyan-200">{rear}</strong> halten. Loslassen bringt dich zur gewählten Kamera zurück.</p>}
              {split && <p className="mb-2">Jeder Spieler kann mit seiner Rückblick-Taste unabhängig nach hinten sehen.</p>}
              Tipp: Boost erhitzt die Triebwerke. Lass rechtzeitig los, bevor sie Feuer fangen. {kl('airbrake')} = Luftbremse, mit Lenken ein Slide durch Haarnadeln. {kl('pitchUp')} anheben (weiter springen), {kl('pitchDown')} neigen (schneller landen), {kl('rollLeft')} / {kl('rollRight')} 90°-Rolle durch enge Lücken.
            </div>
            {error && <div className="mt-6 text-red-400 text-sm max-w-lg">Fehler: {error}<div className="mt-3"><Btn pad="default back" onClick={onExit}>Zurück</Btn></div></div>}
          </div>
        </div>
      )}

      {paused && !results && (
        <div className="absolute inset-0 z-30 bg-black/70 backdrop-blur-sm">
          <PadLegend />
          <Fit>
            {!showGfx ? (
              <div className="flex flex-col gap-3 w-72 text-center m-auto py-10">
                <div className="font-display text-4xl text-amber-200 tracking-[0.4em] mb-6">PAUSE</div>
                {gameRef.current?.pauseNote && <div className="text-sm text-amber-300 -mt-3 mb-2" data-pause-note>{gameRef.current.pauseNote}</div>}
                {net && <div className="text-sm text-amber-300 -mt-3 mb-2" data-pause-note>Online läuft das Rennen weiter – dein Pod rollt aus.</div>}
                <Btn big pad="default back start" onClick={() => gameRef.current?.setPaused(false)}>Weiter</Btn>
                <Btn big onClick={() => { gameRef.current?.cycleCamera(); }}>Kamera wechseln</Btn>
                <Btn big onClick={() => setShowGfx(true)}>Grafik-Einstellungen</Btn>
                {!net && <Btn big onClick={restart}>Neustart</Btn>}
                <Btn big onClick={onExit}>{net && !net.net.host ? 'Rennen verlassen' : 'Rennen beenden'}</Btn>
                {needRestart && <div className="text-[11px] text-amber-300 mt-2">Geänderte Grafik-Einstellungen wirken erst nach „Neustart".</div>}
              </div>
            ) : (
              <div className="flex-1 flex flex-col min-h-0 w-full p-6 max-w-[1720px] mx-auto">
                <div className="flex items-center justify-between mb-4 gap-4">
                  <h2 className="font-display text-2xl text-amber-200 tracking-[0.3em]">GRAFIK</h2>
                  <div className="text-[11px] text-stone-300 flex-1">Sofort wirksam: alle Effekte, Schatten, Kantenglättung, Textur-Filter, Volumetrie, Partikel, Sichtweite, LOD, Render-Skalierung, Sichtfeld, Lautstärke. Neustart nötig: Texturauflösung, Geometrie/Detaildichte, Tessellation, Sand-, Wasser- und Lavadynamik, Material-Optionen, Spiegelungen (SSR), Kaskaden-Schatten, Renderer.</div>
                  {needRestart && <Btn onClick={restart}>↻ Übernehmen &amp; neu starten</Btn>}
                  <Btn pad="back" onClick={() => setShowGfx(false)}>‹ Zurück</Btn>
                </div>
                <div className="grid grid-cols-3 gap-4 content-start"><GfxPanels profile={profile} update={update} /></div>
              </div>
            )}
          </Fit>
        </div>
      )}

      {results && (() => { const compact = results.length > 8; return (
        <div className="absolute inset-0 z-30 bg-black/70 backdrop-blur-md">
          <PadLegend />
          <Fit><div className="w-full max-w-3xl m-auto p-6">
            <div className="font-display text-amber-400/80 tracking-[0.5em] text-xs text-center">{track.name.toUpperCase()}</div>
            {/* 2026-12-12: from 9 rows on (8 Gegner solo; splitscreen up to 12) the list is compact – pod beside the name, thinner rows –
                so it fits 720 px without shrinking (before, 9 rows already needed 786 px) */}
            <div className={`font-display text-5xl text-center text-amber-200 tracking-[0.3em] ${compact ? 'mb-4' : 'mb-8'}`}>ERGEBNIS</div>
            <div className="bg-black/50 border border-amber-500/25 clip-corner">
              {results.map(r => (
                <div key={r.place} className={`flex items-center gap-4 px-5 ${compact ? 'py-1' : 'py-2.5'} border-b border-white/5 ${r.isPlayer ? 'bg-amber-400/15' : ''}`}>
                  <span className={`font-display w-10 ${compact ? 'text-xl' : 'text-2xl'} ${r.place === 1 ? 'text-amber-300' : r.place <= 3 ? 'text-stone-200' : 'text-stone-500'}`}>{r.place}</span>
                  <span className="w-3 h-3 rounded-full" style={{ background: r.color }} />
                  {compact
                    ? <span className="flex-1 min-w-0 truncate"><span className={`font-semibold ${r.isPlayer ? 'text-amber-200' : 'text-white'}`}>{r.name}</span><span className="ml-3 text-xs text-stone-400">{r.pod}</span></span>
                    : <span className="flex-1"><span className={`block font-semibold ${r.isPlayer ? 'text-amber-200' : 'text-white'}`}>{r.name}</span><span className="block text-xs text-stone-400">{r.pod}</span></span>}
                  {r.bestLap && <span className="text-xs text-stone-400 tabular-nums">Beste Runde {fmt(r.bestLap)}</span>}
                  <span className="font-display tabular-nums text-lg text-white w-32 text-right">{r.out ? <span className="text-sm text-stone-400 uppercase tracking-wider">ausgestiegen</span> : fmt(r.time)}</span>
                </div>
              ))}
            </div>
            <div className={`flex gap-3 justify-center ${compact ? 'mt-4' : 'mt-8'}`}>
              {net ? <Btn big pad="default" onClick={onExit}>Zur Lobby</Btn> : <>
              <Btn big pad="default" onClick={restart}>Nochmal</Btn>
              <Btn big onClick={onExit}>Hauptmenü</Btn></>}
            </div>
          </div></Fit>
        </div>
      ); })()}
    </div>
  );
}

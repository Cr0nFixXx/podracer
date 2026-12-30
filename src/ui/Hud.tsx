// The race HUD of one view (2026-12-12: moved out of RaceView – splitscreen shows one per view). Reference size 1280 × 720, scaled to
// the view's rectangle (`ui.md` → HUD). New fields: `HudState` + `Game.hud()` + here.
import { fmt, type HudState } from '../game/Game';
import type { ViewRect } from '../game/session';
import { BOOST_RECOVERY } from '../game/failure';

interface Props { h: HudState; rect: ViewRect; showFps: boolean; mapRef: (c: HTMLCanvasElement | null) => void }

export function Hud({ h, rect, showFps, mapRef }: Props) {
  const hs = Math.max(0.45, Math.min(1.6, Math.min(rect.w / 1280, rect.h / 720)));
  const weaker = Math.min(h.hpL, h.hpR);
  const repair = Math.min(1, weaker / BOOST_RECOVERY);
  return (
    <div className="absolute overflow-hidden pointer-events-none" data-hud-view={h.who || 'solo'} style={{ left: rect.x, top: rect.y, width: rect.w, height: rect.h }}>
    <div className="absolute left-0 top-0 text-white" style={{ fontFamily: 'Orbitron, sans-serif', width: rect.w / hs, height: rect.h / hs, transform: `scale(${hs})`, transformOrigin: 'top left' }}>
      {/* ===== top status bar (original style) ===== */}
      <div className="absolute top-0 inset-x-0 h-16">
        <div className="absolute inset-x-0 top-0 h-9" style={{ background: 'linear-gradient(180deg,#1d6ea8 0%,#0c3d66 60%,rgba(8,30,52,0.0) 100%)' }} />
        <svg className="absolute inset-x-0 top-0 w-full h-16" viewBox="0 0 1440 64" preserveAspectRatio="none">
          <path d="M0 30 L470 30 L520 52 L920 52 L970 30 L1440 30" fill="none" stroke="#9fd8ff" strokeWidth="2" opacity="0.85" />
          <path d="M0 34 L468 34 L518 56 L922 56 L972 34 L1440 34" fill="none" stroke="#9fd8ff" strokeWidth="1" opacity="0.4" />
        </svg>
        <div className="absolute top-1 left-6 text-center leading-none">
          <div className="text-3xl font-black italic tracking-wider" style={{ textShadow: '0 2px 0 #06243f' }}>{h.sprint ? '—' : `${h.lap}/${h.laps}`}</div>
          <div className="text-[11px] tracking-[0.4em] text-sky-100/80">{h.sprint ? 'SPRINT' : 'LAP'}</div>
        </div>
        <div className="absolute top-1 left-1/2 -translate-x-1/2 text-center leading-none">
          <div className="text-3xl font-black italic tracking-widest tabular-nums" style={{ textShadow: '0 2px 0 #06243f' }}>{fmt(h.time).replace(/^0:/, '0:')}</div>
          {h.rearView ? (
            <div data-rear-view className="flex justify-center items-center gap-2 text-[11px] font-bold tracking-[0.28em] text-amber-200 uppercase" style={{ textShadow: '0 1px 3px #000' }}>
              <span className="h-px w-4 bg-amber-200/80" />{h.camName}<span className="h-px w-4 bg-amber-200/80" />
            </div>
          ) : <div className="text-[11px] tracking-[0.45em] text-sky-100/80">TIME</div>}
        </div>
        <div className="absolute top-1 right-6 text-center leading-none">
          <div className="text-3xl font-black italic tracking-wider" style={{ textShadow: '0 2px 0 #06243f' }}>{h.place}/{h.total}</div>
          <div className="text-[11px] tracking-[0.4em] text-sky-100/80">POS</div>
        </div>
      </div>

      {/* ===== track map (top right) ===== */}
      <div className="absolute top-20 right-4 w-44 h-36 bg-black/35 border border-sky-200/30">
        <canvas ref={mapRef} width={176} height={144} className="w-full h-full" />
      </div>

      {h.env && <div className="absolute top-[14.4rem] right-4 w-44 text-right text-[10px] tracking-[0.2em] text-sky-100/75 uppercase" style={{ textShadow: '0 1px 2px #000' }}>{h.env}</div>}
      {/* Session 20: ground under the pod + what it does (amber when it changes the handling) */}
      {h.surface && <div className="absolute top-[15.5rem] right-4 w-56 text-right text-[10px] tracking-[0.2em] uppercase" style={{ textShadow: '0 1px 2px #000' }}><span className="text-sky-100/75">{h.surface}</span>{h.surfaceFx && <span className="text-amber-300"> · {h.surfaceFx}</span>}</div>}

      {/* 2026-11-25: the Gegner the player just hit, and what is left of its weaker engine */}
      {h.ram && <div data-hud-ram className="absolute top-[16.6rem] right-4 w-96 text-right whitespace-nowrap text-[10px] tracking-[0.2em] uppercase" style={{ textShadow: '0 1px 2px #000' }}><span className="text-red-300">{h.ram.hp > 0 ? 'Treffer' : 'Zerstört'}</span><span className="text-sky-100/75"> · {h.ram.name}</span>{h.ram.hp > 0 && <span className={h.ram.hp < 40 ? 'text-red-300' : 'text-amber-300'}> · {h.ram.hp} %</span>}</div>}

      {/* ===== engine damage (bottom left, original style) ===== */}
      <div className="absolute bottom-6 left-5 flex gap-3">
        {[{ v: h.hpL, lamps: h.partsL }, { v: h.hpR, lamps: h.partsR }].map((e, i) => (
          <div key={i} className="w-16 h-24 rounded-md border-2 border-cyan-300/70 bg-black/30 relative overflow-hidden">
            <div className="absolute inset-x-0 bottom-0" style={{ height: `${e.v}%`, background: e.v > 60 ? 'linear-gradient(#d9ff6a,#7fbf2a)' : e.v > 30 ? 'linear-gradient(#ffe27a,#d9a13a)' : 'linear-gradient(#ffb0a0,#d94a3a)' }} />
            <div className="absolute inset-0 flex flex-col justify-between py-1 items-center">
              {/* Bruchteil lamps, rows 50 / 35 / 20 %: attached = plain cell, lost = red cell with a cross */}
              {e.lamps.map((s, r) => (
                <div key={r} data-lamp={s} className={`w-10 h-5 rounded-sm flex items-center justify-center text-[11px] leading-none font-black ${s === 2 ? 'border-2 border-red-400 bg-red-950/90 text-red-300' : s === 1 ? 'border border-black/40' : 'border border-black/15'}`}>{s === 2 ? '✕' : ''}</div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* ===== flight attitude (roll / lift-dive / slide charge) ===== */}
      <div className="absolute bottom-6 left-44 w-28">
        <svg viewBox="0 0 112 96" className="w-full">
          <circle cx="56" cy="44" r="35" fill="rgba(0,0,0,0.32)" stroke="rgba(125,211,252,0.6)" strokeWidth="2" />
          <line x1="20" y1="44" x2="92" y2="44" stroke="rgba(255,255,255,0.22)" strokeWidth="1" />
          <line x1="56" y1="12" x2="56" y2="18" stroke="rgba(255,255,255,0.4)" strokeWidth="2" />
          <g transform={`rotate(${h.roll * 90} 56 44) translate(0 ${-h.pitch * 11})`}>
            <line x1="32" y1="44" x2="80" y2="44" stroke={Math.abs(h.roll) > 0.5 ? '#fbbf24' : '#67e8f9'} strokeWidth="3" strokeLinecap="round" />
            <circle cx="33" cy="44" r="6" fill="#0c4a6e" stroke="#7dd3fc" strokeWidth="2" />
            <circle cx="79" cy="44" r="6" fill="#0c4a6e" stroke="#7dd3fc" strokeWidth="2" />
            <circle cx="56" cy="49" r="4" fill="#fff" />
          </g>
          {h.pitch > 0.15 && <path d="M56 2 l-7 9 h14 z" fill="#86efac" />}
          {h.pitch < -0.15 && <path d="M56 86 l-7 -9 h14 z" fill="#fca5a5" />}
          <rect x="16" y="89" width="80" height="5" rx="2" fill="rgba(0,0,0,0.45)" />
          <rect x="16" y="89" width={80 * h.slideCharge} height="5" rx="2" fill={h.slideCharge >= 0.28 ? '#fbbf24' : '#7dd3fc'} />
        </svg>
        <div className="text-center text-[9px] tracking-[0.3em] text-white/75 mt-0.5">{h.sliding ? 'SLIDE' : Math.abs(h.roll) > 0.5 ? 'ROLLE' : h.pitch > 0.15 ? (h.airborne ? 'GLEITEN' : 'ANHEBEN') : h.pitch < -0.15 ? (h.airborne ? 'ABTAUCHEN' : 'NEIGEN') : 'FLUGLAGE'}</div>
      </div>

      {/* ===== speed + boost gauge (bottom right) ===== */}
      <div className="absolute bottom-6 right-40 w-64 h-44">
        <svg viewBox="0 0 240 175" className="w-full h-full">
          <defs>
            <linearGradient id="arc" x1="0" x2="1"><stop offset="0" stopColor="#7d5bd6" /><stop offset="0.55" stopColor="#4aa8e8" /><stop offset="1" stopColor="#ff6a8a" /></linearGradient>
          </defs>
          <path d="M34 96 a 86 86 0 1 1 172 0" fill="none" stroke="rgba(0,0,0,0.45)" strokeWidth="16" strokeLinecap="round" />
          <path d="M34 96 a 86 86 0 1 1 172 0" fill="none" stroke="url(#arc)" strokeWidth="14" strokeLinecap="round"
            strokeDasharray={`${Math.min(1, h.speed / 900) * 220} 400`} />
          {h.boosting && <path d="M34 96 a 86 86 0 1 1 172 0" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity="0.8" strokeDasharray="220 400" />}
          <circle cx="196" cy="30" r="10" fill={h.boostFault || h.overheat ? '#ff4040' : h.boosting ? '#39e07a' : '#14661f'} stroke="#9affb0" strokeWidth="2" />
        </svg>
        <div className="absolute left-[92px] top-[78px] w-[84px] text-center rounded-full border-2 border-sky-300/80 bg-sky-950/60 py-0.5">
          <span className="text-3xl font-black italic text-cyan-300 tabular-nums">{h.speed}</span>
        </div>
        {/* When pressure is locked out, show the limiting motor rather than the unrelated heat percentage. */}
        {h.boostFault ? <div data-boost-fault className="absolute left-3 right-3 bottom-0 text-[10px] font-bold tracking-widest text-amber-200">
          <div className="flex justify-between whitespace-nowrap mb-0.5">
            <span>BOOST DEFEKT</span><span className="tabular-nums">{Math.floor(weaker)} / {BOOST_RECOVERY}%</span>
          </div>
          <div role="progressbar" aria-label="Boost-Reparatur" aria-valuemin={0} aria-valuemax={BOOST_RECOVERY}
            aria-valuenow={Math.min(BOOST_RECOVERY, Math.floor(weaker))} className="h-3 p-px border border-amber-300/70 bg-black/60">
            <div className="h-full bg-linear-to-r from-orange-600 to-amber-300" style={{ width: `${100 * repair}%` }} />
          </div>
          <div className="flex justify-between text-[8px] tracking-[0.16em]">
            <span>{h.repairing ? 'REPARATUR LÄUFT' : `REPARIEREN BIS ${BOOST_RECOVERY}%`}</span>
            <span>{h.hpL < BOOST_RECOVERY && h.hpR < BOOST_RECOVERY ? 'BEIDE' : h.hpL < h.hpR ? 'LINKS' : 'RECHTS'}</span>
          </div>
        </div> : <div className="absolute left-3 right-3 bottom-0">
          <div className="flex justify-between whitespace-nowrap text-[9px] tracking-[0.25em] mb-0.5">
            <span className={h.overheat ? 'text-red-400 animate-pulse' : h.boosting ? 'text-cyan-200' : 'text-white/70'}>{h.overheat ? 'ÜBERHITZT' : h.overdrive > 0 && h.heat >= 0.99 ? `ÜBERZOGEN · NOCH ${(3 - h.overdrive * 3).toFixed(1)} s` : h.boosting ? 'BOOST' : 'BOOST-HITZE'}</span>
            <span className="text-white/70 tabular-nums">{Math.round(Math.min(1, h.heat) * 100)}%</span>
          </div>
          <div className="relative h-3 bg-black/55 border border-sky-300/50 rounded-sm overflow-hidden">
            <div className="absolute inset-y-0 right-0" style={{ left: '80%', background: 'repeating-linear-gradient(135deg, rgba(248,113,113,0.6) 0 4px, rgba(0,0,0,0) 4px 8px)' }} />
            <div className="absolute inset-y-0 left-0" style={{ width: `${Math.min(1, h.heat) * 100}%`, background: h.overheat ? '#ef4444' : h.heat > 0.8 ? 'linear-gradient(90deg,#38bdf8,#fbbf24 65%,#ef4444)' : h.heat > 0.5 ? 'linear-gradient(90deg,#38bdf8,#fbbf24)' : '#38bdf8' }} />
            {h.overheat && <div className="absolute inset-y-0 w-0.5 bg-white" style={{ left: '55%' }} />}
            {h.overdrive > 0 && !h.overheat && <div className="absolute inset-x-0 bottom-0 h-1 bg-black/70"><div className="h-full bg-white" style={{ width: `${(1 - h.overdrive) * 100}%` }} /></div>}
          </div>
          <div className="relative h-3 text-[8px] tracking-[0.2em]">
            {h.overheat && <span className="absolute -translate-x-1/2 text-white" style={{ left: '55%' }}>BEREIT</span>}
            {/* 2026-11-22: climate and weather change how fast the engines heat up – shown when it is off by 3 % or more.
                2026-11-23: it stands HERE, under the bar. In the line above it did not fit (label + this + percentage are wider than
                the 230 px of the gauge): "BOOST-HITZE" and "−21 %" broke into two lines each. While overheated BEREIT owns this row. */}
            {!h.boostFault && !h.overheat && Math.abs(h.heatEnv - 1) >= 0.03 && <span className={`absolute left-0 whitespace-nowrap ${h.heatEnv < 1 ? 'text-cyan-300' : 'text-orange-300'}`} title="Klima und Wetter">{h.heatEnv < 1 ? 'KÜHLE LUFT' : 'HEISSE LUFT'} {h.heatEnv < 1 ? '−' : '+'}{Math.round(Math.abs(h.heatEnv - 1) * 100)} %</span>}
            <span className="absolute right-0 text-red-300">MAX</span>
          </div>
        </div>}

      </div>

      {/* splitscreen: whose view this is */}
      {h.who && <div className="absolute top-[4.1rem] left-1/2 -translate-x-1/2 text-[11px] font-black tracking-[0.45em] uppercase" style={{ color: h.whoColor, textShadow: '0 1px 2px #000' }}>{h.who}</div>}
      {/* ===== messages ===== */}
      {h.sprint && <div className="absolute top-20 left-6 text-sm tracking-[0.3em]">{Math.round(h.progress * 100)}%</div>}
      {h.countdown > 0 && h.countdown <= 3.2 && (
        <div className="absolute inset-0 flex items-center justify-center"><div className="text-[176px] font-black italic text-amber-300" style={{ textShadow: '0 0 32px rgba(251,191,36,0.75), 0 4px 0 #3b1806' }}>{Math.ceil(h.countdown)}</div></div>
      )}
      {h.message && <div className="absolute top-[26%] w-full text-center text-5xl font-black italic tracking-[0.15em] text-amber-200" style={{ textShadow: '0 0 20px rgba(251,191,36,0.68), 0 3px 0 #3b1806' }}>{h.message}</div>}
      {h.wrongWay && <div className="absolute top-[40%] w-full text-center text-3xl font-black text-red-500 animate-pulse tracking-[0.3em]">⚠ FALSCHE RICHTUNG</div>}
      {h.zeroG && !h.wrongWay && <div className="absolute top-[18%] w-full text-center text-2xl font-black text-cyan-300 animate-pulse tracking-[0.4em]">⚠ SCHWERELOSIGKEIT</div>}
      {h.overheat && <div className="absolute top-[46%] w-full text-center text-xl font-black text-orange-400 animate-pulse tracking-[0.25em]">ÜBERHITZT</div>}
      <div className="absolute bottom-2 right-6 text-[10px] tracking-[0.25em] text-white/60">{showFps ? `${h.fps} FPS · tiefstes ${h.fpsLow} · ${h.backend}` : ''}</div>
    </div>
    </div>
  );
}

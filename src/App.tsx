import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import { OnlineLobby } from './net/lobby';
import { OnlineScreen } from './ui/Online';
import { loadProfile, saveProfile, type Profile } from './game/settings';
import { Garage, MainMenu, RaceSetup, SettingsScreen } from './ui/screens';
import RaceView from './ui/RaceView';
import { PadLegend, usePadNav } from './ui/usePadNav';
import { BENCH_SECONDS } from './game/bench';
import { TRACKS } from './game/data';
import { useMenuAudio } from './ui/useMenuAudio';

/** `?bench=<track>`, optionally `&secs=20`: the test run starts at once (bench.ts) */
function benchFromUrl() {
  const q = new URLSearchParams(location.search), id = q.get('bench'), secs = Number(q.get('secs'));
  return id && TRACKS.some(t => t.id === id) ? { track: id, seconds: secs > 0 && secs <= 600 ? secs : BENCH_SECONDS } : null;
}

type Screen = 'menu' | 'setup' | 'garage' | 'settings' | 'race' | 'online';

export default function App() {
  const [profile, setProfile] = useState<Profile>(() => loadProfile());
  const [bench, setBench] = useState(benchFromUrl);
  const [screen, setScreen] = useState<Screen>(bench ? 'race' : 'menu');
  // splitscreen (2026-12-12): the main menu picks the mode; setup and race read it, the hangar and the settings ignore it
  const [split, setSplit] = useState(false);
  // online (2026-12-12, ADR 0004): one lobby for as long as the player is online – it keeps the connection across the screens
  const lobbyRef = useRef<OnlineLobby | null>(null); const lobby = (lobbyRef.current ??= new OnlineLobby());
  const [, redraw] = useReducer((x: number) => x + 1, 0);
  useEffect(() => lobby.subscribe(redraw), [lobby]);
  const [online, setOnline] = useState(false);
  useEffect(() => { saveProfile(profile); }, [profile]);
  const update = useCallback((fn: (p: Profile) => Profile) => setProfile(fn), []);
  const go = (s: string) => {
    if (s === 'bench') { setSplit(false); setOnline(false); setBench({ track: profile.race.trackId, seconds: BENCH_SECONDS }); setScreen('race'); }
    else if (s === 'solo' || s === 'split') { setSplit(s === 'split'); setOnline(false); setScreen('setup'); }
    else if (s === 'online') { setSplit(false); setOnline(true); setScreen('online'); }
    else if (s === 'menu' && online && lobby.inRoom) setScreen('online'); // (in a room the hangar and the settings lead back to the lobby)
    else { if (s === 'menu') setOnline(false); setScreen(s as Screen); }
  };
  // the others see the own racer, paint and name; the host's race settings go to the guests
  useEffect(() => { if (lobby.inRoom) lobby.setMine(profile); }, [lobby, lobby.v, profile]);
  useEffect(() => { if (lobby.inRoom && lobby.host) lobby.setCfg(profile.race); }, [lobby, lobby.v, profile.race]);
  // the host's start takes every machine of the room to the race; a race ended by the host takes them back to the lobby
  useEffect(() => {
    if (!online) return;
    if (lobby.race && screen !== 'race') setScreen('race');
    else if (!lobby.race && screen === 'race') setScreen('online');
    else if (!lobby.inRoom && screen !== 'online' && screen !== 'garage' && screen !== 'settings') setScreen('online');
  }, [online, lobby.v, lobby.race, lobby.inRoom, screen, lobby]);
  usePadNav(); // the gamepad also works in the menus: D-pad / stick move the focus, A presses, B goes back (ui/usePadNav.tsx)
  useMenuAudio(screen === 'race' ? 0 : profile.volume);

  return (
    <div className="w-screen h-screen overflow-hidden bg-black text-white">
      {screen === 'menu' && <MainMenu profile={profile} go={go} update={update} />}
      {screen === 'setup' && <RaceSetup profile={profile} update={update} go={go} split={split} start={() => setScreen('race')} />}
      {screen === 'online' && (lobby.inRoom && lobby.host
        ? <RaceSetup profile={profile} update={update} go={go} online={lobby} start={() => {}} />
        : <OnlineScreen lobby={lobby} profile={profile} update={update} go={go} />)}
      {screen === 'garage' && <Garage profile={profile} update={update} go={go} />}
      {screen === 'settings' && <SettingsScreen profile={profile} update={update} go={go} />}
      {screen !== 'race' && <PadLegend />}
      {screen === 'race' && (
        <RaceView
          profile={profile}
          update={update}
          split={split}
          online={online && lobby.race ? lobby : null}
          bench={bench}
          onExit={() => { if (bench) { setBench(null); setScreen('settings'); } else if (online) { lobby.endRace(); setScreen('online'); } else setScreen('setup'); }}
          onBest={(id, t) => setProfile(p => (!p.best[id] || t < p.best[id] ? { ...p, best: { ...p.best, [id]: t } } : p))}
        />
      )}
    </div>
  );
}

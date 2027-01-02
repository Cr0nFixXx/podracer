#!/usr/bin/env python3
# Mutationen fuer 3D-3-1 (laeuft auf dem CPU-Rechner in /root/podracer). Jede Mutation: Datei aendern, Test laufen lassen, MUSS scheitern, Datei zurueck.
# Vorlage: 3D-2b-3-5e/mut5e1.py. Aufruf: python3 /root/mut3d31.py  (ONLYM=M05 fuer eine einzelne).
import subprocess, sys, os
ROOT='/root/podracer'; P=ROOT+'/src/game/podHaze.ts'
MUT=[
 ('M01 slots 10 -> 8','slots: 10,','slots: 8,'),
 ('M02 radius 0,72 -> 0,7','radius: 0.72,','radius: 0.7,'),
 ('M03 radiusBoost 0,22 -> 0,2','radiusBoost: 0.22,','radiusBoost: 0.2,'),
 ('M04 lenBase 2,8 -> 3','lenBase: 2.8,','lenBase: 3,'),
 ('M05 lenBoost 1,86 -> 2','lenBoost: 1.86,','lenBoost: 2,'),
 ('M06 lenThrottle 1 -> 0,9','lenThrottle: 1,','lenThrottle: 0.9,'),
 ('M07 gainBase 0,22 -> 0,2','gainBase: 0.22,','gainBase: 0.2,'),
 ('M08 gainThrottle 0,56 -> 0,5','gainThrottle: 0.56,','gainThrottle: 0.5,'),
 ('M09 gainBoost 0,51 -> 0,5','gainBoost: 0.51,','gainBoost: 0.5,'),
 ('M10 gainHeat 0,23 -> 0,2','gainHeat: 0.23,','gainHeat: 0.2,'),
 ('M11 gainCap 1,21 -> 1,3','gainCap: 1.21,','gainCap: 1.3,'),
 ('M12 speedK 0,14 -> 0,1','speedK: 0.14,','speedK: 0.1,'),
 ('M13 speedRef 125 -> 100','speedRef: 125,','speedRef: 100,'),
 ('M14 fadeFrom 0,57 -> 0,5','fadeFrom: 0.57,','fadeFrom: 0.5,'),
 ('M15 reachRival 82 -> 80','reachRival: 82,','reachRival: 80,'),
 ('M16 scaleRival2 0,85 -> 0,8','scaleRival2: 0.85,','scaleRival2: 0.8,'),
 ('M17 widen 0,32 -> 0,3','widen: 0.32,','widen: 0.3,'),
 ('M18 fadeEnd 0,53 -> 0,5','fadeEnd: 0.53,','fadeEnd: 0.5,'),
 ('M19 edgeFrom 0,04 -> 0,05','edgeFrom: 0.04,','edgeFrom: 0.05,'),
 ('M20 edgeTo 2,55 -> 2,5','edgeTo: 2.55,','edgeTo: 2.5,'),
 ('M21 gate 0,5 -> 0,6','gate: 0.5,','gate: 0.6,'),
 ('M22 maxSum 1,18 -> 1,2','maxSum: 1.18,','maxSum: 1.2,'),
 ('M23 Tabelle nicht gefroren','export const HAZE = Object.freeze({','export const HAZE = ({'),
 ('M24 hazeLen ohne Last','HAZE.lenThrottle * clamp(throttle, 0, 1.35)) * clamp(load, 0, 1);','HAZE.lenThrottle * clamp(throttle, 0, 1.35));'),
 ('M25 hazeGain ohne Fahrtdaempfung','drive * (1 - HAZE.speedK * Math.min(1, clamp(speed, 0, 1e9) / HAZE.speedRef)) * clamp(scale, 0, 2);','drive * clamp(scale, 0, 2);'),
 ('M26 hazeGain ohne scale','HAZE.speedRef)) * clamp(scale, 0, 2);','HAZE.speedRef));'),
 ('M27 hazeGain Schub ohne Klemme','HAZE.gainThrottle * clamp(throttle, 0, 1.35)','HAZE.gainThrottle * fin(throttle)'),
 ('M28 hazeFade Reichweite Unendlich nicht 0','if (!(reach > 0) || reach === Infinity) return 0;','if (!(reach > 0)) return 0;'),
 ('M29 hazeSlotWeight ohne Kappe','return Math.min(HAZE.gainCap, fin(gain) * clamp(load, 0, 1)) * clamp(fade, 0, 1);','return fin(gain) * clamp(load, 0, 1) * clamp(fade, 0, 1);'),
 ('M30 hazeSlotWeight ohne Entfernung','return Math.min(HAZE.gainCap, fin(gain) * clamp(load, 0, 1)) * clamp(fade, 0, 1);','return Math.min(HAZE.gainCap, fin(gain) * clamp(load, 0, 1));'),
 ('M31 hazeSlotWeight ohne Last','return Math.min(HAZE.gainCap, fin(gain) * clamp(load, 0, 1)) * clamp(fade, 0, 1);','return Math.min(HAZE.gainCap, fin(gain)) * clamp(fade, 0, 1);'),
 ('M32 hazeProfile umgekehrt','return 1 - smooth(HAZE.edgeFrom, HAZE.edgeTo, Math.max(0, fin(q2)));','return smooth(HAZE.edgeFrom, HAZE.edgeTo, Math.max(0, fin(q2)));'),
 ('M33 hazeGate NaN gilt nicht als Himmel','if (sceneT !== sceneT || sceneT === Infinity) return 1;','if (sceneT === Infinity) return 1;'),
 ('M34 hazeGate minus Unendlich ohne Fall','if (sceneT === -Infinity) return 0;',''),
 ('M35 hazeGate harte Kante umgekehrt','return fin(t) < sceneT ? 1 : 0;','return fin(t) < sceneT ? 0 : 1;'),
 ('M36 hazeGate Band umgekehrt','return 1 - smooth(sceneT - g, sceneT + g, fin(t));','return smooth(sceneT - g, sceneT + g, fin(t));'),
 ('M37 hazeGate Band unabhaengig vom Radius','const g = HAZE.gate * Math.max(0, fin(radius));','const g = HAZE.gate;'),
 ('M38 hazeAt parallele Strahlen ohne Rueckfall','let z = den > 1e-9 ? (e - b * d) / den : e;','let z = (e - b * d) / den;'),
 ('M39 hazeAt erste Klemmung nur nach unten','z = Math.min(Math.max(z, 0), len);\n  const t','z = Math.max(z, 0);\n  const t'),
 ('M40 hazeAt t nicht ab 0 geklemmt','const t = Math.max(0, b * z - d);','const t = b * z - d;'),
 ('M41 hazeAt zweite Klemmung fehlt','z = Math.min(Math.max(e + b * t, 0), len);','z = e + b * t;'),
 ('M42 hazeAt u falsch normiert','const u = z / len, q =','const u = z / (len + 1), q ='),
 ('M43 hazeAt ohne Verbreiterung','Math.sqrt(rx * rx + ry * ry + rz * rz) * (1 - HAZE.widen * u) / radius;','Math.sqrt(rx * rx + ry * ry + rz * rz) / radius;'),
 ('M44 hazeAt ohne Profil','const v = w * hazeProfile(q * q) * (1 - HAZE.fadeEnd * u) * hazeGate(sceneT, t, radius);','const v = w * (1 - HAZE.fadeEnd * u) * hazeGate(sceneT, t, radius);'),
 ('M45 hazeAt ohne Abfall zum Ende','const v = w * hazeProfile(q * q) * (1 - HAZE.fadeEnd * u) * hazeGate(sceneT, t, radius);','const v = w * hazeProfile(q * q) * hazeGate(sceneT, t, radius);'),
 ('M46 hazeAt ohne Tiefentor','const v = w * hazeProfile(q * q) * (1 - HAZE.fadeEnd * u) * hazeGate(sceneT, t, radius);','const v = w * hazeProfile(q * q) * (1 - HAZE.fadeEnd * u);'),
 ('M47 hazeAt ohne Gewicht','const v = w * hazeProfile(q * q) * (1 - HAZE.fadeEnd * u) * hazeGate(sceneT, t, radius);','const v = hazeProfile(q * q) * (1 - HAZE.fadeEnd * u) * hazeGate(sceneT, t, radius);'),
 ('M48 hazeAt NaN nicht abgefangen','return v > 0 ? v : 0;','return v;'),
 ('M49 hazeAt Austritt ignoriert','const wx = cx - s.ox, wy = cy - s.oy, wz = cz - s.oz;','const wx = cx, wy = cy, wz = cz;'),
 ('M50 hazeAt Strahlpunkt ohne Austritt','(s.ox + s.ax * z)','(s.ax * z)'),
 ('M51 hazeAt b ohne ay','const b = dx * s.ax + dy * s.ay + dz * s.az,','const b = dx * s.ax + dz * s.az,'),
 ('M52 hazeAt e ohne ay','e = s.ax * wx + s.ay * wy + s.az * wz;','e = s.ax * wx + s.az * wz;'),
 ('M53 hazeSum ohne Kappe','return Math.min(sum, HAZE.maxSum) * Math.max(0, fin(strength));','return sum * Math.max(0, fin(strength));'),
 ('M54 hazeSum ohne Staerke','return Math.min(sum, HAZE.maxSum) * Math.max(0, fin(strength));','return Math.min(sum, HAZE.maxSum);'),
 ('M55 hazeSum negative Staerke','return Math.min(sum, HAZE.maxSum) * Math.max(0, fin(strength));','return Math.min(sum, HAZE.maxSum) * fin(strength);'),
 ('M56 hazeSum ohne Feldgrenze','i < n && i < slots.length;','i < n;'),
 ('M57 HazeSlots ohne Reset','{ this.stamp = stamp; this.n = 0; }','{ this.stamp = stamp; }'),
 ('M58 HazeSlots nimmt NaN und negative Abstaende','if (!(dist >= 0) || dist === Infinity) return null;','if (dist === Infinity) return null;'),
 ('M59 HazeSlots verdraengt den naechsten','this.slots[i].dist > this.slots[far].dist','this.slots[i].dist < this.slots[far].dist'),
 ('M60 HazeSlots nimmt gleich fernen','if (dist >= this.slots[far].dist) return null;','if (dist > this.slots[far].dist) return null;'),
 ('M61 HazeSlots nimmt fernere','if (dist >= this.slots[far].dist) return null;','if (dist <= this.slots[far].dist) return null;'),
 ('M62 newHazeSlot Achse +z','ax: 0, ay: 0, az: -1, len: 0,','ax: 0, ay: 0, az: 1, len: 0,'),
]
def run():
    r=subprocess.run('ONLY="pods: 3D-3-1" npm run check:unit',shell=True,cwd=ROOT,capture_output=True,text=True,timeout=300)
    return r.returncode,(r.stdout+r.stderr)
bak=open(P,encoding='utf-8').read(); res=[]
try:
    code,out=run(); print('Basis (ohne Mutation): exit',code,'|',out.strip().splitlines()[-1][:90]); sys.stdout.flush()
    if code!=0: sys.exit('Basis ist nicht gruen')
    for name,a,b in MUT:
        if os.environ.get('ONLYM') and not name.startswith(os.environ['ONLYM']): continue
        if bak.count(a)!=1: print('FEHLER Anker',name,bak.count(a)); res.append((name,'ANKER')); continue
        open(P,'w',encoding='utf-8').write(bak.replace(a,b))
        try: code,out=run()
        finally: open(P,'w',encoding='utf-8').write(bak)
        last=[l for l in out.strip().splitlines() if l.strip()][-1][:110] if out.strip() else ''
        st='ERKANNT' if code!=0 else 'UEBERLEBT'
        print(f'{st:9} {name} | {last}'); sys.stdout.flush(); res.append((name,st))
finally:
    open(P,'w',encoding='utf-8').write(bak)
bad=[n for n,s in res if s!='ERKANNT']
print(f'\nMutationen: {sum(1 for _,s in res if s=="ERKANNT")} von {len(res)} erkannt; nicht erkannt: {bad}')

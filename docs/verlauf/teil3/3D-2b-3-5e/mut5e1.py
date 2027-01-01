#!/usr/bin/env python3
# Mutationen fuer 3D-2b-3-5e-1 (laeuft auf dem CPU-Rechner in /root/podracer). Jede Mutation: Datei aendern, Test laufen lassen, MUSS scheitern, Datei zurueck.
import subprocess, sys, shutil, os
ROOT='/root/podracer'; F={'jet':ROOT+'/src/game/podJet.ts','ex':ROOT+'/src/game/render/exhaust.ts'}
MUT=[
 ('M01 Fenster unten 0,15 -> 0,05','jet','from: 0.15','from: 0.05'),
 ('M02 Fenster oben 0,85 -> 0,95','jet','to: 0.85','to: 0.95'),
 ('M03 over 0,5 -> 0,6','jet','over: 0.5','over: 0.6'),
 ('M04 Kappe 26 -> 30','jet','cap: 26','cap: 30'),
 ('M05 q 12 -> 6','jet','q: 12','q: 6'),
 ('M06 inFrom 0,5 -> 0,3','jet','inFrom: 0.5','inFrom: 0.3'),
 ('M07 inTo 1,1 -> 1,3','jet','inTo: 1.1','inTo: 1.3'),
 ('M08 outFrom 0,7 -> 0,5','jet','outFrom: 0.7','outFrom: 0.5'),
 ('M09 emit 6,5 -> 5','jet','emit: 6.5','emit: 5'),
 ('M10 lanceGain = lk*lk','jet','out.lanceGain = lk;','out.lanceGain = lk * lk;'),
 ('M11 lanceLen ohne Tor (lk > 0)','jet','out.lanceLen = lk > 0 ? Math.min(out.length * (1 + JET_LANCE.over * lk), JET_LANCE.cap) : 0;','out.lanceLen = Math.min(out.length * (1 + JET_LANCE.over * lk), JET_LANCE.cap);'),
 ('M12 Lanze verlaengert die Fahne (length)','jet','out.lanceGain = lk;','out.lanceGain = lk; out.length *= 1 + 0.01 * lk;'),
 ('M13 jetDamaged kuerzt lanceLen nicht','jet','sp.lanceLen *= k; sp.lanceGain *= g;','sp.lanceGain *= g;'),
 ('M14 jetDamaged dimmt mit Laengenanteil','jet','sp.lanceLen *= k; sp.lanceGain *= g;','sp.lanceLen *= k; sp.lanceGain *= k;'),
 ('M15 jetDamaged dimmt die Lanze nicht','jet','sp.lanceLen *= k; sp.lanceGain *= g;','sp.lanceLen *= k;'),
 ('M16 jetLance ohne Querabfall','jet','return Math.exp(-JET_LANCE.q * q * q) * grow * fade;','return grow * fade;'),
 ('M17 jetLance ohne Anwachsen','jet','return Math.exp(-JET_LANCE.q * q * q) * grow * fade;','return Math.exp(-JET_LANCE.q * q * q) * fade;'),
 ('M18 jetLance ohne Ausblenden','jet','return Math.exp(-JET_LANCE.q * q * q) * grow * fade;','return Math.exp(-JET_LANCE.q * q * q) * grow;'),
 ('M19 jetLance nicht 0 ohne Lanze','jet','if (!(sp.lanceLen > 0) || !(sp.r0 > 0)) return 0;','if (!(sp.r0 > 0)) return 0;'),
 ('M20 jetLance ohne r0-Schutz','jet','if (!(sp.lanceLen > 0) || !(sp.r0 > 0)) return 0;','if (!(sp.lanceLen > 0)) return 0;'),
 ('M21 jetLance ohne coreLen-Schutz','jet','const grow = sp.coreLen > 0 ? smooth(JET_LANCE.inFrom * sp.coreLen, JET_LANCE.inTo * sp.coreLen, x) : 1;','const grow = smooth(JET_LANCE.inFrom * sp.coreLen, JET_LANCE.inTo * sp.coreLen, x);'),
 ('M22 Uniform lanceLen nicht gesetzt','ex','u.lanceLen.value = sp.lanceLen; ','' ),
 ('M23 Uniform lanceGain nicht gesetzt','ex','u.lanceGain.value = sp.lanceGain; ','' ),
 ('M24 newJetSpec mit Lanze','jet','gain: 0, bound: 0, lanceLen: 0, lanceGain: 0 }','gain: 0, bound: 0, lanceLen: 1, lanceGain: 0 }'),
]
def run():
    r=subprocess.run('ONLY="pods: 3D-2b-3-5e-1" npm run check:unit',shell=True,cwd=ROOT,capture_output=True,text=True,timeout=300)
    return r.returncode,(r.stdout+r.stderr)
bak={k:open(p,encoding='utf-8').read() for k,p in F.items()}
res=[]
try:
    code,out=run(); print('Basis (ohne Mutation): exit',code,'|',out.strip().splitlines()[-1][:90]); sys.stdout.flush()
    if code!=0: sys.exit('Basis ist nicht gruen')
    for name,f,a,b in MUT:
        if os.environ.get('ONLYM') and not name.startswith(os.environ['ONLYM']): continue
        src=bak[f]
        if src.count(a)!=1: print('FEHLER Anker',name,src.count(a)); res.append((name,'ANKER')); continue
        open(F[f],'w',encoding='utf-8').write(src.replace(a,b))
        try: code,out=run()
        finally: open(F[f],'w',encoding='utf-8').write(bak[f])
        last=[l for l in out.strip().splitlines() if l.strip()][-1][:110] if out.strip() else ''
        st='ERKANNT' if code!=0 else 'UEBERLEBT'
        print(f'{st:9} {name} | {last}'); sys.stdout.flush(); res.append((name,st))
finally:
    for k,p in F.items(): open(p,'w',encoding='utf-8').write(bak[k])
bad=[n for n,s in res if s!='ERKANNT']
print(f'\nMutationen: {sum(1 for _,s in res if s=="ERKANNT")} von {len(res)} erkannt; nicht erkannt: {bad}')

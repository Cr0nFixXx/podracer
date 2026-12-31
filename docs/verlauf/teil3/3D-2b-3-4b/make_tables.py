import json,glob,re,collections,statistics as st,sys,os
D=sys.argv[1]; FPS=sys.argv[2] if len(sys.argv)>2 else None
f2=lambda x:('%.2f'%x).replace('.',',')
f1=lambda x:('%.1f'%x).replace('.',',')
runs=collections.defaultdict(list); invalid=[]
for f in sorted(glob.glob(D+'/k_*.json')):
    m=re.search(r'k_(.+)_j(\d)_r(\d)\.json',f); tag,j,rep=m.group(1),int(m.group(2)),int(m.group(3))
    r=json.load(open(f)); h=sum(p['ms'] for p in r['paesse'] if p['name'].startswith('Hauptbild'))
    tot=sum(p['ms']*min(1,p['bilder']/40) for p in r['paesse'])
    if h<1: invalid.append(os.path.basename(f)); continue
    runs[(tag,j)].append((rep,h,tot,r['tris']/1e6,r['calls']))
def cell(tag,j):
    v=runs.get((tag,j))
    if not v: return '–',None
    h=[x[1] for x in v]; return f"{f2(st.median(h))} ({'; '.join(f2(x) for x in h)})", st.median(h)
rows=[('chase','Verfolgerkamera, Schub 1, Feld im Bild'),('cockpit','Cockpitkamera, Schub 1, Feld im Bild'),('held_cockpit','Cockpit, Gegner versteckt (Held allein)'),('rear','Rückblick (Taste gehalten)')]
out=["| Fall | `jets=0` | `jets=1` | `jets=2` | Mehrkosten `jets=1` | Mehrkosten `jets=2` |","|---|---|---|---|---|---|"]
for tag,name in rows:
    c0,m0=cell(tag,0); c1,m1=cell(tag,1); c2,m2=cell(tag,2)
    d=lambda m:'–' if (m is None or m0 is None) else ('%+.2f'%(m-m0)).replace('.',',')+' ms'
    out.append(f"| {name} | {c0} | {c1} | {c2} | {d(m1)} | {d(m2)} |")
open('tab_gpu.md','w').write('\n'.join(out)+'\n')
ctl=["| Kontrolle (Cockpit) | Schalter | Hauptbild ms (Läufe) | gegen `jets=0` (%s ms) |"%f2(st.median([x[1] for x in runs[('cockpit',0)]])),"|---|---|---|---|"]
base=st.median([x[1] for x in runs[('cockpit',0)]])
desc=[('nojet_cockpit',1,'alle Strahlen versteckt (`mesh.visible = false`)'),('nojet_cockpit',2,'alle Strahlen versteckt (`mesh.visible = false`)'),
      ('rm_cockpit',1,'alle Strahl-Netze **aus der Szene entfernt**'),('rm_cockpit',2,'alle Strahl-Netze **aus der Szene entfernt**'),
      ('rmhero_cockpit',2,'nur die Netze des Helden entfernt'),('rmrivals_cockpit',2,'nur die Netze der Gegner entfernt'),
      ('noold_cockpit',0,'alte Flammen (Kegel, Netze) versteckt')]
for tag,j,t in desc:
    v=runs.get((tag,j))
    if not v: continue
    h=[x[1] for x in v]; ctl.append(f"| {t} | `jets={j}` | {f2(st.median(h))} ({'; '.join(f2(x) for x in h)}) | {('%+.2f'%(st.median(h)-base)).replace('.',',')} ms |")
open('tab_ctl.md','w').write('\n'.join(ctl)+'\n')
print(open('tab_gpu.md').read()); print(open('tab_ctl.md').read()); print("ungültige Läufe:",invalid)
# Bildfolge
if FPS and os.path.exists(FPS):
    L=open(FPS,encoding='utf-8',errors='ignore').read().split('\n'); res=collections.defaultdict(list); cur=None
    for ln in L:
        m=re.match(r'## FPS (\w+) jets=(\d) rep=(\d) (\w+)',ln)
        if m: cur=(m.group(1),int(m.group(2)),m.group(4)); continue
        m=re.search(r'Bildabstand median=([\d.]+) p10=([\d.]+) p90=([\d.]+) mittel=([\d.]+)',ln)
        if m and cur: res[cur].append((float(m.group(1)),float(m.group(4)))); cur=None
    t=["| Backend | Ansicht | `jets=0` | `jets=1` | `jets=2` | Mehrkosten `jets=2` |","|---|---|---|---|---|---|"]
    for bk in ('webgl','gpu'):
        for cam,cn in (('cockpit','Cockpit'),('chase','Verfolger')):
            cells=[]; med={}
            for j in (0,1,2):
                v=res.get((bk,j,cam))
                if v: med[j]=st.median([x[0] for x in v]); cells.append(f"{f1(med[j])} ({'; '.join(f1(x[0]) for x in v)})")
                else: cells.append('–')
            if not med: continue
            d='–' if (0 not in med or 2 not in med) else ('%+.1f'%(med[2]-med[0])).replace('.',',')+' ms'
            t.append(f"| {'WebGL2' if bk=='webgl' else 'WebGPU'} | {cn} | {cells[0]} | {cells[1]} | {cells[2]} | {d} |")
    open('tab_fps.md','w').write('\n'.join(t)+'\n'); print(open('tab_fps.md').read())

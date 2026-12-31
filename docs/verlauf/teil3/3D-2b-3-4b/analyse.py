import json,glob,re,collections,statistics as st,sys
D=sys.argv[1]
rows=collections.defaultdict(list)
for f in sorted(glob.glob(D+'/k_*.json')):
    m=re.search(r'k_(.+)_j(\d)_r(\d)\.json',f); tag,j,rep=m.group(1),int(m.group(2)),int(m.group(3))
    r=json.load(open(f)); fr=40
    tot=sum(p['ms']*min(1,p['bilder']/fr) for p in r['paesse'])
    haupt=sum(p['ms'] for p in r['paesse'] if p['name'].startswith('Hauptbild'))
    vor=sum(p['ms'] for p in r['paesse'] if p['name'].startswith('Vorpass'))
    other=[(p['name'],p['px'],round(p['ms'],2)) for p in r['paesse'] if re.search(r'trahl|jet|Jet',p['name'])]
    rows[(tag,j)].append((rep,tot,haupt,vor,r['tris']/1e6,r['calls'],other))
print(f"{'Fall':14} jets  n   Summe ms (je Lauf)            Hauptbild ms        Vorpass ms   Mio Dr  Aufrufe")
for (tag,j),v in sorted(rows.items()):
    t=[x[1] for x in v]; h=[x[2] for x in v]; vp=[x[3] for x in v]
    print(f"{tag:14} {j:3} {len(v):3}   {' '.join(f'{x:6.2f}' for x in t)}  (med {st.median(t):6.2f})   {' '.join(f'{x:5.2f}' for x in h)}   {st.median(vp):5.2f}   {v[0][4]:6.2f}  {v[0][5]}")
print()
print("Mehrkosten gegen jets=0 (Median der Summe, ms) und Streuung der jets=0-Läufe:")
for tag in sorted({k[0] for k in rows}):
    b=rows.get((tag,0))
    if not b: continue
    bt=[x[1] for x in b]; base=st.median(bt); spread=(max(bt)-min(bt)) if len(bt)>1 else float('nan')
    out=[f"{tag:14} Basis {base:6.2f} ms, Streuung jets=0: {spread:5.2f} ms"]
    for j in (1,2):
        v=rows.get((tag,j))
        if v: out.append(f"jets={j}: {st.median([x[1] for x in v])-base:+5.2f} ms")
    print('  '.join(out))

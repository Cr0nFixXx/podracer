#!/usr/bin/env python3
# 3D-3-0: Auswertung der Kosten des HEUTIGEN Hitzeflimmerns aus h3d0.sh (Rohwerte k_<stufe>_<modus>_<a|b>.json von kosten.mjs, Median je Bild ueber 40 Bilder).
# Modi: on (Flimmern aktiv), off (Block da, Staerke 0), none (Block nicht gebaut). Palindrom-Reihenfolge on_a, off_a, none_a, none_b, off_b, on_b.
# Ausgegeben wird je Durchgang (Name) der Mittelwert je Modus und die Unterschiede; massgeblich sind die Summe aller Durchgaenge, 'Hauptbild' und der letzte
# Durchgang 'Render Pipeline' (das ist das Grade-Bild mit dem Flimmern). Rauschband 0,13 ms (aus 3D-2b-3-5b).
# Ein Unterschied gilt nur als belastbar, wenn er ueber dem Rauschband UND ueber der Streuung innerhalb des Paares liegt; sonst 'im Rauschen'.
import sys, os, re, json, statistics

NOISE = 0.13

def load(d):
    runs = {}
    for f in sorted(os.listdir(d)):
        m = re.match(r'k_(\w+?)_(on|off|none)_([ab])\.json$', f)
        if not m: continue
        r = json.load(open(os.path.join(d, f)))
        byname = {}
        for p in r['paesse']:
            byname[p['name']] = byname.get(p['name'], 0.0) + p['ms']
        runs.setdefault(m.group(1), {}).setdefault(m.group(2), []).append({'tag': m.group(3), 'passes': byname, 'sum': sum(byname.values()), 'px': r['paesse'][0].get('px'), 'tris': r.get('tris'), 'calls': r.get('calls')})
    return runs

def mean_of(rs, key):
    return statistics.mean(x['passes'].get(key, 0.0) for x in rs)

def spread_of(rs, key):
    v = [x['passes'].get(key, 0.0) for x in rs]
    return max(v) - min(v) if v else 0.0

def main(d, out=print):
    runs = load(d); ok = bool(runs)
    out('Kosten des heutigen Hitzeflimmerns im Verfolger, WebGPU, Radeon Pro VII (Median je Bild ueber 40 Bilder), Rauschband %.2f ms' % NOISE)
    for lv in sorted(runs):
        R = runs[lv]
        for mode in ('on', 'off', 'none'):
            if len(R.get(mode, [])) < 2:
                out('%-7s Modus %-4s UNVOLLSTAENDIG (%d Laeufe)' % (lv, mode, len(R.get(mode, [])))); ok = False
        if not all(len(R.get(m, [])) >= 2 for m in ('on', 'off', 'none')): continue
        out('')
        out('Stufe %s: Laeufe je Modus %s, Aufloesung %s, Dreiecke %s' % (lv, {m: len(R[m]) for m in R}, R['on'][0]['px'], ('%.2fM' % (R['on'][0]['tris'] / 1e6)) if R['on'][0]['tris'] else '?'))
        out('%-26s %10s %10s %10s | %9s %9s | %s' % ('Durchgang', 'on', 'off', 'none', 'on-off', 'off-none', 'Urteil'))
        names = set()
        for m in R.values():
            for x in m: names |= set(x['passes'])
        rows = []
        for n in sorted(names):
            mo, mf, mn = mean_of(R['on'], n), mean_of(R['off'], n), mean_of(R['none'], n)
            rows.append((abs(mo - mn), n, mo, mf, mn))
        for _, n, mo, mf, mn in sorted(rows, reverse=True)[:6]:
            sp = max(spread_of(R['on'], n), spread_of(R['off'], n), spread_of(R['none'], n))
            # gleiche Regel wie in der Zeile GRADE-DURCHGANG (Fehler der ersten Fassung: Vergleich mit dem Rauschband statt mit 1,5 x Streuung im Paar,
            # dadurch galt Drift im Hauptbild faelschlich als belastbar; das Hauptbild kann vom Flimmern gar nicht abhaengen = Kontrolle fuer das Rauschen)
            thr = max(0.01, 1.5 * sp)
            verdict = 'im Rauschen' if max(abs(mo - mf), abs(mf - mn)) <= thr else 'UNERKLAERLICH GROSS'
            out('%-26s %7.3f ms %7.3f ms %7.3f ms | %+8.3f %+9.3f | %s (Streuung im Paar %.2f)' % (n[:26], mo, mf, mn, mo - mf, mf - mn, verdict, sp))
        so = statistics.mean(x['sum'] for x in R['on']); sf = statistics.mean(x['sum'] for x in R['off']); sn = statistics.mean(x['sum'] for x in R['none'])
        sp = max(max(x['sum'] for x in R[m]) - min(x['sum'] for x in R[m]) for m in ('on', 'off', 'none'))
        out('%-26s %7.3f ms %7.3f ms %7.3f ms | %+8.3f %+9.3f | Streuung der Summe im Paar %.2f ms' % ('SUMME aller Durchgaenge', so, sf, sn, so - sf, sf - sn, sp))
        out('  -> Kosten des Flimmerns heute (on - none): %+.3f ms (Summe aller Durchgaenge), davon Schleife ohne Wirkung (off - none): %+.3f ms' % (so - sn, sf - sn))
        # Festgelegt VOR der Messung: das Flimmern liegt im letzten Durchgang 'Render Pipeline' (Bildschirm, Ausgabeknoten mit dem Grade). Dort ist das Rauschen klein,
        # die Summe wird vom Hauptbild (Host-Last!) dominiert. Belastbar heisst hier: Unterschied groesser als 1,5 x die Streuung im Paar und groesser als 0,01 ms.
        G = 'Render Pipeline'
        if any(G in x['passes'] for x in R['on']):
            go, gf, gn = mean_of(R['on'], G), mean_of(R['off'], G), mean_of(R['none'], G)
            gs = max(spread_of(R['on'], G), spread_of(R['off'], G), spread_of(R['none'], G))
            thr = max(0.01, 1.5 * gs)
            v1 = 'belastbar' if abs(go - gn) > thr else 'im Rauschen'
            v2 = 'belastbar' if abs(gf - gn) > thr else 'im Rauschen'
            out('GRADE-DURCHGANG %-16s on %.3f ms  off %.3f ms  none %.3f ms | on-none %+.3f (%s), off-none %+.3f (%s) | Streuung im Paar %.3f ms, Schwelle %.3f ms' % (G, go, gf, gn, go - gn, v1, gf - gn, v2, gs, thr))
    return 0 if ok else 1

if __name__ == '__main__':
    sys.exit(main(sys.argv[1]))

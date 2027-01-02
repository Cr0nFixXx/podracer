#!/usr/bin/env python3
# 3D-2b-3-5e-3 (c): Auswertung der Bildzeit der Boost-Lanze aus c5e3c.sh (Rohwerte k_<stufe>_<lauf>.json von kosten.mjs, Median je Bild ueber 40 Bilder).
# Hauptbild = der Durchgang 'Hauptbild' mit der groessten Zeit (wie in 3D-2b-3-5/steps_5b_cmp.txt); dazu die Summe aller Durchgaenge.
# Zusatz = Mittel(on) - Mittel(off) je Stufe (ABBA: on_a, off_a, off_b, on_b). Budget: hoechstens +0,3 ms im Hauptbild (PLAN 3D-2b-3-5e, Abnahme 4).
# Rauschband 0,13 ms (aus 3D-2b-3-5b). Ein Ergebnis gilt nur, wenn die Streuung innerhalb eines Paares (on_a/on_b, off_a/off_b) nicht groesser als
# das Budget ist; sonst 'NICHT BELASTBAR' (mehr Laeufe noetig). Exit 1 bei Budget verletzt, fehlenden Laeufen oder nicht belastbar.
import sys, os, re, json, statistics

BUDGET = 0.3
NOISE = 0.13

def load(d):
    runs = {}
    for f in sorted(os.listdir(d)):
        m = re.match(r'k_(\w+?)_(on|off)_([ab])\.json$', f)
        if not m: continue
        r = json.load(open(os.path.join(d, f)))
        ps = r['paesse']
        hb = [p for p in ps if p['name'].startswith('Hauptbild')]
        if not hb: continue
        h = max(hb, key=lambda p: p['ms'])
        runs.setdefault(m.group(1), {}).setdefault(m.group(2), []).append((m.group(3), h['ms'], sum(p['ms'] for p in ps), h['n'], h['px'], r.get('tris'), r.get('calls')))
    return runs

def main(d, out=print):
    runs = load(d); ok = bool(runs)
    out('Bildzeit der Boost-Lanze im Verfolger, WebGPU, Radeon Pro VII (Median je Bild ueber 40 Bilder), Rauschband %.2f ms, Budget +%.1f ms im Hauptbild' % (NOISE, BUDGET))
    out('%-7s %-4s %-3s %11s %11s %4s %10s %12s %8s' % ('Stufe', 'Lanze', 'Lauf', 'Hauptbild', 'Summe alle', 'xN', 'Aufloesung', 'Dreiecke', 'Aufrufe'))
    for lv in sorted(runs):
        for mode in ('on', 'off'):
            for (tag, hb, s, n, px, tris, calls) in sorted(runs[lv].get(mode, [])):
                out('%-7s %-5s %-3s %8.2f ms %8.2f ms %4s %10s %12s %8s' % (lv, mode, tag, hb, s, n, px, ('%.2fM' % (tris / 1e6)) if tris else '?', calls if calls is not None else '?'))
    out('')
    for lv in sorted(runs):
        on = [x[1] for x in runs[lv].get('on', [])]; off = [x[1] for x in runs[lv].get('off', [])]
        on_s = [x[2] for x in runs[lv].get('on', [])]; off_s = [x[2] for x in runs[lv].get('off', [])]
        if len(on) < 2 or len(off) < 2:
            out('%-7s UNVOLLSTAENDIG (on %d, off %d Laeufe)' % (lv, len(on), len(off))); ok = False; continue
        spread = max(max(on) - min(on), max(off) - min(off))
        add = statistics.mean(on) - statistics.mean(off); add_s = statistics.mean(on_s) - statistics.mean(off_s)
        flag = ''
        if spread > BUDGET: flag += '  NICHT BELASTBAR (Streuung im Paar %.2f ms groesser als das Budget)' % spread; ok = False
        if add > BUDGET: flag += '  VERLETZT'; ok = False
        out('%-7s Hauptbild: on %.3f ms (n=%d, Streuung %.2f)  off %.3f ms (n=%d, Streuung %.2f)  Zusatz %+.3f ms (Budget hoechstens +%.1f) | Summe aller Durchgaenge: Zusatz %+.3f ms%s' % (
            lv, statistics.mean(on), len(on), max(on) - min(on), statistics.mean(off), len(off), max(off) - min(off), add, BUDGET, add_s, flag))
    out('\nErgebnis: ' + ('EINGEHALTEN' if ok else 'VERLETZT, NICHT BELASTBAR oder unvollstaendig'))
    return ok

if __name__ == '__main__':
    sys.exit(0 if main(sys.argv[1]) else 1)

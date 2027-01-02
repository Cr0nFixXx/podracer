import sys,json
fn=sys.argv[1]
s=open(fn).read()
try:
    i=s.index("{"); j=s.rindex("}"); d=json.loads(s[i:j+1])
except Exception as e:
    print("KEIN JSON:", s[:400]); sys.exit()
if not d.get("ok"): print("FEHLER", d.get("error")); sys.exit()
print("n Slots", d["n"], "| nonFinite", d["nonFinite"], "| gpuShifted", d["gpuShifted"], "cpuWeighted", d["cpuWeighted"], "both", d["both"], "gpuOnly", d["gpuOnly"], "cpuOnlyStrong", d["cpuOnlyStrong"], "| maxShift", round(d["maxShift"],5))
print("zentrale Pixel", d["centralPixels"], "Abweichung", d["centralDisagree"], "| Kontrollen", d["control"])
print("Gewichtsklassen (von, bis, n, Anteil verschoben, mittleres |shift|/Gewicht, cv):")
for b in d["buckets"]:
    if b["n"]: print("  ",b["from"],b["to"],b["n"],b["shiftedFraction"],b["meanRatio"],b["cv"])
print("Muster:", {k:(round(v,5) if isinstance(v,float) else v) for k,v in d["pattern"].items() if k not in ("outliers","edgeSamples")})
for o in d["pattern"]["outliers"]: print("   Ausreisser", o)
print("Konsole:", s[j+1:].strip()[:100])
for o in d["pattern"].get("edgeSamples",[]): print("   Kante", o)
print("   t =", d.get("t"))

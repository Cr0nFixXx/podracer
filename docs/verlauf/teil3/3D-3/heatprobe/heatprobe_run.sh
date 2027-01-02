#!/bin/bash
# GPU-Rechner: baut die Probe (Quelle = 1. Argument) mit esbuild und fuehrt sie auf der echten Karte aus (WebGPU, Playwright).
# Aufruf:  bash heatprobe_run.sh docs/verlauf/teil3/3D-3/heatprobe/heatprobe.ts '?only=1,2,3,4&w=160&t=1.234'
# Voraussetzung: /root/podracer (Baum), /root/pw/heatprobe_playwright.mjs (Kopie von docs/verlauf/teil3/3D-3/heatprobe/heatprobe_playwright.mjs)
cd /root/podracer || exit 2
npx esbuild "$1" --bundle --format=esm --outfile=/root/heatprobe/probe.js --log-level=error || exit 3
echo '<!doctype html><html><body><script type="module" src="probe.js"></script></body></html>' > /root/heatprobe/index.html
cd /root/heatprobe && P=file:///root/heatprobe/index.html Q="$2" timeout 400 node /root/pw/heatprobe_playwright.mjs

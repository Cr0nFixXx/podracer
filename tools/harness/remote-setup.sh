#!/bin/bash
# Richtet eine Render-Sandbox mit Debian 13 ein (als root, mehrfach startbar): Node, Browser, Projekt, mit Grafikkarte auch deren Treiber.
#   bash remote-setup.sh <Branch>
# Zugangsdaten stehen NICHT im Projekt, sie kommen vom Auftraggeber.
export DEBIAN_FRONTEND=noninteractive LANG=C.UTF-8
say() { echo "$(date -u +%H:%M:%S) $*"; }
apt-get update -q > /dev/null 2>&1
# (a machine that brings its own Node keeps it: Debian's npm wants the older one, and apt then refuses the whole list)
NODE=""; command -v node > /dev/null && command -v npm > /dev/null || NODE="nodejs npm"
apt-get install -y -q --no-install-recommends git rsync curl ca-certificates $NODE imagemagick procps psmisc jq fonts-liberation > /tmp/apt.log 2>&1; say "apt $? · node $(node -v)"
mkdir -p /root/pw && cd /root/pw && { [ -f package.json ] || npm init -y > /dev/null 2>&1; }; npm install playwright > /tmp/pw.log 2>&1; say "playwright $?"
npx playwright install --with-deps chromium > /tmp/pw2.log 2>&1; say "browser $?"
cd /root && { [ -d podracer/.git ] || git clone -q --branch "$1" https://github.com/Cr0nFixXx/podracer.git podracer; }
cd podracer && npm ci --no-audit --no-fund > /tmp/ci.log 2>&1; say "npm ci $? · Stand $(git rev-parse --short HEAD)"; if ls /dev/dri/renderD* > /dev/null 2>&1; then apt-get install -y -q --no-install-recommends mesa-vulkan-drivers libvulkan1 vulkan-tools radeontop xvfb > /tmp/gpu.log 2>&1; say "Grafikkarte: $(PLAYWRIGHT_DIR=/root/pw node tools/harness/gpuprobe.mjs)"; fi; say FERTIG

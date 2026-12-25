#!/bin/sh
# Memory guard for render runs on a small machine (2 GB): ends the browser before the machine stands still.
#   sh tools/harness/guard.sh [MB]   (start in the background, ends with the last browser process after 30 s without one)
LOW=${1:-140}; IDLE=0
while [ $IDLE -lt 15 ]; do
  FREE=$(awk '/MemAvailable/{print int($2/1024)}' /proc/meminfo)
  if [ "$FREE" -lt "$LOW" ]; then echo "$(date -u +%H:%M:%S) nur noch $FREE MB frei, Browser beendet"; pkill -9 chrome; pkill -9 headless_shell; fi
  if pgrep -x chrome >/dev/null || pgrep headless_shell >/dev/null; then IDLE=0; else IDLE=$((IDLE+1)); fi
  sleep 2
done

#!/bin/bash
# The five mandatory checks for ONE published commit, in a worktree of its own: the working copy may be edited meanwhile.
#   bash tools/harness/gates.sh <commit>        result: /tmp/gates_<commit>.txt, exit 0 only when all five passed
# About 10 min: the simulation of all tracks runs on one core. Below 4 GB of memory run nothing else beside it.
S=$(git rev-parse --short "${1:-HEAD}") || exit 2; R=$(git rev-parse --show-toplevel); W=/tmp/gates_$S; O=/tmp/gates_$S.txt; bad=0; rm -f "$O"
cd "$R" && git worktree prune && rm -rf "$W" && git worktree add -f -q --detach "$W" "$S" || exit 2
ln -s "$R/node_modules" "$W/node_modules"; cd "$W" || exit 2
# with cores and memory to spare the same checks run side by side (tools/ci/parallel.mjs): 3 min instead of 16
CHECK="npm run check --node-options=--max-semi-space-size=16"; [ "$(nproc)" -ge 6 ] && [ "$(awk '/MemAvailable/{print int($2/1048576)}' /proc/meminfo)" -ge 10 ] && CHECK="node tools/ci/parallel.mjs"
for c in "$CHECK" "npm run harness:build" "npm run build:web" "npm run check:net" "npm run build"; do
  t=$(date +%s); $c > "/tmp/gates_$S.log" 2>&1; e=$?; [ $e = 0 ] || { bad=1; cp "/tmp/gates_$S.log" "/tmp/gates_${S}_fehler.log"; }
  echo "$(echo "$c" | cut -d' ' -f1-3) | exit $e | $(( $(date +%s) - t )) s | $(grep -E 'All [0-9]+ unit|tracks passed|HTTP [0-9]+|FAIL|abgebrochen' "/tmp/gates_$S.log" | tail -4 | tr '\n' ' ' | cut -c1-260)" >> "$O"
done
D=$(git status --short | grep -v ' node_modules$' | head -3) # (the link above is not a change); [ -z "$D" ] || { echo "geänderte Dateien: $D" >> "$O"; bad=1; }
echo "$([ $bad = 0 ] && echo BESTANDEN || echo NICHT BESTANDEN) $S" >> "$O"; cd "$R" && git worktree remove --force "$W"; cat "$O"; exit $bad

#!/bin/bash
# runde.sh <name> [strecke=ansicht,ansicht ...]: every course in a session of its own at the same time: what sticks into a road
# (aufweg.js), who draws it (wer.js), pictures -> /root/runde/<name>/<strecke>.*, sheet /root/bilder/<name>.jpg
# views: p5@30 = 30 % along way 5, @52 = main road, @52l / @52r = look at the left / right wall
export PLAYWRIGHT_DIR=/root/pw LIVE_GPU=1; cd /root/podracer; N=$1; shift; O=/root/runde/$N; rm -rf $O; mkdir -p $O; rm -f /root/runde/$N.fertig
for p in $(pgrep -f "[w]eg.sh"); do kill $p; done; for p in $(pgrep -f "[l]ive.mjs start"); do kill -9 $p; done; pkill -9 chrome; sleep 1
node tools/harness/build.mjs game > $O/build.log 2>&1 || { echo BAU FEHLGESCHLAGEN > /root/runde/$N.fertig; exit 1; }
one() { t=${1%%=*}; L=${1#*=}; export LIVE_PORT=$2; X() { node tools/harness/live.mjs "$@"; }
 setsid nohup node tools/harness/live.mjs start "${Q:-ultra&engine=next&aa=smaa&sh=3&tex=2048&rs=1}" 1280x720 > $O/$t.live 2>&1 < /dev/null &
 for i in $(seq 1 80); do grep -q bereit $O/$t.live && break; sleep 0.5; done; X shot $t start $O/$t.start.jpg > $O/$t.shot 2>&1
 [ -z "$OHNE" ] && { X eval "$(cat tools/harness/aufweg.js)" > $O/$t.json 2>&1; X eval "$(cat tools/harness/wer.js)" > $O/$t.wer 2>&1; }
 k=0; for V in ${L//,/ }; do k=$((k+1)); PK=""; case $V in *!*) PK=${V#*!}; V=${V%%!*};; esac; F=$O/${t}_$(printf %02d $k)_$(echo $V | tr "@" "_").jpg; P=${V#*@}; S=${P: -1}; P=${P%[lr]}; case $V in p*) PI=${V%%@*}; PI=${PI#p}; A=$(X eval "const S=g.td.paths[$PI].samples,i=Math.round(S.length*$P/100),a=S[Math.max(0,i-5)],b=S[Math.min(S.length-1,i+24)],f=n=>n.toFixed(1);return [\"at\",f(a.x),f(a.y+a.ramp+5.2),f(a.z),f(b.x),f(b.y+b.ramp+2.4),f(b.z)].join(\"_\")" | head -1 | tr -d "\"");;
  *) I=$(X eval "return Math.round(g.td.main.samples.length*$P/100)" | head -1); case $S in l|r) SD=$([ $S = l ] && echo -1 || echo 1); A=$(X eval "const s=g.td.main.samples[$I],k=$SD,a=s.hw*0.55,f=n=>n.toFixed(1);return [\"at\",f(s.x-s.rx*k*a),f(s.y+s.ramp+k*a*s.bank+3.2),f(s.z-s.rz*k*a),f(s.x+s.rx*k*(s.hw+14)+s.tx*26),f(s.y+7),f(s.z+s.rz*k*(s.hw+14)+s.tz*26)].join(\"_\")" | head -1 | tr -d "\"");; *) A=chase_${I}_0_110;; esac;; esac; X shot $t $A $F > $O/$t.last 2>&1; [ -n "$PK" ] && { echo "$V"; X eval "return \"$PK\".split(\"!\").map(q=>{const [a,b]=q.split(\":\").map(Number);return q+\"  \"+window.pick(a,b)})"; } >> $O/$t.pick 2>&1; done
 X log > $O/$t.log 2>&1; X stop > /dev/null 2>&1; }
port=5201; for a in "$@"; do one "$a" $port & port=$((port+1)); sleep 3; done; wait
montage $(ls $O/*_[0-9][0-9]_*.jpg) -tile ${TILE:-4}x -geometry ${TW:-720}x+4+4 -background "#111" -quality 88 /root/bilder/$N.jpg; echo ok > /root/runde/$N.fertig

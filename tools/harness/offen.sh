#!/bin/bash
# offen.sh: keeps the three desert courses open on the GPU sandbox, a picture takes seconds then instead of the 3 to 5 min of runde.sh
#   offen.sh start [strecke ...]                        build the page, open every course in a session of its own (ports 5211 …), returns when all are loaded
#   offen.sh bild <name> boonta=@44l,p1@50 mosespa=@20r …  sheet /root/bilder/<name>.jpg, single pictures /root/offen/<name>/
#   offen.sh frag <strecke> "<code>"                    any code in the running game (`g`), e.g. "return g.td.paths.length"
#   offen.sh stop
# Views as in runde.sh: @44 = main road at 44 %, @44l / @44r = look at the left / right wall, p2@30 = way 2 at 30 %, anything else = view of game.ts.
# "!x:y" behind a view names what is drawn at that point of the picture (0 … 1).
export PLAYWRIGHT_DIR=${PLAYWRIGHT_DIR:-/root/pw} LIVE_GPU=1; cd "$(dirname "$0")/../.." || exit 1; D=/root/offen; mkdir -p $D /root/bilder
port() { grep "^$1 " $D/ports | cut -d' ' -f2; }
X() { LIVE_PORT=$1 node tools/harness/live.mjs "${@:2}"; }
aim() { # port, view -> camera of game.ts
  local V=$2 P S PI; P=${V#*@}; S=${P: -1}; P=${P%[lr]}
  case $V in
    p*@*) PI=${V%%@*}; PI=${PI#p}; X $1 eval "const S=g.td.paths[$PI].samples,i=Math.round(S.length*$P/100),a=S[Math.max(0,i-5)],b=S[Math.min(S.length-1,i+24)],f=n=>n.toFixed(1);return ['at',f(a.x),f(a.y+a.ramp+5.2),f(a.z),f(b.x),f(b.y+b.ramp+2.4),f(b.z)].join('_')" | head -1 | tr -d '"' ;;
    @*) case $S in
      l|r) X $1 eval "const M=g.td.main.samples,s=M[Math.round(M.length*$P/100)%M.length],k=$([ $S = l ] && echo -1 || echo 1),a=s.hw*0.55,f=n=>n.toFixed(1);return ['at',f(s.x-s.rx*k*a),f(s.y+s.ramp+k*a*s.bank+3.2),f(s.z-s.rz*k*a),f(s.x+s.rx*k*(s.hw+14)+s.tx*26),f(s.y+7),f(s.z+s.rz*k*(s.hw+14)+s.tz*26)].join('_')" | head -1 | tr -d '"' ;;
      *) echo "chase_$(X $1 eval "return Math.round(g.td.main.samples.length*$P/100)" | head -1)_0_110" ;; esac ;;
    *) echo "$V" ;;
  esac; }
case $1 in
  start) shift; [ $# = 0 ] && set -- boonta mosespa dunepass; "$0" stop > /dev/null 2>&1; rm -f $D/ports $D/*.shot
    node tools/harness/build.mjs game > $D/build.log 2>&1 || { tail -5 $D/build.log; exit 1; }
    n=5211; for t in "$@"; do echo "$t $n" >> $D/ports
      LIVE_PORT=$n setsid nohup node tools/harness/live.mjs start "${Q:-ultra&engine=next&aa=smaa&sh=3&tex=2048&rs=1}" 1280x720 > $D/$t.live 2>&1 < /dev/null &
      ( for i in $(seq 1 120); do grep -q bereit $D/$t.live 2>/dev/null && break; sleep 0.5; done; X $n shot $t start $D/$t.start.jpg > $D/$t.shot 2>&1 ) & n=$((n+1)); sleep 2; done
    for t in "$@"; do for i in $(seq 1 300); do grep -q "Meldungen\|FEHLER" $D/$t.shot 2>/dev/null && break; sleep 1; done; echo "$t: $(tail -n 1 $D/$t.shot)"; done ;;
  bild) N=$2; shift 2; O=$D/$N; rm -rf $O; mkdir -p $O
    for a in "$@"; do ( t=${a%%=*}; p=$(port $t); k=0; L=${a#*=}; for V in ${L//,/ }; do k=$((k+1)); PK=""; case $V in *!*) PK=${V#*!}; V=${V%%!*} ;; esac
      F=$O/${t}_$(printf %02d $k)_$(echo $V | tr '@' '_').jpg; C=$(aim $p $V); X $p shot $t "$C" $F > $O/$t.last 2>&1 || { sleep 1; X $p shot $t "$C" $F > $O/$t.last 2>&1; } || cat $O/$t.last
      [ -n "$PK" ] && X $p eval "return '$PK'.split('!').map(q=>{const [a,b]=q.split(':').map(Number);return '$V '+q+'  '+window.pick(a,b)})" >> $O/$t.pick 2>&1; done; X $p log > $O/$t.log 2>&1 ) & done; wait
    montage $(ls $O/*_[0-9][0-9]_*.jpg) -tile ${TILE:-3}x -geometry ${TW:-640}x+4+4 -background '#111' -quality 87 /root/bilder/$N.jpg; grep -hv "info:\|keine Meldungen\|^\[" $O/*.log | cut -c1-300 | head -8; cat $O/*.pick 2>/dev/null | grep -v "^\[$\|^\]$\|^\[[0-9]" ;;
  frag) X $(port $2) eval "$3" ;;
  stop) [ -f $D/ports ] && while read -r t n; do X $n stop; done < $D/ports; sleep 1; for p in $(pgrep -f '[l]ive.mjs start'); do kill -9 $p; done; pkill -9 chrome; true ;;
esac

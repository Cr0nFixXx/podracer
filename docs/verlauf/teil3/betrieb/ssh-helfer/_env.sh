# gesourced, keine Geheimnisse
export RHOST=connect0.k-obs.com
port_of(){ case "$1" in cpu) echo 22812;; gpu) echo 22823;; *) echo "unbekannter Rechner: $1" >&2; return 1;; esac; }
sock_of(){ echo "/tmp/ssh-$1"; }
BASE_OPTS=(-o StrictHostKeyChecking=no -o UserKnownHostsFile=/dev/null -o LogLevel=ERROR -o ServerAliveInterval=30 -o ServerAliveCountMax=6)

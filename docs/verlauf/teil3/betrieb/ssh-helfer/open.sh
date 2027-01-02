#!/usr/bin/env bash
# SSHPASS=<Passwort> open.sh cpu|gpu   (Passwort nur in der Umgebung)
set -eu
. /home/user/bin/_env.sh
m=$1; s=$(sock_of "$m"); p=$(port_of "$m")
if ssh -S "$s" -O check root@$RHOST 2>/dev/null; then echo "$m: Master laeuft"; exit 0; fi
: "${SSHPASS:?SSHPASS fehlt in der Umgebung}"
rm -f "$s"
sshpass -e ssh "${BASE_OPTS[@]}" -p "$p" -o PreferredAuthentications=password -o PubkeyAuthentication=no -o NumberOfPasswordPrompts=1 -o ControlMaster=yes -o ControlPath="$s" -o ControlPersist=6h -fN root@$RHOST
ssh -S "$s" -O check root@$RHOST && echo "$m: Master geoeffnet"

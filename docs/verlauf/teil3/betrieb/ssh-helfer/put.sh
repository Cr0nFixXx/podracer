#!/usr/bin/env bash
# put.sh <cpu|gpu> <lokal> <entfernt>
. /home/user/bin/_env.sh
m=$1; shift
scp -r "${BASE_OPTS[@]}" -P "$(port_of "$m")" -o ControlMaster=no -o ControlPath="$(sock_of "$m")" "$1" "root@$RHOST:$2"

#!/usr/bin/env bash
# get.sh <cpu|gpu> <entfernt> <lokal>
. /home/user/bin/_env.sh
m=$1; shift
scp -r "${BASE_OPTS[@]}" -P "$(port_of "$m")" -o ControlMaster=no -o ControlPath="$(sock_of "$m")" "root@$RHOST:$1" "$2"

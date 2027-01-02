#!/usr/bin/env bash
. /home/user/bin/_env.sh
m=$1; shift
ssh "${BASE_OPTS[@]}" -p "$(port_of "$m")" -o ControlMaster=no -o ControlPath="$(sock_of "$m")" root@$RHOST "$@"

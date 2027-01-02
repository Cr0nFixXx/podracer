# SSH-Hilfsskripte für die Render-Rechner (ohne Geheimnisse)

Kopie aus `/home/user/bin` (dort gehen sie bei jedem Reset verloren). Nach einem Reset: `mkdir -p /home/user/bin && cp docs/verlauf/teil3/betrieb/ssh-helfer/*.sh /home/user/bin/ && chmod +x /home/user/bin/*.sh`, dann `sudo -n apt-get update && sudo -n apt-get install -y sshpass rsync`.

- `open.sh cpu|gpu`: öffnet die Master-Verbindung (`/tmp/ssh-cpu`, `/tmp/ssh-gpu`, 6 h). Das Passwort steht **nur** in der Umgebung: `SSHPASS=<Hex-ID>_<Suffix> ./open.sh gpu`. Steht die Verbindung schon, passiert nichts. Ein erster Versuch am CPU-Rechner wurde einmal abgelehnt, der zweite ging durch: dann einfach noch einmal.
- `r.sh cpu|gpu <Befehl>`: Befehl auf dem Rechner ausführen (über den Master, kein Passwort nötig).
- `put.sh cpu|gpu <lokal> <entfernt>` und `get.sh cpu|gpu <entfernt> <lokal>`: Dateien per `scp` über den Master. Verzeichnisse als Ganzes übertragen (`get.sh gpu /root/out/x /tmp/`), nicht mit `/.` am Ende.
- Hosts und Ports stehen in `_env.sh` (`connect0.k-obs.com`, CPU 22812, GPU 22823). Zugangsdaten nie in Dateien oder Commits.

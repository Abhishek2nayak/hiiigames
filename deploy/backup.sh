#!/bin/sh
# Writes one compressed copy of the database a day. A copy only gets its final name once it is complete.
while true; do
  name="/backups/hiii-$(date -u +%Y-%m-%d-%H%M).dump"
  if pg_dump -h db -U hiii -d hiii -Fc -f "$name.part"; then
    mv "$name.part" "$name" && echo "Saved $name"
    find /backups -name 'hiii-*.dump' -mtime +14 -delete
    sleep 86400
  else
    echo "Backup failed, trying again in 5 minutes" >&2
    sleep 300
  fi
done

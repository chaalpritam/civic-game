#!/usr/bin/env bash
# Run a project-local PostgreSQL 16 without Docker, using the installed binaries
# (e.g. Homebrew postgresql@16). Data lives in .local/postgres (git-ignored).
# Matches docker-compose.yml: postgres://civic:civic@localhost:54329/civic
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DATA="$ROOT/.local/postgres"
PORT=54329
BIN="$(dirname "$(command -v pg_ctl || echo /opt/homebrew/opt/postgresql@16/bin/pg_ctl)")"

case "${1:-start}" in
  start)
    if [ ! -d "$DATA" ]; then
      mkdir -p "$ROOT/.local"
      "$BIN/initdb" -D "$DATA" -U civic --auth=trust >/dev/null
      echo "Initialised $DATA"
    fi
    "$BIN/pg_ctl" -D "$DATA" -l "$ROOT/.local/postgres.log" -o "-p $PORT -k /tmp" -w start >/dev/null
    "$BIN/psql" -h localhost -p $PORT -U civic -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='civic'" | grep -q 1 \
      || "$BIN/createdb" -h localhost -p $PORT -U civic civic
    echo "PostgreSQL running on localhost:$PORT (database: civic)"
    ;;
  stop)
    "$BIN/pg_ctl" -D "$DATA" -w stop >/dev/null && echo "PostgreSQL stopped"
    ;;
  status)
    "$BIN/pg_ctl" -D "$DATA" status
    ;;
  *)
    echo "usage: $0 [start|stop|status]" >&2
    exit 1
    ;;
esac

#!/usr/bin/env bash
set -Eeuo pipefail

: "${POSTGRES_USER:?POSTGRES_USER wajib diisi}"
: "${POSTGRES_PASSWORD:?POSTGRES_PASSWORD wajib diisi}"
: "${POSTGRES_DB:?POSTGRES_DB wajib diisi}"
: "${ADMIN_USERNAME:?ADMIN_USERNAME wajib diisi}"
: "${ADMIN_PASSWORD:?ADMIN_PASSWORD wajib diisi}"

if [[ ! "$POSTGRES_USER" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]] || [[ ! "$POSTGRES_DB" =~ ^[A-Za-z_][A-Za-z0-9_]*$ ]]; then
  echo "POSTGRES_USER dan POSTGRES_DB hanya boleh berisi huruf, angka, dan underscore." >&2
  exit 1
fi

PG_BIN="$(pg_config --bindir)"
mkdir -p "$PGDATA" /var/run/postgresql
chown -R postgres:postgres "$PGDATA" /var/run/postgresql
chmod 700 "$PGDATA"

if [[ ! -s "$PGDATA/PG_VERSION" ]]; then
  password_file="$(mktemp)"
  printf '%s' "$POSTGRES_PASSWORD" > "$password_file"
  chown postgres:postgres "$password_file"
  chmod 600 "$password_file"
  gosu postgres "$PG_BIN/initdb" -D "$PGDATA" --username="$POSTGRES_USER" --pwfile="$password_file" --auth-host=scram-sha-256 --auth-local=trust
  rm -f "$password_file"
  printf "listen_addresses = '127.0.0.1'\nport = 5432\npassword_encryption = 'scram-sha-256'\n" >> "$PGDATA/postgresql.conf"
fi

gosu postgres "$PG_BIN/postgres" -D "$PGDATA" &
postgres_pid=$!

shutdown() {
  if kill -0 "$postgres_pid" 2>/dev/null; then
    gosu postgres "$PG_BIN/pg_ctl" -D "$PGDATA" -m fast stop >/dev/null 2>&1 || true
  fi
}
trap shutdown EXIT INT TERM

for _ in $(seq 1 45); do
  if gosu postgres "$PG_BIN/pg_isready" -h 127.0.0.1 -p 5432 -U "$POSTGRES_USER" >/dev/null 2>&1; then
    break
  fi
  sleep 1
done

if ! gosu postgres "$PG_BIN/pg_isready" -h 127.0.0.1 -p 5432 -U "$POSTGRES_USER" >/dev/null 2>&1; then
  echo "PostgreSQL gagal siap dalam batas waktu." >&2
  exit 1
fi

if ! gosu postgres "$PG_BIN/psql" -U "$POSTGRES_USER" -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='$POSTGRES_DB'" | grep -q 1; then
  gosu postgres "$PG_BIN/createdb" -U "$POSTGRES_USER" "$POSTGRES_DB"
fi

export DB_HOST=127.0.0.1 DB_PORT=5432
node server/index.js &
app_pid=$!
wait "$app_pid"

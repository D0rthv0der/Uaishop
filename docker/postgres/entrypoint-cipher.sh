#!/bin/sh
set -eu

CIPHER=/var/lib/postgresql/cipher
PLAIN=/var/lib/postgresql/plain
KEY="${POSTGRES_DISK_KEY:-}"

mkdir -p "$CIPHER" "$PLAIN"
chown postgres:postgres "$CIPHER" "$PLAIN" || true

subir() {
  export PGDATA="$1"
  if [ "$#" -eq 1 ]; then
    shift
    set -- postgres
  else
    shift
  fi
  exec docker-entrypoint.sh "$@"
}

preparar_fuse() {
  if [ ! -e /dev/fuse ]; then
    echo "[uaishop] /dev/fuse ausente. O disco cifrado não sobe neste host." >&2
    exit 1
  fi
  if ! grep -q '^user_allow_other' /etc/fuse.conf 2>/dev/null; then
    echo 'user_allow_other' >> /etc/fuse.conf
  fi
}

gravar_chave() {
  umask 077
  passfile=$(mktemp)
  printf '%s' "$KEY" > "$passfile"
}

montar() {
  preparar_fuse
  gravar_chave
  setsid gocryptfs -passfile "$passfile" -allow_other -nosyslog -q "$CIPHER" "$PLAIN" \
    >/tmp/gocryptfs.log 2>&1 < /dev/null &
  i=0
  while [ "$i" -lt 50 ]; do
    if mountpoint -q "$PLAIN"; then
      rm -f "$passfile"
      return 0
    fi
    i=$((i + 1))
    sleep 0.1
  done
  rm -f "$passfile"
  echo "[uaishop] A cifra do disco não montou." >&2
  exit 1
}

if [ -f "$CIPHER/gocryptfs.conf" ]; then
  if [ "${#KEY}" -lt 16 ]; then
    echo "[uaishop] POSTGRES_DISK_KEY ausente. O disco já está cifrado." >&2
    exit 1
  fi
  montar
  chown postgres:postgres "$PLAIN" || true
  echo "[uaishop] Disco do PostgreSQL cifrado." >&2
  subir "$PLAIN" "$@"
fi

if [ -f "$CIPHER/PG_VERSION" ]; then
  echo "[uaishop] Volume antigo sem cifra. Mantido assim para não perder o banco." >&2
  subir "$CIPHER" "$@"
fi

if [ "${#KEY}" -ge 16 ]; then
  preparar_fuse
  gravar_chave
  gocryptfs -init -q -passfile "$passfile" -- "$CIPHER"
  rm -f "$passfile"
  chown -R postgres:postgres "$CIPHER" || true
  montar
  chown postgres:postgres "$PLAIN" || true
  echo "[uaishop] Disco do PostgreSQL cifrado." >&2
  subir "$PLAIN" "$@"
fi

echo "[uaishop] POSTGRES_DISK_KEY ausente ou curta. Volume novo não sobe sem cifra." >&2
exit 1

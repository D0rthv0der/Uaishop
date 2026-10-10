#!/bin/sh
set -eu

if [ "$(id -u)" -ne 0 ]; then
  echo "[uaishop] Execute este script como root, no servidor Linux." >&2
  exit 1
fi

if ! command -v ufw >/dev/null 2>&1; then
  echo "[uaishop] O ufw não está instalado." >&2
  exit 1
fi

ufw default deny incoming
ufw default allow outgoing
ufw allow 22/tcp
ufw allow 80/tcp
ufw allow 443/tcp
ufw deny 3000/tcp
ufw deny 5432/tcp
ufw --force enable
ufw status verbose

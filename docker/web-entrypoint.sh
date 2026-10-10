#!/bin/sh
set -eu
mkdir -p /app/data/uploads
chown node:node /app/data/uploads
cd /app

if [ -z "${MIGRATION_DATABASE_URL:-}" ] || [ -z "${APP_DB_PASSWORD:-}" ] || [ -z "${DATABASE_URL:-}" ]; then
  echo "[uaishop] Faltam DATABASE_URL, MIGRATION_DATABASE_URL ou APP_DB_PASSWORD." >&2
  exit 1
fi

app_url="$DATABASE_URL"
export DATABASE_URL="$MIGRATION_DATABASE_URL"

exec runuser -u node --preserve-environment -- \
  sh -c 'node scripts/prisma-boot.js && node scripts/grant-app-role.js && unset MIGRATION_DATABASE_URL APP_DB_PASSWORD && export DATABASE_URL="$1" && exec npm start' \
  sh "$app_url"

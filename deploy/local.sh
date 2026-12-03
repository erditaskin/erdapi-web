#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
umask 077
if [ ! -f .env ]; then
  {
    printf '%s\n' 'EVOPANEL_USERNAME=admin'
    printf 'EVOPANEL_PASSWORD=%s\n' "$(openssl rand -hex 20)"
    printf 'EVOPANEL_DB_PASSWORD=%s\n' "$(openssl rand -hex 32)"
  } > .env
fi
grep -q '^EVOPANEL_EMAIL=' .env || printf '%s\n' 'EVOPANEL_EMAIL=admin@evopanel.test' >> .env
grep -q '^EVOPANEL_AUTH_DB_PASSWORD=' .env || printf 'EVOPANEL_AUTH_DB_PASSWORD=%s\n' "$(openssl rand -hex 32)" >> .env
grep -q '^EVOPANEL_SIGNING_SECRET=' .env || printf 'EVOPANEL_SIGNING_SECRET=%s\n' "$(openssl rand -hex 32)" >> .env
set -a
. ./.env
set +a
docker compose --project-directory ../erdapi-api exec -T -e EVOPANEL_DB_PASSWORD postgres \
  psql -Xq -v ON_ERROR_STOP=1 -U masterland -d postgres < deploy/grants.sql
docker compose --project-directory ../erdapi-api exec -T -e EVOPANEL_AUTH_DB_PASSWORD postgres \
  psql -Xq -v ON_ERROR_STOP=1 -U masterland -d postgres < deploy/admin-schema.sql
docker compose --project-directory ../erdapi-api exec -T postgres \
  psql -Xq -v ON_ERROR_STOP=1 -v production=false -U masterland -d evopanel_local < deploy/apps.sql
docker compose up -d --build

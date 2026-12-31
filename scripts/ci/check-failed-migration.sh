#!/usr/bin/env bash
# A migration that fails must stop the deploy and leave the running API alone, and
# a migration that succeeds must not take the running API out of rotation either.
# Runs against an already started compose.dev.yml stack: check-failed-migration.sh postgres|mariadb
set -euo pipefail

database="$1"
compose=(docker compose --profile "$database" -f compose.dev.yml)
password=development-only-database-password

sql() {
  if [ "$database" = postgres ]; then
    "${compose[@]}" exec -T postgres psql --username=go_lang_starter --dbname=go_lang_starter_dev --set=ON_ERROR_STOP=1 --quiet --command="$1"
  else
    "${compose[@]}" exec -T mariadb mariadb --user=go_lang_starter --password="$password" go_lang_starter_dev --execute="$1"
  fi
}

# Same order as a deploy: the new version migrates in a container of its own first.
migrate() {
  "${compose[@]}" run --rm --no-deps --env MODULES_ENABLED=analytics "migrate-$database"
}

still_serving() {
  test "$("${compose[@]}" ps --quiet "api-$database")" = "$running"
  for path in readyz api/v1/public/content/en/; do
    code="$(curl --silent --output /dev/null --write-out '%{http_code}' "http://127.0.0.1:8080/$path")"
    test "$code" = 200 || { echo "$1: /$path answers $code"; exit 1; }
  done
}

running="$("${compose[@]}" ps --quiet "api-$database")"
test -n "$running"
still_serving "before"

# Undo one migration and put something in its way.
sql "DROP TABLE analytics_page_views; DROP TABLE goose_analytics_version; CREATE TABLE analytics_page_views (in_the_way INT);"
if migrate; then
  echo "The migration should have failed."
  exit 1
fi
still_serving "after a failed migration"

sql "DROP TABLE analytics_page_views;"
migrate
still_serving "after a successful migration"
echo "The running API kept serving."

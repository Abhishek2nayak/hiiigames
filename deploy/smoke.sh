#!/bin/bash
# Builds and starts the whole production setup with test values, then checks that it answers. Used by CI.
# Needs ports 80 and 443, and about 8 GB of disk.
set -euo pipefail
cd "$(dirname "$0")"
settings=$(mktemp)
hash=$(docker run --rm caddy:2-alpine caddy hash-password --plaintext reviewpass)
cat > "$settings" <<EOF
SITE_HOST=hiii.localhost
STUDIO_HOST=studio.hiii.localhost
API_HOST=api.hiii.localhost
GAMES_HOST=games.localhost
DB_PASSWORD=testpassword123
AUTH_SECRET=0123456789abcdef0123456789abcdef0123456789abcdef
INTERNAL_KEY=abcdefabcdefabcdef
RESEND_API_KEY=not_a_real_key
EMAIL_FROM=hiiigames <hello@example.com>
STORAGE_URL=http://bucket:9000/hiii
STORAGE_KEY_ID=testkey
STORAGE_SECRET=testsecret123
STORAGE_REGION=us-east-1
REVIEW_PASSWORD_HASH='$hash'
EOF
compose() { docker compose -p hiiismoke --env-file "$settings" -f compose.yaml -f smoke.yaml "$@"; }
finish() { code=$?; [ $code = 0 ] || compose logs --tail 60; compose down -v; rm -f "$settings"; exit $code; }
trap finish EXIT

compose up -d --build --wait
expect() {
  local got
  got=$(curl -sk -m 20 -o /dev/null -w '%{http_code}' --resolve "*:443:127.0.0.1" "${@:2}" || true)
  echo "$got ${*:2}"
  [ "$got" = "$1" ]
}
expect 200 https://hiii.localhost/
expect 200 https://hiii.localhost/game/three-dots
expect 200 https://hiii.localhost/api/v1/games
expect 200 https://studio.hiii.localhost/signin
expect 401 https://studio.hiii.localhost/review
expect 401 https://studio.hiii.localhost/review.data
expect 200 -u review:reviewpass https://studio.hiii.localhost/review
expect 200 https://api.hiii.localhost/healthz
expect 404 https://api.hiii.localhost/api/v1/games
docker images --format '{{.Repository}} {{.Size}}' | grep hiiismoke
echo "Everything answers."

#!/usr/bin/env bash
# Runs the site image and checks that it answers like Cloudflare Pages did
# (.arch/0005): status, Cache-Control and Content-Type per path.
#   deploy/test.sh patro-web        # an image name or id
set -euo pipefail

image=${1:?usage: deploy/test.sh <image>}
docker=${DOCKER:-docker}
port=${PORT:-18080}

id=$($docker run -d --rm --read-only --tmpfs /tmp -p "127.0.0.1:$port:8080" "$image")
trap '$docker stop -t 1 "$id" >/dev/null' EXIT
for _ in $(seq 50); do
  curl -sf "http://127.0.0.1:$port/healthz" >/dev/null && break
  sleep 0.1
done

fail=0
# path  status  Cache-Control  Content-Type prefix  body must contain
check() {
  local path=$1 status=$2 cache=$3 type=$4 body=${5:-}
  local out headers got_status got_cache got_type
  out=$(mktemp)
  headers=$(curl -s -D - -o "$out" "http://127.0.0.1:$port$path")
  got_status=$(head -1 <<<"$headers" | awk '{print $2}')
  got_cache=$(grep -i '^cache-control:' <<<"$headers" | cut -d' ' -f2- | tr -d '\r' || true)
  got_type=$(grep -i '^content-type:' <<<"$headers" | cut -d' ' -f2- | tr -d '\r' || true)
  if [[ $got_status != "$status" || $got_cache != "$cache" || $got_type != "$type"* ]] \
    || { [[ -n $body ]] && ! grep -q "$body" "$out"; }; then
    echo "FAIL $path: $got_status | $got_cache | $got_type (want $status | $cache | $type${body:+ | $body})"
    fail=1
  else
    echo "ok   $path"
  fi
  rm -f "$out"
}

html="public, max-age=300"
hour="public, max-age=3600"
year="public, max-age=31536000, immutable"

check /                     200 "$html" "text/html" 'lang="ne"'
check /en                   200 "$html" "text/html" 'lang="en"'
check /2083/09              200 "$html" "text/html"
check /2083/09/07           200 "$html" "text/html"
check /en/2083/09/07        200 "$html" "text/html" 'lang="en"'
check /2083                 200 "$html" "text/html"
check /festivals            200 "$html" "text/html"
check /2099/01/01           404 "$html" "text/html" 'lang="ne"'
check /en/nope              404 "$html" "text/html" 'lang="en"'
check /data/manifest.json   200 "$hour" "application/json"
check /data/range.json      200 "$hour" "application/json"
check /festivals.ics        200 "$hour" "text/calendar; charset=utf-8" "BEGIN:VCALENDAR"
check /holidays.ics         200 "$hour" "text/calendar; charset=utf-8" "BEGIN:VCALENDAR"
check /fonts/patro-display-deva.woff2 200 "$year" "font/woff2"

# No redirect to a trailing slash, and gzip from the prebuilt files.
loc=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port/2083/09/")
[[ $loc == 200 || $loc == 404 ]] || { echo "FAIL /2083/09/ answered $loc"; fail=1; }
enc=$(curl -s -H 'Accept-Encoding: gzip' -D - -o /dev/null "http://127.0.0.1:$port/" | grep -i '^content-encoding:' | tr -d '\r' || true)
[[ ${enc,,} == "content-encoding: gzip" ]] && echo "ok   gzip" || { echo "FAIL no gzip on /"; fail=1; }
nosniff=$(curl -s -D - -o /dev/null "http://127.0.0.1:$port/2099/01/01" | grep -ci '^x-content-type-options: nosniff' || true)
[[ $nosniff == 1 ]] && echo "ok   nosniff" || { echo "FAIL no nosniff on a 404"; fail=1; }

exit $fail

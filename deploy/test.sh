#!/usr/bin/env bash
# Runs the site image and checks that it answers like Cloudflare Pages did
# (.arch/0005): status, Cache-Control and Content-Type per path, and the
# redirects on 400bc.com.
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

check /calendar             200 "$html" "text/html" 'lang="ne"'
check /calendar/en          200 "$html" "text/html" 'lang="en"'
check /calendar/2083/09     200 "$html" "text/html"
check /calendar/2083/09/07  200 "$html" "text/html"
check /calendar/en/2083/09/07 200 "$html" "text/html" 'lang="en"'
check /calendar/2083        200 "$html" "text/html"
check /calendar/festivals   200 "$html" "text/html"
check /calendar/2099/01/01  404 "$html" "text/html" 'lang="ne"'
check /calendar/en/nope     404 "$html" "text/html" 'lang="en"'
check /calendar/data/manifest.json 200 "$hour" "application/json"
check /calendar/data/range.json    200 "$hour" "application/json"
check /calendar/festivals.ics      200 "$hour" "text/calendar; charset=utf-8" "BEGIN:VCALENDAR"
check /calendar/holidays.ics       200 "$hour" "text/calendar; charset=utf-8" "BEGIN:VCALENDAR"
check /calendar/fonts/patro-display-deva.woff2 200 "$year" "font/woff2"
check /calendar/sitemap.xml 200 "$html" "text/xml" "https://400bc.com/calendar/2083/09/07"
check /robots.txt           200 "$html" "text/plain" "Sitemap: https://400bc.com/calendar/sitemap.xml"
check /robots.txt           200 "$html" "text/plain" "Sitemap: https://400bc.com/land/sitemap.xml"
check /land                 200 "$html" "text/html" 'lang="ne"'
check /land/en              200 "$html" "text/html" 'lang="en"'
check /land/ropani-to-square-feet 200 "$html" "text/html" "५,४७६"
check /land/en/ropani-to-square-feet 200 "$html" "text/html" "5,476"
check /land/en/bigha-to-kattha    200 "$html" "text/html" "20 kattha"
check /land/nope            404 "$html" "text/html" "404"
check /land/sitemap.xml     200 "$html" "text/xml" "https://400bc.com/land/en/ropani-to-square-feet"
check /nope                 404 "$html" "text/html"
check /                     200 "$html" "text/html" "Nepali Patro"
check /index.html           404 "$html" "text/html"

# Redirects: /patro to the calendar (permanent).
redirect() {
  local path=$1 status=$2 location=$3 got
  got=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "http://127.0.0.1:$port$path")
  if [[ $got == "$status http://127.0.0.1:$port$location" ]]; then echo "ok   $path -> $location"; else echo "FAIL $path: $got (want $status $location)"; fail=1; fi
}
redirect /patro             301 /calendar
redirect /patro/2083/09     301 /calendar/2083/09

# No redirect to a trailing slash, and gzip from the prebuilt files.
loc=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port/calendar/2083/09")
[[ $loc == 200 ]] || { echo "FAIL /calendar/2083/09 answered $loc"; fail=1; }
enc=$(curl -s -H 'Accept-Encoding: gzip' -D - -o /dev/null "http://127.0.0.1:$port/calendar" | grep -i '^content-encoding:' | tr -d '\r' || true)
[[ ${enc,,} == "content-encoding: gzip" ]] && echo "ok   gzip" || { echo "FAIL no gzip on /calendar"; fail=1; }
nosniff=$(curl -s -D - -o /dev/null "http://127.0.0.1:$port/calendar/2099/01/01" | grep -ci '^x-content-type-options: nosniff' || true)
[[ $nosniff == 1 ]] && echo "ok   nosniff" || { echo "FAIL no nosniff on a 404"; fail=1; }

exit $fail

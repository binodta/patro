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

html="public, max-age=300, stale-if-error=86400"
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
# The installed app (.arch/0022): its worker is never cached; its manifests.
check /sw.js                200 "no-cache" "application/javascript" "const PRECACHE"
check /manifest.webmanifest 200 "$html" "application/manifest+json" '"start_url": "/calendar"'
check /manifest-en.webmanifest 200 "$html" "application/manifest+json" '"start_url": "/calendar/en"'
check /about                200 "$html" "text/html" 'lang="ne"'
check /about/en             200 "$html" "text/html" "data-save"
check /calendar/data/range.json    200 "$hour" "application/json"
check /calendar/festivals.ics      200 "$hour" "text/calendar; charset=utf-8" "BEGIN:VCALENDAR"
check /calendar/holidays.ics       200 "$hour" "text/calendar; charset=utf-8" "BEGIN:VCALENDAR"
check /calendar/fonts/patro-display-deva.woff2 200 "$year" "font/woff2"
# A missing hashed asset is never cached: it may exist a moment later.
check /_astro/missing.js    404 "no-store" "text/html"
check /calendar/_astro/missing.js 404 "no-store" "text/html"
check /calendar/sitemap.xml 200 "$html" "text/xml" "<loc>https://400bc.com/calendar/2083/09</loc>"
check /robots.txt           200 "$html" "text/plain" "Sitemap: https://400bc.com/calendar/sitemap.xml"
check /robots.txt           200 "$html" "text/plain" "Sitemap: https://400bc.com/sitemap.xml"
check /robots.txt           200 "$html" "text/plain" "Sitemap: https://400bc.com/sitemap-index.xml"
check /sitemap.xml          200 "$html" "text/xml" "https://400bc.com/land/en/ropani-to-square-feet"
check /sitemap.xml          200 "$html" "text/xml" "<lastmod>"
check /sitemap-index.xml    200 "$html" "text/xml" "<sitemap><loc>https://400bc.com/calendar/sitemap.xml</loc><lastmod>"
check /calendar/sitemap.xml 200 "$html" "text/xml" "<lastmod>"
check /land                 200 "$html" "text/html" 'lang="ne"'
check /land/en              200 "$html" "text/html" 'lang="en"'
check /land/ropani-to-square-feet 200 "$html" "text/html" "५,४७६"
check /land/en/ropani-to-square-feet 200 "$html" "text/html" "5,476"
check /land/en/bigha-to-kattha    200 "$html" "text/html" "20 kattha"
check /land/nope            404 "$html" "text/html" "404"
check /kundali/en           200 "$html" "text/html" "Trial version"
check /privacy              200 "$html" "text/html" 'lang="ne"'
check /privacy/en           200 "$html" "text/html" "no cookies of its own"
# The widgets (.arch/0019): their page, and the embeds other sites frame.
embed="public, max-age=3600, stale-while-revalidate=86400, stale-if-error=86400"
check /widgets              200 "$html" "text/html" 'lang="ne"'
check /widgets/en           200 "$html" "text/html" "embed/gold/en"
check /embed/date           200 "$embed" "text/html" 'name="robots" content="noindex"'
check /embed/date/en        200 "$embed" "text/html" 'lang="en"'
check /embed/gold           200 "$embed" "text/html" "data-gold-embed"
check /embed/gold/en        200 "$embed" "text/html" "400bc.com"
# Every tool answers in both languages (.arch/0008).
for tool in preeti unicode-to-preeti unicode words gold forex fuel tax salary emi units photo pdf compress pdf-form remit vat fd fuel-cost bmi time nepali-numbers romanize nepali-date-words share ipo gpa cgpa nea vehicle-tax bus-fare license kundali loksewa alerts; do
  check "/$tool"            200 "$html" "text/html" 'lang="ne"'
  check "/$tool/en"         200 "$html" "text/html" 'lang="en"'
done
worker=$(ls apps/tools/dist/_astro 2>/dev/null | grep -m1 '^pdf.worker.*\.mjs$' || true)
[[ -n $worker ]] && check "/_astro/$worker" 200 "$year" "text/javascript"
check /words/en             200 "$html" "text/html" "one lakh twenty-five thousand"
check /preeti               200 "$html" "text/html" "नेपाल सुन्दर देश हो"
check /unicode-to-preeti    200 "$html" "text/html" 'data-convert="topreeti"'
check /salary/en            200 "$html" "text/html" "Take-home pay a month"
check /license/en/ak        200 "$html" "text/html" "pass mark at 60"
check /license/b            200 "$html" "text/html" 'lang="ne"'
check /license/ak.json      200 "$html" "application/json" '"questions"'
sign=$(ls apps/tools/dist/license/signs 2>/dev/null | head -1 || true)
[[ -n $sign ]] && check "/license/signs/$sign" 200 "$year" "image/png"
check /loksewa/en/psc-kharidar 200 "$html" "text/html" "p. 2, note 11"
check /loksewa/psc-kharidar 200 "$html" "text/html" "द्रष्टव्य ११"
check /loksewa/en/koshi-staff-nurse 200 "$html" "text/html" "Mental Health Nursing"
check /loksewa/psc-kharidar.ne.json 200 "$html" "application/json" '"negative":0.2'
check /nope                 404 "$html" "text/html"
check /                     200 "$html" "text/html" "Nepali Patro"
check /en                   200 "$html" "text/html" "theme-switch"
check /gold/en              200 "$html" "text/html" "theme-switch"
check /en                   200 "$html" "text/html" "Income tax"
check /index.html           404 "$html" "text/html"

# The price proxies: today's JSON, or a gateway error if the publisher is
# down and nothing is cached yet. Never a 404, an HTML page or a POST.
for api in gold forex fuel alerts incidents; do
  got=$(curl -s -o /dev/null -w '%{http_code} %{content_type}' --max-time 30 "http://127.0.0.1:$port/api/$api")
  case $got in
    "200 application/json"*) echo "ok   /api/$api" ;;
    # Our own failures: no such location, or our 404 page. Anything else
    # is the source's answer (CI runs abroad, where a source may refuse).
    404\ *|000\ *) echo "FAIL /api/$api: $got (want the source's answer)"; fail=1 ;;
    *) echo "ok   /api/$api (the source answered $got)" ;;
  esac
done
post=$(curl -s -o /dev/null -w '%{http_code}' -X POST "http://127.0.0.1:$port/api/gold")
if [[ $post == 403 ]]; then echo "ok   POST /api/gold refused"; else echo "FAIL POST /api/gold: $post (want 403)"; fail=1; fi

# Redirects: /patro to the calendar (permanent).
redirect() {
  local path=$1 status=$2 location=$3 got
  got=$(curl -s -o /dev/null -w '%{http_code} %{redirect_url}' "http://127.0.0.1:$port$path")
  if [[ $got == "$status http://127.0.0.1:$port$location" ]]; then echo "ok   $path -> $location"; else echo "FAIL $path: $got (want $status $location)"; fail=1; fi
}
redirect /patro             301 /calendar
redirect /patro/2083/09     301 /calendar/2083/09
# The earlier site's addresses, still in search engines (.arch/0006).
redirect /ne                301 /
redirect /ne/about          301 /about
redirect /ne/status         301 /
redirect /ne/crawler        301 /
redirect "/ne/search?q=x"   301 /
redirect /ne/privacy        301 /privacy
redirect /en/privacy        301 /privacy/en
redirect /en/about          301 /about/en
redirect /en/status         301 /en
redirect /en/crawler        301 /en
redirect "/en/search?q=x"   301 /en
redirect /ne/gold           301 /gold
redirect /ne/calendar       301 /calendar
redirect /en/gold           301 /gold/en
redirect /en/calendar       301 /calendar/en
redirect /ne/no-such-page   301 /
redirect /en/no-such-page   301 /en
redirect /ne/a/b            301 /
# A question's short address, from the map built with the site (its first
# question in each language, whichever are published).
map=apps/tools/dist-nginx/loksewa-short.map
for base in /loksewa/q/ /loksewa/en/q/; do
  read -r short full < <(grep "^$base" "$map" | head -1)
  redirect "$short" 301 "${full%;}"
done
check /loksewa/q/999999     404 "$html" "text/html"
# One address per page: no trailing slash (the canonical form).
redirect /calendar/         301 /calendar
redirect /calendar/2083/09/ 301 /calendar/2083/09
redirect /gold/en/          301 /gold/en
redirect /en/               301 /en

# No redirect to a trailing slash, and gzip from the prebuilt files.
loc=$(curl -s -o /dev/null -w '%{http_code}' "http://127.0.0.1:$port/calendar/2083/09")
[[ $loc == 200 ]] || { echo "FAIL /calendar/2083/09 answered $loc"; fail=1; }
enc=$(curl -s -H 'Accept-Encoding: gzip' -D - -o /dev/null "http://127.0.0.1:$port/calendar" | grep -i '^content-encoding:' | tr -d '\r' || true)
[[ ${enc,,} == "content-encoding: gzip" ]] && echo "ok   gzip" || { echo "FAIL no gzip on /calendar"; fail=1; }
# Only the embeds may be framed by other sites; every other page only by 400bc.com.
frames() {
  local path=$1 want=$2 got
  got=$(curl -s -D - -o /dev/null "http://127.0.0.1:$port$path" | grep -i '^content-security-policy:' | cut -d' ' -f2- | tr -d '\r' || true)
  if [[ $got == "$want" ]]; then echo "ok   frames $path"; else echo "FAIL frames $path: '$got' (want '$want')"; fail=1; fi
}
frames /embed/date    ""
frames /embed/gold/en ""
frames /widgets       "frame-ancestors 'self'"
frames /calendar      "frame-ancestors 'self'"
frames /gold          "frame-ancestors 'self'"
nosniff=$(curl -s -D - -o /dev/null "http://127.0.0.1:$port/calendar/2099/01/01" | grep -ci '^x-content-type-options: nosniff' || true)
[[ $nosniff == 1 ]] && echo "ok   nosniff" || { echo "FAIL no nosniff on a 404"; fail=1; }

exit $fail

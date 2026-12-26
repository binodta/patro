# 400bc.com as an image for the hh-ktm cluster (.arch/0005): the calendar at
# /calendar, and the home page and the other tools at the root (.arch/0008).
# Build from the repo root after `npm run build`:
#   docker build -f deploy/Dockerfile -t patro-web .
# The site is built and tested before this, by CI; the image only serves it.
FROM docker.io/nginxinc/nginx-unprivileged:1.30.6-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY apps/tools/dist-nginx/loksewa-short.map /etc/nginx/loksewa-short.map
COPY --chmod=755 deploy/resolver.sh /docker-entrypoint.d/05-resolver.sh
COPY apps/tools/dist /usr/share/nginx/html/
COPY apps/web/dist /usr/share/nginx/html/calendar
LABEL org.opencontainers.image.source="https://github.com/binodta/patro"
EXPOSE 8080

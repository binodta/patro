# The calendar as an image for the hh-ktm cluster, served at 400bc.com/calendar
# (.arch/0005). Build from the repo root after `npm run build`:
#   docker build -f deploy/Dockerfile -t patro-web .
# The site is built and tested before this, by CI; the image only serves it.
FROM docker.io/nginxinc/nginx-unprivileged:1.30.6-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY apps/web/dist /usr/share/nginx/html/calendar
# 400bc.com's own home page (.arch/0007), written by apps/web/scripts/home.mjs.
COPY apps/web/root/index.html /usr/share/nginx/html/index.html
LABEL org.opencontainers.image.source="https://github.com/binodta/patro"
EXPOSE 8080

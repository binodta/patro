# 400bc.com as an image for the hh-ktm cluster (.arch/0005): the calendar at
# /calendar, the land converter at /land (.arch/0008), the home page at /. Build from the repo root after `npm run build`:
#   docker build -f deploy/Dockerfile -t patro-web .
# The site is built and tested before this, by CI; the image only serves it.
FROM docker.io/nginxinc/nginx-unprivileged:1.30.6-alpine
COPY deploy/nginx.conf /etc/nginx/conf.d/default.conf
COPY apps/web/dist /usr/share/nginx/html/calendar
COPY apps/land/dist /usr/share/nginx/html/land
# 400bc.com's home page and robots.txt (.arch/0007), written by
# apps/web/scripts/home.mjs.
COPY apps/web/root/ /usr/share/nginx/html/
LABEL org.opencontainers.image.source="https://github.com/binodta/patro"
EXPOSE 8080

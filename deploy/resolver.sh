#!/bin/sh
# Copied to /docker-entrypoint.d/05-resolver.sh: before nginx starts, writes
# the pod's DNS servers (from /etc/resolv.conf) as nginx's resolver, for
# the /api/* price sources (deploy/nginx.conf). /tmp, because the pod's root
# filesystem is read-only.
set -eu
servers=$(awk '$1 == "nameserver" { if ($2 ~ ":") printf "[%s] ", $2; else printf "%s ", $2 }' /etc/resolv.conf)
echo "resolver ${servers:-1.1.1.1} valid=300s ipv6=off; resolver_timeout 5s;" > /tmp/nginx-resolver.conf

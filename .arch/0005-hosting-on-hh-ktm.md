# 0005: Host the calendar at 400bc.com/calendar on the hh-ktm k3s cluster, behind Cloudflare

Status: **accepted** (2026-12-22); Phase 1 in progress. This replaces
`.arch/0001` D6 (Cloudflare Pages) as the origin. The calendar lives at
**`400bc.com/calendar`** (Nepali) and **`400bc.com/calendar/en`** (English),
the owner's decision of 2026-12-22, so that 400bc.com can hold more tools
that share one site's standing in search. A subdomain (`patro.400bc.com`)
was planned first and dropped. Cloudflare stays in front as the CDN.

## Goal

patro is served at `https://400bc.com/calendar` from the owner's k3s node
(`hh-ktm`, the `hh-ktm-cluster` repo) instead of Cloudflare Pages. Every page
keeps its path under that prefix (`/calendar/2083/09/07`,
`/calendar/en/2083/09/07`), with the same headers, 404 pages, speed and
daily 18:16 UTC refresh. `400bc.com/` redirected to `/calendar` (302, so it
could become a page of its own; it now has, `.arch/0007`), and `/patro` and `/patro/*` redirect there
for good (301), for people who type the Nepali word. The app's update
check moves to `https://400bc.com/calendar/data/manifest.json`
(`.arch/0004`).

## What this is NOT

- **Not a server.** It is nginx serving the same static `apps/web/dist`. No
  runtime code, database, or state. `.arch/0001` §2 still holds.
- **Not a move off Cloudflare.** The DNS for 400bc.com is already on
  Cloudflare (`ligia`/`archer.ns.cloudflare.com`), and the apex record stays
  proxied. The home node is the origin, never the edge.
- **Not a hub page.** `400bc.com` answered every path with a Cloudflare 530
  (its old origin is gone), so the calendar's nginx takes the whole host for
  now. A later tool on 400bc.com gets its own, longer Ingress path; nothing
  here decides what it is.
- **Not built on the node.** GitHub Actions builds, tests and checks the byte
  budget as it does now. The node only pulls a finished image.
- **Not a change to the cluster's other apps.** It does not touch `hh-internal`, the
  databases, MinIO or the GitLab deploys. The only cluster-repo change is
  one cert-manager host alias.
- **Not a credential with cluster-wide access.** CI gets one SSH key that can
  only roll this one Deployment to a given image digest.

## Example

```
push to main (or 18:16 UTC daily)
  └─ GitHub Actions: npm ci → test → build → budget
       └─ docker build → ghcr.io/binodta/patro-web:<sha>  (public, ~10 MB)
            └─ ssh deploy@110.44.116.144 "sha256:3f9c…"     (forced command)
                 └─ kubectl -n hh-apps set image deploy/patro-web web=ghcr.io/binodta/patro-web@sha256:3f9c…
                      └─ rollout status (new pod ready, old pod stops: no gap)
                           └─ Cloudflare: purge the 400bc.com/calendar cache

GET https://400bc.com/calendar/2083/09
  Cloudflare edge ── hit → served from cache (most requests)
                 └─ miss → 110.44.116.144:443 → Traefik → patro-web:8080
                           nginx: /calendar/2083/09 → calendar/2083/09/index.html, Cache-Control: max-age=300
```

## Decisions

| # | Decision | Why |
|---|---|---|
| H1 | **Cloudflare proxies 400bc.com to the node and caches HTML at the edge for a day**, purged on every deploy | The node is one home machine on one ISP and one power line. It went down for days in 2026-12 (disk). With an edge copy, an origin outage of under a day stays invisible to visitors, and readers abroad get CDN speed. `scripts/today.ts` already corrects a stale "today" in the browser |
| H2 | **The image is nginx with `dist` baked in**, pinned by digest | Mirrors the cluster's rule of pinned images. The image is immutable, so a rollback is a re-pin. A gzipped `dist` is 7 MB (445 MB on disk is mostly block rounding over 14.3k files) |
| H3 | **GHCR, public package** | The site is public anyway. With no pull secret, an expired registry token cannot take it down. That exact failure stopped `hh-apps` after the 2026-12-21 reboot |
| H4 | **Push deploy over SSH with a forced-command key** (`restrict,command="/usr/local/bin/patro-deploy"`) | The kube API is not exposed, and the GitLab agent is gone. A forced command only accepts a `sha256:<64 hex>` argument and runs one `kubectl set image`. Actions shows the result of `rollout status` |
| H5 | **Namespace `hh-apps`**, like the cluster's other apps, with its own Deployment, Service, Ingress and NetworkPolicy | Follows the cluster's layout (`AGENTS.md`: a NetworkPolicy per service, non-root, requests and limits) |
| H6 | **TLS: Let's Encrypt via cert-manager, Cloudflare in Full (strict) mode** | The same issuer as every other host on the node. Needs `400bc.com` in cert-manager's `hostAliases` (the NAT loopback gotcha) |
| H7 | **The manifests, Dockerfile and nginx.conf live in this repo** under `deploy/` | The cluster repo does not hold app manifests (`AGENTS.md`: apps are deployed by CI). Version the manifests with the site they serve |

Rejected:
- **A pull-based rollout in the cluster** (a CronJob that polls GHCR, or Flux
  image automation). It has no inbound credential, but needs either a
  `:latest`-style tag, which breaks the pinning rule, or Flux's controllers
  (about 200 MB of RAM) for one static site.
- **Building in the cluster** (a CronJob runs `npm run build` into a PVC).
  The node has no registry dependency, but a 1 GB Node build would run daily
  on the node that serves the business apps. Tests and the budget would also
  have to run twice.
- **The node with no Cloudflare proxy.** The home IP would be exposed, there
  would be no CDN for readers abroad, and every node or ISP outage would be
  a site outage.

## Translating Cloudflare Pages behaviour to nginx

| Pages | nginx (`deploy/nginx.conf`) |
|---|---|
| `/2083/09` → `2083/09/index.html` (format directory, no trailing slash) | `try_files $uri $uri/index.html =404;` and `absolute_redirect off;` so a directory never gets a 301 to `/2083/09/` |
| `404.html` at the root, and `en/404.html` for `/en/*` | `error_page 404 /404.html;`, plus `location /en/ { error_page 404 /en/404.html; }` |
| `public/_headers` | The same values per location: HTML `max-age=300`; `/_astro/` and `/fonts/` a year, immutable; `/data/` and `*.ics` an hour, with `text/calendar` for `.ics`; `nosniff` and `Referrer-Policy` on all |
| Brotli and gzip at the edge | Cloudflare still compresses at the edge. The origin gzips on the fly for the few requests that miss the cache; no `.gz` copies are baked in, which would double the image's 14k files |

Edge cache rule (set 2026-12-23, "Cache pages, not the price proxies"): all of
`400bc.com` but `/api/*` and `/healthz` is eligible for cache (Cloudflare skips
HTML by default), and both the edge and the browser follow the origin's
`Cache-Control`. **Deviation from H1:** pages stay fresh at the edge for 5
minutes, not a day, because deploys are by hand and nothing purges the cache
yet: a day-old page would ask for hashed files the new image no longer has.
`stale-if-error=86400` keeps H1's point, a copy for a day while the node is
down. `/api/*` is left out so a source's error is never cached. `/data/*`
keeps its one-hour TTL, so the app's daily check gets fresh data with no purge.
Cloudflare's Web Analytics is disabled for 400bc.com (`/privacy` says no tracking).

## Kubernetes objects (`deploy/k8s/`)

- **Deployment `patro-web`**, 1 replica.
  - Rollout: `maxSurge: 1, maxUnavailable: 0`.
  - Image `nginxinc/nginx-unprivileged:<pinned>-alpine` + `dist`, UID 101, `readOnlyRootFilesystem` with `emptyDir` for `/tmp`, all capabilities dropped.
  - Resources: requests 10m CPU / 16Mi, limits 200m / 64Mi.
  - Readiness and liveness probes on `/404.html`.
- **Service `patro-web`** on port 8080.
- **Ingress** for the host `400bc.com`, path `/`: `ingressClassName: traefik`,
  `cert-manager.io/cluster-issuer: letsencrypt-prod`, and the
  `kube-system-https-redirect` middleware, as `core/minio/ingress.yaml` does.
- **NetworkPolicy**: ingress only from the `kube-system` namespace (Traefik) on 8080, and no egress.
- **Role `patro-deployer`**: `get` and `patch` on `deployments`, `resourceNames: [patro-web]`, in `hh-apps`, bound to a ServiceAccount. The forced-command script runs kubectl as that account, through a kubeconfig readable only by the `deploy` user.

## Implementation plan

Phase 1: serve from the node, deployed by hand. Ship this alone.
0. Move the site under `/calendar`: Astro `base: "/calendar"` and
   `site: "https://400bc.com"`, with `BASE` in `apps/web/src/lib/i18n.ts`
   for the language prefixes, the client scripts' fetches, the fallback 404
   page, the sitemap and robots.txt; the fonts in `global.css`; the
   subscribe links; the app's `BASE` in `apps/mobile/src/update.ts`. The
   home page title carries both searches: "नेपाली पात्रो २०८३: … | Nepali
   Patro" and "Nepali Calendar 2083 – Nepali Patro with Tithi & Holidays".

   The ICS `PRODID` and the event UIDs (`…@400bc.com`) stay. They are
   identifiers, not addresses, and changing them would duplicate events for
   anyone who has already subscribed.
1. `deploy/Dockerfile`, `deploy/nginx.conf`, `deploy/k8s/*.yaml`.
2. A test: run the image locally and `curl` a set of paths. Check the status
   code, `Cache-Control` and `Content-Type` for `/`, `/en`, `/2083/09`,
   `/2083/09/07`, `/2099/01/01` (the fallback 404), `/en/nope` (the English
   404), `/data/manifest.json` and `/festivals.ics`.
3. Build and push the image to GHCR by hand. Apply the manifests in the
   cluster through `scripts/ssh-tunnel.sh -b`.
4. In the cluster repo, add `400bc.com` to
   `core/configuration/cert-manager/values.yaml` `hostAliases`, and re-run
   `install.sh`. The certificate can only be issued after step 5's DNS
   change, since Let's Encrypt resolves the public name. Until then, test
   the origin with `curl --resolve 400bc.com:443:192.168.2.200 -k`.
5. Cloudflare DNS: point the apex `400bc.com` (A, proxied) at
   `110.44.116.144`, replacing the record whose origin is gone. SSL mode:
   Full (strict).
6. The cache rule (H1).

Phase 2: CI deploys (built 2026-12-22).
1. `deploy/k8s/deployer.yaml`: the `patro-deployer` ServiceAccount, its
   token Secret, and a Role with `get`, `watch` and `patch` on the
   `patro-web` Deployment only (plus `list` on Deployments, which `rollout
   status` needs). Checked with `kubectl auth can-i`: no other Deployment,
   no Secrets, no deletes, no new pods.
2. On the node: `hh-ktm-cluster/scripts/patro-deploy/install.sh` writes
   `~/patro-deploy/{deploy.sh,kubeconfig}` and adds the CI key to
   `~/.ssh/authorized_keys` as `restrict,command="…/deploy.sh"`.
   **Deviation:** the plan named a separate `deploy` user, but `sudo` on
   the node needs a password, so the key sits in `bomzzn`'s account. It is
   still limited to the one command, with no shell, no port forwarding and
   no pty (all three checked on the node). The way back: create the user
   with `sudo`, move `~/patro-deploy` and the key line to it, and change
   `bomzzn@` in `image.yml`.
   `deploy.sh` accepts only `sha256:<64 lowercase hex>`, runs `set image`
   and `rollout status --timeout=180s`, and logs every call to
   `~/patro-deploy/deploy.log`.
3. `.github/workflows/image.yml` runs on push, daily at 18:16 UTC and by
   hand. The jobs are image (build, test, push), deploy (SSH with
   `DEPLOY_SSH_KEY`, the Cloudflare purge by prefix `400bc.com/calendar`,
   and a live check), and lighthouse (`deploy/lighthouse.mjs`: LCP under
   1.5 s and CLS under 0.05 on `/calendar` and `/calendar/2083/09`). The
   node's host keys are in `deploy/known_hosts`, checked against the
   node's own key files, so no secret is needed for them. A step whose
   secret is missing is skipped with a notice.
   **2026-12-28:** the purge is by host (`400bc.com`), since the home page
   and the tools live at the root too. Cloudflare's bot check answers the
   runners with `cf-mitigated: challenge`, which failed every run's live
   check, so a challenged page is asked of the origin directly
   (`--resolve` to the node, same certificate), and Lighthouse is skipped
   when the edge challenged. Only main deploys, the actions are pinned by
   commit, and no job but `image` can write packages. Setup and rollback
   steps: `deploy/README.md`.
4. After the first automatic deploy, the live digest is the source of
   truth. The digest in `deploy/k8s/deployment.yaml` is only the starting
   value for a fresh cluster.

Phase 3: tidy up.
- `CLAUDE.md` and `.arch/0001` D6 point here.
- The cluster repo's `AGENTS.md` lists `patro-web` among the `hh-apps`
  workloads, and adds 400bc.com to its domain list.
- `CLAUDE.md`, `README.md`, `package.json` and `.arch/0001` (the domain line,
  the Phase 1 checklist) say 400bc.com/calendar.

## Rollouts without dropped requests

The first rollouts answered 502 for a few seconds: the old pod stopped
before Traefik had taken it out of its endpoints. The pod now waits 5 s in
a `preStop` hook before nginx gets SIGQUIT (its graceful stop), within the
30 s grace period. Checked 2026-12-22: 342 requests at about 5 a second
across a `rollout restart`, all 200.

## External calls and failure

- **The node is down** (power, ISP or disk). Cloudflare serves its edge copy
  for up to a day. After that visitors get a Cloudflare 52x error. The app
  is unaffected: it has its bundled data, and its update check fails
  quietly (`.arch/0004`).
- **A deploy fails** (build, push, SSH or rollout). The old pod keeps
  serving, since `maxUnavailable: 0`, and the Actions run goes red. The
  next day's run retries. Roll back with `patro-deploy <previous digest>`.
- **GHCR is down at pull time.** The rollout times out and the old pod keeps
  serving. No pull secret can expire (H3).
- **The certificate fails to renew.** Cloudflare Full (strict) mode then
  rejects the origin. cert-manager renews 30 days ahead, and the cluster's
  existing alerting is its only monitor. If this repeats, the fallback is
  a Cloudflare Origin CA certificate (15 years) as the TLS secret.
- **Load:** nearly all requests are edge hits. The origin sees cache misses,
  purge refills (about 14k pages, filled lazily) and `/data/*` once an hour
  per edge location, all static file reads well within 200m CPU.

## Verification

- [ ] The local image test (Phase 1, step 2) passes in CI before every push.
- [ ] `curl -sI https://400bc.com/calendar/2083/09` shows `cf-cache-status: HIT` on a
      second request, and `max-age=300`.
- [ ] `/2099/01/01` and `/en/2099/01/01` render the Nepali and English
      fallback pages.
- [ ] The app on the phone (a release build) completes its update check
      against `https://400bc.com/calendar/data/manifest.json`, and
      `checked.json` is written.
- [ ] `https://400bc.com/` redirects to `/calendar`, and `/patro/2083/09`
      to `/calendar/2083/09`.
- [ ] A push to main is live within 5 minutes, with no failed requests
      during the rollout (`curl` in a loop).
- [ ] With `patro-web` scaled to 0, cached pages still load, and an
      uncached one gets a Cloudflare error, not a hang. Scale back to 1.
- [ ] `kubectl -n hh-apps top pod` shows patro-web well under its limits a
      day after launch.

## Decided by the owner (2026-12-22)

1. The GHCR package is **public** (H3).
2. A CI SSH key on the node, limited to the one deploy command, is
   accepted (H4).
3. **Cloudflare Pages is kept as a standby origin.** The Wrangler step
   stays in `deploy.yml` as a separate job that can be run by hand
   (`workflow_dispatch`), so switching the `patro` record to the Pages
   project is a DNS change, not a rebuild.
4. **The calendar moves to `400bc.com/calendar`** (replacing the
   `patro.400bc.com` plan), Nepali at `/calendar`, English at
   `/calendar/en`, and `400bc.com/` redirects to it.

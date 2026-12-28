# Deploying 400bc.com

Every push to main, and every day at 18:16 UTC, `.github/workflows/image.yml`
tests and builds the site, pushes the image to `ghcr.io/binodta/patro-web`,
and rolls it out on the hh-ktm node over SSH (`.arch/0005`). Nothing is
deployed until the key below is set: until then each run says "Not
deployed: DEPLOY_SSH_KEY is not set" in its summary and stays green.

## One-time setup

The key can do one thing on the node: point `patro-web` at an image digest.

1. On the node, as `bomzzn`, see whether a CI key is already there:
   `grep patro ~/.ssh/authorized_keys`. If it is, and you still have its
   private key, go to step 4.
2. Make a key with no passphrase, used only for this:
   `ssh-keygen -t ed25519 -N "" -f ~/patro-ci -C patro-ci`
3. Allow it for the deploy command only. Either re-run
   `scripts/patro-deploy/install.sh` from the hh-ktm-cluster repo with this
   key, or add one line to `~/.ssh/authorized_keys`:
   `restrict,command="/home/bomzzn/patro-deploy/deploy.sh" ` followed by the
   contents of `~/patro-ci.pub`, all on that one line.
4. In GitHub: binodta/patro, Settings, Secrets and variables, Actions, New
   repository secret. Name `DEPLOY_SSH_KEY`, value the whole of
   `~/patro-ci`, from `-----BEGIN` to the `END` line. Then delete
   `~/patro-ci` from the node (`rm ~/patro-ci`); only the `.pub` line stays.
5. Optional, so a deploy shows at once instead of within 5 minutes: a
   Cloudflare API token with only Zone, Cache Purge, for 400bc.com, saved as
   `CLOUDFLARE_PURGE_TOKEN`, and the zone's ID (on the 400bc.com overview
   page in Cloudflare) as `CLOUDFLARE_ZONE_ID`. This is not the Pages token
   `CLOUDFLARE_API_TOKEN` that `deploy.yml` uses.

The node's address, port and user are in `image.yml`, and its host keys
are in `deploy/known_hosts`, so no other secret is needed.

## Check it works

Actions, image, Run workflow, on main. In the run:

- the deploy job's summary says "Deployed `sha256:…`";
- the live check lists each page as 200, or "origin -> 200" where
  Cloudflare challenged the runner;
- the site shows the newest change.

If the roll-out step fails with "Permission denied (publickey)", the secret
and the line in `authorized_keys` are not the same key.

## Roll back

- In Actions, open the last good run of `image` and re-run its deploy job:
  it deploys that run's image again. Each run's summary names its digest.
- Or on the node: `kubectl -n hh-apps rollout undo deploy/patro-web`.

A failed roll-out never takes the site down: the old pod keeps serving
until the new one is ready (`maxUnavailable: 0`).

## Rotate or revoke the key

Delete its line from `~/.ssh/authorized_keys` on the node. Deploys stop at
once and the site keeps running. Make a new key with the steps above.

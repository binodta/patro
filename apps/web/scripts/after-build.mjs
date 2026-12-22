// Cloudflare Pages answers a missing path with the nearest 404.html up the
// tree, so the English one must be dist/en/404.html. Astro's directory format
// writes it as dist/en/404/index.html, so it is moved here.
import { renameSync, rmSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));

renameSync(`${dist}en/404/index.html`, `${dist}en/404.html`);
rmSync(`${dist}en/404`, { recursive: true });

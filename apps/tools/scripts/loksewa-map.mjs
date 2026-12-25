// Writes nginx's map from a Loksewa question's short address to its full
// one (deploy/nginx.conf): /loksewa/q/1042 to /loksewa/q/1042-<slug>, and the
// same under /loksewa/en/q/. It reads the question pages that were built, so
// it holds only the questions published in this build. Run after the build:
//   node apps/tools/scripts/loksewa-map.mjs   # writes apps/tools/dist-nginx/loksewa-short.map
import { existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist/", import.meta.url));
const out = fileURLToPath(new URL("../dist-nginx/", import.meta.url));
const lines = [];
for (const base of ["/loksewa/q/", "/loksewa/en/q/"]) {
  const dir = `${dist}${base.slice(1)}`;
  if (!existsSync(dir)) continue;
  for (const name of readdirSync(dir).sort()) {
    const m = /^([0-9]+)-[a-z0-9-]+$/.exec(name);
    if (m && existsSync(`${dir}${name}/index.html`)) lines.push(`${base}${m[1]} ${base}${name};`);
  }
}
mkdirSync(out, { recursive: true });
writeFileSync(`${out}loksewa-short.map`, lines.join("\n") + "\n");
console.log(`loksewa-short.map: ${lines.length} short addresses`);

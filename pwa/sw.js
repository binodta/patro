// 400bc.com's service worker (.arch/0022): the installed app, offline first.
// pwa/build.mjs writes it to apps/tools/dist/sw.js (served at /sw.js, so its
// scope is the whole site) with VERSION, PRECACHE and PAGES filled in.
//
// - Pages come from the network, and are kept; offline, or when the network
//   takes over 2.5 s, the kept copy. (Served from the device first, a fix
//   reached readers a visit late: 2026-12-28, /clipper.) A kept page from an
//   earlier day corrects its own date (apps/web/src/scripts/today.ts, the
//   tools' home.ts). A page never kept, offline, gets the 404 page, which
//   renders any calendar day from range.json, or says it is offline.
// - Hashed assets and fonts never change under one name: cache first.
// - Other files (data/, the licence test's questions, images): the kept copy
//   at once, refreshed behind it.
// - /api/* (live prices and warnings), the ICS feeds, /embed/* (framed by
//   other sites) and other sites are left to the browser.
//
// - An .ics shared to the installed app is posted here and kept for /ics.
//
// Nothing here is sent anywhere: the caches are on the reader's device.

const VERSION = "__VERSION__";
/** Every hashed script and stylesheet under 200 KB, the data a day needs, the core pages. */
const PRECACHE = __PRECACHE__;
const CACHE = `400bc-${VERSION}`;
/** How long a page may take from the network before the kept copy is shown. */
const NETWORK_WAIT = 2500;
/** How many saved pages an update fetches again, at most. */
const KEEP = 300;

self.addEventListener("install", (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      // From the server, not the browser's HTTP cache, which may hold the
      // previous build's pages for minutes and its data for an hour.
      await cache.addAll(PRECACHE.map((path) => new Request(path, { cache: "reload" })));
      // Pages kept by an earlier version, saved again with this one's assets.
      const core = new Set(PRECACHE.map((p) => new URL(p, location.origin).href));
      for (const name of await caches.keys()) {
        if (!name.startsWith("400bc-") || name === CACHE) continue;
        const old = await caches.open(name);
        const pages = (await old.keys()).filter((r) => isPage(new URL(r.url)) && !core.has(r.url)).slice(-KEEP);
        await Promise.all(pages.map((r) => save(cache, r.url).catch(() => undefined)));
      }
      await self.skipWaiting();
    })(),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      for (const name of await caches.keys()) if (name.startsWith("400bc-") && name !== CACHE) await caches.delete(name);
      await self.clients.claim();
    })(),
  );
});

// "Save for offline" on /about: the page sends the addresses to keep.
self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || data.type !== "save" || !Array.isArray(data.urls)) return;
  const port = event.ports[0];
  event.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE);
      let done = 0;
      let failed = 0;
      for (const url of data.urls.slice(0, KEEP)) {
        if (new URL(url, location.origin).origin !== location.origin) continue;
        try {
          await save(cache, url);
        } catch {
          failed++;
        }
        port?.postMessage({ done: ++done, failed, total: data.urls.length });
      }
    })(),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  // An .ics file shared to the installed app (the manifests' share_target):
  // kept in its own cache on the device, and read by /ics (.arch/0024).
  if (request.method === "POST" && /^\/ics(\/en)?\/share\/?$/.test(new URL(request.url).pathname)) {
    event.respondWith(shared(request));
    return;
  }
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  const path = url.pathname;
  if (path.startsWith("/api/") || path.startsWith("/embed/") || path.endsWith(".ics") || path === "/sw.js") return;

  if (request.mode === "navigate") event.respondWith(page(event, url));
  else if (/\/_astro\/|^\/calendar\/fonts\/|^\/license\/signs\//.test(path)) event.respondWith(kept(request));
  else event.respondWith(refreshed(event, request));
});

/** The inbox /ics reads a shared file from; not "400bc-", so an update leaves it. */
const INBOX = "patro-share-inbox";

async function shared(request) {
  const back = new URL(request.url).pathname.startsWith("/ics/en") ? "/ics/en" : "/ics";
  try {
    const form = await request.formData();
    const file = form.getAll("file").find((f) => typeof f !== "string");
    if (file && file.size <= 5 * 1024 * 1024) {
      const cache = await caches.open(INBOX);
      await cache.put("/ics/shared.ics", new Response(file, { headers: { "Content-Type": "text/calendar; charset=utf-8" } }));
    }
  } catch {
    // Not a form: the page opens with nothing to add.
  }
  return Response.redirect(`${back}?shared=1`, 303);
}

/** Addresses are pages unless they name a file. */
function isPage(url) {
  return !/\.[a-z0-9]+$/i.test(url.pathname) || url.pathname.endsWith(".html");
}

/** Fetches a page into the cache. Its scripts and styles are precached. */
async function save(cache, url) {
  const response = await fetch(url, { credentials: "same-origin", cache: "no-cache" });
  if (!response.ok) throw new Error(`${response.status} ${url}`);
  await cache.put(url, response);
}

/**
 * The network first, so a fix reaches a reader on their next visit, not the
 * one after; the kept copy when offline (at once) or when the network is
 * slower than NETWORK_WAIT; else the 404 page, marked offline.
 */
async function page(event, url) {
  const key = url.origin + url.pathname; // a query (?v=, ?from=) is the same page
  const cache = await caches.open(CACHE);
  const saved = () => cache.match(key);
  if (self.navigator.onLine === false) return (await saved()) ?? offline(cache, url);
  const fresh = fetch(event.request).then((response) => {
    if (response.ok && response.type === "basic" && !response.redirected) {
      const copy = response.clone();
      event.waitUntil(cache.put(key, copy));
    }
    return response;
  });
  // Kept for the page that answers late, after a kept copy was shown.
  event.waitUntil(fresh.then(() => undefined, () => undefined));
  let timer;
  const slow = new Promise((resolve) => (timer = setTimeout(() => resolve("slow"), NETWORK_WAIT)));
  try {
    const first = await Promise.race([fresh, slow]);
    if (first !== "slow") return first;
    return (await saved()) ?? (await fresh);
  } catch {
    return (await saved()) ?? offline(cache, url);
  } finally {
    clearTimeout(timer);
  }
}

/** The 404 page, marked so it says "offline" rather than "not found". */
async function offline(cache, url) {
  const lost = url.pathname.startsWith("/calendar/en") ? "/calendar/en/404.html" : url.pathname.startsWith("/calendar") ? "/calendar/404.html" : "/404.html";
  const fallback = await cache.match(lost);
  if (!fallback) return Response.error();
  const html = (await fallback.text()).replace("<html", "<html data-offline");
  return new Response(html, { status: 404, headers: { "Content-Type": "text/html; charset=utf-8" } });
}

/** Cache first, for files whose name changes with their content. */
async function kept(request) {
  const saved = await caches.match(request);
  if (saved) return saved;
  const response = await fetch(request);
  if (response.ok) {
    const copy = response.clone();
    caches.open(CACHE).then((cache) => cache.put(request, copy));
  }
  return response;
}

/** The kept copy at once, and a fresh one fetched behind it. */
async function refreshed(event, request) {
  const saved = await caches.match(request);
  const fresh = fetch(request).then((response) => {
    if (response.ok && response.type === "basic") {
      const copy = response.clone();
      event.waitUntil(caches.open(CACHE).then((cache) => cache.put(request, copy)));
    }
    return response;
  });
  if (saved) {
    event.waitUntil(fresh.then(() => undefined, () => undefined));
    return saved;
  }
  return fresh;
}

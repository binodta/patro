/**
 * Price pages show the prices read at build time, then ask this site's own
 * proxy (/api/*, cached by nginx for an hour) for today's. If that fails the
 * page keeps what it has and says how old it is.
 */
export async function live<T>(path: string, parse: (json: unknown) => T, show: (data: T) => void): Promise<void> {
  try {
    const res = await fetch(path, { headers: { Accept: "application/json" } });
    if (!res.ok) throw new Error(String(res.status));
    show(parse(await res.json()));
  } catch {
    document.querySelector<HTMLElement>("[data-stale]")?.removeAttribute("hidden");
  }
}

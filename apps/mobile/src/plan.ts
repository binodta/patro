/**
 * What to do with the site's data set (src/update.ts). Pure, so it is tested
 * without a phone. The revision orders the sets: an app released before the
 * site is deployed ships newer data than the site, and must not go back.
 */
export interface Manifest {
  schema: number;
  version: string;
  /** Absent before 2026-12-23, when sets were not ordered. */
  revision?: number;
  files: { path: string; sha256: string; bytes: number }[];
}

export interface DataSetId {
  version: string;
  revision: number;
}

/** "bundled": the site is back to the set this build ships, so a downloaded one can go. */
export function planUpdate(site: Manifest, inUse: DataSetId, bundled: DataSetId): "keep" | "bundled" | "download" {
  if (site.schema !== 1 || !/^[0-9a-f]{16}$/.test(site.version)) return "keep";
  if (site.version === inUse.version || !((site.revision ?? 0) > inUse.revision)) return "keep";
  return site.version === bundled.version ? "bundled" : "download";
}

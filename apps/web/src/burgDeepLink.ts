/** B2 Pass A — thin deep-link for burg fiche (`#burg=123`). */

const BURG_HASH = /^#?burg=(\d+)$/i;

/** Parse `#burg=<id>` (with or without leading #). */
export function parseBurgDeepLink(hash: string): number | null {
  const m = BURG_HASH.exec(hash.trim());
  if (!m) return null;
  const id = Number(m[1]);
  return Number.isInteger(id) && id > 0 ? id : null;
}

/** Format hash fragment including `#`. */
export function formatBurgDeepLink(burgId: number): string {
  return `#burg=${burgId}`;
}

/** Write or clear the burg hash without adding history noise on clear→same. */
export function syncBurgDeepLink(burgId: number | null): void {
  if (typeof window === "undefined") return;
  const next = burgId != null && burgId > 0 ? formatBurgDeepLink(burgId) : "";
  const current = window.location.hash;
  if (next === "" && (current === "" || parseBurgDeepLink(current) == null)) return;
  if (next !== "" && parseBurgDeepLink(current) === burgId) return;
  if (next === "") {
    const url = `${window.location.pathname}${window.location.search}`;
    window.history.replaceState(null, "", url);
    return;
  }
  window.history.replaceState(null, "", next);
}

/**
 * Central reduced-motion decision.
 *
 * By default the OS `prefers-reduced-motion` setting wins. A `motion` query
 * parameter (`?motion=on` / `?motion=off`) can override it explicitly, both in
 * the real search and inside the hash router query.
 */
export function getMotionOverride(): "on" | "off" | null {
  if (typeof window === "undefined") return null;

  const hash = window.location.hash;
  const hashQuery = hash.includes("?") ? hash.slice(hash.indexOf("?") + 1) : "";
  const fromSearch = new URLSearchParams(window.location.search).get("motion");
  const fromHash = new URLSearchParams(hashQuery).get("motion");
  const value = fromSearch ?? fromHash;

  return value === "on" || value === "off" ? value : null;
}

export function shouldReduceMotion(): boolean {
  if (typeof window === "undefined") return false;

  const override = getMotionOverride();
  if (override === "on") return false;
  if (override === "off") return true;

  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

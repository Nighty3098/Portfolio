/**
 * Central motion decision.
 *
 * The OS `prefers-reduced-motion` setting is intentionally ignored: this site
 * always plays its animations. An explicit `motion` query parameter can still
 * force the state (`?motion=off` for the reduced experience, `?motion=on`),
 * both in the real search and inside the hash router query.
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
  return getMotionOverride() === "off";
}

import { useEffect, useRef, useState } from "react";
import type { CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import { useReducedMotion } from "../hooks/useReducedMotion";

const COLUMNS = 6;
const FALLBACK_MS = 900;
const NAV_SETTLE_MS = 450;
const REVEAL_MS = 540;

type Phase = "idle" | "cover" | "reveal";

function PageTransition() {
  const { pathname } = useLocation();
  const [phase, setPhase] = useState<Phase>("idle");
  const phaseRef = useRef<Phase>("idle");
  const lastPath = useRef(pathname);
  const coverTimer = useRef<number | undefined>(undefined);
  const revealTimer = useRef<number | undefined>(undefined);
  const reduce = useReducedMotion();

  phaseRef.current = phase;

  const reveal = () => {
    window.clearTimeout(coverTimer.current);
    setPhase("reveal");
    window.clearTimeout(revealTimer.current);
    revealTimer.current = window.setTimeout(() => setPhase("idle"), REVEAL_MS);
  };

  const cover = () => {
    window.clearTimeout(revealTimer.current);
    setPhase("cover");
    window.clearTimeout(coverTimer.current);
    // If navigation never happens, still finish the wipe.
    coverTimer.current = window.setTimeout(reveal, FALLBACK_MS);
  };

  // Start covering as soon as an internal link is clicked, before the route swaps.
  useEffect(() => {
    if (reduce) return;

    const onClick = (e: MouseEvent) => {
      if (
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const anchor = (e.target as Element | null)?.closest?.(
        "a[href]",
      ) as HTMLAnchorElement | null;
      if (!anchor || (anchor.target && anchor.target !== "_self")) return;

      const href = anchor.getAttribute("href") ?? "";
      if (!href.startsWith("#/") && !href.startsWith("/")) return;

      const target = href.startsWith("#") ? href.slice(1) : href;
      const current = window.location.hash.slice(1) || "/";
      const norm = (s: string) => s.split("?")[0].replace(/\/$/, "") || "/";
      if (norm(target) === norm(current)) return;

      cover();
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      window.clearTimeout(coverTimer.current);
      window.clearTimeout(revealTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduce]);

  // Wipe when the route changes: cover if no click started it, then reveal once
  // the new page has had a moment to paint.
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    if (reduce) return;
    if (phaseRef.current === "idle") setPhase("cover");
    window.clearTimeout(coverTimer.current);
    window.clearTimeout(revealTimer.current);
    revealTimer.current = window.setTimeout(reveal, NAV_SETTLE_MS);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, reduce]);

  return (
    <div className={`page-transition is-${phase}`} aria-hidden="true">
      {Array.from({ length: COLUMNS }).map((_, i) => (
        <span
          className="page-transition-col"
          key={i}
          style={{ ["--i" as string]: i } as CSSProperties}
        />
      ))}
    </div>
  );
}

export default PageTransition;

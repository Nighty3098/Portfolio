import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import gsap from "gsap";
import { useReducedMotion } from "../hooks/useReducedMotion";

const COLUMNS = 6;

function PageTransition() {
  const { pathname } = useLocation();
  const ref = useRef<HTMLDivElement>(null);
  const prevPath = useRef(pathname);
  const reduce = useReducedMotion();

  useEffect(() => {
    if (prevPath.current === pathname) return;
    prevPath.current = pathname;

    const el = ref.current;
    if (!el || reduce) return;

    const cols = el.querySelectorAll<HTMLElement>(".page-transition-col");
    const tl = gsap.timeline();

    tl.set(el, { pointerEvents: "auto" })
      .fromTo(
        cols,
        { scaleY: 0, transformOrigin: "bottom center" },
        {
          scaleY: 1,
          duration: 0.32,
          stagger: 0.035,
          ease: "power3.in",
        },
      )
      .to(
        cols,
        {
          scaleY: 0,
          transformOrigin: "top center",
          duration: 0.38,
          stagger: 0.035,
          ease: "power3.out",
        },
        "+=0.08",
      )
      .set(el, { pointerEvents: "none" });

    return () => {
      tl.kill();
      gsap.set(cols, { scaleY: 0 });
      gsap.set(el, { pointerEvents: "none" });
    };
  }, [pathname, reduce]);

  return (
    <div ref={ref} className="page-transition" aria-hidden="true">
      {Array.from({ length: COLUMNS }).map((_, i) => (
        <span className="page-transition-col" key={i} />
      ))}
    </div>
  );
}

export default PageTransition;

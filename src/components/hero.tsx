import { useRef, useEffect } from "react";
import { useTranslate } from "../context/I18nContext";
import { useReducedMotion } from "../hooks/useReducedMotion";
import VoxelHero from "./voxelHero";
import gsap from "gsap";

function Hero() {
  const { t, locale } = useTranslate();
  const heroRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  const scrollToProjects = () => {
    const el = document.getElementById("projects");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const title = Array.from(
      hero.querySelectorAll<HTMLElement>(".hero-title-inner"),
    );
    const fades = Array.from(
      hero.querySelectorAll<HTMLElement>("[data-hero-fade]"),
    );

    if (reduce) {
      gsap.set([...title, ...fades], {
        clearProps: "all",
      });
      return;
    }

    const tl = gsap.timeline({ defaults: { ease: "power4.out" } });

    tl.fromTo(
      title,
      { yPercent: 115 },
      { yPercent: 0, duration: 1.1, stagger: 0.08 },
      0.1,
    ).fromTo(
      fades,
      { y: 24, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.8, stagger: 0.08 },
      0.35,
    );

    return () => {
      tl.kill();
      gsap.set([...title, ...fades], {
        clearProps: "all",
      });
    };
  }, [locale, reduce]);

  return (
    <section ref={heroRef} className="hero" aria-label="Nighty3098">
      <div className="hero-copy">
        <h1 className="hero-title">
          <span className="hero-title-line">
            <span className="hero-title-inner">Nighty3098</span>
          </span>
        </h1>

        <p className="hero-sub" data-hero-fade>
          {t("footer.tagline")}
        </p>

        <button className="hero-cta" onClick={scrollToProjects} data-hero-fade>
          <span>{t("nav.projects")}</span>
          <span className="hero-cta-arrow" aria-hidden="true">
            →
          </span>
        </button>
      </div>

      <VoxelHero />
    </section>
  );
}

export default Hero;

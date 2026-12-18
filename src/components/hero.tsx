import { useRef, useLayoutEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { useTranslate } from "../context/I18nContext";
import { useReducedMotion } from "../hooks/useReducedMotion";
import VoxelHero from "./voxelHero";
import gsap from "gsap";

// One span per letter so the entrance can stamp them in one by one.
const splitLetters = (word: string) =>
  word.split("").map((ch, i) => (
    <span className="hero-letter" key={`${ch}-${i}`}>
      {ch}
    </span>
  ));

function Hero() {
  const { t, locale } = useTranslate();
  const heroRef = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  const scrollToProjects = () => {
    const el = document.getElementById("projects");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  // Layout effect: apply the entrance start state before the first paint,
  // otherwise the hero flashes in and then re-animates.
  useLayoutEffect(() => {
    const hero = heroRef.current;
    if (!hero) return;

    const softwareWord = hero.querySelector<HTMLElement>(
      ".hero-word--software",
    );
    const engineerWord = hero.querySelector<HTMLElement>(
      ".hero-word--engineer",
    );
    const words = [softwareWord, engineerWord].filter(
      (el): el is HTMLElement => !!el,
    );
    const sub = hero.querySelector<HTMLElement>(".hero-sub");
    const cta = hero.querySelector<HTMLElement>(".hero-cta");
    const canvas = hero.querySelector<HTMLElement>(".voxel-hero");
    const parts = [sub, cta, canvas].filter((el): el is HTMLElement => !!el);

    if (reduce) {
      gsap.set([...words, ...parts], { clearProps: "all" });
      return;
    }

    // Typographic settle: the words do not fly in, they are "fitted" like
    // set type. SOFTWARE arrives loosely tracked and condenses into the
    // corner, ENGINEER arrives cramped and opens up.
    const tl = gsap.timeline();

    tl.fromTo(
      canvas,
      { y: 30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.45, ease: "power2.out" },
      0,
    )
      .fromTo(
        softwareWord,
        { letterSpacing: "0.45em" },
        { letterSpacing: "-0.02em", duration: 1.1, ease: "expo.inOut" },
        0.05,
      )
      .fromTo(
        softwareWord,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: "power1.out" },
        0.05,
      )
      .fromTo(
        engineerWord,
        { letterSpacing: "-0.15em" },
        { letterSpacing: "-0.02em", duration: 1.1, ease: "expo.inOut" },
        0.2,
      )
      .fromTo(
        engineerWord,
        { opacity: 0 },
        { opacity: 1, duration: 0.35, ease: "power1.out" },
        0.2,
      )
      .fromTo(
        sub,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: "power2.out" },
        1.0,
      )
      .fromTo(
        cta,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.5, ease: "power2.out" },
        1.12,
      );

    return () => {
      tl.kill();
      gsap.set([...words, ...parts], { clearProps: "all" });
    };
  }, [locale, reduce]);

  useLayoutEffect(() => {
    const hero = heroRef.current;
    if (!hero || reduce) return;
    const targets = Array.from(
      hero.querySelectorAll<HTMLElement>(".hero-copy, .hero-title"),
    );

    let raf = 0;
    const update = () => {
      raf = 0;
      const span = Math.max(1, window.innerHeight * 0.7);
      const p = Math.min(1, Math.max(0, window.scrollY / span));
      targets.forEach((el) => {
        el.style.opacity = String(1 - p);
        el.style.transform = `translateY(${-p * 70}px)`;
      });
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    update();

    return () => {
      window.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
      targets.forEach((el) => {
        el.style.opacity = "";
        el.style.transform = "";
      });
    };
  }, [reduce]);

  return (
    <section ref={heroRef} className="hero" aria-label="Nighty3098">
      <h1 className="hero-title" aria-label="Software Engineer">
        <span className="hero-word hero-word--software" aria-hidden="true">
          <span className="hero-title-line">
            <span className="hero-title-inner">
              {splitLetters("SOFTWARE")}
            </span>
          </span>
        </span>
        <span className="hero-word hero-word--engineer" aria-hidden="true">
          <span className="hero-title-line">
            <span className="hero-title-inner">
              {splitLetters("ENGINEER")}
            </span>
          </span>
        </span>
      </h1>

      <VoxelHero />

      <div className="hero-copy">
        <p className="hero-sub" data-hero-fade>
          {t("footer.tagline")}
        </p>

        <button className="hero-cta" onClick={scrollToProjects} data-hero-fade>
          <span>{t("nav.projects")}</span>
          <span className="hero-cta-arrow" aria-hidden="true">
            <FontAwesomeIcon icon={faArrowRight} />
          </span>
        </button>
      </div>
    </section>
  );
}

export default Hero;

import { useRef, useLayoutEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { useTranslate } from "../context/I18nContext";
import { useReducedMotion } from "../hooks/useReducedMotion";
import VoxelHero from "./voxelHero";
import HeroProjects from "./heroProjects";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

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

  // Pinned stage: the character settles into the right half while the project
  // list slides up on the left, then the character fades away.
  useLayoutEffect(() => {
    const hero = heroRef.current;
    if (!hero || reduce) return;

    const mm = gsap.matchMedia();

    mm.add("(min-width: 861px)", () => {
      const copy = hero.querySelector<HTMLElement>(".hero-copy");
      const title = hero.querySelector<HTMLElement>(".hero-title");
      const canvas = hero.querySelector<HTMLElement>(".voxel-hero");
      const panel = hero.querySelector<HTMLElement>(".hero-projects");
      const viewport = hero.querySelector<HTMLElement>(".hero-projects-viewport");
      const track = hero.querySelector<HTMLElement>(".hero-projects-track");
      if (!canvas || !panel || !viewport || !track) return;

      // The track scrolls card by card; the snap points follow the same slots.
      const cards = Array.from(track.children) as HTMLElement[];

      const TRACK_START = 0.25;
      const TRACK_END = 0.95;

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: () => "+=" + window.innerHeight * 3,
          pin: true,
          // The page is a flex column, where ScrollTrigger disables the
          // default padding spacing; margin keeps the pin space reserved.
          pinSpacing: "margin",
          scrub: 0.6,
          invalidateOnRefresh: true,
          snap: {
            snapTo: (value: number) => {
              const duration = tl.duration() || 1;
              const time = value * duration;
              const vh = viewport.clientHeight;
              const total = Math.max(1, track.scrollHeight - vh);
              const trackTop = track.getBoundingClientRect().top;
              const points = [0, TRACK_START, TRACK_END, duration];
              for (const card of cards) {
                const top = card.getBoundingClientRect().top - trackTop;
                const target = Math.min(
                  total,
                  Math.max(0, top - (vh - card.offsetHeight) / 2),
                );
                points.push(
                  TRACK_START + (TRACK_END - TRACK_START) * (target / total),
                );
              }
              const nearest = points.reduce((a, b) =>
                Math.abs(b - time) < Math.abs(a - time) ? b : a,
              );
              return nearest / duration;
            },
            duration: { min: 0.15, max: 0.4 },
            delay: 0.05,
            ease: "power2.inOut",
          },
          onUpdate: (self) => {
            (window as unknown as { __heroProgress?: number }).__heroProgress =
              self.progress;
          },
          onToggle: (self) => hero.classList.toggle("is-locked", self.isActive),
        },
      });

      tl.to(
        [copy, title].filter((el): el is HTMLElement => !!el),
        { opacity: 0, y: -40, duration: 0.12, ease: "power1.out" },
        0,
      )
        .fromTo(
          panel,
          { opacity: 0, y: 140 },
          { opacity: 1, y: 0, duration: 0.08, ease: "power2.out" },
          0.15,
        )
        .fromTo(
          track,
          { y: 0 },
          {
            y: () => Math.min(0, viewport.clientHeight - track.scrollHeight),
            duration: TRACK_END - TRACK_START,
            ease: "none",
          },
          TRACK_START,
        )
        // Finale: the cards finish their run while the panel and the model
        // leave together, then the pin releases into about.
        .to(
          panel,
          { y: -140, opacity: 0, duration: 0.14, ease: "power1.in" },
          0.86,
        )
        .to(
          canvas,
          {
            x: () => canvas.offsetWidth,
            duration: 0.14,
            ease: "power2.in",
          },
          0.86,
        );

      return () => {
        hero.classList.remove("is-locked");
        delete (window as unknown as { __heroProgress?: number }).__heroProgress;
      };
    });

    return () => mm.revert();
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

      <HeroProjects />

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

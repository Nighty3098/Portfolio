import { useEffect, useRef, useLayoutEffect, useState } from "react";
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
  const voxelRef = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  // Desktop docks the voxel host to the viewport corner; the state lives
  // here so the hero's effects can re-read the ref after the portal moves.
  const [docked, setDocked] = useState(
    () =>
      typeof window !== "undefined" &&
      window.matchMedia("(min-width: 1000px)").matches,
  );

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1000px)");
    const onChange = () => setDocked(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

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
    const canvas = voxelRef.current;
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

    mm.add("(min-width: 1000px)", () => {
      const copy = hero.querySelector<HTMLElement>(".hero-copy");
      const title = hero.querySelector<HTMLElement>(".hero-title");
      const canvas = voxelRef.current;
      const panel = hero.querySelector<HTMLElement>(".hero-projects");
      const viewport = hero.querySelector<HTMLElement>(".hero-projects-viewport");
      const track = hero.querySelector<HTMLElement>(".hero-projects-track");
      if (!canvas || !panel || !viewport || !track) return;

      // Every project is a face of a prism; the snap points follow the faces.
      const cards = Array.from(track.children) as HTMLElement[];

      const TRACK_START = 0.28;
      // The flip must finish before the finale starts, otherwise the last
      // project fades out before it ever becomes the front face.
      const TRACK_END = 0.8;

      // Finale geometry: the character shrinks into a corner badge whose
      // size adapts to the screen (100-200px).
      const cornerSize = () =>
        Math.max(100, Math.min(200, window.innerWidth * 0.1));
      const viewportWidth = () => document.documentElement.clientWidth;
      const viewportHeight = () => window.innerHeight;
      const heroPadTop = () =>
        parseFloat(getComputedStyle(hero).paddingTop) || 0;

      // Radius of the prism that wraps the cards, so the box never cuts
      // through them. Recomputed when the cards resize (image loading,
      // panel width, viewport height).
      const setPrism = () => {
        const faces = Math.max(1, cards.length);
        const angle = faces > 1 ? 360 / faces : 0;
        const cardHeight = Math.max(
          1,
          ...cards.map(
            (card) =>
              card.querySelector<HTMLElement>(".project-card")?.offsetHeight ??
              0,
          ),
        );
        const half = cardHeight / 2;
        const radius =
          faces > 2 ? half / Math.tan(Math.PI / faces) : 0;
        track.style.setProperty("--face-angle", `${angle}deg`);
        viewport.style.setProperty(
          "--face-radius",
          `${Math.max(half, radius)}px`,
        );
      };

      setPrism();
      const prismObserver = new ResizeObserver(setPrism);
      prismObserver.observe(viewport);
      for (const card of cards) {
        const inner = card.querySelector<HTMLElement>(".project-card");
        if (inner) prismObserver.observe(inner);
      }

      // Lighting follows the real rotation of the track, not the raw scroll
      // progress. It runs on the ticker because the scrub keeps easing after
      // the last scroll event; otherwise the shade would stay stuck at a
      // non-zero value and keep the settled card blurred.
      const faces = Math.max(1, cards.length);
      const step = 360 / faces;
      const shades: string[] = [];
      let isResting = false;
      let frontFace = -1;

      const syncFaces = () => {
        const rotation = Number(gsap.getProperty(track, "rotationX")) || 0;
        for (let i = 0; i < cards.length; i += 1) {
          const raw = (((rotation - i * step) % 360) + 360) % 360;
          const angle = raw > 180 ? raw - 360 : raw;
          const shade = Math.min(1, Math.abs(angle) / 90).toFixed(3);
          if (shade !== shades[i]) {
            shades[i] = shade;
            cards[i].style.setProperty("--shade", shade);
          }
        }
        // Camera dolly: pull back slightly between faces, settle at rest.
        const facePos = rotation / step;
        const nearest = Math.round(facePos);
        const between = Math.abs(facePos - nearest);
        viewport.style.setProperty(
          "--dolly",
          `${(between * 2 * 60).toFixed(1)}px`,
        );
        // A face is squared up: flatten the prism so the caption is drawn
        // as plain 2D text instead of a rasterized 3D layer.
        const resting = between < 0.002;
        if (resting !== isResting) {
          isResting = resting;
          panel.classList.toggle("is-resting", resting);
        }
        if (resting) {
          const front = Math.max(0, Math.min(cards.length - 1, nearest));
          if (front !== frontFace) {
            frontFace = front;
            cards.forEach((card, i) =>
              card.classList.toggle("is-front", i === front),
            );
          }
        }
      };

      gsap.ticker.add(syncFaces);
      syncFaces();

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: hero,
          start: "top top",
          end: () => "+=" + window.innerHeight * 1.5,
          pin: true,
          // The page is a flex column, where ScrollTrigger disables the
          // default padding spacing; margin keeps the pin space reserved.
          pinSpacing: "margin",
          // A longer scrub gives the flip weight instead of tracking the
          // wheel 1:1.
          scrub: 0.8,
          invalidateOnRefresh: true,
          snap: {
            snapTo: (value: number) => {
              const duration = tl.duration() || 1;
              const time = value * duration;
              // No snapping during the arrival: otherwise a tiny scroll
              // yanks the page straight to the first face.
              if (time < TRACK_START) return value;
              const faces = Math.max(1, cards.length);
              const points = [0, TRACK_START, TRACK_END, duration];
              for (let i = 0; i < faces; i += 1) {
                points.push(
                  TRACK_START +
                    ((TRACK_END - TRACK_START) * i) / Math.max(1, faces - 1),
                );
              }
              const nearest = points.reduce((a, b) =>
                Math.abs(b - time) < Math.abs(a - time) ? b : a,
              );
              return nearest / duration;
            },
            duration: { min: 0.35, max: 0.8 },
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
          { opacity: 0, y: 100 },
          { opacity: 1, y: 0, duration: 0.14, ease: "power2.out" },
          0.12,
        )
        .fromTo(
          track,
          { rotateX: 0 },
          {
            rotateX: () =>
              (Math.max(1, cards.length) - 1) *
              (360 / Math.max(1, cards.length)),
            duration: TRACK_END - TRACK_START,
            ease: "none",
          },
          TRACK_START,
        )
        // Finale: the last card has had its moment, the panel leaves and the
        // character shrinks into the bottom-right corner instead of flying
        // off-screen. Scrolling back plays the whole thing in reverse.
        .to(
          panel,
          { y: -140, opacity: 0, duration: 0.05, ease: "power1.inOut" },
          0.83,
        )
        .fromTo(
          canvas,
          {
            width: viewportWidth,
            height: () => viewportHeight() - heroPadTop(),
          },
          {
            width: cornerSize,
            height: cornerSize,
            duration: 0.14,
            ease: "sine.inOut",
          },
          0.86,
        );

      syncFaces();

      return () => {
        prismObserver.disconnect();
        gsap.ticker.remove(syncFaces);
        track.style.removeProperty("--face-angle");
        viewport.style.removeProperty("--face-radius");
        viewport.style.removeProperty("--dolly");
        for (const card of cards) card.style.removeProperty("--shade");
        hero.classList.remove("is-locked");
        delete (window as unknown as { __heroProgress?: number }).__heroProgress;
      };
    });

    return () => mm.revert();
  }, [reduce, docked]);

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

      <VoxelHero hostRef={voxelRef} heroRef={heroRef} docked={docked} />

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

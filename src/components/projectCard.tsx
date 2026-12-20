import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowRight } from "@fortawesome/free-solid-svg-icons";
import { Modal } from "./modal";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { getRepoStarsBySources } from "../api/github";
import PixelStarIcon from "./pixelStarIcon";

gsap.registerPlugin(ScrollTrigger);

interface ProjectCardProps {
  title: string;
  description: string;
  brief: string;
  images: string[];
  source: string;
  demo: string;
  id: number;
  index: number;
  technologies: string[];
  variant?: "row" | "card";
  inSlider?: boolean;
  featured?: boolean;
}

function ProjectCard({
  title,
  description,
  brief,
  images,
  source,
  demo,
  id,
  index,
  variant = "row",
  inSlider = false,
  featured = false,
}: Readonly<ProjectCardProps>) {
  const [modalOpen, setModalOpen] = useState(false);
  const [stars, setStars] = useState<number | null>(null);
  const cardRef = useRef<HTMLButtonElement>(null);
  const reduce = useReducedMotion();

  useEffect(() => {
    let cancelled = false;
    if (!source || !source.trim()) {
      setStars(null);
      return;
    }
    const repoMatch = source.match(/github\.com\/([^/]+\/[^/]+)/i);
    const repoKey = repoMatch ? repoMatch[1].toLowerCase() : null;
    if (!repoKey) {
      setStars(null);
      return;
    }
    getRepoStarsBySources([source])
      .then((map) => {
        if (!cancelled) setStars(map[repoKey] ?? null);
      })
      .catch(() => {
        if (!cancelled) setStars(null);
      });
    return () => {
      cancelled = true;
    };
  }, [source]);

  // Layout effect so the card's start state is set before the first paint
  // instead of flashing visible and then animating in.
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;

    if (reduce || inSlider) {
      gsap.set(el, { opacity: 1, x: 0, y: 0, scale: 1, rotateZ: 0 });
      return;
    }

    const ctx = gsap.context(() => {
      if (variant === "row") {
        const fromLeft = index % 2 === 0;
        gsap.fromTo(
          el,
          { opacity: 0, x: fromLeft ? -60 : 60 },
          {
            opacity: 1,
            x: 0,
            duration: 0.9,
            ease: "power3.out",
            scrollTrigger: {
              trigger: el,
              start: "top 88%",
              once: true,
            },
          },
        );
      } else {
        gsap.fromTo(
          el,
          { opacity: 0, y: 50 },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            ease: "power3.out",
            delay: (index % 6) * 0.06,
            scrollTrigger: {
              trigger: el,
              start: "top 92%",
              once: true,
            },
          },
        );
      }
    }, el);
    return () => ctx.revert();
  }, [index, reduce, variant, inSlider]);

  if (variant === "card") {
    return (
      <>
        <button
          ref={cardRef}
          className={`project-card ${featured ? "is-featured" : ""}`}
          onClick={() => setModalOpen(true)}
          style={{ opacity: 0 }}
          type="button"
        >
          <div className="project-card-media">
            <img
              src={images[0]}
              alt={title}
              loading="lazy"
              decoding="async"
              fetchPriority="low"
            />
          </div>
          <div className="project-card-body">
            <h3 className="project-card-title">
              {stars !== null && stars > 0 && (
                <>
                  <span className="project-stars" aria-label={`${stars} stars`}>
                    <PixelStarIcon className="project-star-icon" />
                    <span className="project-star-count">{stars}</span>
                  </span>
                  <br />
                </>
              )}
              <span className="project-title-text">{title}</span>
            </h3>
            <p className="project-card-brief">{brief}</p>
          </div>
        </button>

        <Modal
          show={modalOpen}
          onClose={() => setModalOpen(false)}
          title={title}
          description={description}
          images={images}
          source={source}
          demo={demo}
        />
      </>
    );
  }

  return (
    <>
      <button
        ref={cardRef}
        className="project-row"
        onClick={() => setModalOpen(true)}
        style={{ opacity: 0 }}
        type="button"
      >
        <div className="project-row-media">
          <img
            src={images[0]}
            alt={title}
            loading="lazy"
            decoding="async"
            fetchPriority="low"
          />
          <div className="project-row-overlay">
            <p className="project-row-brief">{brief}</p>
          </div>
        </div>
        <div className="project-row-cap">
          <h3 className="project-row-name">
            {stars !== null && stars > 0 && (
              <span className="project-stars" aria-label={`${stars} stars`}>
                <PixelStarIcon className="project-star-icon" />
                <span className="project-star-count">{stars}</span>
              </span>
            )}
            <span className="project-title-text">{title}</span>
          </h3>
          <span className="project-row-arrow" aria-hidden="true">
            <FontAwesomeIcon icon={faArrowRight} />
          </span>
        </div>
      </button>

      <Modal
        show={modalOpen}
        onClose={() => setModalOpen(false)}
        title={title}
        description={description}
        images={images}
        source={source}
        demo={demo}
      />
    </>
  );
}

export default ProjectCard;

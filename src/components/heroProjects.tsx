import type { CSSProperties, RefObject } from "react";
import { Link } from "react-router-dom";
import { useTranslate } from "../context/I18nContext";
import { getLocalizedProjects } from "./projects";

interface HeroProjectsProps {
  trackRef?: RefObject<HTMLUListElement | null>;
}

function HeroProjects({ trackRef }: Readonly<HeroProjectsProps>) {
  const { t, tt } = useTranslate();
  const items = tt("projects.items") as Array<{
    id: number;
    title: string;
    brief: string;
    info: string;
    description: string;
  }>;
  const projects = getLocalizedProjects(items).filter(
    (project) => project.showOnHome,
  );

  return (
    <div className="hero-projects">
      <div className="hero-projects-viewport">
        <div className="hero-projects-stage">
          <ul className="hero-projects-track" ref={trackRef}>
            {projects.map((project, index) => (
              <li
                className="hero-project"
                key={project.id}
                style={{ "--i": index } as CSSProperties}
              >
                <article className="project-card">
                  <div className="project-card-media">
                    <img
                      src={project.images[0]}
                      alt={project.title}
                      loading="lazy"
                      decoding="async"
                    />
                  </div>
                  <div className="project-card-body">
                    <h3 className="project-card-title">
                      <span className="project-title-text">{project.title}</span>
                    </h3>
                    <p className="project-card-brief">{project.brief}</p>
                  </div>
                </article>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <Link to="/all-projects" className="btn hero-projects-link">
        {t("projects.all")}
      </Link>
    </div>
  );
}

export default HeroProjects;

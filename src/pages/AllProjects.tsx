import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faArrowLeft } from "@fortawesome/free-solid-svg-icons";
import ProjectCard from "../components/projectCard";
import Header from "../components/header";
import Footer from "../components/footer";
import ScrollProgress from "../components/scrollProgress";
import Seo from "../components/SEO";
import { getLocalizedProjects } from "../components/projects";
import { useTranslate } from "../context/I18nContext";
import { useSectionReveal } from "../hooks/useSectionReveal";

const categories = [
  "all",
  "other",
  "ml",
  "osint",
  "pentest",
  "bots",
  "sites",
] as const;
type Category = (typeof categories)[number];

function AllProjects() {
  const { t, tt, locale } = useTranslate();
  const headRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  const initialCategory = searchParams.get("category") || "all";
  const [activeCategory, setActiveCategory] = useState<Category>(
    categories.includes(initialCategory as Category)
      ? (initialCategory as Category)
      : "all",
  );

  useSectionReveal(headRef, [locale]);
  useSectionReveal(filtersRef, [locale]);

  const catLabels = tt("projects.categories") as Record<string, string>;

  const items = tt("projects.items") as Array<{
    id: number;
    title: string;
    info: string;
    brief: string;
    description: string;
  }>;

  const all = getLocalizedProjects(items)
    .filter(
      (project) =>
        activeCategory === "all" ||
        project.categories.includes(activeCategory),
    )
    .map((project, index) => ({ ...project, index }));

  return (
    <>
      <Seo
        title={t("projects.all_title")}
        description={t("html.description")}
        path="/all-projects"
      />
      <div className="App all-page" key={locale}>
        <ScrollProgress />
        <Header />

        <div ref={headRef} className="page-head">
          <div data-reveal="fade-up">
            <h1 className="section-title">
              <img
                src="code.webp"
                alt=""
                className="title-img"
                loading="lazy"
                decoding="async"
              />
              {t("projects.all_title")}
            </h1>
            <Link to="/" className="btn back-home">
              <FontAwesomeIcon icon={faArrowLeft} aria-hidden="true" />{" "}
              {t("projects.back_home")}
            </Link>
          </div>
        </div>

        <div className="category-filters" ref={filtersRef} data-reveal="children">
          {categories.map((cat) => (
            <button
              key={cat}
              className={`category-btn ${activeCategory === cat ? "active" : ""}`}
              onClick={() => {
                setActiveCategory(cat);
                setSearchParams(cat === "all" ? {} : { category: cat });
              }}
            >
              {catLabels[cat]}
            </button>
          ))}
        </div>

        <div className="projects-grid">
          {all.map((p) => (
            <ProjectCard
              key={p.id}
              title={p.title}
              brief={p.brief}
              description={p.description}
              images={p.images}
              source={p.source}
              demo={p.demo}
              id={p.id}
              index={p.index}
              technologies={p.technologies}
              variant="card"
              featured={p.images.length >= 4}
            />
          ))}
        </div>

        <Footer />
      </div>
    </>
  );
}

export default AllProjects;

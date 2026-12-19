import { useRef, useState } from "react";
import type { CSSProperties } from "react";
import { Link } from "react-router-dom";
import { useTranslate } from "../context/I18nContext";
import { useSectionReveal } from "../hooks/useSectionReveal";
import SwapLabel from "./swapLabel";

function About() {
  const { t, locale } = useTranslate();
  const introRef = useRef<HTMLElement>(null);
  const [tilt] = useState(() => (Math.random() < 0.5 ? "-8deg" : "8deg"));

  useSectionReveal(introRef, [locale]);

  const scrollToContacts = () => {
    const el = document.getElementById("my-contacts");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="about-layout">
      <section id="about-me" ref={introRef} className="about-section">
        <div className="about-copy about-tile">
          <div className="about-columns">
            <h1 className="about-lead" data-reveal="fade-up">
              {t("about.p1")}
              <img
                src="me_2.webp"
                alt=""
                className="title-img about-title-img"
                style={{ ["--tilt" as string]: tilt } as CSSProperties}
                decoding="async"
              />
            </h1>
            <p className="about-text" data-reveal="words-mask">
              {t("about.p2")}
            </p>
            <p className="about-text" data-reveal="words-mask">
              {t("about.p3")}
            </p>
            <div className="about-buttons">
              <button className="btn" onClick={scrollToContacts}>
                <SwapLabel text={t("about.contact_me")} />
              </button>
              <a
                className="btn"
                href="https://docs.google.com/document/d/1F56DLD5cfGlKVzTzlpU5TD-zoJlGTi2LhfMb9mejHe8/edit?usp=sharing"
                target="_blank"
                rel="noopener noreferrer"
              >
                <SwapLabel text={t("about.resume")} />
              </a>
              <Link to="/all-projects?category=osint" className="btn">
                <SwapLabel text={t("about.osint_link")} />
              </Link>
              <Link to="/all-projects?category=pentest" className="btn">
                <SwapLabel text={t("about.pentest_link")} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default About;

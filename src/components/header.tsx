import { useState, useRef, useEffect } from "react";import type { CSSProperties } from "react";
import { useLocation } from "react-router-dom";
import { useTranslate } from "../context/I18nContext";
import { useTheme } from "../context/ThemeContext";

const RESUME_URL =
  "https://docs.google.com/document/d/1F56DLD5cfGlKVzTzlpU5TD-zoJlGTi2LhfMb9mejHe8/edit?usp=sharing";

type NavLink = {
  key: string;
  section?: string;
  href?: string;
  external?: boolean;
};

const navLinks: NavLink[] = [
  { key: "nav.projects", section: "projects" },
  { key: "nav.about", section: "about-me" },
  { key: "nav.contacts", section: "my-contacts" },
  { key: "about.resume", href: RESUME_URL, external: true },
];

const socials = [
  { name: "telegram", href: "https://t.me/Nighty3098" },
  { name: "github", href: "https://github.com/Nighty3098" },
];

function Header() {
  const { t, locale, setLocale } = useTranslate();
  const { theme, toggleTheme } = useTheme();
  const { pathname } = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const islandRef = useRef<HTMLDivElement>(null);
  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => {
      const next = window.scrollY > 24;
      setScrolled((prev) => (prev === next ? prev : next));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const onPointerDown = (e: PointerEvent) => {
      if (islandRef.current && !islandRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isOpen]);

  const goSection = (id: string) => {
    setIsOpen(false);
    if (!isHome) {
      window.location.assign(`#/?goto=${id}`);
      return;
    }
    const element = document.getElementById(id);
    if (element) element.scrollIntoView({ behavior: "smooth" });
  };

  const goTop = () => {
    setIsOpen(false);
    const lenis = (
      window as unknown as {
        __lenis?: { scrollTo: (target: number) => void };
      }
    ).__lenis;
    if (lenis) lenis.scrollTo(0);
    else window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <header className={`di-header ${scrolled ? "is-scrolled" : ""}`}>
      <div ref={islandRef} className={`di-island ${isOpen ? "is-open" : ""}`}>
        <div className="di-summary">
          <button
            type="button"
            className="di-bar di-bar-closed"
            style={{ display: "flex", textAlign: "center", width: "100%", justifyContent: "center", alignItems: "center", alignContent: "center" }}
            onClick={() => setIsOpen(true)}
            aria-expanded={isOpen}
            aria-controls="di-panel"
          >
            <span className="di-bar-word">{t("nav.menu")}</span>
          </button>

          <div className="di-bar di-bar-open">
            <a
              className="di-greet"
              href="mailto:night3098games@gmail.com"
              onClick={() => setIsOpen(false)}
            >
              <span className="di-dot" aria-hidden="true" />[
              {t("contacts.say_hello")}]
            </a>
            <button
              type="button"
              className="di-close"
              onClick={() => setIsOpen(false)}
            >
              {t("nav.close")}
            </button>
          </div>
        </div>

        <div className="di-panel" id="di-panel">
          <div className="di-panel-clip">
            <div className="di-panel-inner">
              <nav className="di-nav" aria-label={t("footer.menu")}>
                {navLinks.map((link, i) =>
                  link.external ? (
                    <a
                      key={link.key}
                      className="di-nav-item"
                      style={{ ["--i" as string]: i } as CSSProperties}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => setIsOpen(false)}
                    >
                      <span>{t(link.key)}</span>
                      <span className="di-nav-arrow" aria-hidden="true">
                        ↗
                      </span>
                    </a>
                  ) : (
                    <button
                      key={link.key}
                      type="button"
                      className="di-nav-item"
                      style={{ ["--i" as string]: i } as CSSProperties}
                      onClick={() => goSection(link.section!)}
                    >
                      <span>{t(link.key)}</span>
                    </button>
                  ),
                )}
              </nav>

              <div className="di-foot">
                <button
                  type="button"
                  className="di-foot-link"
                  onClick={goTop}
                  aria-label={t("nav.home")}
                >
                  top
                </button>

                <div className="di-foot-right">
                  {socials.map((social) => (
                    <a
                      key={social.name}
                      className="di-foot-link"
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {social.name}
                    </a>
                  ))}
                  <span className="di-divider" aria-hidden="true" />
                  <button
                    type="button"
                    className="di-foot-link"
                    onClick={() => setLocale(locale === "en" ? "ru" : "en")}
                    aria-label="Switch language"
                  >
                    {locale}
                  </button>
                  <button
                    type="button"
                    className="di-foot-link"
                    onClick={toggleTheme}
                    aria-label="Switch between dark and light mode"
                  >
                    {theme === "dark" ? "night" : "day"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

export default Header;

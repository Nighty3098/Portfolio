import { useRef } from "react";
import { useTranslate } from "../context/I18nContext";
import { useSectionReveal } from "../hooks/useSectionReveal";

function Footer() {
  const { t, locale } = useTranslate();
  const ref = useRef<HTMLElement>(null);

  useSectionReveal(ref, [locale]);

  return (
    <footer className="footer" ref={ref}>
      <div className="footer-inner" key={locale}>
        <div
          className="footer-bottom"
          data-reveal="fade"
          data-reveal-start="top bottom"
        >
          <span>© 2021-{new Date().getFullYear()} Nighty3098</span>
          <span>{t("footer.rights")}</span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;

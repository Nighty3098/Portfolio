import { useEffect } from "react";
import "./App.css";
import Hero from "./components/hero";
import About from "./components/about";
import Projects from "./components/projects";
import MyContacts from "./components/contacts";
import Footer from "./components/footer";
import Header from "./components/header";
import AllProjects from "./pages/AllProjects";
import ScrollProgress from "./components/scrollProgress";
import Seo from "./components/SEO";
import { HashRouter, Routes, Route, Link, useLocation } from "react-router-dom";
import LenisProvider from "./components/lenisProvider";
import NoiseOverlay from "./components/noiseOverlay";
import PageTransition from "./components/pageTransition";
import { useTranslate } from "./context/I18nContext";
import { useReducedMotion } from "./hooks/useReducedMotion";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type Lenis from "lenis";

function GotoSection() {
  const { search } = useLocation();

  useEffect(() => {
    if (!search) return;
    const params = new URLSearchParams(search);
    const section = params.get("goto");
    if (!section) return;
    requestAnimationFrame(() => {
      const el = document.getElementById(section);
      if (el) el.scrollIntoView({ behavior: "smooth" });
    });
  }, [search]);

  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();

  useEffect(() => {
    const lenis = (window as unknown as { __lenis?: Lenis }).__lenis;
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  }, [pathname]);

  return null;
}

function NotFound() {
  const { t } = useTranslate();

  return (
    <div className="App">
      <Seo title={t("not_found.title")} path="/404" />
      <Header />
      <section className="not-found">
        <h1 className="not-found-code">404</h1>
        <p className="not-found-text">{t("not_found.text")}</p>
        <Link to="/" className="btn">
          {t("not_found.back")}
        </Link>
      </section>
    </div>
  );
}

function App() {
  const reduce = useReducedMotion();

  useEffect(() => {
    // Expose the motion preference for debugging and CSS hooks.
    document.documentElement.dataset.motion = reduce ? "reduced" : "full";
  }, [reduce]);

  useEffect(() => {
    let cancelled = false;

    // Web fonts can change element heights after the first paint. Recalculate
    // every ScrollTrigger once they are ready so start/end positions stay
    // accurate.
    document.fonts?.ready.then(() => {
      if (cancelled) return;
      requestAnimationFrame(() => ScrollTrigger.refresh());
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <HashRouter>
      <LenisProvider>
        <NoiseOverlay />
        <PageTransition />
        <Routes>
          <Route
            path="/"
            element={
              <>
                <ScrollToTop />
                <GotoSection />
                <Seo />
                <div className="App">
                  <ScrollProgress />
                  <Header />
                  <Hero />
                  <About />
                  <Projects />
                  <MyContacts />
                  <Footer />
                </div>
              </>
            }
          />
          <Route
            path="/all-projects"
            element={
              <>
                <ScrollToTop />
                <AllProjects />
              </>
            }
          />
          <Route
            path="*"
            element={
              <>
                <ScrollToTop />
                <NotFound />
              </>
            }
          />
        </Routes>
      </LenisProvider>
    </HashRouter>
  );
}

export default App;

import { useRef, useEffect, useState } from "react";
import type { CSSProperties } from "react";
import { useTranslate } from "../context/I18nContext";
import { useSectionReveal } from "../hooks/useSectionReveal";
import SwapLabel from "./swapLabel";

const EMAIL = "night3098games@gmail.com";
const [EMAIL_USER] = EMAIL.split("@");

const socials = [
  { name: "Telegram", link: "https://t.me/Nighty3098" },
  { name: "KWork", link: "https://kwork.ru/user/nighty_3098" },
  { name: "Reddit", link: "https://www.reddit.com/user/DEVELOPER0x31/" },
  { name: "Github", link: "https://github.com/Nighty3098" },
];

function MyContacts() {
  const { t, locale } = useTranslate();
  const ref = useRef<HTMLDivElement>(null);
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [tilt] = useState(() => (Math.random() < 0.5 ? "-8deg" : "8deg"));

  useSectionReveal(ref, [locale]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const copyEmail = async () => {
    try {
      await navigator.clipboard.writeText(EMAIL);
    } catch {
      const el = document.createElement("textarea");
      el.value = EMAIL;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
    }
    setCopied(true);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => setCopied(false), 2200);
  };

  return (
    <div id="my-contacts" ref={ref} className="contacts" key={locale}>
      <div className="section-head" data-reveal="fade-up">
        <h2 className="section-title">
          {t("contacts.title_prefix")}{" "}
          <img
            src="me_2.webp"
            alt="me"
            className="title-img"
            style={{ ["--tilt" as string]: tilt } as CSSProperties}
            loading="lazy"
            decoding="async"
          />{" "}
          {t("contacts.title_suffix")}
        </h2>
      </div>

      <div className="contacts-email-wrap" data-reveal="scale">
        <button
          className="contacts-email-link"
          onClick={copyEmail}
          aria-label={`${t("contacts.copy")}: ${EMAIL}`}
        >
          <span className="contacts-email">
            <span className="contacts-email-part">{EMAIL_USER}@gmail.com</span>
          </span>
        </button>
        <div
          className={`contacts-copy-hint ${copied ? "copied" : ""}`}
          role="status"
          aria-live="polite"
        >
          <SwapLabel
            key={copied ? "copied" : "copy"}
            text={copied ? t("contacts.copied") : t("contacts.copy")}
          />
        </div>
      </div>

      <div className="contacts-socials" data-reveal="children">
        {socials.map((s) => (
          <a
            key={s.name}
            className="contacts-social"
            href={s.link}
            target="_blank"
            rel="noopener noreferrer"
          >
            {s.name}
          </a>
        ))}
      </div>
    </div>
  );
}

export default MyContacts;

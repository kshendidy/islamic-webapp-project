"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { useAppSetting } from "@/lib/app-settings";
import styles from "./site-navigation.module.css";

const links = [
  { href: "/", label: "الرئيسية" },
  { href: "/mushaf", label: "المصحف" },
  { href: "/prayer-times", label: "مواقيت الصلاة" },
  { href: "/calendar", label: "التقويم الهجري" },
  { href: "/ramadan", label: "رفيق رمضان" },
  { href: "/qibla", label: "القبلة" },
  { href: "/search", label: "البحث" },
  { href: "/azkar", label: "الأذكار" },
  { href: "/tasbih", label: "السبحة" },
  { href: "/hadith", label: "الأحاديث" },
  { href: "/saved", label: "المحفوظات" },
  { href: "/reading-plan", label: "خطة القراءة" },
  { href: "/quran-stories", label: "قصص القرآن" },
  { href: "/discover", label: "استكشف وتعلّم" },
];

export default function SiteNavigation() {
  const pathname = usePathname();
  const [language, setLanguage] = useAppSetting("language");
  const [darkMode, setDarkMode] = useAppSetting("darkMode");
  const [surahLanguage, setSurahLanguage] = useAppSetting("surahLanguage");
  const [dragging, setDragging] = useState(false);
  const drag = useRef<{ pointerId: number; startX: number; scrollLeft: number; moved: boolean } | null>(null);
  const suppressClick = useRef(false);

  function startDrag(event: PointerEvent<HTMLElement>) {
    suppressClick.current = false;
    if (event.pointerType !== "mouse" || event.button !== 0 || event.currentTarget.scrollWidth <= event.currentTarget.clientWidth) return;
    drag.current = { pointerId: event.pointerId, startX: event.clientX, scrollLeft: event.currentTarget.scrollLeft, moved: false };
  }

  function moveDrag(event: PointerEvent<HTMLElement>) {
    const active = drag.current;
    if (!active || active.pointerId !== event.pointerId) return;
    const distance = event.clientX - active.startX;
    if (!active.moved && Math.abs(distance) > 5) {
      active.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      setDragging(true);
    }
    if (active.moved) {
      event.preventDefault();
      event.currentTarget.scrollLeft = active.scrollLeft - distance;
    }
  }

  function endDrag(event: PointerEvent<HTMLElement>) {
    if (!drag.current || drag.current.pointerId !== event.pointerId) return;
    suppressClick.current = drag.current.moved && event.type === "pointerup";
    drag.current = null;
    setDragging(false);
  }

  function preventDraggedClick(event: MouseEvent<HTMLElement>) {
    if (suppressClick.current && event.detail !== 0) {
      event.preventDefault();
      event.stopPropagation();
    }
    suppressClick.current = false;
  }

  return (
    <header className="site-header" dir="rtl">
      <div className="site-header-inner">
        <Link href="/" className="site-brand" aria-label="مستكشف القرآن - الرئيسية">
          <span className="site-brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="M16 4.5 26.5 10.25v11.5L16 27.5 5.5 21.75v-11.5L16 4.5Z" />
              <path d="M11 12.25c1.7-1 3.4-1 5 0v9.1c-1.6-1-3.3-1-5 0v-9.1Zm10 0c-1.7-1-3.4-1-5 0v9.1c1.6-1 3.3-1 5 0v-9.1Z" />
            </svg>
          </span>
          <span className="site-brand-copy">
            <span className="site-brand-title">مستكشف القرآن</span>
            <span className="site-brand-subtitle">رفيقك للعبادة والمعرفة</span>
          </span>
        </Link>

        <nav
          className={`site-nav ${styles.scrollableNav}${dragging ? ` ${styles.dragging}` : ""}`}
          aria-label={language === "ar" ? "التنقل الرئيسي" : "Main navigation"}
          tabIndex={0}
          onPointerDown={startDrag}
          onPointerMove={moveDrag}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
          onClickCapture={preventDraggedClick}
          onDragStart={(event) => event.preventDefault()}
          onKeyDown={(event) => {
            if (event.target !== event.currentTarget || (event.key !== "ArrowLeft" && event.key !== "ArrowRight")) return;
            event.preventDefault();
            event.currentTarget.scrollLeft += event.key === "ArrowLeft" ? -120 : 120;
          }}
        >
          <div className="site-reader-actions">
            <div className="site-reader-actions-content">
              <button
                type="button"
                onClick={() => setSurahLanguage((current) => (current === "ar" ? "en" : "ar"))}
                className="site-reader-action"
                title={surahLanguage === "ar" ? "Show surah names in English" : "إظهار أسماء السور بالعربية"}
              >
                {surahLanguage === "ar" ? "AR 📖" : "EN 📖"}
              </button>
              <button
                type="button"
                onClick={() => setLanguage((current) => (current === "ar" ? "en" : "ar"))}
                className="site-reader-action"
                aria-label={language === "ar" ? "التبديل إلى الإنجليزية" : "Switch to Arabic"}
              >
                AR / EN
              </button>
              <button
                type="button"
                onClick={() => setDarkMode((current) => !current)}
                className="site-reader-action"
                aria-label={language === "ar" ? "تبديل الوضع الداكن" : "Toggle dark mode"}
                aria-pressed={darkMode}
              >
                ☀️ / 🌙
              </button>
            </div>
          </div>
          {links.map(({ href, label }) => {
            const isActive =
              href === "/"
                ? pathname === "/" || pathname.startsWith("/surah/")
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={`site-nav-link${isActive ? " is-active" : ""}`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div id="surah-reading-mode-actions" className="surah-reading-mode-actions" />
    </header>
  );
}

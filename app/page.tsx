"use client";

import { useAppSetting } from "@/lib/app-settings";
import Link from "next/link";
import { QRCodeSVG } from "qrcode.react";
import { startTransition, useEffect, useState } from "react";
import WorshipDashboard from "./worship-dashboard";
import RemembranceSection from "./remembrance/remembrance-page";
import DailyReflection from "./daily-reflection";

type Language = "ar" | "en";

const APP_SHARE_URL = "https://quranexplorer.vercel.app/";

const copy = {
  ar: {
    title: "مستكشف القرآن",
    subtitle: "مرجع إسلامي",
    language: "AR / EN",
    darkMode: "🌙 / ☀️",
    mushaf: "المصحف الشريف",
    mushafHint: "فهرس السور، متابعة القراءة، الآيات المحفوظة، التحميل دون اتصال",
    openMushaf: "افتح المصحف",
    shareTitle: "شارك مستكشف القرآن",
    shareDescription: "امسح هذا الرمز بهاتفك لفتح التطبيق ومشاركته مع الآخرين.",
    shareLinkLabel: "افتح التطبيق",
    shareQrTitle: "رمز QR لمشاركة مستكشف القرآن",
    copyLink: "نسخ الرابط",
    downloadAndroid: "تحميل تطبيق أندرويد",
    linkCopied: "تم نسخ الرابط.",
    copyLinkError: "تعذر نسخ الرابط. يمكنك نسخه من العنوان أعلاه.",
  },
  en: {
    title: "Quran Explorer",
    subtitle: "Islamic reference",
    language: "AR / EN",
    darkMode: "🌙 / ☀️",
    mushaf: "The Holy Mushaf",
    mushafHint: "Surah index, continue reading, saved verses, offline pack",
    openMushaf: "Open the Mushaf",
    shareTitle: "Share Quran Explorer",
    shareDescription: "Scan this code with your phone to open the app and share it with others.",
    shareLinkLabel: "Open the app",
    shareQrTitle: "QR code for Quran Explorer",
    copyLink: "Copy link",
    downloadAndroid: "Download Android app",
    linkCopied: "Link copied.",
    copyLinkError: "Couldn't copy the link. You can copy it from the address above.",
  },
} as const;

function readStored<T>(key: string, guard: (value: unknown) => value is T): T | null {
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return null;
    const parsed: unknown = JSON.parse(raw);
    return guard(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

const isLanguage = (value: unknown): value is Language => value === "ar" || value === "en";
const isBoolean = (value: unknown): value is boolean => typeof value === "boolean";

export default function Home() {
  const [language, setLanguage] = useAppSetting("language");
  const [darkMode, setDarkMode] = useAppSetting("darkMode");
  const [mounted, setMounted] = useState(false);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">("idle");

  useEffect(() => {
    const savedLanguage = readStored("quran-language", isLanguage);
    const savedDarkMode = readStored("quran-dark-mode", isBoolean);
    startTransition(() => {
      if (savedLanguage) setLanguage(savedLanguage);
      if (savedDarkMode !== null) setDarkMode(savedDarkMode);
      setMounted(true);
    });
  }, []);

  useEffect(() => {
    if (mounted) localStorage.setItem("quran-language", JSON.stringify(language));
  }, [language, mounted]);

  useEffect(() => {
    if (mounted) localStorage.setItem("quran-dark-mode", JSON.stringify(darkMode));
  }, [darkMode, mounted]);

  const currentText = copy[language];
  const copyShareLink = async () => {
    setCopyStatus("idle");
    try {
      await navigator.clipboard.writeText(APP_SHARE_URL);
      setCopyStatus("copied");
    } catch (error) {
      console.error("Could not copy the app share link.", error);
      setCopyStatus("error");
    }
  };

  return (
    <main
      lang={language}
      dir={language === "ar" ? "rtl" : "ltr"}
      className={`home-dashboard-page min-h-screen transition-colors duration-200 ${darkMode ? "home-dashboard-dark" : ""}`}
    >
      <RemembranceSection />
      <div className="home-dashboard-content mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="home-dashboard-header">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="home-dashboard-subtitle">{currentText.subtitle}</p>
              <h1 className="home-dashboard-title">{currentText.title}</h1>
            </div>
          </div>
        </header>

        <DailyReflection language={language} />
        <WorshipDashboard language={language} darkMode={darkMode} />

        <section className="home-stats-ribbon mt-8" aria-label={currentText.mushaf}>
          <div className="home-stat home-stat-featured">
            <span>{currentText.mushafHint}</span>
            <strong>{currentText.mushaf}</strong>
          </div>
          <Link href="/mushaf" className="home-stat">
            <strong>{currentText.openMushaf} ←</strong>
          </Link>
        </section>

        <section className="home-share-panel" aria-labelledby="home-share-title">
          <div className="home-share-copy">
            <p className="home-share-eyebrow">{currentText.shareLinkLabel}</p>
            <h2 id="home-share-title">{currentText.shareTitle}</h2>
            <p>{currentText.shareDescription}</p>
            <a className="home-share-link" href={APP_SHARE_URL}>
              {APP_SHARE_URL}
            </a>
            <div className="home-share-actions">
              <button
                type="button"
                className="home-share-copy-button"
                onClick={() => void copyShareLink()}
              >
                {currentText.copyLink}
              </button>
              <a
                href="/Quran%20Explorer.apk?v=1.1.1"
                download="Quran Explorer.apk"
                className="home-share-copy-button"
              >
                {currentText.downloadAndroid}
              </a>
              {copyStatus !== "idle" && (
                <p
                  className={`home-share-copy-status ${copyStatus === "error" ? "is-error" : ""}`}
                  role={copyStatus === "error" ? "alert" : "status"}
                >
                  {copyStatus === "copied" ? currentText.linkCopied : currentText.copyLinkError}
                </p>
              )}
            </div>
          </div>
          <div className="home-share-qr">
            <QRCodeSVG
              value={APP_SHARE_URL}
              size={184}
              level="M"
              marginSize={4}
              title={currentText.shareQrTitle}
            />
          </div>
        </section>
      </div>
    </main>
  );
}

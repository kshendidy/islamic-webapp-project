"use client";

import { useAppSetting } from "@/lib/app-settings";
import Link from "next/link";
import { startTransition, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  isStandaloneBismillahAyah,
  stripBismillahPrefix,
} from "@/lib/quran-text";
import {
  readAyahBookmarks,
  type AyahBookmark,
} from "@/lib/ayah-bookmarks";
import { getOfflineQuran } from "@/lib/offline-quran";
import { getOfflineValue } from "@/lib/offline-storage";
import OfflinePackManager from "../offline-pack-manager";
import ReadingPlanPanel from "../reading-plan-panel";

type Language = "ar" | "en";

type Ayah = {
  numberInSurah: number;
  text: string;
  arabicText: string;
  translationText: string;
};

type Surah = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs?: number;
  numberOfPages: number;
  revelationType: string;
  ayahs: Ayah[];
};

type QuranApiAyah = {
  numberInSurah: number;
  text: string;
  page: number;
};

type QuranApiSurah = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
  ayahs: QuranApiAyah[];
};

type QuranApiResponse = {
  data: {
    surahs: QuranApiSurah[];
  };
};

type ReadingPosition = {
  surahNumber: number;
  page: number;
  mushafPage?: number;
};

const copy = {
  ar: {
    title: "المصحف",
    subtitle: "المصحف الشريف وخدماته",
    surahs: "سور",
    verses: "آيات",
    surahIndex: "فهرس السور",
    surahNumber: "رقم السورة",
    pageCount: "عدد الصفحات",
    visibleSurahs: "السور الظاهرة",
    totalVerses: "إجمالي الآيات",
    featuredTopic: "الموضوع المميز",
    searchPlaceholder: "ابحث باسم السورة أو رقمها",
    featuredSurah: "السورة المميزة",
    openSurah: "فتح السورة",
    loading: "جارٍ تحميل كامل المصحف…",
    noMatches: "لا توجد نتائج مطابقة للبحث.",
    noMatchesHint: "جرّب اسم سورة أو رقمًا آخر.",
    language: "AR / EN",
    darkMode: "🌙 / ☀️",
    home: "العودة للرئيسية",
    previous: "السابق",
    next: "التالي",
    translation: "الترجمة",
    verse: "آية",
    versesText: "آيات",
    reading: "قراءة",
    by: "بواسطة",
    loadError: "تعذّر الوصول إلى بيانات القرآن الآن.",
    retry: "إعادة المحاولة",
    favorites: "مفضلة",
    favoriteSurahs: "السور المفضلة",
    addFavorite: "أضف إلى المفضلة",
    removeFavorite: "أزل من المفضلة",
    searchSurahs: "ابحث عن سورة بالاسم أو الرقم",
    selectSurah: "الانتقال إلى سورة",
    selectSurahPlaceholder: "اختر سورة من القائمة",
    selectSurahHint: "اختر أي سورة من سور القرآن للانتقال إليها مباشرة.",
  },
  en: {
    title: "The Mushaf",
    subtitle: "The Holy Quran and its services",
    surahs: "surahs",
    verses: "verses",
    surahIndex: "Surah index",
    surahNumber: "Surah number",
    pageCount: "Pages",
    visibleSurahs: "Visible surahs",
    totalVerses: "Total verses",
    featuredTopic: "Featured topic",
    searchPlaceholder: "Search surahs by name or number",
    featuredSurah: "Featured surah",
    openSurah: "Open surah",
    loading: "Loading the full Quran…",
    noMatches: "No surahs matched your search.",
    noMatchesHint: "Try another surah name or number.",
    language: "EN / AR",
    darkMode: "☀️ / 🌙",
    home: "Back to home",
    previous: "Previous",
    next: "Next",
    translation: "Translation",
    verse: "Verse",
    versesText: "verses",
    reading: "Reading",
    by: "by",
    loadError: "The Quran data could not be reached. Please try again.",
    retry: "Try again",
    favorites: "favorites",
    favoriteSurahs: "Favorite surahs",
    addFavorite: "Add to favorites",
    removeFavorite: "Remove from favorites",
    searchSurahs: "Search surahs by name or number",
    selectSurah: "Jump to a surah",
    selectSurahPlaceholder: "Choose a surah",
    selectSurahHint: "Choose any surah to open it directly.",
  },
};

const staticFeatured = [
  { en: "guidance", ar: "الهداية" },
  { en: "mercy", ar: "الرحمة" },
  { en: "faith", ar: "الإيمان" },
  { en: "justice", ar: "العدل" },
  { en: "hope", ar: "الأمل" },
  { en: "peace", ar: "السلام" },
  { en: "knowledge", ar: "العلم" },
  { en: "purpose", ar: "الغاية" },
  { en: "gratitude", ar: "الشكر" },
  { en: "truth", ar: "الحقيقة" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isQuranApiSurah(value: unknown): value is QuranApiSurah {
  return (
    isRecord(value) &&
    typeof value.number === "number" &&
    typeof value.name === "string" &&
    typeof value.englishName === "string" &&
    typeof value.englishNameTranslation === "string" &&
    (value.numberOfAyahs === undefined || typeof value.numberOfAyahs === "number") &&
    typeof value.revelationType === "string" &&
    Array.isArray(value.ayahs) &&
    value.ayahs.every(
      (ayah) =>
        isRecord(ayah) &&
        typeof ayah.numberInSurah === "number" &&
        typeof ayah.text === "string" &&
        Number.isInteger(ayah.page) &&
        Number(ayah.page) >= 1 &&
        Number(ayah.page) <= 604,
    )
  );
}

function isQuranApiResponse(value: unknown): value is QuranApiResponse {
  return (
    isRecord(value) &&
    isRecord(value.data) &&
    Array.isArray(value.data.surahs) &&
    value.data.surahs.length === 114 &&
    value.data.surahs.every(isQuranApiSurah)
  );
}

function readStoredJson(key: string): unknown {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) as unknown : null;
  } catch {
    return null;
  }
}

function isLanguage(value: unknown): value is Language {
  return value === "ar" || value === "en";
}

function normalizeSearchText(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[٠-٩]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, "");
}

function normalizeSurah(surah: QuranApiSurah): Surah {
  const hasStandaloneBismillahAyah =
    surah.ayahs[0]?.numberInSurah === 1 &&
    isStandaloneBismillahAyah(surah.ayahs[0].text);

  return {
    number: surah.number,
    name: surah.name,
    englishName: surah.englishName,
    englishNameTranslation: surah.englishNameTranslation,
    numberOfAyahs: Math.max(
      0,
      (surah.numberOfAyahs ?? surah.ayahs.length) - (hasStandaloneBismillahAyah ? 1 : 0),
    ),
    numberOfPages: new Set(surah.ayahs.map((ayah) => ayah.page)).size,
    revelationType: surah.revelationType,
    ayahs: surah.ayahs.map((ayah) => ({
      numberInSurah: ayah.numberInSurah,
      text: ayah.text,
      arabicText: ayah.text,
      translationText: "",
    })),
  };
}

function getSurahPreviewAyah(surah: Surah) {
  const firstAyah = surah.ayahs[0];
  if (!firstAyah) return undefined;

  if (isStandaloneBismillahAyah(firstAyah.arabicText)) {
    const nextAyah = surah.ayahs[1];
    return nextAyah
      ? {...nextAyah, arabicText: stripBismillahPrefix(nextAyah.arabicText)}
      : undefined;
  }

  return {...firstAyah, arabicText: stripBismillahPrefix(firstAyah.arabicText)};
}

export default function MushafPage() {
  const router = useRouter();
  const [language, setLanguage] = useAppSetting("language");
  const [darkMode, setDarkMode] = useAppSetting("darkMode");
  const [surahDisplayLanguage, setSurahDisplayLanguage] = useAppSetting("surahLanguage");
  const [surahs, setSurahs] = useState<Surah[]>([]);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [readingProgress, setReadingProgress] = useState<Record<number, number>>({});
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const savedFavorites = readStoredJson("quran-favorites");
    const savedDarkMode = readStoredJson("quran-dark-mode");
    const savedLanguage = readStoredJson("quran-language");
    const savedSurahDisplayLanguage = readStoredJson("quran-surah-display-language");

    startTransition(() => {
      if (
        Array.isArray(savedFavorites) &&
        savedFavorites.every((number) => Number.isInteger(number) && number > 0 && number <= 114)
      ) {
        setFavorites(savedFavorites);
      }
      if (typeof savedDarkMode === "boolean") setDarkMode(savedDarkMode);
      if (isLanguage(savedLanguage)) setLanguage(savedLanguage);
      if (isLanguage(savedSurahDisplayLanguage)) {
        setSurahDisplayLanguage(savedSurahDisplayLanguage);
      }
      setMounted(true);
    });
  }, []);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem("quran-language", JSON.stringify(language));
  }, [language, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem("quran-surah-display-language", JSON.stringify(surahDisplayLanguage));
  }, [mounted, surahDisplayLanguage]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem("quran-dark-mode", JSON.stringify(darkMode));
  }, [darkMode, mounted]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadQuran() {
      setIsLoading(true);
      setError(false);
      try {
        const [arabicResponse, englishResponse] = await Promise.all([
          fetch("https://api.alquran.cloud/v1/quran/ar.alafasy", { signal: controller.signal }),
          fetch("https://api.alquran.cloud/v1/quran/en.asad", { signal: controller.signal }),
        ]);
        if (!arabicResponse.ok || !englishResponse.ok) {
          throw new Error("The Quran data request failed.");
        }

        const [arabicData, englishData]: [unknown, unknown] = await Promise.all([
          arabicResponse.json(),
          englishResponse.json(),
        ]);
        if (!isQuranApiResponse(arabicData) || !isQuranApiResponse(englishData)) {
          throw new Error("The Quran data response had an unexpected format.");
        }

        const englishSurahs = new Map(
          englishData.data.surahs.map((surah) => [surah.number, surah]),
        );
        const combined = arabicData.data.surahs.map((surah) => {
          const english = englishSurahs.get(surah.number);
          if (!english || english.ayahs.length !== surah.ayahs.length) {
            throw new Error("The Quran editions do not match.");
          }

          const normalizedSurah = normalizeSurah(surah);
          return {
            ...normalizedSurah,
            ayahs: normalizedSurah.ayahs.map((ayah, index) => ({
              ...ayah,
              translationText: english.ayahs[index].text,
            })),
          };
        });

        setSurahs(combined);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        console.error("Could not load the online Quran data.", loadError);
        try {
          const translationId =
            (await getOfflineValue<string | number>("offline-translation-id")) ??
            "en.asad";
          const offlineQuran = await getOfflineQuran(translationId);
          if (!offlineQuran || controller.signal.aborted) {
            setError(true);
            return;
          }
          setSurahs(offlineQuran);
        } catch (offlineError) {
          if (controller.signal.aborted) return;
          console.error("Could not load the offline Quran data.", offlineError);
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadQuran();
    return () => controller.abort();
  }, [retryCount]);

  const locale = language === "ar" ? "ar-EG" : "en-US";
  const currentText = copy[language];
  const direction = language === "ar" ? "rtl" : "ltr";
  const [lastRead, setLastRead] = useState<ReadingPosition | null>(null);
  const [ayahBookmarks, setAyahBookmarks] = useState<AyahBookmark[]>([]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const readStoredReadingPositions = () => {
      const savedLastRead = readStoredJson("quran-last-read");
      let nextLastRead: ReadingPosition | null = null;
      if (
        isRecord(savedLastRead) &&
        Number.isInteger(savedLastRead.surahNumber) &&
        Number(savedLastRead.surahNumber) >= 1 &&
        Number(savedLastRead.surahNumber) <= 114 &&
        Number.isInteger(savedLastRead.page) &&
        Number(savedLastRead.page) >= 0
      ) {
        nextLastRead = {
          surahNumber: Number(savedLastRead.surahNumber),
          page: Number(savedLastRead.page),
          mushafPage:
            typeof savedLastRead.mushafPage === "number"
              ? savedLastRead.mushafPage
              : undefined,
        };
      }

      let nextBookmarks: AyahBookmark[] = [];
      try {
        nextBookmarks = readAyahBookmarks();
      } catch (bookmarkError) {
        console.error("Could not read saved Quran verse bookmarks.", bookmarkError);
      }

      const savedProgress = readStoredJson("quran-reading-progress");
      const nextProgress: Record<number, number> = {};
      if (isRecord(savedProgress)) {
        for (const [surahNumber, page] of Object.entries(savedProgress)) {
          const number = Number(surahNumber);
          if (
            Number.isInteger(number) &&
            number >= 1 &&
            number <= 114 &&
            Number.isInteger(page) &&
            Number(page) >= 0
          ) {
            nextProgress[number] = Number(page);
          }
        }
      }

      startTransition(() => {
        setLastRead(nextLastRead);
        setAyahBookmarks(nextBookmarks);
        setReadingProgress(nextProgress);
      });
    };

    readStoredReadingPositions();
    window.addEventListener("storage", readStoredReadingPositions);
    window.addEventListener("quran-bookmarks-updated", readStoredReadingPositions);

    return () => {
      window.removeEventListener("storage", readStoredReadingPositions);
      window.removeEventListener("quran-bookmarks-updated", readStoredReadingPositions);
    };
  }, []);

  const normalizedQuery = normalizeSearchText(query);
  const isSearching = normalizedQuery.length > 0;
  const filteredSurahs = useMemo(() => {
    if (!normalizedQuery) return surahs;

    if (/^\d{1,3}$/.test(normalizedQuery)) {
      const surahNumber = Number(normalizedQuery);
      return surahs.filter((surah) => surah.number === surahNumber);
    }

    return surahs.filter((surah) =>
      [surah.name, surah.englishName, surah.englishNameTranslation]
        .some((name) => normalizeSearchText(name).includes(normalizedQuery)),
    );
  }, [normalizedQuery, surahs]);

  const totalVerses = useMemo(
    () => surahs.reduce((sum, surah) => sum + Number(surah.numberOfAyahs ?? surah.ayahs?.length ?? 0), 0),
    [surahs],
  );
  const featuredSurah = isSearching ? null : (filteredSurahs[0] ?? surahs[0]);
  const featuredPreviewAyah = featuredSurah ? getSurahPreviewAyah(featuredSurah) : undefined;
  const favoriteSurahs = surahs.filter((surah) => favorites.includes(surah.number));

  const toggleFavorite = (number: number) => {
    const next = favorites.includes(number)
      ? favorites.filter((item) => item !== number)
      : [...favorites, number];

    setFavorites(next);
    localStorage.setItem("quran-favorites", JSON.stringify(next));
  };

  return (
    <main
      lang={language}
      dir={direction}
      className={`home-dashboard-page mushaf-index-page min-h-screen transition-colors duration-200 ${darkMode ? "home-dashboard-dark" : ""}`}
    >
      <div className="home-dashboard-content mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <header className="home-dashboard-header">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="home-dashboard-subtitle">
                {currentText.subtitle}
              </p>
              <h1 className="home-dashboard-title">
                {currentText.title}
              </h1>
            </div>
          </div>
        </header>

        <section className="home-stats-ribbon" aria-label={currentText.surahIndex}>
          <div className="home-stat">
            <span>{currentText.visibleSurahs}</span>
            <strong>{filteredSurahs.length.toLocaleString(locale)}</strong>
          </div>
          <div className="home-stat">
            <span>{currentText.totalVerses}</span>
            <strong>{Number(totalVerses).toLocaleString(locale)}</strong>
          </div>
          <div className="home-stat home-stat-featured">
            <span>{currentText.featuredTopic}</span>
            <strong>
              {featuredSurah 
                ? (language === "ar" 
                    ? staticFeatured[(featuredSurah.number - 1) % staticFeatured.length]?.ar
                    : staticFeatured[(featuredSurah.number - 1) % staticFeatured.length]?.en)
                : (language === "ar" ? "الهداية" : "Guidance")}
            </strong>
          </div>
        </section>

        <ReadingPlanPanel language={language} darkMode={darkMode} />

        <section className={`mb-8 rounded-[28px] border p-6 shadow-lg backdrop-blur-sm transition-colors duration-200 ${darkMode ? "border-slate-700 bg-slate-800/80 shadow-slate-900/30" : "border-slate-200 bg-white/80 shadow-slate-200/60"}`}>
          <label className={`flex items-center gap-3 rounded-2xl border px-4 py-3.5 transition-colors duration-200 ${darkMode ? "border-slate-600 bg-slate-700 focus-within:border-amber-500 focus-within:ring-amber-900" : "border-slate-200 bg-slate-50 focus-within:border-amber-400 focus-within:ring-amber-100"} focus-within:ring-2`}>
            <span className="text-xl" aria-hidden="true">🔎</span>
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={currentText.searchPlaceholder}
              aria-label={currentText.searchSurahs}
              autoComplete="off"
              className={`w-full border-0 bg-transparent text-base placeholder:text-slate-400 focus:outline-none transition-colors duration-200 ${darkMode ? "text-slate-100 placeholder:text-slate-500" : "text-slate-800"}`}
            />
          </label>
        </section>

        <section className={`mb-8 rounded-[28px] border p-5 shadow-sm transition-colors duration-200 ${darkMode ? "border-slate-700 bg-slate-800/80" : "border-slate-200 bg-white/90"}`}>
          <label
            htmlFor="surah-picker"
            className={`mb-2 block text-sm font-bold ${darkMode ? "text-slate-200" : "text-slate-800"}`}
          >
            {currentText.selectSurah}
          </label>
          <select
            id="surah-picker"
            defaultValue=""
            disabled={isLoading || error}
            onChange={(event) => {
              const selectedNumber = Number(event.currentTarget.value);
              if (Number.isInteger(selectedNumber) && selectedNumber >= 1 && selectedNumber <= 114) {
                const destination = `/surah/${selectedNumber}`;
                if (navigator.onLine) router.push(destination);
                // Hard navigation lets the service worker serve the cached document offline.
                // eslint-disable-next-line @next/next/no-location-assign-relative-destination
                else window.location.href = destination;
              }
            }}
            className={`w-full rounded-2xl border px-4 py-3 text-base font-medium transition-colors focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:opacity-60 ${darkMode ? "border-slate-600 bg-slate-700 text-slate-100 focus:border-amber-500 focus:ring-amber-900" : "border-slate-200 bg-slate-50 text-slate-800 focus:border-amber-400 focus:ring-amber-100"}`}
          >
            <option value="" disabled>
              {isLoading ? currentText.loading : currentText.selectSurahPlaceholder}
            </option>
            {surahs.map((surah) => (
              <option key={surah.number} value={surah.number}>
                {Number(surah.number).toLocaleString(locale)}.{" "}
                {surahDisplayLanguage === "ar"
                  ? `${surah.name} — ${surah.englishName}`
                  : `${surah.englishName} — ${surah.englishNameTranslation}`}
              </option>
            ))}
          </select>
          <p className={`mt-2 text-sm ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
            {currentText.selectSurahHint}
          </p>
        </section>

        {error ? (
          <div role="alert" className={`mb-8 flex flex-wrap items-center justify-between gap-4 rounded-[28px] border p-5 transition-colors duration-200 ${darkMode ? "border-red-900 bg-red-950 text-red-200" : "border-red-200 bg-red-50 text-red-700"}`}>
            <p>{currentText.loadError}</p>
            <button
              type="button"
              onClick={() => setRetryCount((count) => count + 1)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${darkMode ? "bg-red-800 text-white hover:bg-red-700" : "bg-red-800 text-white hover:bg-red-700"}`}
            >
              {currentText.retry}
            </button>
          </div>
        ) : null}

        {!isSearching && lastRead && lastRead.surahNumber ? (
          <section className={`mb-8 rounded-[28px] border p-4 sm:p-6 shadow-sm transition-colors duration-200 ${darkMode ? "border-amber-700 bg-amber-950/30" : "border-amber-200 bg-amber-50"}`}>
            <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex-1 min-w-0">
                <p className={`text-xs font-semibold uppercase tracking-[0.28em] ${darkMode ? "text-amber-300" : "text-amber-700"}`}>
                  {language === "ar" ? "استمرار القراءة" : "Continue reading"}
                </p>
                <h2 className={`mt-1 sm:mt-2 text-lg sm:text-2xl font-bold truncate ${darkMode ? "text-slate-100" : "text-slate-900"}`}>
                  {surahs.find((surah) => surah.number === lastRead.surahNumber)?.name ?? `Surah ${lastRead.surahNumber}`}
                </h2>
                <p className={`mt-1 sm:mt-2 text-xs sm:text-sm ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
                  {language === "ar" ? `الصفحة ${lastRead.mushafPage ?? lastRead.page + 1}` : `Page ${lastRead.mushafPage ?? lastRead.page + 1}`}
                </p>
              </div>
              <Link
                href={`/surah/${lastRead.surahNumber}`}
                className={`flex-shrink-0 rounded-full border px-3 sm:px-5 py-2 sm:py-3 text-xs sm:text-sm font-semibold transition-colors duration-200 whitespace-nowrap ${darkMode ? "border-amber-600 bg-amber-700 text-white hover:bg-amber-600" : "border-amber-300 bg-white text-amber-800 hover:bg-amber-100"}`}
              >
                {language === "ar" ? "متابعة" : "Resume"}
              </Link>
            </div>
          </section>
        ) : null}

        {!isSearching && ayahBookmarks.length > 0 && (
          <section className={`mb-8 rounded-[28px] border p-4 sm:p-6 shadow-sm ${darkMode ? "border-amber-700 bg-amber-950/30" : "border-amber-200 bg-amber-50"}`}>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className={`text-xs font-semibold uppercase tracking-[0.2em] ${darkMode ? "text-amber-300" : "text-amber-800"}`}>
                  🔖 {language === "ar" ? "آياتي المحفوظة" : "Saved verses"}
                </p>
                <h2 className={`mt-1 text-lg font-bold ${darkMode ? "text-slate-100" : "text-slate-900"}`}>
                  {ayahBookmarks.length} {language === "ar" ? "آية" : ayahBookmarks.length === 1 ? "verse" : "verses"}
                </h2>
              </div>
              <Link
                href="/saved"
                className={`rounded-full border px-4 py-2 text-sm font-bold ${darkMode ? "border-amber-500 bg-amber-700 text-white hover:bg-amber-600" : "border-amber-400 bg-amber-800 text-white hover:bg-amber-700"}`}
              >
                {language === "ar" ? "إدارة المحفوظات" : "Manage saved verses"}
              </Link>
            </div>
            <div className="flex flex-wrap gap-2">
              {ayahBookmarks.slice(0, 5).map((bookmark) => (
                <Link
                  key={bookmark.id}
                  href={`/surah/${bookmark.surahNumber}#quran-ayah-${bookmark.ayahNumber}`}
                  className={`rounded-xl border px-3 py-2 text-sm font-semibold ${darkMode ? "border-slate-600 bg-slate-800 text-slate-100 hover:bg-slate-700" : "border-amber-200 bg-white text-amber-900 hover:bg-amber-100"}`}
                >
                  {language === "ar" ? bookmark.surahName : bookmark.englishName} ·{" "}
                  {language === "ar" ? "آية" : "Verse"} {bookmark.ayahNumber}
                </Link>
              ))}
            </div>
          </section>
        )}

        <OfflinePackManager language={language} darkMode={darkMode} />

        {!isSearching && favoriteSurahs.length > 0 ? (
          <section className={`mb-8 rounded-[28px] border p-6 shadow-sm transition-colors duration-200 ${darkMode ? "border-slate-700 bg-slate-800" : "border-violet-200 bg-violet-50"}`}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className={`text-2xl font-bold transition-colors duration-200 ${darkMode ? "text-slate-100" : "text-violet-900"}`}>{currentText.favoriteSurahs}</h2>
              <span className={`rounded-full px-3.5 py-1.5 text-sm font-bold transition-colors duration-200 ${darkMode ? "bg-slate-700 text-slate-200" : "bg-violet-200 text-violet-900"}`}>
                {favoriteSurahs.length}
              </span>
            </div>
            <div className="flex flex-wrap gap-3">
              {favoriteSurahs.map((surah) => (
                <Link key={surah.number} href={`/surah/${surah.number}`} className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors duration-200 ${darkMode ? "border-slate-600 bg-slate-700 text-slate-200 hover:bg-slate-600" : "border-violet-200 bg-white text-violet-800 hover:bg-violet-100"}`}>
                  {surahDisplayLanguage === "ar" ? surah.name : surah.englishName}
                </Link>
              ))}
            </div>
          </section>
        ) : null}

        {featuredSurah && !isLoading ? (
          <section className={`mb-8 rounded-[28px] border p-7 text-white shadow-xl transition-colors duration-200 ${darkMode ? "border-slate-700 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 shadow-slate-900/40" : "border-amber-200 bg-gradient-to-r from-amber-900 via-amber-800 to-amber-800 shadow-amber-950/20"}`}>
            <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <p className={`mb-2 text-xs font-semibold uppercase tracking-widest transition-colors duration-200 ${darkMode ? "text-slate-400" : "text-amber-100"}`}>{currentText.featuredSurah}</p>
                <h2 className="text-3xl font-bold md:text-4xl">{surahDisplayLanguage === "ar" ? featuredSurah.name : featuredSurah.englishName}</h2>
                <p className={`mt-3 text-lg transition-colors duration-200 ${darkMode ? "text-slate-300" : "text-amber-100"}`}>
                  {surahDisplayLanguage === "ar" ? featuredSurah.englishName : featuredSurah.name} • {Number(featuredSurah.numberOfAyahs ?? 0).toLocaleString(locale)} {currentText.versesText}
                </p>
              </div>
              <Link
                href={`/surah/${featuredSurah.number}`}
                className={`rounded-full border px-6 py-3 text-base font-medium transition-all duration-200 whitespace-nowrap ${darkMode ? "border-slate-600 bg-slate-700 hover:bg-slate-600" : "border-white/20 bg-white/10 hover:bg-white/15"}`}
              >
                {currentText.openSurah}
              </Link>
            </div>

            {surahDisplayLanguage === "ar" ? (
              <>
                <p className="mt-7 text-right text-4xl leading-[2.5] font-medium sm:text-5xl">
                  {featuredPreviewAyah?.arabicText ?? ""}
                </p>
                <div className={`mt-7 rounded-2xl border p-6 transition-colors duration-200 ${darkMode ? "border-slate-600 bg-slate-800/50" : "border-white/15 bg-black/10"}`}>
                  <p className={`text-xs font-semibold uppercase tracking-widest transition-colors duration-200 ${darkMode ? "text-slate-400" : "text-amber-100"}`}>{currentText.translation}</p>
                  <p className="mt-4 text-lg leading-8">{featuredPreviewAyah?.translationText ?? ""}</p>
                </div>
              </>
            ) : (
              <>
                <p className="mt-7 text-left text-lg leading-8 font-medium">
                  {featuredPreviewAyah?.translationText ?? ""}
                </p>
                <div className={`mt-7 rounded-2xl border p-6 transition-colors duration-200 ${darkMode ? "border-slate-600 bg-slate-800/50" : "border-white/15 bg-black/10"}`}>
                  <p className={`text-xs font-semibold uppercase tracking-widest transition-colors duration-200 ${darkMode ? "text-slate-400" : "text-amber-100"}`}>{currentText.translation}</p>
                  <p className="mt-4 text-right text-2xl leading-8">{featuredPreviewAyah?.arabicText ?? ""}</p>
                </div>
              </>
            )}
          </section>
        ) : null}

        {!isLoading && !error && (
          <h2 className={`mb-4 text-2xl font-bold ${darkMode ? "text-slate-100" : "text-slate-900"}`}>
            {currentText.surahIndex}
          </h2>
        )}

        {isLoading ? (
          <div className={`rounded-[24px] border p-10 text-center shadow-sm transition-colors duration-200 ${darkMode ? "border-slate-700 bg-slate-800 text-slate-400" : "border-slate-200 bg-white text-slate-600"}`}>
            {currentText.loading}
          </div>
        ) : (
          <section className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {filteredSurahs.length > 0 ? (
              filteredSurahs.map((surah) => {
                const previewAyah = getSurahPreviewAyah(surah);
                return (
                <div key={surah.number} className={`group rounded-[24px] border p-6 shadow-sm transition-all duration-200 hover:-translate-y-1 ${darkMode ? "border-slate-700 bg-slate-800 hover:border-slate-600 hover:shadow-slate-900/50" : "border-slate-200 bg-white hover:border-amber-200 hover:shadow-lg"}`}>
                  <div className="mb-5 flex items-start justify-between gap-4">
                    <div className="flex-1">
                      <p className={`text-xs font-semibold uppercase tracking-[0.3em] transition-colors duration-200 ${darkMode ? "text-slate-400" : "text-amber-700"}`}>
                        {currentText.surahNumber}: {Number(surah.number).toLocaleString(locale)}
                      </p>
                      <h3 className={`mt-2 text-2xl font-bold leading-tight transition-colors duration-200 ${darkMode ? "text-slate-100" : "text-slate-900"}`}>{surahDisplayLanguage === "ar" ? surah.name : surah.englishName}</h3>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.preventDefault();
                          toggleFavorite(surah.number);
                        }}
                        className={`rounded-full border px-3 py-2 text-lg transition-colors duration-200 ${darkMode ? "border-slate-600 bg-slate-700 text-slate-300 hover:bg-slate-600" : "border-violet-200 bg-violet-50 text-violet-800 hover:bg-violet-100"}`}
                        aria-label={favorites.includes(surah.number) ? currentText.removeFavorite : currentText.addFavorite}
                      >
                        {favorites.includes(surah.number) ? "★" : "☆"}
                      </button>
                      <span className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-200 ${darkMode ? "border-slate-600 bg-slate-700 text-slate-300" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                        {Number(surah.numberOfAyahs ?? 0).toLocaleString(locale)}
                      </span>
                      <span className={`rounded-full border px-3 py-1 text-xs font-medium transition-colors duration-200 ${darkMode ? "border-amber-700 bg-amber-900/30 text-amber-200" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                        {currentText.pageCount}: {surah.numberOfPages.toLocaleString(locale)}
                      </span>
                    </div>
                  </div>

                  <Link href={`/surah/${surah.number}`} className="block">
                    <p className={`text-xs font-semibold uppercase tracking-wide transition-colors duration-200 ${darkMode ? "text-slate-400" : "text-slate-500"}`}>{surahDisplayLanguage === "ar" ? surah.englishName : surah.name}</p>
                    <p className={`mt-1 text-sm transition-colors duration-200 ${darkMode ? "text-slate-400" : "text-slate-600"}`}>{surah.englishNameTranslation}</p>
                    <p className={`mt-4 text-xs uppercase tracking-[0.2em] transition-colors duration-200 ${darkMode ? "text-slate-500" : "text-slate-400"}`}>{surah.revelationType}</p>

                    {Number(readingProgress[surah.number] ?? 0) > 0 && (
                      <div className={`mt-4 inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] font-semibold ${darkMode ? "border-amber-700 bg-amber-900/30 text-amber-200" : "border-amber-200 bg-amber-50 text-amber-800"}`}>
                        📍 {language === "ar" ? `استئناف ${Number(readingProgress[surah.number] ?? 0) + 1}` : `Resume ${Number(readingProgress[surah.number] ?? 0) + 1}`}
                      </div>
                    )}

                    {surahDisplayLanguage === "ar" ? (
                      <>
                        <p className={`mt-5 text-right text-3xl leading-relaxed transition-colors duration-200 ${darkMode ? "text-slate-100" : "text-slate-900"}`}>
                          {previewAyah?.arabicText ?? ""}
                        </p>
                        <p className={`mt-5 text-sm leading-7 transition-colors duration-200 ${darkMode ? "text-slate-400" : "text-slate-600"}`}>{previewAyah?.translationText ?? ""}</p>
                      </>
                    ) : (
                      <>
                        <p className={`mt-5 text-sm leading-7 transition-colors duration-200 ${darkMode ? "text-slate-400" : "text-slate-600"}`}>{previewAyah?.translationText ?? ""}</p>
                        <p className={`mt-5 text-right text-2xl leading-relaxed transition-colors duration-200 ${darkMode ? "text-slate-100" : "text-slate-900"}`}>
                          {previewAyah?.arabicText ?? ""}
                        </p>
                      </>
                    )}
                  </Link>
                </div>
                );
              })
            ) : (
              <div className={`rounded-[24px] border-dashed p-12 text-center shadow-sm transition-colors duration-200 md:col-span-2 xl:col-span-3 ${darkMode ? "border border-slate-700 bg-slate-800" : "border border-slate-300 bg-white"}`}>
                <p className={`text-xl font-semibold transition-colors duration-200 ${darkMode ? "text-slate-100" : "text-slate-900"}`}>{currentText.noMatches}</p>
                <p className={`mt-3 transition-colors duration-200 ${darkMode ? "text-slate-400" : "text-slate-500"}`}>{currentText.noMatchesHint}</p>
              </div>
            )}
          </section>
        )}
      </div>
    </main>
  );
}

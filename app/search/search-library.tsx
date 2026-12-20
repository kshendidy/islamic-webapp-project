"use client";

import { useAppSetting } from "@/lib/app-settings";
import Link from "next/link";
import { startTransition, type FormEvent, useEffect, useMemo, useState } from "react";
import { azkar } from "../azkar/azkar-library";
import { quranStories } from "../quran-stories/stories";
import {
  type HadithSearchMatch,
  type QuranSearchMatch,
  searchHadithCollections,
  searchQuran,
} from "@/lib/unified-search";

type SearchResults = {
  quran: QuranSearchMatch[];
  hadith: HadithSearchMatch[];
  hadithFailures: string[];
  quranError: string;
  hadithError: string;
};

function normalizeText(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .toLocaleLowerCase();
}

function truncate(text: string, length = 220) {
  return text.length > length ? `${text.slice(0, length).trim()}…` : text;
}

export default function SearchLibrary() {
  const [language, setLanguage] = useAppSetting("language");
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [searchRevision, setSearchRevision] = useState(0);
  const [results, setResults] = useState<SearchResults | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    try {
      const savedLanguage: unknown = JSON.parse(localStorage.getItem("quran-language") ?? "null");
      if (savedLanguage === "ar" || savedLanguage === "en") {
        startTransition(() => setLanguage(savedLanguage));
      }
    } catch (error) {
      console.error("Could not read the saved app language.", error);
    }
  }, []);

  useEffect(() => {
    if (!submittedQuery) return;
    const controller = new AbortController();

    Promise.allSettled([
      searchQuran(submittedQuery, language, controller.signal),
      searchHadithCollections(submittedQuery, language, controller.signal),
    ])
      .then(([quranResult, hadithResult]) => {
        if (controller.signal.aborted) return;
        setResults({
          quran: quranResult.status === "fulfilled" ? quranResult.value : [],
          hadith: hadithResult.status === "fulfilled" ? hadithResult.value.matches : [],
          hadithFailures:
            hadithResult.status === "fulfilled"
              ? hadithResult.value.failedCollections
              : [],
          quranError:
            quranResult.status === "rejected"
              ? quranResult.reason instanceof Error
                ? quranResult.reason.message
                : "Quran search failed."
              : "",
          hadithError:
            hadithResult.status === "rejected"
              ? hadithResult.reason instanceof Error
                ? hadithResult.reason.message
                : "Hadith search failed."
              : "",
        });
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [language, searchRevision, submittedQuery]);

  const normalizedQuery = normalizeText(submittedQuery);
  const azkarResults = useMemo(
    () =>
      submittedQuery
        ? azkar
            .filter((dhikr) =>
              normalizeText(
                `${dhikr.title} ${dhikr.text} ${dhikr.verses?.map((verse) => verse.text).join(" ") ?? ""} ${dhikr.transliteration ?? ""} ${dhikr.meaning ?? ""} ${dhikr.source}`,
              ).includes(normalizedQuery),
            )
            .slice(0, 20)
        : [],
    [normalizedQuery, submittedQuery],
  );
  const storyResults = useMemo(
    () =>
      submittedQuery
        ? quranStories
            .filter((story) =>
              normalizeText(
                `${story.titleAr} ${story.titleEn} ${story.summaryAr} ${story.summaryEn} ${story.lessonAr} ${story.lessonEn} ${story.references.join(" ")}`,
              ).includes(normalizedQuery),
            )
            .slice(0, 20)
        : [],
    [normalizedQuery, submittedQuery],
  );

  const isArabic = language === "ar";
  const totalResults =
    (results?.quran.length ?? 0) +
    (results?.hadith.length ?? 0) +
    azkarResults.length +
    storyResults.length;

  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextQuery = query.trim();
    if (!nextQuery) {
      setLoading(false);
      setSubmittedQuery("");
      setResults(null);
      return;
    }
    setLoading(true);
    setSubmittedQuery(nextQuery);
    setSearchRevision((revision) => revision + 1);
    setResults(null);
  };

  return (
    <main dir={isArabic ? "rtl" : "ltr"} lang={language} className="min-h-screen px-4 py-8 text-amber-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl">
        <nav className="mb-6">
          <Link href="/" className="rounded-full border border-amber-200 bg-white/80 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-50">
            {isArabic ? "العودة إلى الرئيسية" : "Back to home"}
          </Link>
        </nav>
        <header className="mb-7 rounded-[30px] bg-gradient-to-br from-amber-950 via-amber-900 to-amber-800 p-7 text-white shadow-xl sm:p-10">
          <p className="text-sm font-bold tracking-wide text-amber-200">
            {isArabic ? "القرآن والحديث والأذكار والقصص" : "Quran, hadith, adhkar, and stories"}
          </p>
          <h1 className="mt-2 text-4xl font-black sm:text-5xl">
            {isArabic ? "ابحث في المكتبة" : "Search the library"}
          </h1>
          <p className="mt-4 max-w-3xl leading-7 text-amber-50">
            {isArabic
              ? "ابحث عن آية أو حديث أو ذكر أو قصة. تُحمّل نتائج الحديث عند الطلب وقد تحتاج إلى اتصال بالإنترنت."
              : "Find a verse, hadith, dhikr, or story. Hadith collections load on demand and may require an internet connection."}
          </p>
        </header>

        <form onSubmit={submitSearch} className="mb-7 flex flex-col gap-3 rounded-[24px] border border-amber-200 bg-white/90 p-4 shadow-sm sm:flex-row">
          <label htmlFor="library-search" className="sr-only">
            {isArabic ? "ابحث في المكتبة" : "Search the library"}
          </label>
          <input
            id="library-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={isArabic ? "اكتب كلمة أو عبارة..." : "Enter a word or phrase..."}
            className="min-w-0 flex-1 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-base outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
          />
          <button
            type="submit"
            disabled={!query.trim() || loading}
            className="rounded-xl bg-amber-800 px-6 py-3 font-bold text-white hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading
              ? isArabic ? "جارٍ البحث..." : "Searching..."
              : isArabic ? "بحث" : "Search"}
          </button>
        </form>

        {loading && (
          <p role="status" className="rounded-2xl border border-amber-200 bg-white/90 p-6 text-center">
            {isArabic
              ? "جارٍ البحث في النصوص المحفوظة وتحميل مجموعات الحديث..."
              : "Searching saved texts and loading hadith collections..."}
          </p>
        )}

        {results && !loading && (
          <div className="space-y-7">
            <p role="status" className="text-sm font-semibold text-slate-600">
              {isArabic
                ? `${totalResults.toLocaleString("ar-EG")} نتيجة لعبارة «${submittedQuery}»`
                : `${totalResults.toLocaleString("en-US")} results for “${submittedQuery}”`}
            </p>

            {results.quranError && (
              <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
                {isArabic
                  ? "تعذّر البحث في القرآن؛ تأكد من اتصالك أو تنزيل مكتبة القرآن."
                  : "Quran search was unavailable; check your connection or download the Quran library."}
              </p>
            )}
            {results.hadithError && (
              <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
                {isArabic
                  ? "تعذّر تحميل مجموعات الحديث. لا تزال نتائج الأقسام الأخرى متاحة."
                  : "Hadith collections could not be loaded. Results from other sections are still available."}
              </p>
            )}
            {results.hadithFailures.length > 0 && (
              <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
                {isArabic
                  ? `تعذّر تحميل بعض المجموعات: ${results.hadithFailures.join("، ")}`
                  : `Some collections could not be searched: ${results.hadithFailures.join(", ")}`}
              </p>
            )}

            {results.quran.length > 0 && (
              <section aria-labelledby="quran-search-results">
                <h2 id="quran-search-results" className="mb-3 text-2xl font-black">
                  {isArabic ? "آيات قرآنية" : "Quran verses"}
                </h2>
                <div className="grid gap-3">
                  {results.quran.map((match) => (
                    <Link
                      key={`${match.surahNumber}:${match.ayahNumber}`}
                      href={`/surah/${match.surahNumber}#quran-ayah-${match.ayahNumber}`}
                      className="rounded-2xl border border-amber-200 bg-white/90 p-5 hover:border-amber-400"
                    >
                      <p className="font-bold text-amber-800">
                        {isArabic ? match.surahName : match.englishName}
                        {" · "}
                        {isArabic ? `الآية ${match.ayahNumber}` : `Verse ${match.ayahNumber}`}
                      </p>
                      <p className="mt-2 leading-8">{match.text}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {results.hadith.length > 0 && (
              <section aria-labelledby="hadith-search-results">
                <h2 id="hadith-search-results" className="mb-3 text-2xl font-black">
                  {isArabic ? "أحاديث" : "Hadith"}
                </h2>
                <div className="grid gap-3">
                  {results.hadith.map((match) => {
                    const params = new URLSearchParams({
                      collection: match.collection,
                      search: submittedQuery,
                    });
                    return (
                      <Link
                        key={`${match.collection}:${match.hadithNumber}`}
                        href={`/hadith?${params.toString()}`}
                        className="rounded-2xl border border-amber-200 bg-white/90 p-5 hover:border-amber-400"
                      >
                        <p className="font-bold text-amber-800">
                          {match.collectionName} · {match.hadithNumber}
                        </p>
                        <p className="mt-2 leading-7">{truncate(match.text)}</p>
                      </Link>
                    );
                  })}
                </div>
              </section>
            )}

            {azkarResults.length > 0 && (
              <section aria-labelledby="azkar-search-results">
                <h2 id="azkar-search-results" className="mb-3 text-2xl font-black">
                  {isArabic ? "أذكار" : "Adhkar"}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {azkarResults.map((item) => (
                    <Link
                      key={item.id}
                      href={`/azkar#dhikr-${item.id}`}
                      className="rounded-2xl border border-amber-200 bg-white/90 p-5 hover:border-amber-400"
                    >
                      <h3 className="font-bold">{item.title}</h3>
                      <p className="mt-2 leading-7">{truncate(item.text)}</p>
                      <p className="mt-2 text-xs text-slate-500">{item.source}</p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {storyResults.length > 0 && (
              <section aria-labelledby="story-search-results">
                <h2 id="story-search-results" className="mb-3 text-2xl font-black">
                  {isArabic ? "قصص قرآنية" : "Quran stories"}
                </h2>
                <div className="grid gap-3 sm:grid-cols-2">
                  {storyResults.map((story) => (
                    <Link
                      key={story.id}
                      href={`/quran-stories/${story.id}`}
                      className="rounded-2xl border border-amber-200 bg-white/90 p-5 hover:border-amber-400"
                    >
                      <h3 className="font-bold">{isArabic ? story.titleAr : story.titleEn}</h3>
                      <p className="mt-2 leading-7">
                        {truncate(isArabic ? story.summaryAr : story.summaryEn)}
                      </p>
                      <p className="mt-2 text-xs text-slate-500">
                        {story.references.join(" · ")}
                      </p>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {totalResults === 0 && !results.quranError && !results.hadithError && (
              <p className="rounded-2xl border border-amber-200 bg-white/90 p-8 text-center">
                {isArabic ? "لم نعثر على نتائج مطابقة." : "No matching results were found."}
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

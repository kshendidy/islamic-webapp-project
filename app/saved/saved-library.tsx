"use client";

import { useAppSetting } from "@/lib/app-settings";
import Link from "next/link";
import { startTransition, useEffect, useMemo, useState } from "react";
import {
  type AyahBookmark,
  readAyahBookmarks,
  writeAyahBookmarks,
} from "@/lib/ayah-bookmarks";

export default function SavedLibrary() {
  const [bookmarks, setBookmarks] = useState<AyahBookmark[]>([]);
  const [drafts, setDrafts] = useState<Record<string, { collection: string; note: string }>>({});
  const [language, setLanguage] = useAppSetting("language");
  const [error, setError] = useState("");

  useEffect(() => {
    try {
      const savedLanguage: unknown = JSON.parse(localStorage.getItem("quran-language") ?? "null");
      startTransition(() => {
        if (savedLanguage === "ar" || savedLanguage === "en") setLanguage(savedLanguage);
        setBookmarks(readAyahBookmarks());
      });
    } catch (loadError) {
      console.error("Could not load saved Quran verses.", loadError);
      startTransition(() =>
        setError(language === "ar" ? "تعذّر تحميل الآيات المحفوظة." : "Could not load saved verses."),
      );
    }
  }, [language]);

  const groupedBookmarks = useMemo(() => {
    const groups = new Map<string, AyahBookmark[]>();
    for (const bookmark of bookmarks) {
      const group = groups.get(bookmark.collection) ?? [];
      group.push(bookmark);
      groups.set(bookmark.collection, group);
    }
    return [...groups.entries()];
  }, [bookmarks]);

  const updateBookmark = (id: string, changes: Partial<Pick<AyahBookmark, "collection" | "note">>) => {
    const next = bookmarks.map((bookmark) =>
      bookmark.id === id
        ? {
            ...bookmark,
            ...changes,
            collection:
              changes.collection === undefined
                ? bookmark.collection
                : changes.collection.trim().slice(0, 40) || "Saved verses",
            note: changes.note?.slice(0, 500) ?? bookmark.note,
          }
        : bookmark,
    );
    try {
      writeAyahBookmarks(next);
      setBookmarks(next);
      setError("");
    } catch (saveError) {
      console.error("Could not update a saved Quran verse.", saveError);
      setError(language === "ar" ? "تعذّر حفظ التغييرات." : "Could not save your changes.");
    }
  };

  const removeBookmark = (id: string) => {
    const next = bookmarks.filter((bookmark) => bookmark.id !== id);
    try {
      writeAyahBookmarks(next);
      setBookmarks(next);
      setError("");
    } catch (saveError) {
      console.error("Could not remove a saved Quran verse.", saveError);
      setError(language === "ar" ? "تعذّر حذف الآية." : "Could not remove the verse.");
    }
  };

  const editDraft = (bookmark: AyahBookmark, field: "collection" | "note", value: string) => {
    setDrafts((current) => ({
      ...current,
      [bookmark.id]: {
        collection: current[bookmark.id]?.collection ?? bookmark.collection,
        note: current[bookmark.id]?.note ?? bookmark.note,
        [field]: value,
      },
    }));
  };

  const saveDraft = (bookmark: AyahBookmark) => {
    const draft = drafts[bookmark.id];
    if (!draft) return;
    updateBookmark(bookmark.id, {
      collection: draft.collection,
      note: draft.note,
    });
    setDrafts((current) => {
      const next = { ...current };
      delete next[bookmark.id];
      return next;
    });
  };

  const isArabic = language === "ar";

  return (
    <main dir={isArabic ? "rtl" : "ltr"} lang={language} className="min-h-screen px-4 py-8 text-amber-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-5xl">
        <nav className="mb-6">
          <Link
            href="/"
            className="inline-flex rounded-full border border-amber-200 bg-white/80 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-50"
          >
            {isArabic ? "العودة إلى الرئيسية" : "Back to home"}
          </Link>
        </nav>
        <header className="mb-7 rounded-[28px] bg-gradient-to-br from-amber-950 to-amber-800 p-7 text-white sm:p-9">
          <p className="text-sm font-bold text-amber-200">
            {isArabic ? "محفوظة على هذا الجهاز" : "Stored on this device"}
          </p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">
            {isArabic ? "آياتي المحفوظة" : "Saved verses"}
          </h1>
          <p className="mt-3 leading-7 text-amber-50">
            {isArabic
              ? "نظّم الآيات في مجموعاتك وأضف ملاحظاتك الخاصة. لا تتم مزامنة هذه البيانات مع خادم."
              : "Organize verses into collections and add private notes. This data is not synced to a server."}
          </p>
        </header>

        {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
        {bookmarks.length === 0 ? (
          <section className="rounded-2xl border border-amber-200 bg-white/90 p-8 text-center">
            <p className="text-lg font-bold">
              {isArabic ? "لم تحفظ أي آيات بعد." : "You have not saved any verses yet."}
            </p>
            <Link href="/" className="mt-3 inline-block font-bold text-amber-800 underline">
              {isArabic ? "افتح سورة لحفظ آية" : "Open a surah to save a verse"}
            </Link>
          </section>
        ) : (
          <div className="space-y-7">
            {groupedBookmarks.map(([collection, items]) => (
              <section key={collection} aria-labelledby={`saved-${collection}`}>
                <h2 id={`saved-${collection}`} className="mb-3 text-2xl font-black">
                  {collection}
                  <span className="ms-2 text-sm font-semibold text-slate-500">({items.length})</span>
                </h2>
                <div className="grid gap-4">
                  {items.map((bookmark) => (
                    <article key={bookmark.id} className="rounded-2xl border border-amber-200 bg-white/90 p-5 shadow-sm">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <h3 className="text-lg font-black">
                            {isArabic ? bookmark.surahName : bookmark.englishName}
                            {" · "}
                            {isArabic ? `الآية ${bookmark.ayahNumber}` : `Verse ${bookmark.ayahNumber}`}
                          </h3>
                          <p className="mt-1 text-sm text-slate-600">
                            {isArabic ? `صفحة المصحف ${bookmark.pageNumber}` : `Mushaf page ${bookmark.pageNumber}`}
                          </p>
                        </div>
                        <Link
                          href={`/surah/${bookmark.surahNumber}#quran-ayah-${bookmark.ayahNumber}`}
                          className="rounded-full bg-amber-800 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700"
                        >
                          {isArabic ? "افتح الآية" : "Open verse"}
                        </Link>
                      </div>
                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        <label className="text-sm font-bold">
                          {isArabic ? "المجموعة" : "Collection"}
                          <input
                            maxLength={40}
                            value={drafts[bookmark.id]?.collection ?? bookmark.collection}
                            onChange={(event) => editDraft(bookmark, "collection", event.target.value)}
                            className="mt-1 w-full rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 font-normal"
                          />
                        </label>
                        <label className="text-sm font-bold">
                          {isArabic ? "ملاحظة خاصة" : "Private note"}
                          <textarea
                            maxLength={500}
                            rows={2}
                            value={drafts[bookmark.id]?.note ?? bookmark.note}
                            onChange={(event) => editDraft(bookmark, "note", event.target.value)}
                            placeholder={isArabic ? "أضف ملاحظة اختيارية..." : "Add an optional note..."}
                            className="mt-1 w-full resize-y rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 font-normal"
                          />
                        </label>
                      </div>
                      {drafts[bookmark.id] && (
                        <button
                          type="button"
                          onClick={() => saveDraft(bookmark)}
                          className="mt-3 me-3 rounded-full bg-amber-800 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700"
                        >
                          {isArabic ? "حفظ التعديلات" : "Save changes"}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => removeBookmark(bookmark.id)}
                        className="mt-3 text-sm font-bold text-red-700 underline underline-offset-2"
                      >
                        {isArabic ? "إزالة من المحفوظات" : "Remove bookmark"}
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

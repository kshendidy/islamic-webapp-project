export type AyahBookmark = {
  id: string;
  surahNumber: number;
  ayahNumber: number;
  surahName: string;
  englishName: string;
  pageNumber: number;
  collection: string;
  note: string;
  savedAt: number;
};

export const AYAH_BOOKMARKS_KEY = "quran-ayah-bookmarks";
const LEGACY_AYAH_BOOKMARK_KEY = "quran-ayah-bookmark";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function parseBookmark(value: unknown): AyahBookmark | null {
  if (
    !isRecord(value) ||
    !Number.isInteger(value.surahNumber) ||
    Number(value.surahNumber) < 1 ||
    Number(value.surahNumber) > 114 ||
    !Number.isInteger(value.ayahNumber) ||
    Number(value.ayahNumber) < 1 ||
    typeof value.surahName !== "string" ||
    typeof value.englishName !== "string" ||
    !Number.isInteger(value.pageNumber) ||
    Number(value.pageNumber) < 1
  ) {
    return null;
  }

  return {
    id:
      typeof value.id === "string"
        ? value.id
        : `${Number(value.surahNumber)}:${Number(value.ayahNumber)}`,
    surahNumber: Number(value.surahNumber),
    ayahNumber: Number(value.ayahNumber),
    surahName: value.surahName,
    englishName: value.englishName,
    pageNumber: Number(value.pageNumber),
    collection:
      typeof value.collection === "string" && value.collection.trim()
        ? value.collection.trim().slice(0, 40)
        : "Saved verses",
    note: typeof value.note === "string" ? value.note.slice(0, 500) : "",
    savedAt: Number.isFinite(value.savedAt) ? Number(value.savedAt) : 0,
  };
}

export function readAyahBookmarks(): AyahBookmark[] {
  const raw = localStorage.getItem(AYAH_BOOKMARKS_KEY);
  if (raw) {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.flatMap((item) => {
      const bookmark = parseBookmark(item);
      return bookmark ? [bookmark] : [];
    });
  }

  const legacyRaw = localStorage.getItem(LEGACY_AYAH_BOOKMARK_KEY);
  if (!legacyRaw) return [];
  const legacyBookmark = parseBookmark(JSON.parse(legacyRaw));
  if (!legacyBookmark) return [];
  return [legacyBookmark];
}

export function writeAyahBookmarks(bookmarks: AyahBookmark[]) {
  localStorage.setItem(AYAH_BOOKMARKS_KEY, JSON.stringify(bookmarks));
  const mostRecent = bookmarks[0];
  if (mostRecent) {
    localStorage.setItem(LEGACY_AYAH_BOOKMARK_KEY, JSON.stringify(mostRecent));
  } else {
    localStorage.removeItem(LEGACY_AYAH_BOOKMARK_KEY);
  }
  window.dispatchEvent(new Event("quran-bookmarks-updated"));
}

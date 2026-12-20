import {
  getOfflineQuran,
  type OfflineSurah,
} from "@/lib/offline-quran";
import {
  getCachedHadithEdition,
  HADITH_COLLECTIONS,
  type OfflineHadithEdition,
} from "@/lib/offline-hadith";
import { getOfflineValue } from "@/lib/offline-storage";

export type QuranSearchMatch = {
  surahNumber: number;
  surahName: string;
  englishName: string;
  ayahNumber: number;
  text: string;
};

export type HadithSearchMatch = {
  collection: string;
  collectionName: string;
  hadithNumber: number;
  text: string;
};

type QuranApiMatch = {
  numberInSurah: number;
  text: string;
  surah: { number: number; name: string; englishName: string };
};

const hadithEditionUrl =
  "https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions";
const hadithEditionCache = new Map<string, OfflineHadithEdition>();

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isQuranApiMatch(value: unknown): value is QuranApiMatch {
  return (
    isRecord(value) &&
    typeof value.numberInSurah === "number" &&
    typeof value.text === "string" &&
    isRecord(value.surah) &&
    typeof value.surah.number === "number" &&
    typeof value.surah.name === "string" &&
    typeof value.surah.englishName === "string"
  );
}

function normalizeText(value: string) {
  return value
    .normalize("NFKD")
    .replace(/[\u0640\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .toLocaleLowerCase();
}

function findOfflineMatches(
  query: string,
  surahs: OfflineSurah[],
  language: "ar" | "en",
): QuranSearchMatch[] {
  const term = normalizeText(query);
  return surahs.flatMap((surah) =>
    surah.ayahs.flatMap((ayah) => {
      const text = `${ayah.arabicText} ${ayah.translationText}`;
      if (!normalizeText(text).includes(term)) return [];
      return [{
        surahNumber: surah.number,
        surahName: surah.name,
        englishName: surah.englishName,
        ayahNumber: ayah.numberInSurah,
        text: language === "ar" ? ayah.arabicText : ayah.translationText,
      }];
    }),
  ).slice(0, 20);
}

export async function searchQuran(
  query: string,
  language: "ar" | "en",
  signal: AbortSignal,
): Promise<QuranSearchMatch[]> {
  if (navigator.onLine) {
    try {
      const editions =
        language === "ar" ? ["quran-uthmani", "en.asad"] : ["en.asad", "quran-uthmani"];
      const responses = await Promise.allSettled(
        editions.map(async (edition) => {
          const url = `https://api.alquran.cloud/v1/search/${encodeURIComponent(query)}/all/${edition}`;
          const response = await fetch(url, { signal });
          if (response.status === 404) return [];
          if (!response.ok) throw new Error(`Quran search returned ${response.status}.`);
          const result: unknown = await response.json();
          if (
            !isRecord(result) ||
            !isRecord(result.data) ||
            !Array.isArray(result.data.matches) ||
            !result.data.matches.every(isQuranApiMatch)
          ) {
            throw new Error("Quran search returned an unexpected format.");
          }
          return result.data.matches.map((match) => ({
            surahNumber: match.surah.number,
            surahName: match.surah.name,
            englishName: match.surah.englishName,
            ayahNumber: match.numberInSurah,
            text: match.text,
          }));
        }),
      );
      const successfulSearches = responses.filter(
        (result): result is PromiseFulfilledResult<QuranSearchMatch[]> =>
          result.status === "fulfilled",
      );
      if (successfulSearches.length > 0) {
        const uniqueMatches = new Map<string, QuranSearchMatch>();
        for (const result of successfulSearches) {
          for (const match of result.value) {
            const key = `${match.surahNumber}:${match.ayahNumber}`;
            if (!uniqueMatches.has(key)) uniqueMatches.set(key, match);
          }
        }
        return [...uniqueMatches.values()].slice(0, 20);
      }
      throw responses[0].status === "rejected"
        ? responses[0].reason
        : new Error("Quran search could not be completed.");
    } catch (error) {
      if (signal.aborted) throw error;
      console.error("Online Quran search failed; trying the saved offline library.", error);
    }
  }

  const translationId =
    (await getOfflineValue<string | number>("offline-translation-id")) ?? "en.asad";
  const offlineQuran = await getOfflineQuran(translationId);
  if (!offlineQuran) {
    throw new Error("Quran search is unavailable offline because no Quran download is installed.");
  }
  return findOfflineMatches(query, offlineQuran, language);
}

async function loadHadithEdition(
  language: "ara" | "eng",
  collection: string,
  signal: AbortSignal,
) {
  const key = `${language}-${collection}`;
  const cachedInMemory = hadithEditionCache.get(key);
  if (cachedInMemory) return cachedInMemory;

  try {
    const savedEdition = await getCachedHadithEdition(language, collection);
    if (savedEdition) {
      hadithEditionCache.set(key, savedEdition);
      return savedEdition;
    }
  } catch (error) {
    console.error(`Could not read the offline ${key} Hadith collection.`, error);
  }

  const response = await fetch(`${hadithEditionUrl}/${key}.json`, { signal });
  if (!response.ok) throw new Error(`${key} returned ${response.status}.`);
  const data: unknown = await response.json();
  if (
    !isRecord(data) ||
    !Array.isArray(data.hadiths) ||
    !data.hadiths.every(
      (item) =>
        isRecord(item) &&
        typeof item.hadithnumber === "number" &&
        Number.isFinite(item.hadithnumber) &&
        item.hadithnumber > 0 &&
        typeof item.text === "string",
    )
  ) {
    throw new Error(`${key} had an unexpected format.`);
  }
  const edition = data as OfflineHadithEdition;
  hadithEditionCache.set(key, edition);
  return edition;
}

export async function searchHadithCollections(
  query: string,
  language: "ar" | "en",
  signal: AbortSignal,
): Promise<{ matches: HadithSearchMatch[]; failedCollections: string[] }> {
  const term = normalizeText(query);
  const searchLanguage = /[\u0600-\u06FF]/.test(query) ? "ara" : "eng";
  const results = await Promise.allSettled(
    HADITH_COLLECTIONS.map(async (collection) => {
      const edition = await loadHadithEdition(searchLanguage, collection.id, signal);
      return edition.hadiths.flatMap((hadith) => {
        if (!normalizeText(hadith.text).includes(term)) return [];
        return [{
          collection: collection.id,
          collectionName: language === "ar" ? collection.nameAr : collection.nameEn,
          hadithNumber: hadith.hadithnumber,
          text: hadith.text,
        }];
      });
    }),
  );

  const matches: HadithSearchMatch[] = [];
  const failedCollections: string[] = [];
  results.forEach((result, index) => {
    if (result.status === "fulfilled") {
      matches.push(...result.value.slice(0, Math.min(5, 30 - matches.length)));
    } else {
      if (signal.aborted) throw result.reason;
      console.error(
        `Could not search Hadith collection ${HADITH_COLLECTIONS[index].id}.`,
        result.reason,
      );
      failedCollections.push(HADITH_COLLECTIONS[index].nameEn);
    }
  });
  return { matches, failedCollections };
}

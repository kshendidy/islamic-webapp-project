import { getOfflineValue, setOfflineValue } from "@/lib/offline-storage";

export const OFFLINE_HADITH_COLLECTIONS = [
  "bukhari",
  "muslim",
  "abudawud",
  "tirmidhi",
  "nasai",
  "ibnmajah",
] as const;

export const HADITH_COLLECTIONS = [
  { id: "bukhari", nameAr: "صحيح البخاري", nameEn: "Sahih al-Bukhari" },
  { id: "muslim", nameAr: "صحيح مسلم", nameEn: "Sahih Muslim" },
  { id: "abudawud", nameAr: "سنن أبي داود", nameEn: "Sunan Abi Dawud" },
  { id: "tirmidhi", nameAr: "جامع الترمذي", nameEn: "Jami` at-Tirmidhi" },
  { id: "nasai", nameAr: "سنن النسائي", nameEn: "Sunan an-Nasa'i" },
  { id: "ibnmajah", nameAr: "سنن ابن ماجه", nameEn: "Sunan Ibn Majah" },
] as const;

export type OfflineHadithEdition = {
  hadiths: Array<{
    hadithnumber: number;
    text: string;
  }>;
};

function isEdition(value: unknown): value is OfflineHadithEdition {
  return (
    typeof value === "object" &&
    value !== null &&
    "hadiths" in value &&
    Array.isArray(value.hadiths) &&
    value.hadiths.every(
      (hadith) =>
        typeof hadith === "object" &&
        hadith !== null &&
        "hadithnumber" in hadith &&
        typeof hadith.hadithnumber === "number" &&
        "text" in hadith &&
        typeof hadith.text === "string",
    )
  );
}

function cacheKey(language: "ara" | "eng", collection: string) {
  return `offline-hadith:${language}-${collection}`;
}

export async function getCachedHadithEdition(
  language: "ara" | "eng",
  collection: string,
) {
  const cached = await getOfflineValue<unknown>(cacheKey(language, collection));
  if (cached === null) return null;
  if (!isEdition(cached)) {
    throw new Error("The saved Hadith edition has an unexpected format.");
  }
  return cached;
}

export async function downloadHadithEdition(
  language: "ara" | "eng",
  collection: string,
) {
  const response = await fetch(
    `https://cdn.jsdelivr.net/gh/fawazahmed0/hadith-api@1/editions/${language}-${collection}.json`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error(
      `The ${language} Hadith edition ${collection} returned ${response.status}.`,
    );
  }

  const data: unknown = await response.json();
  if (!isEdition(data)) {
    throw new Error(`The ${language} Hadith edition ${collection} is invalid.`);
  }
  await setOfflineValue(cacheKey(language, collection), data);
}

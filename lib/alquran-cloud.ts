export type EnglishTranslationEdition = {
  id: string;
  name: string;
  author_name?: string;
  language_name: "english";
};

export type TranslationVerse = {
  verse_key: string;
  text: string;
};

type JsonRecord = Record<string, unknown>;

const API_BASE_URL = "https://api.alquran.cloud/v1";
const TRANSLATION_ID_PATTERN = /^[a-z]{2,3}\.[a-z0-9-]+$/i;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null;
}

export async function getEnglishTranslationEditions(): Promise<
  EnglishTranslationEdition[]
> {
  const response = await fetch(
    `${API_BASE_URL}/edition?type=translation&format=text&language=en`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error(
      `AlQuran Cloud translation catalog failed with status ${response.status}.`,
    );
  }

  const result: unknown = await response.json();
  if (
    !isRecord(result) ||
    result.code !== 200 ||
    !Array.isArray(result.data)
  ) {
    throw new Error("AlQuran Cloud returned an invalid translation catalog.");
  }

  const editions = result.data.flatMap((item): EnglishTranslationEdition[] => {
    if (
      !isRecord(item) ||
      typeof item.identifier !== "string" ||
      !TRANSLATION_ID_PATTERN.test(item.identifier) ||
      typeof item.name !== "string" ||
      typeof item.englishName !== "string" ||
      item.language !== "en" ||
      item.type !== "translation" ||
      item.format !== "text"
    ) {
      return [];
    }

    return [
      {
        id: item.identifier,
        name: item.englishName,
        ...(item.name !== item.englishName ? { author_name: item.name } : {}),
        language_name: "english",
      },
    ];
  });

  if (editions.length === 0) {
    throw new Error("AlQuran Cloud returned no English translations.");
  }
  return editions.sort((left, right) => left.name.localeCompare(right.name));
}

export async function getEnglishTranslationVerses(
  editionId: string,
): Promise<TranslationVerse[]> {
  if (!TRANSLATION_ID_PATTERN.test(editionId)) {
    throw new Error("The selected English translation is invalid.");
  }

  const response = await fetch(
    `${API_BASE_URL}/quran/${encodeURIComponent(editionId)}`,
    { cache: "no-store" },
  );
  if (!response.ok) {
    throw new Error(
      `AlQuran Cloud translation download failed with status ${response.status}.`,
    );
  }

  const result: unknown = await response.json();
  if (
    !isRecord(result) ||
    result.code !== 200 ||
    !isRecord(result.data) ||
    !isRecord(result.data.edition) ||
    result.data.edition.identifier !== editionId ||
    !Array.isArray(result.data.surahs) ||
    result.data.surahs.length !== 114
  ) {
    throw new Error("AlQuran Cloud returned an invalid Quran translation.");
  }

  const verses: TranslationVerse[] = [];
  for (const [surahIndex, value] of result.data.surahs.entries()) {
    if (
      !isRecord(value) ||
      value.number !== surahIndex + 1 ||
      !Array.isArray(value.ayahs) ||
      value.ayahs.length === 0
    ) {
      throw new Error("AlQuran Cloud returned incomplete Quran translation data.");
    }

    for (const [ayahIndex, ayah] of value.ayahs.entries()) {
      if (
        !isRecord(ayah) ||
        ayah.numberInSurah !== ayahIndex + 1 ||
        typeof ayah.text !== "string" ||
        !ayah.text.trim()
      ) {
        throw new Error("AlQuran Cloud returned an invalid translation verse.");
      }
      verses.push({
        verse_key: `${surahIndex + 1}:${ayahIndex + 1}`,
        text: ayah.text,
      });
    }
  }

  if (verses.length !== 6236) {
    throw new Error("AlQuran Cloud returned an incomplete Quran translation.");
  }
  return verses;
}

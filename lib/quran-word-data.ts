import { quranFoundationRequest } from "@/lib/quran-foundation";

export type QuranVerseReference = {
  chapter: number;
  ayah: number;
  verseKey: string;
};

export type QuranWordData = {
  word: string;
  translation: string;
};

export type QuranVerseWordData = QuranVerseReference & {
  arabicText: string;
  words: QuranWordData[];
};

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null;
}

export function parseQuranVerseReference(
  searchParams: URLSearchParams,
): QuranVerseReference | null {
  const chapterValue = searchParams.get("chapter");
  const ayahValue = searchParams.get("ayah");
  if (
    !chapterValue ||
    !ayahValue ||
    !/^\d{1,3}$/.test(chapterValue) ||
    !/^\d{1,3}$/.test(ayahValue)
  ) {
    return null;
  }

  const chapter = Number(chapterValue);
  const ayah = Number(ayahValue);
  if (chapter < 1 || chapter > 114 || ayah < 1 || ayah > 286) {
    return null;
  }

  return { chapter, ayah, verseKey: `${chapter}:${ayah}` };
}

export async function getQuranVerseWordData(
  reference: QuranVerseReference,
): Promise<QuranVerseWordData> {
  const query = new URLSearchParams({
    language: "en",
    words: "true",
    fields: "text_uthmani",
    word_fields: "text_uthmani",
  });
  const response = await quranFoundationRequest(
    `/verses/by_key/${reference.verseKey}?${query}`,
  );
  const result: unknown = await response.json();
  if (
    !isRecord(result) ||
    !isRecord(result.verse) ||
    result.verse.verse_key !== reference.verseKey ||
    typeof result.verse.text_uthmani !== "string" ||
    !Array.isArray(result.verse.words)
  ) {
    throw new Error("Quran Foundation returned invalid verse word data.");
  }

  const wordEntries = result.verse.words.filter(
    (entry: unknown) => isRecord(entry) && entry.char_type_name === "word",
  );
  if (wordEntries.length === 0) {
    throw new Error("Quran Foundation returned no verse words.");
  }

  const words = wordEntries.map((entry: unknown): QuranWordData => {
    if (
      !isRecord(entry) ||
      typeof entry.text_uthmani !== "string" ||
      !isRecord(entry.translation) ||
      typeof entry.translation.text !== "string" ||
      !entry.translation.text.trim()
    ) {
      throw new Error("Quran Foundation returned an incomplete word translation.");
    }
    return {
      word: entry.text_uthmani,
      translation: entry.translation.text.trim(),
    };
  });

  return {
    ...reference,
    arabicText: result.verse.text_uthmani,
    words,
  };
}

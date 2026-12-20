import { isStandaloneBismillahAyah, stripBismillahPrefix } from "@/lib/quran-text";
import {
  getOfflineValue,
  getOfflineSnapshot,
  OfflineResourceSnapshot,
} from "@/lib/offline-storage";

type JsonRecord = Record<string, unknown>;

export type OfflineAyah = {
  numberInSurah: number;
  text: string;
  arabicText: string;
  translationText: string;
  pageNumber: number;
  tafsirText?: string;
};

export type OfflineSurah = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  numberOfPages: number;
  revelationType: string;
  ayahs: OfflineAyah[];
};

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null;
}

function hasRows(value: OfflineResourceSnapshot | null): value is OfflineResourceSnapshot {
  return value !== null && Array.isArray(value.records);
}

function recordType(record: unknown) {
  return isRecord(record) && typeof record.record_type === "string"
    ? record.record_type
    : "";
}

function recordId(record: unknown) {
  return isRecord(record) && typeof record.id === "number" ? record.id : null;
}

function stringField(record: JsonRecord, field: string) {
  return typeof record[field] === "string" ? record[field] as string : "";
}

function numericField(record: JsonRecord, field: string) {
  return typeof record[field] === "number" ? record[field] as number : null;
}

function translatedName(record: JsonRecord) {
  const translated = record.translated_name;
  if (!isRecord(translated)) return "";
  return stringField(translated, "name");
}

export async function getOfflineQuran(
  translationId: string | number,
  arabicTafsirId?: number,
) {
  const [core, mushaf, translation, tafsir, publicTranslation] = await Promise.all([
    getOfflineSnapshot("quran_core", 1),
    getOfflineSnapshot("mushafs", 1),
    typeof translationId === "number"
      ? getOfflineSnapshot("translations", translationId)
      : Promise.resolve(null),
    arabicTafsirId
      ? getOfflineSnapshot("tafsirs", arabicTafsirId)
      : Promise.resolve(null),
    getOfflineValue<unknown>("offline-translation-data"),
  ]);
  const publicTranslationRecords =
    typeof translationId === "string" &&
    isRecord(publicTranslation) &&
    publicTranslation.edition === translationId &&
    Array.isArray(publicTranslation.records)
      ? publicTranslation.records
      : null;
  const translationRecords = hasRows(translation)
    ? translation.records
    : publicTranslationRecords;
  if (!hasRows(core) || !hasRows(mushaf) || !translationRecords) return null;

  const chapters = core.records.filter((row) => recordType(row) === "chapter");
  const verses = core.records.filter((row) => recordType(row) === "verse");
  const pages = mushaf.records.filter((row) => recordType(row) === "mushaf_page");
  const translations = new Map<string, string>();
  const pageByVerseId = new Map<number, number>();
  const pageNumbersByChapter = new Map<number, Set<number>>();
  const verseById = new Map<number, JsonRecord>();
  const tafsirByVerseId = new Map<number, string>();

  if (hasRows(tafsir)) {
    for (const row of tafsir.records) {
      if (!isRecord(row)) continue;
      const start = numericField(row, "start_verse_id");
      const end = numericField(row, "end_verse_id");
      const text = stringField(row, "text");
      if (start === null || end === null || !text || end < start) continue;
      for (let verseId = start; verseId <= end; verseId += 1) {
        tafsirByVerseId.set(verseId, text);
      }
    }
  }

  for (const row of translationRecords) {
    if (!isRecord(row)) continue;
    const verseKey = stringField(row, "verse_key");
    const text = stringField(row, "text");
    if (verseKey && text) translations.set(verseKey, text);
  }

  for (const row of verses) {
    if (!isRecord(row)) continue;
    const id = numericField(row, "id");
    if (id !== null) verseById.set(id, row);
  }

  for (const row of pages) {
    if (!isRecord(row)) continue;
    const firstVerseId = numericField(row, "first_verse_id");
    const lastVerseId = numericField(row, "last_verse_id");
    const pageNumber = numericField(row, "page_number");
    if (
      firstVerseId === null ||
      lastVerseId === null ||
      pageNumber === null ||
      lastVerseId < firstVerseId
    ) {
      continue;
    }

    for (let verseId = firstVerseId; verseId <= lastVerseId; verseId += 1) {
      pageByVerseId.set(verseId, pageNumber);
      const verse = verseById.get(verseId);
      const chapterId = verse ? numericField(verse, "chapter_id") : null;
      if (chapterId === null) continue;
      const chapterPages = pageNumbersByChapter.get(chapterId) ?? new Set<number>();
      chapterPages.add(pageNumber);
      pageNumbersByChapter.set(chapterId, chapterPages);
    }
  }

  const output = chapters
    .filter(isRecord)
    .sort((left, right) => (numericField(left, "chapter_number") ?? 0) - (numericField(right, "chapter_number") ?? 0))
    .map((chapter) => {
      const number = numericField(chapter, "chapter_number");
      if (number === null) return null;

      const surahVerses = verses
        .filter(
          (verse): verse is JsonRecord =>
            isRecord(verse) && numericField(verse, "chapter_id") === number,
        )
        .sort(
          (left, right) =>
            (numericField(left, "verse_number") ?? 0) -
            (numericField(right, "verse_number") ?? 0),
        );
      const hasStandaloneBismillah =
        number === 1 &&
        isStandaloneBismillahAyah(
          stringField(surahVerses[0] ?? {}, "text_uthmani"),
        );
      const ayahs = surahVerses.flatMap((verse, index) => {
        const verseNumber = numericField(verse, "verse_number");
        const verseId = numericField(verse, "id");
        const verseKey = stringField(verse, "verse_key");
        const sourceText = stringField(verse, "text_uthmani");
        const arabicText = hasStandaloneBismillah && index === 0
          ? sourceText
          : stripBismillahPrefix(sourceText);
        if (
          verseNumber === null ||
          verseId === null
        ) {
          return [];
        }

        return [
          {
            numberInSurah: verseNumber,
            text: arabicText,
            arabicText,
            translationText: translations.get(verseKey) ?? "",
            pageNumber: pageByVerseId.get(verseId) ?? 1,
            ...(tafsirByVerseId.has(verseId)
              ? { tafsirText: tafsirByVerseId.get(verseId) }
              : {}),
          },
        ];
      });
      const pagesForChapter = pageNumbersByChapter.get(number);
      const name = stringField(chapter, "name_arabic");
      const englishName = stringField(chapter, "name_simple");

      return {
        number,
        name,
        englishName,
        englishNameTranslation: translatedName(chapter) || englishName,
        numberOfAyahs: ayahs.length,
        numberOfPages: pagesForChapter?.size ?? 0,
        revelationType:
          stringField(chapter, "revelation_place") ||
          stringField(chapter, "revelation_type"),
        ayahs,
      };
    })
    .filter((surah): surah is OfflineSurah => surah !== null);

  if (output.length !== 114 || output.some((surah) => surah.ayahs.length === 0)) {
    return null;
  }
  return output;
}

export async function getOfflineEnglishTafsir(
  surahNumber: number,
  verseNumber: number,
) {
  const core = await getOfflineSnapshot("quran_core", 1);
  const tafsir = await getOfflineSnapshot("tafsirs", 169);
  if (!hasRows(core) || !hasRows(tafsir)) return null;

  const verse = core.records.find(
    (row) =>
      isRecord(row) &&
      recordType(row) === "verse" &&
      numericField(row, "chapter_id") === surahNumber &&
      numericField(row, "verse_number") === verseNumber,
  );
  const verseId = recordId(verse);
  if (verseId === null) return null;

  const record = tafsir.records.find((row) => {
    if (!isRecord(row)) return false;
    const start = numericField(row, "start_verse_id");
    const end = numericField(row, "end_verse_id");
    return (
      start !== null &&
      end !== null &&
      verseId >= start &&
      verseId <= end &&
      Boolean(stringField(row, "text"))
    );
  });
  if (!isRecord(record)) return null;

  return {
    source: stringField(record, "resource_name") || "Tafsir Ibn Kathir",
    text: stringField(record, "text"),
  };
}

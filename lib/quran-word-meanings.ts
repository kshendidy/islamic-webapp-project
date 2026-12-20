import { normalizeArabicForMatch } from "@/lib/quran-text";

export type WordTranslation = {
  word: string;
  translation: string;
};

export type QuranpediaWordMeaning = {
  text: string;
  meaning: string;
  source: string;
};

type JsonRecord = Record<string, unknown>;

const COMMON_ARABIC_WORDS = new Set([
  "لا",
  "ما",
  "من",
  "في",
  "الى",
  "الي",
  "على",
  "عن",
  "مع",
  "بين",
  "حتى",
  "عند",
  "بعد",
  "قبل",
  "فوق",
  "تحت",
  "دون",
  "هو",
  "هي",
  "هم",
  "هن",
  "هما",
  "انا",
  "نحن",
  "انت",
  "انتم",
  "انتما",
  "انتن",
  "الذي",
  "التي",
  "الذين",
  "اللاتي",
  "اللائي",
  "هذا",
  "هذه",
  "هذان",
  "هذين",
  "هؤلاء",
  "ذلك",
  "تلك",
  "اولئك",
  "الله",
  "فيه",
  "فيها",
  "منه",
  "منها",
  "عليه",
  "عليها",
  "عليهم",
  "عليهن",
  "له",
  "لها",
  "لهم",
  "لهن",
  "به",
  "بها",
  "بهم",
  "بهن",
  "إن",
  "أن",
  "إنما",
  "أنما",
  "ان",
  "انما",
  "انزل",
  "ينزل",
  "تنزل",
  "نزل",
  "لكن",
  "لعل",
  "كأن",
  "كان",
  "كانت",
  "كانوا",
  "قد",
  "لقد",
  "لم",
  "لن",
  "ليس",
  "ليست",
  "ولا",
  "أو",
  "أم",
  "بل",
  "ثم",
  "إذا",
  "إذ",
  "إلا",
  "لو",
  "لولا",
  "كي",
  "لكي",
]);

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null;
}

export async function getWordTranslations(
  surah: number,
  ayah: number,
  signal: AbortSignal,
): Promise<WordTranslation[]> {
  const response = await fetch(
    `/api/quran/word-translations?chapter=${surah}&ayah=${ayah}`,
    { signal },
  );
  if (!response.ok) {
    throw new Error(`Word translations request failed: ${response.status}`);
  }

  const result: unknown = await response.json();
  if (
    !isRecord(result) ||
    result.verseKey !== `${surah}:${ayah}` ||
    !Array.isArray(result.words)
  ) {
    throw new Error("Word translations response did not match the verse.");
  }

  return result.words.map((entry: unknown): WordTranslation => {
    if (
      !isRecord(entry) ||
      typeof entry.word !== "string" ||
      typeof entry.translation !== "string"
    ) {
      throw new Error("Word translation was invalid.");
    }
    return { word: entry.word, translation: entry.translation };
  });
}

export async function getCuratedWordMeanings(
  surah: number,
  ayah: number,
  signal: AbortSignal,
): Promise<QuranpediaWordMeaning[]> {
  const response = await fetch(
    `/api/quran/word-meanings?chapter=${surah}&ayah=${ayah}`,
    { signal },
  );
  if (!response.ok) {
    throw new Error(`Curated word meanings request failed: ${response.status}`);
  }

  const result: unknown = await response.json();
  if (
    !isRecord(result) ||
    result.verseKey !== `${surah}:${ayah}` ||
    !Array.isArray(result.meanings)
  ) {
    throw new Error("Curated word meanings response did not match the verse.");
  }

  return result.meanings.map((entry: unknown): QuranpediaWordMeaning => {
    if (
      !isRecord(entry) ||
      typeof entry.text !== "string" ||
      typeof entry.meaning !== "string" ||
      typeof entry.source !== "string"
    ) {
      throw new Error("Curated word meaning was invalid.");
    }
    return {
      text: entry.text,
      meaning: entry.meaning,
      source: entry.source,
    };
  });
}

function getMeaningPositions(entry: QuranpediaWordMeaning, verse: string) {
  const normalizeMeaningWord = (word: string) =>
    normalizeArabicForMatch(word).replace(/[أإآ]/g, "ا");
  const isCommonWord = (word: string) => {
    const normalized = normalizeMeaningWord(word);
    if (COMMON_ARABIC_WORDS.has(normalized)) return true;

    for (const prefix of ["و", "ف", "ب", "ك", "ل"]) {
      if (
        normalized.startsWith(prefix) &&
        COMMON_ARABIC_WORDS.has(normalized.slice(prefix.length))
      ) {
        return true;
      }
    }
    for (const prefix of ["و", "ف"]) {
      for (const preposition of ["ب", "ك", "ل"]) {
        if (
          normalized.startsWith(`${prefix}${preposition}`) &&
          COMMON_ARABIC_WORDS.has(
            normalized.slice(prefix.length + preposition.length),
          )
        ) {
          return true;
        }
      }
    }
    for (const suffix of ["كما", "كم", "كن", "هما", "هم", "هن", "ها", "ه", "ك", "نا", "ي"]) {
      if (
        normalized.endsWith(suffix) &&
        COMMON_ARABIC_WORDS.has(normalized.slice(0, -suffix.length))
      ) {
        return true;
      }
    }
    return false;
  };
  const verseWords = verse
    .split(/\s+/)
    .map(normalizeMeaningWord)
    .filter(Boolean);
  const meaningWords = entry.text
    .split(/\s+/)
    .map(normalizeMeaningWord)
    .filter(Boolean);

  if (!meaningWords.length || meaningWords.length > verseWords.length) return [];

  const positions: number[] = [];
  for (
    let start = 0;
    start <= verseWords.length - meaningWords.length;
    start += 1
  ) {
    if (
      meaningWords.every((word, offset) => verseWords[start + offset] === word)
    ) {
      positions.push(
        ...meaningWords
          .map((word, offset) => ({ word, position: start + offset }))
          .filter(({ word }) => !isCommonWord(word))
          .map(({ position }) => position),
      );
    }
  }
  return positions;
}

export function findWordMeaning(
  meanings: QuranpediaWordMeaning[],
  verse: string,
  wordIndex: number,
) {
  return (
    meanings.find((entry) =>
      getMeaningPositions(entry, verse).includes(wordIndex),
    ) ?? null
  );
}

function findWordAtPosition<T extends { word: string }>(
  entries: T[],
  verse: string,
  wordIndex: number,
): T | null {
  const words = verse
    .split(/(\s+)/)
    .filter((part) => part && !/^\s+$/.test(part))
    .map((word) => normalizeArabicForMatch(word))
    .filter(Boolean);
  const target = words[wordIndex];
  if (!target) return null;

  const positionalMatch = entries[wordIndex];
  if (entries.length === words.length) return positionalMatch ?? null;
  if (
    positionalMatch &&
    normalizeArabicForMatch(positionalMatch.word) === target
  ) {
    return positionalMatch;
  }

  const occurrence = words
    .slice(0, wordIndex)
    .filter((word) => word === target).length;
  return (
    entries.filter((entry) => normalizeArabicForMatch(entry.word) === target)[
      occurrence
    ] ?? null
  );
}

export function findWordTranslation(
  translations: WordTranslation[],
  verse: string,
  wordIndex: number,
) {
  return findWordAtPosition(translations, verse, wordIndex);
}

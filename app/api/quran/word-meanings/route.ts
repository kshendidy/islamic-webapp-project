import { normalizeArabicForMatch } from "@/lib/quran-text";
import { parseQuranVerseReference } from "@/lib/quran-word-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type QuranpediaWordMeaning = {
  text: string;
  meaning: string;
  source: string;
};

type JsonRecord = Record<string, unknown>;

class QuranpediaRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "QuranpediaRequestError";
  }
}

const QURANPEDIA_SOURCES = [
  "كلمات القرآن",
  "السراج في بيان غريب القرآن",
  "التبيان في تفسير غريب القرآن",
  "تذكرة الأريب في تفسير الغريب",
];
const MAX_MEANING_LENGTH = 180;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null;
}

function extractMeanings(value: unknown): QuranpediaWordMeaning[] {
  if (!Array.isArray(value)) {
    throw new Error("Quranpedia returned an invalid meanings response.");
  }

  const books: JsonRecord[] = [];
  for (const source of QURANPEDIA_SOURCES) {
    const book = value.find(
      (entry) =>
        isRecord(entry) &&
        isRecord(entry.book_info) &&
        entry.book_info.name === source &&
        Array.isArray(entry.words),
    );
    if (isRecord(book) && Array.isArray(book.words)) books.push(book);
  }
  for (const entry of value) {
    if (
      isRecord(entry) &&
      isRecord(entry.book_info) &&
      entry.book_info.category === "ألفاظ القرآن" &&
      Array.isArray(entry.words) &&
      !books.includes(entry)
    ) {
      books.push(entry);
    }
  }

  const selectedMeanings: QuranpediaWordMeaning[] = [];
  const seenTerms = new Set<string>();

  for (const book of books) {
    if (
      !isRecord(book.book_info) ||
      typeof book.book_info.name !== "string" ||
      !Array.isArray(book.words)
    ) {
      continue;
    }
    const source = book.book_info.name;

    for (const entry of book.words) {
      if (
        !isRecord(entry) ||
        typeof entry.text !== "string" ||
        typeof entry.meaning !== "string"
      ) {
        continue;
      }

      const text = entry.text.trim();
      const meaning = entry.meaning.trim();
      const normalizedTerm = normalizeArabicForMatch(text);
      if (
        !normalizedTerm ||
        !meaning ||
        meaning.length > MAX_MEANING_LENGTH ||
        seenTerms.has(normalizedTerm)
      ) {
        continue;
      }

      seenTerms.add(normalizedTerm);
      selectedMeanings.push({ text, meaning, source });
    }
  }

  return selectedMeanings;
}

export async function GET(request: Request) {
  const reference = parseQuranVerseReference(
    new URL(request.url).searchParams,
  );
  if (!reference) {
    return Response.json({ error: "Invalid verse." }, { status: 400 });
  }

  try {
    const response = await fetch(
      `https://api.quranpedia.net/v1/ayah/${reference.chapter}/${reference.ayah}/meanings`,
      {
        headers: { Accept: "application/json" },
        next: { revalidate: 86400 },
        signal: request.signal,
      },
    );
    if (!response.ok) {
      const status =
        response.status === 404
          ? 404
          : response.status === 429
            ? 503
            : 502;
      throw new QuranpediaRequestError(
        `Quranpedia request failed with status ${response.status}.`,
        status,
      );
    }

    const meanings = extractMeanings(await response.json());
    return Response.json(
      { verseKey: reference.verseKey, meanings },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      },
    );
  } catch (error) {
    if (request.signal.aborted) return new Response(null, { status: 499 });
    console.error("Could not load curated Quran word meanings.", error);
    return Response.json(
      { error: "Could not load curated Quran word meanings." },
      {
        status: error instanceof QuranpediaRequestError ? error.status : 502,
      },
    );
  }
}

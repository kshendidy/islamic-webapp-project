import { QuranFoundationError } from "@/lib/quran-foundation";
import {
  getQuranVerseWordData,
  parseQuranVerseReference,
} from "@/lib/quran-word-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const reference = parseQuranVerseReference(
    new URL(request.url).searchParams,
  );
  if (!reference) {
    return Response.json({ error: "Invalid verse." }, { status: 400 });
  }

  try {
    const verse = await getQuranVerseWordData(reference);
    return Response.json(
      { verseKey: verse.verseKey, words: verse.words },
      {
        headers: {
          "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
      },
    );
  } catch (error) {
    if (error instanceof QuranFoundationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Could not load Quran word-by-word translations.", error);
    return Response.json(
      { error: "Could not load Quran word-by-word translations." },
      { status: 502 },
    );
  }
}

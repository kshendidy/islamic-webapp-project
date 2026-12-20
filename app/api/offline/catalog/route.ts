import {
  QuranFoundationError,
  quranFoundationRequest,
} from "@/lib/quran-foundation";
import { getEnglishTranslationEditions } from "@/lib/alquran-cloud";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function getJson(path: string) {
  const response = await quranFoundationRequest(path);
  return response.json() as Promise<unknown>;
}

export async function GET() {
  try {
    const translations = await getEnglishTranslationEditions();
    let reciters: unknown;
    let audioAvailable = true;
    try {
      reciters = await getJson("/chapter_reciters?language=en");
    } catch (error) {
      if (!(error instanceof QuranFoundationError) || error.status !== 503) {
        throw error;
      }
      console.warn(
        "Quran Foundation audio access is unavailable; offline audio downloads are disabled.",
        error,
      );
      reciters = { reciters: [] };
      audioAvailable = false;
    }

    return Response.json(
      { translations: { translations }, reciters, audioAvailable },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    if (error instanceof QuranFoundationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Could not load the Quran Foundation offline catalog.", error);
    return Response.json(
      { error: "Could not load the offline content catalog." },
      { status: 502 },
    );
  }
}

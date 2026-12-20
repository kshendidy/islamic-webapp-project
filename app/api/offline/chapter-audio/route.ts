import {
  QuranFoundationError,
  quranFoundationRequest,
} from "@/lib/quran-foundation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const reciterId = searchParams.get("reciter");
  const chapterId = searchParams.get("chapter");
  if (
    !reciterId ||
    !chapterId ||
    !/^\d{1,5}$/.test(reciterId) ||
    !/^(?:[1-9]\d?|1[01]\d|114)$/.test(chapterId)
  ) {
    return Response.json({ error: "Invalid chapter audio request." }, { status: 400 });
  }

  try {
    const response = await quranFoundationRequest(
      `/chapter_recitations/${reciterId}/${chapterId}`,
    );
    return new Response(response.body, {
      status: response.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    if (error instanceof QuranFoundationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Quran Foundation chapter audio lookup failed.", error);
    return Response.json(
      { error: "Could not load the full-surah audio recording." },
      { status: 502 },
    );
  }
}

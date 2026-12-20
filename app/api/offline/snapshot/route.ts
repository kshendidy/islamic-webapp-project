import {
  QuranFoundationError,
  quranFoundationSnapshotResponse,
} from "@/lib/quran-foundation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const group = searchParams.get("group");
  const id = searchParams.get("id");
  if (!group || !id || !/^\d{1,5}$/.test(id)) {
    return Response.json({ error: "Invalid offline resource." }, { status: 400 });
  }

  try {
    const response = await quranFoundationSnapshotResponse(
      `/resources/snapshots/${group}/${id}`,
    );
    return new Response(response.body, {
      status: response.status,
      headers: {
        "Content-Type": "application/json",
        "Cache-Control": "no-store",
        ...(response.headers.get("etag") ? { ETag: response.headers.get("etag")! } : {}),
      },
    });
  } catch (error) {
    if (error instanceof QuranFoundationError) {
      return Response.json({ error: error.message }, { status: error.status });
    }
    console.error("Quran Foundation offline snapshot failed.", error);
    return Response.json(
      { error: "Could not download an offline content snapshot." },
      { status: 502 },
    );
  }
}

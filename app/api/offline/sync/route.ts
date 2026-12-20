import {
  QuranFoundationError,
  quranFoundationRequest,
} from "@/lib/quran-foundation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type SyncRequest = {
  resources: string[];
  bootstrap?: boolean;
  syncToken?: string;
  cursor?: string;
};

function isSameOrigin(request: Request) {
  const originHeader = request.headers.get("origin");
  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const protocol =
    request.headers.get("x-forwarded-proto")?.split(",")[0] ??
    new URL(request.url).protocol.slice(0, -1);
  if (!originHeader || !host) return false;

  try {
    const origin = new URL(originHeader);
    return (
      origin.host.toLowerCase() === host.toLowerCase() &&
      origin.protocol === `${protocol}:`
    );
  } catch {
    return false;
  }
}

function isSyncRequest(value: unknown): value is SyncRequest {
  if (typeof value !== "object" || value === null || !("resources" in value)) {
    return false;
  }
  const request = value as Record<string, unknown>;
  return (
    Array.isArray(request.resources) &&
    request.resources.length > 0 &&
    request.resources.length <= 8 &&
    request.resources.every(
      (resource) =>
        typeof resource === "string" &&
        /^(quran_core:1|mushafs:1|chapter_recitations:\d{1,5})$/.test(
          resource,
        ),
    ) &&
    (request.bootstrap === undefined || typeof request.bootstrap === "boolean") &&
    (request.syncToken === undefined ||
      (typeof request.syncToken === "string" && request.syncToken.length <= 4096)) &&
    (request.cursor === undefined ||
      (typeof request.cursor === "string" && request.cursor.length <= 4096))
  );
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return Response.json({ error: "Request origin was not allowed." }, { status: 403 });
  }
  if (!request.headers.get("content-type")?.includes("application/json")) {
    return Response.json({ error: "Request must use JSON." }, { status: 415 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }
  if (!isSyncRequest(body)) {
    return Response.json({ error: "Invalid offline sync request." }, { status: 400 });
  }
  if ((body.bootstrap && (body.syncToken || body.cursor)) || (body.syncToken && body.cursor)) {
    return Response.json({ error: "Offline sync parameters conflict." }, { status: 400 });
  }

  const params = new URLSearchParams({
    resources: [...body.resources].sort().join(";"),
    per_page: "100",
  });
  if (body.bootstrap) params.set("bootstrap", "true");
  if (body.syncToken) params.set("sync_token", body.syncToken);
  if (body.cursor) params.set("cursor", body.cursor);

  try {
    const response = await quranFoundationRequest(
      `/resources/sync?${params.toString()}`,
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
    console.error("Quran Foundation offline sync failed.", error);
    return Response.json({ error: "Offline content sync failed." }, { status: 502 });
  }
}

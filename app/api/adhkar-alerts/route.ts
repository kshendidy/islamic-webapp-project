import { deleteAdhkarSubscription, hasAdhkarSubscription, parseAdhkarSettings, saveAdhkarSubscription } from "@/lib/adhkar-alerts";
import { hasPrayerSubscription, parsePushEndpoint, PrayerAlertError } from "@/lib/prayer-alerts";

export const runtime = "nodejs";

function isSameOrigin(request: Request) {
  const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  const protocol = request.headers.get("x-forwarded-proto")?.split(",")[0] ?? new URL(request.url).protocol.slice(0, -1);
  try {
    const origin = new URL(request.headers.get("origin") ?? "");
    return Boolean(host && origin.host.toLowerCase() === host.toLowerCase() && origin.protocol === `${protocol}:`);
  } catch {
    return false;
  }
}

async function bodyFor(request: Request) {
  if (!isSameOrigin(request)) throw new PrayerAlertError("Request origin was not allowed.", 403);
  if (!request.headers.get("content-type")?.includes("application/json")) throw new PrayerAlertError("Request must use JSON.", 415);
  if (Number(request.headers.get("content-length") ?? 0) > 8192) throw new PrayerAlertError("Request body is too large.", 413);
  try {
    return await request.json() as unknown;
  } catch {
    throw new PrayerAlertError("Request body must be valid JSON.", 400);
  }
}

function endpointFrom(value: unknown) {
  if (typeof value !== "object" || value === null || !("endpoint" in value)) throw new PrayerAlertError("Invalid notification subscription.", 400);
  return parsePushEndpoint(value.endpoint);
}

function responseError(error: unknown) {
  if (error instanceof PrayerAlertError) return Response.json({ error: error.message }, { status: error.status });
  console.error("Adhkar notification request failed.", error);
  return Response.json({ error: "Could not update adhkar reminders." }, { status: 500 });
}

export async function POST(request: Request) {
  try {
    const body = await bodyFor(request);
    if (typeof body === "object" && body !== null && "action" in body && body.action === "status") {
      return Response.json({ enabled: await hasAdhkarSubscription(endpointFrom(body)) });
    }
    await saveAdhkarSubscription(parseAdhkarSettings(body));
    return Response.json({ success: true });
  } catch (error) {
    return responseError(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const endpoint = endpointFrom(await bodyFor(request));
    await deleteAdhkarSubscription(endpoint);
    return Response.json({ success: true, subscriptionInUse: await hasPrayerSubscription(endpoint) });
  } catch (error) {
    return responseError(error);
  }
}

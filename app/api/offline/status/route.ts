import {
  getQuranFoundationEnvironment,
  isQuranFoundationConfigured,
} from "@/lib/quran-foundation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function GET() {
  let environment: "prelive" | "production" = "prelive";
  try {
    environment = getQuranFoundationEnvironment();
  } catch (error) {
    console.error("Quran Foundation environment configuration is invalid.", error);
  }
  return Response.json(
    {
      configured: isQuranFoundationConfigured(),
      environment,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

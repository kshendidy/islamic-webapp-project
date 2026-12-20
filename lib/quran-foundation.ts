type QuranFoundationEnvironment = "prelive" | "production";

type CachedToken = {
  accessToken: string;
  expiresAt: number;
};

type TokenCache = Record<string, CachedToken | undefined>;

const TOKEN_CACHE_KEY = Symbol.for("islamic-webapp.quran-foundation-token-cache");
const SCOPES = [
  "content.sync.read",
  "content.quran.read",
  "content.audio.read",
  "content.metadata.read",
].join(" ");

export class QuranFoundationError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "QuranFoundationError";
  }
}

function getEnvironment(): QuranFoundationEnvironment {
  const environment = process.env.QF_ENV ?? "prelive";
  if (environment !== "prelive" && environment !== "production") {
    throw new QuranFoundationError(
      "Quran Foundation environment must be set to prelive or production.",
      500,
    );
  }
  return environment;
}

export function isQuranFoundationConfigured() {
  const environment = process.env.QF_ENV;
  return Boolean(
    process.env.QF_CLIENT_ID &&
      process.env.QF_CLIENT_SECRET &&
      (environment === undefined ||
        environment === "prelive" ||
        environment === "production"),
  );
}

export function getQuranFoundationEnvironment(): QuranFoundationEnvironment {
  return getEnvironment();
}

function getConfiguration() {
  const clientId = process.env.QF_CLIENT_ID;
  const clientSecret = process.env.QF_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new QuranFoundationError(
      "Offline downloads are not configured yet. Add the Quran Foundation server credentials.",
      503,
    );
  }

  const environment = getEnvironment();
  const authBaseUrl =
    environment === "production"
      ? "https://oauth2.quran.foundation"
      : "https://prelive-oauth2.quran.foundation";
  const apiBaseUrl =
    environment === "production"
      ? "https://apis.quran.foundation/content/api/v4"
      : "https://apis-prelive.quran.foundation/content/api/v4";

  return { clientId, clientSecret, authBaseUrl, apiBaseUrl, environment };
}

function getTokenCache(): TokenCache {
  const runtime = globalThis as typeof globalThis & {
    [TOKEN_CACHE_KEY]?: TokenCache;
  };
  runtime[TOKEN_CACHE_KEY] ??= {};
  return runtime[TOKEN_CACHE_KEY];
}

async function getAccessToken(): Promise<string> {
  const { clientId, clientSecret, authBaseUrl, environment } = getConfiguration();
  const cache = getTokenCache();
  const cacheKey = `${environment}:${clientId}`;
  const cachedToken = cache[cacheKey];
  if (cachedToken && cachedToken.expiresAt > Date.now() + 60_000) {
    return cachedToken.accessToken;
  }

  const credentials = Buffer.from(`${clientId}:${clientSecret}`).toString("base64");
  const response = await fetch(`${authBaseUrl}/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      scope: SCOPES,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    throw new QuranFoundationError(
      `Quran Foundation authentication failed with status ${response.status}. Check the server credentials and Content API scopes.`,
      response.status === 401 || response.status === 403 ? 503 : 502,
    );
  }

  const tokenResult: unknown = await response.json();
  if (
    typeof tokenResult !== "object" ||
    tokenResult === null ||
    !("access_token" in tokenResult) ||
    typeof tokenResult.access_token !== "string" ||
    !("expires_in" in tokenResult) ||
    typeof tokenResult.expires_in !== "number"
  ) {
    throw new QuranFoundationError(
      "Quran Foundation returned an invalid authentication response.",
      502,
    );
  }

  cache[cacheKey] = {
    accessToken: tokenResult.access_token,
    expiresAt: Date.now() + tokenResult.expires_in * 1000,
  };
  return tokenResult.access_token;
}

async function authenticatedFetch(
  url: string,
  clientId: string,
  environment: QuranFoundationEnvironment,
) {
  const cache = getTokenCache();
  const cacheKey = `${environment}:${clientId}`;
  const fetchWithToken = async (accessToken: string) =>
    fetch(url, {
      headers: {
        Accept: "application/json",
        "x-auth-token": accessToken,
        "x-client-id": clientId,
      },
      cache: "no-store",
    });

  let response = await fetchWithToken(await getAccessToken());
  if (response.status === 401) {
    delete cache[cacheKey];
    response = await fetchWithToken(await getAccessToken());
  }
  return response;
}

export async function quranFoundationRequest(path: string) {
  if (!path.startsWith("/") || path.startsWith("//")) {
    throw new QuranFoundationError("Invalid Quran Foundation API path.", 400);
  }

  const { clientId, apiBaseUrl, environment } = getConfiguration();
  const response = await authenticatedFetch(
    `${apiBaseUrl}${path}`,
    clientId,
    environment,
  );

  if (!response.ok) {
    const status =
      response.status === 401 || response.status === 403
        ? 503
        : response.status === 429
          ? 429
          : response.status >= 500
            ? 502
            : response.status;
    throw new QuranFoundationError(
      `Quran Foundation content request ${path.split("?")[0]} failed with status ${response.status}.`,
      status,
    );
  }

  return response;
}

export async function quranFoundationSnapshotResponse(path: string) {
  if (!/^\/resources\/snapshots\/(quran_core\/1|mushafs\/1|chapter_recitations\/\d+)$/.test(path)) {
    throw new QuranFoundationError("This offline resource is not supported.", 400);
  }

  const { clientId, apiBaseUrl, environment } = getConfiguration();
  const response = await authenticatedFetch(
    `${apiBaseUrl}${path}`,
    clientId,
    environment,
  );

  if (!response.ok) {
    const status =
      response.status === 401 || response.status === 403
        ? 503
        : response.status === 429
          ? 429
          : response.status >= 500
            ? 502
            : response.status;
    throw new QuranFoundationError(
      `Quran Foundation snapshot request ${path} failed with status ${response.status}.`,
      status,
    );
  }

  return response;
}

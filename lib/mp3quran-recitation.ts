export const mp3QuranReciters = [
  { identifier: "mp3quran:muhammad-refaat", name: "محمد رفعت", englishName: "Muhammad Rifat", type: "surahbysurah" },
  { identifier: "mp3quran:islam-sobhi", name: "إسلام صبحي", englishName: "Islam Sobhi", type: "surahbysurah" },
  { identifier: "mp3quran:idrees-abkar", name: "إدريس أبكر", englishName: "Idris Abkar", type: "surahbysurah" },
  { identifier: "mp3quran:maher-muaiqly", name: "ماهر المعيقلي", englishName: "Maher Al Muaiqly", type: "surahbysurah" },
  { identifier: "mp3quran:ahmad-nufais", name: "أحمد النفيس", englishName: "Ahmad Al Nufais", type: "surahbysurah" },
  { identifier: "mp3quran:badr-turki", name: "بدر التركي", englishName: "Bader Alturki", type: "surahbysurah" },
] as const;

export class RecitationUnavailableError extends Error {
  constructor() {
    super("This reciter has no recording for the selected surah.");
    this.name = "RecitationUnavailableError";
  }
}

export function isMp3QuranReciter(identifier: string): boolean {
  return mp3QuranReciters.some((reciter) => reciter.identifier === identifier);
}

export async function getMp3QuranAudioUrl(
  identifier: string,
  surahNumber: number,
  signal: AbortSignal,
): Promise<string> {
  if (!isMp3QuranReciter(identifier) || !Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new Error("Invalid MP3Quran reciter or surah.");
  }

  const slug = identifier.slice("mp3quran:".length);
  const response = await fetch(
    `https://api.mp3quran.net/v4/recitations/${slug}/r1/surahs/${surahNumber}`,
    { signal },
  );
  if (response.status === 404) throw new RecitationUnavailableError();
  if (!response.ok) throw new Error(`MP3Quran recitation request failed: ${response.status}`);

  const result: unknown = await response.json();
  if (
    typeof result !== "object" || result === null || !("data" in result) ||
    typeof result.data !== "object" || result.data === null ||
    !("surah" in result.data) || result.data.surah !== surahNumber ||
    !("files" in result.data) || typeof result.data.files !== "object" || result.data.files === null ||
    !("original" in result.data.files) || typeof result.data.files.original !== "object" || result.data.files.original === null ||
    !("url" in result.data.files.original) || typeof result.data.files.original.url !== "string"
  ) {
    throw new Error("MP3Quran returned an invalid recitation response.");
  }

  const url = new URL(result.data.files.original.url);
  if (url.protocol !== "https:" || !url.hostname.endsWith(".mp3quran.net")) {
    throw new Error("MP3Quran returned an invalid audio URL.");
  }
  return url.href;
}

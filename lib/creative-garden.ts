export type GardenProgress = Record<string, number>;

export function parseGardenProgress(raw: string | null, validWords: readonly string[]): GardenProgress {
  if (raw === null) return {};
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Invalid garden progress.");
  }
  const result: GardenProgress = {};
  for (const [word, count] of Object.entries(parsed)) {
    if (!validWords.includes(word) || typeof count !== "number" || !Number.isSafeInteger(count) || count < 0 || count > 1000000) {
      throw new Error("Invalid garden progress.");
    }
    result[word] = count;
  }
  return result;
}

export function gardenStage(reviews: number): number {
  return Math.min(3, Math.floor(reviews / 2));
}

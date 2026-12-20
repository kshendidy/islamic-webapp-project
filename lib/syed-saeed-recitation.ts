export const syedSaeedReciter = {
  identifier: "archive:syed-saeed",
  name: "السيد سعيد",
  englishName: "Syed Saeed",
  type: "surahbysurah",
} as const;

const availableSurahs = new Set([
  1, 2, 3, 4, 5, 6, 12, 17, 18, 19, 20, 23, 25, 30, 32, 33, 35, 36, 39,
  49, 50, 55, 59, 66, 69, 73, 85, 86, 87, 89, 90, 91, 93, 97, 99, 108,
]);

export function getSyedSaeedAudioUrl(surahNumber: number): string | null {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new Error("Invalid surah number.");
  }
  if (!availableSurahs.has(surahNumber)) return null;

  return `https://archive.org/download/019_20221105/${String(surahNumber).padStart(3, "0")}.mp3`;
}

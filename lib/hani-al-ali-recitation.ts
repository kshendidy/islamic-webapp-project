export const haniAlAliReciter = {
  identifier: "archive:hani-al-ali",
  name: "هاني العلي",
  englishName: "Hani Al Ali",
  type: "surahbysurah",
} as const;

const recordings: Record<number, { item: string; reading: "combined" | "abu-jafar" | "unspecified" }> = {
  1: { item: "fatehadoha", reading: "combined" },
  51: { item: "Thareiat.abo.jaafer.madany.hany.al.ali", reading: "abu-jafar" },
  56: { item: "271434_201309", reading: "unspecified" },
  93: { item: "fatehadoha", reading: "combined" },
};

export function getHaniAlAliRecording(surahNumber: number) {
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114) {
    throw new Error("Invalid surah number.");
  }
  return recordings[surahNumber] ?? null;
}

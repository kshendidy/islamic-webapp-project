export type CreativeVerse = { arabic: string; translation: string; surah: number; ayah: number };
const openingFormula = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ";

export async function fetchCreativeVerse(surah: number, ayah: number, signal: AbortSignal): Promise<CreativeVerse> {
  if (!Number.isInteger(surah) || surah < 1 || surah > 114 || !Number.isInteger(ayah) || ayah < 1 || ayah > 286) {
    throw new Error("Invalid verse reference.");
  }
  const response = await fetch(`https://api.alquran.cloud/v1/ayah/${surah}:${ayah}/editions/quran-uthmani,en.pickthall`, { signal });
  if (!response.ok) throw new Error(`Quran verse request failed: ${response.status}`);
  const result: unknown = await response.json();
  if (typeof result !== "object" || result === null || !("code" in result) || result.code !== 200 || !("data" in result) || !Array.isArray(result.data) || result.data.length !== 2) {
    throw new Error("Invalid Quran verse response.");
  }
  const texts = result.data.map((item: unknown, index: number) => {
    if (
      typeof item !== "object" || item === null ||
      !("text" in item) || typeof item.text !== "string" || !item.text.trim() ||
      !("numberInSurah" in item) || item.numberInSurah !== ayah ||
      !("surah" in item) || typeof item.surah !== "object" || item.surah === null || !("number" in item.surah) || item.surah.number !== surah ||
      !("edition" in item) || typeof item.edition !== "object" || item.edition === null || !("identifier" in item.edition) ||
      item.edition.identifier !== ["quran-uthmani", "en.pickthall"][index]
    ) throw new Error("Invalid Quran verse edition.");
    return item.text.trim();
  });
  let arabic = texts[0];
  if (ayah === 1 && surah !== 1 && surah !== 9) {
    if (!arabic.startsWith(openingFormula) || arabic.length <= openingFormula.length) {
      throw new Error("Unexpected Quran opening formula.");
    }
    arabic = arabic.slice(openingFormula.length);
  }
  return { arabic, translation: texts[1], surah, ayah };
}

export function verseAudioUrl(surah: number, ayah: number): string {
  return `https://everyayah.com/data/Alafasy_128kbps/${String(surah).padStart(3, "0")}${String(ayah).padStart(3, "0")}.mp3`;
}

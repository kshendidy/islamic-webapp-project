export const BISMILLAH_ARABIC = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ";

const BISMILLAH_MARKS = /^[\s\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF]+/u;
const NORMALIZED_BISMILLAH = normalizeArabicForMatch(BISMILLAH_ARABIC).replace(/\s/g, "");

export function normalizeArabicForMatch(text: string) {
  return text
    .normalize("NFKC")
    .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640\uFEFF]/g, "")
    .replace(/ٱ/g, "ا")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripBismillahPrefix(text: string) {
  let matchedPrefix = "";
  let rawOffset = 0;

  for (const character of text) {
    const normalizedCharacter = normalizeArabicForMatch(character).replace(/\s/g, "");
    if (normalizedCharacter) {
      const nextPrefix = matchedPrefix + normalizedCharacter;
      if (!NORMALIZED_BISMILLAH.startsWith(nextPrefix)) return text;
      matchedPrefix = nextPrefix;
      if (matchedPrefix === NORMALIZED_BISMILLAH) {
        return text.slice(rawOffset + character.length).replace(BISMILLAH_MARKS, "");
      }
    }
    rawOffset += character.length;
  }

  return text;
}

export function isStandaloneBismillahAyah(text: string) {
  return normalizeArabicForMatch(stripBismillahPrefix(text)) === "";
}

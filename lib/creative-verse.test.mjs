import assert from "node:assert/strict";
import test from "node:test";
import { fetchCreativeVerse } from "./creative-verse.ts";

test("first verses omit the provider's prefixed opening formula where it is not part of the verse", async () => {
  const original = globalThis.fetch;
  const formula = "بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ ";
  globalThis.fetch = async () => ({
    ok: true,
    json: async () => ({ code: 200, data: [
      { text: `${formula}قُلْ هُوَ ٱللَّهُ أَحَدٌ`, numberInSurah: 1, surah: { number: 112 }, edition: { identifier: "quran-uthmani" } },
      { text: "Say: He is Allah, the One!", numberInSurah: 1, surah: { number: 112 }, edition: { identifier: "en.pickthall" } },
    ] }),
  });
  try {
    const verse = await fetchCreativeVerse(112, 1, new AbortController().signal);
    assert.equal(verse.arabic, "قُلْ هُوَ ٱللَّهُ أَحَدٌ");
    assert.equal(verse.translation, "Say: He is Allah, the One!");
  } finally {
    globalThis.fetch = original;
  }
});

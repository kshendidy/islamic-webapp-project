import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { getMp3QuranAudioUrl, RecitationUnavailableError } from "./mp3quran-recitation.ts";

const originalFetch = globalThis.fetch;
afterEach(() => { globalThis.fetch = originalFetch; });

test("resolves the selected reciter and surah from the provider response", async () => {
  globalThis.fetch = async (url) => {
    assert.equal(url, "https://api.mp3quran.net/v4/recitations/idrees-abkar/r1/surahs/18");
    return Response.json({ data: { surah: 18, files: { original: { url: "https://server6.mp3quran.net/abkr/018.mp3" } } } });
  };
  assert.equal(await getMp3QuranAudioUrl("mp3quran:idrees-abkar", 18, new AbortController().signal), "https://server6.mp3quran.net/abkr/018.mp3");
});

test("resolves the requested reciters without substituting a voice", async () => {
  for (const [slug, audio] of [
    ["ahmad-nufais", "https://server16.mp3quran.net/nufais/Rewayat-Hafs-A-n-Assem/114.mp3"],
    ["badr-turki", "https://server10.mp3quran.net/bader/Rewayat-Hafs-A-n-Assem/114.mp3"],
  ]) {
    globalThis.fetch = async (url) => {
      assert.equal(url, `https://api.mp3quran.net/v4/recitations/${slug}/r1/surahs/114`);
      return Response.json({ data: { surah: 114, files: { original: { url: audio } } } });
    };
    assert.equal(
      await getMp3QuranAudioUrl(`mp3quran:${slug}`, 114, new AbortController().signal),
      audio,
    );
  }
});

test("reports missing recordings without substituting a different reciter", async () => {
  globalThis.fetch = async () => new Response(null, { status: 404 });
  await assert.rejects(getMp3QuranAudioUrl("mp3quran:muhammad-refaat", 2, new AbortController().signal), RecitationUnavailableError);
});

test("rejects wrong-surah responses, untrusted URLs, and invalid identifiers", async () => {
  globalThis.fetch = async () => Response.json({ data: { surah: 2, files: { original: { url: "https://server6.mp3quran.net/abkr/002.mp3" } } } });
  await assert.rejects(getMp3QuranAudioUrl("mp3quran:idrees-abkar", 1, new AbortController().signal));
  globalThis.fetch = async () => Response.json({ data: { surah: 1, files: { original: { url: "https://example.com/001.mp3" } } } });
  await assert.rejects(getMp3QuranAudioUrl("mp3quran:idrees-abkar", 1, new AbortController().signal));
  await assert.rejects(getMp3QuranAudioUrl("mp3quran:unknown", 1, new AbortController().signal));
});

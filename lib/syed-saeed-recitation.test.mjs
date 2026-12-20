import assert from "node:assert/strict";
import test from "node:test";
import { getSyedSaeedAudioUrl } from "./syed-saeed-recitation.ts";

test("resolves available selected recordings", () => {
  assert.equal(getSyedSaeedAudioUrl(32), "https://archive.org/download/019_20221105/032.mp3");
  assert.equal(getSyedSaeedAudioUrl(108), "https://archive.org/download/019_20221105/108.mp3");
});

test("reports missing and ambiguous recordings without substituting another", () => {
  for (const number of [7, 14, 92, 114]) {
    assert.equal(getSyedSaeedAudioUrl(number), null);
  }
  assert.throws(() => getSyedSaeedAudioUrl(0), /Invalid surah/);
});

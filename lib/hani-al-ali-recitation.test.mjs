import assert from "node:assert/strict";
import test from "node:test";
import { getHaniAlAliRecording } from "./hani-al-ali-recitation.ts";

test("identifies available recordings and their reading", () => {
  assert.deepEqual(getHaniAlAliRecording(51), {
    item: "Thareiat.abo.jaafer.madany.hany.al.ali",
    reading: "abu-jafar",
  });
  assert.equal(getHaniAlAliRecording(1).item, getHaniAlAliRecording(93).item);
  assert.equal(getHaniAlAliRecording(56).item, "271434_201309");
});

test("does not substitute a different recording for an unavailable surah", () => {
  assert.equal(getHaniAlAliRecording(2), null);
  assert.throws(() => getHaniAlAliRecording(115), /Invalid surah/);
});

import assert from "node:assert/strict";
import test from "node:test";
import { wrapCardText } from "./verse-card.ts";

test("card text wraps at word boundaries without losing Arabic marks", () => {
  const text = "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ";
  const lines = wrapCardText(text, 20, (value) => [...value].length);
  assert.equal(lines.join(" "), text);
  assert.ok(lines.length > 1);
  assert.ok(lines.every((line) => [...line].length <= 20));
});

test("unrenderably wide words are reported rather than clipped", () => {
  assert.throws(() => wrapCardText("longword", 3, (value) => value.length));
});

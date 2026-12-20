import assert from "node:assert/strict";
import test from "node:test";
import { gardenStage, parseGardenProgress } from "./creative-garden.ts";

test("garden progress validates saved words and counts", () => {
  assert.deepEqual(parseGardenProgress(null, ["word"]), {});
  assert.deepEqual(parseGardenProgress('{"word":2}', ["word"]), { word: 2 });
  for (const invalid of ['[]', '{"word":-1}', '{"word":1.5}', '{"unknown":1}', '{']) {
    assert.throws(() => parseGardenProgress(invalid, ["word"]));
  }
});

test("plants grow on every second review and stop at the final stage", () => {
  assert.deepEqual([0, 1, 2, 4, 6, 20].map(gardenStage), [0, 0, 1, 2, 3, 3]);
});

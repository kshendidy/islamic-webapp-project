import assert from "node:assert/strict";
import test from "node:test";
import { dailyIndex, reflections, ramadanDuas } from "./daily-content.ts";
import { ramadanReadingCount, relevantRamadanYear } from "./ramadan.ts";

test("selects the current or upcoming Ramadan year across Hijri month boundaries", () => {
  assert.equal(relevantRamadanYear(new Date(2026, 1, 17, 12)), 1447);
  assert.equal(relevantRamadanYear(new Date(2026, 1, 18, 12)), 1447);
  assert.equal(relevantRamadanYear(new Date(2026, 2, 20, 12)), 1448);
});

test("counts pages opened on calculated Ramadan days, including the last day", () => {
  const days = {
    "2026-02-17": [1],
    "2026-02-18": [1, 2],
    "2026-03-19": [2],
    "2026-03-20": [3],
  };
  assert.equal(ramadanReadingCount(days, 1447), 3);
  assert.equal(ramadanReadingCount(days, 1448), 0);
});

test("daily content changes by local calendar date across leap and daylight-saving transitions", () => {
  for (const [before, after] of [
    ["2024-02-28", "2024-02-29"],
    ["2024-02-29", "2024-03-01"],
    ["2026-03-08", "2026-03-09"],
  ]) {
    for (const content of [reflections, ramadanDuas]) {
      assert.equal(dailyIndex(after, content.length), (dailyIndex(before, content.length) + 1) % content.length);
    }
  }
});

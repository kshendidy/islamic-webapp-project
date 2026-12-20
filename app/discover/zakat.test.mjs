import test from "node:test";
import assert from "node:assert/strict";
import { estimateZakat } from "./zakat.ts";

test("requires valid nonnegative values and a positive nisab", () => {
  for (const values of [[-1, 0, 1], [1, -1, 1], [1, 0, 0], [Infinity, 0, 1], [1, NaN, 1]]) {
    assert.equal(estimateZakat(...values, true).status, "invalid");
  }
});

test("requires the lunar year and checks the nisab after debts", () => {
  assert.deepEqual(estimateZakat(1100, 100, 1000, false), { status: "year-required", net: 1000 });
  assert.deepEqual(estimateZakat(1100, 101, 1000, true), { status: "below-nisab", net: 999 });
  assert.deepEqual(estimateZakat(1100, 100, 1000, true), { status: "eligible", net: 1000, amount: 25 });
  assert.deepEqual(estimateZakat(100, 200, 1, true), { status: "below-nisab", net: 0 });
});

import test from "node:test";
import assert from "node:assert/strict";
import { nextAdhkarReminder } from "./adhkar-schedule.ts";

test("schedules both reminders in a non-whole-hour time zone", () => {
  assert.deepEqual(nextAdhkarReminder(new Date("2026-01-01T01:14:00Z"), "Asia/Kathmandu"), {
    timestamp: Date.parse("2026-01-01T01:15:00Z") / 1000, period: "morning",
  });
  assert.deepEqual(nextAdhkarReminder(new Date("2026-01-01T01:15:00Z"), "Asia/Kathmandu"), {
    timestamp: Date.parse("2026-01-01T12:15:00Z") / 1000, period: "evening",
  });
});

test("uses the new offset after daylight saving time begins", () => {
  assert.deepEqual(nextAdhkarReminder(new Date("2026-03-08T06:00:00Z"), "America/New_York"), {
    timestamp: Date.parse("2026-03-08T11:00:00Z") / 1000, period: "morning",
  });
  assert.deepEqual(nextAdhkarReminder(new Date("2026-03-08T23:00:00Z"), "America/New_York"), {
    timestamp: Date.parse("2026-03-09T11:00:00Z") / 1000, period: "morning",
  });
});

test("rejects an invalid time zone", () => {
  assert.throws(() => nextAdhkarReminder(new Date(), "Invalid/Zone"), RangeError);
});

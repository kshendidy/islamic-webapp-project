import assert from "node:assert/strict";
import test from "node:test";
import { regions, storyJourneys } from "./journey-data.ts";
import { quranStories } from "../stories.ts";

test("each mapped story and stop has a valid story, bilingual descriptions, caveats, and sources", () => {
  const storyIds = new Set(quranStories.map((story) => story.id));
  assert.equal(new Set(storyJourneys.map((journey) => journey.id)).size, storyJourneys.length);
  for (const journey of storyJourneys) {
    assert.ok(storyIds.has(journey.id));
    assert.ok(journey.stops.length > 1);
    for (const stop of journey.stops) {
      assert.ok(stop.title.ar && stop.title.en && stop.summary.ar && stop.summary.en);
      assert.ok(stop.uncertainty.ar && stop.uncertainty.en);
      assert.ok(stop.references.some((reference) => reference.href.startsWith("https://quran.com/")));
      assert.ok(stop.references.every((reference) => reference.label.ar && reference.label.en && new URL(reference.href).protocol === "https:"));
      if (stop.region) assert.ok(regions[stop.region]);
    }
  }
});

test("unspecified sites are not assigned invented map markers", () => {
  const stop = (id) => storyJourneys.flatMap((journey) => journey.stops).find((item) => item.id === id);
  for (const id of ["musa-mountain", "musa-sea", "ibrahim-people", "yusuf-family", "yusuf-well"]) {
    assert.ok(stop(id), `Missing ${id}`);
    assert.equal(stop(id).region, null);
  }
});

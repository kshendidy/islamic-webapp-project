import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

test("prayer push displays a system notification without trying to play audio in the worker", async () => {
  const handlers = new Map();
  const notifications = [];
  let audioAttempts = 0;
  const self = {
    location: { origin: "https://example.test" },
    addEventListener: (type, handler) => handlers.set(type, handler),
    registration: {
      showNotification: async (title, options) => notifications.push({ title, options }),
    },
  };
  const source = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");
  vm.runInNewContext(source, {
    self,
    URL,
    Audio: class { constructor() { audioAttempts += 1; } },
  });
  let pending;
  handlers.get("push")({
    data: { json: () => ({ title: "Fajr", body: "It is time.", tag: "prayer-test", url: "/prayer-times", audio: "/audio/adhan.mp3" }) },
    waitUntil: (promise) => { pending = promise; },
  });
  await pending;
  assert.equal(notifications.length, 1);
  assert.equal(notifications[0].title, "Fajr");
  assert.equal(notifications[0].options.body, "It is time.");
  assert.equal(notifications[0].options.tag, "prayer-test");
  assert.equal(notifications[0].options.data.url, "/prayer-times");
  assert.equal(audioAttempts, 0);
});

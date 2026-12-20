import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

test("Android generator, build, and APK link use the same version", async () => {
  const manifest = JSON.parse(await readFile(new URL("./twa-manifest.json", import.meta.url), "utf8"));
  const gradle = await readFile(new URL("./app/build.gradle", import.meta.url), "utf8");
  const homepage = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  const versionName = gradle.match(/^\s*versionName\s+"([^"]+)"/m)?.[1];
  const versionCode = gradle.match(/^\s*versionCode\s+(\d+)/m)?.[1];
  const downloadVersion = homepage.match(/Quran%20Explorer\.apk\?v=([^"]+)/)?.[1];

  assert.ok(versionName, "Android versionName must be present");
  assert.ok(versionCode, "Android versionCode must be present");
  assert.ok(downloadVersion, "APK download version must be present");
  assert.equal(manifest.appVersionName, versionName);
  assert.equal(manifest.appVersion, versionName);
  assert.equal(manifest.appVersionCode, Number(versionCode));
  assert.equal(downloadVersion, versionName);
});

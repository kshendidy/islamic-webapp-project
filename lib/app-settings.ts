"use client";

import { useCallback, useSyncExternalStore } from "react";

export type Language = "ar" | "en";

const EVENT = "quran-settings-changed";

const settings = {
  language: { key: "quran-language", fallback: "ar" as Language, valid: (v: unknown): v is Language => v === "ar" || v === "en" },
  darkMode: { key: "quran-dark-mode", fallback: true, valid: (v: unknown): v is boolean => typeof v === "boolean" },
  surahLanguage: { key: "quran-surah-display-language", fallback: "ar" as Language, valid: (v: unknown): v is Language => v === "ar" || v === "en" },
  readerTextSize: { key: "quran-reader-text-size", fallback: "normal" as "normal" | "large" | "extra-large", valid: (v: unknown): v is "normal" | "large" | "extra-large" => v === "normal" || v === "large" || v === "extra-large" },
  readerHighContrast: { key: "quran-reader-high-contrast", fallback: false, valid: (v: unknown): v is boolean => typeof v === "boolean" },
  readerFocus: { key: "quran-reader-focus", fallback: false, valid: (v: unknown): v is boolean => typeof v === "boolean" },
};

type Settings = typeof settings;
type Name = keyof Settings;
type Value<N extends Name> = Settings[N]["fallback"];

function read<N extends Name>(name: N): Value<N> {
  const { key, fallback, valid } = settings[name];
  try {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    const parsed: unknown = JSON.parse(raw);
    return (valid(parsed) ? parsed : fallback) as Value<N>;
  } catch {
    return fallback;
  }
}

function subscribe(callback: () => void) {
  window.addEventListener(EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

// Shared across all pages and the navigation bar; persisted in localStorage.
export function useAppSetting<N extends Name>(name: N) {
  const value = useSyncExternalStore(
    subscribe,
    () => read(name),
    () => settings[name].fallback as Value<N>,
  );
  const setValue = useCallback(
    (next: Value<N> | ((current: Value<N>) => Value<N>)) => {
      const resolved = typeof next === "function" ? (next as (c: Value<N>) => Value<N>)(read(name)) : next;
      localStorage.setItem(settings[name].key, JSON.stringify(resolved));
      window.dispatchEvent(new Event(EVENT));
    },
    [name],
  );
  return [value, setValue] as const;
}

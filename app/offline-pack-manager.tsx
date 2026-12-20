"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  applyOfflineMutation,
  clearOfflineData,
  deleteOfflineSnapshot,
  getOfflineSnapshot,
  getOfflineValue,
  OFFLINE_AUDIO_CACHE,
  OfflineResourceMissingError,
  OfflineResourceSnapshot,
  saveOfflineSnapshot,
  setOfflineValue,
} from "@/lib/offline-storage";
import {
  downloadHadithEdition,
  OFFLINE_HADITH_COLLECTIONS,
} from "@/lib/offline-hadith";
import { getEnglishTranslationVerses } from "@/lib/alquran-cloud";

type Language = "ar" | "en";

type Reciter = {
  id: number;
  name: string;
  translated_name?: { name?: string };
  style?: { name?: string };
};

type Translation = {
  id: string;
  name: string;
  author_name?: string;
  language_name?: string;
};

type Catalog = {
  reciters: Reciter[];
  translations: Translation[];
  audioAvailable: boolean;
};

type CatalogResponse = {
  reciters: { reciters: Reciter[] };
  translations: { translations: Translation[] };
  audioAvailable: boolean;
};

type SyncMutation = {
  type: string;
  resource_group: string;
  resource_id: number;
  record_type?: string | null;
  record_key?: string | null;
  data?: unknown;
};

type SyncPage = {
  sync: {
    has_more: boolean;
    next_page_url: string | null;
    next_sync_token: string | null;
    mutations: SyncMutation[];
  };
};

type AudioFile = {
  chapter_id: number;
  audio_url: string;
  file_size?: number;
};

type Props = {
  language: Language;
  darkMode: boolean;
};

const translations = {
  en: {
    heading: "Offline library",
    description:
      "Keep Quran text and an English translation on this device. Full-surah audio can also be saved when available. Tafsir is available online while connected.",
    attribution:
      "Quran text is provided through Quran Foundation Content Sync. English translation editions and text are provided by AlQuran Cloud. Offline audio requires Quran Foundation audio access. Tafsir loads online and requires an internet connection. Downloaded files stay on this device and can be removed at any time.",
    loading: "Checking offline download support…",
    notConfigured:
      "Offline downloads are not configured on the app server yet. The server administrator must add Quran Foundation credentials in Vercel; never enter credentials here.",
    setupLink: "Quran Foundation Developer Console",
    translationLabel: "English translation",
    reciterLabel: "Full-surah reciters",
    reciterHint: "Choose one or more reciters to keep their complete surah recordings offline.",
    buttonDownload: "Download for offline use",
    buttonUpdate: "Update offline library",
    buttonRemove: "Remove offline library",
    buttonBusy: "Preparing offline library…",
    noReciters: "No downloadable reciters were returned.",
    audioUnavailable:
      "Offline audio is currently unavailable. Quran text and translations can still be downloaded; recitations remain available online.",
    loadError: "The offline content catalog could not be loaded.",
    selectReciter: "Choose at least one reciter before downloading.",
    requiresOnline: "Connect to the internet to download or update this library.",
    confirmAudio: (count: number, size: string) =>
      `This will save ${count} full-surah recordings (about ${size}) on this device. Continue?`,
    saved: "Offline library is ready on this device.",
    removed: "Offline library removed from this device.",
    storage: "Device storage",
    used: "used",
    available: "available",
    lastUpdated: "Last synced",
    installedSummary: (count: number) =>
      `Offline Quran and Hadith are stored on this device. ${count} reciter${count === 1 ? "" : "s"} downloaded.`,
    never: "Not synced yet",
    progress: "Downloaded recordings",
    audioProgress: (done: number, total: number) => `${done} of ${total} surahs`,
    syncProgress: "Syncing licensed offline content…",
    warmingPages: "Preparing app pages for offline use…",
    pageProgress: (done: number, total: number) => `Preparing ${done} of ${total} pages`,
    downloadingAudio: "Downloading full-surah recordings…",
    downloadingHadith: "Saving the six Hadith collections for offline reading…",
    error: "The offline library could not be completed.",
    retry: "Try again",
    removeConfirm: "Remove the downloaded offline library from this device?",
  },
  ar: {
    heading: "المكتبة دون اتصال",
    description:
      "احتفظ بنص القرآن وترجمته على هذا الجهاز. ويمكن حفظ تسجيلات السور الكاملة عند توفرها. يتوفر التفسير عبر الإنترنت عند الاتصال.",
    attribution:
      "يوفّر مجمع القرآن الكريم النص القرآني عبر المزامنة الرسمية، وتوفّر AlQuran Cloud الترجمات الإنجليزية ونصوصها. يتطلب تنزيل الصوت دون اتصال إتاحة الوصول إليه من Quran Foundation. يُحمّل التفسير عبر الإنترنت ويتطلب اتصالًا. مجموعات الحديث من Hadith API مرخّصة للملك العام. تبقى الملفات على هذا الجهاز ويمكن حذفها في أي وقت.",
    loading: "جارٍ التحقق من دعم التنزيل دون اتصال…",
    notConfigured:
      "لم تُعَدّ التنزيلات دون اتصال على الخادم بعد. على مسؤول الخادم إضافة بيانات Quran Foundation في Vercel؛ لا تُدخل بيانات الاعتماد هنا.",
    setupLink: "بوابة مطوري Quran Foundation",
    translationLabel: "الترجمة الإنجليزية",
    reciterLabel: "قراء السور الكاملة",
    reciterHint: "اختر قارئًا واحدًا أو أكثر لحفظ تسجيلات سوره كاملة دون اتصال.",
    buttonDownload: "تنزيل للاستخدام دون اتصال",
    buttonUpdate: "تحديث المكتبة دون اتصال",
    buttonRemove: "حذف المكتبة دون اتصال",
    buttonBusy: "جارٍ تجهيز المكتبة دون اتصال…",
    noReciters: "لم يتم العثور على قراء قابلين للتنزيل.",
    audioUnavailable:
      "الصوت دون اتصال غير متاح حاليًا. لا يزال بإمكانك تنزيل نص القرآن والترجمات، وتبقى التلاوات متاحة عبر الإنترنت.",
    loadError: "تعذّر تحميل قائمة المحتوى دون اتصال.",
    selectReciter: "اختر قارئًا واحدًا على الأقل قبل التنزيل.",
    requiresOnline: "اتصل بالإنترنت لتنزيل المكتبة أو تحديثها.",
    confirmAudio: (count: number, size: string) =>
      `سيتم حفظ ${count} تسجيلًا كاملًا للسور (نحو ${size}) على هذا الجهاز. هل تريد المتابعة؟`,
    saved: "المكتبة دون اتصال جاهزة على هذا الجهاز.",
    removed: "تم حذف المكتبة دون اتصال من هذا الجهاز.",
    storage: "مساحة تخزين الجهاز",
    used: "مستخدمة",
    available: "متاحة",
    lastUpdated: "آخر مزامنة",
    installedSummary: (count: number) =>
      `نص القرآن والحديث محفوظان على هذا الجهاز. عدد القراء المنزّلين: ${count}.`,
    never: "لم تتم المزامنة بعد",
    progress: "التسجيلات المنزّلة",
    audioProgress: (done: number, total: number) => `${done} من ${total} سورة`,
    syncProgress: "جارٍ مزامنة المحتوى المسموح به…",
    warmingPages: "جارٍ تجهيز صفحات التطبيق للاستخدام دون اتصال…",
    pageProgress: (done: number, total: number) => `جارٍ تجهيز ${done} من ${total} صفحة`,
    downloadingAudio: "جارٍ تنزيل تسجيلات السور الكاملة…",
    downloadingHadith: "جارٍ حفظ مجموعات الحديث الست للقراءة دون اتصال…",
    error: "تعذّر إكمال المكتبة دون اتصال.",
    retry: "إعادة المحاولة",
    removeConfirm: "حذف المكتبة المنزّلة دون اتصال من هذا الجهاز؟",
  },
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isCatalogResponse(value: unknown): value is CatalogResponse {
  if (!isRecord(value)) return false;
  const reciterData = value.reciters;
  const translationData = value.translations;
  return (
    isRecord(reciterData) &&
    Array.isArray(reciterData.reciters) &&
    reciterData.reciters.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === "number" &&
        typeof item.name === "string",
    ) &&
    isRecord(translationData) &&
    Array.isArray(translationData.translations) &&
    translationData.translations.every(
      (item) =>
        isRecord(item) &&
        typeof item.id === "string" &&
        typeof item.name === "string",
    ) &&
    typeof value.audioAvailable === "boolean"
  );
}

function parseSyncPage(value: unknown): SyncPage {
  if (
    !isRecord(value) ||
    !isRecord(value.sync) ||
    typeof value.sync.has_more !== "boolean" ||
    !Array.isArray(value.sync.mutations) ||
    !value.sync.mutations.every(
      (mutation) =>
        isRecord(mutation) &&
        typeof mutation.type === "string" &&
        typeof mutation.resource_group === "string" &&
        typeof mutation.resource_id === "number",
    ) ||
    (value.sync.next_page_url !== null &&
      typeof value.sync.next_page_url !== "string") ||
    (value.sync.next_sync_token !== null &&
      typeof value.sync.next_sync_token !== "string")
  ) {
    throw new Error("The offline sync response had an unexpected format.");
  }
  return value as unknown as SyncPage;
}

async function responseJson(response: Response) {
  const result: unknown = await response.json();
  if (!response.ok) {
    const message =
      isRecord(result) && typeof result.error === "string"
        ? result.error
        : "Offline download request failed.";
    throw new OfflineRequestError(message, response.status);
  }
  return result;
}

class OfflineRequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "OfflineRequestError";
  }
}

async function fetchSnapshot(group: string, id: number) {
  const params = new URLSearchParams({ group, id: String(id) });
  const response = await fetch(`/api/offline/snapshot?${params.toString()}`, {
    cache: "no-store",
  });
  const result = await responseJson(response);
  if (
    !isRecord(result) ||
    result.resource_group !== group ||
    result.resource_id !== id ||
    !Array.isArray(result.records)
  ) {
    throw new Error("An offline content snapshot had an unexpected format.");
  }
  return result as OfflineResourceSnapshot;
}

async function syncResourceSet(resources: string[], syncKey: string) {
  const canonicalResources = [...new Set(resources)].sort();
  const tokenKey = `offline-sync-token:${syncKey}`;
  let token = await getOfflineValue<string>(tokenKey);
  let forceBootstrap = !token;

  for (let bootstrapAttempt = 0; bootstrapAttempt < 2; bootstrapAttempt += 1) {
    let cursor: string | undefined;
    let nextToken: string | null = null;
    let pageCount = 0;
    try {
      do {
        if (pageCount >= 1000) {
          throw new Error("Offline content sync exceeded its page limit.");
        }
        const response = await fetch("/api/offline/sync", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            resources: canonicalResources,
            bootstrap: forceBootstrap && !cursor,
            syncToken: forceBootstrap || cursor ? undefined : token,
            cursor,
          }),
          cache: "no-store",
        });
        const data = await responseJson(response);
        const page = parseSyncPage(data);
        for (const mutation of page.sync.mutations) {
          if (
            mutation.type === "RESOURCE_CREATE" ||
            mutation.type === "RESOURCE_INVALIDATE"
          ) {
            await saveOfflineSnapshot(
              await fetchSnapshot(mutation.resource_group, mutation.resource_id),
            );
          } else if (mutation.type === "RESOURCE_DELETE") {
            await applyOfflineMutation(mutation);
          } else if (
            mutation.type === "ROW_CREATE" ||
            mutation.type === "ROW_UPDATE" ||
            mutation.type === "ROW_DELETE"
          ) {
            await applyOfflineMutation(mutation);
          } else if (mutation.type !== "RESOURCE_UPDATE") {
            throw new Error(`Unsupported offline sync mutation: ${mutation.type}.`);
          }
        }

        pageCount += 1;
        nextToken = page.sync.next_sync_token;
        if (page.sync.has_more) {
          if (!page.sync.next_page_url) {
            throw new Error("Offline sync did not provide its next page.");
          }
          cursor = new URL(
            page.sync.next_page_url,
            window.location.origin,
          ).searchParams.get("cursor") ?? undefined;
          if (!cursor) throw new Error("Offline sync cursor was invalid.");
        } else {
          cursor = undefined;
        }
      } while (cursor);

      if (!nextToken) {
        throw new Error("Offline sync did not provide a continuation token.");
      }
      await setOfflineValue(tokenKey, nextToken);
      return;
    } catch (error) {
      const needsBootstrap =
        (error instanceof OfflineRequestError &&
          (error.status === 400 || error.status === 410)) ||
        error instanceof OfflineResourceMissingError;
      if (forceBootstrap || bootstrapAttempt > 0 || !needsBootstrap) throw error;
      token = null;
      forceBootstrap = true;
    }
  }
}

function safeAudioUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password;
  } catch {
    return false;
  }
}

function formatBytes(bytes: number, locale: string) {
  return new Intl.NumberFormat(locale, {
    style: "unit",
    unit: "megabyte",
    maximumFractionDigits: 1,
  }).format(bytes / (1024 * 1024));
}

async function cacheOfflinePages(onProgress: (done: number, total: number) => void) {
  const cache = await caches.open("islamic-webapp-shell-v1");
  const paths = [
    "/",
    "/mushaf",
    "/hadith",
    "/qibla",
    "/azkar",
    "/prayer-times",
    "/quran-stories",
    "/search",
    "/saved",
    "/reading-plan",
    ...Array.from({ length: 114 }, (_, index) => `/surah/${index + 1}`),
  ];

  for (let offset = 0; offset < paths.length; offset += 4) {
    const batch = paths.slice(offset, offset + 4);
    await Promise.all(
      batch.map(async (path) => {
        const pageUrl = new URL(path, window.location.origin);
        const response = await fetch(pageUrl, { cache: "no-store" });
        if (!response.ok) {
          throw new Error(`Could not prepare offline page ${path} (${response.status}).`);
        }
        await cache.put(new Request(pageUrl), response.clone());
        const html = await response.text();
        const document = new DOMParser().parseFromString(html, "text/html");
        const assetUrls = new Set<string>();
        for (const element of document.querySelectorAll(
          "script[src], link[rel='stylesheet'][href]",
        )) {
          const value =
            element.getAttribute("src") ?? element.getAttribute("href");
          if (!value) continue;
          const assetUrl = new URL(value, window.location.origin);
          if (
            assetUrl.origin === window.location.origin &&
            assetUrl.pathname.startsWith("/_next/static/")
          ) {
            assetUrls.add(assetUrl.href);
          }
        }
        await Promise.all(
          [...assetUrls].map(async (assetUrl) => {
            if (await cache.match(assetUrl)) return;
            const assetResponse = await fetch(assetUrl, { cache: "no-store" });
            if (!assetResponse.ok) {
              throw new Error(
                `Could not prepare an offline app asset (${assetResponse.status}).`,
              );
            }
            await cache.put(assetUrl, assetResponse);
          }),
        );
      }),
    );
    onProgress(Math.min(offset + batch.length, paths.length), paths.length);
  }
}

export default function OfflinePackManager({ language, darkMode }: Props) {
  const text = translations[language];
  const locale = language === "ar" ? "ar" : "en";
  const [configured, setConfigured] = useState<boolean | null>(null);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [translationId, setTranslationId] = useState("en.asad");
  const [selectedReciters, setSelectedReciters] = useState<number[]>([]);
  const [installedReciters, setInstalledReciters] = useState<number[]>([]);
  const [hasOfflineContent, setHasOfflineContent] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [storage, setStorage] = useState<{ usage: number; quota: number } | null>(null);
  const [lastSync, setLastSync] = useState<number | null>(null);

  const translationOptions = useMemo(
    () =>
      catalog?.translations.filter(
        (translation) =>
          !translation.language_name ||
          translation.language_name.toLocaleLowerCase() === "english",
      ) ?? [],
    [catalog],
  );

  const refreshStorage = useCallback(async () => {
    if (!navigator.storage?.estimate) return;
    const estimate = await navigator.storage.estimate();
    if (typeof estimate.usage === "number" && typeof estimate.quota === "number") {
      setStorage({ usage: estimate.usage, quota: estimate.quota });
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const [savedTranslation, savedSelection, savedInstalled, savedSync, savedPack] =
          await Promise.all([
            getOfflineValue<string | number>("offline-translation-id"),
            getOfflineValue<number[]>("offline-selected-reciters"),
            getOfflineValue<number[]>("offline-installed-reciters"),
            getOfflineValue<number>("offline-last-sync"),
            getOfflineValue<boolean>("offline-pack-installed"),
          ]);
        if (cancelled) return;
        if (Array.isArray(savedSelection)) setSelectedReciters(savedSelection);
        if (Array.isArray(savedInstalled)) setInstalledReciters(savedInstalled);
        setHasOfflineContent(savedPack === true || (savedInstalled?.length ?? 0) > 0);
        if (typeof savedSync === "number") setLastSync(savedSync);

        const statusResponse = await fetch("/api/offline/status", {
          cache: "no-store",
        });
        const status = await responseJson(statusResponse);
        if (!isRecord(status) || typeof status.configured !== "boolean") {
          throw new Error("Offline download status had an unexpected format.");
        }
        if (cancelled) return;
        setConfigured(status.configured);
        if (!status.configured) return;

        const catalogResponse = await fetch("/api/offline/catalog", {
          cache: "no-store",
        });
        const catalogData = await responseJson(catalogResponse);
        if (!isCatalogResponse(catalogData)) throw new Error(text.loadError);
        if (cancelled) return;

        const translationsData = catalogData.translations.translations.filter(
          (item) =>
            !item.language_name ||
            item.language_name.toLocaleLowerCase() === "english",
        );
        const reciterData = catalogData.reciters.reciters;
        if (catalogData.audioAvailable && reciterData.length === 0) {
          throw new Error(text.noReciters);
        }
        const selectedTranslation =
          translationsData.find((item) => item.id === savedTranslation) ??
          translationsData.find((item) => item.id === "en.asad") ??
          translationsData[0];
        if (!selectedTranslation) throw new Error(text.loadError);
        setTranslationId(selectedTranslation.id);
        await setOfflineValue("offline-reciter-catalog", reciterData);
        if (cancelled) return;
        setCatalog({
          translations: translationsData,
          reciters: reciterData,
          audioAvailable: catalogData.audioAvailable,
        });
        if (Array.isArray(savedSelection)) setSelectedReciters(savedSelection);
        else {
          const defaultReciter = reciterData.find((reciter) =>
            reciter.name.toLocaleLowerCase().includes("alafasy"),
          );
          if (defaultReciter) setSelectedReciters([defaultReciter.id]);
        }

        const syncInterval = 7 * 24 * 60 * 60 * 1000;
        if (
          navigator.onLine &&
          typeof savedSync === "number" &&
          Date.now() - savedSync >= syncInterval &&
          savedPack === true
        ) {
          setMessage(text.syncProgress);
          try {
            const coreResources = [
              "quran_core:1",
              "mushafs:1",
            ];
            await syncResourceSet(coreResources, coreResources.join(";"));
            const translationVerses = await getEnglishTranslationVerses(
              selectedTranslation.id,
            );
            await setOfflineValue("offline-translation-data", {
              edition: selectedTranslation.id,
              records: translationVerses,
            });
            await setOfflineValue("offline-translation-id", selectedTranslation.id);
            if (catalogData.audioAvailable) {
              for (const reciterId of savedInstalled ?? []) {
                const resources = [`chapter_recitations:${reciterId}`];
                await syncResourceSet(resources, resources[0]);
              }
            }
            const syncedAt = Date.now();
            await setOfflineValue("offline-last-sync", syncedAt);
            setLastSync(syncedAt);
            setMessage(text.saved);
          } catch (syncError) {
            console.error("Could not refresh the offline content automatically.", syncError);
            setError(
              syncError instanceof Error ? syncError.message : text.error,
            );
            setMessage("");
          }
        }
      } catch (loadError) {
        if (!cancelled) {
          console.error("Could not load offline pack settings.", loadError);
          setConfigured(false);
          setError(loadError instanceof Error ? loadError.message : text.loadError);
        }
      } finally {
        if (!cancelled) {
          await refreshStorage();
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [
    refreshStorage,
    text.error,
    text.loadError,
    text.noReciters,
    text.saved,
    text.syncProgress,
  ]);

  const removeUnselectedReciters = async (keepIds: number[]) => {
    const cache = await caches.open(OFFLINE_AUDIO_CACHE);
    const retainedUrls = new Set<string>();
    for (const reciterId of keepIds) {
      const snapshot = await getOfflineSnapshot("chapter_recitations", reciterId);
      for (const row of snapshot?.records ?? []) {
        if (
          isRecord(row) &&
          row.record_type === "chapter_audio_file" &&
          safeAudioUrl(row.audio_url)
        ) {
          retainedUrls.add(row.audio_url);
        }
      }
    }

    for (const reciterId of installedReciters) {
      if (keepIds.includes(reciterId)) continue;
      const urls =
        (await getOfflineValue<string[]>(`offline-audio-urls:${reciterId}`)) ?? [];
      for (const url of urls) {
        if (!retainedUrls.has(url)) await cache.delete(url);
      }
      await deleteOfflineSnapshot("chapter_recitations", reciterId);
      await setOfflineValue(`offline-sync-token:chapter_recitations:${reciterId}`, null);
      await setOfflineValue(`offline-audio-urls:${reciterId}`, []);
    }
  };

  const downloadAudio = async (reciterIds: number[]) => {
    const audioEntries: Array<{ reciterId: number; file: AudioFile }> = [];
    for (const reciterId of reciterIds) {
      const snapshot = await getOfflineSnapshot("chapter_recitations", reciterId);
      if (!snapshot) {
        throw new Error("A selected reciter has no downloaded audio index.");
      }
      for (const row of snapshot.records) {
        if (
          isRecord(row) &&
          row.record_type === "chapter_audio_file" &&
          typeof row.chapter_id === "number" &&
          row.chapter_id >= 1 &&
          row.chapter_id <= 114 &&
          safeAudioUrl(row.audio_url)
        ) {
          audioEntries.push({
            reciterId,
            file: {
              chapter_id: row.chapter_id,
              audio_url: row.audio_url,
              ...(typeof row.file_size === "number"
                ? { file_size: row.file_size }
                : {}),
            },
          });
        }
      }
    }
    if (audioEntries.length === 0) {
      throw new Error("No full-surah recordings were available for the selected reciters.");
    }

    const estimatedBytes = audioEntries.reduce(
      (total, entry) => total + (entry.file.file_size ?? 0),
      0,
    );
    if (
      !window.confirm(
        text.confirmAudio(
          audioEntries.length,
          formatBytes(estimatedBytes, locale),
        ),
      )
    ) {
      return false;
    }
    if (storage && storage.quota - storage.usage < estimatedBytes * 1.1) {
      throw new Error(
        `Not enough device storage is available. The selected recordings need about ${formatBytes(estimatedBytes, locale)}.`,
      );
    }
    const cache = await caches.open(OFFLINE_AUDIO_CACHE);
    setProgress({ done: 0, total: audioEntries.length });
    let done = 0;
    const newlyCachedUrls: string[] = [];
    try {
      for (const { file } of audioEntries) {
        const cached = await cache.match(file.audio_url);
        if (!cached) {
          const response = await fetch(
            new Request(file.audio_url, { mode: "no-cors" }),
          );
          if (!response.ok && response.type !== "opaque") {
            throw new Error(`A recitation download failed with status ${response.status}.`);
          }
          await cache.put(file.audio_url, response);
          newlyCachedUrls.push(file.audio_url);
        }
        done += 1;
        setProgress({ done, total: audioEntries.length });
      }

      for (const reciterId of reciterIds) {
        const urls = audioEntries
          .filter((entry) => entry.reciterId === reciterId)
          .map((entry) => entry.file.audio_url);
        await setOfflineValue(`offline-audio-urls:${reciterId}`, urls);
      }
    } catch (error) {
      await Promise.all(newlyCachedUrls.map((url) => cache.delete(url)));
      throw error;
    }
    return true;
  };

  const download = async () => {
    if (isBusy) return;
    if (!navigator.onLine) {
      setError(text.requiresOnline);
      return;
    }
    if (!catalog) {
      setError(text.loadError);
      return;
    }
    if (catalog.audioAvailable && selectedReciters.length === 0) {
      setError(text.selectReciter);
      return;
    }

    setIsBusy(true);
    setError("");
    setMessage(text.syncProgress);
    try {
      const translation = catalog.translations.find((item) => item.id === translationId);
      if (!translation || translation.language_name?.toLocaleLowerCase() !== "english") {
        throw new Error("Select an available English translation.");
      }
      await navigator.storage?.persist?.();
      const coreResources = ["quran_core:1", "mushafs:1"];
      await syncResourceSet(coreResources, coreResources.join(";"));
      const translationVerses = await getEnglishTranslationVerses(translation.id);
      await setOfflineValue("offline-translation-data", {
        edition: translation.id,
        records: translationVerses,
      });
      if (catalog.audioAvailable) {
        for (const reciterId of selectedReciters) {
          const reciterResources = [`chapter_recitations:${reciterId}`];
          await syncResourceSet(reciterResources, reciterResources[0]);
        }
      }
      await setOfflineValue("offline-translation-id", translation.id);
      if (catalog.audioAvailable) {
        await setOfflineValue("offline-selected-reciters", selectedReciters);
      }
      await setOfflineValue("offline-pack-installed", true);
      setHasOfflineContent(true);
      setMessage(text.downloadingHadith);
      for (const languageCode of ["ara", "eng"] as const) {
        for (const collection of OFFLINE_HADITH_COLLECTIONS) {
          await downloadHadithEdition(languageCode, collection);
        }
      }
      setMessage(text.warmingPages);
      await cacheOfflinePages((done, total) => {
        setMessage(`${text.warmingPages} ${text.pageProgress(done, total)}`);
      });
      let nextInstalledReciters = installedReciters;
      if (catalog.audioAvailable) {
        setMessage(text.downloadingAudio);
        const audioDownloaded = await downloadAudio(selectedReciters);
        if (!audioDownloaded) {
          setMessage("");
          return;
        }
        await removeUnselectedReciters(selectedReciters);
        nextInstalledReciters = selectedReciters;
      }
      const now = Date.now();
      if (catalog.audioAvailable) {
        await setOfflineValue("offline-installed-reciters", nextInstalledReciters);
      }
      await setOfflineValue("offline-pack-installed", true);
      await setOfflineValue("offline-last-sync", now);
      setInstalledReciters(nextInstalledReciters);
      setLastSync(now);
      setMessage(text.saved);
      await refreshStorage();
    } catch (downloadError) {
      console.error("Could not complete the offline pack download.", downloadError);
      setError(downloadError instanceof Error ? downloadError.message : text.error);
      setMessage("");
      await refreshStorage();
    } finally {
      setIsBusy(false);
    }
  };

  const remove = async () => {
    if (isBusy || !window.confirm(text.removeConfirm)) return;
    setIsBusy(true);
    setError("");
    setMessage("");
    try {
      await clearOfflineData();
      setInstalledReciters([]);
      setSelectedReciters([]);
      setHasOfflineContent(false);
      setLastSync(null);
      setProgress({ done: 0, total: 0 });
      setMessage(text.removed);
      await refreshStorage();
    } catch (removeError) {
      console.error("Could not remove offline content.", removeError);
      setError(removeError instanceof Error ? removeError.message : text.error);
    } finally {
      setIsBusy(false);
    }
  };

  const updateSelection = (id: number) => {
    setSelectedReciters((current) =>
      current.includes(id)
        ? current.filter((reciterId) => reciterId !== id)
        : [...current, id],
    );
    setError("");
  };

  const containerStyle = darkMode
    ? "border-amber-800 bg-slate-800/80 text-slate-100"
    : "border-amber-200 bg-white/90 text-amber-950";
  const fieldStyle = darkMode
    ? "border-slate-600 bg-slate-900 text-slate-100"
    : "border-amber-200 bg-white text-amber-950";

  return (
    <section
      aria-labelledby="offline-library-heading"
      className={`mb-8 rounded-[28px] border p-6 shadow-sm transition-colors duration-200 sm:p-8 ${containerStyle}`}
      dir={language === "ar" ? "rtl" : "ltr"}
    >
      <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div className="max-w-2xl">
          <h2 id="offline-library-heading" className="text-2xl font-bold">
            {text.heading}
          </h2>
          <p className={`mt-2 leading-7 ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
            {text.description}
          </p>
        </div>
        {storage && (
          <p className={`shrink-0 text-sm ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
            {text.storage}: {formatBytes(storage.usage, locale)} {text.used} ·{" "}
            {formatBytes(Math.max(storage.quota - storage.usage, 0), locale)}{" "}
            {text.available}
          </p>
        )}
      </div>

      {hasOfflineContent && (
        <p className={`mt-4 rounded-xl border p-3 text-sm font-semibold ${fieldStyle}`} role="status">
          {text.installedSummary(installedReciters.length)}
        </p>
      )}

      {configured === null ? (
        <p className="mt-5" role="status">{text.loading}</p>
      ) : !configured ? (
        hasOfflineContent ? (
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <p className={`rounded-xl border p-4 text-sm leading-6 ${fieldStyle}`}>
              {text.saved}
            </p>
            <button
              type="button"
              onClick={() => void remove()}
              disabled={isBusy}
              className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${fieldStyle}`}
            >
              {text.buttonRemove}
            </button>
          </div>
        ) : (
          <p className={`mt-5 rounded-xl border p-4 text-sm leading-6 ${fieldStyle}`}>
            {text.notConfigured}{" "}
            <a
              href="https://dev-console.quran.foundation"
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline underline-offset-2"
            >
              {text.setupLink}
            </a>
          </p>
        )
      ) : (
        <>
          {catalog && (
            <div className="mt-6 grid gap-5 md:grid-cols-2">
              <label className="block">
                <span className="mb-2 block text-sm font-semibold">
                  {text.translationLabel}
                </span>
                <select
                  value={translationId}
                  onChange={(event) => setTranslationId(event.target.value)}
                  disabled={isBusy}
                  className={`w-full rounded-xl border px-3 py-2.5 ${fieldStyle}`}
                >
                  {translationOptions.map((translation) => (
                    <option key={translation.id} value={translation.id}>
                      {translation.name}
                      {translation.author_name ? ` — ${translation.author_name}` : ""}
                    </option>
                  ))}
                </select>
              </label>

              {catalog.audioAvailable ? (
                <fieldset className="min-w-0">
                  <legend className="text-sm font-semibold">{text.reciterLabel}</legend>
                  <p className={`mt-1 text-sm leading-6 ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
                    {text.reciterHint}
                  </p>
                  <div className={`mt-3 max-h-56 overflow-y-auto rounded-xl border p-3 ${fieldStyle}`}>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {catalog.reciters.map((reciter) => {
                        const name =
                          reciter.translated_name?.name ||
                          reciter.name;
                        return (
                          <label
                            key={reciter.id}
                            className="flex min-w-0 items-center gap-2 text-sm"
                          >
                            <input
                              type="checkbox"
                              checked={selectedReciters.includes(reciter.id)}
                              onChange={() => updateSelection(reciter.id)}
                              disabled={isBusy}
                              className="accent-amber-700"
                            />
                            <span className="truncate">
                              {name}
                              {reciter.style?.name ? ` (${reciter.style.name})` : ""}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                </fieldset>
              ) : (
                <p
                  className={`rounded-xl border p-4 text-sm leading-6 ${fieldStyle}`}
                  role="status"
                >
                  {text.audioUnavailable}
                </p>
              )}
            </div>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void download()}
              disabled={isBusy || !catalog}
              className="rounded-full bg-amber-800 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isBusy ? text.buttonBusy : hasOfflineContent ? text.buttonUpdate : text.buttonDownload}
            </button>
            {hasOfflineContent && (
              <button
                type="button"
                onClick={() => void remove()}
                disabled={isBusy}
                className={`rounded-full border px-5 py-2.5 text-sm font-semibold transition disabled:opacity-60 ${fieldStyle}`}
              >
                {text.buttonRemove}
              </button>
            )}
            {lastSync && (
              <span className={`text-sm ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
                {text.lastUpdated}:{" "}
                {new Intl.DateTimeFormat(locale, {
                  dateStyle: "medium",
                  timeStyle: "short",
                }).format(lastSync)}
              </span>
            )}
            {configured && !lastSync && !isBusy && (
              <span className={`text-sm ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
                {text.lastUpdated}: {text.never}
              </span>
            )}
          </div>
        </>
      )}

      {progress.total > 0 && isBusy && (
        <div className="mt-5">
          <div className="mb-2 flex justify-between gap-3 text-sm">
            <span>{text.progress}</span>
            <span>{text.audioProgress(progress.done, progress.total)}</span>
          </div>
          <progress
            className="h-2 w-full accent-amber-700"
            value={progress.done}
            max={progress.total}
            aria-label={text.progress}
          />
        </div>
      )}
      {message && (
        <p className="mt-4 text-sm font-medium" role="status" aria-live="polite">
          {message}
        </p>
      )}
      {error && (
        <p className="mt-4 text-sm font-medium text-red-600" role="alert">
          {error || text.error}
        </p>
      )}
      <p className={`mt-5 text-xs leading-5 ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
        {text.attribution}
      </p>
    </section>
  );
}

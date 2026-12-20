"use client";

import { useAppSetting } from "@/lib/app-settings";
import Link from "next/link";
import { Fragment, startTransition, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "next/navigation";
import { createPortal, flushSync } from "react-dom";
import {
  BISMILLAH_ARABIC,
  isStandaloneBismillahAyah,
  normalizeArabicForMatch,
  stripBismillahPrefix,
} from "@/lib/quran-text";
import { getOfflineQuran, getOfflineEnglishTafsir } from "@/lib/offline-quran";
import {
  getOfflineSnapshot,
  getOfflineValue,
  setOfflineValue,
} from "@/lib/offline-storage";
import {
  readAyahBookmarks,
  writeAyahBookmarks,
  type AyahBookmark,
} from "@/lib/ayah-bookmarks";
import { recordDailyReadingPage } from "@/lib/reading-plan";
import {
  getMp3QuranAudioUrl,
  isMp3QuranReciter,
  mp3QuranReciters,
  RecitationUnavailableError,
} from "@/lib/mp3quran-recitation";
import { getSyedSaeedAudioUrl, syedSaeedReciter } from "@/lib/syed-saeed-recitation";
import { getHaniAlAliRecording, haniAlAliReciter } from "@/lib/hani-al-ali-recitation";
import {
  findWordMeaning,
  findWordTranslation,
  getCuratedWordMeanings,
  getWordTranslations,
  type QuranpediaWordMeaning,
} from "@/lib/quran-word-meanings";
import SurahIntroduction from "../surah-introduction";

type Language = "ar" | "en";
type ReadingMode = "vertical" | "horizontal";

type QuranReciter = {
  identifier: string;
  name: string;
  englishName: string;
  type: "surahbysurah";
};

type PendingNextSurahAutoplay = {
  surahNumber: number;
  reciterIdentifier: string;
};

type PreparedNextRecitation = PendingNextSurahAutoplay & {
  audioUrl: string;
};

type AyahAudioLoadState = {
  key: string;
  audioUrls: Record<number, string> | null;
  error: boolean;
};

type LocalSurahRoute = {
  routeNumber: number;
  surahNumber: number;
};

const NEXT_SURAH_AUTOPLAY_KEY = "quran-next-surah-autoplay";
const NEXT_SURAH_AUTOPLAY_ERROR_KEY = "quran-next-surah-autoplay-error";

const defaultQuranReciter: QuranReciter = {
  identifier: "ar.alafasy-surah",
  name: "مشاري راشد العفاسي",
  englishName: "Mishary Rashid Alafasy",
  type: "surahbysurah",
};

type Ayah = {
  numberInSurah: number;
  displayNumber: number;
  text: string;
  translationText: string;
  tafsirText?: string;
  pageNumber: number;
};

type HorizontalAyahSegment = {
  ayah: Ayah;
  text: string;
  startsAyah: boolean;
  endsAyah: boolean;
  startWord: number;
};

type ReaderPage = {
  pageIndex: number;
  pageNumber: number;
  partIndex: number;
  partCount: number;
  segments: HorizontalAyahSegment[];
};

const EMPTY_READER_PAGES: ReaderPage[] = [];

type SelectedTafsir = {
  ayahNumber: number;
  language: Language;
  source: string;
  text: string;
  status: "loading" | "ready" | "error";
};

type SelectedWord = {
  word: string;
  verse: string;
  wordIndex: number;
  chapter: number;
  ayah: number;
  status: "loading" | "ready" | "error";
  translation: string | null;
  meaningStatus: "loading" | "ready" | "error";
  meaning: QuranpediaWordMeaning | null;
};

type SurahDetail = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: string;
  ayahs: Ayah[];
};

type QuranApiAyah = {
  numberInSurah: number;
  text: string;
  page?: number;
};

type QuranApiSurah = {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: string;
  ayahs: QuranApiAyah[];
};

type QuranApiEdition = {
  data: QuranApiSurah;
};

type QuranApiTafsir = {
  data: {
    ayahs: { text: string }[];
  };
};

type QuranComTafsirResponse = {
  tafsir: {
    text: string;
    resource_name: string;
    verses: Record<string, unknown>;
  };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readPendingNextSurahAutoplay(
  key = NEXT_SURAH_AUTOPLAY_KEY,
): PendingNextSurahAutoplay | null {
  try {
    const raw = sessionStorage.getItem(key);
    if (raw === null) return null;
    const value: unknown = JSON.parse(raw);
    if (
      isRecord(value) &&
      typeof value.surahNumber === "number" &&
      Number.isInteger(value.surahNumber) &&
      value.surahNumber >= 1 &&
      value.surahNumber <= 114 &&
      typeof value.reciterIdentifier === "string"
    ) {
      return {
        surahNumber: value.surahNumber,
        reciterIdentifier: value.reciterIdentifier,
      };
    }
    sessionStorage.removeItem(key);
  } catch (error) {
    console.error("Could not read the pending next-surah playback request.", error);
  }
  return null;
}

function clearPendingNextSurahAutoplay(key = NEXT_SURAH_AUTOPLAY_KEY) {
  try {
    sessionStorage.removeItem(key);
  } catch (error) {
    console.error("Could not clear the pending next-surah playback request.", error);
  }
}

function saveNextSurahAutoplayError(request: PendingNextSurahAutoplay) {
  try {
    sessionStorage.setItem(NEXT_SURAH_AUTOPLAY_ERROR_KEY, JSON.stringify(request));
  } catch (error) {
    console.error("Could not persist the next-surah autoplay error.", error);
  }
}

function isQuranReciter(value: unknown): value is QuranReciter {
  return (
    isRecord(value) &&
    typeof value.identifier === "string" &&
    /^ar\.[A-Za-z0-9._-]+$/.test(value.identifier) &&
    typeof value.name === "string" &&
    typeof value.englishName === "string" &&
    value.format === "audio" &&
    value.type === "surahbysurah"
  );
}

function reciterMatchesSearch(reciter: QuranReciter, query: string): boolean {
  const normalize = (value: string) =>
    normalizeArabicForMatch(value).replace(/[أإآ]/g, "ا").toLocaleLowerCase();
  return normalize(`${reciter.name} ${reciter.englishName} ${reciter.identifier}`).includes(normalize(query));
}

function parseQuranReciters(value: unknown): QuranReciter[] {
  if (
    isRecord(value) &&
    isRecord(value.reciters) &&
    Array.isArray(value.reciters.reciters)
  ) {
    const reciters = value.reciters.reciters.flatMap((item) => {
      if (!isRecord(item) || !Number.isInteger(item.id) || typeof item.name !== "string") {
        return [];
      }
      const reciterId = Number(item.id);
      const englishName =
        isRecord(item.translated_name) && typeof item.translated_name.name === "string"
          ? item.translated_name.name
          : item.name;
      return [{
        identifier: `qf:${reciterId}`,
        name: item.name,
        englishName,
        type: "surahbysurah" as const,
      }];
    });
    if (reciters.length === 0) {
      throw new Error("No full-surah Quran Foundation reciters were available.");
    }
    return reciters.sort((left, right) =>
      left.englishName.localeCompare(right.englishName),
    );
  }

  if (!isRecord(value) || !Array.isArray(value.data)) {
    throw new Error("The audio edition catalog had an unexpected format.");
  }

  const reciters = value.data.filter(isQuranReciter);
  if (reciters.length === 0) {
    throw new Error("No full-surah Arabic Quran audio editions were available.");
  }

  return reciters.sort((left, right) =>
    left.englishName.localeCompare(right.englishName),
  );
}

function isHttpsAudioUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}

async function getRecitationAudioUrl(
  reciterIdentifier: string,
  surahNumber: number,
  signal: AbortSignal,
): Promise<string> {
  let audio: string | null = null;
  if (isMp3QuranReciter(reciterIdentifier)) {
    return getMp3QuranAudioUrl(reciterIdentifier, surahNumber, signal);
  }
  if (reciterIdentifier === syedSaeedReciter.identifier) {
    const url = getSyedSaeedAudioUrl(surahNumber);
    if (!url) throw new RecitationUnavailableError();
    return url;
  }
  const qfReciterId = /^qf:(\d+)$/.exec(reciterIdentifier)?.[1];
  if (qfReciterId) {
    const localAudio = await getOfflineSnapshot(
      "chapter_recitations",
      Number(qfReciterId),
    );
    const cachedAudio = localAudio?.records.find(
      (row) =>
        isRecord(row) &&
        row.record_type === "chapter_audio_file" &&
        row.chapter_id === surahNumber &&
        isHttpsAudioUrl(row.audio_url),
    );
    if (isRecord(cachedAudio) && isHttpsAudioUrl(cachedAudio.audio_url)) {
      audio = cachedAudio.audio_url;
    } else {
      const response = await fetch(
        `/api/offline/chapter-audio?reciter=${qfReciterId}&chapter=${surahNumber}`,
        { signal, cache: "no-store" },
      );
      if (!response.ok) {
        throw new Error(`Recitation request failed: ${response.status}`);
      }
      const result: unknown = await response.json();
      if (
        isRecord(result) &&
        isRecord(result.audio_file) &&
        isHttpsAudioUrl(result.audio_file.audio_url)
      ) {
        audio = result.audio_file.audio_url;
      }
    }
  } else {
    const response = await fetch(
      `https://api.alquran.cloud/v1/surah/${surahNumber}/${encodeURIComponent(reciterIdentifier)}`,
      { signal },
    );
    if (!response.ok) {
      throw new Error(`Recitation request failed: ${response.status}`);
    }
    audio = parseQuranReciterAudio(await response.json());
  }

  if (!audio) throw new Error("The selected edition does not contain usable audio.");
  return audio;
}

function parseQuranReciterAudio(value: unknown): string | null {
  if (!isRecord(value) || !isRecord(value.data)) return null;
  return isHttpsAudioUrl(value.data.audio) ? value.data.audio : null;
}

const quranCloudAyahEditionAliases: Record<string, string> = {
  "ar.misharyrashidalafasy": "ar.alafasy",
  "ar.ahmedalajmi": "ar.ahmedajamy",
  "ar.aliabdurrahmanalhuthaify": "ar.hudhaify",
  "ar.aymanswed": "ar.aymanswoaid",
  "ar.haniarrifai": "ar.hanirifai",
  "ar.ibrahimalakhdar": "ar.ibrahimakhbar",
  "ar.muhammadayyub": "ar.muhammadayyoub",
  "ar.saudalshuraim": "ar.saoodshuraym",
  "ar.shahriarparhizgar": "ar.parhizgar",
};

const everyAyahFoldersByReciter: Record<string, string> = {
  "ar.abdulbasitmujawwad": "Abdul_Basit_Mujawwad_128kbps",
  "ar.abdulbasitmurattal-surah": "Abdul_Basit_Murattal_192kbps",
  "ar.abdullahalmatrood": "Abdullah_Matroud_128kbps",
  "ar.abdullahawadaljuhani": "Abdullaah_3awwaad_Al-Juhaynee_128kbps",
  "ar.abdullahbasfar": "Abdullah_Basfar_192kbps",
  "ar.abdullahbasfar-surah": "Abdullah_Basfar_192kbps",
  "ar.ahmedalajmi": "Ahmed_ibn_Ali_al-Ajamy_128kbps_ketaballah.net",
  "ar.aliabdurrahmanalhuthaify": "Hudhaify_128kbps",
  "ar.alafasy": "Alafasy_128kbps",
  "ar.alafasy-surah": "Alafasy_128kbps",
  "ar.aymanswed": "Ayman_Sowaid_64kbps",
  "ar.azizalili": "aziz_alili_128kbps",
  "ar.faresabbad": "Fares_Abbad_64kbps",
  "ar.haniarrifai": "Hani_Rifai_192kbps",
  "ar.husarymujawwad": "Husary_128kbps_Mujawwad",
  "ar.mahmoudalialbanna": "mahmoud_ali_al_banna_32kbps",
  "ar.mohamedtablawi": "Mohammad_al_Tablaway_128kbps",
  "ar.misharyrashidalafasy": "Alafasy_128kbps",
  "ar.muhammadayyub": "Muhammad_Ayyoub_128kbps",
  "ar.muhammadjibreel": "Muhammad_Jibreel_128kbps",
  "ar.muhammadsiddiqalminshawimujawwad": "Minshawy_Mujawwad_192kbps",
  "ar.nabilarrifai": "Nabil_Rifa3i_48kbps",
  "ar.nasseralqatami": "Nasser_Alqatami_128kbps",
  "ar.sahlyasin": "Sahl_Yassin_128kbps",
  "ar.salahalbudair": "Salah_Al_Budair_128kbps",
  "ar.saudalshuraim": "Saood_ash-Shuraym_128kbps",
  "ar.shahriarparhizgar": "Parhizgar_48kbps",
  "ar.yasseraldossari": "Yasser_Ad-Dussary_128kbps",
  "ar.yassersalama": "Yaser_Salamah_128kbps",
};

function getAyahAudioEditionIdentifier(reciterIdentifier: string): string | null {
  const identifier =
    quranCloudAyahEditionAliases[reciterIdentifier] ??
    reciterIdentifier.replace(/-surah$/, "");
  return /^ar\.[A-Za-z0-9._-]+$/.test(identifier) ? identifier : null;
}

function getEveryAyahAudioUrls(
  folder: string,
  surahNumber: number,
  ayahCount: number,
): Record<number, string> {
  const surahPart = String(surahNumber).padStart(3, "0");
  const encodedFolder = encodeURIComponent(folder);
  const audioUrls: Record<number, string> = {};
  for (let ayahNumber = 1; ayahNumber <= ayahCount; ayahNumber += 1) {
    const ayahPart = String(ayahNumber).padStart(3, "0");
    audioUrls[ayahNumber] =
      `https://everyayah.com/data/${encodedFolder}/${surahPart}${ayahPart}.mp3`;
  }
  return audioUrls;
}

function parseQuranAyahAudioUrls(
  value: unknown,
  surahNumber: number,
  editionIdentifier: string,
  expectedAyahCount: number,
): Record<number, string> {
  if (
    !isRecord(value) ||
    value.code !== 200 ||
    !isRecord(value.data) ||
    value.data.number !== surahNumber ||
    !isRecord(value.data.edition) ||
    value.data.edition.identifier !== editionIdentifier ||
    !Array.isArray(value.data.ayahs) ||
    value.data.ayahs.length !== expectedAyahCount
  ) {
    throw new Error("The selected reciter returned incomplete ayah audio.");
  }

  const audioUrls: Record<number, string> = {};
  for (const ayah of value.data.ayahs) {
    if (
      !isRecord(ayah) ||
      typeof ayah.numberInSurah !== "number" ||
      !Number.isInteger(ayah.numberInSurah) ||
      ayah.numberInSurah < 1 ||
      ayah.numberInSurah > expectedAyahCount ||
      !isHttpsAudioUrl(ayah.audio) ||
      audioUrls[ayah.numberInSurah]
    ) {
      throw new Error("The selected reciter returned invalid ayah audio.");
    }
    audioUrls[ayah.numberInSurah] = ayah.audio;
  }

  return audioUrls;
}

function isQuranApiAyah(value: unknown): value is QuranApiAyah {
  return (
    isRecord(value) &&
    typeof value.numberInSurah === "number" &&
    typeof value.text === "string" &&
    (value.page === undefined || typeof value.page === "number")
  );
}

function isQuranApiEdition(value: unknown): value is QuranApiEdition {
  if (!isRecord(value) || !isRecord(value.data)) return false;
  const surah = value.data;
  return (
    typeof surah.number === "number" &&
    typeof surah.name === "string" &&
    typeof surah.englishName === "string" &&
    typeof surah.englishNameTranslation === "string" &&
    typeof surah.revelationType === "string" &&
    Array.isArray(surah.ayahs) &&
    surah.ayahs.every(isQuranApiAyah)
  );
}

function isQuranApiTafsir(value: unknown): value is QuranApiTafsir {
  return (
    isRecord(value) &&
    isRecord(value.data) &&
    Array.isArray(value.data.ayahs) &&
    value.data.ayahs.every((ayah) => isRecord(ayah) && typeof ayah.text === "string")
  );
}

function isQuranComTafsirResponse(value: unknown): value is QuranComTafsirResponse {
  return (
    isRecord(value) &&
    isRecord(value.tafsir) &&
    typeof value.tafsir.text === "string" &&
    typeof value.tafsir.resource_name === "string" &&
    isRecord(value.tafsir.verses)
  );
}

function readStoredJson(key: string): unknown {
  try {
    const stored = localStorage.getItem(key);
    return stored ? JSON.parse(stored) as unknown : null;
  } catch {
    return null;
  }
}

function isLanguage(value: unknown): value is Language {
  return value === "ar" || value === "en";
}

function isReadingMode(value: unknown): value is ReadingMode {
  return value === "vertical" || value === "horizontal";
}

const ENGLISH_TAFSIR_ID = 169;

const copy = {
  ar: {
    previous: "السابق",
    next: "التالي",
    verses: "آيات",
    translation: "الترجمة",
    tafsir: "التفسير",
    loading: "جارٍ تحميل السورة…",
    notFound: "تعذّر تحميل هذه السورة. جرّب أخرى.",
    unavailable: "السورة غير متاحة حاليًا.",
    language: "AR / EN",
    darkMode: "🌙 / ☀️",
    makki: "مكية",
    madani: "مدنية",
    close: "إغلاق",
    page: "صفحة",
    of: "من",
    screen: "شاشة",
    readingMode: "طريقة عرض الصفحات",
    verticalMode: "تمرير عمودي",
    horizontalMode: "تمرير أفقي",
    mushafPage: "صفحة المصحف",
    bookmarkAyah: "ضع علامة عند هذه الآية",
    removeBookmark: "إزالة العلامة المرجعية",
    savedBookmark: "تم حفظ موضعك عند الآية",
    bookmarkSaveError: "تعذّر حفظ العلامة المرجعية على هذا الجهاز.",
    reciter: "القارئ",
    searchReciters: "ابحث عن القارئ",
    noReciterMatches: "لا توجد قراءات مطابقة.",
    loadingReciters: "جارٍ تحميل قراء السور الكاملة المتاحين...",
    reciterCatalogError: "تعذّر تحميل قائمة القراء الكاملة. يظل القارئ الافتراضي والقراء الإضافيون متاحين.",
    loadingRecitation: "جارٍ تجهيز التلاوة...",
    recitationError: "تعذّر تحميل تسجيل السورة لهذا القارئ.",
    recitationUnavailable: "لا يتوفر تسجيل لهذه السورة بصوت القارئ المحدد.",
    selectedRecordingsNotice: "تسجيلات السيد سعيد مختارة، وقد تكون مقتطفات أو تتضمن آيات من سور أخرى. لا يبدأ الانتقال التلقائي للسورة التالية.",
    retryRecitation: "إعادة المحاولة من موضع التوقف",
    recoveringRecitation: "انقطع الاتصال، جارٍ استئناف التلاوة...",
    playAyah: "استمع إلى الآية",
    loadingAyahAudio: "جارٍ تجهيز تلاوات الآيات للقارئ المحدد...",
    ayahAudioUnavailable: "لا يتوفر تسجيل منفصل للآية مع القارئ المحدد.",
    nextSurahAutoplayError: "تعذّر بدء تلاوة السورة التالية تلقائيًا. اضغط تشغيل للمتابعة.",
    loadingTafsir: "جارٍ تحميل التفسير الإنجليزي…",
    tafsirLoadError: "تعذّر تحميل التفسير. حاول مرة أخرى.",
  },
  en: {
    previous: "Previous",
    next: "Next",
    verses: "verses",
    translation: "Translation",
    tafsir: "Tafsir",
    loading: "Loading surah…",
    notFound: "This surah could not be loaded. Please try another one.",
    unavailable: "Surah not available.",
    language: "EN / AR",
    darkMode: "☀️ / 🌙",
    makki: "Meccan",
    madani: "Medinan",
    close: "Close",
    page: "Page",
    of: "of",
    screen: "Screen",
    readingMode: "Page layout",
    verticalMode: "Vertical scroll",
    horizontalMode: "Horizontal pages",
    mushafPage: "Mushaf page",
    bookmarkAyah: "Bookmark this verse",
    removeBookmark: "Remove verse bookmark",
    savedBookmark: "Bookmark saved at verse",
    bookmarkSaveError: "The bookmark could not be saved on this device.",
    reciter: "Reciter",
    searchReciters: "Search reciters",
    noReciterMatches: "No reciters match your search.",
    loadingReciters: "Loading available full-surah reciters…",
    reciterCatalogError: "The full reciter catalog could not be loaded. The default and additional reciters remain available.",
    loadingRecitation: "Preparing the recitation…",
    recitationError: "The full-surah recording could not be loaded for the selected reciter.",
    recitationUnavailable: "This surah is not available from the selected reciter.",
    selectedRecordingsNotice: "Syed Saeed's selected recordings may be excerpts or include verses from other surahs. Automatic next-surah playback is disabled.",
    retryRecitation: "Retry from where playback stopped",
    recoveringRecitation: "Connection interrupted. Resuming the recitation…",
    playAyah: "Play ayah",
    loadingAyahAudio: "Preparing ayah recitations for the selected reciter…",
    ayahAudioUnavailable: "Individual-ayah audio is unavailable for the selected reciter.",
    nextSurahAutoplayError: "The next surah could not start automatically. Press Play to continue.",
    loadingTafsir: "Loading tafsir…",
    tafsirLoadError: "The tafsir could not be loaded. Please try again.",
  },
};



export default function SurahPage() {
  const params = useParams();
  const routeSurahNumber = Number(params?.number ?? 1);
  const [localSurahRoute, setLocalSurahRoute] = useState<LocalSurahRoute | null>(null);
  const surahNumber =
    localSurahRoute?.routeNumber === routeSurahNumber
      ? localSurahRoute.surahNumber
      : routeSurahNumber;

  const [language, setLanguage] = useAppSetting("language");
  const [darkMode, setDarkMode] = useAppSetting("darkMode");
  const [surahDisplayLanguage, setSurahDisplayLanguage] = useAppSetting("surahLanguage");
  const [readerTextSize, setReaderTextSize] = useAppSetting("readerTextSize");
  const [readerHighContrast, setReaderHighContrast] = useAppSetting("readerHighContrast");
  const [readerFocus, setReaderFocus] = useAppSetting("readerFocus");
  const [readingMode, setReadingMode] = useState<ReadingMode>("vertical");
  const [selectedReciterId, setSelectedReciterId] = useState(defaultQuranReciter.identifier);
  const [reciters, setReciters] = useState<QuranReciter[]>([]);
  const [isReciterCatalogLoading, setIsReciterCatalogLoading] = useState(true);
  const [reciterCatalogError, setReciterCatalogError] = useState(false);
  const [reciterSearch, setReciterSearch] = useState("");
  const [recitationSource, setRecitationSource] = useState("");
  const [recitationSourceSurahNumber, setRecitationSourceSurahNumber] = useState<number | null>(null);
  const [ayahAudioLoadState, setAyahAudioLoadState] = useState<AyahAudioLoadState | null>(null);
  const [ayahPlaybackErrorKey, setAyahPlaybackErrorKey] = useState<string | null>(null);
  const [activeAyah, setActiveAyah] = useState<number | null>(null);
  const [isRecitationLoading, setIsRecitationLoading] = useState(false);
  const [recitationError, setRecitationError] = useState(false);
  const [recitationUnavailable, setRecitationUnavailable] = useState(false);
  const [isRecitationRecovering, setIsRecitationRecovering] = useState(false);
  const [nextSurahAutoplayError, setNextSurahAutoplayError] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [repeatMode, setRepeatMode] = useState<"off" | "once" | "three" | "continuous">("off");
  const [remainingRepeats, setRemainingRepeats] = useState(0);
  const [surah, setSurah] = useState<SurahDetail | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);
  const [currentHorizontalSlideIndex, setCurrentHorizontalSlideIndex] = useState(0);
  const [horizontalLayout, setHorizontalLayout] = useState<{
    surah: SurahDetail;
    language: Language;
    pages: ReaderPage[];
  } | null>(null);
  const [horizontalWidth, setHorizontalWidth] = useState(0);
  const [paginationError, setPaginationError] = useState(false);
  const [ayahBookmarks, setAyahBookmarks] = useState<AyahBookmark[]>([]);
  const [bookmarkError, setBookmarkError] = useState(false);
  const [progressReadySurahNumber, setProgressReadySurahNumber] = useState<number | null>(null);
  const [selectedTafsir, setSelectedTafsir] = useState<SelectedTafsir | null>(null);
  const [selectedWord, setSelectedWord] = useState<SelectedWord | null>(null);
  const [wordMeaningsByVerse, setWordMeaningsByVerse] = useState<
    Record<string, QuranpediaWordMeaning[]>
  >({});
  const [mounted, setMounted] = useState(false);
  const surahAudioRef = useRef<HTMLAudioElement | null>(null);
  const isAyahPlaybackRef = useRef(false);
  const ayahPlaybackNumberRef = useRef<number | null>(null);
  const ayahPlaybackRequestIdRef = useRef(0);
  const ayahRestoreSourceRef = useRef<string | null>(null);
  const pendingNextSurahAutoplayRef = useRef<PendingNextSurahAutoplay | null>(null);
  const preparedNextRecitationRef = useRef<PreparedNextRecitation | null>(null);
  const startedNextRecitationRef = useRef<PreparedNextRecitation | null>(null);
  const recitationSourceSurahRef = useRef<number | null>(null);
  const recitationSourceReciterRef = useRef<string | null>(null);
  const lastSavedAudioSecondRef = useRef(-1);
  const lastAudioPositionRef = useRef(0);
  const audioPlayIntentRef = useRef(false);
  const audioRecoveryTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const audioRecoveryGenerationRef = useRef(0);
  const audioRecoveryAttemptsRef = useRef(0);
  const audioRecoveryPositionRef = useRef<number | null>(null);
  const audioRecoveringRef = useRef(false);
  const pagesContainerRef = useRef<HTMLDivElement | null>(null);
  const horizontalMeasureRef = useRef<HTMLDivElement | null>(null);
  const horizontalScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const modeSwitchPageRef = useRef<number | null>(null);
  const englishTafsirCacheRef = useRef(new Map<string, {source: string; text: string}>());
  const tafsirRequestIdRef = useRef(0);
  const wordDialogRef = useRef<HTMLDialogElement | null>(null);
  const wordRequestRef = useRef<AbortController | null>(null);
  const wordMeaningsCacheRef = useRef(
    new Map<string, QuranpediaWordMeaning[]>(),
  );
  const readingProgressKey = "quran-reading-progress";
  const lastReadKey = "quran-last-read";
  const reciter =
    reciters.find((item) => item.identifier === selectedReciterId) ?? defaultQuranReciter;
  const audioPositionKey = `quran-audio-position:${surahNumber}:${reciter.identifier}`;
  const ayahAudioStateKey = `${surahNumber}:${reciter.identifier}`;
  const ayahAudioEditionIdentifier = getAyahAudioEditionIdentifier(reciter.identifier);
  const currentAyahAudioLoadState =
    ayahAudioLoadState?.key === ayahAudioStateKey ? ayahAudioLoadState : null;
  const ayahAudioUrls = currentAyahAudioLoadState?.audioUrls ?? null;
  const isAyahAudioLoading = Boolean(
    surah?.number === surahNumber &&
      ayahAudioEditionIdentifier &&
      !currentAyahAudioLoadState,
  );
  const ayahAudioError =
    ayahPlaybackErrorKey === ayahAudioStateKey ||
    Boolean(
      surah?.number === surahNumber &&
        (!ayahAudioEditionIdentifier || currentAyahAudioLoadState?.error),
    );

  const VERSES_PER_PAGE = 12;

  const cancelAudioRecovery = useCallback(() => {
    audioRecoveryGenerationRef.current += 1;
    if (audioRecoveryTimerRef.current !== null) {
      clearTimeout(audioRecoveryTimerRef.current);
      audioRecoveryTimerRef.current = null;
    }
    audioRecoveringRef.current = false;
  }, []);

  useEffect(() => {
    return () => {
      cancelAudioRecovery();
      audioPlayIntentRef.current = false;
      audioRecoveryAttemptsRef.current = 0;
      audioRecoveryPositionRef.current = null;
      lastAudioPositionRef.current = 0;
    };
  }, [cancelAudioRecovery, reciter.identifier, surahNumber]);

  useEffect(() => {
    const handlePopState = () => {
      const match = /^\/surah\/(\d+)$/.exec(window.location.pathname);
      const nextSurahNumber = Number(match?.[1]);
      if (Number.isInteger(nextSurahNumber) && nextSurahNumber >= 1 && nextSurahNumber <= 114) {
        setLocalSurahRoute({
          routeNumber: routeSurahNumber,
          surahNumber: nextSurahNumber,
        });
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [routeSurahNumber]);

  useEffect(() => {
    if (isAyahPlaybackRef.current) {
      surahAudioRef.current?.pause();
      ayahPlaybackRequestIdRef.current += 1;
      isAyahPlaybackRef.current = false;
      ayahRestoreSourceRef.current = null;
    }
    const pending =
      pendingNextSurahAutoplayRef.current ?? readPendingNextSurahAutoplay();
    if (pending && pending.surahNumber !== surahNumber) {
      pendingNextSurahAutoplayRef.current = null;
      clearPendingNextSurahAutoplay();
    }
    const autoplayError = readPendingNextSurahAutoplay(NEXT_SURAH_AUTOPLAY_ERROR_KEY);
    if (autoplayError && autoplayError.surahNumber !== surahNumber) {
      clearPendingNextSurahAutoplay(NEXT_SURAH_AUTOPLAY_ERROR_KEY);
    }
    if (preparedNextRecitationRef.current?.surahNumber !== surahNumber) {
      preparedNextRecitationRef.current = null;
    }
    if (startedNextRecitationRef.current?.surahNumber !== surahNumber) {
      startedNextRecitationRef.current = null;
    }
  }, [surahNumber]);

  const wordDialogOpen = selectedWord !== null;
  useEffect(() => {
    const dialog = wordDialogRef.current;
    if (wordDialogOpen && dialog && !dialog.open) dialog.showModal();
  }, [wordDialogOpen]);

  useEffect(() => () => wordRequestRef.current?.abort(), []);

  const getReadingProgress = () => {
    const savedProgress = readStoredJson(readingProgressKey);
    const progress: Record<number, number> = {};
    if (isRecord(savedProgress)) {
      for (const [surahNumber, page] of Object.entries(savedProgress)) {
        const number = Number(surahNumber);
        if (
          Number.isInteger(number) &&
          number >= 1 &&
          number <= 114 &&
          Number.isInteger(page) &&
          Number(page) >= 0
        ) {
          progress[number] = Number(page);
        }
      }
    }
    return progress;
  };

  const getRevelationTypeLabel = (type: string): string => {
    const lowerType = type.toLowerCase();
    if (lowerType.includes("makki") || lowerType.includes("meccan")) return currentText.makki;
    if (lowerType.includes("madani") || lowerType.includes("medinan")) return currentText.madani;
    return type;
  };

  useEffect(() => {
    const savedFavorites = readStoredJson("quran-favorites");
    const savedDarkMode = readStoredJson("quran-dark-mode");
    const savedLanguage = readStoredJson("quran-language");
    const savedSurahDisplayLanguage = readStoredJson("quran-surah-display-language");
    const savedReadingMode = readStoredJson("quran-reading-mode");
    const savedReciter = readStoredJson("quran-reciter");
    const savedAudioSpeed = readStoredJson("quran-audio-speed");
    let bookmarks: AyahBookmark[] = [];
    try {
      bookmarks = readAyahBookmarks();
    } catch (bookmarkError) {
      console.error("Could not read saved Quran verse bookmarks.", bookmarkError);
    }

    startTransition(() => {
      if (
        Array.isArray(savedFavorites) &&
        savedFavorites.every((number) => Number.isInteger(number) && number > 0 && number <= 114)
      ) {
        setFavorites(savedFavorites);
      }
      if (typeof savedDarkMode === "boolean") setDarkMode(savedDarkMode);
      if (isLanguage(savedLanguage)) setLanguage(savedLanguage);
      if (isLanguage(savedSurahDisplayLanguage)) {
        setSurahDisplayLanguage(savedSurahDisplayLanguage);
      }
      if (isReadingMode(savedReadingMode)) setReadingMode(savedReadingMode);
      if (
        typeof savedReciter === "string" &&
        (/^ar\.[A-Za-z0-9._-]+$/.test(savedReciter) || /^qf:\d+$/.test(savedReciter) || isMp3QuranReciter(savedReciter) || savedReciter === syedSaeedReciter.identifier || savedReciter === haniAlAliReciter.identifier)
      ) {
        setSelectedReciterId(savedReciter);
      }
      if (
        typeof savedAudioSpeed === "number" &&
        [0.75, 1, 1.25, 1.5, 2].includes(savedAudioSpeed)
      ) {
        setPlaybackRate(savedAudioSpeed);
      }
      setAyahBookmarks(bookmarks);
      setMounted(true);
    });
  }, []);

  useEffect(() => {
    if (!mounted) return;
    try {
      localStorage.setItem("quran-audio-speed", JSON.stringify(playbackRate));
      if (surahAudioRef.current) surahAudioRef.current.playbackRate = playbackRate;
    } catch (error) {
      console.error("Could not save the selected Quran audio speed.", error);
    }
  }, [mounted, playbackRate]);

  useEffect(() => {
    const audio = surahAudioRef.current;
    if (
      !audio ||
      isAyahPlaybackRef.current ||
      !recitationSource ||
      recitationSourceSurahNumber !== surahNumber ||
      recitationSourceReciterRef.current !== reciter.identifier
    ) {
      return;
    }
    lastSavedAudioSecondRef.current = -1;

    const restorePosition = () => {
      try {
        const savedPosition = Number(localStorage.getItem(audioPositionKey));
        if (
          Number.isFinite(savedPosition) &&
          savedPosition > 0 &&
          Number.isFinite(audio.duration) &&
          savedPosition < audio.duration
        ) {
          audio.currentTime = savedPosition;
        }
      } catch (error) {
        console.error("Could not restore the Quran audio position.", error);
      }
    };

    if (audio.readyState >= 1) restorePosition();
    else audio.addEventListener("loadedmetadata", restorePosition, { once: true });

    return () => audio.removeEventListener("loadedmetadata", restorePosition);
  }, [audioPositionKey, recitationSource, recitationSourceSurahNumber, reciter.identifier, surahNumber]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadReciterCatalog() {
      try {
        let availableReciters: QuranReciter[] | null = null;
        try {
          const statusResponse = await fetch("/api/offline/status", {
            signal: controller.signal,
            cache: "no-store",
          });
          if (statusResponse.ok) {
            const status: unknown = await statusResponse.json();
            if (isRecord(status) && status.configured === true) {
              const catalogResponse = await fetch("/api/offline/catalog", {
                signal: controller.signal,
                cache: "no-store",
              });
              if (!catalogResponse.ok) {
                throw new Error(`Quran Foundation reciter catalog failed: ${catalogResponse.status}`);
              }
              const catalog: unknown = await catalogResponse.json();
              availableReciters = parseQuranReciters(catalog);
              if (
                isRecord(catalog) &&
                isRecord(catalog.reciters) &&
                Array.isArray(catalog.reciters.reciters)
              ) {
                await setOfflineValue(
                  "offline-reciter-catalog",
                  catalog.reciters.reciters,
                );
              }
            }
          }
        } catch (quranFoundationError) {
          if (controller.signal.aborted) return;
          console.error("Could not load Quran Foundation reciters; using the existing catalog.", quranFoundationError);
        }

        if (!availableReciters && !navigator.onLine) {
          const savedReciters = await getOfflineValue<unknown[]>(
            "offline-reciter-catalog",
          );
          if (Array.isArray(savedReciters)) {
            availableReciters = savedReciters.flatMap((item) => {
              if (
                !isRecord(item) ||
                !Number.isInteger(item.id) ||
                typeof item.name !== "string"
              ) {
                return [];
              }
              const englishName =
                isRecord(item.translated_name) &&
                typeof item.translated_name.name === "string"
                  ? item.translated_name.name
                  : item.name;
              return [{
                identifier: `qf:${Number(item.id)}`,
                name: item.name,
                englishName,
                type: "surahbysurah" as const,
              }];
            });
            if (availableReciters.length === 0) availableReciters = null;
          }
        }

        if (!availableReciters) {
          const response = await fetch(
            "https://api.alquran.cloud/v1/edition?format=audio&language=ar",
            { signal: controller.signal },
          );
          if (!response.ok) throw new Error(`Reciter catalog request failed: ${response.status}`);
          availableReciters = parseQuranReciters(await response.json());
        }

        availableReciters = [...availableReciters, ...mp3QuranReciters, syedSaeedReciter, haniAlAliReciter].sort((left, right) =>
          left.englishName.localeCompare(right.englishName),
        );
        setReciters(availableReciters);
        setSelectedReciterId((current) => {
          if (availableReciters.some((item) => item.identifier === current)) {
            return current;
          }
          return (
            availableReciters.find((item) =>
              item.englishName.toLocaleLowerCase().includes("alafasy"),
            )?.identifier ??
            (availableReciters.some(
              (item) => item.identifier === defaultQuranReciter.identifier,
            )
              ? defaultQuranReciter.identifier
              : availableReciters[0].identifier)
          );
        });
        setReciterCatalogError(false);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Unable to load Quran reciters:", error);
        const fallbackReciters: QuranReciter[] = [defaultQuranReciter, ...mp3QuranReciters, syedSaeedReciter, haniAlAliReciter];
        setReciters(fallbackReciters);
        setSelectedReciterId((current) =>
          fallbackReciters.some((item) => item.identifier === current)
            ? current
            : defaultQuranReciter.identifier,
        );
        setReciterCatalogError(true);
      } finally {
        if (!controller.signal.aborted) setIsReciterCatalogLoading(false);
      }
    }

    void loadReciterCatalog();
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const currentSurah = surah;
    if (!currentSurah || currentSurah.number !== surahNumber) return;
    const controller = new AbortController();
    const editionIdentifier = getAyahAudioEditionIdentifier(reciter.identifier);
    const everyAyahFolder = everyAyahFoldersByReciter[reciter.identifier];
    if (editionIdentifier === null && !everyAyahFolder) {
      return () => controller.abort();
    }
    const expectedAyahCount = currentSurah.numberOfAyahs;
    const requestedSurahNumber = surahNumber;
    const requestedReciterIdentifier = reciter.identifier;
    const requestedStateKey = ayahAudioStateKey;

    async function loadFromQuranCloud(
      selectedEditionIdentifier: string,
    ): Promise<Record<number, string>> {
      const response = await fetch(
        `https://api.alquran.cloud/v1/surah/${requestedSurahNumber}/${encodeURIComponent(selectedEditionIdentifier)}`,
        { signal: controller.signal },
      );
      if (!response.ok) {
        throw new Error(`Ayah audio request failed: ${response.status}`);
      }
      return parseQuranAyahAudioUrls(
        await response.json(),
        requestedSurahNumber,
        selectedEditionIdentifier,
        expectedAyahCount,
      );
    }

    async function loadAyahAudio() {
      try {
        let providerError: unknown;
        let providerFailed = false;
        let audioUrls: Record<number, string> | null = null;
        if (editionIdentifier) {
          try {
            audioUrls = await loadFromQuranCloud(editionIdentifier);
          } catch (error) {
            if (controller.signal.aborted) return;
            providerError = error;
            providerFailed = true;
          }
        }
        if (controller.signal.aborted) return;
        if (!audioUrls && everyAyahFolder) {
          if (providerFailed) {
            console.warn(
              `Quran Cloud has no matching ayah audio for ${requestedReciterIdentifier}; using the same reciter's EveryAyah files.`,
              providerError,
            );
          }
          audioUrls = getEveryAyahAudioUrls(
            everyAyahFolder,
            requestedSurahNumber,
            expectedAyahCount,
          );
        }
        if (!audioUrls) {
          if (providerFailed) throw providerError;
          throw new Error("No individual-ayah audio source is available for this reciter.");
        }
        setAyahAudioLoadState({ key: requestedStateKey, audioUrls, error: false });
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error(
          `Could not load ayah audio for ${requestedSurahNumber} with ${requestedReciterIdentifier}.`,
          error,
        );
        setAyahAudioLoadState({
          key: requestedStateKey,
          audioUrls: null,
          error: true,
        });
      }
    }

    void loadAyahAudio();
    return () => controller.abort();
  }, [ayahAudioStateKey, reciter.identifier, surah, surahNumber]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem("quran-language", JSON.stringify(language));
  }, [language, mounted]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem("quran-surah-display-language", JSON.stringify(surahDisplayLanguage));
  }, [mounted, surahDisplayLanguage]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem("quran-reading-mode", JSON.stringify(readingMode));
  }, [mounted, readingMode]);

  useEffect(() => {
    if (!mounted) return;
    localStorage.setItem("quran-dark-mode", JSON.stringify(darkMode));
  }, [darkMode, mounted]);

  useEffect(() => {
    if (!mounted || isReciterCatalogLoading || (reciterCatalogError && !isMp3QuranReciter(selectedReciterId))) return;
    localStorage.setItem("quran-reciter", JSON.stringify(selectedReciterId));
  }, [isReciterCatalogLoading, mounted, reciterCatalogError, selectedReciterId]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadSurah() {
      setProgressReadySurahNumber(null);
      setIsLoading(true);
      setError(false);
      try {
        const [arabicResp, englishResp, tafsirResp] = await Promise.all([
          fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/ar.alafasy`, { signal: controller.signal }),
          fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/en.asad`, { signal: controller.signal }),
          fetch(`https://api.alquran.cloud/v1/surah/${surahNumber}/ar.muyassar`, { signal: controller.signal }),
        ]);

        if (!arabicResp.ok || !englishResp.ok) throw new Error("Not found");

        const [arabicResult, englishResult, tafsirResult]: [unknown, unknown, unknown] =
          await Promise.all([
            arabicResp.json(),
            englishResp.json(),
            tafsirResp.ok ? tafsirResp.json() : Promise.resolve(null),
          ]);
        if (!isQuranApiEdition(arabicResult) || !isQuranApiEdition(englishResult)) {
          throw new Error("The Quran data had an unexpected format.");
        }
        const arabic = arabicResult.data;
        const english = englishResult.data;
        const tafsir = isQuranApiTafsir(tafsirResult) ? tafsirResult.data : null;
        if (arabic.number !== surahNumber || english.ayahs.length !== arabic.ayahs.length) {
          throw new Error("The Quran editions do not match.");
        }

        const firstAyahText = arabic.ayahs[0]?.text ?? "";
        const hasStandaloneBismillahAyah =
          surahNumber === 1 &&
          arabic.ayahs[0]?.numberInSurah === 1 &&
          isStandaloneBismillahAyah(firstAyahText);
        const ayahs = arabic.ayahs.flatMap((ayah, index) => {
          const text = hasStandaloneBismillahAyah && ayah.numberInSurah === 1
            ? ayah.text
            : stripBismillahPrefix(ayah.text);

          return [{
            numberInSurah: ayah.numberInSurah,
            displayNumber: ayah.numberInSurah,
            text,
            translationText: english.ayahs[index].text,
            tafsirText: tafsir?.ayahs[index]?.text,
            pageNumber: ayah.page ?? Math.floor(index / VERSES_PER_PAGE) + 1,
          }];
        });

        setSurah({
          number: surahNumber,
          name: arabic.name,
          englishName: arabic.englishName,
          englishNameTranslation: arabic.englishNameTranslation,
          numberOfAyahs: ayahs.length,
          revelationType: arabic.revelationType,
          ayahs,
        });
        setCurrentPage(0);
      } catch (loadError) {
        if (controller.signal.aborted) return;
        console.error("Could not load the online Surah data.", loadError);
        try {
          const [translationId, arabicTafsirId] = await Promise.all([
            getOfflineValue<string | number>("offline-translation-id"),
            getOfflineValue<number>("offline-arabic-tafsir-id"),
          ]);
          const offlineQuran = await getOfflineQuran(
            translationId ?? "en.asad",
            arabicTafsirId ?? undefined,
          );
          const offlineSurah = offlineQuran?.find(
            (item) => item.number === surahNumber,
          );
          if (!offlineSurah || controller.signal.aborted) {
            setError(true);
            return;
          }

          setSurah({
            number: offlineSurah.number,
            name: offlineSurah.name,
            englishName: offlineSurah.englishName,
            englishNameTranslation: offlineSurah.englishNameTranslation,
            numberOfAyahs: offlineSurah.numberOfAyahs,
            revelationType: offlineSurah.revelationType,
            ayahs: offlineSurah.ayahs.map((ayah) => ({
              numberInSurah: ayah.numberInSurah,
              displayNumber: ayah.numberInSurah,
              text: ayah.text,
              translationText: ayah.translationText,
              tafsirText: ayah.tafsirText,
              pageNumber: ayah.pageNumber,
            })),
          });
          setCurrentPage(0);
        } catch (offlineError) {
          if (controller.signal.aborted) return;
          console.error("Could not load the offline Surah data.", offlineError);
          setError(true);
        }
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }
    void loadSurah();
    return () => controller.abort();
  }, [surahNumber]);

  useEffect(() => {
    if (!surah || surah.number !== surahNumber) return;
    if (
      recitationSourceSurahRef.current === surahNumber &&
      recitationSourceReciterRef.current === reciter.identifier
    ) {
      return;
    }
    const startedNextRecitation = startedNextRecitationRef.current;
    if (
      startedNextRecitation?.surahNumber === surahNumber &&
      startedNextRecitation.reciterIdentifier === reciter.identifier
    ) {
      return;
    }

    const controller = new AbortController();
    surahAudioRef.current?.pause();
    if (surahAudioRef.current) surahAudioRef.current.currentTime = 0;

    async function loadRecitation() {
      setRecitationSource("");
      setRecitationSourceSurahNumber(null);
      recitationSourceSurahRef.current = null;
      recitationSourceReciterRef.current = null;
      setIsRecitationLoading(true);
      setRecitationError(false);
      setRecitationUnavailable(false);
      setIsRecitationRecovering(false);
      setNextSurahAutoplayError(false);
      if (reciter.identifier === haniAlAliReciter.identifier) {
        setIsRecitationLoading(false);
        return;
      }
      try {
        const audio = await getRecitationAudioUrl(
          reciter.identifier,
          surahNumber,
          controller.signal,
        );
        const autoplayError = readPendingNextSurahAutoplay(
          NEXT_SURAH_AUTOPLAY_ERROR_KEY,
        );
        if (
          autoplayError?.surahNumber === surahNumber &&
          autoplayError.reciterIdentifier === reciter.identifier
        ) {
          clearPendingNextSurahAutoplay(NEXT_SURAH_AUTOPLAY_ERROR_KEY);
          setNextSurahAutoplayError(true);
        }
        setRecitationSource(audio);
        setRecitationSourceSurahNumber(surahNumber);
        recitationSourceSurahRef.current = surahNumber;
        recitationSourceReciterRef.current = reciter.identifier;
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Unable to load Quran recitation:", error);
        setRecitationUnavailable(error instanceof RecitationUnavailableError);
        setRecitationError(true);
      } finally {
        if (!controller.signal.aborted) setIsRecitationLoading(false);
      }
    }

    void loadRecitation();
    return () => controller.abort();
  }, [reciter.identifier, surah, surahNumber]);

  useEffect(() => {
    if (isAyahPlaybackRef.current) return;
    preparedNextRecitationRef.current = null;
    if (
      !recitationSource ||
      recitationSourceSurahNumber !== surahNumber ||
      recitationSourceReciterRef.current !== reciter.identifier ||
      reciter.identifier === syedSaeedReciter.identifier ||
      surahNumber >= 114
    ) {
      return;
    }

    const controller = new AbortController();
    const nextSurahNumber = surahNumber + 1;
    void getRecitationAudioUrl(
      reciter.identifier,
      nextSurahNumber,
      controller.signal,
    )
      .then((audioUrl) => {
        if (controller.signal.aborted) return;
        preparedNextRecitationRef.current = {
          surahNumber: nextSurahNumber,
          reciterIdentifier: reciter.identifier,
          audioUrl,
        };
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        console.error("Could not prepare the next Quran recitation.", error);
      });

    return () => controller.abort();
  }, [
    recitationSource,
    recitationSourceSurahNumber,
    reciter.identifier,
    surahNumber,
  ]);

  useEffect(() => {
    if (
      isAyahPlaybackRef.current ||
      !recitationSource ||
      recitationSourceSurahNumber !== surahNumber ||
      recitationSourceReciterRef.current !== reciter.identifier
    ) {
      return;
    }

    const startedNextRecitation = startedNextRecitationRef.current;
    if (
      startedNextRecitation?.surahNumber === surahNumber &&
      startedNextRecitation.reciterIdentifier === reciter.identifier &&
      startedNextRecitation.audioUrl === recitationSource
    ) {
      pendingNextSurahAutoplayRef.current = null;
      startedNextRecitationRef.current = null;
      clearPendingNextSurahAutoplay();
      return;
    }

    const pending =
      pendingNextSurahAutoplayRef.current ?? readPendingNextSurahAutoplay();
    if (!pending) return;
    if (pending.surahNumber !== surahNumber) {
      pendingNextSurahAutoplayRef.current = null;
      clearPendingNextSurahAutoplay();
      return;
    }
    if (pending.reciterIdentifier !== reciter.identifier) return;

    pendingNextSurahAutoplayRef.current = null;
    clearPendingNextSurahAutoplay();
    setNextSurahAutoplayError(false);
    const audio = surahAudioRef.current;
    if (!audio) {
      setNextSurahAutoplayError(true);
      return;
    }

    void audio.play().catch((error: unknown) => {
      console.error("Could not automatically play the next Surah.", error);
      setNextSurahAutoplayError(true);
    });
  }, [
    recitationSource,
    recitationSourceSurahNumber,
    reciter.identifier,
    surahNumber,
  ]);

  const direction = language === "ar" ? "rtl" : "ltr";
  const currentText = copy[language];
  const haniAlAliRecording = reciter.identifier === haniAlAliReciter.identifier
    ? getHaniAlAliRecording(surahNumber)
    : null;
  const isFavorite = favorites.includes(surahNumber);
  const reciterOptions = useMemo(() => {
    const matchingReciters = reciters.filter((item) => reciterMatchesSearch(item, reciterSearch));
    const options = reciters.length > 0 ? matchingReciters : [defaultQuranReciter];

    if (!options.some((item) => item.identifier === reciter.identifier)) {
      options.unshift(reciter);
    }

    const displayNames = reciters.map((item) =>
      language === "ar" ? item.name : item.englishName,
    );
    return options.map((item) => {
      const name = language === "ar" ? item.name : item.englishName;
      const duplicateName = displayNames.filter((displayName) => displayName === name).length > 1;
      return {
        reciter: item,
        label: duplicateName ? `${name} (${item.identifier})` : name,
      };
    }).sort((left, right) => left.label.localeCompare(right.label, language));
  }, [language, reciter, reciterSearch, reciters]);

  const pagesData = useMemo(() => {
    if (!surah) return [];
    const pages: Ayah[][] = [];
    for (const ayah of surah.ayahs) {
      const currentPageVerses = pages[pages.length - 1];
      if (!currentPageVerses || currentPageVerses[0].pageNumber !== ayah.pageNumber) {
        pages.push([ayah]);
      } else {
        currentPageVerses.push(ayah);
      }
    }
    return pages;
  }, [surah]);

  useEffect(() => {
    const verses = pagesData[currentPage];
    if (isLoading || surahDisplayLanguage !== "ar" || !verses?.length) return;

    const pendingVerses = verses.filter(
      (ayah) =>
        !wordMeaningsCacheRef.current.has(
          `${surahNumber}:${ayah.numberInSurah}`,
        ),
    );
    if (!pendingVerses.length) return;

    const controller = new AbortController();
    let nextVerseIndex = 0;
    const workers = Array.from(
      { length: Math.min(3, pendingVerses.length) },
      async () => {
        while (!controller.signal.aborted) {
          const ayah = pendingVerses[nextVerseIndex];
          nextVerseIndex += 1;
          if (!ayah) return;

          const verseKey = `${surahNumber}:${ayah.numberInSurah}`;
          try {
            const meanings = await getCuratedWordMeanings(
              surahNumber,
              ayah.numberInSurah,
              controller.signal,
            );
            if (controller.signal.aborted) return;
            wordMeaningsCacheRef.current.set(verseKey, meanings);
            setWordMeaningsByVerse((current) =>
              Object.prototype.hasOwnProperty.call(current, verseKey)
                ? current
                : { ...current, [verseKey]: meanings },
            );
          } catch (error) {
            if (controller.signal.aborted) return;
            console.error(
              `Could not preload Quranpedia meanings for ${verseKey}.`,
              error,
            );
          }
        }
      },
    );
    void Promise.all(workers).catch((error: unknown) => {
      console.error("Could not preload Quranpedia word meanings.", error);
    });

    return () => controller.abort();
  }, [
    currentPage,
    isLoading,
    pagesData,
    surahDisplayLanguage,
    surahNumber,
  ]);
  const horizontalPages =
    horizontalLayout?.surah === surah && horizontalLayout.language === surahDisplayLanguage
      ? horizontalLayout.pages
      : EMPTY_READER_PAGES;

  useEffect(() => {
    const container = pagesContainerRef.current;
    if (readingMode !== "horizontal" || isLoading || !container) return;
    const updateWidth = () => setHorizontalWidth(container.clientWidth);
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(container);
    return () => observer.disconnect();
  }, [isLoading, readingMode, surah]);

  useEffect(() => {
    const flow = horizontalMeasureRef.current;
    if (readingMode !== "horizontal" || isLoading || !surah || !flow || !horizontalWidth) return;
    let active = true;
    let frame = 0;
    const measure = () => {
      if (!active || !flow.clientWidth) return;
      const width = flow.clientWidth;
      flow.style.columnWidth = `${width}px`;
      const bounds = flow.getBoundingClientRect();
      const gap = parseFloat(getComputedStyle(flow).columnGap);
      const stride = width + gap;
      const wordsByAyah = new Map<number, { index: number; column: number }[]>();
      let previousColumn = 0;
      flow.querySelectorAll<HTMLElement>("[data-word-index][data-ayah-number]").forEach((word) => {
        const rect = word.getBoundingClientRect();
        const midpoint = (rect.left + rect.right) / 2;
        const distance = surahDisplayLanguage === "ar"
          ? bounds.right - midpoint
          : midpoint - bounds.left;
        const ayahNumber = Number(word.dataset.ayahNumber);
        const entries = wordsByAyah.get(ayahNumber) ?? [];
        previousColumn = Math.max(previousColumn, Math.floor((distance + 0.5) / stride));
        entries.push({
          index: Number(word.dataset.wordIndex),
          column: previousColumn,
        });
        wordsByAyah.set(ayahNumber, entries);
      });

      const pageIndexes = new Map(pagesData.map((page, index) => [page[0].pageNumber, index]));
      const slides: ReaderPage[] = [];
      for (const ayah of surah.ayahs) {
        const text = surahDisplayLanguage === "ar" ? ayah.text : ayah.translationText;
        const words = text.match(/\S+\s*/g) ?? [];
        const entries = wordsByAyah.get(ayah.numberInSurah);
        if (!entries || entries.length !== words.length) {
          console.error("Could not paginate Quran verse", surah.number, ayah.numberInSurah);
          setPaginationError(true);
          setHorizontalLayout(null);
          return;
        }
        for (const { index, column } of entries) {
          const pageIndex = pageIndexes.get(ayah.pageNumber);
          if (pageIndex === undefined || !words[index]) {
            console.error("Invalid Quran pagination data", surah.number, ayah.numberInSurah);
            setPaginationError(true);
            setHorizontalLayout(null);
            return;
          }
          while (slides.length <= column) {
            slides.push({ pageIndex, pageNumber: ayah.pageNumber, partIndex: 0, partCount: 1, segments: [] });
          }
          const slide = slides[column];
          const last = slide.segments[slide.segments.length - 1];
          if (last?.ayah === ayah) {
            last.text += words[index];
            last.endsAyah = index === words.length - 1;
          } else {
            slide.segments.push({
              ayah,
              text: words[index],
              startWord: index,
              startsAyah: index === 0,
              endsAyah: index === words.length - 1,
            });
          }
        }
      }
      if (slides.some((slide) => slide.segments.length === 0)) {
        console.error("Quran pagination produced an empty screen.");
        setPaginationError(true);
        setHorizontalLayout(null);
        return;
      }
      const counts = new Map<number, number>();
      slides.forEach((slide) => counts.set(slide.pageIndex, (counts.get(slide.pageIndex) ?? 0) + 1));
      const seen = new Map<number, number>();
      slides.forEach((slide) => {
        slide.partIndex = seen.get(slide.pageIndex) ?? 0;
        slide.partCount = counts.get(slide.pageIndex) ?? 1;
        seen.set(slide.pageIndex, slide.partIndex + 1);
      });
      setPaginationError(false);
      setHorizontalLayout({ surah, language: surahDisplayLanguage, pages: slides });
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const observer = new ResizeObserver(schedule);
    observer.observe(flow);
    schedule();
    void document.fonts.ready.then(schedule);
    return () => {
      active = false;
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [horizontalWidth, isLoading, pagesData, readerTextSize, readingMode, surah, surahDisplayLanguage]);

  const verticalPages = useMemo<ReaderPage[]>(
    () =>
      pagesData.map((pageVerses, pageIndex) => ({
        pageIndex,
        pageNumber: pageVerses[0]?.pageNumber ?? pageIndex + 1,
        partIndex: 0,
        partCount: 1,
        segments: pageVerses.map((ayah) => ({
          ayah,
          text: surahDisplayLanguage === "ar" ? ayah.text : ayah.translationText,
          startWord: 0,
          startsAyah: true,
          endsAyah: true,
        })),
      })),
    [pagesData, surahDisplayLanguage],
  );

  const readerPages = readingMode === "horizontal" ? horizontalPages : verticalPages;
  const slideContainsPage = useCallback((slide: ReaderPage, pageIndex: number) =>
    slide.segments.some((segment) => segment.ayah.pageNumber === pagesData[pageIndex]?.[0]?.pageNumber),
  [pagesData]);
  const currentHorizontalPage =
    horizontalPages[currentHorizontalSlideIndex] ?? horizontalPages[0];
  const totalPages = pagesData.length;
  const totalHorizontalPages = horizontalPages.length;
  const hasReadingMarker = currentPage > 0;

  const navigateToHorizontalSlide = (slideIndex: number) => {
    const targetSlide = horizontalPages[slideIndex];
    if (!targetSlide) return;

    setCurrentHorizontalSlideIndex(slideIndex);
    setCurrentPage(targetSlide.pageIndex);
    pagesContainerRef.current
      ?.querySelector<HTMLElement>(`[data-slide-index="${slideIndex}"]`)
      ?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  };

  const getClosestHorizontalSlideIndex = (container: HTMLDivElement) => {
    const containerRect = container.getBoundingClientRect();
    const center = (containerRect.left + containerRect.right) / 2;
    let closestSlideIndex = -1;
    let closestDistance = Number.POSITIVE_INFINITY;

    container.querySelectorAll<HTMLElement>("[data-slide-index]").forEach((slide) => {
      const slideRect = slide.getBoundingClientRect();
      const slideCenter = (slideRect.left + slideRect.right) / 2;
      const distance = Math.abs(slideCenter - center);

      if (distance < closestDistance) {
        closestSlideIndex = Number(slide.dataset.slideIndex);
        closestDistance = distance;
      }
    });

    return closestSlideIndex;
  };

  const handleHorizontalScroll = (container: HTMLDivElement) => {
    if (horizontalScrollTimerRef.current !== null) {
      clearTimeout(horizontalScrollTimerRef.current);
    }

    horizontalScrollTimerRef.current = setTimeout(() => {
      horizontalScrollTimerRef.current = null;
      const closestSlideIndex = getClosestHorizontalSlideIndex(container);
      const closestSlide = horizontalPages[closestSlideIndex];
      if (closestSlide) {
        setCurrentHorizontalSlideIndex(closestSlideIndex);
        setCurrentPage(closestSlide.pageIndex);
      }
    }, 120);
  };

  const changeReadingMode = (mode: ReadingMode) => {
    if (mode === readingMode) return;
    if (horizontalScrollTimerRef.current !== null) {
      clearTimeout(horizontalScrollTimerRef.current);
      horizontalScrollTimerRef.current = null;
    }

    const container = pagesContainerRef.current;
    let targetPage = currentPage;
    if (readingMode === "horizontal" && container) {
      const closestSlideIndex = getClosestHorizontalSlideIndex(container);
      const closestSlide = horizontalPages[closestSlideIndex];
      if (closestSlide) {
        targetPage = closestSlide.pageIndex;
        setCurrentHorizontalSlideIndex(closestSlideIndex);
      }
      setCurrentPage(targetPage);
    } else if (mode === "horizontal") {
      const targetSlideIndex = horizontalPages.findIndex(
        (page) => slideContainsPage(page, targetPage),
      );
      if (targetSlideIndex >= 0) setCurrentHorizontalSlideIndex(targetSlideIndex);
    }

    setReadingMode(mode);
    modeSwitchPageRef.current = targetPage;
  };

  useEffect(() => {
    if (!surah || readingMode === "horizontal") return;

    const pagesContainer = pagesContainerRef.current;
    if (!pagesContainer) return;

    const pageElements = pagesContainer.querySelectorAll<HTMLElement>("[data-quran-page]");
    const observer = new IntersectionObserver(
      (entries) => {
        const visiblePage = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        const pageIndex = Number(visiblePage?.target.getAttribute("data-page-index"));

        if (Number.isInteger(pageIndex)) setCurrentPage(pageIndex);
      },
      { rootMargin: "-35% 0px -35% 0px" },
    );

    pageElements.forEach((page) => observer.observe(page));
    return () => observer.disconnect();
  }, [readingMode, surah]);

  useEffect(() => {
    if (
      readingMode !== "horizontal" ||
      totalPages === 0 ||
      progressReadySurahNumber !== surahNumber
    ) return;

    let targetSlideIndex = currentHorizontalSlideIndex;
    if (!horizontalPages[targetSlideIndex] || !slideContainsPage(horizontalPages[targetSlideIndex], currentPage)) {
      targetSlideIndex = horizontalPages.findIndex(
        (page) => slideContainsPage(page, currentPage),
      );
    }
    if (targetSlideIndex < 0) return;

    startTransition(() => setCurrentHorizontalSlideIndex(targetSlideIndex));
    pagesContainerRef.current
      ?.querySelector<HTMLElement>(`[data-slide-index="${targetSlideIndex}"]`)
      ?.scrollIntoView({ behavior: "auto", block: "nearest", inline: "center" });
  }, [
    currentHorizontalSlideIndex,
    currentPage,
    horizontalPages,
    progressReadySurahNumber,
    readingMode,
    slideContainsPage,
    surahNumber,
    totalPages,
  ]);

  useEffect(() => {
    const targetPage = modeSwitchPageRef.current;
    if (targetPage === null) return;

    const targetSlideIndex =
      readingMode === "horizontal"
        ? horizontalPages.findIndex((page) => slideContainsPage(page, targetPage))
        : -1;
    const targetElement =
      readingMode === "horizontal" && targetSlideIndex >= 0
        ? pagesContainerRef.current?.querySelector<HTMLElement>(
            `[data-slide-index="${targetSlideIndex}"]`,
          )
        : pagesContainerRef.current?.querySelector<HTMLElement>(
            `[data-page-index="${targetPage}"]`,
          );
    if (targetSlideIndex >= 0) {
      startTransition(() => setCurrentHorizontalSlideIndex(targetSlideIndex));
    }
    targetElement?.scrollIntoView({
        behavior: "instant",
        block: readingMode === "vertical" ? "start" : "nearest",
        inline: "center",
      });
    modeSwitchPageRef.current = null;
  }, [horizontalPages, readingMode, slideContainsPage]);

  useEffect(() => {
    if (!surah || surah.number !== surahNumber || !mounted || totalPages === 0) return;
    if (progressReadySurahNumber === surahNumber) return;

    const savedAyahBookmark = ayahBookmarks.find(
      (bookmark) => bookmark.surahNumber === surahNumber,
    );
    if (savedAyahBookmark) {
      const bookmarkPage = pagesData.findIndex((page) =>
        page.some((ayah) => ayah.numberInSurah === savedAyahBookmark.ayahNumber),
      );
      if (bookmarkPage >= 0) {
        const bookmarkSlideIndex = horizontalPages.findIndex(
          (page) =>
            page.segments.some(
              (segment) => segment.ayah.numberInSurah === savedAyahBookmark.ayahNumber,
            ),
        );
        startTransition(() => {
          setCurrentPage(bookmarkPage);
          if (readingMode === "horizontal" && bookmarkSlideIndex >= 0) {
            setCurrentHorizontalSlideIndex(bookmarkSlideIndex);
          }
          setProgressReadySurahNumber(surahNumber);
        });
        window.requestAnimationFrame(() => {
          document.getElementById(`quran-ayah-${savedAyahBookmark.ayahNumber}`)?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
        return;
      }
    }

    const progress = getReadingProgress();
    const savedPage = Number(progress[surahNumber] ?? 0);

    if (Number.isFinite(savedPage) && savedPage >= 0 && savedPage < totalPages) {
      startTransition(() => setCurrentPage(savedPage));
      if (savedPage > 0) {
        window.requestAnimationFrame(() => {
          document.getElementById(`quran-page-${savedPage}`)?.scrollIntoView({
            behavior: "smooth",
            block: "start",
          });
        });
      }
    }
    startTransition(() => setProgressReadySurahNumber(surahNumber));
  }, [
    ayahBookmarks,
    horizontalPages,
    mounted,
    pagesData,
    progressReadySurahNumber,
    readingMode,
    surah,
    surahNumber,
    totalPages,
  ]);

  useEffect(() => {
    if (!surah || surah.number !== surahNumber || !mounted || progressReadySurahNumber !== surahNumber) return;

    const progress = getReadingProgress();
    progress[surahNumber] = currentPage;
    localStorage.setItem(readingProgressKey, JSON.stringify(progress));
    localStorage.setItem(lastReadKey, JSON.stringify({
      surahNumber,
      page: currentPage,
      mushafPage: pagesData[currentPage]?.[0]?.pageNumber ?? currentPage + 1,
      updatedAt: Date.now(),
    }));
    try {
      const visiblePages = readingMode === "horizontal" && currentHorizontalPage
        ? new Set(currentHorizontalPage.segments.map((segment) => segment.ayah.pageNumber))
        : new Set([pagesData[currentPage]?.[0]?.pageNumber ?? currentPage + 1]);
      visiblePages.forEach((pageNumber) => recordDailyReadingPage(pageNumber));
    } catch (readingPlanError) {
      console.error("Could not update the daily Quran reading plan.", readingPlanError);
    }
  }, [currentHorizontalPage, currentPage, mounted, pagesData, progressReadySurahNumber, readingMode, surah, surahNumber]);

  const toggleAyahBookmark = (ayah: Ayah) => {
    const isCurrentBookmark = ayahBookmarks.some(
      (bookmark) =>
        bookmark.surahNumber === surahNumber &&
        bookmark.ayahNumber === ayah.numberInSurah,
    );

    if (isCurrentBookmark) {
      const next = ayahBookmarks.filter(
        (bookmark) =>
          bookmark.surahNumber !== surahNumber ||
          bookmark.ayahNumber !== ayah.numberInSurah,
      );
      try {
        writeAyahBookmarks(next);
        setAyahBookmarks(next);
        setBookmarkError(false);
      } catch (bookmarkError) {
        console.error("Could not remove the Quran verse bookmark.", bookmarkError);
        setBookmarkError(true);
      }
      return;
    }

    const bookmark: AyahBookmark = {
      id: `${surahNumber}:${ayah.numberInSurah}`,
      surahNumber,
      ayahNumber: ayah.numberInSurah,
      surahName: surah?.name ?? "",
      englishName: surah?.englishName ?? "",
      pageNumber: ayah.pageNumber,
      collection: "Saved verses",
      note: "",
      savedAt: 0,
    };
    const next = [bookmark, ...ayahBookmarks];
    try {
      writeAyahBookmarks(next);
      setAyahBookmarks(next);
      setBookmarkError(false);
    } catch (bookmarkError) {
      console.error("Could not save the Quran verse bookmark.", bookmarkError);
      setBookmarkError(true);
    }
  };

  const saveAudioPosition = (audio: HTMLAudioElement, force = false) => {
    const elapsedSecond = Math.floor(audio.currentTime);
    if (
      (!force && elapsedSecond - lastSavedAudioSecondRef.current < 5) ||
      elapsedSecond === lastSavedAudioSecondRef.current
    ) {
      return;
    }
    lastSavedAudioSecondRef.current = elapsedSecond;
    try {
      if (elapsedSecond > 0) {
        localStorage.setItem(audioPositionKey, String(elapsedSecond));
      } else {
        localStorage.removeItem(audioPositionKey);
      }
    } catch (error) {
      console.error("Could not save the Quran audio position.", error);
    }
  };

  const retryRecitation = (audio: HTMLAudioElement, automatic: boolean) => {
    cancelAudioRecovery();
    if (!automatic) audioRecoveryAttemptsRef.current = 0;
    const position = lastAudioPositionRef.current;
    audioRecoveryPositionRef.current = position;
    audioRecoveringRef.current = true;
    audioPlayIntentRef.current = true;
    setRecitationError(false);
    setIsRecitationRecovering(true);
    const generation = audioRecoveryGenerationRef.current;

    const retry = () => {
      audioRecoveryTimerRef.current = null;
      if (generation !== audioRecoveryGenerationRef.current) return;
      try {
        audio.load();
        if (position > 0) audio.currentTime = position;
        void audio.play().catch((error: unknown) => {
          if (generation !== audioRecoveryGenerationRef.current) return;
          console.error("Could not resume the Quran recitation.", error);
          if (audio.error?.code === MediaError.MEDIA_ERR_NETWORK) return;
          audioRecoveringRef.current = false;
          audioPlayIntentRef.current = false;
          setIsRecitationRecovering(false);
          setRecitationError(true);
        });
      } catch (error) {
        console.error("Could not reload the Quran recitation.", error);
        audioRecoveringRef.current = false;
        audioPlayIntentRef.current = false;
        setIsRecitationRecovering(false);
        setRecitationError(true);
      }
    };

    if (automatic) {
      audioRecoveryAttemptsRef.current += 1;
      audioRecoveryTimerRef.current = setTimeout(
        retry,
        1000 * 2 ** (audioRecoveryAttemptsRef.current - 1),
      );
    } else {
      retry();
    }
  };

  const finishAyahPlayback = () => {
    if (!isAyahPlaybackRef.current) return;
    const restoreSource = ayahRestoreSourceRef.current;
    ayahPlaybackRequestIdRef.current += 1;
    isAyahPlaybackRef.current = false;
    ayahPlaybackNumberRef.current = null;
    setActiveAyah(null);
    ayahRestoreSourceRef.current = null;
    if (restoreSource) setRecitationSource(restoreSource);
  };

  const playAyah = (ayah: Ayah) => {
    const audio = surahAudioRef.current;
    const ayahAudioUrl = ayahAudioUrls?.[ayah.numberInSurah];
    if (!audio || !ayahAudioUrl) {
      if (!isAyahAudioLoading) setAyahPlaybackErrorKey(ayahAudioStateKey);
      return;
    }

    const restoreSource = isAyahPlaybackRef.current
      ? ayahRestoreSourceRef.current
      : recitationSource;
    if (!restoreSource) {
      setAyahPlaybackErrorKey(ayahAudioStateKey);
      return;
    }

    cancelAudioRecovery();
    audioPlayIntentRef.current = false;
    setIsRecitationRecovering(false);
    if (!isAyahPlaybackRef.current) saveAudioPosition(audio, true);
    isAyahPlaybackRef.current = true;
    ayahPlaybackNumberRef.current = ayah.numberInSurah;
    ayahRestoreSourceRef.current = restoreSource;
    const requestId = ++ayahPlaybackRequestIdRef.current;
    setAyahPlaybackErrorKey(null);
    setRecitationError(false);
    audio.pause();
    flushSync(() => setRecitationSource(ayahAudioUrl));
    audio.currentTime = 0;
    void audio.play().catch((error: unknown) => {
      if (requestId !== ayahPlaybackRequestIdRef.current) return;
      console.error(
        `Could not play ayah ${surahNumber}:${ayah.numberInSurah} with ${reciter.identifier}.`,
        error,
      );
      setAyahPlaybackErrorKey(ayahAudioStateKey);
      finishAyahPlayback();
    });
  };

  const handleAudioEnded = () => {
    if (isAyahPlaybackRef.current) {
      finishAyahPlayback();
      return;
    }
    const audio = surahAudioRef.current;
    if (
      !audio ||
      recitationSourceSurahNumber !== surahNumber ||
      recitationSourceReciterRef.current !== reciter.identifier
    ) {
      return;
    }
    const shouldRepeat = repeatMode === "continuous" || remainingRepeats > 0;
    if (shouldRepeat) {
      if (repeatMode !== "continuous") {
        setRemainingRepeats((current) => Math.max(0, current - 1));
      }
      audio.currentTime = 0;
      void audio.play().catch((error: unknown) => {
        console.error("Could not replay the Quran recitation.", error);
        setRecitationError(true);
      });
      return;
    }

    try {
      localStorage.removeItem(audioPositionKey);
    } catch (error) {
      console.error("Could not clear the Quran audio position.", error);
    }

    if (surahNumber >= 114 || reciter.identifier === syedSaeedReciter.identifier) return;

    const pending: PendingNextSurahAutoplay = {
      surahNumber: surahNumber + 1,
      reciterIdentifier: reciter.identifier,
    };
    pendingNextSurahAutoplayRef.current = pending;
    try {
      sessionStorage.setItem(NEXT_SURAH_AUTOPLAY_KEY, JSON.stringify(pending));
    } catch (error) {
      console.error("Could not persist the next-surah playback request.", error);
    }
    setNextSurahAutoplayError(false);
    const prepared = preparedNextRecitationRef.current;
    if (
      prepared?.surahNumber === pending.surahNumber &&
      prepared.reciterIdentifier === pending.reciterIdentifier
    ) {
      preparedNextRecitationRef.current = null;
      startedNextRecitationRef.current = prepared;
      pendingNextSurahAutoplayRef.current = null;
      clearPendingNextSurahAutoplay();
      clearPendingNextSurahAutoplay(NEXT_SURAH_AUTOPLAY_ERROR_KEY);
      recitationSourceSurahRef.current = prepared.surahNumber;
      recitationSourceReciterRef.current = prepared.reciterIdentifier;
      flushSync(() => {
        setRecitationSource(prepared.audioUrl);
        setRecitationSourceSurahNumber(prepared.surahNumber);
        setLocalSurahRoute({
          routeNumber: routeSurahNumber,
          surahNumber: pending.surahNumber,
        });
      });
      try {
        void audio.play().then(
          () => clearPendingNextSurahAutoplay(NEXT_SURAH_AUTOPLAY_ERROR_KEY),
          (error: unknown) => {
            console.error("Could not automatically play the next Surah.", error);
            saveNextSurahAutoplayError(pending);
            setNextSurahAutoplayError(true);
          },
        );
      } catch (error) {
        console.error("Could not automatically play the next Surah.", error);
        saveNextSurahAutoplayError(pending);
        setNextSurahAutoplayError(true);
      }
    } else {
      setLocalSurahRoute({
        routeNumber: routeSurahNumber,
        surahNumber: pending.surahNumber,
      });
    }

    window.history.pushState(null, "", `/surah/${pending.surahNumber}`);
  };

  const openTafsir = async (ayah: Ayah) => {
    const requestId = ++tafsirRequestIdRef.current;
    if (surahDisplayLanguage === "ar") {
      if (!ayah.tafsirText) return;
      const tafsirDocument = new DOMParser().parseFromString(
        ayah.tafsirText,
        "text/html",
      );
      const text =
        tafsirDocument.body.textContent?.trim() || ayah.tafsirText;
      setSelectedTafsir({
        ayahNumber: ayah.displayNumber,
        language: "ar",
        source: "التفسير الميسر",
        text,
        status: "ready",
      });
      return;
    }

    const cacheKey = `${surahNumber}:${ayah.numberInSurah}`;
    const cachedTafsir = englishTafsirCacheRef.current.get(cacheKey);
    if (cachedTafsir) {
      setSelectedTafsir({
        ayahNumber: ayah.displayNumber,
        language: "en",
        ...cachedTafsir,
        status: "ready",
      });
      return;
    }

    const loadingTafsir: SelectedTafsir = {
      ayahNumber: ayah.displayNumber,
      language: "en",
      source: "Ibn Kathir (Abridged)",
      text: "",
      status: "loading",
    };
    setSelectedTafsir(loadingTafsir);

    try {
      const response = await fetch(
        `https://api.quran.com/api/v4/tafsirs/${ENGLISH_TAFSIR_ID}/by_ayah/${surahNumber}:${ayah.numberInSurah}`,
      );
      if (!response.ok) {
        throw new Error(`English tafsir request failed with status ${response.status}.`);
      }

      const result: unknown = await response.json();
      if (!isQuranComTafsirResponse(result)) {
        throw new Error("The English tafsir response had an unexpected format.");
      }

      const verseKey = `${surahNumber}:${ayah.numberInSurah}`;
      if (!isRecord(result.tafsir.verses[verseKey])) {
        throw new Error(`The English tafsir response did not include verse ${verseKey}.`);
      }

      const tafsirDocument = new DOMParser().parseFromString(
        result.tafsir.text,
        "text/html",
      );
      const text =
        Array.from(tafsirDocument.body.children)
          .map((element) => element.textContent?.trim() ?? "")
          .filter(Boolean)
          .join("\n\n") ||
        tafsirDocument.body.textContent?.trim() ||
        "";
      if (!text) {
        throw new Error("The English tafsir response did not contain any text.");
      }

      const tafsir = {source: result.tafsir.resource_name, text};
      englishTafsirCacheRef.current.set(cacheKey, tafsir);
      if (tafsirRequestIdRef.current !== requestId) return;

      setSelectedTafsir({
        ayahNumber: ayah.displayNumber,
        language: "en",
        ...tafsir,
        status: "ready",
      });
    } catch (error) {
      if (tafsirRequestIdRef.current !== requestId) return;
      try {
        const offlineTafsir = await getOfflineEnglishTafsir(
          surahNumber,
          ayah.numberInSurah,
        );
        if (offlineTafsir) {
          const tafsirDocument = new DOMParser().parseFromString(
            offlineTafsir.text,
            "text/html",
          );
          const text =
            Array.from(tafsirDocument.body.children)
              .map((element) => element.textContent?.trim() ?? "")
              .filter(Boolean)
              .join("\n\n") ||
            tafsirDocument.body.textContent?.trim() ||
            "";
          if (text) {
            const tafsir = { source: offlineTafsir.source, text };
            englishTafsirCacheRef.current.set(cacheKey, tafsir);
            setSelectedTafsir({
              ayahNumber: ayah.displayNumber,
              language: "en",
              ...tafsir,
              status: "ready",
            });
            return;
          }
        }
      } catch (offlineError) {
        console.error("Could not load the offline English tafsir.", offlineError);
      }
      console.error("Could not load the English tafsir.", error);
      if (tafsirRequestIdRef.current !== requestId) return;
      setSelectedTafsir({...loadingTafsir, status: "error"});
    }
  };

  const closeTafsir = () => {
    tafsirRequestIdRef.current += 1;
    setSelectedTafsir(null);
  };

  const openWordTranslation = async (word: string, verse: string, wordIndex: number, chapter: number, ayah: number) => {
    wordRequestRef.current?.abort();
    const controller = new AbortController();
    wordRequestRef.current = controller;
    const wordContext = { verse, wordIndex, chapter, ayah };
    const verseKey = `${chapter}:${ayah}`;
    setSelectedWord({
      word,
      ...wordContext,
      status: "loading",
      translation: null,
      meaningStatus: "loading",
      meaning: null,
    });
    const cachedMeanings = wordMeaningsCacheRef.current.get(verseKey);
    const meaningPromise = (
      cachedMeanings
        ? Promise.resolve(cachedMeanings)
        : getCuratedWordMeanings(chapter, ayah, controller.signal)
    ).then(
      (meanings) => ({ ok: true as const, meanings }),
      (error: unknown) => ({ ok: false as const, error }),
    );

    try {
      const translations = await getWordTranslations(chapter, ayah, controller.signal);
      if (controller.signal.aborted) return;
      const selectedTranslation = findWordTranslation(
        translations,
        verse,
        wordIndex,
      );
      if (!selectedTranslation) {
        throw new Error("No word translation matched the selected Quran word.");
      }
      setSelectedWord({
        word,
        ...wordContext,
        status: "ready",
        translation: selectedTranslation.translation,
        meaningStatus: "loading",
        meaning: null,
      });
    } catch (error) {
      if (controller.signal.aborted) return;
      console.error("Could not load Quran word translations.", error);
      setSelectedWord({
        word,
        ...wordContext,
        status: "error",
        translation: null,
        meaningStatus: "loading",
        meaning: null,
      });
    }

    const meaningResult = await meaningPromise;
    if (controller.signal.aborted) return;
    if (!meaningResult.ok) {
      console.error("Could not load the curated Quran word meaning.", meaningResult.error);
      setSelectedWord((current) =>
        current?.word === word
          ? { ...current, meaningStatus: "error" }
          : current,
      );
      return;
    }

    wordMeaningsCacheRef.current.set(verseKey, meaningResult.meanings);
    setWordMeaningsByVerse((current) =>
      Object.prototype.hasOwnProperty.call(current, verseKey)
        ? current
        : { ...current, [verseKey]: meaningResult.meanings },
    );
    const selectedMeaning = findWordMeaning(
      meaningResult.meanings,
      verse,
      wordIndex,
    );
    setSelectedWord((current) =>
      current?.word === word
        ? {
            ...current,
            meaningStatus: "ready",
            meaning: selectedMeaning,
          }
        : current,
    );
  };

  const wordMeaningForPosition = (
    chapter: number,
    ayahNumber: number,
    verse: string,
    wordIndex: number,
  ) => {
    const verseKey = `${chapter}:${ayahNumber}`;
    const meanings = wordMeaningsByVerse[verseKey] ?? [];
    return findWordMeaning(meanings, verse, wordIndex);
  };

  const renderArabicWords = (text: string, chapter: number, ayahNumber: number) => {
    let wordIndex = 0;
    return text.split(/(\s+)/).map((part, index) => {
      if (!part || /^\s+$/.test(part)) return part;
      if (!normalizeArabicForMatch(part)) return part;
      const currentIndex = wordIndex++;
      const meaning = wordMeaningForPosition(
        chapter,
        ayahNumber,
        text,
        currentIndex,
      );
      return (
        <button
          key={index}
          type="button"
          className={`mushaf-word ${meaning ? "mushaf-word-explained" : ""}`}
          data-word-active={selectedWord?.chapter === chapter && selectedWord.ayah === ayahNumber && selectedWord.wordIndex === currentIndex ? "true" : undefined}
          onClick={() => void openWordTranslation(part, text, currentIndex, chapter, ayahNumber)}
          aria-label={`${language === "ar" ? "ترجمة" : "Translate"} ${part}${meaning ? language === "ar" ? "، معنى معجمي متاح" : ", curated meaning available" : ""}`}
        >
          {part}
        </button>
      );
    });
  };

  const renderAyahText = (
    ayah: Ayah,
    displayText = surahDisplayLanguage === "ar" ? ayah.text : ayah.translationText,
    showNumber = true,
  ) => {
    return (
      <>
        <span>{surahDisplayLanguage === "ar" ? renderArabicWords(displayText, surahNumber, ayah.numberInSurah) : displayText}</span>
        {showNumber && (
          <button
            type="button"
            className={`mushaf-verse-number mx-1 inline-flex h-7 w-7 items-center justify-center rounded-full border text-[10px] font-bold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 disabled:cursor-not-allowed disabled:opacity-60 ${darkMode ? "border-slate-500 bg-slate-700 text-slate-100" : "border-amber-300 bg-amber-100 text-amber-800"}`}
            aria-label={`${currentText.playAyah} ${ayah.displayNumber}`}
            title={`${currentText.playAyah} ${ayah.displayNumber}`}
            disabled={!ayahAudioUrls}
            onClick={() => playAyah(ayah)}
          >
            {ayah.displayNumber}
          </button>
        )}
      </>
    );
  };

  const renderHorizontalSegment = (segment: HorizontalAyahSegment, measure = false) => {
    const ayah = segment.ayah;
    const isBookmarked = ayahBookmarks.some(
      (bookmark) => bookmark.surahNumber === surahNumber && bookmark.ayahNumber === ayah.numberInSurah,
    );
    const words = segment.text.match(/\S+\s*/g) ?? [];
    const ayahWords = ayah.text.match(/\S+\s*/g) ?? [];
    let translationWordIndex = ayahWords
      .slice(0, segment.startWord)
      .filter((part) => normalizeArabicForMatch(part.trim()))
      .length;
    return (
      <div
        id={!measure && segment.startsAyah ? `quran-ayah-${ayah.numberInSurah}` : undefined}
        data-active={!measure && activeAyah === ayah.numberInSurah ? "true" : undefined}
        className={`mushaf-ayah ${isBookmarked ? "is-bookmarked" : ""}`}
      >
        <span className="mushaf-ayah-text">
          {words.map((part, index) => {
            const word = part.trimEnd();
            const space = part.slice(word.length);
            const wordIndex = segment.startWord + index;
            const currentTranslationWordIndex = translationWordIndex;
            if (normalizeArabicForMatch(word)) translationWordIndex += 1;
            const meaning = wordMeaningForPosition(
              surahNumber,
              ayah.numberInSurah,
              ayah.text,
              currentTranslationWordIndex,
            );
            const token = (
              <span data-ayah-number={ayah.numberInSurah} data-word-index={wordIndex}>
                {surahDisplayLanguage === "ar" && normalizeArabicForMatch(word) ? (
                  <button
                    type="button"
                    className={`mushaf-word ${meaning ? "mushaf-word-explained" : ""}`}
                    data-word-active={selectedWord?.chapter === surahNumber && selectedWord.ayah === ayah.numberInSurah && selectedWord.wordIndex === currentTranslationWordIndex ? "true" : undefined}
                    onClick={() => void openWordTranslation(word, ayah.text, currentTranslationWordIndex, surahNumber, ayah.numberInSurah)}
                    aria-label={`${language === "ar" ? "ترجمة" : "Translate"} ${word}${meaning ? language === "ar" ? "، معنى معجمي متاح" : ", curated meaning available" : ""}`}
                  >
                    {word}
                  </button>
                ) : word}
              </span>
            );
            if (index !== words.length - 1 || !segment.endsAyah) {
              return <span key={wordIndex}>{token}{space}</span>;
            }
            return (
              <span key={wordIndex}>
                <span className="mushaf-ayah-tail">
                  {token}
                  <button
                    type="button"
                    className="mushaf-inline-number"
                    aria-label={`${currentText.playAyah} ${ayah.displayNumber}`}
                    title={`${currentText.playAyah} ${ayah.displayNumber}`}
                    disabled={!ayahAudioUrls}
                    onClick={() => playAyah(ayah)}
                  >
                    {ayah.displayNumber}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleAyahBookmark(ayah)}
                    className={`mushaf-ayah-bookmark ${isBookmarked ? "is-bookmarked" : ""}`}
                    aria-label={`${isBookmarked ? currentText.removeBookmark : currentText.bookmarkAyah} ${ayah.displayNumber}`}
                    aria-pressed={isBookmarked}
                  >
                    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                      <path d="M6.75 4.75h10.5v15l-5.25-3.5-5.25 3.5v-15Z" />
                    </svg>
                  </button>
                  {ayah.tafsirText && (
                    <button type="button" className="mushaf-inline-tafsir" aria-label={`${currentText.tafsir} ${ayah.displayNumber}`} onClick={() => void openTafsir(ayah)}>
                      <span aria-hidden="true">📖</span>
                    </button>
                  )}
                </span>
                {space}
              </span>
            );
          })}
        </span>
      </div>
    );
  };

  if (!mounted || (isLoading && !surah)) {
    return (
      <main lang={language} dir={direction} className="flex min-h-screen items-center justify-center px-4">
        <div className={`reader-panel rounded-[28px] p-8 text-center ${darkMode ? "reader-panel-dark text-slate-100" : ""}`}>
          <p className="text-lg font-medium">{currentText.loading}</p>
        </div>
      </main>
    );
  }

  if (error || !surah) {
    return (
      <main lang={language} dir={direction} className="flex min-h-screen items-center justify-center px-4">
        <div className={`reader-panel rounded-[28px] p-8 text-center ${darkMode ? "reader-panel-dark text-red-200" : "text-red-800"}`}>
          <p>{currentText.notFound}</p>
        </div>
      </main>
    );
  }

  return (
    <main lang={language} dir={direction} data-reader-size={readerTextSize} data-reader-contrast={readerHighContrast} data-reader-focus={readerFocus} className="surah-reader min-h-screen pb-8 bg-transparent">
      {createPortal(
        <div role="group" aria-label={currentText.readingMode} lang={language} dir={direction}>
          <button
            type="button"
            aria-pressed={readingMode === "vertical"}
            onClick={() => changeReadingMode("vertical")}
            className="site-reader-action"
          >
            ↕ {currentText.verticalMode}
          </button>
          <button
            type="button"
            aria-pressed={readingMode === "horizontal"}
            onClick={() => changeReadingMode("horizontal")}
            className="site-reader-action"
          >
            ↔ {currentText.horizontalMode}
          </button>
        </div>,
        document.getElementById("surah-reading-mode-actions")!,
      )}
      <div className="max-w-4xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
        <details className="reader-settings">
          <summary>{language === "ar" ? "إعدادات القراءة وإمكانية الوصول" : "Reading and accessibility settings"}</summary>
          <div className="reader-settings-content">
            <label>
              {language === "ar" ? "حجم نص القرآن" : "Quran text size"}
              <select value={readerTextSize} onChange={(event) => {
                const value = event.target.value;
                if (value === "normal" || value === "large" || value === "extra-large") setReaderTextSize(value);
              }}>
                <option value="normal">{language === "ar" ? "عادي" : "Normal"}</option>
                <option value="large">{language === "ar" ? "كبير" : "Large"}</option>
                <option value="extra-large">{language === "ar" ? "أكبر" : "Extra large"}</option>
              </select>
            </label>
            <label><input type="checkbox" checked={readerHighContrast} onChange={(event) => setReaderHighContrast(event.target.checked)} /> {language === "ar" ? "تباين عالٍ" : "High contrast"}</label>
            <label><input type="checkbox" checked={readerFocus} onChange={(event) => setReaderFocus(event.target.checked)} /> {language === "ar" ? "قراءة بلا مشتتات" : "Distraction-free reading"}</label>
          </div>
        </details>
        {/* Title */}
        <section className={`reader-panel mb-8 rounded-[28px] p-6 text-center ${darkMode ? "reader-panel-dark text-slate-100" : ""}`}>
          <h1 className={`text-5xl font-bold mb-3 ${darkMode ? "text-slate-100" : "text-slate-900"}`}>{surahDisplayLanguage === "ar" ? surah.name : surah.englishName}</h1>
          <p className={`text-lg ${darkMode ? "text-slate-300" : "text-slate-700"}`}>{surahDisplayLanguage === "ar" ? surah.englishName : surah.name}</p>
          <p className={`mt-2 text-sm ${darkMode ? "text-slate-400" : "text-slate-600"}`}>
            {getRevelationTypeLabel(surah.revelationType)}
            {" · "}
            {surah.numberOfAyahs.toLocaleString(language === "ar" ? "ar-EG" : "en-US")} {currentText.verses}
          </p>
        </section>

        <SurahIntroduction
          key={surah.number}
          number={surah.number}
          revelationLabel={getRevelationTypeLabel(surah.revelationType)}
          language={language}
          darkMode={darkMode}
        />

        {/* Audio */}
        <section className={`reader-panel mb-8 rounded-[28px] p-5 sm:p-6 ${darkMode ? "reader-panel-dark" : ""}`}>
          <label htmlFor="surah-reciter" className={`mb-3 block text-sm font-bold ${darkMode ? "text-slate-200" : "text-amber-950"}`}>
            {currentText.reciter}
          </label>
          <input
            type="search"
            value={reciterSearch}
            onChange={(event) => setReciterSearch(event.target.value)}
            placeholder={currentText.searchReciters}
            aria-label={currentText.searchReciters}
            disabled={isReciterCatalogLoading}
            className={`mb-2 w-full rounded-xl border px-4 py-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 sm:max-w-md ${darkMode ? "border-slate-600 bg-slate-700 text-slate-100 placeholder:text-slate-400" : "border-amber-200 bg-white text-amber-950 placeholder:text-amber-700/60"}`}
          />
          <select
            id="surah-reciter"
            value={selectedReciterId}
            disabled={isReciterCatalogLoading}
            onChange={(event) => {
              if (!reciters.some((item) => item.identifier === event.target.value)) return;
              cancelAudioRecovery();
              audioPlayIntentRef.current = false;
              setIsRecitationRecovering(false);
              surahAudioRef.current?.pause();
              finishAyahPlayback();
              if (surahAudioRef.current) surahAudioRef.current.currentTime = 0;
              pendingNextSurahAutoplayRef.current = null;
              preparedNextRecitationRef.current = null;
              startedNextRecitationRef.current = null;
              recitationSourceSurahRef.current = null;
              recitationSourceReciterRef.current = null;
              clearPendingNextSurahAutoplay();
              clearPendingNextSurahAutoplay(NEXT_SURAH_AUTOPLAY_ERROR_KEY);
              setRecitationError(false);
              setRecitationUnavailable(false);
              setNextSurahAutoplayError(false);
              setRecitationSource("");
              setRecitationSourceSurahNumber(null);
              setSelectedReciterId(event.target.value);
            }}
            className={`mb-3 w-full rounded-xl border px-4 py-3 text-sm font-semibold outline-none focus-visible:ring-2 focus-visible:ring-amber-700 disabled:cursor-wait disabled:opacity-70 sm:max-w-md ${darkMode ? "border-slate-600 bg-slate-700 text-slate-100" : "border-amber-200 bg-white text-amber-950"}`}
          >
            {reciterOptions.map((option) => (
              <option key={option.reciter.identifier} value={option.reciter.identifier}>
                {option.label}
              </option>
            ))}
          </select>
          {reciter.identifier === syedSaeedReciter.identifier && (
            <p className={`mb-3 text-sm ${darkMode ? "text-amber-200" : "text-amber-900"}`}>
              {currentText.selectedRecordingsNotice}{" "}
              <a href="https://surahquran.com/quran-mp3-qari-7.html" target="_blank" rel="noreferrer" className="font-semibold underline">
                {language === "ar" ? "المصدر ↗" : "Source ↗"}
              </a>
            </p>
          )}
          {isReciterCatalogLoading && (
            <p role="status" className={`mb-3 text-sm ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
              {currentText.loadingReciters}
            </p>
          )}
          {bookmarkError && (
            <p role="alert" className="mb-4 text-sm font-semibold text-red-700">
              {currentText.bookmarkSaveError}
            </p>
          )}
          {reciterCatalogError && (
            <p role="alert" className={`mb-3 text-sm ${darkMode ? "text-amber-200" : "text-amber-900"}`}>
              {currentText.reciterCatalogError}
            </p>
          )}
          {reciterSearch.trim() && reciters.length > 0 &&
            !reciters.some((item) => reciterMatchesSearch(item, reciterSearch)) && (
              <p role="status" className={`mb-3 text-sm ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
                {currentText.noReciterMatches}
              </p>
            )}
          {reciter.identifier === haniAlAliReciter.identifier ? (
            <div className={`text-sm ${darkMode ? "text-slate-200" : "text-amber-950"}`}>
              {haniAlAliRecording ? (
                <>
                  <p className="mb-3">
                    {language === "ar"
                      ? "تسجيل محدود من Internet Archive؛ قد يستغرق المشغل وقتًا للتحميل. لا تتوفر خصائص التكرار أو استئناف الموضع أو التلاوة آية بآية."
                      : "A limited recording from Internet Archive; the player may take a moment to load. Repeat, saved position, and individual-verse playback are unavailable."}
                    {haniAlAliRecording.reading === "combined" && (language === "ar"
                      ? " يجمع هذا التسجيل الفاتحة والضحى."
                      : " This recording combines Al-Fatihah and Ad-Duha.")}
                    {haniAlAliRecording.reading === "abu-jafar" && (language === "ar"
                      ? " هذه قراءة أبي جعفر المدني، وقد تختلف عن النص المعروض برواية حفص."
                      : " This is the reading of Abu Ja'far al-Madani and may differ from the displayed Hafs text.")}
                  </p>
                  <iframe
                    key={haniAlAliRecording.item}
                    src={`https://archive.org/embed/${haniAlAliRecording.item}`}
                    title={language === "ar" ? "تلاوة هاني العلي - Internet Archive" : "Hani Al Ali recitation - Internet Archive"}
                    className="w-full rounded-xl"
                    height="60"
                    loading="lazy"
                    allow="autoplay"
                  />
                  <a className="mt-2 inline-block font-semibold underline" href={`https://archive.org/details/${haniAlAliRecording.item}`} target="_blank" rel="noreferrer">
                    {language === "ar" ? "فتح التسجيل في Internet Archive ↗" : "Open recording on Internet Archive ↗"}
                  </a>
                </>
              ) : (
                <p role="status">{currentText.recitationUnavailable}</p>
              )}
            </div>
          ) : (<>
          <audio
            ref={surahAudioRef}
            controls
            preload="none"
            className="w-full"
            src={recitationSource || undefined}
            onError={(event) => {
              if (isAyahPlaybackRef.current) {
                console.error(
                  `Could not load ayah audio for ${surahNumber} with ${reciter.identifier}.`,
                );
                setAyahPlaybackErrorKey(ayahAudioStateKey);
                finishAyahPlayback();
                return;
              }
              const audio = event.currentTarget;
              console.error("Quran recitation playback failed.", audio.error);
              if (
                audio.error?.code === MediaError.MEDIA_ERR_NETWORK &&
                audioPlayIntentRef.current &&
                recitationSourceSurahNumber === surahNumber &&
                recitationSourceReciterRef.current === reciter.identifier &&
                audioRecoveryAttemptsRef.current < 3
              ) {
                if (
                  !audioRecoveringRef.current &&
                  Number.isFinite(audio.currentTime) &&
                  audio.currentTime > 0
                ) {
                  lastAudioPositionRef.current = audio.currentTime;
                }
                retryRecitation(audio, true);
                return;
              }
              cancelAudioRecovery();
              audioPlayIntentRef.current = false;
              setIsRecitationRecovering(false);
              setRecitationError(true);
            }}
            onPlay={() => {
              if (isAyahPlaybackRef.current) {
                setActiveAyah(ayahPlaybackNumberRef.current);
                return;
              }
              audioPlayIntentRef.current = true;
              clearPendingNextSurahAutoplay(NEXT_SURAH_AUTOPLAY_ERROR_KEY);
              setNextSurahAutoplayError(false);
            }}
            onPlaying={() => {
              if (isAyahPlaybackRef.current) return;
              audioRecoveringRef.current = false;
              setIsRecitationRecovering(false);
              setRecitationError(false);
            }}
            onTimeUpdate={(event) => {
              if (
                !isAyahPlaybackRef.current &&
                !audioRecoveringRef.current &&
                recitationSourceSurahNumber === surahNumber &&
                recitationSourceReciterRef.current === reciter.identifier
              ) {
                lastAudioPositionRef.current = event.currentTarget.currentTime;
                if (
                  audioRecoveryPositionRef.current !== null &&
                  event.currentTarget.currentTime >= audioRecoveryPositionRef.current + 15
                ) {
                  audioRecoveryAttemptsRef.current = 0;
                  audioRecoveryPositionRef.current = null;
                }
                saveAudioPosition(event.currentTarget);
              }
            }}
            onPause={(event) => {
              if (isAyahPlaybackRef.current) setActiveAyah(null);
              if (
                !isAyahPlaybackRef.current &&
                !audioRecoveringRef.current &&
                !event.currentTarget.error &&
                recitationSourceSurahNumber === surahNumber &&
                recitationSourceReciterRef.current === reciter.identifier
              ) {
                audioPlayIntentRef.current = false;
                saveAudioPosition(event.currentTarget, true);
              }
            }}
            onEnded={handleAudioEnded}
          />
          {isAyahAudioLoading && (
            <p role="status" className={`mt-2 text-sm ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
              {currentText.loadingAyahAudio}
            </p>
          )}
          {ayahAudioError && (
            <p role="alert" className={`mt-2 text-sm ${darkMode ? "text-amber-200" : "text-amber-900"}`}>
              {currentText.ayahAudioUnavailable}
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-3">
            <label className={`flex items-center gap-2 text-sm font-semibold ${darkMode ? "text-slate-200" : "text-amber-950"}`}>
              {language === "ar" ? "سرعة التلاوة" : "Playback speed"}
              <select
                value={playbackRate}
                onChange={(event) => setPlaybackRate(Number(event.target.value))}
                className={`rounded-lg border px-2 py-1.5 ${darkMode ? "border-slate-600 bg-slate-700" : "border-amber-200 bg-white"}`}
              >
                {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                  <option key={rate} value={rate}>{rate}×</option>
                ))}
              </select>
            </label>
            <label className={`flex items-center gap-2 text-sm font-semibold ${darkMode ? "text-slate-200" : "text-amber-950"}`}>
              {language === "ar" ? "تكرار السورة" : "Repeat surah"}
              <select
                value={repeatMode}
                onChange={(event) => {
                  const nextMode = event.target.value as typeof repeatMode;
                  setRepeatMode(nextMode);
                  setRemainingRepeats(nextMode === "once" ? 1 : nextMode === "three" ? 3 : 0);
                }}
                className={`rounded-lg border px-2 py-1.5 ${darkMode ? "border-slate-600 bg-slate-700" : "border-amber-200 bg-white"}`}
              >
                <option value="off">{language === "ar" ? "إيقاف" : "Off"}</option>
                <option value="once">{language === "ar" ? "مرة إضافية" : "Once more"}</option>
                <option value="three">{language === "ar" ? "٣ مرات إضافية" : "3 more times"}</option>
                <option value="continuous">{language === "ar" ? "مستمر" : "Continuous"}</option>
              </select>
            </label>
            <span className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
              {language === "ar" ? "يُستأنف الصوت من موضعك على هذا الجهاز." : "Audio position is saved on this device."}
            </span>
          </div>
          {isRecitationLoading && (
            <p role="status" className={`mt-3 text-sm ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
              {currentText.loadingRecitation}
            </p>
          )}
          {recitationError && (
            <div role="alert" className={`mt-3 text-sm ${darkMode ? "text-red-300" : "text-red-700"}`}>
              <p>{recitationUnavailable ? currentText.recitationUnavailable : currentText.recitationError}</p>
              {recitationSource && (
                <button type="button" className="mt-2 underline" onClick={() => {
                  const audio = surahAudioRef.current;
                  if (audio) retryRecitation(audio, false);
                }}>
                  {currentText.retryRecitation}
                </button>
              )}
            </div>
          )}
          {isRecitationRecovering && (
            <p role="status" className={`mt-3 text-sm ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
              {currentText.recoveringRecitation}
            </p>
          )}
          {nextSurahAutoplayError && (
            <p role="alert" className={`mt-3 text-sm ${darkMode ? "text-red-300" : "text-red-700"}`}>
              {currentText.nextSurahAutoplayError}
            </p>
          )}
          </>)}
        </section>

        {hasReadingMarker && (
          <div className={`mb-4 inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold ${darkMode ? "border-amber-700 bg-amber-900/30 text-amber-200" : "border-amber-200 bg-amber-50/80 text-amber-950"}`}>
            📍 {language === "ar" ? `استئناف من الصفحة ${pagesData[currentPage]?.[0]?.pageNumber ?? currentPage + 1}` : `Resume from page ${pagesData[currentPage]?.[0]?.pageNumber ?? currentPage + 1}`}
          </div>
        )}
        {ayahBookmarks.some((bookmark) => bookmark.surahNumber === surahNumber) && (
          <p role="status" className={`mb-4 text-sm font-semibold ${darkMode ? "text-amber-200" : "text-amber-950"}`}>
            🔖 {language === "ar" ? "الآيات المحفوظة في هذه السورة:" : "Saved verses in this surah:"}{" "}
            {ayahBookmarks
              .filter((bookmark) => bookmark.surahNumber === surahNumber)
              .map((bookmark) =>
                surah?.ayahs.find((ayah) => ayah.numberInSurah === bookmark.ayahNumber)?.displayNumber ??
                bookmark.ayahNumber,
              )
              .join(", ")}
          </p>
        )}

        {readingMode === "horizontal" && horizontalPages.length === 0 && (
          <p role={paginationError ? "alert" : "status"} className="mb-4 text-center">
            {paginationError
              ? (language === "ar" ? "تعذّر تقسيم الصفحات. جرّب التمرير العمودي." : "Could not paginate the text. Try vertical reading.")
              : (language === "ar" ? "جارٍ تجهيز الصفحات…" : "Preparing pages…")}
          </p>
        )}
        {readingMode === "horizontal" && horizontalPages.length > 0 && (
          <div dir={direction} className={`mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-3 py-2 ${darkMode ? "border-slate-700 bg-slate-800 text-slate-200" : "border-amber-200 bg-amber-50/80 text-amber-950"}`}>
            <button
              type="button"
              onClick={() => navigateToHorizontalSlide(currentHorizontalSlideIndex - 1)}
              disabled={currentHorizontalSlideIndex <= 0}
              className="rounded-full border border-current px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
            >
              {surahDisplayLanguage === "ar" ? "→" : "←"} {currentText.previous}
            </button>
            <p role="status" aria-live="polite" className="text-center text-sm font-semibold">
              {currentText.page} {(currentHorizontalSlideIndex + 1).toLocaleString(language === "ar" ? "ar-EG" : "en-US")} {currentText.of} {totalHorizontalPages.toLocaleString(language === "ar" ? "ar-EG" : "en-US")}
              {" · "}
              {currentText.mushafPage} {(currentHorizontalPage?.pageNumber ?? pagesData[currentPage]?.[0]?.pageNumber ?? currentPage + 1).toLocaleString(language === "ar" ? "ar-EG" : "en-US")}
              {currentHorizontalPage && currentHorizontalPage.segments[currentHorizontalPage.segments.length - 1].ayah.pageNumber !== currentHorizontalPage.pageNumber && (
                <>–{currentHorizontalPage.segments[currentHorizontalPage.segments.length - 1].ayah.pageNumber.toLocaleString(language === "ar" ? "ar-EG" : "en-US")}</>
              )}
              {currentHorizontalPage && currentHorizontalPage.partCount > 1 && (
                <>{" · "}{currentText.screen} {(currentHorizontalPage.partIndex + 1).toLocaleString(language === "ar" ? "ar-EG" : "en-US")}/{currentHorizontalPage.partCount.toLocaleString(language === "ar" ? "ar-EG" : "en-US")}</>
              )}
            </p>
            <button
              type="button"
              onClick={() => navigateToHorizontalSlide(currentHorizontalSlideIndex + 1)}
              disabled={currentHorizontalSlideIndex >= totalHorizontalPages - 1}
              className="rounded-full border border-current px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-40"
            >
              {currentText.next} {surahDisplayLanguage === "ar" ? "←" : "→"}
            </button>
          </div>
        )}

        {readingMode === "horizontal" && horizontalWidth > 0 && (
          <section
            aria-hidden="true"
            inert
            className={`mushaf-page mushaf-page-horizontal mushaf-measure-page ${darkMode ? "mushaf-page-dark" : ""}`}
            style={{ width: horizontalWidth }}
          >
            <p className="mushaf-page-number">{currentText.mushafPage} 1</p>
            <div
              ref={horizontalMeasureRef}
              lang={surahDisplayLanguage}
              dir={surahDisplayLanguage === "ar" ? "rtl" : "ltr"}
              className="mushaf-horizontal-flow mushaf-measure-flow"
            >
              {surahNumber !== 1 && surahNumber !== 9 && (
                <p className="mushaf-bismillah-line" dir="rtl">{BISMILLAH_ARABIC}</p>
              )}
              {surah.ayahs.map((ayah) => (
                <Fragment key={ayah.numberInSurah}>
                  {renderHorizontalSegment({
                    ayah,
                    text: surahDisplayLanguage === "ar" ? ayah.text : ayah.translationText,
                    startsAyah: true,
                    endsAyah: true,
                    startWord: 0,
                  }, true)}
                </Fragment>
              ))}
            </div>
          </section>
        )}
        <div
          ref={pagesContainerRef}
          dir={readingMode === "horizontal" ? (surahDisplayLanguage === "ar" ? "rtl" : "ltr") : undefined}
          role={readingMode === "horizontal" ? "region" : undefined}
          aria-label={readingMode === "horizontal" ? currentText.horizontalMode : undefined}
          tabIndex={readingMode === "horizontal" ? 0 : undefined}
          onKeyDown={(event) => {
            if (readingMode !== "horizontal") return;
            const nextKey = surahDisplayLanguage === "ar" ? "ArrowLeft" : "ArrowRight";
            const previousKey = surahDisplayLanguage === "ar" ? "ArrowRight" : "ArrowLeft";
            if (event.key === nextKey) {
              event.preventDefault();
              navigateToHorizontalSlide(currentHorizontalSlideIndex + 1);
            } else if (event.key === previousKey) {
              event.preventDefault();
              navigateToHorizontalSlide(currentHorizontalSlideIndex - 1);
            }
          }}
          onScroll={(event) => {
            if (readingMode === "horizontal") {
              handleHorizontalScroll(event.currentTarget);
            }
          }}
          className={`mb-8 ${readingMode === "horizontal" ? "mushaf-horizontal-track flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth" : "space-y-6"}`}
        >
          {readerPages.map((readerPage, slideIndex) => (
            <section
              key={`${readerPage.pageIndex}-${readerPage.partIndex}`}
              id={readerPage.partIndex === 0 ? `quran-page-${readerPage.pageIndex}` : `quran-page-${readerPage.pageIndex}-screen-${readerPage.partIndex}`}
              data-quran-page
              data-page-index={readerPage.pageIndex}
              data-slide-index={slideIndex}
              aria-label={readingMode === "horizontal"
                ? `${currentText.page} ${slideIndex + 1} ${currentText.of} ${totalHorizontalPages}, ${currentText.mushafPage} ${readerPage.pageNumber}${readerPage.segments[readerPage.segments.length - 1].ayah.pageNumber !== readerPage.pageNumber ? `–${readerPage.segments[readerPage.segments.length - 1].ayah.pageNumber}` : ""}`
                : `${currentText.page} ${readerPage.pageNumber} ${currentText.of} ${totalPages}`}
              className={`mushaf-page scroll-mt-24 ${readingMode === "horizontal" ? "mushaf-page-horizontal min-w-full shrink-0 snap-center" : ""} ${darkMode ? "mushaf-page-dark" : ""}`}
            >
              <p className="mushaf-page-number">
                {readingMode === "horizontal" ? currentText.mushafPage : currentText.page} {readerPage.pageNumber}
                {readingMode === "horizontal" && readerPage.segments[readerPage.segments.length - 1].ayah.pageNumber !== readerPage.pageNumber && (
                  <>–{readerPage.segments[readerPage.segments.length - 1].ayah.pageNumber}</>
                )}
                {readingMode === "horizontal" && readerPage.partCount > 1 && (
                  <>{" · "}{currentText.screen} {readerPage.partIndex + 1}/{readerPage.partCount}</>
                )}
              </p>
              <div lang={surahDisplayLanguage} dir={surahDisplayLanguage === "ar" ? "rtl" : "ltr"} className={readingMode === "horizontal" ? "mushaf-horizontal-flow" : "space-y-1"}>
                {surahNumber !== 1 && surahNumber !== 9 && readerPage.pageIndex === 0 && readerPage.partIndex === 0 && (
                  <p className="mushaf-bismillah-line" dir="rtl">
                    {renderArabicWords(BISMILLAH_ARABIC, 1, 1)}
                  </p>
                )}
                {readerPage.segments.map((segment, segmentIndex) => {
                  if (readingMode === "horizontal") {
                    return <Fragment key={`${segment.ayah.numberInSurah}-${segment.startWord}`}>{renderHorizontalSegment(segment)}</Fragment>;
                  }
                  const ayah = segment.ayah;
                  const isBookmarked = ayahBookmarks.some(
                    (bookmark) =>
                      bookmark.surahNumber === surahNumber &&
                      bookmark.ayahNumber === ayah.numberInSurah,
                  );

                  return (
                    <div
                      key={`${ayah.numberInSurah}-${segmentIndex}`}
                      id={segment.startsAyah ? `quran-ayah-${ayah.numberInSurah}` : undefined}
                      data-active={activeAyah === ayah.numberInSurah ? "true" : undefined}
                      className={`mushaf-ayah ${isBookmarked ? "is-bookmarked" : ""}`}
                    >
                      <p className={`mushaf-ayah-text ${darkMode ? "text-slate-100" : "text-slate-900"}`} dir={surahDisplayLanguage === "ar" ? "rtl" : "ltr"}>
                        {renderAyahText(ayah, segment.text, segment.endsAyah)}
                      </p>
                      {segment.endsAyah && (
                        <>
                          <button
                            type="button"
                            onClick={() => toggleAyahBookmark(ayah)}
                            className={`mushaf-ayah-bookmark ${isBookmarked ? "is-bookmarked" : ""}`}
                            aria-label={`${isBookmarked ? currentText.removeBookmark : currentText.bookmarkAyah} ${ayah.displayNumber}`}
                            aria-pressed={isBookmarked}
                            title={`${isBookmarked ? currentText.removeBookmark : currentText.bookmarkAyah} ${ayah.displayNumber}`}
                          >
                            <svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
                              <path d="M6.75 4.75h10.5v15l-5.25-3.5-5.25 3.5v-15Z" />
                            </svg>
                          </button>
                          {ayah.tafsirText && (
                            <div className="mt-2 text-center">
                              <button
                                type="button"
                                aria-label={`${currentText.tafsir} ${ayah.displayNumber}`}
                                onClick={() => void openTafsir(ayah)}
                                className={`text-xs font-medium ${darkMode ? "text-amber-400 hover:text-amber-300" : "text-amber-700 hover:text-amber-800"}`}
                              >
                                <span aria-hidden="true">📖</span>{" "}
                                <span className="mushaf-tafsir-label">{currentText.tafsir}</span>
                              </button>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>

        {/* Navigation */}
        <div className="flex flex-wrap gap-3 justify-center">
          <Link href={`/surah/${Math.max(1, surahNumber - 1)}`} className={`rounded-full border px-4 py-2 text-sm font-medium ${darkMode ? "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700" : "border-slate-200 bg-white hover:bg-gray-50"}`}>← {currentText.previous}</Link>
          <button onClick={() => {
            const next = isFavorite ? favorites.filter((f) => f !== surahNumber) : [...favorites, surahNumber];
            setFavorites(next);
            localStorage.setItem("quran-favorites", JSON.stringify(next));
          }} className={`rounded-full border px-4 py-2 text-sm font-medium ${isFavorite ? (darkMode ? "border-amber-600 bg-amber-700 text-white" : "border-amber-400 bg-amber-100 text-amber-800") : (darkMode ? "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700" : "border-slate-200 bg-white hover:bg-gray-50")}`}>{isFavorite ? "★" : "☆"}</button>
          <Link href={`/surah/${Math.min(114, surahNumber + 1)}`} className={`rounded-full border px-4 py-2 text-sm font-medium ${darkMode ? "border-slate-600 bg-slate-800 text-slate-200 hover:bg-slate-700" : "border-slate-200 bg-white hover:bg-gray-50"}`}>{currentText.next} →</Link>
        </div>
      </div>

      {/* Tafsir Modal */}
      {selectedTafsir && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
          <div role="dialog" aria-modal="true" aria-labelledby="tafsir-dialog-heading" className={`reader-panel rounded-2xl max-w-2xl w-full max-h-[80vh] overflow-y-auto ${darkMode ? "reader-panel-dark text-slate-100" : ""}`}>
            <div className={`sticky top-0 flex items-center justify-between p-6 border-b ${darkMode ? "border-slate-700 bg-slate-800" : "border-amber-900/10 bg-[#fbf2df]"}`}>
              <h2 id="tafsir-dialog-heading" className="text-lg font-bold">{selectedTafsir.source} - {surah.number}:{selectedTafsir.ayahNumber}</h2>
              <button type="button" onClick={closeTafsir} aria-label={currentText.close} className="text-2xl leading-none">×</button>
            </div>
            <div dir={selectedTafsir.language === "ar" ? "rtl" : "ltr"} className="p-6 leading-relaxed">
              {selectedTafsir.status === "loading" && (
                <p role="status">{currentText.loadingTafsir}</p>
              )}
              {selectedTafsir.status === "error" && (
                <p role="alert">{currentText.tafsirLoadError}</p>
              )}
              {selectedTafsir.status === "ready" && (
                <p className="whitespace-pre-line">{selectedTafsir.text}</p>
              )}
            </div>
          </div>
        </div>
      )}
      {selectedWord && (
        <dialog
          ref={wordDialogRef}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.currentTarget.close();
            }
          }}
          onClose={() => {
            wordRequestRef.current?.abort();
            setSelectedWord(null);
          }}
          className={`reader-panel word-meaning-dialog ${darkMode ? "reader-panel-dark" : ""}`}
          aria-labelledby="word-translation-heading"
        >
          <div className="word-meaning-header">
            <h2 id="word-translation-heading" lang="ar" dir="rtl">{selectedWord.word}</h2>
            <button type="button" onClick={() => wordDialogRef.current?.close()} aria-label={currentText.close} autoFocus>×</button>
          </div>
          {selectedWord.status === "loading" && <p role="status">{language === "ar" ? "جارٍ تحميل ترجمة الكلمة…" : "Loading word translation…"}</p>}
          {selectedWord.status === "error" && <p role="alert">{language === "ar" ? "تعذّر تحميل ترجمة الكلمة. تحقّق من الاتصال وحاول مجددًا." : "Could not load the word translation. Check your connection and try again."}</p>}
          {selectedWord.status === "ready" && (
            <div>
              <p className="word-meaning-source">{language === "ar" ? "الترجمة الإنجليزية" : "English translation"}</p>
              <p dir="auto">{selectedWord.translation}</p>
            </div>
          )}
          {selectedWord.meaningStatus === "loading" && (
            <p role="status">{language === "ar" ? "جارٍ تحميل المعنى العربي…" : "Loading the curated Arabic meaning…"}</p>
          )}
          {selectedWord.meaningStatus === "error" && (
            <div>
              <p role="alert">{language === "ar" ? "تعذّر تحميل المعنى العربي. أعد المحاولة بعد قليل." : "Could not load the curated Arabic meaning. Try again shortly."}</p>
              <button
                type="button"
                onClick={() =>
                  openWordTranslation(
                    selectedWord.word,
                    selectedWord.verse,
                    selectedWord.wordIndex,
                    selectedWord.chapter,
                    selectedWord.ayah,
                  )
                }
                className="mt-3 rounded-full bg-amber-800 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-700"
              >
                {language === "ar" ? "إعادة المحاولة" : "Try again"}
              </button>
            </div>
          )}
          {selectedWord.meaningStatus === "ready" && selectedWord.meaning && (
            <div lang="ar" dir="rtl">
              <p className="word-meaning-source">{selectedWord.meaning.source} · Quranpedia</p>
              <p>{selectedWord.meaning.meaning}</p>
            </div>
          )}
          {selectedWord.meaningStatus === "ready" && !selectedWord.meaning && (
            <p lang={language === "ar" ? "ar" : "en"} dir={language === "ar" ? "rtl" : "ltr"}>
              {language === "ar"
                ? "لا يتوفر لهذه الكلمة معنى معجمي عربي في المصادر المختارة؛ تظهر ترجمتها الإنجليزية أعلاه."
                : "No Quranpedia Arabic definition is available for this word; its Quran Foundation gloss is shown above."}
            </p>
          )}
          <a href="https://quran.foundation/" target="_blank" rel="noopener noreferrer">Quran Foundation ↗</a>
          <a href="https://quranpedia.net/" target="_blank" rel="noopener noreferrer">Quranpedia ↗</a>
        </dialog>
      )}
    </main>
  );
}

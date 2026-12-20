"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";
import { startTransition, useEffect, useMemo, useState } from "react";
import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from "adhan";
import tzLookup from "tz-lookup";

type Props = {
  language: "ar" | "en";
  darkMode: boolean;
};

type Position = {
  latitude: number;
  longitude: number;
};

type PrayerName = keyof typeof prayerNames;

type UpcomingPrayer = {
  name: PrayerName;
  target: number;
  timeZone: string;
};

type DailyPrayer = {
  name: PrayerName;
  minute: number;
  time: string;
  fraction: number;
};

type PrayerSnapshot = {
  prayers: DailyPrayer[];
  upcoming: UpcomingPrayer;
  sunFraction: number;
};

type DailyVerse = {
  arabic: string;
  translation: string;
  transliteration: string;
  translator: string;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
  verseNumber: number;
};

type DailyVerseEntry = {
  numberInSurah: number;
  text: string;
  surah: {
    number: number;
    name: string;
    englishName: string;
  };
  edition: {
    identifier: string;
    englishName?: string;
  };
};

const positionKey = "prayer-times-offline-position";
const prayerOrder = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"] as const;
const dailyVerseReferences = ["94:5", "94:6", "93:5", "13:28", "3:139", "2:152", "65:3"];

const prayerNames = {
  Fajr: { ar: "الفجر", en: "Fajr" },
  Dhuhr: { ar: "الظهر", en: "Dhuhr" },
  Asr: { ar: "العصر", en: "Asr" },
  Maghrib: { ar: "المغرب", en: "Maghrib" },
  Isha: { ar: "العشاء", en: "Isha" },
} as const;

const quickLinks = [
  { href: "/mushaf", icon: "📖", ar: "المصحف", en: "The Mushaf" },
  { href: "/prayer-times", icon: "☼", ar: "مواقيت الصلاة", en: "Prayer times" },
  { href: "/azkar", icon: "۞", ar: "أذكار اليوم", en: "Daily adhkar" },
  { href: "/qibla", icon: "⌖", ar: "اتجاه القبلة", en: "Qibla direction" },
  { href: "/search", icon: "⌕", ar: "ابحث في المحتوى", en: "Search the library" },
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isDailyVerseEntry(
  value: unknown,
  editionId: string,
): value is DailyVerseEntry {
  return (
    isRecord(value) &&
    typeof value.numberInSurah === "number" &&
    typeof value.text === "string" &&
    isRecord(value.surah) &&
    typeof value.surah.number === "number" &&
    typeof value.surah.name === "string" &&
    typeof value.surah.englishName === "string" &&
    isRecord(value.edition) &&
    value.edition.identifier === editionId &&
    (value.edition.englishName === undefined ||
      typeof value.edition.englishName === "string")
  );
}

function parseDailyVerse(value: unknown): DailyVerse | null {
  if (!isRecord(value) || value.code !== 200 || !Array.isArray(value.data)) {
    return null;
  }

  const [arabic, translation, transliteration] = value.data;
  if (
    !isDailyVerseEntry(arabic, "quran-uthmani") ||
    !isDailyVerseEntry(translation, "en.asad") ||
    !isDailyVerseEntry(transliteration, "en.transliteration") ||
    arabic.surah.number !== translation.surah.number ||
    arabic.surah.number !== transliteration.surah.number ||
    arabic.numberInSurah !== translation.numberInSurah ||
    arabic.numberInSurah !== transliteration.numberInSurah
  ) {
    return null;
  }

  return {
    arabic: arabic.text.replace(/^\uFEFF/, ""),
    translation: translation.text,
    transliteration: transliteration.text,
    translator: translation.edition.englishName ?? "Muhammad Asad",
    surah: {
      number: arabic.surah.number,
      name: arabic.surah.name,
      englishName: arabic.surah.englishName,
    },
    verseNumber: arabic.numberInSurah,
  };
}

function readPosition(): Position | null {
  const raw = localStorage.getItem(positionKey);
  if (!raw) return null;
  const value: unknown = JSON.parse(raw);
  if (
    !isRecord(value) ||
    typeof value.latitude !== "number" ||
    typeof value.longitude !== "number" ||
    value.latitude < -90 ||
    value.latitude > 90 ||
    value.longitude < -180 ||
    value.longitude > 180
  ) {
    return null;
  }
  return { latitude: value.latitude, longitude: value.longitude };
}

function getDateInTimeZone(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(date);
  const part = (type: string) =>
    Number(parts.find((item) => item.type === type)?.value);
  return { year: part("year"), month: part("month"), day: part("day") };
}

function getPrayerSnapshot(position: Position, now: Date): PrayerSnapshot {
  const timeZone = tzLookup(position.latitude, position.longitude);
  const { year, month, day } = getDateInTimeZone(now, timeZone);
  const localNoon = new Date(year, month - 1, day, 12);
  const parameters = CalculationMethod.MuslimWorldLeague();
  parameters.madhab = Madhab.Shafi;
  const coordinates = new Coordinates(position.latitude, position.longitude);
  const getTimes = (date: Date) => new PrayerTimes(coordinates, date, parameters);
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  });
  const currentParts = new Intl.DateTimeFormat("en-GB", {
    timeZone,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const getPart = (type: string) =>
    Number(currentParts.find((part) => part.type === type)?.value ?? 0);
  const currentMinute =
    getPart("hour") * 60 + getPart("minute") + getPart("second") / 60;
  const todayTimes = getTimes(localNoon);
  const prayerTimes = [
    { name: "Fajr", prayerTime: todayTimes.fajr },
    { name: "Dhuhr", prayerTime: todayTimes.dhuhr },
    { name: "Asr", prayerTime: todayTimes.asr },
    { name: "Maghrib", prayerTime: todayTimes.maghrib },
    { name: "Isha", prayerTime: todayTimes.isha },
  ] as const;
  const rawPrayers = prayerTimes.map(({ name, prayerTime }) => {
    const time = formatter.format(prayerTime);
    const [hour, minute] = time.split(":").map(Number);
    return { name, minute: hour * 60 + minute, time };
  });
  const fajrMinute = rawPrayers[0].minute;
  const ishaMinute = rawPrayers[rawPrayers.length - 1].minute;
  const prayerRange = Math.max(1, ishaMinute - fajrMinute);
  const prayers: DailyPrayer[] = rawPrayers.map((prayer) => ({
    ...prayer,
    fraction: Math.min(
      1,
      Math.max(0, (prayer.minute - fajrMinute) / prayerRange),
    ),
  }));
  const nextPrayer = rawPrayers.find(
    (prayer) => prayer.minute > currentMinute,
  );

  let upcoming: UpcomingPrayer;
  if (nextPrayer) {
    upcoming = {
      name: nextPrayer.name,
      target: now.getTime() + (nextPrayer.minute - currentMinute) * 60_000,
      timeZone,
    };
  } else {
    const tomorrow = new Date(year, month - 1, day + 1, 12);
    const fajrTime = formatter.format(getTimes(tomorrow).fajr);
    const [hour, minute] = fajrTime.split(":").map(Number);
    const targetMinute = hour * 60 + minute;
    upcoming = {
      name: "Fajr",
      target:
        now.getTime() +
        (24 * 60 - currentMinute + targetMinute) * 60_000,
      timeZone,
    };
  }

  return {
    prayers,
    upcoming,
    sunFraction: Math.min(
      1,
      Math.max(0, (currentMinute - fajrMinute) / prayerRange),
    ),
  };
}

function formatCountdown(milliseconds: number, language: "ar" | "en") {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const hours = Math.floor(seconds / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const remainingSeconds = seconds % 60;
  const locale = language === "ar" ? "ar-EG" : "en";
  return [hours, minutes, remainingSeconds]
    .map((value) => String(value).padStart(2, "0"))
    .map((value) =>
      Number(value).toLocaleString(locale, { minimumIntegerDigits: 2 }),
    )
    .join(":");
}

function getDailyVerseReference(date: Date) {
  const utcDay = Math.floor(date.getTime() / 86_400_000);
  return dailyVerseReferences[utcDay % dailyVerseReferences.length];
}

function renderArabicWithHighlights(text: string) {
  return text
    .split(/([\u064B-\u065F\u0670\u06D6-\u06ED]+)/g)
    .map((part, index) =>
      index % 2 === 1 ? (
        <span key={index} className="mihrab-diacritic">
          {part}
        </span>
      ) : (
        part
      ),
    );
}

function getArcPosition(fraction: number) {
  const angle = Math.PI * (1 - fraction);
  return {
    x: 180 + 144 * Math.cos(angle),
    y: 152 - 116 * Math.sin(angle),
  };
}

export default function WorshipDashboard({ language, darkMode }: Props) {
  const [position, setPosition] = useState<Position | null>(null);
  const [positionError, setPositionError] = useState(false);
  const [now, setNow] = useState<Date | null>(null);
  const [selectedPrayer, setSelectedPrayer] = useState<PrayerName | null>(null);
  const [dailyVerse, setDailyVerse] = useState<DailyVerse | null>(null);
  const [verseLoading, setVerseLoading] = useState(true);
  const [verseError, setVerseError] = useState(false);
  const [verseRetryCount, setVerseRetryCount] = useState(0);
  const isArabic = language === "ar";
  const prefersReducedMotion = useReducedMotion();
  const minuteKey = now ? Math.floor(now.getTime() / 60_000) : 0;

  useEffect(() => {
    try {
      startTransition(() => setPosition(readPosition()));
    } catch (error) {
      console.error("Could not read the saved prayer-time location.", error);
      startTransition(() => setPositionError(true));
    }

    const refresh = () => {
      try {
        setPosition(readPosition());
        setPositionError(false);
      } catch (error) {
        console.error("Could not read the saved prayer-time location.", error);
        setPositionError(true);
      }
    };
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);

  useEffect(() => {
    const initialUpdate = window.setTimeout(() => setNow(new Date()), 0);
    const timer = window.setInterval(() => setNow(new Date()), 1000);
    return () => {
      window.clearTimeout(initialUpdate);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDailyVerse() {
      setVerseLoading(true);
      setVerseError(false);
      try {
        const reference = getDailyVerseReference(new Date());
        const response = await fetch(
          `https://api.alquran.cloud/v1/ayah/${encodeURIComponent(reference)}/editions/quran-uthmani,en.asad,en.transliteration`,
          { signal: controller.signal },
        );
        if (!response.ok) {
          throw new Error(
            `The daily Quran verse request failed with status ${response.status}.`,
          );
        }

        const result: unknown = await response.json();
        const verse = parseDailyVerse(result);
        if (!verse) {
          throw new Error("The daily Quran verse response was incomplete.");
        }
        setDailyVerse(verse);
      } catch (error) {
        if (controller.signal.aborted) return;
        console.error("Could not load the daily Quran verse.", error);
        setVerseError(true);
      } finally {
        if (!controller.signal.aborted) setVerseLoading(false);
      }
    }

    void loadDailyVerse();
    return () => controller.abort();
  }, [verseRetryCount]);

  const prayerResult = useMemo(() => {
    if (!position || minuteKey === 0) return { snapshot: null, failed: false };
    try {
      return {
        snapshot: getPrayerSnapshot(position, new Date(minuteKey * 60_000)),
        failed: false,
      };
    } catch (error) {
      console.error("Could not calculate the dashboard prayer times.", error);
      return { snapshot: null, failed: true };
    }
  }, [minuteKey, position]);

  const prayers = useMemo(() => {
    if (!prayerResult.snapshot) {
      return prayerOrder.map((name, index) => ({
        name,
        minute: 0,
        time: "—",
        fraction: index / (prayerOrder.length - 1),
      }));
    }

    const formatter = new Intl.DateTimeFormat(isArabic ? "ar-EG" : "en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
      timeZone: "UTC",
    });
    return prayerResult.snapshot.prayers.map((prayer) => ({
      ...prayer,
      time: formatter.format(new Date(prayer.minute * 60_000)),
    }));
  }, [isArabic, prayerResult.snapshot]);
  const activePrayer = prayerResult.snapshot?.upcoming.name ?? null;
  const selectedPrayerData =
    prayers.find((prayer) => prayer.name === selectedPrayer) ??
    prayers.find((prayer) => prayer.name === activePrayer) ??
    prayers[0];
  const sunPosition = getArcPosition(
    prayerResult.snapshot?.sunFraction ?? 0,
  );
  const dateLabel = now
    ? new Intl.DateTimeFormat(isArabic ? "ar-EG" : "en-US", {
        dateStyle: "full",
      }).format(now)
    : "";
  const transitionDuration = prefersReducedMotion ? 0 : 0.8;

  const selectPrayer = (name: PrayerName) => setSelectedPrayer(name);
  const handleMarkerKeyDown = (
    event: React.KeyboardEvent<SVGGElement>,
    name: PrayerName,
  ) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      selectPrayer(name);
    }
  };

  return (
    <section
      aria-label={isArabic ? "لوحة العبادة اليومية" : "Daily worship dashboard"}
      dir={isArabic ? "rtl" : "ltr"}
      className={`worship-dashboard${darkMode ? " worship-dashboard-night" : ""}`}
    >
      <header className="worship-dashboard-heading">
        <div>
          <p className="worship-eyebrow">
            {isArabic ? "إيقاع يومك" : "A daily rhythm"}
          </p>
          <h2>{isArabic ? "نورٌ لكل يوم" : "A little light, every day"}</h2>
        </div>
        <time dateTime={now?.toISOString()}>{dateLabel}</time>
      </header>

      <div className="worship-dashboard-stage">
        <motion.article
          className="mihrab-column"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: transitionDuration, ease: "easeOut" }}
        >
          <div className="mihrab-shell">
            <svg
              className="mihrab-ornament"
              viewBox="0 0 640 780"
              preserveAspectRatio="none"
              aria-hidden="true"
            >
              <defs>
                <clipPath id="daily-mihrab-clip" clipPathUnits="objectBoundingBox">
                  <path d="M0 1V.43C0 .27.1.22.28.16.39.12.44.07.5 0c.06.07.11.12.22.16C.9.22 1 .27 1 .43V1Z" />
                </clipPath>
                <mask id="daily-mihrab-border-mask" maskUnits="userSpaceOnUse">
                  <rect width="640" height="780" fill="black" />
                  <path
                    d="M30 760V345C30 200 112 155 206 112c60-28 86-55 114-88 28 33 54 60 114 88 94 43 176 88 176 233v415Z"
                    fill="white"
                  />
                  <path
                    d="M52 744V350c0-130 72-169 163-211 55-25 79-49 105-82 26 33 50 57 105 82 91 42 163 81 163 211v394Z"
                    fill="black"
                  />
                </mask>
                <pattern
                  id="daily-mihrab-stars"
                  width="72"
                  height="72"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="m36 3 7 25 25-16-16 25 25 7-25 7 16 25-25-16-7 25-7-25-25 16 16-25-25-7 25-7-16-25 25 16Z"
                    fill="none"
                    stroke="#C69C46"
                    strokeWidth="1.1"
                  />
                  <circle cx="36" cy="36" r="2" fill="#C69C46" />
                </pattern>
              </defs>
              <rect
                width="640"
                height="780"
                fill="url(#daily-mihrab-stars)"
                mask="url(#daily-mihrab-border-mask)"
                opacity=".34"
              />
              <path
                d="M30 760V345C30 200 112 155 206 112c60-28 86-55 114-88 28 33 54 60 114 88 94 43 176 88 176 233v415Z"
                fill="none"
                stroke="#C69C46"
                strokeWidth="2"
                opacity=".88"
              />
              <path
                d="M48 744V350c0-138 78-177 166-218 53-25 80-50 106-85 26 35 53 60 106 85 88 41 166 80 166 218v394Z"
                fill="none"
                stroke="#E4C37D"
                strokeWidth="1"
                opacity=".46"
              />
            </svg>

            <div className="mihrab-content">
              <span className="mihrab-emblem" aria-hidden="true">
                ۞
              </span>
              <p className="mihrab-label">
                {isArabic ? "آية اليوم" : "Verse for today"}
              </p>

              {verseLoading ? (
                <div
                  className="mihrab-loading"
                  role="status"
                  aria-live="polite"
                >
                  <span>{isArabic ? "جارٍ استحضار الآية…" : "Gathering today’s verse…"}</span>
                </div>
              ) : verseError || !dailyVerse ? (
                <div className="mihrab-error" role="alert">
                  <p>
                    {isArabic
                      ? "تعذّر تحميل آية اليوم. تحقّق من اتصالك وحاول مجددًا."
                      : "Today’s verse could not load. Check your connection and try again."}
                  </p>
                  <button
                    type="button"
                    onClick={() => setVerseRetryCount((count) => count + 1)}
                  >
                    {isArabic ? "إعادة المحاولة" : "Try again"}
                  </button>
                </div>
              ) : (
                <>
                  <p className="mihrab-verse-ar" lang="ar" dir="rtl">
                    {renderArabicWithHighlights(dailyVerse.arabic)}
                  </p>
                  <p className="mihrab-transliteration" lang="en" dir="ltr">
                    {dailyVerse.transliteration}
                  </p>
                  <blockquote className="mihrab-translation" lang="en" dir="ltr">
                    “{dailyVerse.translation}”
                  </blockquote>
                  <div className="mihrab-reference">
                    <span>
                      {dailyVerse.surah.number}.{" "}
                      {isArabic
                        ? dailyVerse.surah.name
                        : dailyVerse.surah.englishName}
                      {" · "}
                      {isArabic ? "آية" : "Verse"} {dailyVerse.verseNumber}
                    </span>
                    <Link href={`/surah/${dailyVerse.surah.number}`}>
                      {isArabic ? "اقرأ السورة" : "Read surah"}
                      <span aria-hidden="true"> ↗</span>
                    </Link>
                  </div>
                  <p className="mihrab-credit">
                    {isArabic
                      ? `الترجمة الإنجليزية: ${dailyVerse.translator}`
                      : `English translation: ${dailyVerse.translator}`}
                  </p>
                </>
              )}
            </div>
          </div>
        </motion.article>

        <motion.div
          className="celestial-column"
          initial={prefersReducedMotion ? false : { opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: transitionDuration,
            delay: prefersReducedMotion ? 0 : 0.12,
            ease: "easeOut",
          }}
        >
          <div className="celestial-panel">
            <div className="celestial-panel-heading">
              <div>
                <p className="worship-eyebrow">
                  {isArabic ? "مسار الشمس" : "The sun’s course"}
                </p>
                <h3>{isArabic ? "أوقات الصلاة" : "Prayer times"}</h3>
              </div>
              <span className="celestial-star" aria-hidden="true">
                ✧
              </span>
            </div>

            {prayerResult.snapshot ? (
              <div className="next-prayer">
                <div>
                  <p>{isArabic ? "الصلاة القادمة" : "Next prayer"}</p>
                  <h4>
                    {isArabic
                      ? prayerNames[prayerResult.snapshot.upcoming.name].ar
                      : prayerNames[prayerResult.snapshot.upcoming.name].en}
                  </h4>
                  <span>
                    {isArabic ? "موعدها" : "At"}{" "}
                    {new Intl.DateTimeFormat(isArabic ? "ar-EG" : "en", {
                      hour: "numeric",
                      minute: "2-digit",
                      hour12: true,
                      timeZone: prayerResult.snapshot.upcoming.timeZone,
                    }).format(new Date(prayerResult.snapshot.upcoming.target))}
                  </span>
                </div>
                <p className="prayer-countdown" aria-live="off">
                  {formatCountdown(
                    prayerResult.snapshot.upcoming.target - (now?.getTime() ?? 0),
                    language,
                  )}
                </p>
              </div>
            ) : (
              <div className="prayer-location-note">
                <p>
                  {prayerResult.failed
                    ? isArabic
                      ? "تعذّر حساب المواقيت المحفوظة."
                      : "The saved prayer times could not be calculated."
                    : positionError
                      ? isArabic
                        ? "تعذّرت قراءة موقعك المحفوظ."
                        : "Could not read your saved location."
                      : isArabic
                        ? "أضف موقعك لعرض مواقيت الصلاة بدقة."
                        : "Set your location to see accurate prayer times."}
                </p>
                <Link href="/prayer-times">
                  {isArabic ? "إعداد المواقيت" : "Set up prayer times"}
                  <span aria-hidden="true"> ↗</span>
                </Link>
              </div>
            )}

            <div className="celestial-arc-wrap">
              <svg
                className="celestial-arc"
                viewBox="0 0 360 200"
                role="group"
                aria-label={
                  isArabic
                    ? "مسار تفاعلي لأوقات الصلاة"
                    : "Interactive prayer-time horizon"
                }
              >
                <defs>
                  <linearGradient id="prayer-arc-gradient" x1="0" x2="1">
                    <stop offset="0" stopColor="#C69C46" stopOpacity=".18" />
                    <stop offset=".5" stopColor="#E8C77F" stopOpacity=".92" />
                    <stop offset="1" stopColor="#C69C46" stopOpacity=".18" />
                  </linearGradient>
                  <radialGradient id="prayer-sun-gradient">
                    <stop offset="0" stopColor="#FFF5D9" />
                    <stop offset=".62" stopColor="#E4BD6F" />
                    <stop offset="1" stopColor="#C69C46" stopOpacity=".55" />
                  </radialGradient>
                </defs>
                <path
                  d="M36 152A144 116 0 0 1 324 152"
                  fill="none"
                  stroke="rgba(226,205,158,.18)"
                  strokeWidth="2"
                />
                <motion.path
                  d="M36 152A144 116 0 0 1 324 152"
                  fill="none"
                  stroke="url(#prayer-arc-gradient)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  pathLength={1}
                  initial={false}
                  animate={{
                    pathLength: prayerResult.snapshot
                      ? prayerResult.snapshot.sunFraction
                      : 0,
                  }}
                  transition={{
                    duration: prefersReducedMotion ? 0 : 1,
                    ease: "easeInOut",
                  }}
                />
                {prayers.map((prayer) => {
                  const point = getArcPosition(prayer.fraction);
                  const selected =
                    selectedPrayerData?.name === prayer.name;
                  const active = activePrayer === prayer.name;
                  return (
                    <g
                      key={prayer.name}
                      className={`prayer-marker${selected ? " is-selected" : ""}${active ? " is-active" : ""}`}
                      role="button"
                      tabIndex={0}
                      aria-pressed={selected}
                      aria-label={`${prayerNames[prayer.name][language]}${prayer.time === "—" ? "" : `, ${prayer.time}`}`}
                      onClick={() => selectPrayer(prayer.name)}
                      onKeyDown={(event) =>
                        handleMarkerKeyDown(event, prayer.name)
                      }
                    >
                      {active && (
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="13"
                          className="prayer-marker-halo"
                        />
                      )}
                      <circle
                        cx={point.x}
                        cy={point.y}
                        r={selected ? 7 : 5}
                        className="prayer-marker-dot"
                      />
                      <text
                        x={point.x}
                        y={point.y + 24}
                        textAnchor="middle"
                        className="prayer-marker-label"
                      >
                        {prayerNames[prayer.name][language]}
                      </text>
                    </g>
                  );
                })}
                {prayerResult.snapshot && (
                  <>
                    <motion.circle
                      r="15"
                      className="prayer-sun-glow"
                      animate={{
                        cx: sunPosition.x,
                        cy: sunPosition.y,
                      }}
                      transition={{
                        duration: prefersReducedMotion ? 0 : 1,
                        ease: "easeInOut",
                      }}
                    />
                    <motion.circle
                      r="7"
                      fill="url(#prayer-sun-gradient)"
                      className="prayer-sun-core"
                      animate={{
                        cx: sunPosition.x,
                        cy: sunPosition.y,
                      }}
                      transition={{
                        duration: prefersReducedMotion ? 0 : 1,
                        ease: "easeInOut",
                      }}
                    />
                  </>
                )}
              </svg>
            </div>

            <div className="selected-prayer-caption" aria-live="polite">
              <span className="selected-prayer-spark" aria-hidden="true">
                ✦
              </span>
              <span>
                {selectedPrayerData
                  ? `${prayerNames[selectedPrayerData.name][language]} · ${selectedPrayerData.time}`
                  : ""}
              </span>
            </div>

            <div className="prayer-ledger" aria-label={isArabic ? "اختيار الصلاة" : "Choose a prayer"}>
              {prayers.map((prayer) => (
                <button
                  key={prayer.name}
                  type="button"
                  className={`prayer-ledger-item${selectedPrayerData?.name === prayer.name ? " is-selected" : ""}`}
                  aria-pressed={selectedPrayerData?.name === prayer.name}
                  onClick={() => selectPrayer(prayer.name)}
                >
                  <span>{prayerNames[prayer.name][language]}</span>
                  <strong>{prayer.time}</strong>
                </button>
              ))}
            </div>

            <p className="prayer-method">
              {isArabic
                ? "حساب رابطة العالم الإسلامي · الشافعي"
                : "Muslim World League · Shafi"}
            </p>
          </div>
        </motion.div>
      </div>

      <nav
        className="dashboard-portals"
        aria-label={isArabic ? "أبواب سريعة" : "Quick access"}
      >
        {quickLinks.map((item) => (
          <Link key={item.href} href={item.href} className="dashboard-portal">
            <span className="dashboard-portal-icon" aria-hidden="true">
              {item.icon}
            </span>
            <span>{isArabic ? item.ar : item.en}</span>
            <span className="dashboard-portal-arrow" aria-hidden="true">
              ↗
            </span>
          </Link>
        ))}
      </nav>
    </section>
  );
}

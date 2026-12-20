"use client";

import { useMemo, useState } from "react";
import { useAppSetting } from "@/lib/app-settings";

const events: Record<string, { ar: string; en: string }> = {
  "1-1": { ar: "بداية السنة الهجرية", en: "Islamic New Year" },
  "1-10": { ar: "عاشوراء", en: "Ashura" },
  "9-1": { ar: "بداية رمضان", en: "Beginning of Ramadan" },
  "10-1": { ar: "عيد الفطر", en: "Eid al-Fitr" },
  "12-9": { ar: "يوم عرفة", en: "Day of Arafah" },
  "12-10": { ar: "عيد الأضحى", en: "Eid al-Adha" },
};

function hijriParts(date: Date) {
  const parts = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
    month: "numeric",
    day: "numeric",
    year: "numeric",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  return { month: get("month"), day: get("day"), year: get("year") };
}

export default function IslamicCalendar() {
  const [language] = useAppSetting("language");
  const arabic = language === "ar";
  const [month, setMonth] = useState(() => {
    const now = new Date();
    return { year: now.getFullYear(), month: now.getMonth() };
  });
  const dates = useMemo(() => {
    const length = new Date(month.year, month.month + 1, 0, 12).getDate();
    return Array.from({ length }, (_, index) => {
      const date = new Date(month.year, month.month, index + 1, 12);
      const hijri = hijriParts(date);
      return { date, hijri, event: events[`${hijri.month}-${hijri.day}`] };
    });
  }, [month]);
  const firstDay = new Date(month.year, month.month, 1, 12).getDay();
  const locale = arabic ? "ar" : "en";
  const supported = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura").resolvedOptions().calendar === "islamic-umalqura";
  const now = new Date();
  const dateFormatter = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" });
  const hijriFormatter = new Intl.DateTimeFormat(`${locale}-u-ca-islamic-umalqura`, {
    day: "numeric", month: "long", year: "numeric",
  });
  const weekdays = Array.from({ length: 7 }, (_, index) =>
    new Intl.DateTimeFormat(locale, { weekday: "short" }).format(new Date(2023, 0, 1 + index, 12)),
  );
  const moveMonth = (delta: number) => {
    const next = new Date(month.year, month.month + delta, 1, 12);
    setMonth({ year: next.getFullYear(), month: next.getMonth() });
  };

  return (
    <main className="calendar-page" dir={arabic ? "rtl" : "ltr"} lang={language}>
      <div className="calendar-container">
        <header className="calendar-hero ornate-panel">
          <p>{arabic ? "الأيام والمناسبات" : "Days and occasions"}</p>
          <h1>{arabic ? "التقويم الهجري" : "Islamic calendar"}</h1>
          <p>{arabic ? "التواريخ الهجرية محسوبة وفق تقويم أم القرى، وقد تختلف باختلاف رؤية الهلال والإعلانات المحلية." : "Hijri dates are calculated using the Umm al-Qura calendar. Local moon sightings and announcements may differ."}</p>
        </header>
        {!supported ? <p role="alert">{arabic ? "التقويم الهجري غير مدعوم في هذا المتصفح." : "The Hijri calendar is not supported by this browser."}</p> : (
        <section className="calendar-panel ornate-panel" aria-label={arabic ? "التقويم الشهري" : "Monthly calendar"}>
          <div className="calendar-heading">
            <button type="button" onClick={() => moveMonth(-1)} aria-label={arabic ? "الشهر السابق" : "Previous month"}>‹</button>
            <div>
              <h2 aria-live="polite">{dateFormatter.format(dates[0].date)}</h2>
              <p>{hijriFormatter.format(dates[0].date)} – {hijriFormatter.format(dates[dates.length - 1].date)}</p>
            </div>
            <button type="button" onClick={() => moveMonth(1)} aria-label={arabic ? "الشهر التالي" : "Next month"}>›</button>
          </div>
          <div className="calendar-grid">
            {weekdays.map((day, index) => <div className="calendar-weekday" key={index}>{day}</div>)}
            {Array.from({ length: firstDay }, (_, index) => <div key={`empty-${index}`} aria-hidden="true" />)}
            {dates.map(({ date, hijri, event }) => {
              const isToday = date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth() && date.getDate() === now.getDate();
              return (
                <div className={`calendar-day${isToday ? " is-today" : ""}${event ? " has-event" : ""}`} key={date.getDate()} aria-label={`${date.toLocaleDateString(locale, { dateStyle: "full" })}, ${hijriFormatter.format(date)}${event ? `, ${event[language]}` : ""}`}>
                  <span>{date.getDate().toLocaleString(locale)}</span>
                  <span className="calendar-hijri">{hijri.day.toLocaleString(locale)}</span>
                  {event && <span className="calendar-event">{event[language]}</span>}
                </div>
              );
            })}
          </div>
          <p className="calendar-key">{arabic ? "الرقم الكبير ميلادي، والصغير هجري." : "Large numbers are Gregorian; smaller numbers are Hijri."}</p>
          <h3>{arabic ? "مناسبات هذا الشهر" : "Occasions this month"}</h3>
          {dates.some((day) => day.event) ? (
            <ul className="calendar-events">{dates.filter((day) => day.event).map(({ date, event }) => (
              <li key={date.getDate()}><strong>{event?.[language]}</strong> — {date.toLocaleDateString(locale, { day: "numeric", month: "long" })}</li>
            ))}</ul>
          ) : <p>{arabic ? "لا توجد مناسبات مدرجة لهذا الشهر." : "No listed occasions this month."}</p>}
        </section>
        )}
      </div>
    </main>
  );
}

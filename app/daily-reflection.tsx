"use client";

import { dailyIndex, reflections } from "@/lib/daily-content";
import { useLocalDay } from "@/lib/use-local-day";
import type { Language } from "@/lib/app-settings";

export default function DailyReflection({ language }: { language: Language }) {
  const day = useLocalDay();
  const arabic = language === "ar";
  const reflection = day ? reflections[dailyIndex(day, reflections.length)] : null;
  return (
    <section className="daily-reflection ornate-panel" lang={language} dir={arabic ? "rtl" : "ltr"} aria-label={arabic ? "تأمل اليوم" : "Daily reflection"}>
      <p className="daily-reflection-eyebrow">{arabic ? "وقفة مع القرآن" : "A moment with the Quran"}</p>
      <h2>{arabic ? "تأمل اليوم" : "Daily reflection"}</h2>
      {reflection ? (
        <>
          <p className="daily-reflection-verse" lang="ar" dir="rtl">{reflection.arabic}</p>
          {!arabic && <p><strong>Meaning (summary): </strong>{reflection.meaning}</p>}
          <p className="daily-reflection-prompt">{reflection.prompt[language]}</p>
          <a href={`https://quran.com/${reflection.surah}/${reflection.ayah}`} target="_blank" rel="noreferrer">
            {arabic ? `القرآن ${reflection.surah}:${reflection.ayah}، مقتطف` : `Quran ${reflection.surah}:${reflection.ayah}, excerpt`} ↗
          </a>
        </>
      ) : <p>{arabic ? "جارٍ إعداد تأمل اليوم…" : "Preparing today's reflection…"}</p>}
    </section>
  );
}

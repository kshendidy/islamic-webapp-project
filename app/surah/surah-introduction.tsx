"use client";

import { surahIntroductions } from "@/lib/surah-introductions";

type Props = {
  number: number;
  revelationLabel: string;
  language: "ar" | "en";
  darkMode: boolean;
};

export default function SurahIntroduction({ number, revelationLabel, language, darkMode }: Props) {
  const arabic = language === "ar";
  const introduction = surahIntroductions[number - 1];

  return (
    <details className={`reader-panel surah-introduction mb-8 rounded-[28px] ${darkMode ? "reader-panel-dark" : ""}`}>
      <summary>{arabic ? "مقدمة السورة وموضوعاتها" : "Surah introduction and themes"}</summary>
      <div className="surah-introduction-content">
        {introduction ? (
          <>
            <h2>{arabic ? "لمحة وموضوعات" : "Overview and themes"}</h2>
            <p>{introduction[language]}</p>
            <h3>{arabic ? "آيات للتأمل" : "Passages to explore"}</h3>
            <div className="surah-introduction-links">
              {introduction.verses.map((verse) => (
                <a key={verse} href={`https://quran.com/${number}/${verse}`} target="_blank" rel="noreferrer">
                  {arabic ? "القرآن" : "Quran"} {number}:{verse} ↗
                </a>
              ))}
            </div>
          </>
        ) : (
          <p role="alert">{arabic ? "مقدمة هذه السورة غير متاحة حاليًا." : "This surah's introduction is currently unavailable."}</p>
        )}
        <h3>{arabic ? "تصنيف النزول" : "Revelation classification"}</h3>
        <p>{revelationLabel}. {arabic
          ? "يرتبط التصنيف المكي والمدني عادةً بما قبل الهجرة أو بعدها، وقد يختلف العلماء في بعض السور أو الآيات."
          : "Meccan and Medinan generally refer to before or after the Hijrah; scholars may differ about some surahs or verses."}</p>
        <p className="surah-introduction-source">
          {arabic ? "مصدر بيانات التصنيف: " : "Classification metadata: "}
          <a href="https://alquran.cloud/api" target="_blank" rel="noreferrer">AlQuran Cloud ↗</a>
          {" · "}
          <a href={`https://quran.com/${number}/info`} target="_blank" rel="noreferrer">
            {arabic ? "مزيد من المعلومات في Quran.com" : "Further background at Quran.com"} ↗
          </a>
        </p>
      </div>
    </details>
  );
}

"use client";

import { useEffect, useState } from "react";
import { gardenStage, parseGardenProgress, type GardenProgress } from "@/lib/creative-garden";
import { words } from "./content";
import styles from "./creative.module.css";

const storageKey = "quran-vocabulary-garden-v1";
const wordIds = words.map((word) => word.arabic);
const plants = ["🌱", "🌿", "🌳", "🌸"];

export default function CreativeGarden({ ar }: { ar: boolean }) {
  const [progress, setProgress] = useState<GardenProgress | null>(null);
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [error, setError] = useState(false);

  useEffect(() => {
    function load() {
      try {
        setProgress(parseGardenProgress(localStorage.getItem(storageKey), wordIds));
        setError(false);
      } catch (failure) {
        console.error("Could not load vocabulary garden.", failure);
        setProgress(null);
        setError(true);
      }
    }
    load();
    window.addEventListener("storage", load);
    return () => window.removeEventListener("storage", load);
  }, []);

  function review(word: string) {
    if (!progress) return;
    const count = progress[word] ?? 0;
    if (count >= 1000000) return;
    const next = { ...progress, [word]: count + 1 };
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setProgress(next);
      setRevealed((current) => ({ ...current, [word]: false }));
      setError(false);
    } catch (failure) {
      console.error("Could not save vocabulary garden.", failure);
      setError(true);
    }
  }

  return <>
    <p className={styles.intro}>{ar ? "تأمل الكلمة، اكشف معناها، ثم سجّل مراجعتها لتنمو نبتتها. كل مراجعتين مرحلة جديدة. تُحفظ حديقتك على هذا الجهاز فقط وقد تُفقد عند حذف بيانات المتصفح." : "Consider each word, reveal its meaning, then record a review to grow its plant. Every two reviews bring a new stage. Your garden stays on this device and may be lost if browser data is cleared."}</p>
    {error && <p role="alert" className={styles.error}>{ar ? "تعذر قراءة أو حفظ الحديقة. تحقق من إعدادات تخزين المتصفح." : "Could not read or save your garden. Check your browser storage settings."}</p>}
    <div className={styles.grid}>
      {words.map((word) => {
        const count = progress?.[word.arabic] ?? 0;
        const stage = gardenStage(count);
        return <article className={styles.card} key={word.arabic}>
          <span className={styles.plant} aria-hidden="true">{plants[stage]}</span>
          <p className={styles.plantWord} lang="ar" dir="rtl">{word.arabic}</p>
          <p dir="ltr">{word.reading}</p>
          <p>{ar ? "المراجعات" : "Reviews"}: {count} · {ar ? "مرحلة النمو" : "Growth stage"} {stage + 1}/4</p>
          <div className={styles.controls}>
            <button type="button" className={styles.button} aria-expanded={!!revealed[word.arabic]} onClick={() => setRevealed((current) => ({ ...current, [word.arabic]: !current[word.arabic] }))}>{revealed[word.arabic] ? (ar ? "إخفاء المعنى" : "Hide meaning") : (ar ? "اكشف المعنى" : "Reveal meaning")}</button>
            <button type="button" className={styles.button} disabled={!progress || !revealed[word.arabic] || count >= 1000000} onClick={() => review(word.arabic)}>{ar ? "سجّل المراجعة" : "Record review"}</button>
          </div>
          {revealed[word.arabic] && <p role="status">{ar ? word.meaning.ar : word.meaning.en} · {ar ? "الجذر" : "Root"}: <span lang="ar" dir="rtl">{word.root}</span></p>}
          <a href={`https://quran.com/${word.verse[0]}/${word.verse[1]}`} target="_blank" rel="noreferrer">Quran.com {word.verse[0]}:{word.verse[1]} ↗</a>
        </article>;
      })}
    </div>
  </>;
}

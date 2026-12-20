"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useAppSetting } from "@/lib/app-settings";
import { dailyIndex, ramadanDuas } from "@/lib/daily-content";
import { ramadanReadingCount, relevantRamadanYear } from "@/lib/ramadan";
import { readReadingPlan, type ReadingPlan } from "@/lib/reading-plan";
import { useLocalDay } from "@/lib/use-local-day";
import DailyReflection from "../daily-reflection";

type RamadanRecord = { fastedDays: number[]; pageGoal: number };
type LoadedRecord = { year: number; record: RamadanRecord };

const storageKey = (year: number) => `quran-ramadan-${year}-v1`;
const initialRecord: RamadanRecord = { fastedDays: [], pageGoal: 604 };

function readRecord(year: number): RamadanRecord {
  const raw = localStorage.getItem(storageKey(year));
  if (raw === null) return initialRecord;
  const value: unknown = JSON.parse(raw);
  if (
    typeof value !== "object" || value === null ||
    !("fastedDays" in value) || !Array.isArray(value.fastedDays) ||
    !value.fastedDays.every((day: unknown): day is number => typeof day === "number" && Number.isInteger(day) && day >= 1 && day <= 30) ||
    !("pageGoal" in value) || typeof value.pageGoal !== "number" || !Number.isInteger(value.pageGoal) ||
    value.pageGoal < 1 || value.pageGoal > 10000
  ) {
    throw new Error("Invalid saved Ramadan record.");
  }
  return { fastedDays: [...new Set(value.fastedDays)], pageGoal: value.pageGoal };
}

export default function RamadanCompanion() {
  const [language] = useAppSetting("language");
  const arabic = language === "ar";
  const day = useLocalDay();
  const [selectedYear, setSelectedYear] = useState<number | null>(null);
  const [loaded, setLoaded] = useState<LoadedRecord | null>(null);
  const [goalDraft, setGoalDraft] = useState("");
  const [storageError, setStorageError] = useState(false);
  const [goalError, setGoalError] = useState(false);
  const [plan, setPlan] = useState<ReadingPlan | null>(null);
  const [planError, setPlanError] = useState(false);

  const defaultYear = useMemo(() => {
    if (!day) return null;
    try {
      const [year, month, date] = day.split("-").map(Number);
      return relevantRamadanYear(new Date(year, month - 1, date, 12));
    } catch (error) {
      console.error("Could not calculate the Ramadan year.", error);
      return null;
    }
  }, [day]);
  const year = selectedYear ?? defaultYear;
  const record = loaded?.year === year ? loaded.record : null;
  const dua = day ? ramadanDuas[dailyIndex(day, ramadanDuas.length)] : null;

  useEffect(() => {
    if (year === null) return;
    const refresh = () => {
      try {
        const next = readRecord(year);
        setLoaded({ year, record: next });
        setGoalDraft(String(next.pageGoal));
        setStorageError(false);
      } catch (error) {
        console.error("Could not load the Ramadan record.", error);
        setLoaded(null);
        setStorageError(true);
      }
    };
    refresh();
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, [year]);

  useEffect(() => {
    const refresh = () => {
      try {
        setPlan(readReadingPlan());
        setPlanError(false);
      } catch (error) {
        console.error("Could not load Quran reading progress.", error);
        setPlan(null);
        setPlanError(true);
      }
    };
    refresh();
    window.addEventListener("quran-reading-plan-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("quran-reading-plan-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const pages = useMemo(() => {
    if (!plan || year === null || defaultYear === null) return null;
    return ramadanReadingCount(plan.readingDays, year);
  }, [plan, year, defaultYear]);

  function saveRecord(next: RamadanRecord) {
    if (year === null) return;
    try {
      localStorage.setItem(storageKey(year), JSON.stringify(next));
      setLoaded({ year, record: next });
      setStorageError(false);
    } catch (error) {
      console.error("Could not save the Ramadan record.", error);
      setStorageError(true);
    }
  }

  function toggleDay(dayNumber: number) {
    if (!record) return;
    const fastedDays = record.fastedDays.includes(dayNumber)
      ? record.fastedDays.filter((day) => day !== dayNumber)
      : [...record.fastedDays, dayNumber].sort((a, b) => a - b);
    saveRecord({ ...record, fastedDays });
  }

  function saveGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!record || !/^\d+$/.test(goalDraft) || Number(goalDraft) < 1 || Number(goalDraft) > 10000) {
      setGoalError(true);
      return;
    }
    setGoalError(false);
    saveRecord({ ...record, pageGoal: Number(goalDraft) });
  }

  return (
    <main className="calendar-page" lang={language} dir={arabic ? "rtl" : "ltr"}>
      <div className="calendar-container ramadan-container">
        <header className="calendar-hero ornate-panel">
          <p>{arabic ? "خطواتك في الشهر الكريم" : "Your companion for the blessed month"}</p>
          <h1>{arabic ? "رفيق رمضان" : "Ramadan companion"}</h1>
          <p>{arabic ? "تابع صيامك وقراءتك، وخذ لحظة للدعاء والتأمل." : "Track your fasts and Quran reading, and take a moment for dua and reflection."}</p>
        </header>

        <DailyReflection language={language} />

        <section className="ramadan-panel ornate-panel" aria-labelledby="ramadan-tracker-title">
          <div className="ramadan-heading">
            <div>
              <p className="ramadan-eyebrow">{arabic ? "محفوظ على هذا الجهاز فقط" : "Stored only on this device"}</p>
              <h2 id="ramadan-tracker-title">{arabic ? "متابعة الصيام" : "Fasting tracker"}</h2>
            </div>
            {year !== null && <div className="ramadan-year">
              <button type="button" onClick={() => setSelectedYear(year - 1)} aria-label={arabic ? "السنة الهجرية السابقة" : "Previous Hijri year"}>‹</button>
              <strong>{year} {arabic ? "هـ" : "AH"}</strong>
              <button type="button" onClick={() => setSelectedYear(year + 1)} aria-label={arabic ? "السنة الهجرية التالية" : "Next Hijri year"}>›</button>
            </div>}
          </div>
          <p>{arabic ? "اختر الأيام التي تريد تسجيل صيامها؛ اضغط مجددًا لإلغاء الاختيار. الأيام غير المحددة ليست حكمًا على صيامك." : "Mark the days you choose to record as fasted; select again to undo. Unmarked days do not indicate whether you fasted."}</p>
          <p>{arabic ? "السنة الافتراضية وفق تقويم أم القرى الحسابي. قد يبدأ رمضان محليًا في يوم مختلف ويكون ٢٩ أو ٣٠ يومًا؛ استخدم الأرقام حسب إعلانك المحلي." : "The default year uses the calculated Umm al-Qura calendar. Local Ramadan dates may differ and the month may have 29 or 30 days; use the numbers according to your local announcement."}</p>
          {day && defaultYear === null && <p role="alert">{arabic ? "تقويم أم القرى غير مدعوم في هذا المتصفح." : "The Umm al-Qura calendar is not supported in this browser."}</p>}
          {storageError && <p className="ramadan-error" role="alert">{arabic ? "تعذّر تحميل أو حفظ بيانات رمضان على هذا الجهاز." : "Could not load or save Ramadan data on this device."}</p>}
          {year !== null && (
            <>
              <p className="ramadan-count" aria-live="polite">{arabic ? `الأيام المسجلة: ${record?.fastedDays.length ?? "…"}` : `Days marked: ${record?.fastedDays.length ?? "…"}`}</p>
              <div className="ramadan-day-grid" role="group" aria-label={arabic ? "أيام رمضان" : "Ramadan days"}>
                {Array.from({ length: 30 }, (_, index) => {
                  const number = index + 1;
                  const checked = record?.fastedDays.includes(number) ?? false;
                  return <button key={number} type="button" disabled={!record} aria-pressed={checked} aria-label={arabic ? `اليوم ${number}` : `Day ${number}`} onClick={() => toggleDay(number)}>{number.toLocaleString(arabic ? "ar" : "en")}</button>;
                })}
              </div>
            </>
          )}
        </section>

        <section className="ramadan-panel ornate-panel" aria-labelledby="ramadan-goal-title">
          <p className="ramadan-eyebrow">{arabic ? "هدفك الشخصي" : "Your personal goal"}</p>
          <h2 id="ramadan-goal-title">{arabic ? "هدف قراءة القرآن" : "Quran reading goal"}</h2>
          <p>{arabic ? "يُحتسب عدد الصفحات التي فُتحت في المصحف كل يوم خلال رمضان المحسوب؛ قد تتكرر الصفحة في أيام مختلفة. السجل محلي وتحتفظ خطة القراءة بآخر ٣٦٥ يومًا." : "Counts Mushaf pages opened each day during calculated Ramadan; a page can count again on a different day. Records stay on this device, and the reading plan retains the most recent 365 days."}</p>
          <form className="ramadan-goal-form" onSubmit={saveGoal}>
            <label htmlFor="ramadan-page-goal">{arabic ? "هدف الصفحات" : "Page goal"}</label>
            <input id="ramadan-page-goal" type="number" min="1" max="10000" required value={goalDraft} disabled={!record} onChange={(event) => setGoalDraft(event.target.value)} />
            <button type="submit" disabled={!record}>{arabic ? "حفظ الهدف" : "Save goal"}</button>
          </form>
          {goalError && <p className="ramadan-error" role="alert">{arabic ? "أدخل هدفًا من ١ إلى ١٠٠٠٠ صفحة." : "Enter a goal from 1 to 10,000 pages."}</p>}
          {planError && <p className="ramadan-error" role="alert">{arabic ? "تعذّر تحميل تقدم القراءة." : "Could not load reading progress."}</p>}
          {record && pages !== null && <>
            <p className="ramadan-count">{arabic ? `${pages} من ${record.pageGoal} صفحة مفتوحة` : `${pages} of ${record.pageGoal} pages opened`}</p>
            <progress value={Math.min(pages, record.pageGoal)} max={record.pageGoal} aria-label={arabic ? "تقدم هدف القراءة" : "Reading goal progress"} />
          </>}
          <p><Link href="/mushaf">{arabic ? "افتح المصحف" : "Open the Mushaf"} ↗</Link> · <Link href="/reading-plan">{arabic ? "خطة القراءة" : "Reading plan"} ↗</Link></p>
        </section>

        <section className="ramadan-panel ornate-panel" aria-labelledby="ramadan-dua-title">
          <p className="ramadan-eyebrow">{arabic ? "دعاء قرآني متجدد" : "A daily Quranic supplication"}</p>
          <h2 id="ramadan-dua-title">{arabic ? "دعاء اليوم" : "Today's dua"}</h2>
          <p>{arabic ? "دعاء قرآني يتغير يوميًا، ويمكن الدعاء به في أي يوم." : "A Quranic supplication that changes daily and can be used on any day."}</p>
          {dua && <>
            <p className="daily-reflection-verse" lang="ar" dir="rtl">{dua.arabic}</p>
            {!arabic && <p><strong>Meaning (summary): </strong>{dua.meaning}</p>}
            <p><a href={`https://quran.com/${dua.surah}/${dua.ayah}`} target="_blank" rel="noreferrer">{arabic ? `القرآن ${dua.surah}:${dua.ayah}، مقتطف` : `Quran ${dua.surah}:${dua.ayah}, excerpt`} ↗</a></p>
          </>}
        </section>
      </div>
    </main>
  );
}

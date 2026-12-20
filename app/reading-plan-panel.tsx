"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  DEFAULT_READING_PLAN,
  getLocalDateKey,
  readReadingPlan,
  type ReadingPlan,
  writeReadingPlan,
} from "@/lib/reading-plan";

type Props = {
  language: "ar" | "en";
  darkMode: boolean;
};

const goalOptions = [1, 2, 4, 6, 8, 10];

export default function ReadingPlanPanel({ language, darkMode }: Props) {
  const isArabic = language === "ar";
  const [plan, setPlan] = useState<ReadingPlan>(DEFAULT_READING_PLAN);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState("");
  const today = getLocalDateKey(new Date());
  const todayPages = plan.readingDays[today]?.length ?? 0;
  const streak = useMemo(() => {
    let days = 0;
    const cursor = new Date();
    if ((plan.readingDays[getLocalDateKey(cursor)]?.length ?? 0) < plan.dailyGoal) {
      cursor.setDate(cursor.getDate() - 1);
    }
    while ((plan.readingDays[getLocalDateKey(cursor)]?.length ?? 0) >= plan.dailyGoal) {
      days += 1;
      cursor.setDate(cursor.getDate() - 1);
    }
    return days;
  }, [plan]);
  const progress = Math.min(100, Math.round((todayPages / plan.dailyGoal) * 100));

  useEffect(() => {
    const refresh = () => {
      try {
        setPlan(readReadingPlan());
        setError("");
      } catch (loadError) {
        console.error("Could not read the Quran reading plan.", loadError);
        setError(isArabic ? "تعذّر تحميل خطة القراءة." : "Could not load the reading plan.");
      }
      setReady(true);
    };
    refresh();
    window.addEventListener("quran-reading-plan-updated", refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener("quran-reading-plan-updated", refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [isArabic]);

  useEffect(() => {
    if (!ready || !plan.reminderEnabled || !("Notification" in window)) return;
    const sendReminder = () => {
      try {
        const now = new Date();
        const day = getLocalDateKey(now);
        const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
        if (
          currentTime !== plan.reminderTime ||
          (plan.readingDays[day]?.length ?? 0) >= plan.dailyGoal ||
          localStorage.getItem("quran-reading-reminder-last-shown") === day ||
          Notification.permission !== "granted"
        ) {
          return;
        }
        new Notification(isArabic ? "وقت قراءة القرآن" : "Time for your Quran reading", {
          body: isArabic
            ? `هدفك اليوم ${plan.dailyGoal} صفحات.`
            : `Your goal is ${plan.dailyGoal} pages today.`,
          tag: `quran-reading-${day}`,
        });
        localStorage.setItem("quran-reading-reminder-last-shown", day);
      } catch (notificationError) {
        console.error("Could not send the Quran reading reminder.", notificationError);
        setError(isArabic ? "تعذّر إرسال تذكير القراءة." : "Could not send the reading reminder.");
      }
    };
    sendReminder();
    const timer = window.setInterval(sendReminder, 30_000);
    return () => window.clearInterval(timer);
  }, [isArabic, plan, ready]);

  const updatePlan = (changes: Partial<ReadingPlan>) => {
    const next = { ...plan, ...changes };
    try {
      writeReadingPlan(next);
      setPlan(next);
      setError("");
    } catch (saveError) {
      console.error("Could not save the Quran reading plan.", saveError);
      setError(isArabic ? "تعذّر حفظ إعدادات الخطة على هذا الجهاز." : "Could not save plan settings on this device.");
    }
  };

  const setReminderEnabled = async (enabled: boolean) => {
    try {
      if (enabled && !("Notification" in window)) {
        setError(isArabic ? "التذكيرات غير مدعومة في هذا المتصفح." : "Reminders are not supported in this browser.");
        return;
      }
      if (enabled && Notification.permission !== "granted") {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
          setError(isArabic ? "لم يتم السماح بإشعارات التذكير." : "Reminder notifications were not allowed.");
          return;
        }
      }
      updatePlan({ reminderEnabled: enabled });
    } catch (permissionError) {
      console.error("Could not request permission for Quran reading reminders.", permissionError);
      setError(isArabic ? "تعذّر إعداد إشعارات التذكير." : "Could not set up reminder notifications.");
    }
  };

  const cardStyle = darkMode
    ? "border-slate-700 bg-slate-800/90 text-slate-100"
    : "border-amber-200 bg-white/90 text-amber-950";

  return (
    <section
      aria-labelledby="reading-plan-heading"
      dir={isArabic ? "rtl" : "ltr"}
      className={`mb-8 rounded-[28px] border p-5 shadow-sm sm:p-7 ${cardStyle}`}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-bold uppercase tracking-wide text-amber-700">
            {isArabic ? "خطة قراءة مرنة" : "A gentle reading plan"}
          </p>
          <h2 id="reading-plan-heading" className="mt-1 text-2xl font-black">
            {isArabic ? "اجعل القراءة عادة" : "Build a steady habit"}
          </h2>
          <p className={`mt-2 max-w-2xl text-sm leading-6 ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
            {isArabic
              ? "يُسجّل التطبيق صفحات المصحف التي تفتحها على هذا الجهاز فقط."
              : "Pages you open are counted on this device only."}
          </p>
        </div>
        <Link
          href="/reading-plan"
          className="rounded-full border border-amber-300 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-50"
        >
          {isArabic ? "تفاصيل الخطة" : "Plan details"}
        </Link>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-[1fr_auto] md:items-end">
        <div>
          <label htmlFor="daily-reading-goal" className="mb-2 block text-sm font-bold">
            {isArabic ? "هدف الصفحات اليومي" : "Daily page goal"}
          </label>
          <select
            id="daily-reading-goal"
            value={plan.dailyGoal}
            onChange={(event) => updatePlan({ dailyGoal: Number(event.target.value) })}
            className={`w-full rounded-xl border px-3 py-2.5 sm:max-w-xs ${darkMode ? "border-slate-600 bg-slate-900" : "border-amber-200 bg-amber-50"}`}
          >
            {goalOptions.map((goal) => (
              <option key={goal} value={goal}>
                {goal} {isArabic ? "صفحات" : goal === 1 ? "page" : "pages"}
              </option>
            ))}
          </select>
        </div>
        <div className="text-sm">
          <p className="font-bold">
            {isArabic ? `اليوم: ${todayPages} من ${plan.dailyGoal} صفحات` : `Today: ${todayPages} of ${plan.dailyGoal} pages`}
          </p>
          <p className={`mt-1 ${darkMode ? "text-slate-300" : "text-slate-600"}`}>
            {isArabic
              ? `سلسلة الأيام: ${streak} · أتممت ${plan.readPages.length} من 604 صفحة`
              : `${streak}-day streak · ${plan.readPages.length} of 604 pages explored`}
          </p>
        </div>
      </div>

      <div
        className={`mt-4 h-3 overflow-hidden rounded-full ${darkMode ? "bg-slate-700" : "bg-amber-100"}`}
        role="progressbar"
        aria-label={isArabic ? "تقدم هدف القراءة اليومي" : "Daily reading goal progress"}
        aria-valuemin={0}
        aria-valuemax={plan.dailyGoal}
        aria-valuenow={Math.min(todayPages, plan.dailyGoal)}
      >
        <div
          className="h-full rounded-full bg-amber-700 transition-[width]"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-2 text-sm font-semibold">
          <input
            type="checkbox"
            checked={plan.reminderEnabled}
            onChange={(event) => void setReminderEnabled(event.target.checked)}
            className="accent-amber-700"
          />
          {isArabic ? "تذكير يومي" : "Daily reminder"}
        </label>
        <input
          type="time"
          value={plan.reminderTime}
          onChange={(event) => updatePlan({ reminderTime: event.target.value })}
          aria-label={isArabic ? "وقت التذكير" : "Reminder time"}
          disabled={!plan.reminderEnabled}
          className={`rounded-lg border px-2 py-1 text-sm disabled:opacity-50 ${darkMode ? "border-slate-600 bg-slate-900" : "border-amber-200 bg-white"}`}
        />
        <span className={`text-xs ${darkMode ? "text-slate-400" : "text-slate-500"}`}>
          {isArabic
            ? "يعمل التذكير عندما يكون التطبيق مفتوحًا."
            : "Reminders run while the app is open."}
        </span>
      </div>
      {error && <p className="mt-3 text-sm text-red-600" role="alert">{error}</p>}
    </section>
  );
}

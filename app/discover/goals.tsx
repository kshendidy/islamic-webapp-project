"use client";

import { startTransition, useEffect, useState } from "react";
import styles from "./discover.module.css";

type Goal = { id: string; text: string; done: boolean };
const GOALS_KEY = "quran-good-deed-goals";

function readGoals(): Goal[] {
  const raw = localStorage.getItem(GOALS_KEY);
  if (raw === null) return [];
  const parsed: unknown = JSON.parse(raw);
  if (!Array.isArray(parsed) || !parsed.every((item: unknown) =>
    typeof item === "object" && item !== null &&
    "id" in item && typeof item.id === "string" &&
    "text" in item && typeof item.text === "string" &&
    "done" in item && typeof item.done === "boolean"
  )) {
    throw new Error("Stored goals have an invalid format.");
  }
  return parsed;
}

export default function Goals({ ar }: { ar: boolean }) {
  const [goals, setGoals] = useState<Goal[]>([]);
  const [text, setText] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState(false);

  useEffect(() => {
    const load = () => {
      try {
        const next = readGoals();
        startTransition(() => { setGoals(next); setLoaded(true); setError(false); });
      } catch (cause) {
        console.error("Could not load good-deed goals.", cause);
        startTransition(() => { setLoaded(false); setError(true); });
      }
    };
    load();
    const onStorage = (event: StorageEvent) => { if (event.key === GOALS_KEY || event.key === null) load(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  function save(next: Goal[]) {
    try {
      localStorage.setItem(GOALS_KEY, JSON.stringify(next));
      setGoals(next);
      setError(false);
      return true;
    } catch (cause) {
      console.error("Could not save good-deed goals.", cause);
      setError(true);
      return false;
    }
  }

  return (
    <>
      <p className={styles.muted}>{ar ? "ضع هدفًا شخصيًا للخير وتابعه برفق. تبقى أهدافك في هذا المتصفح فقط وقد تُفقد عند حذف بياناته." : "Set a personal goal and track it gently. Goals stay in this browser and may be lost if its data is cleared."}</p>
      {error && <p role="alert" className={styles.error}>{ar ? "تعذّر تحميل الأهداف أو حفظها. تحقّق من مساحة تخزين المتصفح." : "Could not load or save goals. Check your browser storage."}</p>}
      <form className={styles.goalForm} onSubmit={(event) => {
        event.preventDefault();
        const trimmed = text.trim();
        if (!trimmed || !loaded) return;
        if (save([...goals, { id: crypto.randomUUID(), text: trimmed, done: false }])) setText("");
      }}>
        <label className={styles.field}>
          <span>{ar ? "هدف جديد" : "New goal"}</span>
          <input value={text} onChange={(event) => setText(event.target.value)} maxLength={120} required placeholder={ar ? "مثال: مساعدة أحد الجيران" : "Example: help a neighbor"} />
        </label>
        <button type="submit" className="gold-medallion" disabled={!loaded}>{ar ? "إضافة الهدف" : "Add goal"}</button>
      </form>
      {loaded && goals.length === 0 && <p className={styles.muted}>{ar ? "لا توجد أهداف بعد." : "No goals yet."}</p>}
      <ul className={styles.goalList}>
        {goals.map((goal) => (
          <li key={goal.id}>
            <label>
              <input type="checkbox" checked={goal.done} onChange={(event) => save(goals.map((item) => item.id === goal.id ? { ...item, done: event.target.checked } : item))} disabled={!loaded} />
              <span className={styles.checkOrnament} aria-hidden="true">
                <svg viewBox="0 0 32 32" fill="none">
                  <path d="M16 2 20 7 26 6 25 12 30 16 25 20 26 26 20 25 16 30 12 25 6 26 7 20 2 16 7 12 6 6 12 7Z" />
                  <path className={styles.checkPath} d="m9.5 16 4.5 4.5 8.5-9" />
                </svg>
              </span>
              <span className={goal.done ? styles.completed : undefined}>{goal.text}</span>
            </label>
            <button type="button" className={styles.secondaryButton} onClick={() => save(goals.filter((item) => item.id !== goal.id))} disabled={!loaded} aria-label={`${ar ? "حذف" : "Delete"} ${goal.text}`}>{ar ? "حذف" : "Delete"}</button>
          </li>
        ))}
      </ul>
    </>
  );
}

export type ReadingPlan = {
  dailyGoal: number;
  reminderEnabled: boolean;
  reminderTime: string;
  readingDays: Record<string, number[]>;
  readPages: number[];
};

export const READING_PLAN_KEY = "quran-reading-plan-v1";

export const DEFAULT_READING_PLAN: ReadingPlan = {
  dailyGoal: 2,
  reminderEnabled: false,
  reminderTime: "20:00",
  readingDays: {},
  readPages: [],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function readReadingPlan(): ReadingPlan {
  const raw = localStorage.getItem(READING_PLAN_KEY);
  if (!raw) return DEFAULT_READING_PLAN;

  const value: unknown = JSON.parse(raw);
  if (!isRecord(value)) return DEFAULT_READING_PLAN;

  const readingDays: Record<string, number[]> = {};
  if (isRecord(value.readingDays)) {
    for (const [day, pages] of Object.entries(value.readingDays)) {
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(day) &&
        Array.isArray(pages) &&
        pages.every((page) => Number.isInteger(page) && Number(page) >= 1 && Number(page) <= 604)
      ) {
        readingDays[day] = [...new Set(
          pages.filter((page): page is number => typeof page === "number"),
        )];
      }
    }
  }

  const readPages = Array.isArray(value.readPages)
    ? [...new Set(value.readPages.filter(
        (page): page is number =>
          Number.isInteger(page) && Number(page) >= 1 && Number(page) <= 604,
      ))]
    : [];
  const dailyGoal =
    Number.isInteger(value.dailyGoal) && Number(value.dailyGoal) >= 1 && Number(value.dailyGoal) <= 20
      ? Number(value.dailyGoal)
      : DEFAULT_READING_PLAN.dailyGoal;
  const reminderTime =
    typeof value.reminderTime === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value.reminderTime)
      ? value.reminderTime
      : DEFAULT_READING_PLAN.reminderTime;

  return {
    dailyGoal,
    reminderEnabled: value.reminderEnabled === true,
    reminderTime,
    readingDays,
    readPages,
  };
}

export function writeReadingPlan(plan: ReadingPlan) {
  localStorage.setItem(READING_PLAN_KEY, JSON.stringify(plan));
  window.dispatchEvent(new Event("quran-reading-plan-updated"));
}

export function recordDailyReadingPage(pageNumber: number) {
  if (!Number.isInteger(pageNumber) || pageNumber < 1 || pageNumber > 604) return;

  const plan = readReadingPlan();
  const today = getLocalDateKey(new Date());
  plan.readingDays[today] = [...new Set([...(plan.readingDays[today] ?? []), pageNumber])];
  plan.readPages = [...new Set([...plan.readPages, pageNumber])];

  const oldestDay = new Date();
  oldestDay.setDate(oldestDay.getDate() - 365);
  const oldestKey = oldestDay.toLocaleDateString("en-CA");
  for (const day of Object.keys(plan.readingDays)) {
    if (day < oldestKey) delete plan.readingDays[day];
  }

  writeReadingPlan(plan);
}

export function getLocalDateKey(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

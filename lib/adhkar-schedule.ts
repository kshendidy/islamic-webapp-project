type DateParts = { year: number; month: number; day: number; hour: number; minute: number };

function localParts(date: Date, timeZone: string): DateParts {
  const parts = new Intl.DateTimeFormat("en-US-u-nu-latn", {
    timeZone, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).formatToParts(date);
  const number = (type: Intl.DateTimeFormatPartTypes) => {
    const value = Number(parts.find((part) => part.type === type)?.value);
    if (!Number.isFinite(value)) throw new Error(`Missing ${type} in local time.`);
    return value;
  };
  return { year: number("year"), month: number("month"), day: number("day"), hour: number("hour"), minute: number("minute") };
}

function localTimeAsUtc(year: number, month: number, day: number, hour: number, timeZone: string) {
  const target = Date.UTC(year, month - 1, day, hour);
  let candidate = target;
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const actual = localParts(new Date(candidate), timeZone);
    const represented = Date.UTC(actual.year, actual.month - 1, actual.day, actual.hour, actual.minute);
    const difference = target - represented;
    if (difference === 0) return candidate;
    candidate += difference;
  }
  return null;
}

export function nextAdhkarReminder(now: Date, timeZone: string) {
  const today = localParts(now, timeZone);
  for (let offset = 0; offset < 3; offset += 1) {
    const day = new Date(Date.UTC(today.year, today.month - 1, today.day + offset));
    for (const hour of [7, 18]) {
      const timestamp = localTimeAsUtc(day.getUTCFullYear(), day.getUTCMonth() + 1, day.getUTCDate(), hour, timeZone);
      if (timestamp !== null && timestamp > now.getTime()) {
        return { timestamp: Math.floor(timestamp / 1000), period: hour === 7 ? "morning" as const : "evening" as const };
      }
    }
  }
  throw new Error("Could not calculate the next adhkar reminder.");
}

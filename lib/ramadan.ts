const formatter = new Intl.DateTimeFormat("en-u-ca-islamic-umalqura-nu-latn", {
  year: "numeric", month: "numeric", day: "numeric",
});

export function hijriDate(date: Date) {
  if (formatter.resolvedOptions().calendar !== "islamic-umalqura") {
    throw new Error("The Umm al-Qura calendar is not supported.");
  }
  const parts = formatter.formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) => {
    const part = parts.find((item) => item.type === type)?.value;
    if (!part || !Number.isInteger(Number(part))) throw new Error("Could not read the Hijri date.");
    return Number(part);
  };
  return { year: value("year"), month: value("month"), day: value("day") };
}

export function relevantRamadanYear(date: Date) {
  const hijri = hijriDate(date);
  return hijri.year + (hijri.month > 9 ? 1 : 0);
}

export function ramadanReadingCount(readingDays: Record<string, number[]>, year: number) {
  return Object.entries(readingDays).reduce((total, [key, pages]) => {
    const [y, m, d] = key.split("-").map(Number);
    const hijri = hijriDate(new Date(y, m - 1, d, 12));
    return total + (hijri.year === year && hijri.month === 9 ? pages.length : 0);
  }, 0);
}

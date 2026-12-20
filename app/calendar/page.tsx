import type { Metadata } from "next";
import IslamicCalendar from "./islamic-calendar";

export const metadata: Metadata = {
  title: "التقويم الهجري | مستكشف القرآن",
  description: "تقويم هجري محسوب مع المناسبات الإسلامية.",
};

export default function CalendarPage() {
  return <IslamicCalendar />;
}

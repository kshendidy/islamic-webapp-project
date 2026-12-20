import type { Metadata } from "next";
import RamadanCompanion from "./ramadan-companion";

export const metadata: Metadata = {
  title: "رفيق رمضان | مستكشف القرآن",
  description: "متابعة الصيام وهدف قراءة القرآن وأدعية قرآنية.",
};

export default function RamadanPage() {
  return <RamadanCompanion />;
}

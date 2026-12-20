import type { Metadata } from "next";
import TasbihCounter from "./tasbih-counter";

export const metadata: Metadata = {
  title: "السبحة الإلكترونية | مستكشف القرآن",
  description: "سبحة إلكترونية تفاعلية لتعداد التسبيح والذكر.",
};

export default function TasbihPage() {
  return <TasbihCounter />;
}

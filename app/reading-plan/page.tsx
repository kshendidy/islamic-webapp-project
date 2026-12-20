import type { Metadata } from "next";
import ReadingPlanView from "./reading-plan-view";

export const metadata: Metadata = {
  title: "Reading plan | Quran Explorer",
  description: "Set a private, device-only Quran reading goal and track your progress.",
};

export default function ReadingPlanPage() {
  return <ReadingPlanView />;
}

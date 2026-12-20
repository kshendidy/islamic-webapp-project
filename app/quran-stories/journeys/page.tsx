import type { Metadata } from "next";
import StoryJourneys from "./story-journeys";

export const metadata: Metadata = {
  title: "خرائط قصص الأنبياء | مستكشف القرآن",
  description: "محطات مختارة من قصص الأنبياء على خريطة تفاعلية مع الآيات وبيان ما لم يُحدد من المواضع.",
};

export default function StoryJourneysPage() {
  return <StoryJourneys />;
}

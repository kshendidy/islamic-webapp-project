import type { Metadata } from "next";
import DiscoverHub from "./discover-hub";

export const metadata: Metadata = {
  title: "استكشف وتعلّم | مستكشف القرآن",
  description: "موضوعات قرآنية وأدعية وأدوات للتعلم والعبادة.",
};

export default function DiscoverPage() {
  return <DiscoverHub />;
}

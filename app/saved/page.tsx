import type { Metadata } from "next";
import SavedLibrary from "./saved-library";

export const metadata: Metadata = {
  title: "Saved verses | Quran Explorer",
  description: "Organize Quran verse bookmarks into private collections and add personal notes.",
};

export default function SavedPage() {
  return <SavedLibrary />;
}

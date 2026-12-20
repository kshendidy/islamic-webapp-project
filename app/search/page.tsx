import type { Metadata } from "next";
import SearchLibrary from "./search-library";

export const metadata: Metadata = {
  title: "Search the library | Quran Explorer",
  description: "Search Quran verses, hadith, adhkar, and Quran stories in one place.",
};

export default function SearchPage() {
  return <SearchLibrary />;
}

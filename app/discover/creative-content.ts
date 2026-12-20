import type { Bilingual } from "./content";

type Track = { surah: number; title: Bilingual };
type Journey = { id: string; title: Bilingual; description: Bilingual; tracks: readonly Track[] };

export const journeys: readonly Journey[] = [
  {
    id: "reflection",
    title: { ar: "رحلة التدبر", en: "A journey of reflection" },
    description: { ar: "سور للتأمل في الرحمة والرجاء.", en: "Surahs for reflecting on mercy and hope." },
    tracks: [
      { surah: 93, title: { ar: "الضحى", en: "Ad-Duha" } },
      { surah: 94, title: { ar: "الشرح", en: "Ash-Sharh" } },
      { surah: 55, title: { ar: "الرحمن", en: "Ar-Rahman" } },
    ],
  },
  {
    id: "evening",
    title: { ar: "رحلة المساء", en: "An evening journey" },
    description: { ar: "تلاوات قصيرة للاستماع الهادئ قبل النوم.", en: "Short recitations for quiet listening before sleep." },
    tracks: [
      { surah: 112, title: { ar: "الإخلاص", en: "Al-Ikhlas" } },
      { surah: 113, title: { ar: "الفلق", en: "Al-Falaq" } },
      { surah: 114, title: { ar: "الناس", en: "An-Nas" } },
    ],
  },
  {
    id: "commute",
    title: { ar: "في الطريق", en: "On the way" },
    description: { ar: "تلاوات لرحلة يومية أطول.", en: "Recitations for a longer daily journey." },
    tracks: [
      { surah: 36, title: { ar: "يس", en: "Ya-Sin" } },
      { surah: 67, title: { ar: "الملك", en: "Al-Mulk" } },
    ],
  },
];

type TimelineEvent = {
  year: Bilingual;
  title: Bilingual;
  description: Bilingual;
  verse: readonly [number, number];
  source: string;
};

export const timeline: readonly TimelineEvent[] = [
  {
    year: { ar: "نحو ٦١٠م", en: "Around 610 CE" },
    title: { ar: "بداية الوحي", en: "The beginning of revelation" },
    description: { ar: "تبدأ الرسالة في مكة؛ وترتبط أول آيات سورة العلق ببداية الوحي في الرواية الإسلامية.", en: "The message begins in Mecca; Islamic tradition associates the opening verses of Al-ʿAlaq with the first revelation." },
    verse: [96, 1],
    source: "https://www.britannica.com/topic/How-long-did-the-revelations-that-became-the-Quran-continue",
  },
  {
    year: { ar: "٦٢٢م", en: "622 CE" },
    title: { ar: "الهجرة إلى المدينة", en: "The Hijrah to Medina" },
    description: { ar: "هاجر النبي ﷺ وأصحابه من مكة إلى المدينة؛ وتبدأ السنة الهجرية من عام الهجرة.", en: "The Prophet and his companions migrated from Mecca to Medina; the Hijri calendar begins with the year of the migration." },
    verse: [9, 40],
    source: "https://www.britannica.com/event/Hijrah-Islam",
  },
  {
    year: { ar: "٦٢٤م", en: "624 CE" },
    title: { ar: "غزوة بدر", en: "The Battle of Badr" },
    description: { ar: "وقعت بدر في السنة الثانية للهجرة، ويذكر القرآن نصرة المؤمنين فيها.", en: "Badr took place in the second year after the Hijrah; the Quran recalls the believers receiving help there." },
    verse: [3, 123],
    source: "https://www.britannica.com/event/Battle-of-Badr",
  },
  {
    year: { ar: "٦٢٨م", en: "628 CE" },
    title: { ar: "صلح الحديبية", en: "The Treaty of Hudaybiyyah" },
    description: { ar: "عُقد صلح بين المسلمين وأهل مكة؛ وترتبط به سورة الفتح في التفسير الإسلامي.", en: "A truce was concluded between the Muslims and Mecca; Islamic interpretation connects it with Surah Al-Fath." },
    verse: [48, 1],
    source: "https://www.britannica.com/event/Pact-of-Al-Hudaybiyah",
  },
  {
    year: { ar: "٦٣٠م", en: "630 CE" },
    title: { ar: "فتح مكة", en: "The opening of Mecca" },
    description: { ar: "دخل النبي ﷺ مكة في السنة الثامنة للهجرة. ويُقرأ نصر الله والفتح في سورة النصر في سياق هذا الفتح.", en: "The Prophet entered Mecca in the eighth year after the Hijrah. Surah An-Nasr is commonly read in connection with this opening." },
    verse: [110, 1],
    source: "https://www.britannica.com/place/How-did-Muhammad-take-control-of-Mecca-in-630",
  },
];

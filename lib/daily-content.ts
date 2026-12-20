type Bilingual = { ar: string; en: string };

type QuranExcerpt = {
  arabic: string;
  meaning: string;
  surah: number;
  ayah: number;
};

export const reflections: (QuranExcerpt & { prompt: Bilingual })[] = [
  {
    arabic: "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ",
    meaning: "Allah is with those who are patient.",
    surah: 2, ayah: 153,
    prompt: { ar: "أين يمكنك أن تستعين بالصبر والصلاة اليوم؟", en: "Where might patience and prayer help you today?" },
  },
  {
    arabic: "لَئِنْ شَكَرْتُمْ لَأَزِيدَنَّكُمْ",
    meaning: "If you are grateful, Allah will give you more.",
    surah: 14, ayah: 7,
    prompt: { ar: "ما النعمة التي تريد أن تشكر الله عليها اليوم؟", en: "What blessing would you like to thank Allah for today?" },
  },
  {
    arabic: "لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ",
    meaning: "Do not despair of Allah's mercy.",
    surah: 39, ayah: 53,
    prompt: { ar: "ما خطوة العودة إلى الله التي يمكنك البدء بها؟", en: "What small step can you take towards returning to Allah?" },
  },
  {
    arabic: "وَلَا تَيْأَسُوا مِنْ رَوْحِ اللَّهِ",
    meaning: "Do not lose hope in Allah's relief.",
    surah: 12, ayah: 87,
    prompt: { ar: "كيف يمكنك أن تحافظ على الرجاء في وقت الصعوبة؟", en: "How can you hold on to hope during difficulty?" },
  },
  {
    arabic: "فَإِنَّ مَعَ الْعُسْرِ يُسْرًا",
    meaning: "With hardship comes ease.",
    surah: 94, ayah: 5,
    prompt: { ar: "تأمل موضعًا للرفق أو التيسير وسط ما تواجهه.", en: "Consider where you have found ease amid a challenge." },
  },
  {
    arabic: "أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ",
    meaning: "Hearts find rest in remembering Allah.",
    surah: 13, ayah: 28,
    prompt: { ar: "خذ لحظة هادئة لذكر الله.", en: "Take a quiet moment to remember Allah." },
  },
  {
    arabic: "فَاذْكُرُونِي أَذْكُرْكُمْ وَاشْكُرُوا لِي",
    meaning: "Remember Me and I will remember you; be grateful to Me.",
    surah: 2, ayah: 152,
    prompt: { ar: "ما ذكر أو عمل شكر يمكنك أن تبدأ به؟", en: "What remembrance or act of gratitude can you begin with?" },
  },
];

export const ramadanDuas: QuranExcerpt[] = [
  { arabic: "رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ", meaning: "Our Lord, grant us good in this life and the next, and protect us from the Fire.", surah: 2, ayah: 201 },
  { arabic: "رَبِّ زِدْنِي عِلْمًا", meaning: "My Lord, increase me in knowledge.", surah: 20, ayah: 114 },
  { arabic: "رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِنْ لَدُنْكَ رَحْمَةً إِنَّكَ أَنْتَ الْوَهَّابُ", meaning: "Our Lord, keep our hearts firm after guiding us and grant us mercy from You; You are the Giver.", surah: 3, ayah: 8 },
  { arabic: "رَبَّنَا ظَلَمْنَا أَنْفُسَنَا وَإِنْ لَمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ", meaning: "Our Lord, we have wronged ourselves; without Your forgiveness and mercy, we will be among the losers.", surah: 7, ayah: 23 },
  { arabic: "رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِنْ ذُرِّيَّتِي رَبَّنَا وَتَقَبَّلْ دُعَاءِ", meaning: "My Lord, make me and some of my descendants steadfast in prayer, and accept my supplication.", surah: 14, ayah: 40 },
  { arabic: "رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا", meaning: "Our Lord, grant us joy in our families and make us examples for the mindful.", surah: 25, ayah: 74 },
  { arabic: "رَبَّنَا لَا تُؤَاخِذْنَا إِنْ نَسِينَا أَوْ أَخْطَأْنَا", meaning: "Our Lord, do not hold us to account if we forget or make a mistake.", surah: 2, ayah: 286 },
];

export function dailyIndex(localDate: string, length: number) {
  const [year, month, day] = localDate.split("-").map(Number);
  const index = Math.floor(Date.UTC(year, month - 1, day) / 86_400_000);
  return ((index % length) + length) % length;
}

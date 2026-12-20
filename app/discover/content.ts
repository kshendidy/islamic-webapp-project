export type Bilingual = { ar: string; en: string };

export const topics = [
  {
    title: { ar: "الصبر", en: "Patience" },
    intro: { ar: "استعن بالصبر والصلاة في أوقات الشدة.", en: "Seek strength through patience and prayer in difficult times." },
    excerpt: "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ",
    verses: [[2, 153], [94, 5]],
    icon: "✧",
  },
  {
    title: { ar: "الشكر", en: "Gratitude" },
    intro: { ar: "تأمل النعم واشكر الله عليها.", en: "Reflect on blessings and give thanks to Allah." },
    excerpt: "لَئِنْ شَكَرْتُمْ لَأَزِيدَنَّكُمْ",
    verses: [[14, 7], [31, 12]],
    icon: "☼",
  },
  {
    title: { ar: "المغفرة", en: "Forgiveness" },
    intro: { ar: "ارجع إلى الله واستغفره، وارجُ رحمته.", en: "Turn back to Allah, seek forgiveness and hope for His mercy." },
    excerpt: "لَا تَقْنَطُوا مِنْ رَحْمَةِ اللَّهِ",
    verses: [[39, 53], [3, 135]],
    icon: "✦",
  },
  {
    title: { ar: "الرجاء", en: "Hope" },
    intro: { ar: "لا تيأس من روح الله ورحمته.", en: "Do not despair of Allah’s relief and mercy." },
    excerpt: "وَلَا تَيْأَسُوا مِنْ رَوْحِ اللَّهِ",
    verses: [[12, 87], [94, 6]],
    icon: "☾",
  },
] as const;

export const featuredNames = [
  {
    name: "الرَّحْمَٰن",
    meaning: { ar: "واسع الرحمة.", en: "The Most Merciful, whose mercy is vast." },
    reflection: { ar: "تأمل رحمة الله واشكره على نعمه.", en: "Reflect on Allah’s mercy and give thanks for His blessings." },
    verse: [1, 3],
  },
  {
    name: "الْغَفُور",
    meaning: { ar: "كثير المغفرة لعباده.", en: "The Most Forgiving." },
    reflection: { ar: "ارجع إلى الله بالتوبة ولا تيأس من رحمته.", en: "Turn to Allah in repentance and do not despair of His mercy." },
    verse: [39, 53],
  },
  {
    name: "الْعَلِيم",
    meaning: { ar: "الذي أحاط علمه بكل شيء.", en: "The All-Knowing." },
    reflection: { ar: "اسأل الله علمًا نافعًا، وتذكر إحاطة علمه.", en: "Ask Allah for beneficial knowledge and remember His complete knowledge." },
    verse: [2, 29],
  },
] as const;

export const duas = [
  {
    title: { ar: "عند السفر", en: "Travel" },
    arabic: "اللَّهُمَّ إِنَّا نَسْأَلُكَ فِي سَفَرِنَا هَذَا الْبِرَّ وَالتَّقْوَى، وَمِنَ الْعَمَلِ مَا تَرْضَى.",
    meaning: { ar: "مقتطف من دعاء السفر.", en: "O Allah, we ask You for righteousness, mindfulness of You, and deeds pleasing to You on this journey." },
    source: { ar: "صحيح مسلم ١٣٤٢، مقتطف", en: "Sahih Muslim 1342, excerpt" },
    href: "https://sunnah.com/muslim:1342",
  },
  {
    title: { ar: "للمريض", en: "For illness" },
    arabic: "أَذْهِبِ الْبَاسَ رَبَّ النَّاسِ، اشْفِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا.",
    meaning: { ar: "دعاء بالشفاء للمريض.", en: "Lord of humanity, remove the illness and grant healing; You alone heal, with a healing that leaves no illness." },
    source: { ar: "صحيح البخاري ٥٦٧٥", en: "Sahih al-Bukhari 5675" },
    href: "https://sunnah.com/bukhari:5675",
  },
  {
    title: { ar: "عند الشدة", en: "In hardship" },
    arabic: "أَنِّي مَسَّنِيَ الضُّرُّ وَأَنْتَ أَرْحَمُ الرَّاحِمِينَ.",
    meaning: { ar: "من دعاء أيوب عليه السلام.", en: "Adversity has touched me, and You are the most merciful of those who show mercy." },
    source: { ar: "سورة الأنبياء ٢١:٨٣، مقتطف", en: "Quran 21:83, excerpt" },
    href: "https://quran.com/21/83",
  },
  {
    title: { ar: "عند المصيبة والفقد", en: "In loss and grief" },
    arabic: "إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ.",
    meaning: { ar: "مما يقوله المؤمنون عند المصيبة.", en: "Surely we belong to Allah, and to Him we return." },
    source: { ar: "سورة البقرة ٢:١٥٦، مقتطف", en: "Quran 2:156, excerpt" },
    href: "https://quran.com/2/156",
  },
  {
    title: { ar: "طلب العلم", en: "Seeking knowledge" },
    arabic: "رَبِّ زِدْنِي عِلْمًا.",
    meaning: { ar: "دعاء بطلب الزيادة في العلم.", en: "My Lord, increase me in knowledge." },
    source: { ar: "سورة طه ٢٠:١١٤، مقتطف", en: "Quran 20:114, excerpt" },
    href: "https://quran.com/20/114",
  },
] as const;

export const words = [
  { arabic: "الصَّبْر", root: "ص ب ر", reading: "as-sabr", meaning: { ar: "الصبر والثبات", en: "patience and steadfastness" }, verse: [2, 153] },
  { arabic: "شَكَرْتُمْ", root: "ش ك ر", reading: "shakartum", meaning: { ar: "شكرتم", en: "you give thanks" }, verse: [14, 7] },
  { arabic: "عِلْمًا", root: "ع ل م", reading: "ʿilman", meaning: { ar: "علمًا", en: "knowledge" }, verse: [20, 114] },
  { arabic: "رَحْمَةً", root: "ر ح م", reading: "raḥmatan", meaning: { ar: "رحمةً", en: "mercy" }, verse: [21, 84] },
] as const;

export const familyQuestions = [
  {
    question: { ar: "إلى من توجّه أيوب عليه السلام بالدعاء عندما مسّه الضر؟", en: "Who did Prophet Ayyub turn to when adversity touched him?" },
    options: [{ ar: "دعا الله", en: "He prayed to Allah" }, { ar: "توقف عن الدعاء", en: "He stopped praying" }],
    answer: 0,
    verse: [21, 83],
  },
  {
    question: { ar: "بماذا يُوصينا القرآن أن نستعين؟", en: "What does the Quran tell us to seek help through?" },
    options: [{ ar: "الغضب", en: "Anger" }, { ar: "الصبر والصلاة", en: "Patience and prayer" }],
    answer: 1,
    verse: [2, 153],
  },
  {
    question: { ar: "ما الدعاء الذي نتعلمه لطلب العلم؟", en: "Which prayer asks for more knowledge?" },
    options: [{ ar: "لا أريد أن أتعلم", en: "I do not want to learn" }, { ar: "رب زدني علمًا", en: "My Lord, increase me in knowledge" }],
    answer: 1,
    verse: [20, 114],
  },
] as const;

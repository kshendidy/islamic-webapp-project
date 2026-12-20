type Bilingual = { ar: string; en: string };
type Reference = { label: Bilingual; href: string };
type RegionId = "egypt" | "madyan" | "levant" | "makkah";

export type JourneyStop = {
  id: string;
  title: Bilingual;
  summary: Bilingual;
  uncertainty: Bilingual;
  region: RegionId | null;
  references: readonly Reference[];
};

export type StoryJourney = {
  id: string;
  title: Bilingual;
  introduction: Bilingual;
  stops: readonly JourneyStop[];
};

export const regions: Record<RegionId, { label: Bilingual; x: number; y: number }> = {
  egypt: { label: { ar: "مصر", en: "Egypt" }, x: 25, y: 58 },
  madyan: { label: { ar: "مدين", en: "Madyan" }, x: 51, y: 50 },
  levant: { label: { ar: "بلاد الشام", en: "Levant" }, x: 47, y: 26 },
  makkah: { label: { ar: "مكة", en: "Makkah" }, x: 64, y: 84 },
};

export const storyJourneys: readonly StoryJourney[] = [
  {
    id: "musa",
    title: { ar: "موسى عليه السلام", en: "Musa (Moses)" },
    introduction: {
      ar: "من أرض فرعون إلى مدين ثم العودة إلى مواجهة فرعون، مع محطات لم يحدد القرآن موقعها الدقيق.",
      en: "From Pharaoh's land to Madyan and back to confront Pharaoh, with stops whose exact locations the Quran does not specify.",
    },
    stops: [
      {
        id: "musa-egypt",
        title: { ar: "في أرض فرعون", en: "In Pharaoh's land" },
        summary: { ar: "تبدأ القصة بحفظ الله لموسى صغيرًا في زمن فرعون. ويذكر القرآن مصر في سياق قصة موسى وقومه.", en: "The story begins with Allah protecting Musa as a child in Pharaoh's time. The Quran names Egypt in the account of Musa and his people." },
        uncertainty: { ar: "العلامة تمثل مصر بوصفها منطقة عامة، لا موقع بيت أو مدينة بعينها.", en: "The marker represents Egypt as a broad region, not a particular house or city." },
        region: "egypt",
        references: [
          { label: { ar: "القصص ٢٨:٧–٩", en: "Quran 28:7–9" }, href: "https://quran.com/28/7-9" },
          { label: { ar: "يونس ١٠:٨٧", en: "Quran 10:87" }, href: "https://quran.com/10/87" },
        ],
      },
      {
        id: "musa-madyan",
        title: { ar: "الذهاب إلى مدين", en: "Towards Madyan" },
        summary: { ar: "خرج موسى خائفًا، وتوجه نحو مدين، ووصل إلى مائها حيث سقى لامرأتين.", en: "Musa left in fear, travelled towards Madyan, and helped two women at its water." },
        uncertainty: { ar: "تُربط مدين عادةً بشمال غرب الجزيرة العربية شرق خليج العقبة؛ موضع البئر والطريق غير محددين هنا.", en: "Madyan is commonly associated with northwest Arabia, east of the Gulf of Aqaba; the well and route are not precisely located here." },
        region: "madyan",
        references: [
          { label: { ar: "القصص ٢٨:٢١–٢٤", en: "Quran 28:21–24" }, href: "https://quran.com/28/21-24" },
          { label: { ar: "بريتانيكا: مدين", en: "Britannica: Midian" }, href: "https://www.britannica.com/topic/Midianites" },
        ],
      },
      {
        id: "musa-mountain",
        title: { ar: "النار عند الطور", en: "The fire at the mountain" },
        summary: { ar: "بعد انقضاء الأجل، سار موسى بأهله ورأى نارًا عند جانب الطور، وناداه الله.", en: "After completing his term, Musa travelled with his family, saw a fire by the mountain, and Allah called to him." },
        uncertainty: { ar: "لا يحدد النص هنا إحداثيات الموضع؛ لذلك لا نضع علامة له.", en: "The passage does not give the site's coordinates, so no marker is placed for it." },
        region: null,
        references: [{ label: { ar: "القصص ٢٨:٢٩–٣٠", en: "Quran 28:29–30" }, href: "https://quran.com/28/29-30" }],
      },
      {
        id: "musa-pharaoh",
        title: { ar: "الرسالة إلى فرعون", en: "The mission to Pharaoh" },
        summary: { ar: "أُمر موسى بالذهاب إلى فرعون ودعوته، وأُيّد بأخيه هارون.", en: "Musa was commanded to go to Pharaoh and was supported by his brother Harun." },
        uncertainty: { ar: "العلامة منطقة مصر العامة؛ لا تحدد موقع مجلس فرعون.", en: "The marker represents Egypt broadly; it does not locate Pharaoh's court." },
        region: "egypt",
        references: [
          { label: { ar: "طه ٢٠:٢٤–٣٦", en: "Quran 20:24–36" }, href: "https://quran.com/20/24-36" },
          { label: { ar: "يونس ١٠:٨٧", en: "Quran 10:87" }, href: "https://quran.com/10/87" },
        ],
      },
      {
        id: "musa-sea",
        title: { ar: "النجاة عند البحر", en: "Deliverance at the sea" },
        summary: { ar: "لحق فرعون وقومه بموسى ومن معه، فأوحى الله إلى موسى أن يضرب البحر بعصاه فانفلق.", en: "Pharaoh's people pursued Musa and those with him; Allah commanded Musa to strike the sea, and it parted." },
        uncertainty: { ar: "لا يسمي هذا المقطع موضع العبور؛ لا تُعرض نقطة أو طريق مفترض.", en: "This passage does not name the crossing site; no speculative point or route is shown." },
        region: null,
        references: [{ label: { ar: "الشعراء ٢٦:٦٠–٦٦", en: "Quran 26:60–66" }, href: "https://quran.com/26/60-66" }],
      },
    ],
  },
  {
    id: "ibrahim",
    title: { ar: "إبراهيم عليه السلام", en: "Ibrahim (Abraham)" },
    introduction: {
      ar: "محطات قرآنية ترتبط بهجرة إبراهيم والبيت الحرام؛ لا تفترض الخريطة طريقًا أو ترتيبًا تفصيليًا بين جميع الأحداث.",
      en: "Quranic milestones associated with Ibrahim's migration and the Sacred House; the map does not assume a route or detailed sequence between every event.",
    },
    stops: [
      {
        id: "ibrahim-people",
        title: { ar: "الدعوة بين قومه", en: "Calling his people" },
        summary: { ar: "دعا إبراهيم قومه إلى عبادة الله، وأنجاه الله من النار التي أرادوا إلقاءه فيها.", en: "Ibrahim called his people to worship Allah, and Allah saved him from the fire they prepared for him." },
        uncertainty: { ar: "لا يذكر هذا المقطع اسم المدينة؛ لم نضع موضعًا مفترضًا.", en: "This passage does not name the city, so no assumed location is plotted." },
        region: null,
        references: [{ label: { ar: "الأنبياء ٢١:٥١–٧٠", en: "Quran 21:51–70" }, href: "https://quran.com/21/51-70" }],
      },
      {
        id: "ibrahim-blessed-land",
        title: { ar: "الأرض المباركة", en: "The blessed land" },
        summary: { ar: "يذكر القرآن نجاة إبراهيم ولوط إلى الأرض التي بارك الله فيها للعالمين.", en: "The Quran describes Ibrahim and Lut being delivered to the land blessed for all peoples." },
        uncertainty: { ar: "يفسر ابن كثير الأرض هنا ببلاد الشام؛ الآية لا تسمي مدينة، والعلامة تقريبية للمنطقة.", en: "Ibn Kathir identifies the land here with the Levant; the verse names no city, and the marker represents the region approximately." },
        region: "levant",
        references: [
          { label: { ar: "الأنبياء ٢١:٧١", en: "Quran 21:71" }, href: "https://quran.com/21/71" },
          { label: { ar: "تفسير ابن كثير", en: "Ibn Kathir commentary" }, href: "https://quran.com/21:71/tafsirs/ar-tafsir-ibn-kathir" },
        ],
      },
      {
        id: "ibrahim-house",
        title: { ar: "عند البيت الحرام", en: "By the Sacred House" },
        summary: { ar: "دعا إبراهيم لذريته عند البيت الحرام، ويذكر القرآن رفعه وإسماعيل قواعد البيت.", en: "Ibrahim prayed for his descendants by the Sacred House; the Quran also describes Ibrahim and Ismail raising its foundations." },
        uncertainty: { ar: "تربط كتب التفسير البيت بمكة. الموضع على الخريطة منطقة تقريبية، لا مسار رحلة محدد.", en: "Commentaries associate the House with Makkah. The map shows an approximate area, not a specific travel route." },
        region: "makkah",
        references: [
          { label: { ar: "إبراهيم ١٤:٣٧", en: "Quran 14:37" }, href: "https://quran.com/14/37" },
          { label: { ar: "البقرة ٢:١٢٥–١٢٧", en: "Quran 2:125–127" }, href: "https://quran.com/2/125-127" },
          { label: { ar: "تفسير ابن كثير", en: "Ibn Kathir commentary" }, href: "https://quran.com/14:37/tafsirs/ar-tafsir-ibn-kathir" },
        ],
      },
    ],
  },
  {
    id: "yusuf",
    title: { ar: "يوسف عليه السلام", en: "Yusuf (Joseph)" },
    introduction: {
      ar: "تابع محطات قصة يوسف؛ يذكر القرآن مصر، لكنه لا يحدد كل موضع على الطريق إليها.",
      en: "Follow milestones in Yusuf's story; the Quran names Egypt but does not locate every place on the way there.",
    },
    stops: [
      {
        id: "yusuf-family",
        title: { ar: "الرؤيا والأسرة", en: "The dream and family" },
        summary: { ar: "قصّ يوسف رؤياه على أبيه يعقوب، فحدثه أبوه عنها.", en: "Yusuf told his father Yaqub about his dream, and his father spoke to him about it." },
        uncertainty: { ar: "لا يحدد المقطع موقع بيت الأسرة، فلا توضع علامة له.", en: "The passage does not identify the family home's location, so no marker is shown." },
        region: null,
        references: [{ label: { ar: "يوسف ١٢:٤–٦", en: "Quran 12:4–6" }, href: "https://quran.com/12/4-6" }],
      },
      {
        id: "yusuf-well",
        title: { ar: "الجب والقافلة", en: "The well and the caravan" },
        summary: { ar: "ألقى إخوة يوسف به في الجب، ثم جاء وارد القافلة فأخرجه.", en: "Yusuf's brothers put him in a well; a water-drawer from a caravan later brought him out." },
        uncertainty: { ar: "لا تسمي الآيات موضع الجب أو طريق القافلة؛ لا نضع علامة أو خطًا لهما.", en: "The verses do not name the well's site or the caravan route; neither is plotted." },
        region: null,
        references: [{ label: { ar: "يوسف ١٢:١٥–١٩", en: "Quran 12:15–19" }, href: "https://quran.com/12/15-19" }],
      },
      {
        id: "yusuf-egypt",
        title: { ar: "في مصر", en: "In Egypt" },
        summary: { ar: "يذكر القرآن أن الذي اشترى يوسف من مصر أوصى بإكرام مقامه.", en: "The Quran says that the man from Egypt who bought Yusuf asked that he be treated honourably." },
        uncertainty: { ar: "العلامة تمثل مصر عمومًا؛ لا تحدد بيت العزيز أو المدينة.", en: "The marker represents Egypt broadly, not the house or city." },
        region: "egypt",
        references: [{ label: { ar: "يوسف ١٢:٢١", en: "Quran 12:21" }, href: "https://quran.com/12/21" }],
      },
      {
        id: "yusuf-reunion",
        title: { ar: "لقاء الأسرة", en: "The family reunited" },
        summary: { ar: "بعد سنوات من الابتلاء، دخل أهل يوسف عليه، ودعاهم إلى دخول مصر آمنين.", en: "After years of trials, Yusuf's family came to him, and he invited them to enter Egypt in safety." },
        uncertainty: { ar: "الآية تذكر مصر، لكنها لا تحدد موقع اللقاء الدقيق أو مسار الأسرة.", en: "The verse names Egypt but does not specify the reunion's exact site or the family's route." },
        region: "egypt",
        references: [{ label: { ar: "يوسف ١٢:٩٩–١٠٠", en: "Quran 12:99–100" }, href: "https://quran.com/12/99-100" }],
      },
    ],
  },
];

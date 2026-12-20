"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Tajweed, type Corpus, type Span } from "@quran.ws/tajweed";
import { TajweedText } from "@quran.ws/tajweed-react";
import rawCorpus from "@quran.ws/tajweed-rules";
import { fetchCreativeVerse, verseAudioUrl, type CreativeVerse } from "@/lib/creative-verse";
import styles from "./creative.module.css";

// The published JSON follows the package's Corpus schema; omit disputed and unreviewed rules.
const corpus = { ...rawCorpus, rules: rawCorpus.rules.filter((rule) => rule.status === "stable" && !("needsReview" in rule && rule.needsReview)) } as Corpus;
const engine = new Tajweed(corpus, { school: "ibn-al-jazari" });

const topics: Record<string, { ar: string; en: string; descriptionAr: string; descriptionEn: string; dark: string; light: string }> = {
  "tafkheem-tarqeeq": { ar: "التفخيم والترقيق", en: "Heavy and light letters", descriptionAr: "يتغير امتلاء صوت الحرف بحسب الحكم والسياق.", descriptionEn: "The fullness of a letter's sound depends on the rule and context.", dark: "#ffd0a8", light: "#83340d" },
  "letter-relations": { ar: "علاقات الحروف", en: "Letter relationships", descriptionAr: "أحكام تنشأ عند التقاء حرفين، ومنها الإدغام.", descriptionEn: "Rules arising when letters meet, including merging (idgham).", dark: "#e5c7ff", light: "#62318b" },
  "noon-tanween": { ar: "النون والتنوين", en: "Noon and tanween", descriptionAr: "أحكام النون الساكنة والتنوين بحسب الحرف التالي.", descriptionEn: "Rules for a silent noon or tanween depend on the following letter.", dark: "#ffc4cc", light: "#991e36" },
  "meem-sakinah": { ar: "الميم الساكنة", en: "Silent meem", descriptionAr: "أحكام الميم الساكنة عند الحرف الذي يليها.", descriptionEn: "Rules for a silent meem depend on the letter that follows.", dark: "#b3e6ff", light: "#075679" },
  mushaddadatan: { ar: "النون والميم المشددتان", en: "Doubled noon and meem", descriptionAr: "تُؤدى الغنة عند النون والميم المشددتين.", descriptionEn: "A nasal sound (ghunnah) is held on doubled noon and meem.", dark: "#ffe097", light: "#755000" },
  madd: { ar: "المد", en: "Elongation", descriptionAr: "إطالة الصوت بمقادير تختلف حسب نوع المد.", descriptionEn: "The vowel sound is extended for a length determined by the rule.", dark: "#b9d8ff", light: "#184d91" },
  qalqalah: { ar: "القلقلة", en: "Qalqalah", descriptionAr: "صوت قلقلة في أحرف قطب جد عند سكونها.", descriptionEn: "A slight echo on the qalqalah letters when they are silent.", dark: "#a9f0d7", light: "#00644e" },
  "silent-letters": { ar: "ما يُكتب ولا يُلفظ", en: "Written but not pronounced", descriptionAr: "علامات وحروف تُكتب في المصحف ولا تُنطق في مواضع محددة.", descriptionEn: "Marks or letters written in the Mushaf but not pronounced in particular contexts.", dark: "#e4d8c6", light: "#504b43" },
};

export default function CreativeTajweed({ ar, dark }: { ar: boolean; dark: boolean }) {
  const [surah, setSurah] = useState("1");
  const [ayah, setAyah] = useState("1");
  const [reference, setReference] = useState({ surah: 1, ayah: 1, version: 0 });
  const [verse, setVerse] = useState<CreativeVerse | null>(null);
  const [error, setError] = useState(false);
  const [selected, setSelected] = useState<Span | null>(null);
  const [audioError, setAudioError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetchCreativeVerse(reference.surah, reference.ayah, controller.signal).then((value) => {
      setVerse(value);
      setError(false);
      setAudioError(false);
      setSelected(null);
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return;
      console.error("Could not load tajweed verse.", failure);
      setVerse(null);
      setError(true);
    });
    return () => controller.abort();
  }, [reference]);

  const spans = useMemo(() => verse ? engine.analyze(verse.arabic) : [], [verse]);
  const colors = useMemo(() => Object.fromEntries(Object.entries(topics).map(([id, topic]) => [id, dark ? topic.dark : topic.light])), [dark]);
  const present = [...new Set(spans.map((span) => span.topicId))];
  const rule = selected && corpus.hukums.find((item) => item.id === selected.hukumId);
  const topic = selected && topics[selected.topicId];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setReference((current) => ({ surah: Number(surah), ayah: Number(ayah), version: current.version + 1 }));
    setVerse(null);
    setError(false);
  }

  return <>
    <p className={styles.intro}>{ar ? "اختر آية واستمع إلى تلاوتها، ثم اضغط على اللون لمعرفة الحكم. التلوين تعليمي آلي وغير شامل؛ تعلّم الأداء من معلّم متقن." : "Choose a verse and listen, then select a colour to explore its rule. This automated guide is incomplete; learn pronunciation with a qualified teacher."}</p>
    <form className={styles.controls} onSubmit={submit}>
      <label className={styles.field}>{ar ? "السورة" : "Surah"}<input type="number" min="1" max="114" required value={surah} onChange={(event) => setSurah(event.target.value)} /></label>
      <label className={styles.field}>{ar ? "الآية" : "Verse"}<input type="number" min="1" max="286" required value={ayah} onChange={(event) => setAyah(event.target.value)} /></label>
      <button className={styles.button} type="submit">{ar ? "عرض الآية" : "Show verse"}</button>
    </form>
    {error && <p role="alert" className={styles.error}>{ar ? "تعذر تحميل الآية. تحقق من رقمها واتصالك وحاول مجددًا." : "Could not load the verse. Check the reference and connection, then try again."}</p>}
    {!verse && !error && <p role="status">{ar ? "جارٍ تحميل الآية…" : "Loading verse…"}</p>}
    {verse && <>
      <p className={styles.verse} dir="rtl"><TajweedText text={verse.arabic} corpus={corpus} spans={spans} colors={colors} onSpanClick={setSelected} /></p>
      <p>{ar ? "الآية" : "Quran"} {verse.surah}:{verse.ayah}</p>
      <div className={styles.legend} aria-label={ar ? "مفتاح الألوان" : "Colour key"}>
        {present.map((id) => topics[id] && <span key={id}><i className={styles.swatch} style={{ backgroundColor: colors[id] }} aria-hidden="true" />{ar ? topics[id].ar : topics[id].en}</span>)}
      </div>
      {selected && topic && <div className={styles.notice} role="status"><strong>{rule?.label.ar ?? topic.ar}</strong><br />{ar ? topic.descriptionAr : topic.descriptionEn}</div>}
      <p>{ar ? "استمع إلى الآية: مشاري العفاسي، EveryAyah" : "Hear this verse: Mishary Alafasy, EveryAyah"}</p>
      <audio key={`${verse.surah}:${verse.ayah}`} className={styles.audio} controls preload="none" src={verseAudioUrl(verse.surah, verse.ayah)} onError={() => setAudioError(true)} />
      {audioError && <p role="alert" className={styles.error}>{ar ? "تعذر تحميل التلاوة." : "The recitation could not be loaded."}</p>}
    </>}
    <p className={styles.intro}>{ar ? "النص من AlQuran Cloud. قواعد التجويد من " : "Text: AlQuran Cloud. Tajweed rules: "}<a href="https://github.com/quran-ws/quran-tajweed" target="_blank" rel="noreferrer">Quran.ws / Quranpedia</a> (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer">CC BY 4.0</a>). {ar ? "رواية حفص؛ استُبعدت القواعد المختلف عليها أو غير المراجعة، وبعض الأحكام غير ممثلة." : "Hafs reading; disputed and unreviewed rules have been removed, and some rules are not covered."}</p>
  </>;
}

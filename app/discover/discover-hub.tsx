"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useAppSetting } from "@/lib/app-settings";
import { duas, familyQuestions, topics, words } from "./content";
import Goals from "./goals";
import Names from "./names";
import ZakatCalculator from "./zakat-calculator";
import CreativeTajweed from "./creative-tajweed";
import CreativeJourneys from "./creative-journeys";
import CreativeGarden from "./creative-garden";
import CreativeCards from "./creative-cards";
import { timeline } from "./creative-content";
import styles from "./discover.module.css";
import creativeStyles from "./creative.module.css";

const sections = [
  { id: "themes", ar: "موضوعات القرآن", en: "Quran themes", icon: "۞" },
  { id: "names", ar: "أسماء الله الحسنى", en: "Names of Allah", icon: "✦" },
  { id: "duas", ar: "أدعية للمواقف", en: "Dua by situation", icon: "☾" },
  { id: "zakat", ar: "حاسبة الزكاة", en: "Zakat estimator", icon: "◈" },
  { id: "arabic", ar: "تعلّم العربية", en: "Learn Arabic", icon: "ض" },
  { id: "family", ar: "ركن العائلة", en: "Family corner", icon: "✧" },
  { id: "notes", ar: "ملاحظاتي", en: "Personal notes", icon: "✎" },
  { id: "goals", ar: "أهداف الخير", en: "Good-deed planner", icon: "♡" },
  { id: "tajweed", ar: "التجويد", en: "Tajweed", icon: "۞" },
  { id: "journeys", ar: "رحلات الاستماع", en: "Listening journeys", icon: "♫" },
  { id: "garden", ar: "حديقة المفردات", en: "Vocabulary garden", icon: "🌿" },
  { id: "timeline", ar: "محطات التاريخ الإسلامي", en: "Islamic history timeline", icon: "◷" },
  { id: "cards", ar: "بطاقات الآيات", en: "Verse cards", icon: "✧" },
] as const;

function Section({ id, ar, children }: { id: typeof sections[number]["id"]; ar: boolean; children: ReactNode }) {
  const section = sections.find((item) => item.id === id);
  if (!section) throw new Error(`Unknown discovery section: ${id}`);
  return (
    <section id={id} data-reveal className={`${styles.section} ornate-panel`} aria-labelledby={`${id}-heading`}>
      <div className={styles.sectionHeading}>
        <span aria-hidden="true">{section.icon}</span>
        <h2 id={`${id}-heading`}>{ar ? section.ar : section.en}</h2>
      </div>
      {children}
    </section>
  );
}

function VerseLink({ surah, ayah, ar }: { surah: number; ayah: number; ar: boolean }) {
  return <a href={`https://quran.com/${surah}/${ayah}`} target="_blank" rel="noreferrer" aria-label={`${ar ? "افتح الآية" : "Open verse"} ${surah}:${ayah} ${ar ? "على" : "on"} Quran.com`}>Quran.com {surah}:{ayah} ↗</a>;
}

export default function DiscoverHub() {
  const [language] = useAppSetting("language");
  const [darkMode] = useAppSetting("darkMode");
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const ar = language === "ar";

  return (
    <main className={`${styles.page}${darkMode ? ` ${styles.dark}` : ""}`} lang={language} dir={ar ? "rtl" : "ltr"}>
      <div className={styles.container}>
        <header className={`${styles.hero} ornate-panel`}>
          <div className={styles.heroOrnament} aria-hidden="true">۞</div>
          <p>{ar ? "رحلة علم وعمل" : "A journey of learning and good"}</p>
          <h1>{ar ? "استكشف وتعلّم" : "Explore & learn"}</h1>
          <div>{ar ? "مساحات للتدبر والدعاء والتعلّم مع العائلة، وأدوات تعينك على تنظيم الخير." : "Spaces for reflection, prayer and family learning, with tools to help you plan good deeds."}</div>
        </header>
        <nav className={styles.directory} aria-label={ar ? "أقسام الاستكشاف" : "Explore sections"}>
          {sections.map((section) => <a href={`#${section.id}`} key={section.id}><span aria-hidden="true">{section.icon}</span>{ar ? section.ar : section.en}<b aria-hidden="true">↗</b></a>)}
        </nav>

        <Section id="themes" ar={ar}>
          <p className={styles.muted}>{ar ? "مختارات للبدء بالتدبر، مع روابط إلى الآيات وسياقها على Quran.com." : "A starting selection for reflection, with links to the verses in context on Quran.com."}</p>
          <div className={styles.cardGrid}>
            {topics.map((topic) => <article className={styles.card} key={topic.title.en}>
              <span className={styles.cardIcon} aria-hidden="true">{topic.icon}</span>
              <h3>{ar ? topic.title.ar : topic.title.en}</h3>
              <p className={styles.arabic} lang="ar" dir="rtl">{topic.excerpt}</p>
              <p>{ar ? topic.intro.ar : topic.intro.en}</p>
              <div className={styles.links}>{topic.verses.map(([surah, ayah]) => <VerseLink key={`${surah}:${ayah}`} surah={surah} ayah={ayah} ar={ar} />)}</div>
            </article>)}
          </div>
        </Section>

        <Section id="names" ar={ar}><Names ar={ar} /></Section>

        <Section id="duas" ar={ar}>
          <p className={styles.muted}>{ar ? "أدعية مختارة مع مصادرها؛ المقتطفات مبيّنة." : "Selected supplications with sources; excerpts are marked."}</p>
          <div className={styles.cardGrid}>
            {duas.map((dua) => <article className={styles.card} key={dua.title.en}>
              <h3>{ar ? dua.title.ar : dua.title.en}</h3>
              <p className={styles.arabic} lang="ar" dir="rtl">{dua.arabic}</p>
              <p>{ar ? dua.meaning.ar : dua.meaning.en}</p>
              <a href={dua.href} target="_blank" rel="noreferrer">{ar ? dua.source.ar : dua.source.en} ↗</a>
            </article>)}
          </div>
          <Link className={`${styles.actionLink} gold-medallion`} href="/azkar">{ar ? "المزيد من الأذكار والأدعية" : "Explore more adhkar and supplications"} ↗</Link>
        </Section>

        <Section id="zakat" ar={ar}><ZakatCalculator ar={ar} /></Section>

        <Section id="arabic" ar={ar}>
          <p className={styles.muted}>{ar ? "مفردات قرآنية للبدء. افتح الآية على Quran.com واستمع إلى تلاوتها، ثم كرر الكلمة بصوتك." : "A starter set of Quranic words. Open the verse on Quran.com, listen to its recitation and repeat the word aloud."}</p>
          <div className={styles.cardGrid}>
            {words.map((word) => <article className={styles.card} key={word.arabic}>
              <h3 className={styles.arabic} lang="ar" dir="rtl">{word.arabic}</h3>
              <p dir="ltr">{word.reading}</p>
              <p>{ar ? "الجذر" : "Root"}: <span lang="ar" dir="rtl">{word.root}</span></p>
              <p>{ar ? word.meaning.ar : word.meaning.en}</p>
              <VerseLink surah={word.verse[0]} ayah={word.verse[1]} ar={ar} />
            </article>)}
          </div>
          <Link className={`${styles.actionLink} gold-medallion`} href="/mushaf">{ar ? "تعلّم المزيد في المصحف" : "Explore words in the Mushaf"} ↗</Link>
        </Section>

        <Section id="family" ar={ar}>
          <p className={styles.muted}>{ar ? "للأطفال من ٥ إلى ١٢ عامًا مع الأسرة: اقرأوا قصة ثم جرّبوا الأسئلة معًا." : "For children ages 5–12 with their families: read a story, then try these questions together."}</p>
          <Link className={`${styles.actionLink} gold-medallion`} href="/quran-stories">{ar ? "افتح قصص القرآن للأطفال" : "Open Quran stories for children"} ↗</Link>
          <Link className={`${styles.actionLink} gold-medallion`} href="/quran-stories/journeys">{ar ? "استكشف خرائط قصص الأنبياء" : "Explore the prophets’ story maps"} ↗</Link>
          <div className={styles.cardGrid}>
            {familyQuestions.map((item, index) => <div role="group" aria-labelledby={`family-question-${index}`} className={`${styles.card} ${styles.question}`} key={item.question.en}>
              <h3 id={`family-question-${index}`}>
                <span className={styles.questionNumber} aria-hidden="true">{new Intl.NumberFormat(ar ? "ar" : "en").format(index + 1)}</span>
                <span>{ar ? item.question.ar : item.question.en}</span>
              </h3>
              {item.options.map((option, optionIndex) => <button type="button" className={styles.answer} aria-pressed={answers[index] === optionIndex} key={option.en} onClick={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))}>{ar ? option.ar : option.en}</button>)}
              {answers[index] !== undefined && <p role="status">{answers[index] === item.answer ? (ar ? "أحسنت!" : "Well done!") : (ar ? "حاول مرة أخرى." : "Try again.")} <VerseLink surah={item.verse[0]} ayah={item.verse[1]} ar={ar} /></p>}
            </div>)}
          </div>
        </Section>

        <Section id="notes" ar={ar}>
          <p className={styles.muted}>{ar ? "احفظ آية من صفحة السورة، ثم أضف إليها ملاحظة خاصة ونظّمها في مجموعة. تبقى الملاحظات على هذا الجهاز ولا تتزامن؛ قد تُفقد عند حذف بيانات المتصفح." : "Bookmark a verse on its surah page, then add a private note and organize it in a collection. Notes stay on this device and do not sync; clearing browser data may remove them."}</p>
          <div className={styles.links}>
            <Link className={styles.actionLink} href="/saved">{ar ? "افتح آياتي وملاحظاتي" : "Open saved verses and notes"} ↗</Link>
            <Link className={styles.actionLink} href="/mushaf">{ar ? "افتح المصحف" : "Open the Mushaf"} ↗</Link>
          </div>
        </Section>

        <Section id="goals" ar={ar}><Goals ar={ar} /></Section>

        <Section id="tajweed" ar={ar}><CreativeTajweed ar={ar} dark={darkMode} /></Section>

        <Section id="journeys" ar={ar}><CreativeJourneys ar={ar} /></Section>

        <Section id="garden" ar={ar}><CreativeGarden ar={ar} /></Section>

        <Section id="timeline" ar={ar}>
          <p className={creativeStyles.intro}>{ar ? "محطات مختارة من السيرة النبوية مع آيات ذات صلة. التواريخ الميلادية تقريبية حيث يلزم، وقد تتعدد أقوال المؤرخين في التفاصيل." : "Selected milestones from the Prophet's life with related Quran passages. Common Era dates are approximate where appropriate, and historians may differ on details."}</p>
          <ol className={creativeStyles.timeline}>
            {timeline.map((event) => <li className={creativeStyles.card} key={event.title.en}>
              <time>{ar ? event.year.ar : event.year.en}</time>
              <h3>{ar ? event.title.ar : event.title.en}</h3>
              <p>{ar ? event.description.ar : event.description.en}</p>
              <div className={styles.links}>
                <VerseLink surah={event.verse[0]} ayah={event.verse[1]} ar={ar} />
                <a href={event.source} target="_blank" rel="noreferrer">{ar ? "المصدر التاريخي" : "Historical source"} ↗</a>
              </div>
            </li>)}
          </ol>
        </Section>

        <Section id="cards" ar={ar}><CreativeCards ar={ar} /></Section>
      </div>
    </main>
  );
}

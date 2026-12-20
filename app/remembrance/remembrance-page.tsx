"use client";

import Link from "next/link";
import { useAppSetting } from "@/lib/app-settings";
import styles from "./remembrance.module.css";

const prayers = [
  {
    titleAr: "لمن سبقونا بالإيمان",
    titleEn: "For those who preceded us in faith",
    arabic: "رَبَّنَا اغْفِرْ لَنَا وَلِإِخْوَانِنَا الَّذِينَ سَبَقُونَا بِالْإِيمَانِ وَلَا تَجْعَلْ فِي قُلُوبِنَا غِلًّا لِلَّذِينَ آمَنُوا رَبَّنَا إِنَّكَ رَءُوفٌ رَحِيمٌ",
    english: "Our Lord, forgive us and our fellow believers who preceded us in faith. Leave no bitterness in our hearts towards those who believe. Our Lord, You are truly kind and merciful.",
    sourceAr: "سورة الحشر، الآية ١٠",
    sourceEn: "Quran 59:10",
    href: "/surah/59",
    external: false,
  },
  {
    titleAr: "للوالدين والمؤمنين",
    titleEn: "For parents and believers",
    arabic: "رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ",
    english: "Our Lord, forgive me, my parents and the believers on the Day of Reckoning.",
    sourceAr: "سورة إبراهيم، الآية ٤١",
    sourceEn: "Quran 14:41",
    href: "/surah/14",
    external: false,
  },
  {
    titleAr: "من دعاء النبي ﷺ للميت",
    titleEn: "From the Prophet’s ﷺ prayer for the deceased",
    arabic: "اللَّهُمَّ اغْفِرْ لَهُ وَارْحَمْهُ، وَعَافِهِ وَاعْفُ عَنْهُ",
    english: "O Allah, forgive him and have mercy on him, grant him well-being and pardon him.",
    sourceAr: "صحيح مسلم ٩٦٣، جزء من الدعاء",
    sourceEn: "Sahih Muslim 963, excerpt",
    href: "https://sunnah.com/muslim/11/109",
    external: true,
  },
];

export default function RemembranceSection() {
  const [language] = useAppSetting("language");
  const isArabic = language === "ar";

  return (
    <section id="remembrance" aria-labelledby="remembrance-heading" className={styles.page} dir={isArabic ? "rtl" : "ltr"} lang={language}>
      <div className={styles.container}>
        <header className={styles.hero}>
          <div className={styles.heroOrnament} aria-hidden="true">
            <svg viewBox="0 0 160 210" fill="none">
              <path d="M22 204V94c0-41 22-57 43-70C73 19 79 11 80 4c1 7 7 15 15 20 21 13 43 29 43 70v110" />
              <path d="M32 204V97c0-35 19-49 37-60 5-3 9-7 11-11 2 4 6 8 11 11 18 11 37 25 37 60v107" />
              <path d="m80 70 4 13 13-4-8 11 11 8-14-1-2 14-5-13-13 5 8-11-11-8 14 1z" />
              <circle cx="80" cy="145" r="31" />
              <path d="M80 119v52M54 145h52M62 127l36 36m0-36-36 36" />
            </svg>
          </div>
          <div className={styles.heroContent}>
            <p className={styles.eyebrow}>{isArabic ? "ذكرى ودعاء" : "In remembrance and prayer"}</p>
            <h2 id="remembrance-heading">{isArabic ? "الدعاء للمتوفين" : "Prayers for the departed"}</h2>
            <p>{isArabic ? "مساحة للدعاء بالرحمة والمغفرة لمن سبقونا." : "A space to remember those who have passed and pray for mercy and forgiveness."}</p>
            <a className={styles.heroLink} href="#prayers">{isArabic ? "أدعية للمتوفين" : "Read the supplications"} <span aria-hidden="true">↓</span></a>
          </div>
        </header>

        <section className={`${styles.dedication} ornate-panel`} data-reveal aria-labelledby="dedication-heading">
          <span className={styles.motif} aria-hidden="true">✦</span>
          <p className={styles.eyebrow}>{isArabic ? "إهداء ودعاء" : "A dedication and prayer"}</p>
          <h3 id="dedication-heading">{isArabic ? "دعاء وإهداء" : "A prayer of dedication"}</h3>
          <div className={styles.dedicationText} lang="ar" dir="rtl">
            <p className={styles.bismillah}>بسم الله الرحمن الرحيم</p>
            <p>اللهم اجعل هذا العمل خالصًا لوجهك الكريم، واجعل ثواب ما يُقرأ من آيات كتابك العظيم نورًا ورحمةً ومغفرةً لمن أُهدي إليه هذا العمل.</p>
            <p>اللهم آنس وحشته/وحشتها، ونوّر مرقده/مرقدها، وارفع درجته/درجتها في المهديين، واجعل القرآن الكريم شفيعًا له/لها، واجمعنا به/بها في جنات النعيم.</p>
            <p>نسألكم الدعاء بالرحمة والمغفرة، وأن يتقبل الله منا ومنكم صالح الأعمال.</p>
          </div>
          {!isArabic && (
            <div className={styles.dedicationTranslation} lang="en" dir="ltr">
              <p>In the name of Allah, the Most Merciful, the Especially Merciful.</p>
              <p>O Allah, make this work sincere for Your noble sake. Make the reward of the verses of Your magnificent Book that are read a light, mercy and forgiveness for the one to whom this work is dedicated.</p>
              <p>O Allah, comfort them in their solitude, illuminate their resting place, raise their rank among the guided, make the Noble Quran an intercessor for them, and reunite us with them in the gardens of bliss.</p>
              <p>We ask you to pray for mercy and forgiveness, and that Allah accepts our good deeds and yours.</p>
            </div>
          )}
        </section>

        <section id="prayers" className={styles.prayers} aria-labelledby="prayers-heading">
          <div className={styles.sectionHeading}>
            <p className={styles.eyebrow}>{isArabic ? "من القرآن والسنة" : "From the Quran and Sunnah"}</p>
            <h3 id="prayers-heading">{isArabic ? "أدعية بالرحمة والمغفرة" : "Supplications for mercy and forgiveness"}</h3>
            <p>{isArabic ? "ندعو لأنفسنا ولوالدينا وللمؤمنين الذين سبقونا." : "Prayers for ourselves, our parents and the believers who came before us."}</p>
          </div>
          <div className={styles.prayerGrid}>
            {prayers.map((prayer, index) => (
              <article className={styles.prayerCard} data-reveal key={prayer.href}>
                <div className={styles.cardTop}>
                  <span className={styles.cardNumber} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
                  <span aria-hidden="true">✧</span>
                </div>
                <h4>{isArabic ? prayer.titleAr : prayer.titleEn}</h4>
                <p className={styles.arabicPrayer} lang="ar" dir="rtl">{prayer.arabic}</p>
                {!isArabic && <p className={styles.prayerTranslation} lang="en" dir="ltr">{prayer.english}</p>}
                {prayer.external ? (
                  <a className={styles.source} href={prayer.href} target="_blank" rel="noopener noreferrer">
                    {isArabic ? prayer.sourceAr : prayer.sourceEn} <span aria-hidden="true">↗</span>
                  </a>
                ) : (
                  <Link className={styles.source} href={prayer.href}>
                    {isArabic ? prayer.sourceAr : prayer.sourceEn} <span aria-hidden="true">↗</span>
                  </Link>
                )}
              </article>
            ))}
          </div>
        </section>

        <aside className={styles.closing}>
          <p lang="ar" dir="rtl">اللهم اغفر للمسلمين والمسلمات، المؤمنين والمؤمنات، الأحياء منهم والأموات.</p>
          {!isArabic && <p className={styles.closingTranslation}>O Allah, forgive the Muslim men and women, the believing men and women, the living among them and the departed.</p>}
          <div className={styles.actions}>
            <Link href="/mushaf">{isArabic ? "اقرأ القرآن" : "Read the Quran"}</Link>
            <Link href="/azkar">{isArabic ? "تصفح الأذكار" : "Browse remembrances"}</Link>
          </div>
        </aside>
      </div>
    </section>
  );
}

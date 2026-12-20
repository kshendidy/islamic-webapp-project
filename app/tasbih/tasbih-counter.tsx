"use client";

import Link from "next/link";
import { useState } from "react";
import { useAppSetting } from "@/lib/app-settings";
import styles from "./tasbih.module.css";

const phrases = [
  { ar: "سُبْحَانَ اللَّهِ", en: "Glory be to Allah" },
  { ar: "الْحَمْدُ لِلَّهِ", en: "Praise be to Allah" },
  { ar: "اللَّهُ أَكْبَرُ", en: "Allah is the Greatest" },
  { ar: "أَسْتَغْفِرُ اللَّهَ", en: "I seek Allah’s forgiveness" },
  { ar: "لَا إِلَٰهَ إِلَّا اللَّهُ", en: "There is no god but Allah" },
];

const goals = [33, 99, 100];
const beads = Array.from({ length: 33 }, (_, index) => {
  const angle = (-90 + (index * 360) / 33) * (Math.PI / 180);
  return { x: 200 + 145 * Math.cos(angle), y: 190 + 145 * Math.sin(angle) };
});

export default function TasbihCounter() {
  const [language, setLanguage] = useAppSetting("language");
  const [darkMode] = useAppSetting("darkMode");
  const [phrase, setPhrase] = useState(0);
  const [goal, setGoal] = useState(33);
  const [count, setCount] = useState(0);
  const isArabic = language === "ar";
  const locale = isArabic ? "ar-EG" : "en-US";
  const round = count === 0 ? 0 : Math.floor((count - 1) / goal);
  const progress = count === 0 ? 0 : ((count - 1) % goal) + 1;
  const litBeads = Math.ceil((progress / goal) * beads.length);

  return (
    <main dir={isArabic ? "rtl" : "ltr"} lang={language} className={`${styles.page} ${darkMode ? styles.dark : ""}`}>
      <div className={styles.container}>
        <nav className={styles.navigation}>
          <Link href="/" className={styles.navButton}>
            {isArabic ? "العودة إلى الرئيسية" : "Back to home"}
          </Link>
          <button type="button" onClick={() => setLanguage(isArabic ? "en" : "ar")} className={styles.navButton}>
            {isArabic ? "English" : "العربية"}
          </button>
        </nav>

        <header className={styles.header}>
          <p>{isArabic ? "لحظات من السكينة" : "A moment of tranquility"}</p>
          <h1>{isArabic ? "السبحة الإلكترونية" : "Prayer beads"}</h1>
          <span>{isArabic ? "رافق ذكرك تسبيحةً بعد تسبيحة" : "Make space for remembrance, one bead at a time."}</span>
        </header>

        <section className={styles.card} aria-labelledby="tasbih-heading">
          <div className={styles.intro}>
            <p className={styles.eyebrow}>{isArabic ? "اختر ذكرك" : "Choose a remembrance"}</p>
            <h2 id="tasbih-heading">{isArabic ? "بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ" : "Find peace in remembrance"}</h2>
            <p>{isArabic ? "اختر الذكر والعدد، ثم اضغط على السبحة للتسبيح." : "Choose a phrase and a goal, then tap the beads to count."}</p>
          </div>

          <div className={styles.phrases} aria-label={isArabic ? "اختيار الذكر" : "Choose a remembrance"}>
            {phrases.map((item, index) => (
              <button
                key={item.ar}
                type="button"
                lang="ar"
                onClick={() => setPhrase(index)}
                aria-pressed={phrase === index}
                className={`${styles.phrase} ${phrase === index ? styles.selected : ""}`}
              >
                {item.ar}
              </button>
            ))}
          </div>

          <div className={styles.beadArea} data-complete={count > 0 && progress === goal}>
            <button
              type="button"
              onClick={() => setCount((current) => current + 1)}
              className={styles.beadButton}
              aria-label={isArabic ? "اضغط لإضافة تسبيحة" : "Count one remembrance"}
            >
              <svg viewBox="0 0 400 450" className={styles.beads} aria-hidden="true">
                <defs>
                  <radialGradient id="bead-amber" cx="30%" cy="25%">
                    <stop offset="0" stopColor="#ffe7ad" />
                    <stop offset=".38" stopColor="#c98635" />
                    <stop offset="1" stopColor="#66300f" />
                  </radialGradient>
                  <radialGradient id="bead-gold" cx="30%" cy="25%">
                    <stop offset="0" stopColor="#fff5c9" />
                    <stop offset=".45" stopColor="#efc461" />
                    <stop offset="1" stopColor="#a66518" />
                  </radialGradient>
                </defs>
                <circle cx="200" cy="190" r="145" fill="none" stroke="#b37b39" strokeWidth="3" />
                <circle cx="200" cy="190" r="113" fill="none" stroke="#d4ab70" strokeWidth="1" strokeDasharray="3 7" />
                {beads.map((bead, index) => (
                  <circle key={index} cx={bead.x} cy={bead.y} r="11.5" fill={index < litBeads ? "url(#bead-gold)" : "url(#bead-amber)"} stroke="#8e531f" strokeWidth="1" />
                ))}
                <path d="M200 336 L200 355" stroke="#a56a2d" strokeWidth="4" />
                <path d="M200 347 C188 354 187 371 200 382 C213 371 212 354 200 347Z" fill="url(#bead-gold)" stroke="#8e531f" />
                <path d="M200 380 L200 391 M193 390 L187 423 M198 390 L196 429 M203 390 L204 429 M208 390 L213 423" fill="none" stroke="#a66c2b" strokeWidth="3" strokeLinecap="round" />
              </svg>
              <svg className={styles.progressRing} viewBox="0 0 100 100" aria-hidden="true">
                <circle cx="50" cy="50" r="46" pathLength="100" />
                <circle cx="50" cy="50" r="46" pathLength="100" style={{ strokeDashoffset: 100 - (progress / goal) * 100 }} />
              </svg>
              <span className={styles.beadCenter}>
                <span className={styles.currentPhrase} lang="ar" dir="rtl">{phrases[phrase].ar}</span>
                {!isArabic && <span className={styles.translation}>{phrases[phrase].en}</span>}
                <span className={styles.count} aria-hidden="true">{count.toLocaleString(locale)}</span>
                <span className={styles.tap}>{isArabic ? "اضغط للتسبيح" : "Tap to count"}</span>
              </span>
            </button>
          </div>

          <div className={styles.stats} aria-live="polite" aria-atomic="true">
            {isArabic
              ? `العدد ${count.toLocaleString(locale)}، التقدم ${progress.toLocaleString(locale)} من ${goal.toLocaleString(locale)}، الدورات المكتملة ${Math.floor(count / goal).toLocaleString(locale)}`
              : `Count ${count.toLocaleString(locale)}, progress ${progress.toLocaleString(locale)} of ${goal.toLocaleString(locale)}, completed rounds ${Math.floor(count / goal).toLocaleString(locale)}`}
          </div>
          <div className={styles.progressTrack} role="progressbar" aria-label={isArabic ? "تقدم الدورة" : "Round progress"} aria-valuemin={0} aria-valuemax={goal} aria-valuenow={progress}>
            <span style={{ width: `${(progress / goal) * 100}%` }} />
          </div>
          <p className={styles.rounds}>
            {isArabic ? "الدورة الحالية" : "Current round"}: {(round + 1).toLocaleString(locale)}
          </p>

          <div className={styles.controls}>
            <fieldset className={styles.goals}>
              <legend>{isArabic ? "عدد التسبيحات في الدورة" : "Remembrances per round"}</legend>
              {goals.map((value) => (
                <button key={value} type="button" aria-pressed={goal === value} onClick={() => setGoal(value)} className={`${styles.goal} ${goal === value ? styles.goalSelected : ""}`}>
                  {value.toLocaleString(locale)}
                </button>
              ))}
            </fieldset>
            <button type="button" onClick={() => setCount(0)} className={styles.reset}>
              {isArabic ? "إعادة العداد" : "Reset counter"}
            </button>
          </div>
        </section>
      </div>
    </main>
  );
}

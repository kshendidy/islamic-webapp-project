"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useAppSetting } from "@/lib/app-settings";
import { regions, storyJourneys } from "./journey-data";
import styles from "./story-journeys.module.css";

const land = "M449 86L425 101L428 108L429 111L392 126L375 122L366 107L383 105L386 105L391 96L417 97L449 86Z M61 85L80 97L108 95L135 97L134 104L153 99L149 110L97 113L98 107L54 100L61 85Z M1000 291L985 295L962 283L949 297L928 296L935 312L932 320L943 348L957 380L975 388L981 401L1000 413L1000 700L682 700L676 682L652 657L636 651L612 616L608 590L610 568L589 527L572 513L553 505L541 484L543 476L533 457L523 449L509 421L487 391L469 366L451 366L457 346L458 333L463 318L462 313L451 328L444 356L434 375L426 381L414 369L398 353L372 300L369 304L383 342L405 379L432 437L445 457L457 478L489 518L482 525L483 549L525 582L531 589L542 626L535 632L540 670L549 700L0 700L0 193L32 198L44 214L57 214L69 220L104 225L113 237L161 236L195 246L230 257L247 263L274 251L289 240L321 237L346 242L356 260L364 248L393 257L420 259L438 250L448 238L446 236L455 218L463 191L468 181L469 181L482 151L499 125L500 124L497 95L505 80L492 64L506 50L484 53L454 44L430 66L375 70L346 50L308 49L300 64L275 68L240 49L201 49L180 13L164 0L73 0L73 13L40 3L50 22L28 26L41 58L18 59L0 49L0 0L1000 0Z";

export default function StoryJourneys() {
  const [language] = useAppSetting("language");
  const ar = language === "ar";
  const [journeyIndex, setJourneyIndex] = useState(0);
  const [stopIndex, setStopIndex] = useState(0);
  const journey = storyJourneys[journeyIndex];
  const stop = journey.stops[stopIndex];
  const regionIds = [...new Set(journey.stops.flatMap((item) => item.region ? [item.region] : []))];

  useEffect(() => {
    function syncHash() {
      const index = storyJourneys.findIndex((item) => `#${item.id}` === window.location.hash);
      if (index >= 0) {
        setJourneyIndex(index);
        setStopIndex(0);
      }
    }
    syncHash();
    window.addEventListener("hashchange", syncHash);
    return () => window.removeEventListener("hashchange", syncHash);
  }, []);

  function chooseJourney(index: number) {
    setJourneyIndex(index);
    setStopIndex(0);
    window.history.replaceState(window.history.state, "", `#${storyJourneys[index].id}`);
  }

  return (
    <main className={styles.page} dir={ar ? "rtl" : "ltr"} lang={language}>
      <div className={styles.container}>
        <nav className={styles.breadcrumb} aria-label={ar ? "مسار التنقل" : "Breadcrumb"}>
          <Link href="/quran-stories">{ar ? "قصص القرآن" : "Quran stories"}</Link>
          <span aria-hidden="true"> / </span>
          <span>{ar ? "خرائط القصص" : "Story maps"}</span>
        </nav>

        <header className={`${styles.hero} ornate-panel`}>
          <span className={styles.heroMark} aria-hidden="true">۞</span>
          <p className={styles.eyebrow}>{ar ? "رحلة في القصص القرآني" : "A journey through Quranic stories"}</p>
          <h1>{ar ? "خرائط قصص الأنبياء" : "Journeys through the stories"}</h1>
          <p>{ar ? "استكشف محطات مختارة من قصص الأنبياء، واقرأ الآيات والمصادر وراء كل محطة." : "Explore selected milestones in the stories of the prophets, with the verses and sources behind each stop."}</p>
        </header>

        <aside className={styles.disclaimer}>
          <strong>{ar ? "عن الخريطة" : "About the map"}</strong>
          <p>{ar ? "الخريطة تستخدم جغرافيا حديثة تقريبية للتوضيح، لا حدودًا تاريخية. الدوائر تشير إلى مناطق عامة وليست مواقع دقيقة. لا تُرسم طرق مفترضة، والمحطات التي لم يُحدد موضعها تظهر بلا علامة. قد يختلف المفسرون والمؤرخون في بعض المواضع." : "This map uses approximate modern geography for orientation, not historical borders. Circles indicate broad areas, not exact sites. No speculative routes are drawn; stops without a determined location have no marker. Interpretations and historical identifications can differ."}</p>
        </aside>

        <section className={styles.explorer} aria-labelledby="journey-heading">
          <div className={styles.sectionTitle}>
            <div>
              <p className={styles.eyebrow}>{ar ? "اختر قصة" : "Choose a story"}</p>
              <h2 id="journey-heading">{ar ? "استكشف الرحلات" : "Explore the journeys"}</h2>
            </div>
            <span aria-hidden="true">✦</span>
          </div>
          <div className={styles.storyChoices} role="group" aria-label={ar ? "اختر قصة نبي" : "Choose a prophet's story"}>
            {storyJourneys.map((item, index) => (
              <button key={item.id} type="button" className={styles.storyChoice} aria-pressed={journeyIndex === index} onClick={() => chooseJourney(index)}>
                {ar ? item.title.ar : item.title.en}
              </button>
            ))}
          </div>

          <div className={styles.journeyIntro}>
            <h3>{ar ? journey.title.ar : journey.title.en}</h3>
            <p>{ar ? journey.introduction.ar : journey.introduction.en}</p>
            <Link href={`/quran-stories/${journey.id}`}>{ar ? "اقرأ القصة الكاملة" : "Read the full story"} ↗</Link>
          </div>

          <div className={styles.mapLayout}>
            <div>
              <div className={styles.map} role="group" aria-label={ar ? "خريطة المناطق التقريبية. اختر منطقة لعرض أول محطة مرتبطة بها." : "Map of approximate regions. Select a region to show its first related stop."}>
                <svg className={styles.mapArtwork} viewBox="0 0 1000 700" preserveAspectRatio="none" aria-hidden="true">
                  <defs>
                    <pattern id="story-map-grid" width="100" height="100" patternUnits="userSpaceOnUse">
                      <path d="M100 0H0V100" fill="none" stroke="#e0c47f" strokeOpacity=".12" strokeWidth="1" />
                    </pattern>
                    <linearGradient id="story-map-land" x1="0" x2="1" y1="0" y2="1">
                      <stop stopColor="#285c4c" /><stop offset="1" stopColor="#183a35" />
                    </linearGradient>
                  </defs>
                  <rect width="1000" height="700" fill="#09272c" />
                  <path d={land} fill="url(#story-map-land)" stroke="#b59b5d" strokeOpacity=".7" strokeWidth="2" />
                  <rect width="1000" height="700" fill="url(#story-map-grid)" />
                  <circle cx="87" cy="85" r="36" fill="none" stroke="#e3c677" strokeOpacity=".7" strokeWidth="2" />
                  <path d="M87 52V118M54 85H120M87 52L80 85L87 78L94 85Z" fill="#e3c677" stroke="#e3c677" strokeWidth="2" />
                </svg>
                {regionIds.map((id) => {
                  const region = regions[id];
                  const active = stop.region === id;
                  return (
                    <button
                      type="button"
                      key={id}
                      className={styles.region}
                      style={{ left: `${region.x}%`, top: `${region.y}%` }}
                      aria-pressed={active}
                      aria-label={`${ar ? region.label.ar : region.label.en} — ${ar ? "منطقة تقريبية، عرض أول محطة مرتبطة" : "approximate area, show first related stop"}`}
                      onClick={() => setStopIndex(journey.stops.findIndex((item) => item.region === id))}
                    >
                      <span className={styles.regionDot} aria-hidden="true">✦</span>
                      <span className={styles.regionLabel}>{ar ? region.label.ar : region.label.en}</span>
                    </button>
                  );
                })}
              </div>
              <p className={styles.mapCaption}>{ar ? "الدوائر مناطق تقريبية وليست علامات لمواقع دقيقة · تضاريس مبسطة من Natural Earth" : "Circles are approximate areas, not exact sites · Simplified geography: Natural Earth"}</p>
              {!stop.region && <p className={styles.unmapped} role="status">{ar ? "هذه المحطة بلا علامة: الموضع الدقيق غير محدد في المصادر المذكورة." : "This stop has no marker: its precise location is not established by the cited sources."}</p>}
            </div>

            <div className={styles.stops}>
              <h4>{ar ? "محطات القصة" : "Story stops"}</h4>
              <ol>
                {journey.stops.map((item, index) => (
                  <li key={item.id}>
                    <button type="button" className={styles.stopButton} aria-current={stopIndex === index ? "step" : undefined} onClick={() => setStopIndex(index)}>
                      <span className={styles.stopNumber}>{index + 1}</span>
                      <span>{ar ? item.title.ar : item.title.en}<small>{item.region ? (ar ? "منطقة تقريبية" : "Approximate area") : (ar ? "الموضع غير محدد" : "Location unspecified")}</small></span>
                    </button>
                  </li>
                ))}
              </ol>
            </div>
          </div>

          <article className={styles.detail} aria-labelledby="stop-heading" aria-live="polite">
            <p className={styles.eyebrow}>{ar ? "المحطة" : "Stop"} {stopIndex + 1} / {journey.stops.length}</p>
            <h3 id="stop-heading">{ar ? stop.title.ar : stop.title.en}</h3>
            <p>{ar ? stop.summary.ar : stop.summary.en}</p>
            <div className={styles.caveat}>
              <strong>{ar ? "ما نعرفه وما لا نحدده" : "What is—and is not—located"}</strong>
              <p>{ar ? stop.uncertainty.ar : stop.uncertainty.en}</p>
            </div>
            <div className={styles.references}>
              <strong>{ar ? "الآيات والمصادر" : "Verses and sources"}</strong>
              {stop.references.map((reference) => <a key={reference.href} href={reference.href} target="_blank" rel="noreferrer">{ar ? reference.label.ar : reference.label.en} ↗</a>)}
            </div>
            <div className={styles.controls}>
              <button type="button" disabled={stopIndex === 0} onClick={() => setStopIndex(stopIndex - 1)}>{ar ? "السابق" : "Previous"}</button>
              <button type="button" disabled={stopIndex === journey.stops.length - 1} onClick={() => setStopIndex(stopIndex + 1)}>{ar ? "المحطة التالية" : "Next stop"}</button>
            </div>
          </article>
        </section>
      </div>
    </main>
  );
}

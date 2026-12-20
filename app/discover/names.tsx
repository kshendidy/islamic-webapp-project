"use client";

import { useState } from "react";
import { featuredNames } from "./content";
import styles from "./discover.module.css";

type Name = { number: number; name: string; transliteration: string; meaning: string };

function parseNames(value: unknown): Name[] {
  if (typeof value !== "object" || value === null || !("data" in value) || !Array.isArray(value.data)) {
    throw new Error("Names API returned an invalid response.");
  }
  const names: Name[] = value.data.map((item: unknown) => {
    if (
      typeof item !== "object" || item === null ||
      !("number" in item) || typeof item.number !== "number" ||
      !("name" in item) || typeof item.name !== "string" ||
      !("transliteration" in item) || typeof item.transliteration !== "string" ||
      !("en" in item) || typeof item.en !== "object" || item.en === null ||
      !("meaning" in item.en) || typeof item.en.meaning !== "string"
    ) throw new Error("Names API returned an invalid entry.");
    return { number: item.number, name: item.name, transliteration: item.transliteration, meaning: item.en.meaning };
  });
  if (names.length !== 99 || new Set(names.map((name) => name.number)).size !== 99) {
    throw new Error("Names API returned an incomplete list.");
  }
  return names;
}

export default function Names({ ar }: { ar: boolean }) {
  const [names, setNames] = useState<Name[]>([]);
  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">("idle");
  const [query, setQuery] = useState("");

  async function loadNames() {
    setStatus("loading");
    try {
      const response = await fetch("https://api.aladhan.com/v1/asmaAlHusna");
      if (!response.ok) throw new Error(`Names API returned ${response.status}.`);
      setNames(parseNames(await response.json()));
      setStatus("ready");
    } catch (cause) {
      console.error("Could not load the names of Allah.", cause);
      setStatus("error");
    }
  }
  const term = query.trim().toLocaleLowerCase();
  const visible = names.filter((name) => [name.name, name.transliteration, name.meaning].some((value) => value.toLocaleLowerCase().includes(term)));

  return (
    <>
      <p className={styles.muted}>{ar ? "تأملات مختارة مع مواضع من القرآن؛ ثم قائمة شائعة للأسماء من AlAdhan. قد تختلف القوائم بين أهل العلم." : "Selected reflections with Quran references, followed by a commonly circulated list from AlAdhan. Scholarly enumerations can differ."}</p>
      <div className={styles.cardGrid}>
        {featuredNames.map((name) => (
          <article className={styles.card} key={name.name}>
            <h3 lang="ar" className={styles.arabic}>{name.name}</h3>
            <p>{ar ? name.meaning.ar : name.meaning.en}</p>
            <p className={styles.muted}>{ar ? name.reflection.ar : name.reflection.en}</p>
            <a href={`https://quran.com/${name.verse[0]}/${name.verse[1]}`} target="_blank" rel="noreferrer">Quran.com {name.verse[0]}:{name.verse[1]} ↗</a>
          </article>
        ))}
      </div>
      <div className={styles.namesBrowser}>
        <p>{ar ? "القائمة الكاملة تعرض الاسم بالعربية وكتابته بحروف لاتينية ومعناه بالإنجليزية، وتتطلب اتصالًا بالإنترنت." : "The full list shows Arabic names, transliterations and English meanings and requires an internet connection."}</p>
        {status !== "ready" && <button type="button" onClick={loadNames} disabled={status === "loading"}>{status === "loading" ? (ar ? "جارٍ التحميل…" : "Loading…") : status === "error" ? (ar ? "إعادة المحاولة" : "Try again") : (ar ? "عرض قائمة الأسماء" : "Load the names")}</button>}
        {status === "error" && <p role="alert" className={styles.error}>{ar ? "تعذّر تحميل الأسماء من المصدر. تحقّق من الاتصال وأعد المحاولة." : "Could not load names from the source. Check your connection and try again."}</p>}
        {status === "ready" && <>
          <label className={styles.field}>
            <span>{ar ? "ابحث في الأسماء" : "Search names"}</span>
            <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
          </label>
          <p className={styles.muted} role="status">{ar ? `${visible.length} اسم` : `${visible.length} names`}</p>
          <div className={styles.namesGrid}>{visible.map((name) => (
            <article key={name.number} className={styles.nameCard}>
              <span>{name.number}</span>
              <strong lang="ar" dir="rtl">{name.name}</strong>
              <span dir="ltr">{name.transliteration} · {name.meaning}</span>
            </article>
          ))}</div>
        </>}
        <p className={styles.muted}><a href="https://aladhan.com/asma-al-husna-api" target="_blank" rel="noreferrer">{ar ? "المصدر: AlAdhan ↗" : "Source: AlAdhan ↗"}</a></p>
      </div>
    </>
  );
}

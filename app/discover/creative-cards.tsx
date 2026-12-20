"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { fetchCreativeVerse, type CreativeVerse } from "@/lib/creative-verse";
import { renderVerseCard } from "@/lib/verse-card";
import styles from "./creative.module.css";

type Card = { verse: CreativeVerse; blob: Blob; url: string };

export default function CreativeCards({ ar }: { ar: boolean }) {
  const [surah, setSurah] = useState("1");
  const [ayah, setAyah] = useState("1");
  const [card, setCard] = useState<Card | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);

  useEffect(() => () => request.current?.abort(), []);
  useEffect(() => () => { if (card) URL.revokeObjectURL(card.url); }, [card]);

  async function create(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setBusy(true);
    setError("");
    try {
      const verse = await fetchCreativeVerse(Number(surah), Number(ayah), controller.signal);
      const blob = await renderVerseCard(verse);
      if (controller.signal.aborted) return;
      setCard({ verse, blob, url: URL.createObjectURL(blob) });
    } catch (failure) {
      if (controller.signal.aborted) return;
      console.error("Could not create verse card.", failure);
      setError(ar ? "تعذر إنشاء البطاقة. تحقق من رقم الآية واتصالك وحاول مجددًا." : "Could not create the card. Check the reference and connection, then try again.");
    } finally {
      if (!controller.signal.aborted) setBusy(false);
    }
  }

  async function share() {
    if (!card) return;
    const file = new File([card.blob], `quran-${card.verse.surah}-${card.verse.ayah}.png`, { type: "image/png" });
    if (!navigator.share || !navigator.canShare?.({ files: [file] })) {
      setError(ar ? "مشاركة الصور غير مدعومة هنا؛ نزّل البطاقة وشاركها من جهازك." : "Image sharing is unavailable here; download the card and share it from your device.");
      return;
    }
    try {
      setError("");
      await navigator.share({ files: [file], title: `Quran ${card.verse.surah}:${card.verse.ayah}` });
    } catch (failure) {
      if (failure instanceof DOMException && failure.name === "AbortError") return;
      console.error("Could not share verse card.", failure);
      setError(ar ? "تعذرت مشاركة البطاقة؛ يمكنك تنزيلها." : "Could not share the card; you can download it instead.");
    }
  }

  return <>
    <p className={styles.intro}>{ar ? "أنشئ بطاقة قابلة للتنزيل بآية كاملة وترجمة إنجليزية مع نسبتها. قد يزداد طول البطاقة تلقائيًا لئلا يُقصّ النص." : "Create a downloadable card with a complete verse, attributed English translation and citation. The card grows to avoid clipping long verses."}</p>
    <form className={styles.controls} onSubmit={create}>
      <label className={styles.field}>{ar ? "السورة" : "Surah"}<input type="number" min="1" max="114" required value={surah} onChange={(event) => setSurah(event.target.value)} /></label>
      <label className={styles.field}>{ar ? "الآية" : "Verse"}<input type="number" min="1" max="286" required value={ayah} onChange={(event) => setAyah(event.target.value)} /></label>
      <button className={styles.button} type="submit" disabled={busy}>{busy ? (ar ? "جارٍ الإنشاء…" : "Creating…") : (ar ? "إنشاء البطاقة" : "Create card")}</button>
    </form>
    {error && <p role="alert" className={styles.error}>{error}</p>}
    {card && <>
      {/* The generated image has a full text equivalent below. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img className={styles.preview} src={card.url} alt={`${ar ? "بطاقة الآية" : "Verse card"} ${card.verse.surah}:${card.verse.ayah}`} />
      <p className={styles.verse} lang="ar" dir="rtl">{card.verse.arabic}</p>
      <p className={styles.translation} lang="en" dir="ltr">{card.verse.translation} — M. Pickthall, {card.verse.surah}:{card.verse.ayah}</p>
      <div className={styles.controls}>
        <a className={styles.button} href={card.url} download={`quran-${card.verse.surah}-${card.verse.ayah}.png`}>{ar ? "تنزيل PNG" : "Download PNG"}</a>
        <button type="button" className={styles.button} onClick={share}>{ar ? "مشاركة" : "Share"}</button>
      </div>
    </>}
    <p className={styles.intro}>{ar ? "النص العثماني والترجمة الإنجليزية لمرمادوك بيكثال عبر AlQuran Cloud." : "Uthmani text and Marmaduke Pickthall's English translation via AlQuran Cloud."}</p>
  </>;
}

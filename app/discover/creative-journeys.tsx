"use client";

import { useEffect, useRef, useState } from "react";
import { getMp3QuranAudioUrl } from "@/lib/mp3quran-recitation";
import { journeys } from "./creative-content";
import styles from "./creative.module.css";

type Selection = { journey: number; track: number; serial: number };

export default function CreativeJourneys({ ar }: { ar: boolean }) {
  const [selection, setSelection] = useState<Selection | null>(null);
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const audio = useRef<HTMLAudioElement>(null);
  const autoplay = useRef(false);
  const track = selection ? journeys[selection.journey].tracks[selection.track] : null;

  useEffect(() => {
    if (!selection || !track) return;
    const controller = new AbortController();
    getMp3QuranAudioUrl("mp3quran:maher-muaiqly", track.surah, controller.signal).then((nextUrl) => {
      setUrl(nextUrl);
      setError(false);
    }).catch((failure: unknown) => {
      if (controller.signal.aborted) return;
      console.error("Could not load journey recitation.", failure);
      setError(true);
    });
    return () => controller.abort();
  }, [selection, track]);

  useEffect(() => {
    if (!url || !autoplay.current || !audio.current) return;
    autoplay.current = false;
    audio.current.play().catch((failure: unknown) => {
      console.error("Could not start journey recitation.", failure);
      setError(true);
    });
  }, [url, selection]);

  function select(journey: number, trackIndex: number, play: boolean) {
    audio.current?.pause();
    autoplay.current = play;
    setUrl(null);
    setError(false);
    setSelection((previous) => ({ journey, track: trackIndex, serial: (previous?.serial ?? 0) + 1 }));
  }

  return <>
    <p className={styles.intro}>{ar ? "قوائم مختارة بتلاوة ماهر المعيقلي من MP3Quran. اختر رحلة لبدء الاستماع؛ ينتقل المشغل تلقائيًا للسورة التالية." : "Curated journeys recited by Maher Al Muaiqly via MP3Quran. Choose a journey to start; the player continues to the next surah."}</p>
    <div className={styles.grid}>
      {journeys.map((journey, index) => <article className={styles.card} key={journey.id}>
        <h3>{ar ? journey.title.ar : journey.title.en}</h3>
        <p>{ar ? journey.description.ar : journey.description.en}</p>
        <p>{journey.tracks.map((item) => ar ? item.title.ar : item.title.en).join(" · ")}</p>
        <button type="button" className={styles.button} onClick={() => select(index, 0, true)}>{ar ? "ابدأ الرحلة" : "Start journey"}</button>
      </article>)}
    </div>
    {selection && track && <div className={styles.notice}>
      <p><strong>{ar ? journeys[selection.journey].title.ar : journeys[selection.journey].title.en}</strong> · {ar ? track.title.ar : track.title.en} ({selection.track + 1}/{journeys[selection.journey].tracks.length})</p>
      {url ? <audio ref={audio} key={selection.serial} className={styles.audio} controls src={url} onError={() => setError(true)} onEnded={() => {
        if (selection.track + 1 < journeys[selection.journey].tracks.length) select(selection.journey, selection.track + 1, true);
      }} /> : !error && <p role="status">{ar ? "جارٍ تحميل التلاوة…" : "Loading recitation…"}</p>}
      <div className={styles.controls}>
        <button type="button" className={styles.button} disabled={selection.track === 0} onClick={() => select(selection.journey, selection.track - 1, true)}>{ar ? "السابق" : "Previous"}</button>
        <button type="button" className={styles.button} disabled={selection.track + 1 >= journeys[selection.journey].tracks.length} onClick={() => select(selection.journey, selection.track + 1, true)}>{ar ? "التالي" : "Next"}</button>
        <button type="button" className={styles.button} onClick={() => select(selection.journey, selection.track, true)}>{ar ? "إعادة المحاولة" : "Retry"}</button>
      </div>
      {error && <p role="alert" className={styles.error}>{ar ? "تعذر تشغيل التلاوة. جرّب إعادة المحاولة أو اضغط تشغيل في المشغل." : "The recitation could not be played. Retry or press play in the audio player."}</p>}
    </div>}
  </>;
}

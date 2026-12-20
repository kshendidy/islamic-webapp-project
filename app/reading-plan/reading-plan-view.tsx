"use client";

import { useAppSetting } from "@/lib/app-settings";
import Link from "next/link";
import { startTransition, useEffect, useState } from "react";
import ReadingPlanPanel from "../reading-plan-panel";

export default function ReadingPlanView() {
  const [language, setLanguage] = useAppSetting("language");

  useEffect(() => {
    try {
      const savedLanguage: unknown = JSON.parse(localStorage.getItem("quran-language") ?? "null");
      if (savedLanguage === "ar" || savedLanguage === "en") {
        startTransition(() => setLanguage(savedLanguage));
      }
    } catch (error) {
      console.error("Could not read the saved app language.", error);
    }
  }, []);

  const isArabic = language === "ar";

  return (
    <main className="min-h-screen px-4 py-8 text-amber-950 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Link
          href="/"
          className="mb-6 inline-flex rounded-full border border-amber-200 bg-white/80 px-4 py-2 text-sm font-bold text-amber-800 hover:bg-amber-50"
        >
          {isArabic ? "العودة إلى الرئيسية" : "Back to home"}
        </Link>
        <header className="mb-6 rounded-[28px] bg-gradient-to-br from-amber-950 to-amber-800 p-7 text-white sm:p-9">
          <p className="text-sm font-bold text-amber-200">
            {isArabic ? "على هذا الجهاز فقط" : "Private to this device"}
          </p>
          <h1 className="mt-2 text-3xl font-black sm:text-4xl">
            {isArabic ? "خطة قراءة القرآن" : "Quran reading plan"}
          </h1>
          <p className="mt-3 leading-7 text-amber-50">
            {isArabic
              ? "اختر هدفًا يناسب يومك. يتتبع التطبيق صفحات المصحف التي تقرؤها، ويمكنه تذكيرك في الوقت الذي تحدده أثناء فتح التطبيق."
              : "Choose a goal that fits your day. The app tracks the Mushaf pages you read and can remind you at a time you choose while the app is open."}
          </p>
        </header>
        <ReadingPlanPanel language={language} darkMode={false} />
      </div>
    </main>
  );
}

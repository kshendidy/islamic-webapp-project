"use client";

import { useState } from "react";
import { estimateZakat } from "./zakat";
import styles from "./discover.module.css";

export default function ZakatCalculator({ ar }: { ar: boolean }) {
  const [assets, setAssets] = useState("");
  const [debts, setDebts] = useState("0");
  const [nisab, setNisab] = useState("");
  const [yearComplete, setYearComplete] = useState(false);
  const [showResult, setShowResult] = useState(false);
  const result = estimateZakat(
    assets.trim() ? Number(assets) : NaN,
    debts.trim() ? Number(debts) : NaN,
    nisab.trim() ? Number(nisab) : NaN,
    yearComplete,
  );
  const format = (amount: number) => new Intl.NumberFormat(ar ? "ar" : "en", { maximumFractionDigits: 2 }).format(amount);

  return (
    <>
      <p className={styles.muted}>{ar
        ? "تقدير مبسّط للأموال التي حدّدتها أنت، وليس فتوى. أدخل القيم بالعملة نفسها وحدّد النصاب وفق ما تتبعه؛ تختلف أحكام الأصول والديون والحول، فاستشر أهل العلم في حالتك."
        : "A simplified estimate for the assets you choose, not a religious ruling. Use one currency and enter your applicable nisab; rules for assets, debts and the lunar year vary. Consult a knowledgeable scholar about your situation."}</p>
      <form onSubmit={(event) => { event.preventDefault(); setShowResult(true); }} className={styles.calculator}>
        <label className={styles.field}>
          <span>{ar ? "الأصول الخاضعة للزكاة" : "Zakatable assets"}</span>
          <input type="number" min="0" step="any" required value={assets} onChange={(event) => setAssets(event.target.value)} />
        </label>
        <label className={styles.field}>
          <span>{ar ? "الديون القابلة للخصم" : "Deductible debts"}</span>
          <input type="number" min="0" step="any" required value={debts} onChange={(event) => setDebts(event.target.value)} />
        </label>
        <label className={styles.field}>
          <span>{ar ? "قيمة النصاب" : "Nisab value"}</span>
          <input type="number" min="0" step="any" required value={nisab} onChange={(event) => setNisab(event.target.value)} />
        </label>
        <label className={styles.checkLine}>
          <input type="checkbox" checked={yearComplete} onChange={(event) => setYearComplete(event.target.checked)} />
          {ar ? "تحقّقت من اكتمال الحول القمري وفق حالتي." : "I have confirmed the lunar-year requirement for my situation."}
        </label>
        <button type="submit">{ar ? "احسب التقدير" : "Calculate estimate"}</button>
      </form>
      {showResult && <div className={styles.result} role="status">
        {result.status === "invalid" && (ar ? "أدخل مبالغ صحيحة غير سالبة ونصابًا أكبر من صفر." : "Enter valid nonnegative amounts and a nisab greater than zero.")}
        {result.status === "year-required" && (ar ? "تحقّق من شرط الحول قبل حساب التقدير." : "Confirm the lunar-year requirement before calculating the estimate.")}
        {result.status === "below-nisab" && (ar ? `الصافي ${format(result.net)}، وهو أقل من النصاب الذي أدخلته.` : `Net amount: ${format(result.net)}, below your entered nisab.`)}
        {result.status === "eligible" && (ar ? `الصافي ${format(result.net)}؛ الزكاة التقديرية (٢٫٥٪): ${format(result.amount)}.` : `Net amount: ${format(result.net)}; estimated zakat (2.5%): ${format(result.amount)}.`)}
      </div>}
    </>
  );
}

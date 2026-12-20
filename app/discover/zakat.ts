export type ZakatEstimate =
  | { status: "invalid" }
  | { status: "year-required"; net: number }
  | { status: "below-nisab"; net: number }
  | { status: "eligible"; net: number; amount: number };

export function estimateZakat(assets: number, debts: number, nisab: number, yearComplete: boolean): ZakatEstimate {
  if (![assets, debts, nisab].every(Number.isFinite) || assets < 0 || debts < 0 || nisab <= 0) {
    return { status: "invalid" };
  }
  const net = Math.max(0, assets - debts);
  if (!yearComplete) return { status: "year-required", net };
  if (net < nisab) return { status: "below-nisab", net };
  return { status: "eligible", net, amount: net * 0.025 };
}

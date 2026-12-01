import type { Paise } from "@/types/domain";

/** The largest amount accepted anywhere: comfortably inside numeric(12,2). */
export const MAX_AMOUNT: Paise = 99_99_99_999_00;

export const rupees = (value: number): Paise => Math.round(value * 100);

export const toRupees = (paise: Paise): number => paise / 100;

export const sum = (values: readonly Paise[]): Paise =>
  values.reduce((total, value) => total + value, 0);

/**
 * Reads what a person typed ("10,000", "₹ 2500.50"). Returns `null` for
 * anything that is not a plain, non-negative amount with at most two decimals.
 */
export function parseAmount(input: string): Paise | null {
  const cleaned = input.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const paise = rupees(Number(cleaned));
  return paise <= MAX_AMOUNT ? paise : null;
}

const full = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
});

/** ₹1,20,000 */
export const formatMoney = (paise: Paise): string => full.format(paise / 100);

/** ₹950, ₹45k, ₹1.2L: for chart labels and other tight spots. */
export function formatMoneyShort(paise: Paise): string {
  const value = paise / 100;
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  const trim = (n: number) => n.toFixed(2).replace(/0$/, "").replace(/\.0$/, "");
  if (abs >= 1_00_00_000) return `${sign}₹${trim(abs / 1_00_00_000)}Cr`;
  if (abs >= 1_00_000) return `${sign}₹${trim(abs / 1_00_000)}L`;
  if (abs >= 1_000) return `${sign}₹${trim(abs / 1_000)}k`;
  return `${sign}₹${trim(abs)}`;
}

/**
 * Invoice arithmetic, kept free of any interface code.
 *
 *  - Money is integer paise (or cents); percentages are held in hundredths.
 *  - A percentage discount, or a fixed one, is shared across the items in
 *    proportion to their value, and tax is worked out on what is left.
 *  - Empty or unreadable input counts as zero and is reported in `errors`.
 */
import { MAX_AMOUNT, parseAmount } from "@/lib/money";
import type { ItemDraft, InvoiceDraft } from "@/lib/invoice/types";
import type { Paise } from "@/types/domain";

export interface ItemResult {
  id: string;
  description: string;
  quantity: number;
  rate: Paise;
  /** Tax rate in hundredths of a percent: 1800 is 18%. */
  taxRate: number;
  /** quantity x rate. */
  amount: Paise;
  discountShare: Paise;
  tax: Paise;
}

export interface InvoiceCalc {
  items: ItemResult[];
  /** Keyed `item:<id>:quantity|rate|tax`, `discount`, or `charges`. */
  errors: Record<string, string>;
  subtotal: Paise;
  discount: Paise;
  /** The discount asked for was larger than the subtotal and was reduced. */
  discountCapped: boolean;
  /** Tax grouped by rate, lowest first. Rates of zero are left out. */
  taxByRate: { rate: number; amount: Paise }[];
  tax: Paise;
  charges: Paise;
  total: Paise;
  hasTax: boolean;
}

const MAX_QUANTITY = 1_000_000;

/** An Indian PAN: five letters, four digits, one letter, such as ABCDE1234F. */
const PAN_PATTERN = /^[A-Z]{5}[0-9]{4}[A-Z]$/;

/** The PAN as it should be printed: trimmed, spaces removed, capitals. */
export const normalisePan = (input: string) => input.replace(/\s+/g, "").toUpperCase();

type Parsed<T> = { value: T } | { error: string };

export function parseQuantity(input: string): Parsed<number> {
  const text = input.trim().replace(/,/g, "");
  if (!text) return { error: "Enter a quantity" };
  if (!/^\d+(\.\d{1,3})?$/.test(text)) return { error: "Use a number, such as 2 or 1.5" };
  const value = Number(text);
  return value > MAX_QUANTITY ? { error: "That quantity is too large" } : { value };
}

/** Percentages up to 100 with two decimals, returned in hundredths. Empty is 0. */
export function parsePercent(input: string): Parsed<number> {
  const text = input.trim().replace(/[%\s]/g, "");
  if (!text) return { value: 0 };
  if (!/^\d+(\.\d{1,2})?$/.test(text)) return { error: "Use a number, such as 18 or 12.5" };
  const hundredths = Math.round(Number(text) * 100);
  return hundredths > 10_000 ? { error: "A percentage cannot exceed 100" } : { value: hundredths };
}

function parseMoney(input: string): Parsed<Paise> {
  if (!input.trim()) return { value: 0 };
  const paise = parseAmount(input);
  return paise === null ? { error: "Use an amount such as 2500 or 2,500.50" } : { value: paise };
}

/** A row counts once it has a description or a rate; untouched rows are ignored. */
export const isFilledItem = (item: ItemDraft) =>
  item.description.trim() !== "" || item.rate.trim() !== "";

// Exact integer maths. (BigInt() calls rather than literals: the project compiles for ES2017.)
const TWO = BigInt(2);
const ZERO = BigInt(0);
const round = (numerator: bigint, denominator: number) => {
  const d = BigInt(denominator);
  return Number((numerator * TWO + d) / (d * TWO));
};

/**
 * Splits `total` across `weights` in proportion, so the parts always add up to
 * exactly `total` (the largest remainders get the spare paise).
 */
export function allocate(total: Paise, weights: Paise[]): Paise[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  if (total <= 0 || sum <= 0) return weights.map(() => 0);
  const t = BigInt(total);
  const s = BigInt(sum);
  const base = weights.map((w) => (t * BigInt(w)) / s);
  const remainders = weights.map((w, i) => ({ i, r: (t * BigInt(w)) % s }));
  let spare = Number(t - base.reduce((a, b) => a + b, ZERO));
  remainders.sort((a, b) => (a.r === b.r ? a.i - b.i : a.r > b.r ? -1 : 1));
  const parts = base.map(Number);
  for (const { i } of remainders) {
    if (spare <= 0) break;
    parts[i] += 1;
    spare -= 1;
  }
  return parts;
}

export function calculateInvoice(draft: InvoiceDraft): InvoiceCalc {
  const errors: Record<string, string> = {};
  const items: ItemResult[] = [];

  for (const item of draft.items.filter(isFilledItem)) {
    const quantity = parseQuantity(item.quantity);
    const rate = parseMoney(item.rate);
    const tax = parsePercent(item.tax);
    if ("error" in quantity) errors[`item:${item.id}:quantity`] = quantity.error;
    if ("error" in rate) errors[`item:${item.id}:rate`] = rate.error;
    if ("error" in tax) errors[`item:${item.id}:tax`] = tax.error;

    const q = "value" in quantity ? quantity.value : 0;
    const r = "value" in rate ? rate.value : 0;
    // quantity has at most three decimals, so work in thousandths with exact integers.
    const amount = round(BigInt(Math.round(q * 1000)) * BigInt(r), 1000);
    if (amount > MAX_AMOUNT) errors[`item:${item.id}:rate`] = "That amount is too large";

    items.push({
      id: item.id,
      description: item.description.trim(),
      quantity: q,
      rate: r,
      taxRate: "value" in tax ? tax.value : 0,
      amount: amount > MAX_AMOUNT ? 0 : amount,
      discountShare: 0,
      tax: 0,
    });
  }

  const pan = normalisePan(draft.payment.pan);
  if (pan && !PAN_PATTERN.test(pan)) errors.pan = "A PAN has 10 characters, like ABCDE1234F";

  const subtotal = items.reduce((sum, item) => sum + item.amount, 0);

  // Discount: a percentage of the subtotal, or a fixed amount, never above the subtotal.
  let requested = 0;
  const discountInput = draft.discount;
  if (draft.discountType === "percent") {
    const parsed = parsePercent(discountInput);
    if ("error" in parsed) errors.discount = parsed.error;
    else requested = round(BigInt(subtotal) * BigInt(parsed.value), 10_000);
  } else {
    const parsed = parseMoney(discountInput);
    if ("error" in parsed) errors.discount = parsed.error;
    else requested = parsed.value;
  }
  const discount = Math.min(requested, subtotal);
  const shares = allocate(discount, items.map((item) => item.amount));
  items.forEach((item, i) => {
    item.discountShare = shares[i];
    item.tax = round(BigInt(item.amount - item.discountShare) * BigInt(item.taxRate), 10_000);
  });

  const byRate = new Map<number, Paise>();
  for (const item of items) {
    if (item.taxRate > 0) byRate.set(item.taxRate, (byRate.get(item.taxRate) ?? 0) + item.tax);
  }
  const taxByRate = [...byRate].sort(([a], [b]) => a - b).map(([rate, amount]) => ({ rate, amount }));
  const tax = taxByRate.reduce((sum, row) => sum + row.amount, 0);

  const chargesParsed = parseMoney(draft.charges);
  if ("error" in chargesParsed) errors.charges = chargesParsed.error;
  const charges = "value" in chargesParsed ? chargesParsed.value : 0;

  return {
    items,
    errors,
    subtotal,
    discount,
    discountCapped: requested > subtotal,
    taxByRate,
    tax,
    charges,
    total: subtotal - discount + tax + charges,
    hasTax: items.some((item) => item.taxRate > 0),
  };
}

/** Hundredths of a percent as text: 1800 gives "18", 1250 gives "12.5". */
export const formatPercent = (hundredths: number) => String(hundredths / 100);

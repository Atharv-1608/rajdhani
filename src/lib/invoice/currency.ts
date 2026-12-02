import type { Paise } from "@/types/domain";
import { CURRENCIES, type CurrencyCode } from "@/lib/invoice/types";

const formatters = new Map<string, Intl.NumberFormat>();

/** ₹1,20,000.00 or $1,200.00. Always two decimals, so columns line up. */
export function formatInvoiceMoney(paise: Paise, currency: CurrencyCode): string {
  const { symbol, locale } = CURRENCIES[currency];
  let formatter = formatters.get(locale);
  if (!formatter) {
    formatter = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    formatters.set(locale, formatter);
  }
  const text = `${symbol}${formatter.format(Math.abs(paise) / 100)}`;
  return paise < 0 ? `-${text}` : text;
}

/** 1, 1.5, 0.25: no trailing zeros. */
export function formatQuantity(quantity: number): string {
  return String(Math.round(quantity * 1000) / 1000);
}

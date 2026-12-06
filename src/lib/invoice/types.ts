/**
 * The invoice maker lives entirely in the browser. Nothing here is ever sent to
 * a server or stored: it is working state for one editing session.
 */

export const CURRENCIES = {
  INR: { symbol: "₹", locale: "en-IN", label: "Indian rupee (₹)" },
  USD: { symbol: "$", locale: "en-US", label: "US dollar ($)" },
  EUR: { symbol: "€", locale: "en-IE", label: "Euro (€)" },
  GBP: { symbol: "£", locale: "en-GB", label: "Pound sterling (£)" },
  AUD: { symbol: "A$", locale: "en-AU", label: "Australian dollar (A$)" },
  CAD: { symbol: "C$", locale: "en-CA", label: "Canadian dollar (C$)" },
  SGD: { symbol: "S$", locale: "en-SG", label: "Singapore dollar (S$)" },
  AED: { symbol: "AED ", locale: "en-AE", label: "UAE dirham (AED)" },
} as const;

export type CurrencyCode = keyof typeof CURRENCIES;
export const CURRENCY_CODES = Object.keys(CURRENCIES) as CurrencyCode[];

export interface Logo {
  dataUrl: string;
  /** Pixel size, for the aspect ratio. */
  width: number;
  height: number;
  format: "PNG" | "JPEG";
}

export interface ItemDraft {
  id: string;
  description: string;
  quantity: string;
  rate: string;
  /** Tax percentage for this item, such as "18". */
  tax: string;
}

export interface InvoiceDraft {
  business: { name: string; address: string; email: string; phone: string; gstin: string };
  logo: Logo | null;
  client: {
    name: string;
    address: string;
    email: string;
    phone: string;
    gstin: string;
    /** A project or reference the invoice relates to. */
    reference: string;
  };
  details: {
    number: string;
    date: string;
    dueDate: string;
    placeOfSupply: string;
    currency: CurrencyCode;
  };
  items: ItemDraft[];
  discountType: "percent" | "amount";
  discount: string;
  chargesLabel: string;
  charges: string;
  /** Bank details and the business's PAN, printed together. */
  payment: { bankName: string; accountNumber: string; ifsc: string; upi: string; pan: string };
  paymentInstructions: string;
  notes: string;
  terms: string;
}

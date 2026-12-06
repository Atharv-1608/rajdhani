import { addDays } from "@/lib/dates";
import type { InvoiceDraft, ItemDraft } from "@/lib/invoice/types";

/**
 * The first row always has the same id, so the page renders identically on the
 * server and in the browser. Rows added later count up from there.
 */
export const FIRST_ITEM_ID = "item-1";
let counter = 1;

/** A fresh row. Ids only need to be unique within the page. */
export function newItem(over: Partial<ItemDraft> = {}): ItemDraft {
  counter += 1;
  return { id: `item-${counter}`, description: "", quantity: "1", rate: "", tax: "", ...over };
}

/** A blank invoice dated today and due in 14 days. */
export function newInvoice(today: string): InvoiceDraft {
  return {
    business: { name: "", address: "", email: "", phone: "", gstin: "" },
    logo: null,
    client: { name: "", address: "", email: "", phone: "", gstin: "", reference: "" },
    details: { number: "INV-001", date: today, dueDate: addDays(today, 14), placeOfSupply: "", currency: "INR" },
    items: [newItem({ id: FIRST_ITEM_ID })],
    discountType: "percent",
    discount: "",
    chargesLabel: "",
    charges: "",
    payment: { bankName: "", accountNumber: "", ifsc: "", upi: "", pan: "" },
    paymentInstructions: "",
    notes: "",
    terms: "",
  };
}

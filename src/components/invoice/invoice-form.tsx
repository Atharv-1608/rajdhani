"use client";

import type { ReactNode } from "react";
import { LogoUpload } from "@/components/invoice/logo-upload";
import { buttonClasses } from "@/components/ui/button";
import { cardClasses } from "@/components/ui/card";
import { Field, TextArea, inputClasses } from "@/components/ui/field";
import { formatInvoiceMoney } from "@/lib/invoice/currency";
import { FIRST_ITEM_ID, newItem } from "@/lib/invoice/defaults";
import type { InvoiceCalc } from "@/lib/invoice/calc";
import { CURRENCIES, CURRENCY_CODES, type CurrencyCode, type InvoiceDraft, type ItemDraft } from "@/lib/invoice/types";

type Update = (change: (draft: InvoiceDraft) => InvoiceDraft) => void;
type Group = "business" | "client" | "details" | "payment";

const MAX_ITEMS = 100;

function Section({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className={`${cardClasses} p-5 sm:p-6`}>
      <h2 className="text-lg font-medium tracking-[-0.02em]">{title}</h2>
      {hint && <p className="mt-1 text-sm text-ink-3">{hint}</p>}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">{children}</div>
    </section>
  );
}

export function InvoiceForm({ draft, calc, update }: { draft: InvoiceDraft; calc: InvoiceCalc; update: Update }) {
  /** Props that connect a text box to one value in a group of the draft. */
  const bind = (group: Group, key: string) => ({
    value: (draft[group] as Record<string, string>)[key],
    onChange: (e: { target: { value: string } }) =>
      update((d) => ({ ...d, [group]: { ...d[group], [key]: e.target.value } })),
  });
  const top = <K extends "paymentInstructions" | "notes" | "terms" | "discount" | "charges" | "chargesLabel">(key: K) => ({
    value: draft[key],
    onChange: (e: { target: { value: string } }) => update((d) => ({ ...d, [key]: e.target.value })),
  });

  const setItem = (id: string, change: Partial<ItemDraft>) =>
    update((d) => ({ ...d, items: d.items.map((item) => (item.id === id ? { ...item, ...change } : item)) }));

  return (
    <div className="space-y-5">
      <Section title="Your business">
        <Field name="biz-name" label="Business name" autoComplete="organization" maxLength={120} {...bind("business", "name")} />
        <Field name="biz-email" label="Email" type="email" autoComplete="email" maxLength={254} {...bind("business", "email")} />
        <Field name="biz-phone" label="Phone" type="tel" autoComplete="tel" maxLength={40} {...bind("business", "phone")} />
        <Field name="biz-gstin" label="GSTIN (optional)" maxLength={20} {...bind("business", "gstin")} />
        <TextArea name="biz-address" label="Address" rows={3} maxLength={400} className="sm:col-span-2" {...bind("business", "address")} />
        <LogoUpload logo={draft.logo} onChange={(logo) => update((d) => ({ ...d, logo }))} />
      </Section>

      <Section title="Bill to">
        <Field name="client-name" label="Client name" maxLength={120} {...bind("client", "name")} />
        <Field name="client-email" label="Email" type="email" maxLength={254} {...bind("client", "email")} />
        <Field name="client-phone" label="Phone" type="tel" maxLength={40} {...bind("client", "phone")} />
        <Field name="client-gstin" label="GSTIN (optional)" maxLength={20} {...bind("client", "gstin")} />
        <TextArea name="client-address" label="Address" rows={3} maxLength={400} className="sm:col-span-2" {...bind("client", "address")} />
        <Field name="client-reference" label="Project or reference (optional)" maxLength={120} className="sm:col-span-2" {...bind("client", "reference")} />
      </Section>

      <Section title="Invoice details">
        <Field name="invoice-number" label="Invoice number" maxLength={40} {...bind("details", "number")} />
        <div>
          <label htmlFor="invoice-currency" className="mb-1.5 block text-sm font-medium text-ink-2">Currency</label>
          <select
            id="invoice-currency"
            className={inputClasses}
            value={draft.details.currency}
            onChange={(e) => update((d) => ({ ...d, details: { ...d.details, currency: e.target.value as CurrencyCode } }))}
          >
            {CURRENCY_CODES.map((code) => (
              <option key={code} value={code}>{CURRENCIES[code].label}</option>
            ))}
          </select>
        </div>
        <Field name="invoice-date" label="Invoice date" type="date" {...bind("details", "date")} />
        <Field name="invoice-due" label="Due date (optional)" type="date" {...bind("details", "dueDate")} />
        <Field name="invoice-supply" label="Place of supply (optional)" maxLength={80} className="sm:col-span-2" {...bind("details", "placeOfSupply")} />
      </Section>

      <section className={`${cardClasses} p-5 sm:p-6`}>
        <h2 className="text-lg font-medium tracking-[-0.02em]">Items and services</h2>
        <p className="mt-1 text-sm text-ink-3">Tax is optional. Leave it empty for no tax.</p>
        <ul className="mt-4 space-y-3">
          {draft.items.map((item, index) => {
            const result = calc.items.find((r) => r.id === item.id);
            const error = (field: string) => calc.errors[`item:${item.id}:${field}`];
            return (
              <li key={item.id} className="rounded-lg border border-line bg-wash/60 p-4">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-sm font-medium text-ink-2">Item {index + 1}</p>
                  <button
                    type="button"
                    aria-label={`Remove item ${index + 1}`}
                    disabled={draft.items.length === 1 && !item.description && !item.rate}
                    className={`${buttonClasses("ghost", "sm")} -my-1 -mr-2 !text-danger hover:!bg-danger-soft`}
                    onClick={() =>
                      update((d) => ({ ...d, items: d.items.length > 1 ? d.items.filter((i) => i.id !== item.id) : [newItem({ id: FIRST_ITEM_ID })] }))
                    }
                  >
                    Remove
                  </button>
                </div>
                <TextArea
                  name={`${item.id}-description`}
                  label="Description"
                  rows={2}
                  maxLength={600}
                  value={item.description}
                  onChange={(e) => setItem(item.id, { description: e.target.value })}
                />
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <Field
                    name={`${item.id}-quantity`}
                    label="Quantity"
                    inputMode="decimal"
                    value={item.quantity}
                    error={error("quantity")}
                    onChange={(e) => setItem(item.id, { quantity: e.target.value })}
                  />
                  <Field
                    name={`${item.id}-rate`}
                    label="Rate"
                    inputMode="decimal"
                    placeholder="0.00"
                    value={item.rate}
                    error={error("rate")}
                    onChange={(e) => setItem(item.id, { rate: e.target.value })}
                  />
                  <Field
                    name={`${item.id}-tax`}
                    label="Tax %"
                    inputMode="decimal"
                    placeholder="0"
                    value={item.tax}
                    error={error("tax")}
                    onChange={(e) => setItem(item.id, { tax: e.target.value })}
                  />
                  <div className="min-w-0">
                    <p className="mb-1.5 text-sm font-medium text-ink-2">Amount</p>
                    <p className="flex min-h-11 items-center text-base font-medium tabular-nums" aria-live="polite">
                      {formatInvoiceMoney(result?.amount ?? 0, draft.details.currency)}
                    </p>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          disabled={draft.items.length >= MAX_ITEMS}
          className={`${buttonClasses("outline")} mt-4`}
          onClick={() => update((d) => ({ ...d, items: [...d.items, newItem()] }))}
        >
          <span aria-hidden>+</span> Add item
        </button>
      </section>

      <Section title="Discount and charges">
        <div className="sm:col-span-2">
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink-2">Discount</legend>
            <div className="flex flex-wrap items-start gap-3">
              <div role="group" aria-label="Discount type" className="flex gap-2">
                {(["percent", "amount"] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={draft.discountType === type}
                    onClick={() => update((d) => ({ ...d, discountType: type }))}
                    className={`min-h-11 rounded-full border px-4 text-[15px] transition-colors ${
                      draft.discountType === type
                        ? "border-ink bg-ink font-medium text-white"
                        : "border-line-strong bg-surface text-ink-2 hover:border-ink"
                    }`}
                  >
                    {type === "percent" ? "Percent" : "Amount"}
                  </button>
                ))}
              </div>
              <div className="min-w-32 flex-1">
                <input
                  id="invoice-discount"
                  aria-label={draft.discountType === "percent" ? "Discount percentage" : "Discount amount"}
                  aria-invalid={calc.errors.discount ? true : undefined}
                  inputMode="decimal"
                  placeholder={draft.discountType === "percent" ? "0 %" : "0.00"}
                  className={inputClasses}
                  {...top("discount")}
                />
                {calc.errors.discount ? (
                  <p className="mt-1.5 text-sm font-medium text-danger">{calc.errors.discount}</p>
                ) : (
                  calc.discountCapped && <p className="mt-1.5 text-sm text-ink-3">The discount cannot exceed the subtotal, so it was reduced.</p>
                )}
              </div>
            </div>
          </fieldset>
        </div>
        <Field name="invoice-charges-label" label="Additional charges label (optional)" placeholder="Travel, rush fee…" maxLength={60} {...top("chargesLabel")} />
        <Field name="invoice-charges" label="Additional charges" inputMode="decimal" placeholder="0.00" error={calc.errors.charges} {...top("charges")} />
      </Section>

      <Section title="Payment details" hint="Shown on the invoice so your client knows how to pay.">
        <Field name="pay-bank" label="Bank name" maxLength={80} {...bind("payment", "bankName")} />
        <Field name="pay-account" label="Account number" maxLength={40} {...bind("payment", "accountNumber")} />
        <Field name="pay-ifsc" label="IFSC code" maxLength={20} {...bind("payment", "ifsc")} />
        <Field name="pay-upi" label="UPI ID" maxLength={80} {...bind("payment", "upi")} />
        <Field
          name="pay-pan"
          label="PAN (optional)"
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          placeholder="ABCDE1234F"
          error={calc.errors.pan}
          value={draft.payment.pan}
          onChange={(e) => update((d) => ({ ...d, payment: { ...d.payment, pan: e.target.value.replace(/\s+/g, "").toUpperCase().slice(0, 10) } }))}
        />
        <TextArea name="pay-instructions" label="Payment instructions" rows={3} maxLength={1000} className="sm:col-span-2" {...top("paymentInstructions")} />
      </Section>

      <Section title="Notes and terms">
        <TextArea name="invoice-notes" label="Notes" rows={3} maxLength={1500} className="sm:col-span-2" {...top("notes")} />
        <TextArea name="invoice-terms" label="Terms and conditions" rows={4} maxLength={2500} className="sm:col-span-2" {...top("terms")} />
      </Section>
    </div>
  );
}

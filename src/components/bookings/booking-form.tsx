"use client";

import Link from "next/link";
import { useActionState, useState, type FormEvent, startTransition } from "react";
import { saveBooking } from "@/app/actions/bookings";
import { FormMessage } from "@/components/ui/alert";
import { BOOKING_LABELS, PAYMENT_LABELS } from "@/components/ui/badges";
import { buttonClasses } from "@/components/ui/button";
import { cardClasses } from "@/components/ui/card";
import { Field, TextArea } from "@/components/ui/field";
import { paymentStatusFor, received } from "@/lib/calculations/finance";
import { formatMoney, parseAmount, toRupees } from "@/lib/money";
import {
  BOOKING_STATUSES,
  PAYMENT_STATUSES,
  type Booking,
  type BookingStatus,
  type ISODate,
  type PaymentStatus,
} from "@/types/domain";

function Choice<T extends string>({
  name,
  legend,
  options,
  labels,
  value,
  onChange,
}: {
  name: string;
  legend: string;
  options: readonly T[];
  labels: Record<T, string>;
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-ink-2">{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((option) => (
          <label
            key={option}
            className="flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border border-line-strong px-3.5 py-2 text-[15px] transition-colors hover:border-ink has-checked:border-ink has-checked:bg-wash has-checked:font-medium"
          >
            <input
              type="radio"
              name={name}
              value={option}
              checked={value === option}
              onChange={() => onChange(option)}
              className="size-4 accent-ink"
            />
            {labels[option]}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function BookingForm({
  booking,
  today,
  cancelHref,
}: {
  booking?: Booking;
  today: ISODate;
  cancelHref: string;
}) {
  const [state, action, sending] = useActionState(saveBooking, {});
  const previous = booking ? received(booking) : 0;

  const [fields, setFields] = useState({
    clientName: booking?.clientName ?? "",
    title: booking?.title ?? "",
    date: booking?.date ?? "",
    amount: booking ? String(toRupees(booking.amount)) : "",
    contactPhone: booking?.contactPhone ?? "",
    contactEmail: booking?.contactEmail ?? "",
    notes: booking?.notes ?? "",
    receivedOn: today,
  });
  const [status, setStatus] = useState<BookingStatus>(booking?.status ?? "tentative");
  /** Null until the person chooses: until then it follows the money already recorded. */
  const [choice, setChoice] = useState<{ status: PaymentStatus; part: string } | null>(null);
  const [agreedToRemove, setAgreedToRemove] = useState(false);

  const amount = parseAmount(fields.amount) ?? 0;
  const recorded: PaymentStatus = amount ? paymentStatusFor(amount, previous) : "unpaid";
  const payment = choice?.status ?? recorded;
  const part = choice?.part ?? (previous ? String(toRupees(previous)) : "");

  const newTotal =
    payment === "paid" ? amount : payment === "partial" ? (parseAmount(part) ?? 0) : 0;
  const adds = newTotal > previous;
  // An unfinished "partial" entry is not yet a request to remove money.
  const removes = newTotal < previous && !(payment === "partial" && !newTotal);

  const errors = state.fieldErrors ?? {};
  const bind = (key: keyof typeof fields) => ({
    name: key,
    value: fields[key],
    error: errors[key],
    onChange: (e: { target: { value: string } }) =>
      setFields((f) => ({ ...f, [key]: e.target.value })),
  });

  // Submitting by hand keeps React from resetting the fields afterwards.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <form action={action} onSubmit={submit} className="max-w-3xl space-y-5">
      <input type="hidden" name="id" value={booking?.id ?? ""} />
      <input type="hidden" name="previousReceived" value={previous} />

      <section className={`${cardClasses} grid gap-4 p-5 sm:grid-cols-2 sm:p-6`}>
        <h2 className="text-lg font-medium sm:col-span-2">The shoot</h2>
        <Field label="Client name" required maxLength={120} autoComplete="off" {...bind("clientName")} />
        <Field label="Shoot title / event name" required maxLength={160} {...bind("title")} />
        <Field label="Shoot date" type="date" required {...bind("date")} />
        <Field label="Shoot amount (₹)" inputMode="decimal" required placeholder="10000" {...bind("amount")} />
        <div className="sm:col-span-2">
          <Choice
            name="status"
            legend="Confirmation status"
            options={BOOKING_STATUSES}
            labels={BOOKING_LABELS}
            value={status}
            onChange={setStatus}
          />
        </div>
      </section>

      <section className={`${cardClasses} space-y-4 p-5 sm:p-6`}>
        <h2 className="text-lg font-medium">Payment</h2>
        <Choice
          name="paymentStatus"
          legend="Payment status"
          options={[...PAYMENT_STATUSES]}
          labels={PAYMENT_LABELS}
          value={payment}
          onChange={(next) => {
            setChoice({ status: next, part });
            setAgreedToRemove(false);
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          {payment === "partial" && (
            <Field
              name="amountReceived"
              label="Amount received so far (₹)"
              inputMode="decimal"
              value={part}
              error={errors.amountReceived}
              onChange={(e) => {
                setChoice({ status: "partial", part: e.target.value });
                setAgreedToRemove(false);
              }}
            />
          )}
          {adds && (
            <Field
              label={`Date ${formatMoney(newTotal - previous)} was received`}
              type="date"
              max={today}
              required
              {...bind("receivedOn")}
            />
          )}
        </div>
        {payment !== "partial" && <input type="hidden" name="amountReceived" value="" />}
        {!adds && <input type="hidden" name="receivedOn" value="" />}

        <dl className="grid grid-cols-3 gap-3 rounded-lg bg-wash px-4 py-3" aria-live="polite">
          {[
            ["Shoot amount", amount],
            ["Received", newTotal],
            ["Remaining", Math.max(amount - newTotal, 0)],
          ].map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-xs text-ink-3">{label}</dt>
              <dd className="font-medium break-words tabular-nums sm:text-lg">
                {formatMoney(value as number)}
              </dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-ink-2">
          {status === "confirmed" &&
            `Counts ${formatMoney(amount)} in confirmed earnings and ${formatMoney(Math.max(amount - newTotal, 0))} in pending payments.`}
          {status === "tentative" &&
            "Tentative: nothing is added to confirmed earnings or pending payments. Money received still counts as received."}
          {status === "cancelled" &&
            `Cancelled: ${formatMoney(newTotal)} counts as cancellation income. If you refunded it, choose “Not received”.`}
        </p>
        {removes && (
          <label className="flex items-start gap-3 rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
            <input
              type="checkbox"
              required
              checked={agreedToRemove}
              onChange={(e) => setAgreedToRemove(e.target.checked)}
              className="mt-0.5 size-4 accent-danger"
            />
            Remove {formatMoney(previous - newTotal)} from the recorded payments, newest first.
          </label>
        )}
      </section>

      <section className={`${cardClasses} grid gap-4 p-5 sm:grid-cols-2 sm:p-6`}>
        <h2 className="text-lg font-medium sm:col-span-2">Contact and notes</h2>
        <Field label="Phone (optional)" type="tel" inputMode="tel" {...bind("contactPhone")} />
        <Field label="Email (optional)" type="email" {...bind("contactEmail")} />
        <TextArea label="Additional notes (optional)" rows={4} maxLength={4000} className="sm:col-span-2" {...bind("notes")} />
      </section>

      <FormMessage state={state} />
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={sending} className={buttonClasses("primary", "lg")}>
          {sending ? "Saving…" : booking ? "Save changes" : "Add booking"}
        </button>
        <Link href={cancelHref} className={buttonClasses("ghost", "lg")}>
          Cancel
        </Link>
      </div>
    </form>
  );
}

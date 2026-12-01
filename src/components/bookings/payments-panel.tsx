"use client";

import { useActionState, useState, startTransition, type FormEvent } from "react";
import { addPayment, deletePayment } from "@/app/actions/bookings";
import { FormMessage } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { Field } from "@/components/ui/field";
import { formatDate } from "@/lib/dates";
import { formatMoney, toRupees } from "@/lib/money";
import type { ISODate, Paise, Payment } from "@/types/domain";

function AddPayment({ bookingId, due, today }: { bookingId: string; due: Paise; today: ISODate }) {
  const [amount, setAmount] = useState("");
  const [receivedOn, setReceivedOn] = useState(today);
  const [note, setNote] = useState("");

  const [state, action, sending] = useActionState(
    async (previous: Parameters<typeof addPayment>[0], data: FormData) => {
      const result = await addPayment(previous, data);
      if (result.success) {
        setAmount("");
        setNote("");
      }
      return result;
    },
    {},
  );

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  }

  return (
    <form action={action} onSubmit={submit} className="mt-5 border-t border-line pt-5">
      <input type="hidden" name="bookingId" value={bookingId} />
      <h3 className="font-medium">Record a payment</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field
          name="amount"
          label="Amount (₹)"
          inputMode="decimal"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          error={state.fieldErrors?.amount}
          hint={
            <button
              type="button"
              className="font-medium text-accent-strong underline-offset-4 hover:underline"
              onClick={() => setAmount(String(toRupees(due)))}
            >
              Fill the remaining {formatMoney(due)}
            </button>
          }
        />
        <Field
          name="receivedOn"
          label="Date received"
          type="date"
          max={today}
          required
          value={receivedOn}
          onChange={(e) => setReceivedOn(e.target.value)}
          error={state.fieldErrors?.receivedOn}
        />
        <Field
          name="note"
          label="Note (optional)"
          maxLength={500}
          placeholder="UPI, cash, advance…"
          className="sm:col-span-2"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          error={state.fieldErrors?.note}
        />
      </div>
      <FormMessage state={{ error: state.error }} className="mt-3" />
      <button type="submit" disabled={sending} className={`${buttonClasses()} mt-4`}>
        {sending ? "Saving…" : "Add payment"}
      </button>
    </form>
  );
}

export function PaymentsPanel({
  bookingId,
  payments,
  due,
  today,
}: {
  bookingId: string;
  payments: Payment[];
  due: Paise;
  today: ISODate;
}) {
  return (
    <div>
      {payments.length === 0 ? (
        <p className="text-ink-3">No payments recorded yet.</p>
      ) : (
        <ul className="divide-y divide-line">
          {payments.map((payment) => (
            <li key={payment.id} className="flex items-center gap-3 py-3 first:pt-0">
              <div className="min-w-0 flex-1">
                <p className="text-lg font-medium text-success tabular-nums">{formatMoney(payment.amount)}</p>
                <p className="text-sm break-words text-ink-3">
                  {formatDate(payment.receivedOn)}
                  {payment.note && ` · ${payment.note}`}
                </p>
              </div>
              <ConfirmAction
                action={deletePayment}
                fields={{ id: payment.id }}
                trigger="Remove"
                triggerLabel={`Remove payment of ${formatMoney(payment.amount)}`}
                triggerClassName={`${buttonClasses("ghost", "sm")} !text-danger hover:!bg-danger-soft`}
                title="Remove this payment?"
                confirmLabel="Remove payment"
              >
                {formatMoney(payment.amount)} received on {formatDate(payment.receivedOn)} will no
                longer be counted.
              </ConfirmAction>
            </li>
          ))}
        </ul>
      )}
      {due > 0 ? (
        <AddPayment bookingId={bookingId} due={due} today={today} />
      ) : (
        <p className="mt-4 rounded-lg bg-success-soft px-4 py-3 text-sm font-medium text-success">
          Fully received.
        </p>
      )}
    </div>
  );
}

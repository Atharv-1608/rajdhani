"use client";

import { useActionState } from "react";
import { setBookingStatus } from "@/app/actions/bookings";
import { FormMessage } from "@/components/ui/alert";
import { BOOKING_LABELS } from "@/components/ui/badges";
import { ConfirmAction } from "@/components/ui/confirm-action";
import { formatMoney } from "@/lib/money";
import { BOOKING_STATUSES, type BookingStatus, type Paise } from "@/types/domain";

const option =
  "min-h-11 flex-1 rounded-full border px-3 text-[15px] transition-colors disabled:opacity-100";
const on = "border-ink bg-ink font-medium text-white";
const off = "border-line-strong bg-surface text-ink-2 hover:border-ink hover:text-ink";

/** One-tap status changes. Payments are never touched. */
export function StatusControl({
  id,
  status,
  received,
}: {
  id: string;
  status: BookingStatus;
  received: Paise;
}) {
  const [state, action, pending] = useActionState(setBookingStatus, {});

  return (
    <div>
      <div role="group" aria-label="Confirmation status" className="flex flex-wrap gap-2">
        {BOOKING_STATUSES.map((value) => {
          const current = value === status;
          if (value === "cancelled" && !current) {
            return (
              <ConfirmAction
                key={value}
                action={setBookingStatus}
                fields={{ id, status: value }}
                trigger={BOOKING_LABELS[value]}
                triggerClassName={`${option} ${off}`}
                title="Cancel this booking?"
                confirmLabel="Mark as cancelled"
              >
                <p>It will leave confirmed earnings and pending payments.</p>
                {received > 0 && (
                  <p className="mt-2">
                    The {formatMoney(received)} received will count as cancellation income. If you
                    refund it, remove the payment below.
                  </p>
                )}
              </ConfirmAction>
            );
          }
          return (
            <form key={value} action={action} className="flex flex-1">
              <input type="hidden" name="id" value={id} />
              <input type="hidden" name="status" value={value} />
              <button
                type="submit"
                aria-pressed={current}
                disabled={current || pending}
                className={`${option} ${current ? on : off}`}
              >
                {BOOKING_LABELS[value]}
              </button>
            </form>
          );
        })}
      </div>
      <FormMessage state={{ error: state.error }} className="mt-3" />
    </div>
  );
}

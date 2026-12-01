import type { BookingStatus, PaymentStatus } from "@/types/domain";

export const BOOKING_LABELS: Record<BookingStatus, string> = {
  confirmed: "Confirmed",
  tentative: "Tentative",
  cancelled: "Cancelled",
};

export const PAYMENT_LABELS: Record<PaymentStatus, string> = {
  paid: "Fully received",
  partial: "Partially received",
  unpaid: "Not received",
};

/** Dot shapes differ as well as colour: solid, ring, muted. */
export const BOOKING_MARKS: Record<BookingStatus, string> = {
  confirmed: "bg-ink",
  tentative: "border-[1.5px] border-warning-mark",
  cancelled: "bg-danger",
};

const booking: Record<BookingStatus, string> = {
  confirmed: "border-line-strong text-ink",
  tentative: "border-dashed border-warning-mark text-warning",
  cancelled: "border-line text-danger",
};

const payment: Record<PaymentStatus, string> = {
  paid: "text-success",
  partial: "text-warning",
  unpaid: "text-ink-3",
};

/** Filled share of the little payment meter. */
const meter: Record<PaymentStatus, string> = { paid: "100%", partial: "50%", unpaid: "0%" };

const pill =
  "inline-flex items-center gap-1.5 rounded-full border bg-surface px-2.5 py-0.5 text-xs font-medium whitespace-nowrap";

export function BookingBadge({ status }: { status: BookingStatus }) {
  return (
    <span className={`${pill} ${booking[status]}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${BOOKING_MARKS[status]}`} />
      {BOOKING_LABELS[status]}
    </span>
  );
}

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`${pill} border-line ${payment[status]}`}>
      <span
        aria-hidden
        className="size-2.5 rounded-full border border-current"
        style={{ background: `conic-gradient(currentColor ${meter[status]}, transparent 0)` }}
      />
      {PAYMENT_LABELS[status]}
    </span>
  );
}

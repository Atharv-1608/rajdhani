import Link from "next/link";
import { BookingBadge, PaymentBadge } from "@/components/ui/badges";
import { EmptyState } from "@/components/ui/empty-state";
import { paymentStatus, pending, type PaymentEntry } from "@/lib/calculations/finance";
import { dayOfMonth, formatDate, formatMonthShort, monthOf } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import type { Booking, ISODate } from "@/types/domain";

const rowLink =
  "-mx-3 flex items-center gap-4 rounded-lg px-3 py-3.5 transition-colors hover:bg-wash";
const list = "divide-y divide-line";

function DateTile({ date }: { date: ISODate }) {
  return (
    <span className="grid w-12 shrink-0 place-items-center self-start py-0.5 text-ink">
      <span className="text-3xl leading-none font-medium tracking-[-0.045em]">{dayOfMonth(date)}</span>
      <span className="mt-1 text-xs text-ink-3">{formatMonthShort(monthOf(date))}</span>
    </span>
  );
}

/** Bookings with their date, both statuses and the agreed amount. */
export function BookingRows({ bookings, empty }: { bookings: Booking[]; empty: string }) {
  if (!bookings.length) return <EmptyState title={empty} />;
  return (
    <ul className={list}>
      {bookings.map((booking) => (
        <li key={booking.id}>
          <Link href={`/bookings/${booking.id}`} className={rowLink}>
            <DateTile date={booking.date} />
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{booking.title}</span>
              <span className="block truncate text-sm text-ink-3">
                {booking.clientName} · {formatDate(booking.date)}
              </span>
              <span className="mt-1.5 flex flex-wrap gap-1.5">
                <BookingBadge status={booking.status} />
                <PaymentBadge status={paymentStatus(booking)} />
              </span>
            </span>
            <span className="shrink-0 font-medium tabular-nums">{formatMoney(booking.amount)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function OutstandingRows({ bookings, today }: { bookings: Booking[]; today: ISODate }) {
  if (!bookings.length) {
    return <EmptyState title="Nothing outstanding">Every confirmed booking is paid up.</EmptyState>;
  }
  return (
    <ul className={list}>
      {bookings.map((booking) => (
        <li key={booking.id}>
          <Link href={`/bookings/${booking.id}`} className={rowLink}>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{booking.clientName}</span>
              <span className="block truncate text-sm text-ink-3">{booking.title}</span>
            </span>
            <span className="shrink-0 text-right">
              <span className="block font-medium text-accent-strong tabular-nums">
                {formatMoney(pending(booking))}
              </span>
              <span className="block text-sm text-ink-3">
                {booking.date < today ? "Shot on " : "Shoot on "}
                {formatDate(booking.date)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

export function PaymentRows({ entries }: { entries: PaymentEntry[] }) {
  if (!entries.length) {
    return <EmptyState title="No payments yet">Money you record will be listed here.</EmptyState>;
  }
  return (
    <ul className={list}>
      {entries.map(({ payment, booking }) => (
        <li key={payment.id}>
          <Link href={`/bookings/${booking.id}`} className={rowLink}>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{booking.clientName}</span>
              <span className="block truncate text-sm text-ink-3">
                {booking.title}
                {payment.note && ` · ${payment.note}`}
              </span>
              {booking.status !== "confirmed" && (
                <span className="mt-1 inline-block text-xs text-warning">
                  {booking.status === "cancelled" ? "Cancellation income" : "Advance on a tentative booking"}
                </span>
              )}
            </span>
            <span className="shrink-0 text-right">
              <span className="block font-medium text-success tabular-nums">
                +{formatMoney(payment.amount)}
              </span>
              <span className="block text-sm text-ink-3">{formatDate(payment.receivedOn)}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

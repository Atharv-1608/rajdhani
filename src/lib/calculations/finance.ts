/**
 * The single source of truth for money rules. Every screen takes its figures
 * from here so no two pages can disagree.
 *
 *  - Confirmed earnings: the full amount of confirmed bookings, paid or not.
 *  - Received: payment records only, whatever the booking's status.
 *  - Pending: unpaid balance on confirmed bookings, across all months.
 *  - Cancellation income: money kept on cancelled bookings, reported apart.
 *  - Booking status and payment never change one another.
 */
import { monthOf } from "@/lib/dates";
import { sum } from "@/lib/money";
import type {
  Booking,
  BookingStatus,
  ISODate,
  MonthKey,
  Paise,
  Payment,
  PaymentStatus,
} from "@/types/domain";

export const received = (booking: Booking): Paise => sum(booking.payments.map((p) => p.amount));

/** Agreed amount not yet paid, whatever the status. */
export const remaining = (booking: Booking): Paise =>
  Math.max(booking.amount - received(booking), 0);

export function paymentStatusFor(amount: Paise, paid: Paise): PaymentStatus {
  if (paid <= 0) return "unpaid";
  return paid >= amount ? "paid" : "partial";
}

export const paymentStatus = (booking: Booking) =>
  paymentStatusFor(booking.amount, received(booking));

export const confirmedEarnings = (booking: Booking): Paise =>
  booking.status === "confirmed" ? booking.amount : 0;

export const pending = (booking: Booking): Paise =>
  booking.status === "confirmed" ? remaining(booking) : 0;

export const cancellationIncome = (booking: Booking): Paise =>
  booking.status === "cancelled" ? received(booking) : 0;

export interface Totals {
  confirmedEarnings: Paise;
  /** All money in, including cancellation income. */
  received: Paise;
  cancellationIncome: Paise;
  pending: Paise;
  /** Agreed value still awaiting confirmation. Never part of earnings. */
  tentativeValue: Paise;
  counts: Record<BookingStatus, number>;
}

export function totalsFor(bookings: readonly Booking[]): Totals {
  const counts: Record<BookingStatus, number> = { confirmed: 0, tentative: 0, cancelled: 0 };
  for (const booking of bookings) counts[booking.status] += 1;

  return {
    confirmedEarnings: sum(bookings.map(confirmedEarnings)),
    received: sum(bookings.map(received)),
    cancellationIncome: sum(bookings.map(cancellationIncome)),
    pending: sum(bookings.map(pending)),
    tentativeValue: sum(bookings.filter((b) => b.status === "tentative").map((b) => b.amount)),
    counts,
  };
}

const byShootDate = (a: Booking, b: Booking) =>
  a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt);

export const upcoming = (bookings: readonly Booking[], today: ISODate): Booking[] =>
  bookings.filter((b) => b.status !== "cancelled" && b.date >= today).sort(byShootDate);

export const recentlyAdded = (bookings: readonly Booking[]): Booking[] =>
  [...bookings].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

/** Confirmed bookings still owing money, oldest shoot first. */
export const outstanding = (bookings: readonly Booking[]): Booking[] =>
  bookings.filter((b) => pending(b) > 0).sort(byShootDate);

export interface PaymentEntry {
  payment: Payment;
  booking: Booking;
}

export const paymentHistory = (bookings: readonly Booking[]): PaymentEntry[] =>
  bookings
    .flatMap((booking) => booking.payments.map((payment) => ({ payment, booking })))
    .sort(
      (a, b) =>
        b.payment.receivedOn.localeCompare(a.payment.receivedOn) ||
        b.payment.createdAt.localeCompare(a.payment.createdAt),
    );

/** Confirmed booking value, placed in the month of the shoot. */
export const earningsByMonth = (bookings: readonly Booking[], months: MonthKey[]) =>
  months.map((month) => ({
    month,
    confirmed: sum(bookings.filter((b) => monthOf(b.date) === month).map(confirmedEarnings)),
  }));

/** Money collected, placed in the month it arrived. */
export function collectionsByMonth(bookings: readonly Booking[], months: MonthKey[]) {
  const history = paymentHistory(bookings);
  return months.map((month) => {
    const inMonth = history.filter((e) => monthOf(e.payment.receivedOn) === month);
    const total = (cancelled: boolean) =>
      sum(
        inMonth
          .filter((e) => (e.booking.status === "cancelled") === cancelled)
          .map((e) => e.payment.amount),
      );
    return { month, fromBookings: total(false), fromCancellations: total(true) };
  });
}

export interface BookingFilters {
  query: string;
  status: BookingStatus | "all";
  payment: PaymentStatus | "all";
}

export function filterBookings(bookings: readonly Booking[], filters: BookingFilters): Booking[] {
  const query = filters.query.trim().toLowerCase();
  return bookings.filter(
    (b) =>
      (filters.status === "all" || b.status === filters.status) &&
      (filters.payment === "all" || paymentStatus(b) === filters.payment) &&
      (!query ||
        b.clientName.toLowerCase().includes(query) ||
        b.title.toLowerCase().includes(query)),
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { DeleteBooking } from "@/components/bookings/delete-booking";
import { BOOKING_LABELS, BookingBadge, PAYMENT_LABELS, PaymentBadge } from "@/components/ui/badges";
import { buttonClasses } from "@/components/ui/button";
import { cardClasses } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { inputClasses } from "@/components/ui/field";
import {
  filterBookings,
  paymentStatus,
  pending,
  received,
  type BookingFilters,
} from "@/lib/calculations/finance";
import { formatDate } from "@/lib/dates";
import { formatMoney } from "@/lib/money";
import { BOOKING_STATUSES, PAYMENT_STATUSES, type Booking } from "@/types/domain";

const pendingText = (booking: Booking) =>
  booking.status === "confirmed" ? formatMoney(pending(booking)) : "—";

function Actions({ booking }: { booking: Booking }) {
  const link = buttonClasses("ghost", "sm") + " !px-3";
  return (
    <div className="flex items-center justify-end">
      <Link href={`/bookings/${booking.id}`} className={link} aria-label={`View ${booking.title}`}>
        View
      </Link>
      <Link href={`/bookings/${booking.id}/edit`} className={link} aria-label={`Edit ${booking.title}`}>
        Edit
      </Link>
      <DeleteBooking booking={booking} className={`${link} !text-danger hover:!bg-danger-soft`} />
    </div>
  );
}

function Chips<T extends string>({
  legend,
  options,
  value,
  onChange,
}: {
  legend: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="flex min-w-0 flex-wrap items-center gap-2">
      <legend className="sr-only">{legend}</legend>
      <span aria-hidden className="w-20 text-sm text-ink-3">{legend}</span>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={`min-h-9 rounded-full border px-3.5 text-sm transition-colors ${
            option.value === value
              ? "border-ink bg-ink text-white"
              : "border-line bg-surface text-ink-2 hover:border-ink hover:text-ink"
          }`}
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  );
}

export function BookingList({ bookings, initial }: { bookings: Booking[]; initial: BookingFilters }) {
  const [filters, setFilters] = useState(initial);
  const shown = filterBookings(bookings, filters);

  function update(change: Partial<BookingFilters>) {
    const next = { ...filters, ...change };
    setFilters(next);
    // Keep the address in step, so Back and refresh return to the same view.
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries({ q: next.query, status: next.status, payment: next.payment })) {
      if (value && value !== "all") url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, "", url);
  }

  return (
    <div className="space-y-5">
      <div className={`${cardClasses} space-y-4 p-4 sm:p-5`}>
        <div>
          <label htmlFor="search" className="sr-only">Search by client or shoot title</label>
          <input
            id="search"
            type="search"
            value={filters.query}
            onChange={(e) => update({ query: e.target.value })}
            placeholder="Search by client or shoot title"
            className={inputClasses}
          />
        </div>
        <Chips
          legend="Status"
          value={filters.status}
          onChange={(status) => update({ status })}
          options={[
            { value: "all", label: "All" },
            ...BOOKING_STATUSES.map((s) => ({ value: s, label: BOOKING_LABELS[s] })),
          ]}
        />
        <Chips
          legend="Payment"
          value={filters.payment}
          onChange={(payment) => update({ payment })}
          options={[
            { value: "all", label: "All" },
            ...[...PAYMENT_STATUSES].reverse().map((s) => ({ value: s, label: PAYMENT_LABELS[s] })),
          ]}
        />
      </div>

      <p className="text-sm text-ink-3" aria-live="polite">
        Showing {shown.length} of {bookings.length} {bookings.length === 1 ? "booking" : "bookings"}
      </p>

      {shown.length === 0 ? (
        <EmptyState
          title="No bookings match"
          action={
            <button
              type="button"
              className={buttonClasses("outline", "sm")}
              onClick={() => update({ query: "", status: "all", payment: "all" })}
            >
              Clear search and filters
            </button>
          }
        />
      ) : (
        <>
          {/* Wide screens: a table. */}
          <div className={`${cardClasses} hidden overflow-x-auto xl:block`}>
            <table className="w-full text-sm">
              <caption className="sr-only">Bookings</caption>
              <thead>
                <tr className="border-b border-line bg-wash text-left text-ink-3">
                  {["Client", "Shoot date", "Amount", "Status", "Payment", "Received", "Pending"].map((h) => (
                    <th key={h} scope="col" className="px-3 py-3.5 font-medium first:pl-5">{h}</th>
                  ))}
                  <th scope="col" className="px-3 py-3.5 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((b) => (
                  <tr key={b.id} className="border-b border-line transition-colors last:border-0 hover:bg-wash">
                    <th scope="row" className="max-w-52 py-3 pr-3 pl-5 text-left">
                      <span className="block truncate font-medium">{b.clientName}</span>
                      <span className="block truncate font-normal text-ink-3">{b.title}</span>
                    </th>
                    <td className="px-3 py-3 whitespace-nowrap">{formatDate(b.date)}</td>
                    <td className="px-3 py-3 font-medium tabular-nums">{formatMoney(b.amount)}</td>
                    <td className="px-3 py-3"><BookingBadge status={b.status} /></td>
                    <td className="px-3 py-3"><PaymentBadge status={paymentStatus(b)} /></td>
                    <td className="px-3 py-3 tabular-nums">{formatMoney(received(b))}</td>
                    <td className="px-3 py-3 tabular-nums">{pendingText(b)}</td>
                    <td className="py-2 pr-3"><Actions booking={b} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Smaller screens: cards. */}
          <ul className="grid gap-4 md:grid-cols-2 xl:hidden">
            {shown.map((b) => (
              <li key={b.id} className={`${cardClasses} flex min-w-0 flex-col p-5`}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-medium">{b.clientName}</p>
                    <p className="truncate text-sm text-ink-3">{b.title}</p>
                  </div>
                  <p className="shrink-0 text-lg font-medium tabular-nums">{formatMoney(b.amount)}</p>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5">
                  <BookingBadge status={b.status} />
                  <PaymentBadge status={paymentStatus(b)} />
                </div>
                <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-4 text-sm">
                  {[
                    ["Shoot date", formatDate(b.date)],
                    ["Received", formatMoney(received(b))],
                    ["Pending", pendingText(b)],
                  ].map(([label, value]) => (
                    <div key={label} className="min-w-0">
                      <dt className="text-xs text-ink-3">{label}</dt>
                      <dd className="font-medium break-words tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
                <div className="mt-3 -mb-1">
                  <Actions booking={b} />
                </div>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-3">Pending applies to confirmed bookings only.</p>
        </>
      )}
    </div>
  );
}

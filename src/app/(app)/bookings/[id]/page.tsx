import type { Metadata } from "next";
import Link from "next/link";
import { DeleteBooking } from "@/components/bookings/delete-booking";
import { PaymentsPanel } from "@/components/bookings/payments-panel";
import { StatusControl } from "@/components/bookings/status-control";
import { SetupNotice } from "@/components/layout/setup-notice";
import { BookingBadge, PaymentBadge } from "@/components/ui/badges";
import { buttonClasses } from "@/components/ui/button";
import { Card, cardClasses } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import {
  cancellationIncome,
  confirmedEarnings,
  paymentStatus,
  pending,
  received,
  remaining,
} from "@/lib/calculations/finance";
import { getBooking } from "@/lib/data/bookings";
import { formatLongDay, todayInStudio } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Booking" };

export default async function BookingPage({ params, searchParams }: PageProps<"/bookings/[id]">) {
  const { id } = await params;
  const result = await getBooking(id);
  if (result.setupNeeded) return <SetupNotice />;
  const { notice } = await searchParams;
  const { booking } = result;
  const paid = received(booking);

  const counted =
    booking.status === "cancelled"
      ? [["Cancellation income", cancellationIncome(booking)]]
      : [
          ["Confirmed earnings", confirmedEarnings(booking)],
          ["Pending payment", pending(booking)],
        ];

  return (
    <div>
      <Notice code={typeof notice === "string" ? notice : undefined} />
      <Link href="/bookings" className="mb-5 inline-block py-1 text-sm text-ink-3 underline-offset-4 hover:text-ink hover:underline">
        ← All bookings
      </Link>
      <PageHeader
        title={booking.title}
        subtitle={
          <span className="flex flex-wrap items-center gap-2">
            {booking.clientName} · {formatLongDay(booking.date)} {booking.date.slice(0, 4)}
            <BookingBadge status={booking.status} />
            <PaymentBadge status={paymentStatus(booking)} />
          </span>
        }
        actions={
          <>
            <Link href={`/bookings/${booking.id}/edit`} className={buttonClasses()}>
              Edit booking
            </Link>
            <DeleteBooking booking={booking} className={`${buttonClasses("outline")} !text-danger`} />
          </>
        }
      />

      <div className="grid items-start gap-12 lg:grid-cols-[3fr_2fr]">
        <div className="space-y-10">
          <section className={`${cardClasses} p-5 sm:p-6`}>
            <dl className="grid grid-cols-3 gap-3">
              {[
                ["Shoot amount", booking.amount, "text-ink"],
                ["Received", paid, "text-success"],
                ["Remaining", remaining(booking), remaining(booking) > 0 ? "text-accent-strong" : "text-ink"],
              ].map(([label, value, color]) => (
                <div key={label} className="min-w-0">
                  <dt className="text-sm text-ink-3">{label}</dt>
                  <dd className={`mt-1 text-[clamp(1.25rem,3.2vw,2.25rem)] font-medium tracking-[-0.045em] break-words ${color}`}>
                    {formatMoney(value as number)}
                  </dd>
                </div>
              ))}
            </dl>
            <dl className="mt-5 rounded-lg bg-wash px-4 py-2 text-sm">
              {counted.map(([label, value]) => (
                <div key={label} className="flex justify-between gap-4 py-1.5">
                  <dt className="text-ink-2">Counts towards {String(label).toLowerCase()}</dt>
                  <dd className="font-medium tabular-nums">{formatMoney(value as number)}</dd>
                </div>
              ))}
            </dl>
          </section>

          <Card title="Payments">
            <PaymentsPanel
              bookingId={booking.id}
              payments={booking.payments}
              due={remaining(booking)}
              today={todayInStudio()}
            />
          </Card>
        </div>

        <div className="space-y-10">
          <Card title="Confirmation status" note="Changing this never changes payments.">
            <StatusControl id={booking.id} status={booking.status} received={paid} />
          </Card>
          <Card title="Contact">
            {booking.contactPhone || booking.contactEmail ? (
              <ul className="space-y-2">
                {booking.contactPhone && (
                  <li>
                    <a className="underline decoration-line-strong underline-offset-4 hover:decoration-accent" href={`tel:${booking.contactPhone.replace(/[^\d+]/g, "")}`}>
                      {booking.contactPhone}
                    </a>
                  </li>
                )}
                {booking.contactEmail && (
                  <li>
                    <a className="break-all underline decoration-line-strong underline-offset-4 hover:decoration-accent" href={`mailto:${booking.contactEmail}`}>
                      {booking.contactEmail}
                    </a>
                  </li>
                )}
              </ul>
            ) : (
              <p className="text-ink-3">No contact details added.</p>
            )}
          </Card>
          <Card title="Notes">
            <p className={`break-words whitespace-pre-wrap ${booking.notes ? "" : "text-ink-3"}`}>
              {booking.notes || "No notes added."}
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

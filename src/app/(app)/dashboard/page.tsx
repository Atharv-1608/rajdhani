import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BookingRows, OutstandingRows, PaymentRows } from "@/components/bookings/lists";
import { BarChart } from "@/components/dashboard/bar-chart";
import { CalendarPreview, type CalendarEntry } from "@/components/dashboard/calendar-preview";
import { CountCard, Ledger, MoneyCard } from "@/components/dashboard/stat-card";
import { DOG_PHOTO } from "@/components/brand/dog-photo";
import { SetupNotice } from "@/components/layout/setup-notice";
import { NEW_BOOKING_HREF } from "@/components/layout/nav-items";
import { BOOKING_MARKS } from "@/components/ui/badges";
import { buttonClasses } from "@/components/ui/button";
import { Card, cardClasses } from "@/components/ui/card";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import {
  collectionsByMonth,
  earningsByMonth,
  outstanding,
  paymentHistory,
  recentlyAdded,
  totalsFor,
  upcoming,
} from "@/lib/calculations/finance";
import { getBookings } from "@/lib/data/bookings";
import { requireUser } from "@/lib/data/session";
import {
  addMonths,
  formatLongDay,
  formatMonth,
  formatMonthName,
  formatMonthShort,
  greetingFor,
  hourInStudio,
  monthOf,
  todayInStudio,
} from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Overview" };

const LIMIT = 5;
const range = (from: string, count: number) =>
  Array.from({ length: count }, (_, i) => addMonths(from, i));
const point = (key: string) => ({ key, label: formatMonthShort(key), fullLabel: formatMonth(key) });

export default async function DashboardPage({ searchParams }: PageProps<"/dashboard">) {
  // Reads the session first, so the clock below is only used per request.
  const user = await requireUser();
  const result = await getBookings();
  if (result.setupNeeded) return <SetupNotice />;

  const { notice } = await searchParams;
  const { bookings } = result;
  const today = todayInStudio();
  const month = monthOf(today);
  const totals = totalsFor(bookings);
  const thisMonth = earningsByMonth(bookings, [month])[0].confirmed;
  const collectedThisMonth = collectionsByMonth(bookings, [month])[0];
  const next = upcoming(bookings, today);
  const owing = outstanding(bookings);

  const calendar: CalendarEntry[] = bookings.flatMap((b) =>
    b.status === "cancelled"
      ? []
      : [{ id: b.id, date: b.date, title: b.title, clientName: b.clientName, status: b.status }],
  );

  return (
    <div className="space-y-14">
      {/* Grouped so the page spacing does not add to the header's own margin. */}
      <div className="!mb-0">
        <Notice code={typeof notice === "string" ? notice : undefined} />
        <PageHeader
          title={
            <>
              <span className="text-ink-3">{greetingFor(hourInStudio())},</span>{" "}
              {user.name.split(" ")[0]}
            </>
          }
          subtitle={`${formatLongDay(today)} ${today.slice(0, 4)}`}
          actions={
            <Link href={NEW_BOOKING_HREF} className={`${buttonClasses()} lg:hidden`}>
              <span aria-hidden>+</span> Add booking
            </Link>
          }
        />
      </div>

      {bookings.length === 0 && (
        <section className={`${cardClasses} flex flex-col items-center gap-6 p-6 text-center sm:flex-row sm:text-left`}>
          <Image {...DOG_PHOTO} alt="" sizes="7rem" className="size-28 rounded-lg object-cover object-[50%_28%]" />
          <div>
            <h2 className="text-2xl font-medium tracking-[-0.035em]">Add your first booking</h2>
            <p className="mt-1 max-w-md text-ink-2">
              Your earnings, payments and upcoming shoots will appear here as soon as you do.
            </p>
            <Link href={NEW_BOOKING_HREF} className={`${buttonClasses()} mt-4`}>
              Add a booking
            </Link>
          </div>
        </section>
      )}

      <div className="space-y-3">
      <Ledger columns={4}>
        <MoneyCard
          label="Total confirmed earnings"
          value={formatMoney(totals.confirmedEarnings)}
          note={`Full value of confirmed shoots. ${formatMoney(thisMonth)} is dated in ${formatMonthName(month)}.`}
        />
        <MoneyCard
          label="Total amount received"
          value={formatMoney(totals.received)}
          note={`All money in. ${formatMoney(collectedThisMonth.fromBookings + collectedThisMonth.fromCancellations)} arrived in ${formatMonthName(month)}.`}
        />
        <MoneyCard
          highlight
          label="Pending payments"
          value={formatMoney(totals.pending)}
          note="Still owed on confirmed bookings, all months."
        />
        <MoneyCard
          label="Cancellation income"
          value={formatMoney(totals.cancellationIncome)}
          note="Money kept on cancelled bookings. Included in received, not in earnings."
        />
      </Ledger>

      <div className="grid gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3">
        <CountCard
          label="Confirmed shoots"
          count={totals.counts.confirmed}
          note="All time"
          mark={BOOKING_MARKS.confirmed}
          href="/bookings?status=confirmed"
        />
        <CountCard
          label="Tentative bookings"
          count={totals.counts.tentative}
          note={`${formatMoney(totals.tentativeValue)} not in earnings`}
          mark={BOOKING_MARKS.tentative}
          href="/bookings?status=tentative"
        />
        <CountCard
          label="Cancelled bookings"
          count={totals.counts.cancelled}
          note="Not in earnings or pending"
          mark={BOOKING_MARKS.cancelled}
          href="/bookings?status=cancelled"
        />
      </div>
      </div>

      <div className="grid gap-x-12 gap-y-14 lg:grid-cols-2">
        <Card title="Monthly earnings" note="Confirmed bookings by shoot month">
          <BarChart
            caption="Confirmed earnings by shoot month"
            currentKey={month}
            series={[{ name: "Confirmed", color: "bg-bar" }]}
            data={earningsByMonth(bookings, range(addMonths(month, -3), 6)).map((m) => ({
              ...point(m.month),
              values: [m.confirmed],
            }))}
          />
        </Card>
        <Card title="Monthly collections" note="Money received by payment date">
          <BarChart
            caption="Money received by month"
            currentKey={month}
            series={[
              { name: "Bookings", color: "bg-success-mark" },
              { name: "Cancellations", color: "bg-chart-cancel" },
            ]}
            data={collectionsByMonth(bookings, range(addMonths(month, -5), 6)).map((m) => ({
              ...point(m.month),
              values: [m.fromBookings, m.fromCancellations],
            }))}
          />
        </Card>
      </div>

      <div className="grid gap-x-12 gap-y-14 lg:grid-cols-[3fr_2fr]">
        <Card title="Upcoming shoots" link={{ href: "/bookings", label: "All bookings" }}>
          <BookingRows bookings={next.slice(0, LIMIT)} empty="No upcoming shoots" />
        </Card>
        <Card title="Calendar">
          <CalendarPreview entries={calendar} today={today} />
        </Card>
      </div>

      <div className="grid gap-x-12 gap-y-14 lg:grid-cols-2">
        <Card
          title="Outstanding payments"
          note={owing.length > LIMIT ? `Oldest ${LIMIT} of ${owing.length}` : "Confirmed bookings only"}
          link={{ href: "/payments", label: "View all" }}
        >
          <OutstandingRows bookings={owing.slice(0, LIMIT)} today={today} />
        </Card>
        <Card title="Payment history" note="Latest first" link={{ href: "/payments", label: "View all" }}>
          <PaymentRows entries={paymentHistory(bookings).slice(0, LIMIT)} />
        </Card>
      </div>

      <Card title="Recent bookings" note="Most recently added">
        <BookingRows bookings={recentlyAdded(bookings).slice(0, LIMIT)} empty="No bookings yet" />
      </Card>
    </div>
  );
}

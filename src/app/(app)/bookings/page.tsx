import type { Metadata } from "next";
import Link from "next/link";
import { BookingList } from "@/components/bookings/booking-list";
import { NEW_BOOKING_HREF } from "@/components/layout/nav-items";
import { SetupNotice } from "@/components/layout/setup-notice";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Notice } from "@/components/ui/notice";
import { PageHeader } from "@/components/ui/page-header";
import { getBookings } from "@/lib/data/bookings";
import { BOOKING_STATUSES, PAYMENT_STATUSES } from "@/types/domain";

export const metadata: Metadata = { title: "Bookings" };

const oneOf = <T extends string>(list: readonly T[], value: unknown): T | "all" =>
  list.find((item) => item === value) ?? "all";

export default async function BookingsPage({ searchParams }: PageProps<"/bookings">) {
  const result = await getBookings();
  if (result.setupNeeded) return <SetupNotice />;
  const params = await searchParams;

  const initial = {
    query: typeof params.q === "string" ? params.q : "",
    status: oneOf(BOOKING_STATUSES, params.status),
    payment: oneOf(PAYMENT_STATUSES, params.payment),
  };

  return (
    <div>
      <Notice code={typeof params.notice === "string" ? params.notice : undefined} />
      <PageHeader title="Bookings" subtitle="Every shoot, its status and its money." />
      {result.bookings.length === 0 ? (
        <EmptyState
          title="No bookings yet"
          action={
            <Link href={NEW_BOOKING_HREF} className={buttonClasses()}>
              Add your first booking
            </Link>
          }
        />
      ) : (
        // A new key restarts the filters when a link points at a different view.
        <BookingList
          key={`${initial.status}-${initial.payment}-${initial.query}`}
          bookings={result.bookings}
          initial={initial}
        />
      )}
    </div>
  );
}

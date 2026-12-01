import type { Metadata } from "next";
import { BookingForm } from "@/components/bookings/booking-form";
import { SetupNotice } from "@/components/layout/setup-notice";
import { PageHeader } from "@/components/ui/page-header";
import { getBooking } from "@/lib/data/bookings";
import { todayInStudio } from "@/lib/dates";

export const metadata: Metadata = { title: "Edit booking" };

export default async function EditBookingPage({ params }: PageProps<"/bookings/[id]/edit">) {
  const { id } = await params;
  const result = await getBooking(id);
  if (result.setupNeeded) return <SetupNotice />;
  const { booking } = result;

  return (
    <div>
      <PageHeader title="Edit booking" subtitle={`${booking.title} · ${booking.clientName}`} />
      {/* Remounts if the saved data changes underneath the form. */}
      <BookingForm
        key={JSON.stringify(booking)}
        booking={booking}
        today={todayInStudio()}
        cancelHref={`/bookings/${booking.id}`}
      />
    </div>
  );
}

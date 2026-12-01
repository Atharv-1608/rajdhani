import type { Metadata } from "next";
import { BookingForm } from "@/components/bookings/booking-form";
import { SetupNotice } from "@/components/layout/setup-notice";
import { PageHeader } from "@/components/ui/page-header";
import { getBookings } from "@/lib/data/bookings";
import { todayInStudio } from "@/lib/dates";

export const metadata: Metadata = { title: "Add booking" };

export default async function NewBookingPage() {
  const result = await getBookings();
  if (result.setupNeeded) return <SetupNotice />;

  return (
    <div>
      <PageHeader title="Add booking" />
      <BookingForm today={todayInStudio()} cancelHref="/bookings" />
    </div>
  );
}

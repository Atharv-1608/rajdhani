import { notFound } from "next/navigation";
import { cache } from "react";
import { isSetupError } from "@/lib/data/errors";
import { requireUser } from "@/lib/data/session";
import { rupees } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import type { Booking, BookingStatus } from "@/types/domain";

interface BookingRow {
  id: string;
  client_name: string;
  title: string;
  shoot_date: string;
  amount: number | string;
  status: BookingStatus;
  contact_phone: string | null;
  contact_email: string | null;
  notes: string | null;
  created_at: string;
  payments: {
    id: string;
    booking_id: string;
    amount: number | string;
    received_on: string;
    note: string | null;
    created_at: string;
  }[];
}

const toBooking = (row: BookingRow): Booking => ({
  id: row.id,
  clientName: row.client_name,
  title: row.title,
  date: row.shoot_date,
  amount: rupees(Number(row.amount)),
  status: row.status,
  contactPhone: row.contact_phone ?? "",
  contactEmail: row.contact_email ?? "",
  notes: row.notes ?? "",
  createdAt: row.created_at,
  payments: row.payments
    .map((p) => ({
      id: p.id,
      bookingId: p.booking_id,
      amount: rupees(Number(p.amount)),
      receivedOn: p.received_on,
      note: p.note ?? "",
      createdAt: p.created_at,
    }))
    .sort(
      (a, b) => b.receivedOn.localeCompare(a.receivedOn) || b.createdAt.localeCompare(a.createdAt),
    ),
});

/** Supabase returns at most 1000 rows at a time, so totals need every page. */
const PAGE = 1000;

export type BookingsResult = { setupNeeded: true } | { setupNeeded: false; bookings: Booking[] };

export const getBookings = cache(async (): Promise<BookingsResult> => {
  await requireUser();
  const supabase = await createClient();
  const rows: BookingRow[] = [];

  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("bookings")
      .select("*, payments(*)")
      .order("shoot_date", { ascending: false })
      .order("id")
      .range(from, from + PAGE - 1);

    if (error) {
      if (isSetupError(error)) return { setupNeeded: true };
      throw new Error(`Could not load bookings: ${error.message}`);
    }
    rows.push(...(data as BookingRow[]));
    if (data.length < PAGE) break;
  }

  return { setupNeeded: false, bookings: rows.map(toBooking) };
});

/** One of the signed-in user's bookings, or a 404. */
export async function getBooking(id: string) {
  const result = await getBookings();
  if (result.setupNeeded) return result;
  const booking = result.bookings.find((b) => b.id === id);
  if (!booking) notFound();
  return { setupNeeded: false as const, booking };
}

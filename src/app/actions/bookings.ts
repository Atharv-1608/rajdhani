"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { friendlyError } from "@/lib/data/errors";
import { requireUser } from "@/lib/data/session";
import { todayInStudio } from "@/lib/dates";
import { fieldErrors, readForm, type FormState } from "@/lib/form";
import { toRupees } from "@/lib/money";
import { createClient } from "@/lib/supabase/server";
import { bookingSchema, paymentSchema } from "@/lib/validations/booking";
import { BOOKING_STATUSES } from "@/types/domain";

const BOOKING_KEYS = [
  "id", "clientName", "title", "date", "amount", "status", "paymentStatus",
  "amountReceived", "receivedOn", "previousReceived", "contactPhone", "contactEmail", "notes",
] as const;

// Every action checks the session itself; RLS is the final guard.
async function session() {
  await requireUser();
  return createClient();
}

const refreshAll = () => revalidatePath("/", "layout");

export async function saveBooking(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await session();
  const parsed = bookingSchema(todayInStudio()).safeParse(readForm(formData, BOOKING_KEYS));
  if (!parsed.success) {
    return { error: "Check the highlighted fields.", fieldErrors: fieldErrors(parsed.error) };
  }
  const v = parsed.data;

  const { data, error } = await supabase.rpc("save_booking", {
    p_id: v.id || null,
    p_client_name: v.clientName,
    p_title: v.title,
    p_shoot_date: v.date,
    p_amount: toRupees(v.amount),
    p_status: v.status,
    p_contact_phone: v.contactPhone || null,
    p_contact_email: v.contactEmail || null,
    p_notes: v.notes || null,
    p_received: toRupees(v.received),
    p_received_on: v.receivedOn,
    p_expected_received: v.id ? toRupees(v.previousReceived) : null,
  });
  if (error) return { error: friendlyError(error) };

  refreshAll();
  redirect(`/bookings/${data}?notice=${v.id ? "saved" : "created"}`);
}

export async function setBookingStatus(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await session();
  const parsed = z
    .object({ id: z.uuid(), status: z.enum(BOOKING_STATUSES) })
    .safeParse(readForm(formData, ["id", "status"]));
  if (!parsed.success) return { error: "That status is not valid." };

  // Only the status changes: money is never touched by confirming or cancelling.
  const { data, error } = await supabase
    .from("bookings")
    .update({ status: parsed.data.status })
    .eq("id", parsed.data.id)
    .select("id");
  if (error) return { error: friendlyError(error) };
  if (!data.length) return { error: "That booking no longer exists." };

  refreshAll();
  return { success: `Marked as ${parsed.data.status}.` };
}

export async function addPayment(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await session();
  const values = readForm(formData, ["bookingId", "amount", "receivedOn", "note"]);
  const parsed = paymentSchema(todayInStudio()).safeParse(values);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };
  const v = parsed.data;

  const { error } = await supabase.from("payments").insert({
    booking_id: v.bookingId,
    amount: toRupees(v.amount),
    received_on: v.receivedOn,
    note: v.note || null,
  });
  if (error) return { error: friendlyError(error), values };

  refreshAll();
  return { success: "Payment recorded." };
}

export async function deletePayment(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await session();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: "That payment is not valid." };

  const { data, error } = await supabase.from("payments").delete().eq("id", id.data).select("id");
  if (error) return { error: friendlyError(error) };
  if (!data.length) return { error: "That payment was already removed." };

  refreshAll();
  return { success: "Payment removed." };
}

export async function deleteBooking(_: FormState, formData: FormData): Promise<FormState> {
  const supabase = await session();
  const id = z.uuid().safeParse(formData.get("id"));
  if (!id.success) return { error: "That booking is not valid." };

  const { data, error } = await supabase.from("bookings").delete().eq("id", id.data).select("id");
  if (error) return { error: friendlyError(error) };
  if (!data.length) return { error: "That booking was already deleted." };

  refreshAll();
  redirect("/bookings?notice=deleted");
}

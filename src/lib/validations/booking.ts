import { z } from "zod";
import { isISODate } from "@/lib/dates";
import { parseAmount } from "@/lib/money";
import { BOOKING_STATUSES, PAYMENT_STATUSES, type ISODate, type Paise } from "@/types/domain";

const text = (label: string, max: number) =>
  z
    .string()
    .trim()
    .min(1, `Enter the ${label}`)
    .max(max, `Keep the ${label} under ${max} characters`);

const date = z.string().refine(isISODate, "Choose a valid date");

const money = (message: string) =>
  z.string().transform((value, ctx) => {
    const paise = parseAmount(value);
    if (paise === null || paise <= 0) {
      ctx.addIssue({ code: "custom", message });
      return z.NEVER;
    }
    return paise;
  });

const bookingFields = z.object({
  id: z.union([z.literal(""), z.uuid()]),
  clientName: text("client name", 120),
  title: text("shoot title", 160),
  date,
  amount: money("Enter an amount above zero, such as 10000"),
  status: z.enum(BOOKING_STATUSES, "Choose a confirmation status"),
  paymentStatus: z.enum(PAYMENT_STATUSES, "Choose a payment status"),
  amountReceived: z.string(),
  receivedOn: z.string(),
  /** Total already recorded when the form was opened. */
  previousReceived: z.coerce.number().int().min(0),
  contactPhone: z
    .string()
    .trim()
    .regex(/^$|^[+\d][\d\s()-]{5,39}$/, "Enter a valid phone number"),
  contactEmail: z.union([
    z.literal(""),
    z.email("Enter a valid email address").max(254),
  ]),
  notes: z.string().trim().max(4000, "Keep notes under 4000 characters"),
});

export type BookingFormValues = z.input<typeof bookingFields>;

/**
 * The payment status chosen in the form decides the amount received:
 * nothing, the typed part, or all of it.
 */
export const bookingSchema = (today: ISODate) =>
  bookingFields.transform((value, ctx) => {
    const fail = (path: string, message: string) => {
      ctx.addIssue({ code: "custom", path: [path], message });
    };

    let received: Paise = 0;
    if (value.paymentStatus === "paid") received = value.amount;
    if (value.paymentStatus === "partial") {
      const part = parseAmount(value.amountReceived);
      if (part === null || part <= 0) fail("amountReceived", "Enter how much you have received");
      else if (part >= value.amount)
        fail("amountReceived", "A part payment must be less than the shoot amount");
      else received = part;
    }

    // A date is only needed when this save records new money.
    const adds = received > value.previousReceived;
    if (adds && !isISODate(value.receivedOn)) fail("receivedOn", "Choose the date you received it");
    else if (adds && value.receivedOn > today)
      fail("receivedOn", "A payment cannot be dated in the future");

    return { ...value, received, receivedOn: adds ? value.receivedOn : null };
  });

export const paymentSchema = (today: ISODate) =>
  z.object({
    bookingId: z.uuid(),
    amount: money("Enter an amount above zero"),
    receivedOn: date.refine((d) => d <= today, "A payment cannot be dated in the future"),
    note: z.string().trim().max(500, "Keep the note under 500 characters"),
  });

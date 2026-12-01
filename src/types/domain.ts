/**
 * Domain model. Money is held as integer paise (`Paise`) to avoid floating
 * point drift. Dates are calendar dates in India, never JS `Date` objects.
 */

export type Paise = number;
/** `YYYY-MM-DD` */
export type ISODate = string;
/** `YYYY-MM` */
export type MonthKey = string;

export const BOOKING_STATUSES = ["confirmed", "tentative", "cancelled"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];

export const PAYMENT_STATUSES = ["unpaid", "partial", "paid"] as const;
/** Always derived from the payment records, never stored. */
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export interface Payment {
  id: string;
  bookingId: string;
  amount: Paise;
  receivedOn: ISODate;
  note: string;
  createdAt: string;
}

export interface Booking {
  id: string;
  clientName: string;
  title: string;
  date: ISODate;
  amount: Paise;
  status: BookingStatus;
  contactPhone: string;
  contactEmail: string;
  notes: string;
  createdAt: string;
  payments: Payment[];
}

import type { ISODate, MonthKey } from "@/types/domain";

export const STUDIO_TIMEZONE = "Asia/Kolkata";

/*
 * Calendar dates are parsed as UTC midnight and formatted in UTC. That keeps a
 * `YYYY-MM-DD` value on the same day no matter where the code runs. The studio
 * timezone only matters when asking "what is today / what time is it now".
 */
const toUTC = (date: ISODate) => new Date(`${date}T00:00:00Z`);
const toISO = (date: Date): ISODate => date.toISOString().slice(0, 10);

export function todayInStudio(now: Date = new Date()): ISODate {
  return new Intl.DateTimeFormat("en-CA", { timeZone: STUDIO_TIMEZONE }).format(now);
}

export function hourInStudio(now: Date = new Date()): number {
  return Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: STUDIO_TIMEZONE,
      hour: "2-digit",
      hourCycle: "h23",
    }).format(now),
  );
}

export function greetingFor(hour: number): string {
  if (hour >= 5 && hour < 12) return "Good morning";
  if (hour >= 12 && hour < 17) return "Good afternoon";
  return "Good evening";
}

export const monthOf = (date: ISODate): MonthKey => date.slice(0, 7);

export function addMonths(month: MonthKey, delta: number): MonthKey {
  const [year, m] = month.split("-").map(Number);
  return toISO(new Date(Date.UTC(year, m - 1 + delta, 1))).slice(0, 7);
}

/** True only for a real calendar date written as `YYYY-MM-DD`. */
export function isISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = toUTC(value);
  return !Number.isNaN(date.getTime()) && toISO(date) === value;
}

export function addDays(date: ISODate, delta: number): ISODate {
  const next = toUTC(date);
  next.setUTCDate(next.getUTCDate() + delta);
  return toISO(next);
}

/** Weeks (Monday first) covering a month, padded with adjacent-month days. */
export function monthGrid(month: MonthKey): ISODate[][] {
  const first: ISODate = `${month}-01`;
  const lead = (toUTC(first).getUTCDay() + 6) % 7;
  const weeks: ISODate[][] = [];
  let cursor = addDays(first, -lead);
  do {
    weeks.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
    cursor = addDays(cursor, 7);
  } while (monthOf(cursor) === month);
  return weeks;
}

const format = (date: ISODate, options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(toUTC(date));

export const formatDate = (date: ISODate) =>
  `${dayOfMonth(date)} ${formatMonthShort(monthOf(date))} ${date.slice(0, 4)}`;
export const formatLongDay = (date: ISODate) =>
  format(date, { weekday: "long", day: "numeric", month: "long" });
export const formatMonth = (month: MonthKey) =>
  format(`${month}-01`, { month: "long", year: "numeric" });
export const formatMonthName = (month: MonthKey) => format(`${month}-01`, { month: "long" });
// en-GB abbreviates September as "Sept"; keep every month to three letters.
export const formatMonthShort = (month: MonthKey) => formatMonthName(month).slice(0, 3);
export const dayOfMonth = (date: ISODate) => Number(date.slice(8, 10));

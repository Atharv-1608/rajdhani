"use client";

import Link from "next/link";
import { useState } from "react";
import { BOOKING_LABELS, BOOKING_MARKS } from "@/components/ui/badges";
import { addMonths, dayOfMonth, formatLongDay, formatMonth, monthGrid, monthOf } from "@/lib/dates";
import type { BookingStatus, ISODate } from "@/types/domain";

export interface CalendarEntry {
  id: string;
  date: ISODate;
  title: string;
  clientName: string;
  status: Exclude<BookingStatus, "cancelled">;
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

function cellStyle(entries: CalendarEntry[]) {
  if (entries.some((e) => e.status === "confirmed")) return "bg-ink text-white font-medium";
  if (entries.length) return "border-dashed !border-warning-mark bg-warning-soft text-warning font-medium";
  return "text-ink hover:bg-wash";
}

export function CalendarPreview({ entries, today }: { entries: CalendarEntry[]; today: ISODate }) {
  const [month, setMonth] = useState(monthOf(today));
  const [selected, setSelected] = useState(today);
  const on = (date: ISODate) => entries.filter((e) => e.date === date);

  function go(delta: number) {
    const next = addMonths(month, delta);
    setMonth(next);
    // Land on today, the first booked day, or the 1st.
    const booked = entries.map((e) => e.date).filter((d) => monthOf(d) === next).sort()[0];
    setSelected(monthOf(today) === next ? today : (booked ?? `${next}-01`));
  }

  const agenda = on(selected);
  const arrow = "grid size-10 place-items-center rounded-full text-xl leading-none transition-colors hover:bg-wash";

  return (
    <div>
      <div className="mb-3 flex items-center justify-between">
        <p className="font-medium" aria-live="polite">{formatMonth(month)}</p>
        <div className="flex">
          <button type="button" className={arrow} onClick={() => go(-1)} aria-label="Previous month">‹</button>
          <button type="button" className={arrow} onClick={() => go(1)} aria-label="Next month">›</button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAYS.map((day) => (
          <span key={day} aria-hidden className="pb-1 text-xs text-ink-3">{day}</span>
        ))}
        {monthGrid(month)
          .flat()
          .map((date) => {
            if (monthOf(date) !== month) return <span key={date} />;
            const dayEntries = on(date);
            const isToday = date === today;
            return (
              <button
                key={date}
                type="button"
                onClick={() => setSelected(date)}
                aria-pressed={date === selected}
                aria-current={isToday ? "date" : undefined}
                aria-label={`${formatLongDay(date)}${
                  dayEntries.length
                    ? `, ${dayEntries.map((e) => `${BOOKING_LABELS[e.status]}: ${e.title}`).join("; ")}`
                    : ""
                }`}
                className={`relative h-10 rounded-lg border border-transparent text-sm tabular-nums transition-colors duration-150 ${cellStyle(dayEntries)} ${
                  date === selected ? "ring-2 ring-ink ring-offset-1" : ""
                }`}
              >
                {dayOfMonth(date)}
                {isToday && (
                  <span aria-hidden className="absolute bottom-1 left-1/2 h-1 w-3.5 -translate-x-1/2 rounded-full bg-accent" />
                )}
              </button>
            );
          })}
      </div>

      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-3">
        {(["confirmed", "tentative"] as const).map((status) => (
          <li key={status} className="flex items-center gap-1.5">
            <span aria-hidden className={`size-2.5 rounded-full ${BOOKING_MARKS[status]}`} />
            {BOOKING_LABELS[status]}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span aria-hidden className="h-1 w-3 rounded-full bg-accent" />
          Today
        </li>
      </ul>

      <div className="mt-4 rounded-lg bg-wash px-4 py-3 text-sm" aria-live="polite">
        <p className="text-ink-3">{formatLongDay(selected)}</p>
        {agenda.length === 0 ? (
          <p className="mt-1">No shoots on this day.</p>
        ) : (
          <ul className="mt-1 space-y-1">
            {agenda.map((entry) => (
              <li key={entry.id}>
                <Link href={`/bookings/${entry.id}`} className="flex items-start gap-2 rounded-lg py-1 hover:underline">
                  <span aria-hidden className={`mt-1.5 size-2.5 shrink-0 rounded-full ${BOOKING_MARKS[entry.status]}`} />
                  <span>
                    <span className="font-medium">{entry.title}</span>
                    <span className="block text-ink-3">
                      {entry.clientName} · {BOOKING_LABELS[entry.status]}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

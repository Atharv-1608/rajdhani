import Link from "next/link";
import type { ReactNode } from "react";

/** Figures share one frame, divided by hairlines: a ledger, not a row of tiles. */
export function Ledger({ columns, children }: { columns: 3 | 4; children: ReactNode }) {
  return (
    <dl
      className={`grid gap-px overflow-hidden rounded-xl border border-line bg-line ${
        columns === 4 ? "sm:grid-cols-2 lg:grid-cols-4" : "sm:grid-cols-3"
      }`}
    >
      {children}
    </dl>
  );
}

export function MoneyCard({
  label,
  value,
  note,
  highlight = false,
}: {
  label: string;
  value: string;
  note: string;
  /** Draws the eye with the accent: used for money still to be collected. */
  highlight?: boolean;
}) {
  return (
    <div className="min-w-0 bg-surface p-5 sm:p-6">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd
        className={`mt-3 text-[clamp(1.75rem,2.9vw,2.5rem)] leading-none font-medium tracking-[-0.045em] break-words ${
          highlight ? "text-accent-strong" : "text-ink"
        }`}
      >
        {value}
      </dd>
      <dd className="mt-3 text-[13px] leading-snug text-ink-3">{note}</dd>
    </div>
  );
}

export function CountCard({
  label,
  count,
  note,
  mark,
  href,
}: {
  label: string;
  count: number;
  note: string;
  mark: string;
  href: string;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-4 bg-surface p-5 transition-colors hover:bg-wash focus-visible:-outline-offset-2 sm:px-6"
    >
      <span className="min-w-10 text-4xl leading-none font-medium tracking-[-0.045em]">{count}</span>
      <span className="min-w-0">
        <span className="flex items-center gap-2 text-sm font-medium">
          <span aria-hidden className={`size-2 shrink-0 rounded-full ${mark}`} />
          {label}
        </span>
        <span className="block text-[13px] text-ink-3">{note}</span>
      </span>
    </Link>
  );
}

import Link from "next/link";
import type { ReactNode } from "react";

/** A quiet bordered surface, for forms and lists of records. */
export const cardClasses = "rounded-xl border border-line bg-surface";

interface CardProps {
  title: string;
  note?: string;
  link?: { href: string; label: string };
  className?: string;
  children: ReactNode;
}

/** A page section: a hairline and a heading, with no box around it. */
export function Card({ title, note, link, className = "", children }: CardProps) {
  return (
    <section className={`min-w-0 border-t border-line-strong pt-5 ${className}`}>
      <header className="mb-4 flex items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-medium tracking-[-0.025em]">{title}</h2>
          {note && <p className="mt-1 text-sm text-ink-3">{note}</p>}
        </div>
        {link && (
          <Link
            href={link.href}
            className="shrink-0 py-1 text-sm text-ink-2 underline decoration-line-strong underline-offset-4 transition-colors hover:text-accent-strong hover:decoration-accent"
          >
            {link.label}
          </Link>
        )}
      </header>
      {children}
    </section>
  );
}

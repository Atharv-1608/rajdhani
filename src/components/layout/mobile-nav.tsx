"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isActive, NAV_ITEMS, NEW_BOOKING_HREF } from "@/components/layout/nav-items";

const icons: Record<string, string> = {
  "/dashboard": "M4 11 12 4l8 7v9h-5v-6H9v6H4z",
  "/bookings": "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  "/payments": "M7 5h11M7 9h11M7 5c8 0 8 8 0 8l8 7",
  "/invoices": "M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5",
};

/** Thumb-reach tab bar. */
export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 items-center border-t border-line bg-paper/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
    >
      {NAV_ITEMS.map(({ href, label }) => {
        const active = isActive(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={`flex min-h-16 flex-col items-center justify-center gap-1 text-xs transition-colors ${
              active ? "font-medium text-ink" : "text-ink-3"
            }`}
          >
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-[22px]"
              fill="none"
              stroke="currentColor"
              strokeWidth={active ? 2 : 1.4}
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <path d={icons[href]} />
            </svg>
            {label}
          </Link>
        );
      })}
      <Link
        href={NEW_BOOKING_HREF}
        aria-label="Add booking"
        className="mx-auto grid size-12 place-items-center rounded-full bg-accent text-2xl leading-none text-white transition-[scale] duration-200 ease-spring active:scale-95"
      >
        <span aria-hidden>+</span>
      </Link>
    </nav>
  );
}

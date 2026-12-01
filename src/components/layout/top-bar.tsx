"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { buttonClasses } from "@/components/ui/button";
import { isActive, NAV_ITEMS, NEW_BOOKING_HREF } from "@/components/layout/nav-items";

export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="ml-4 hidden items-center gap-1 lg:flex">
      {NAV_ITEMS.map((item) => {
        const active = isActive(pathname, item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`rounded-full px-3.5 py-2 text-[15px] transition-colors duration-200 ${
              active ? "bg-wash text-ink" : "text-ink-3 hover:bg-wash hover:text-ink"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AddBookingLink() {
  // The new-booking page does not need a button to itself.
  if (usePathname() === NEW_BOOKING_HREF) return null;
  return (
    <Link href={NEW_BOOKING_HREF} className={`${buttonClasses("primary", "sm")} max-lg:!hidden`}>
      <span aria-hidden>+</span> Add booking
    </Link>
  );
}

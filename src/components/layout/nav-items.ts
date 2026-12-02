export const NAV_ITEMS = [
  { href: "/dashboard", label: "Overview" },
  { href: "/bookings", label: "Bookings" },
  { href: "/payments", label: "Payments" },
  { href: "/invoices", label: "Invoices" },
] as const;

export const NEW_BOOKING_HREF = "/bookings/new";

export function isActive(pathname: string, href: string) {
  if (pathname === NEW_BOOKING_HREF) return false;
  return pathname === href || pathname.startsWith(`${href}/`);
}

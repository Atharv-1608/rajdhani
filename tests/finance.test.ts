import { describe, expect, it } from "vitest";
import {
  collectionsByMonth,
  earningsByMonth,
  filterBookings,
  outstanding,
  paymentHistory,
  paymentStatus,
  totalsFor,
  upcoming,
} from "@/lib/calculations/finance";
import { addMonths, isISODate, monthGrid, todayInStudio } from "@/lib/dates";
import { formatMoney, formatMoneyShort, parseAmount, rupees } from "@/lib/money";
import { safePath } from "@/lib/paths";
import { bookingSchema, paymentSchema } from "@/lib/validations/booking";
import type { Booking, BookingStatus } from "@/types/domain";

const booking = (
  status: BookingStatus,
  paid: (number | [number, string])[] = [],
  over: Partial<Booking> = {},
): Booking => {
  const id = over.id ?? "b";
  return {
    id,
    clientName: "Asha",
    title: "Wedding",
    date: "2026-12-20",
    amount: rupees(10000),
    status,
    contactPhone: "",
    contactEmail: "",
    notes: "",
    createdAt: "2026-12-01T00:00:00Z",
    payments: paid.map((p, i) => {
      const [amount, receivedOn] = Array.isArray(p) ? p : [p, "2026-12-01"];
      return { id: `${id}-${i}`, bookingId: id, amount: rupees(amount), receivedOn, note: "", createdAt: `${i}` };
    }),
    ...over,
  };
};

const figures = (b: Booking) => {
  const t = totalsFor([b]);
  return [t.confirmedEarnings, t.received, t.pending, t.cancellationIncome].map((n) => n / 100);
};

describe("accounting rules from the brief", () => {
  it.each([
    ["confirmed, fully paid", "confirmed", [10000], [10000, 10000, 0, 0]],
    ["confirmed, partly paid", "confirmed", [4000], [10000, 4000, 6000, 0]],
    ["confirmed, not paid", "confirmed", [], [10000, 0, 10000, 0]],
    ["tentative with an advance", "tentative", [3000], [0, 3000, 0, 0]],
    ["tentative, not paid", "tentative", [], [0, 0, 0, 0]],
    ["cancelled, advance retained", "cancelled", [3000], [0, 3000, 0, 3000]],
  ] as const)("%s", (_, status, paid, expected) => {
    expect(figures(booking(status, [...paid]))).toEqual(expected);
  });

  it("follows the example from tentative to fully paid", () => {
    expect(figures(booking("tentative"))).toEqual([0, 0, 0, 0]);
    expect(figures(booking("tentative", [3000]))).toEqual([0, 3000, 0, 0]);
    expect(figures(booking("confirmed", [3000]))).toEqual([10000, 3000, 7000, 0]);
    expect(figures(booking("confirmed", [3000, 7000]))).toEqual([10000, 10000, 0, 0]);
  });

  it("derives payment status from the records alone", () => {
    for (const status of ["confirmed", "tentative", "cancelled"] as const) {
      expect(paymentStatus(booking(status))).toBe("unpaid");
      expect(paymentStatus(booking(status, [1]))).toBe("partial");
      expect(paymentStatus(booking(status, [10000]))).toBe("paid");
    }
  });

  it("counts pending money across all months", () => {
    const all = [
      booking("confirmed", [], { id: "old", date: "2025-02-01" }),
      booking("confirmed", [], { id: "next", date: "2027-08-01" }),
    ];
    expect(totalsFor(all).pending).toBe(rupees(20000));
    expect(outstanding(all).map((b) => b.id)).toEqual(["old", "next"]);
  });
});

describe("monthly views", () => {
  const all = [
    booking("confirmed", [[2000, "2026-11-10"]], { id: "a" }),
    booking("tentative", [[1000, "2026-12-02"]], { id: "b" }),
    booking("cancelled", [[500, "2026-12-03"]], { id: "c" }),
  ];

  it("places earnings in the shoot month, confirmed only", () => {
    expect(earningsByMonth(all, ["2026-11", "2026-12"]).map((m) => m.confirmed)).toEqual([0, rupees(10000)]);
  });

  it("places money in the month received and separates cancellations", () => {
    expect(collectionsByMonth(all, ["2026-11", "2026-12"])).toEqual([
      { month: "2026-11", fromBookings: rupees(2000), fromCancellations: 0 },
      { month: "2026-12", fromBookings: rupees(1000), fromCancellations: rupees(500) },
    ]);
  });

  it("orders history newest first and leaves cancelled shoots out of upcoming", () => {
    expect(paymentHistory(all).map((e) => e.booking.id)).toEqual(["c", "b", "a"]);
    expect(upcoming(all, "2026-12-20").map((b) => b.id)).toEqual(["a", "b"]);
    expect(upcoming(all, "2026-12-21")).toEqual([]);
  });
});

describe("search and filters", () => {
  const all = [
    booking("confirmed", [10000], { id: "a", clientName: "Meera Shah", title: "Sangeet" }),
    booking("tentative", [10], { id: "b", clientName: "Kabir", title: "Product shoot" }),
    booking("cancelled", [], { id: "c", clientName: "Dev", title: "Party" }),
  ];
  const ids = (query = "", status: BookingStatus | "all" = "all", payment: "all" | "paid" | "partial" | "unpaid" = "all") =>
    filterBookings(all, { query, status, payment }).map((b) => b.id);

  it("matches client or title and combines filters", () => {
    expect(ids("  meera ")).toEqual(["a"]);
    expect(ids("shoot")).toEqual(["b"]);
    expect(ids("", "cancelled")).toEqual(["c"]);
    expect(ids("", "all", "partial")).toEqual(["b"]);
    expect(ids("", "confirmed", "unpaid")).toEqual([]);
  });
});

describe("booking form validation", () => {
  const today = "2026-12-01";
  const input = {
    id: "", clientName: "Asha", title: "Wedding", date: "2026-12-20", amount: "10,000",
    status: "confirmed", paymentStatus: "unpaid", amountReceived: "", receivedOn: "",
    previousReceived: "0", contactPhone: "", contactEmail: "", notes: "",
  };
  const parse = (over: Partial<typeof input>) => bookingSchema(today).safeParse({ ...input, ...over });
  const failed = (over: Partial<typeof input>) =>
    parse(over).error?.issues.map((i) => i.path[0]) ?? [];

  it("never records money just because a shoot is confirmed", () => {
    expect(parse({}).data).toMatchObject({ status: "confirmed", received: 0, receivedOn: null });
  });

  it("turns the chosen payment status into an amount", () => {
    expect(parse({ paymentStatus: "paid", receivedOn: today }).data?.received).toBe(rupees(10000));
    expect(
      parse({ status: "tentative", paymentStatus: "partial", amountReceived: "3000", receivedOn: today }).data,
    ).toMatchObject({ status: "tentative", received: rupees(3000) });
  });

  it("rejects impossible values", () => {
    expect(failed({ amount: "0" })).toContain("amount");
    expect(failed({ amount: "abc" })).toContain("amount");
    expect(failed({ date: "2026-02-30" })).toContain("date");
    expect(failed({ clientName: "   " })).toContain("clientName");
    expect(failed({ paymentStatus: "partial", amountReceived: "10000" })).toContain("amountReceived");
    expect(failed({ paymentStatus: "partial", amountReceived: "" })).toContain("amountReceived");
    expect(failed({ paymentStatus: "paid", receivedOn: "2026-12-02" })).toContain("receivedOn");
    expect(failed({ contactEmail: "nope" })).toContain("contactEmail");
    expect(failed({ contactPhone: "call me" })).toContain("contactPhone");
  });

  it("needs no date when no new money is recorded", () => {
    expect(parse({ paymentStatus: "paid", previousReceived: "1000000" }).success).toBe(true);
  });

  it("rejects future-dated payments", () => {
    const base = { bookingId: "11111111-1111-4111-8111-111111111111", amount: "100", note: "" };
    expect(paymentSchema(today).safeParse({ ...base, receivedOn: today }).success).toBe(true);
    expect(paymentSchema(today).safeParse({ ...base, receivedOn: "2026-12-02" }).success).toBe(false);
  });
});

describe("helpers", () => {
  it("handles dates in India and across years", () => {
    expect(todayInStudio(new Date("2026-12-01T20:00:00Z"))).toBe("2026-12-02");
    expect(monthGrid("2026-12")[0][0]).toBe("2026-11-30");
    expect(addMonths("2026-12", 1)).toBe("2027-01");
    expect(isISODate("2028-02-29")).toBe(true);
    expect(isISODate("2027-02-29")).toBe(false);
  });

  it("reads and formats rupees", () => {
    expect(parseAmount("₹ 1,20,000.50")).toBe(12000050);
    expect(parseAmount("-5")).toBeNull();
    expect(parseAmount("1.234")).toBeNull();
    expect(parseAmount("99999999999")).toBeNull();
    expect(formatMoney(rupees(120000))).toBe("₹1,20,000");
    expect(formatMoneyShort(rupees(125000))).toBe("₹1.25L");
  });

  it("only redirects within the site", () => {
    expect(safePath("/bookings?x=1")).toBe("/bookings?x=1");
    for (const bad of ["//evil.com", "https://evil.com", "/\\evil.com", "/\t/evil.com", ""]) {
      expect(safePath(bad)).toBe("/dashboard");
    }
  });
});

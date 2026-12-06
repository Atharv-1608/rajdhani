import { readFileSync } from "node:fs";
import { jsPDF } from "jspdf";
import { beforeAll, describe, expect, it } from "vitest";
import { allocate, calculateInvoice, parsePercent, parseQuantity } from "@/lib/invoice/calc";
import { formatInvoiceMoney } from "@/lib/invoice/currency";
import { newInvoice, newItem } from "@/lib/invoice/defaults";
import { layoutInvoice, PAGE_H, PAGE_W, type Primitive } from "@/lib/invoice/layout";
import { createEngine, invoiceFileName, type InvoiceEngine } from "@/lib/invoice/pdf";
import { cleanLine, wrapText } from "@/lib/invoice/text";
import { rupees } from "@/lib/money";
import type { InvoiceDraft } from "@/lib/invoice/types";

const draftWith = (items: [string, string, string, string?][], over: Partial<InvoiceDraft> = {}): InvoiceDraft => ({
  ...newInvoice("2026-12-02"),
  items: items.map(([description, quantity, rate, tax = ""]) => newItem({ description, quantity, rate, tax })),
  ...over,
});

describe("invoice calculations", () => {
  it("adds tax to each item", () => {
    const calc = calculateInvoice(draftWith([["Makeup", "2", "1000", "18"]]));
    expect(calc).toMatchObject({ subtotal: rupees(2000), tax: rupees(360), total: rupees(2360), hasTax: true });
    expect(calc.taxByRate).toEqual([{ rate: 1800, amount: rupees(360) }]);
  });

  it("works with no tax at all", () => {
    const calc = calculateInvoice(draftWith([["Shoot", "1", "10000"]]));
    expect(calc).toMatchObject({ subtotal: rupees(10000), tax: 0, total: rupees(10000), hasTax: false });
  });

  it("shares a percentage discount across items before working out tax", () => {
    const calc = calculateInvoice(
      draftWith([["A", "1", "1000", "18"], ["B", "1", "3000", "5"]], { discountType: "percent", discount: "10" }),
    );
    expect(calc.discount).toBe(rupees(400));
    expect(calc.items.map((i) => i.discountShare)).toEqual([rupees(100), rupees(300)]);
    expect(calc.items.map((i) => i.tax)).toEqual([rupees(162), rupees(135)]);
    expect(calc.total).toBe(rupees(4000 - 400 + 297));
  });

  it("takes a fixed discount, capped at the subtotal", () => {
    const fixed = calculateInvoice(draftWith([["A", "1", "1000"]], { discountType: "amount", discount: "250.50" }));
    expect(fixed.total).toBe(rupees(749.5));
    const capped = calculateInvoice(draftWith([["A", "1", "1000"]], { discountType: "amount", discount: "5000" }));
    expect(capped).toMatchObject({ discount: rupees(1000), discountCapped: true, total: 0 });
  });

  it("adds additional charges", () => {
    const calc = calculateInvoice(draftWith([["A", "1", "1000", "10"]], { charges: "150" }));
    expect(calc.total).toBe(rupees(1000 + 100 + 150));
  });

  it("groups tax by rate", () => {
    const calc = calculateInvoice(draftWith([["A", "1", "100", "18"], ["B", "1", "200", "5"], ["C", "1", "300", "18"]]));
    expect(calc.taxByRate).toEqual([
      { rate: 500, amount: rupees(10) },
      { rate: 1800, amount: rupees(72) },
    ]);
  });

  it("rounds to the paisa without drifting", () => {
    expect(calculateInvoice(draftWith([["A", "1.5", "199.99"]])).subtotal).toBe(29999);
    expect(calculateInvoice(draftWith([["A", "3", "0.1"]])).subtotal).toBe(30);
    expect(allocate(100, [1, 1, 1])).toEqual([34, 33, 33]);
    expect(allocate(7, [5000, 0, 5000]).reduce((a, b) => a + b, 0)).toBe(7);
  });

  it("ignores untouched rows and treats bad input as zero while reporting it", () => {
    const draft = draftWith([["Real", "1", "500"], ["", "1", ""], ["Bad", "abc", "x1"]], { discount: "200%", charges: "-5" });
    const calc = calculateInvoice(draft);
    expect(calc.items).toHaveLength(2);
    expect(calc.total).toBe(rupees(500));
    expect(Object.keys(calc.errors).sort()).toEqual(
      ["charges", "discount", `item:${draft.items[2].id}:quantity`, `item:${draft.items[2].id}:rate`].sort(),
    );
  });

  it("copes with an empty invoice", () => {
    const calc = calculateInvoice(newInvoice("2026-12-02"));
    expect(calc).toMatchObject({ subtotal: 0, total: 0, items: [], errors: {} });
  });

  it("parses quantities and percentages strictly", () => {
    expect(parseQuantity("1,000.5")).toEqual({ value: 1000.5 });
    expect(parseQuantity("")).toHaveProperty("error");
    expect(parseQuantity("1.2345")).toHaveProperty("error");
    expect(parsePercent("12.5%")).toEqual({ value: 1250 });
    expect(parsePercent("")).toEqual({ value: 0 });
    expect(parsePercent("100.01")).toHaveProperty("error");
  });

  it("formats each currency", () => {
    expect(formatInvoiceMoney(rupees(120000), "INR")).toBe("₹1,20,000.00");
    expect(formatInvoiceMoney(rupees(1200), "USD")).toBe("$1,200.00");
    expect(formatInvoiceMoney(rupees(5), "AED")).toBe("AED 5.00");
    expect(formatInvoiceMoney(-250, "GBP")).toBe("-£2.50");
  });

  it("names the file after the invoice number", () => {
    expect(invoiceFileName("INV-001")).toBe("Invoice-INV-001.pdf");
    expect(invoiceFileName("2026/12 #7")).toBe("Invoice-2026-12-7.pdf");
    expect(invoiceFileName("  ")).toBe("Invoice-draft.pdf");
  });
});

describe("invoice pages", () => {
  let engine: InvoiceEngine;

  beforeAll(() => {
    const read = (name: string) => {
      const file = readFileSync(`public/fonts/invoice-sans-${name}.ttf`);
      return file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength) as ArrayBuffer;
    };
    engine = createEngine(jsPDF, { regular: read("regular"), semibold: read("semibold") });
  });

  const build = (draft: InvoiceDraft) => {
    const calc = calculateInvoice(draft);
    return { calc, layout: layoutInvoice(draft, calc, engine.measurer) };
  };
  const texts = (page: Primitive[]) =>
    page.filter((p): p is Extract<Primitive, { kind: "text" }> => p.kind === "text");
  const allText = (pages: Primitive[][]) => pages.flatMap(texts).map((t) => t.text);

  const full = (): InvoiceDraft => ({
    ...draftWith([["Bridal makeup, two looks", "1", "35000", "18"], ["Hair styling", "2", "4500.50", "18"]], {
      discount: "5",
      charges: "1200",
      chargesLabel: "Travel",
    }),
    business: { name: "Aanya Mehra Studio", address: "12 Pali Hill\nBandra West, Mumbai 400050", email: "hello@example.com", phone: "+91 98000 00001", gstin: "27ABCDE1234F1Z5" },
    client: { name: "Meera Shah", address: "Juhu, Mumbai", email: "meera@example.com", phone: "", gstin: "", reference: "Wedding, 20 Dec" },
    details: { number: "INV-014", date: "2026-12-02", dueDate: "2026-12-16", placeOfSupply: "Maharashtra (27)", currency: "INR" },
    payment: { bankName: "HDFC Bank", accountNumber: "50100012345678", ifsc: "HDFC0001234", upi: "aanya@hdfcbank", pan: "" },
    paymentInstructions: "Please pay within 14 days by bank transfer or UPI.",
    notes: "Thank you for choosing us.",
    terms: "Advance is non-refundable.",
  });

  it("puts a normal invoice on one page with everything on it", () => {
    const { layout, calc } = build(full());
    expect(layout.pages).toHaveLength(1);
    const text = allText(layout.pages);
    for (const expected of ["INVOICE", "# INV-014", "Meera Shah", "Bridal makeup, two looks", "Total", "PAYMENT DETAILS", "HDFC0001234", "Travel", "Maharashtra (27)"]) {
      expect(text).toContain(expected);
    }
    expect(text).toContain(formatInvoiceMoney(calc.total, "INR"));
    expect(text.some((t) => t.startsWith("Page "))).toBe(false);
  });

  it("prints an optional PAN with the bank details, tidied into capitals", () => {
    const withPan = { ...full(), payment: { ...full().payment, pan: " abcde 1234f " } };
    const { layout } = build(withPan);
    const text = allText(layout.pages);
    expect(calculateInvoice(withPan).errors).toEqual({});
    // The label and value follow the UPI ID, inside the payment block, and nothing mentions PAN in the From block.
    const upi = text.indexOf("aanya@hdfcbank");
    expect(text.slice(upi + 1, upi + 3)).toEqual(["PAN", "ABCDE1234F"]);
    expect(text.indexOf("PAYMENT DETAILS")).toBeLessThan(text.indexOf("PAN"));
    expect(text.filter((t) => t.includes("PAN"))).toEqual(["PAN"]);
    const pan = layout.pages[0].find((p) => p.kind === "text" && p.text === "PAN");
    const bank = layout.pages[0].find((p) => p.kind === "text" && p.text === "Bank");
    expect(pan).toMatchObject({ x: bank && "x" in bank ? bank.x : -1 });
  });

  it("leaves the PAN out when it is blank, and flags one that is not a PAN", () => {
    expect(allText(build(full()).layout.pages)).not.toContain("PAN");
    expect(calculateInvoice(full()).errors).toEqual({});
    for (const bad of ["ABC123", "ABCDE12345", "12345ABCDE", "ABCDE1234FG"]) {
      const draft = { ...full(), payment: { ...full().payment, pan: bad } };
      expect(Object.keys(calculateInvoice(draft).errors)).toEqual(["pan"]);
    }
  });

  it("puts the phone number directly under the business name", () => {
    const { layout } = build(full());
    const items = texts(layout.pages[0]);
    const name = items.find((t) => t.text === "Aanya Mehra Studio")!;
    const phone = items.find((t) => t.text === "+91 98000 00001")!;
    expect(phone.x).toBe(name.x);
    expect(phone.y).toBeGreaterThan(name.y);
    expect(phone.y - name.y).toBeLessThan(9);
    // Nothing else sits between them, and it appears only once.
    expect(items.filter((t) => t.x === name.x && t.y > name.y && t.y < phone.y)).toEqual([]);
    expect(items.filter((t) => t.text === phone.text)).toHaveLength(1);
    // It is above the FROM block, which starts lower down.
    expect(phone.y).toBeLessThan(items.find((t) => t.text === "FROM")!.y);
  });

  it("keeps the phone number under the name when a logo replaces the header name", () => {
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const { layout } = build({ ...full(), logo: { dataUrl: png, width: 400, height: 200, format: "PNG" } });
    const rows = texts(layout.pages[0]).filter((t) => t.x === 16 && t.y > 40).map((t) => t.text);
    const at = rows.indexOf("Aanya Mehra Studio");
    expect(rows[at + 1]).toBe("+91 98000 00001");
    expect(rows.filter((t) => t === "+91 98000 00001")).toHaveLength(1);
  });

  it("shows a phone number even when there is no business name", () => {
    const { layout } = build({ ...full(), business: { ...full().business, name: "" } });
    const phone = texts(layout.pages[0]).find((t) => t.text === "+91 98000 00001")!;
    expect(phone.y).toBeLessThan(30);
  });

  it("flows a long invoice onto more pages, repeating the table heading", () => {
    const rows: [string, string, string, string][] = Array.from({ length: 70 }, (_, i) => [`Service number ${i + 1} with a description`, "1", "1000", "18"]);
    const { layout, calc } = build({ ...full(), items: draftWith(rows).items });
    const n = layout.pages.length;
    expect(n).toBeGreaterThanOrEqual(3);
    // Every page that carries items has the heading; a final page of only totals need not.
    const headings = layout.pages.map((page) => allText([page]).filter((t) => t === "DESCRIPTION").length);
    expect(headings.every((count) => count <= 1)).toBe(true);
    expect(headings.filter(Boolean).length).toBeGreaterThanOrEqual(n - 1);
    layout.pages.forEach((page, i) => expect(allText([page])).toContain(`Page ${i + 1} of ${n}`));
    // Totals appear once, together, and after every item.
    const everything = allText(layout.pages);
    expect(everything.filter((t) => t === "Total")).toHaveLength(1);
    expect(everything.filter((t) => t.startsWith("Service number"))).toHaveLength(70);
    expect(everything).toContain(formatInvoiceMoney(calc.total, "INR"));
    expect(allText([layout.pages[n - 1]])).toContain("Total");
  });

  it("keeps everything inside the margins, even for awkward text", () => {
    const long = "A".repeat(160);
    const draft = full();
    draft.items = draftWith([[`${long} and a very long unbroken description ${"word ".repeat(80)}`, "1", "100"]]).items;
    draft.client.address = "x".repeat(200);
    draft.notes = "line\n\n".repeat(40) + "z".repeat(300);
    const { layout } = build(draft);
    expect(layout.pages.length).toBeGreaterThan(1);
    for (const page of layout.pages) {
      for (const t of texts(page)) {
        const w = engine.measurer.width(t.text, t.weight, t.size);
        const [left, right] = t.align === "left" ? [t.x, t.x + w] : t.align === "right" ? [t.x - w, t.x] : [t.x - w / 2, t.x + w / 2];
        expect(left).toBeGreaterThanOrEqual(15.9);
        expect(right).toBeLessThanOrEqual(PAGE_W - 15.9);
        expect(t.y).toBeLessThan(PAGE_H - 8);
      }
    }
  });

  it("never lets text overlap the row below it", () => {
    const { layout } = build(full());
    const lines = texts(layout.pages[0]).map((t) => Math.round(t.y * 10));
    // Two different pieces of text on one baseline must be side by side, not stacked.
    const byBaseline = new Map<number, number[]>();
    for (const t of texts(layout.pages[0])) byBaseline.set(Math.round(t.y * 10), [...(byBaseline.get(Math.round(t.y * 10)) ?? []), t.x]);
    expect(lines.length).toBeGreaterThan(10);
    for (const xs of byBaseline.values()) expect(new Set(xs).size).toBe(xs.length);
  });

  it("replaces characters the font cannot print", () => {
    expect(cleanLine("Café ₹500 – “quoted”")).toBe("Café ₹500 – “quoted”");
    expect(cleanLine("रोहन 😀")).toBe("???? ?");
    expect(engine.measurer.width("₹", "regular", 10)).toBeGreaterThan(1.5);
  });

  it("wraps text on word boundaries and keeps blank lines", () => {
    const m = engine.measurer;
    const lines = wrapText("one two three four five six seven eight nine ten", 30, "regular", 9, m);
    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join(" ")).toBe("one two three four five six seven eight nine ten");
    expect(wrapText("a\n\nb", 100, "regular", 9, m)).toEqual(["a", "", "b"]);
  });

  it("produces a real PDF with the same pages, small enough to email", () => {
    const rows: [string, string, string][] = Array.from({ length: 70 }, (_, i) => [`Service ${i + 1}`, "1", "1000"]);
    const { layout } = build({ ...full(), items: draftWith(rows).items });
    const doc = engine.render(layout, "Invoice INV-014");
    const bytes = new Uint8Array(doc.output("arraybuffer"));
    expect(new TextDecoder().decode(bytes.slice(0, 5))).toBe("%PDF-");
    expect(doc.getNumberOfPages()).toBe(layout.pages.length);
    expect(bytes.length).toBeLessThan(200_000);
  });

  it("draws a logo when one is supplied", () => {
    const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
    const draft = { ...full(), logo: { dataUrl: png, width: 400, height: 200, format: "PNG" as const } };
    const { layout } = build(draft);
    const image = layout.pages[0].find((p) => p.kind === "image");
    expect(image).toMatchObject({ x: 16, w: 40, h: 20 });
    expect(() => engine.render(layout, "x")).not.toThrow();
  });
});

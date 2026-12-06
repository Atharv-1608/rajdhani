/**
 * Lays an invoice out on A4 pages and returns drawing instructions in
 * millimetres. The on-screen preview and the PDF both draw from this one
 * result, so they cannot disagree about where anything goes or where a page
 * breaks.
 *
 * Text is measured with the same font the PDF embeds, and is wrapped here, so
 * every line the preview shows is a line the PDF prints.
 */
import { formatDate } from "@/lib/dates";
import { formatInvoiceMoney, formatQuantity } from "@/lib/invoice/currency";
import { formatPercent, normalisePan, type InvoiceCalc } from "@/lib/invoice/calc";
import { cleanBlock, cleanLine, fitText, wrapText, type TextMeasurer } from "@/lib/invoice/text";
import type { InvoiceDraft } from "@/lib/invoice/types";

export const PAGE_W = 210;
export const PAGE_H = 297;
const M = 16;
const RIGHT = PAGE_W - M;
const CONTENT_W = PAGE_W - M * 2;
/** Content stops here, which leaves room for the page number. */
const LIMIT = PAGE_H - 20;

const MM_PER_PT = 25.4 / 72;
/** How far the baseline sits below the top of a line of text, as a share of the font size. */
export const ASCENT = 0.96875;

const INK = "#171717";
const MUTED = "#6b6b6b";
const LINE = "#e3e3e0";
const WASH = "#f6f6f4";
const ACCENT = "#9a5b1f";

export type Weight = "regular" | "semibold";

export type Primitive =
  | { kind: "text"; x: number; y: number; text: string; size: number; weight: Weight; align: "left" | "right" | "center"; color: string }
  | { kind: "line"; x1: number; y1: number; x2: number; y2: number; width: number; color: string }
  | { kind: "rect"; x: number; y: number; w: number; h: number; fill: string }
  | { kind: "image"; x: number; y: number; w: number; h: number; src: string; format: "PNG" | "JPEG" };

export interface InvoiceLayout {
  pages: Primitive[][];
}

const lineHeight = (sizePt: number) => sizePt * MM_PER_PT * 1.4;
const baseline = (top: number, sizePt: number) => top + ASCENT * sizePt * MM_PER_PT;

export function layoutInvoice(draft: InvoiceDraft, calc: InvoiceCalc, measurer: TextMeasurer): InvoiceLayout {
  const money = (paise: number) => formatInvoiceMoney(paise, draft.details.currency);
  const pages: Primitive[][] = [[]];
  let y = M;

  const add = (primitive: Primitive) => pages[pages.length - 1].push(primitive);
  const text = (
    value: string, x: number, top: number, size: number,
    options: { weight?: Weight; align?: "left" | "right" | "center"; color?: string } = {},
  ) =>
    add({
      kind: "text", x, y: baseline(top, size), text: value, size,
      weight: options.weight ?? "regular", align: options.align ?? "left", color: options.color ?? INK,
    });
  const rule = (at: number, color = LINE, width = 0.25, x1 = M, x2 = RIGHT) =>
    add({ kind: "line", x1, y1: at, x2, y2: at, width, color });
  const wrap = (value: string, width: number, size: number, weight: Weight = "regular") =>
    wrapText(value, width, weight, size, measurer);

  const number = cleanLine(draft.details.number);

  // ---- Page header -------------------------------------------------------
  const business = {
    name: cleanLine(draft.business.name),
    address: cleanBlock(draft.business.address),
    email: cleanLine(draft.business.email),
    phone: cleanLine(draft.business.phone),
    gstin: cleanLine(draft.business.gstin),
  };

  let headerHeight = 0;
  if (draft.logo) {
    const maxW = 52;
    const maxH = 20;
    const scale = Math.min(maxW / draft.logo.width, maxH / draft.logo.height);
    const w = draft.logo.width * scale;
    const h = draft.logo.height * scale;
    add({ kind: "image", x: M, y, w, h, src: draft.logo.dataUrl, format: draft.logo.format });
    headerHeight = h;
  } else {
    // No logo: the business name stands at the top, with the phone number just beneath it.
    let at = y;
    for (const line of business.name ? wrap(business.name, 100, 15, "semibold") : []) {
      text(line, M, at, 15, { weight: "semibold" });
      at += lineHeight(15);
    }
    if (business.phone) {
      text(business.phone, M, at, 9.5);
      at += lineHeight(9.5);
    }
    headerHeight = at - y;
  }

  text("INVOICE", RIGHT, y, 22, { weight: "semibold", align: "right", color: ACCENT });
  let rightHeight = lineHeight(22);
  if (number) {
    text(`# ${number}`, RIGHT, y + rightHeight, 10, { align: "right", color: MUTED });
    rightHeight += lineHeight(10);
  }
  y += Math.max(headerHeight, rightHeight) + 6;
  rule(y);
  y += 7;

  // ---- From and Bill to -------------------------------------------------------
  const COLUMN_W = 84;
  const RIGHT_COLUMN_X = 110;
  type Row = { text: string; weight?: Weight; color?: string };

  const fromRows: Row[] = [];
  // With a logo the header holds the logo, so the name and the phone number just beneath it start this block.
  // Without one they are already at the top of the page.
  if (draft.logo) {
    if (business.name) for (const line of wrap(business.name, COLUMN_W, 10, "semibold")) fromRows.push({ text: line, weight: "semibold" });
    if (business.phone) fromRows.push({ text: business.phone });
  }
  if (business.address) for (const line of wrap(business.address, COLUMN_W, 9)) fromRows.push({ text: line });
  if (business.email) fromRows.push({ text: business.email });
  if (business.gstin) fromRows.push({ text: `GSTIN: ${business.gstin}` });

  const clientName = cleanLine(draft.client.name);
  const clientAddress = cleanBlock(draft.client.address);
  const clientEmail = cleanLine(draft.client.email);
  const clientPhone = cleanLine(draft.client.phone);
  const clientGstin = cleanLine(draft.client.gstin);
  const toRows: Row[] = [];
  if (clientName) for (const line of wrap(clientName, COLUMN_W, 10, "semibold")) toRows.push({ text: line, weight: "semibold" });
  if (clientAddress) for (const line of wrap(clientAddress, COLUMN_W, 9)) toRows.push({ text: line });
  if (clientEmail) toRows.push({ text: clientEmail });
  if (clientPhone) toRows.push({ text: clientPhone });
  if (clientGstin) toRows.push({ text: `GSTIN: ${clientGstin}` });

  const drawBlock = (label: string, rows: Row[], x: number) => {
    if (rows.length === 0) return 0;
    text(label, x, y, 7.5, { weight: "semibold", color: MUTED });
    let top = y + lineHeight(7.5) + 1.2;
    for (const row of rows) {
      const size = row.weight === "semibold" ? 10 : 9;
      text(row.text, x, top, size, { weight: row.weight, color: row.color ?? INK });
      top += lineHeight(size);
    }
    return top - y;
  };
  const blockHeight = Math.max(drawBlock("FROM", fromRows, M), drawBlock("BILL TO", toRows, RIGHT_COLUMN_X));
  if (blockHeight) y += blockHeight + 6;

  // ---- Dates and reference --------------------------------------------------
  const meta: [string, string][] = [];
  if (draft.details.date) meta.push(["Invoice date", formatDate(draft.details.date)]);
  if (draft.details.dueDate) meta.push(["Due date", formatDate(draft.details.dueDate)]);
  const supply = cleanLine(draft.details.placeOfSupply);
  if (supply) meta.push(["Place of supply", supply]);
  const reference = cleanLine(draft.client.reference);
  if (reference) meta.push(["Reference", reference]);
  if (meta.length) {
    const height = 15;
    add({ kind: "rect", x: M, y, w: CONTENT_W, h: height, fill: WASH });
    const cell = (CONTENT_W - 10) / meta.length;
    meta.forEach(([label, value], i) => {
      const x = M + 5 + i * cell;
      text(label, x, y + 3, 7.5, { color: MUTED });
      text(fitText(value, cell - 4, "regular", 9.5, measurer), x, y + 8.2, 9.5);
    });
    y += height + 8;
  }

  // ---- Items table -----------------------------------------------------------
  const GAP = 3;
  const amountW = 30;
  const taxW = calc.hasTax ? 14 : 0;
  const rateW = 28;
  const qtyW = 14;
  const amountRight = RIGHT;
  const taxRight = amountRight - amountW - GAP;
  const rateRight = calc.hasTax ? taxRight - taxW - GAP : amountRight - amountW - GAP;
  const qtyRight = rateRight - rateW - GAP;
  const descW = qtyRight - qtyW - GAP - M;

  const continuation = () => {
    pages.push([]);
    text(`Invoice${number ? ` ${number}` : ""} (continued)`, M, M, 9, { color: MUTED });
    y = M + 10;
  };
  const tableHeader = () => {
    const head = { weight: "semibold" as const, color: MUTED };
    text("DESCRIPTION", M, y, 7.5, head);
    text("QTY", qtyRight, y, 7.5, { ...head, align: "right" });
    text("RATE", rateRight, y, 7.5, { ...head, align: "right" });
    if (calc.hasTax) text("TAX", taxRight, y, 7.5, { ...head, align: "right" });
    text("AMOUNT", amountRight, y, 7.5, { ...head, align: "right" });
    y += lineHeight(7.5) + 1.6;
    rule(y, INK, 0.3);
    y += 0.3;
  };
  tableHeader();

  const PAD_TOP = 3;
  const PAD_BOTTOM = 2.8;
  for (const item of calc.items) {
    const lines = wrap(cleanBlock(item.description) || "No description", descW, 9.5);
    const height = PAD_TOP + lines.length * lineHeight(9.5) + PAD_BOTTOM;
    if (y + height > LIMIT) {
      continuation();
      tableHeader();
    }
    lines.forEach((line, i) => text(line, M, y + PAD_TOP + i * lineHeight(9.5), 9.5, { color: item.description ? INK : MUTED }));
    const first = y + PAD_TOP;
    text(formatQuantity(item.quantity), qtyRight, first, 9.5, { align: "right" });
    text(money(item.rate), rateRight, first, 9.5, { align: "right" });
    if (calc.hasTax) text(item.taxRate ? `${formatPercent(item.taxRate)}%` : "", taxRight, first, 9.5, { align: "right" });
    text(money(item.amount), amountRight, first, 9.5, { align: "right", weight: "semibold" });
    y += height;
    rule(y);
  }
  y += 7;

  // ---- Payment details (left) and totals (right) ----------------------------
  const payment = [
    ["Bank", cleanLine(draft.payment.bankName)],
    ["Account no.", cleanLine(draft.payment.accountNumber)],
    ["IFSC", cleanLine(draft.payment.ifsc)],
    ["UPI ID", cleanLine(draft.payment.upi)],
    ["PAN", cleanLine(normalisePan(draft.payment.pan))],
  ].filter(([, value]) => value);
  const PAYMENT_LABEL_W = 24;
  const paymentRows = payment.flatMap(([label, value]) =>
    wrap(value, COLUMN_W - PAYMENT_LABEL_W, 9).map((line, i) => ({ label: i === 0 ? label : "", line })),
  );
  const paymentHeight = paymentRows.length ? lineHeight(7.5) + 1.2 + paymentRows.length * lineHeight(9) : 0;

  const TOTALS_X = 112;
  type TotalRow = { label: string; value: string };
  const totalRows: TotalRow[] = [{ label: "Subtotal", value: money(calc.subtotal) }];
  if (calc.discount > 0) {
    const label = draft.discountType === "percent" ? `Discount (${draft.discount.trim().replace(/%/g, "")}%)` : "Discount";
    totalRows.push({ label: cleanLine(label), value: `-${money(calc.discount)}` });
  }
  for (const { rate, amount } of calc.taxByRate) totalRows.push({ label: `Tax (${formatPercent(rate)}%)`, value: money(amount) });
  if (calc.charges > 0) totalRows.push({ label: cleanLine(draft.chargesLabel) || "Additional charges", value: money(calc.charges) });
  const ROW_H = 6.6;
  const TOTAL_H = 11;
  const totalsHeight = totalRows.length * ROW_H + 2 + TOTAL_H;

  if (y + Math.max(paymentHeight, totalsHeight) > LIMIT) continuation();

  const top = y;
  if (paymentRows.length) {
    text("PAYMENT DETAILS", M, top, 7.5, { weight: "semibold", color: MUTED });
    let at = top + lineHeight(7.5) + 1.2;
    for (const row of paymentRows) {
      if (row.label) text(row.label, M, at, 9, { color: MUTED });
      text(row.line, M + PAYMENT_LABEL_W, at, 9);
      at += lineHeight(9);
    }
  }
  let at = top;
  for (const row of totalRows) {
    text(row.label, TOTALS_X, at + 1.4, 9.5, { color: MUTED });
    text(row.value, RIGHT, at + 1.4, 9.5, { align: "right" });
    at += ROW_H;
  }
  at += 2;
  rule(at, INK, 0.3, TOTALS_X, RIGHT);
  text("Total", TOTALS_X, at + 3.6, 10.5, { weight: "semibold" });
  text(money(calc.total), RIGHT, at + 3.0, 13, { weight: "semibold", align: "right" });
  y = top + Math.max(paymentHeight, totalsHeight) + 9;

  // ---- Free text: instructions, notes, terms -------------------------------------
  const sections: [string, string][] = [
    ["PAYMENT INSTRUCTIONS", cleanBlock(draft.paymentInstructions).trim()],
    ["NOTES", cleanBlock(draft.notes).trim()],
    ["TERMS AND CONDITIONS", cleanBlock(draft.terms).trim()],
  ];
  for (const [label, body] of sections) {
    if (!body) continue;
    const lines = wrap(body, CONTENT_W, 9);
    const step = lineHeight(9);
    // Keep the heading with at least two lines of its text.
    if (y + lineHeight(7.5) + 1.2 + Math.min(lines.length, 2) * step > LIMIT) continuation();
    text(label, M, y, 7.5, { weight: "semibold", color: MUTED });
    y += lineHeight(7.5) + 1.2;
    for (const line of lines) {
      if (y + step > LIMIT) continuation();
      text(line, M, y, 9);
      y += step;
    }
    y += 5;
  }

  // ---- Page numbers ------------------------------------------------------------
  if (pages.length > 1) {
    pages.forEach((page, i) => {
      page.push({
        kind: "text", x: PAGE_W / 2, y: PAGE_H - 9, text: `Page ${i + 1} of ${pages.length}`,
        size: 8, weight: "regular", align: "center", color: MUTED,
      });
    });
  }

  return { pages };
}

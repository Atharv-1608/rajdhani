/**
 * PDF output, drawn from the same layout the preview uses. Everything happens
 * in the browser: the font is fetched from this site's own files, the PDF is
 * built in memory and handed straight to the browser as a download.
 */
import type { jsPDF } from "jspdf";
import { PAGE_H, PAGE_W, type InvoiceLayout, type Primitive, type Weight } from "@/lib/invoice/layout";
import type { TextMeasurer } from "@/lib/invoice/text";

type JsPdfConstructor = typeof jsPDF;

export const FONT_FAMILY = "InvoiceSans";
const FONT_FILES = {
  regular: "/fonts/invoice-sans-regular.ttf",
  semibold: "/fonts/invoice-sans-semibold.ttf",
} as const;

export interface FontData {
  regular: ArrayBuffer;
  semibold: ArrayBuffer;
}

export interface InvoiceEngine {
  measurer: TextMeasurer;
  /** Builds the PDF for a layout. */
  render(layout: InvoiceLayout, title: string): jsPDF;
}

/** PDF fonts have only "normal" and "bold" slots; the semibold file goes in the bold one. */
const style = (weight: Weight) => (weight === "semibold" ? "bold" : "normal");

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  }
  return btoa(binary);
}

const rgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

export function createEngine(JsPDF: JsPdfConstructor, fonts: FontData): InvoiceEngine {
  const regular = toBase64(fonts.regular);
  const semibold = toBase64(fonts.semibold);

  const newDocument = () => {
    const doc = new JsPDF({ unit: "mm", format: "a4", orientation: "portrait", compress: true });
    doc.addFileToVFS("invoice-sans-regular.ttf", regular);
    doc.addFileToVFS("invoice-sans-semibold.ttf", semibold);
    doc.addFont("invoice-sans-regular.ttf", FONT_FAMILY, "normal");
    doc.addFont("invoice-sans-semibold.ttf", FONT_FAMILY, "bold");
    return doc;
  };

  const measuring = newDocument();
  const cache = new Map<string, number>();
  const measurer: TextMeasurer = {
    width(text, weight, size) {
      const key = `${weight}|${size}|${text}`;
      let width = cache.get(key);
      if (width === undefined) {
        measuring.setFont(FONT_FAMILY, style(weight));
        measuring.setFontSize(size);
        width = measuring.getTextWidth(text);
        cache.set(key, width);
      }
      return width;
    },
  };

  const draw = (doc: jsPDF, p: Primitive) => {
    switch (p.kind) {
      case "text":
        doc.setFont(FONT_FAMILY, style(p.weight));
        doc.setFontSize(p.size);
        doc.setTextColor(...rgb(p.color));
        doc.text(p.text, p.x, p.y, { align: p.align });
        break;
      case "line":
        doc.setDrawColor(...rgb(p.color));
        doc.setLineWidth(p.width);
        doc.line(p.x1, p.y1, p.x2, p.y2);
        break;
      case "rect":
        doc.setFillColor(...rgb(p.fill));
        doc.rect(p.x, p.y, p.w, p.h, "F");
        break;
      case "image":
        doc.addImage(p.src, p.format, p.x, p.y, p.w, p.h);
        break;
    }
  };

  return {
    measurer,
    render(layout, title) {
      const doc = newDocument();
      doc.setProperties({ title, creator: "Rajdhani" });
      layout.pages.forEach((page, i) => {
        if (i > 0) doc.addPage("a4", "portrait");
        for (const primitive of page) draw(doc, primitive);
      });
      return doc;
    },
  };
}

/** The file name offered for the download, such as Invoice-INV-001.pdf. */
export function invoiceFileName(number: string): string {
  const safe = number.replace(/[^A-Za-z0-9._-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  return `Invoice-${safe || "draft"}.pdf`;
}

let loading: Promise<InvoiceEngine> | undefined;

/**
 * Loads jsPDF and the invoice font, and makes the same font available to the
 * page so the preview is set in the very type the PDF uses. Done once, on
 * demand, only on the invoice page.
 */
export function loadEngine(): Promise<InvoiceEngine> {
  loading ??= (async () => {
    const [{ jsPDF: JsPDF }, regular, semibold] = await Promise.all([
      import("jspdf"),
      fetch(FONT_FILES.regular).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("Font missing")))),
      fetch(FONT_FILES.semibold).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error("Font missing")))),
    ]);
    for (const [data, weight] of [[regular, "400"], [semibold, "600"]] as const) {
      const face = new FontFace(FONT_FAMILY, data.slice(0), { weight });
      document.fonts.add(await face.load());
    }
    return createEngine(JsPDF, { regular, semibold });
  })().catch((error) => {
    loading = undefined; // allow a retry
    throw error;
  });
  return loading;
}

export { PAGE_H, PAGE_W };

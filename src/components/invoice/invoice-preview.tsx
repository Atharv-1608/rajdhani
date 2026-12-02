"use client";

import { useEffect, useRef, useState } from "react";
import { ASCENT, PAGE_H, PAGE_W, type InvoiceLayout, type Primitive } from "@/lib/invoice/layout";
import { FONT_FAMILY } from "@/lib/invoice/pdf";

const PX_PER_MM = 96 / 25.4;
const MM_PER_PT = 25.4 / 72;
const GAP = 16;

function Draw({ p }: { p: Primitive }) {
  switch (p.kind) {
    case "text":
      return (
        <div
          style={{
            position: "absolute",
            top: `${p.y - ASCENT * p.size * MM_PER_PT}mm`,
            ...(p.align === "right"
              ? { right: `${PAGE_W - p.x}mm` }
              : p.align === "center"
                ? { left: `${p.x}mm`, transform: "translateX(-50%)" }
                : { left: `${p.x}mm` }),
            fontFamily: `${FONT_FAMILY}, sans-serif`,
            fontSize: `${p.size}pt`,
            // Ascent plus descent of the font, so the baseline lands exactly where the PDF puts it.
            lineHeight: 1.21,
            fontWeight: p.weight === "semibold" ? 600 : 400,
            color: p.color,
            whiteSpace: "pre",
            fontKerning: "none",
            fontVariantLigatures: "none",
            letterSpacing: 0,
            textRendering: "geometricPrecision",
          }}
        >
          {p.text}
        </div>
      );
    case "line":
      return (
        <div
          style={{
            position: "absolute",
            left: `${p.x1}mm`,
            top: `${p.y1 - p.width / 2}mm`,
            width: `${p.x2 - p.x1}mm`,
            height: `${p.width}mm`,
            background: p.color,
          }}
        />
      );
    case "rect":
      return (
        <div style={{ position: "absolute", left: `${p.x}mm`, top: `${p.y}mm`, width: `${p.w}mm`, height: `${p.h}mm`, background: p.fill }} />
      );
    case "image":
      // eslint-disable-next-line @next/next/no-img-element
      return <img alt="" src={p.src} style={{ position: "absolute", left: `${p.x}mm`, top: `${p.y}mm`, width: `${p.w}mm`, height: `${p.h}mm` }} />;
  }
}

/** The invoice as printed: A4 pages, scaled to fit the space available. */
export function InvoicePreview({ layout, actualSize = false }: { layout: InvoiceLayout; actualSize?: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = box.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  const full = PAGE_W * PX_PER_MM;
  // Actual size shows the page at 100%, for reading small print on a phone.
  const shown = actualSize ? full : width;
  const scale = shown / full;

  return (
    <div ref={box} className="w-full" data-testid="invoice-preview">
      {shown > 0 &&
        layout.pages.map((page, index) => (
          <div
            key={index}
            data-page={index + 1}
            className="overflow-hidden rounded-sm border border-line bg-white"
            style={{ width: shown, height: PAGE_H * PX_PER_MM * scale, marginTop: index ? GAP : 0 }}
          >
            <div
              style={{
                position: "relative",
                width: `${PAGE_W}mm`,
                height: `${PAGE_H}mm`,
                transform: `scale(${scale})`,
                transformOrigin: "top left",
              }}
            >
              {page.map((primitive, i) => (
                <Draw key={i} p={primitive} />
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}

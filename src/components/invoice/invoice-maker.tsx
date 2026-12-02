"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { InvoiceForm } from "@/components/invoice/invoice-form";
import { InvoicePreview } from "@/components/invoice/invoice-preview";
import { buttonClasses } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";
import { calculateInvoice, isFilledItem } from "@/lib/invoice/calc";
import { newInvoice } from "@/lib/invoice/defaults";
import { layoutInvoice } from "@/lib/invoice/layout";
import { invoiceFileName, loadEngine, type InvoiceEngine } from "@/lib/invoice/pdf";
import type { InvoiceDraft } from "@/lib/invoice/types";

type Tab = "edit" | "preview";

/**
 * Everything here stays in this browser tab: no requests are made with the
 * invoice's contents, and nothing is written to storage. Refreshing starts over.
 */
export function InvoiceMaker({ today }: { today: string }) {
  const [draft, setDraft] = useState(() => newInvoice(today));
  const [dirty, setDirty] = useState(false);
  const [tab, setTab] = useState<Tab>("edit");
  const [engine, setEngine] = useState<InvoiceEngine | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [actualSize, setActualSize] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let cancelled = false;
    loadEngine()
      .then((loaded) => !cancelled && setEngine(loaded))
      .catch(() => !cancelled && setLoadFailed(true));
    return () => {
      cancelled = true;
    };
  }, []);

  // Typing stays instant; the preview catches up a moment later when the page is busy.
  const calc = useMemo(() => calculateInvoice(draft), [draft]);
  const previewDraft = useDeferredValue(draft);
  const layout = useMemo(
    () => (engine ? layoutInvoice(previewDraft, calculateInvoice(previewDraft), engine.measurer) : null),
    [engine, previewDraft],
  );

  const update = (change: (d: InvoiceDraft) => InvoiceDraft) => {
    setDraft(change);
    setDirty(true);
    setDownloadError("");
  };

  // Leaving or refreshing loses the invoice, so ask first once there is something to lose.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (confirmingReset && !element.open) element.showModal();
    if (!confirmingReset && element.open) element.close();
  }, [confirmingReset]);

  const problems = Object.keys(calc.errors).length;
  const hasItems = draft.items.some(isFilledItem);
  const canDownload = Boolean(engine) && problems === 0 && hasItems && !downloading;

  function reset() {
    setDraft(newInvoice(today));
    setDirty(false);
    setDownloadError("");
    setTab("edit");
    setConfirmingReset(false);
  }

  function download() {
    if (!engine) return;
    setDownloading(true);
    setDownloadError("");
    try {
      // Built from the draft as it is right now, so the file always matches the latest edit.
      const fresh = layoutInvoice(draft, calculateInvoice(draft), engine.measurer);
      const name = invoiceFileName(draft.details.number);
      engine.render(fresh, name.replace(/\.pdf$/, "").replace("-", " ")).save(name);
    } catch {
      setDownloadError("The PDF could not be created. Check the details and try again.");
    } finally {
      setDownloading(false);
    }
  }

  const hint = !hasItems
    ? "Add at least one item with a description or rate to download."
    : problems
      ? "Fix the highlighted fields to download."
      : "";

  const actions = (
    <>
      <button
        type="button"
        className={buttonClasses("outline")}
        onClick={() => (dirty ? setConfirmingReset(true) : reset())}
      >
        New invoice
      </button>
      <button type="button" className={buttonClasses("primary")} disabled={!canDownload} onClick={download}>
        {downloading ? "Preparing…" : "Download PDF"}
      </button>
    </>
  );

  return (
    <div>
      <PageHeader
        title="Invoice maker"
        subtitle="Fill in the details, check the preview, then download the PDF. Nothing is saved or sent anywhere."
        actions={actions}
      />

      {(hint || downloadError) && (
        <p role={downloadError ? "alert" : "status"} className={`-mt-4 mb-6 text-sm ${downloadError ? "font-medium text-danger" : "text-ink-3"}`}>
          {downloadError || hint}
        </p>
      )}

      {/* On narrow screens the two halves share one space, with a switch between them. */}
      <div role="tablist" aria-label="Invoice view" className="mb-5 flex gap-2 lg:hidden">
        {(["edit", "preview"] as const).map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            id={`tab-${value}`}
            aria-selected={tab === value}
            aria-controls={`panel-${value}`}
            onClick={() => setTab(value)}
            className={`min-h-11 flex-1 rounded-full border text-[15px] transition-colors ${
              tab === value ? "border-ink bg-ink font-medium text-white" : "border-line-strong bg-surface text-ink-2"
            }`}
          >
            {value === "edit" ? "Edit" : "Preview"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] lg:gap-10">
        <div id="panel-edit" role="tabpanel" aria-labelledby="tab-edit" className={`min-w-0 ${tab === "edit" ? "" : "max-lg:hidden"}`}>
          <InvoiceForm draft={draft} calc={calc} update={update} />
        </div>
        <div
          id="panel-preview"
          role="tabpanel"
          aria-labelledby="tab-preview"
          className={`min-w-0 ${tab === "preview" ? "" : "max-lg:hidden"} lg:sticky lg:top-24 lg:max-h-[calc(100dvh-7.5rem)] lg:overflow-y-auto`}
        >
          {layout ? (
            <>
              <div className="mb-3 flex justify-end lg:hidden">
                <button
                  type="button"
                  aria-pressed={actualSize}
                  onClick={() => setActualSize((value) => !value)}
                  className={buttonClasses("outline", "sm")}
                >
                  {actualSize ? "Fit to screen" : "Actual size"}
                </button>
              </div>
              <div className={actualSize ? "max-lg:overflow-x-auto" : ""}>
                <InvoicePreview layout={layout} actualSize={actualSize} />
              </div>
            </>
          ) : loadFailed ? (
            <p role="alert" className="rounded-lg bg-danger-soft px-4 py-3 text-sm font-medium text-danger">
              The preview could not be loaded. Check your connection and refresh the page.
            </p>
          ) : (
            <div className="aspect-[210/297] w-full animate-pulse rounded-sm bg-wash" role="status" aria-label="Preparing the preview" />
          )}
        </div>
      </div>

      <dialog
        ref={dialog}
        aria-labelledby="reset-title"
        onClose={() => setConfirmingReset(false)}
        className="w-[min(92vw,26rem)] rounded-xl border border-line bg-surface p-6 text-left text-ink shadow-overlay"
      >
        <h2 id="reset-title" className="text-xl font-medium tracking-[-0.025em]">Start a new invoice?</h2>
        <p className="mt-2 text-[15px] text-ink-2">
          This clears everything you have entered. Invoices are not saved, so it cannot be undone.
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" autoFocus className={buttonClasses("outline")} onClick={() => setConfirmingReset(false)}>
            Keep editing
          </button>
          <button type="button" className={buttonClasses("danger")} onClick={reset}>
            Clear and start over
          </button>
        </div>
      </dialog>
    </div>
  );
}

"use client";

import { useRef, useState } from "react";
import { buttonClasses } from "@/components/ui/button";
import type { Logo } from "@/lib/invoice/types";

const MAX_BYTES = 5 * 1024 * 1024;
const MAX_SIDE = 700;
const TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

/** Reads a chosen image and shrinks it, entirely in the browser. */
async function readLogo(file: File): Promise<Logo> {
  const url = URL.createObjectURL(file);
  try {
    const image = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error("unreadable"));
      img.src = url;
    });
    const scale = Math.min(1, MAX_SIDE / Math.max(image.naturalWidth, image.naturalHeight));
    const width = Math.max(1, Math.round(image.naturalWidth * scale));
    const height = Math.max(1, Math.round(image.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("unreadable");
    const jpeg = file.type === "image/jpeg";
    if (jpeg) {
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, width, height);
    }
    context.drawImage(image, 0, 0, width, height);
    return {
      dataUrl: canvas.toDataURL(jpeg ? "image/jpeg" : "image/png", 0.92),
      width,
      height,
      format: jpeg ? "JPEG" : "PNG",
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function LogoUpload({ logo, onChange }: { logo: Logo | null; onChange: (logo: Logo | null) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function choose(file: File | undefined) {
    if (!file) return;
    setError("");
    if (!TYPES.includes(file.type)) return setError("Choose a PNG, JPEG, WebP or GIF image.");
    if (file.size > MAX_BYTES) return setError("Choose an image under 5 MB.");
    setBusy(true);
    try {
      onChange(await readLogo(file));
    } catch {
      setError("That image could not be read. Try another file.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div className="sm:col-span-2">
      <p className="mb-1.5 text-sm font-medium text-ink-2">Logo (optional)</p>
      <div className="flex flex-wrap items-center gap-3">
        {logo && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={logo.dataUrl} alt="Your logo" className="h-14 max-w-40 rounded-lg border border-line object-contain p-1" />
        )}
        <input
          ref={input}
          id="logo-file"
          type="file"
          accept={TYPES.join(",")}
          className="sr-only"
          onChange={(e) => choose(e.target.files?.[0])}
        />
        <label htmlFor="logo-file" className={`${buttonClasses("outline", "sm")} cursor-pointer has-focus-visible:outline-2`}>
          {busy ? "Reading…" : logo ? "Change logo" : "Choose image"}
        </label>
        {logo && (
          <button type="button" className={buttonClasses("ghost", "sm")} onClick={() => onChange(null)}>
            Remove
          </button>
        )}
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-sm font-medium text-danger">{error}</p>
      ) : (
        <p className="mt-1.5 text-sm text-ink-3">Stays in this browser tab. It is never uploaded.</p>
      )}
    </div>
  );
}

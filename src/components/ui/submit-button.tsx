"use client";

import type { ComponentProps } from "react";
import { useFormStatus } from "react-dom";

/** Disables itself and says so while its form is being sent. */
export function SubmitButton({
  children,
  pendingLabel = "Saving…",
  disabled,
  ...props
}: ComponentProps<"button"> & { pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending || disabled} {...props}>
      {pending ? pendingLabel : children}
    </button>
  );
}

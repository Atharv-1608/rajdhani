"use client";

import { useEffect, useState } from "react";

const MESSAGES: Record<string, string> = {
  created: "Booking added.",
  saved: "Changes saved.",
  deleted: "Booking deleted.",
  password: "Your password has been changed.",
};

/** A one-off success banner, set by `?notice=` after a redirect. */
export function Notice({ code }: { code?: string }) {
  const [dismissed, setDismissed] = useState(false);
  const message = code ? MESSAGES[code] : undefined;

  useEffect(() => {
    if (!message) return;
    // Drop the parameter so a refresh does not repeat the message.
    const url = new URL(window.location.href);
    url.searchParams.delete("notice");
    window.history.replaceState(window.history.state, "", url);
  }, [message]);

  if (!message || dismissed) return null;
  return (
    <div
      role="status"
      className="mb-8 flex items-center justify-between gap-4 rounded-lg border border-line bg-success-soft py-1.5 pr-1.5 pl-4 text-sm font-medium text-success"
    >
      {message}
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="rounded-full px-3 py-2 hover:bg-surface"
      >
        Dismiss
      </button>
    </div>
  );
}

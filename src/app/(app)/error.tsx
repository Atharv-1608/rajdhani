"use client";

import { useEffect } from "react";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <EmptyState
      title="This page could not be loaded"
      action={
        <button type="button" onClick={() => retry()} className={buttonClasses()}>
          Try again
        </button>
      }
    >
      Check your connection and try once more.
    </EmptyState>
  );
}

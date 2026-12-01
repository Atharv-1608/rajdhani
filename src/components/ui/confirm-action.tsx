"use client";

import { useActionState, useEffect, useId, useRef, type ReactNode } from "react";
import { FormMessage } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import type { FormState } from "@/lib/form";

interface Props {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  fields: Record<string, string>;
  trigger: ReactNode;
  triggerClassName: string;
  triggerLabel?: string;
  title: string;
  children: ReactNode;
  confirmLabel: string;
  tone?: "danger" | "primary";
}

/** A button that asks before it runs a server action. */
export function ConfirmAction({
  action,
  fields,
  trigger,
  triggerClassName,
  triggerLabel,
  title,
  children,
  confirmLabel,
  tone = "danger",
}: Props) {
  const [state, formAction] = useActionState(action, {});
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    if (state.success) dialog.current?.close();
  }, [state]);

  return (
    <>
      <button
        type="button"
        className={triggerClassName}
        aria-label={triggerLabel}
        onClick={() => dialog.current?.showModal()}
      >
        {trigger}
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={titleId}
        className="w-[min(92vw,26rem)] rounded-xl border border-line bg-surface p-6 text-left text-ink shadow-overlay"
      >
        <h2 id={titleId} className="text-xl font-medium tracking-[-0.02em]">
          {title}
        </h2>
        <div className="mt-2 text-[15px] whitespace-normal text-ink-2">{children}</div>
        <FormMessage state={{ error: state.error }} className="mt-4" />
        <form action={formAction} className="mt-6 flex flex-wrap justify-end gap-2">
          {Object.entries(fields).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <button
            type="button"
            autoFocus
            className={buttonClasses("outline")}
            onClick={() => dialog.current?.close()}
          >
            Keep as it is
          </button>
          <SubmitButton className={buttonClasses(tone)} pendingLabel="Working…">
            {confirmLabel}
          </SubmitButton>
        </form>
      </dialog>
    </>
  );
}

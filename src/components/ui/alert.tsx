import type { FormState } from "@/lib/form";

/** Announces the outcome of a form. */
export function FormMessage({ state, className = "" }: { state: FormState; className?: string }) {
  if (!state.error && !state.success) return null;
  return (
    <p
      role={state.error ? "alert" : "status"}
      className={`rounded-lg px-4 py-3 text-sm font-medium ${
        state.error ? "bg-danger-soft text-danger" : "bg-success-soft text-success"
      } ${className}`}
    >
      {state.error ?? state.success}
    </p>
  );
}

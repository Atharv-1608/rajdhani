import type { ComponentProps, ReactNode } from "react";

export const inputClasses =
  "w-full min-h-11 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-base text-ink transition-colors placeholder:text-ink-3/70 hover:border-ink-3 focus:border-ink aria-invalid:border-danger";

interface FieldProps {
  name: string;
  label: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
}

function Shell({
  name,
  label,
  error,
  hint,
  className = "",
  children,
}: FieldProps & { children: ReactNode }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={name} className="mb-1.5 block text-sm font-medium text-ink-2">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${name}-error`} className="mt-1.5 text-sm font-medium text-danger">
          {error}
        </p>
      ) : (
        hint && <p className="mt-1.5 text-sm text-ink-3">{hint}</p>
      )}
    </div>
  );
}

const aria = (name: string, error?: string) => ({
  id: name,
  name,
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error ? `${name}-error` : undefined,
});

export function Field({
  name,
  label,
  error,
  hint,
  className,
  ...input
}: FieldProps & Omit<ComponentProps<"input">, "name" | "className">) {
  return (
    <Shell {...{ name, label, error, hint, className }}>
      <input {...input} {...aria(name, error)} className={inputClasses} />
    </Shell>
  );
}

export function TextArea({
  name,
  label,
  error,
  hint,
  className,
  ...input
}: FieldProps & Omit<ComponentProps<"textarea">, "name" | "className">) {
  return (
    <Shell {...{ name, label, error, hint, className }}>
      <textarea {...input} {...aria(name, error)} className={inputClasses} />
    </Shell>
  );
}

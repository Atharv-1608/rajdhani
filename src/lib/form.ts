import type { z } from "zod";

export interface FormState {
  /** A message about the whole form. */
  error?: string;
  success?: string;
  fieldErrors?: Record<string, string>;
  /** Echoed back so fields keep what was typed. Never includes passwords. */
  values?: Record<string, string>;
}

/** Reads the named fields as strings; missing ones become "". */
export function readForm<K extends string>(data: FormData, keys: readonly K[]): Record<K, string> {
  return Object.fromEntries(
    keys.map((key) => {
      const value = data.get(key);
      return [key, typeof value === "string" ? value : ""];
    }),
  ) as Record<K, string>;
}

/** The first message for each field. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) result[String(issue.path[0])] ??= issue.message;
  return result;
}

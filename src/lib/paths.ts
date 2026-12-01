/** Only ever redirect within this site: rejects `//host`, `https:` and the like. */
export function safePath(value: string | null | undefined, fallback = "/dashboard"): string {
  if (!value || !value.startsWith("/") || value.startsWith("//") || /[\\\s]/.test(value)) {
    return fallback;
  }
  return value;
}

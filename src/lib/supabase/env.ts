export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local",
    );
  }
  // These values reach the browser. A secret key here would bypass all security.
  if (key.startsWith("sb_secret_")) {
    throw new Error("Use the Supabase publishable key, never a secret key");
  }
  return { url, key };
}

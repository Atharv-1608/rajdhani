"use server";

import type { AuthError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { fieldErrors, readForm, type FormState } from "@/lib/form";
import { safePath } from "@/lib/paths";
import { createClient } from "@/lib/supabase/server";
import { emailSchema, loginSchema, resetSchema, signupSchema } from "@/lib/validations/auth";

/** Where email links should come back to. */
async function siteOrigin() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3000";
  const protocol = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${protocol}://${host}`;
}

function authMessage(error: AuthError): string {
  switch (error.code) {
    case "invalid_credentials":
      return "That email and password do not match.";
    case "email_not_confirmed":
      return "Confirm your email first. Check your inbox for the link.";
    case "over_email_send_rate_limit":
    case "over_request_rate_limit":
      return "Too many attempts. Wait a while, then try again.";
    case "email_address_not_authorized":
      return "Supabase is not allowed to email this address yet. The site owner needs to set up email sending.";
    case "weak_password":
      return "Choose a stronger password.";
    case "same_password":
      return "Choose a password you have not used before.";
    case "user_already_exists":
      return "An account with this email already exists. Log in instead.";
    case "signup_disabled":
      return "New sign-ups are turned off.";
    default:
      console.error("Auth error", error.code, error.message);
      return "That did not work. Check your connection and try again.";
  }
}

export async function login(_: FormState, formData: FormData): Promise<FormState> {
  const raw = readForm(formData, ["email", "password", "next"]);
  const values = { email: raw.email };
  const parsed = loginSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) return { error: authMessage(error), values };

  revalidatePath("/", "layout");
  redirect(safePath(raw.next));
}

export async function signup(_: FormState, formData: FormData): Promise<FormState> {
  const raw = readForm(formData, ["name", "email", "password", "confirmPassword"]);
  const values = { name: raw.name, email: raw.email };
  const parsed = signupSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values };

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      data: { full_name: parsed.data.name },
      emailRedirectTo: `${await siteOrigin()}/auth/callback?next=/dashboard`,
    },
  });
  if (error) return { error: authMessage(error), values };

  // No session means Supabase wants the email address confirmed first.
  if (!data.session) {
    return {
      success: `Check ${parsed.data.email} for a link to confirm your account, then log in.`,
    };
  }
  revalidatePath("/", "layout");
  redirect("/dashboard");
}

export async function requestPasswordReset(_: FormState, formData: FormData): Promise<FormState> {
  const raw = readForm(formData, ["email"]);
  const parsed = emailSchema.safeParse(raw);
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error), values: raw };

  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${await siteOrigin()}/auth/callback?next=/reset-password`,
  });
  if (error) return { error: authMessage(error), values: raw };

  // The same answer either way, so addresses cannot be probed.
  return { success: "If that address has an account, a reset link is on its way." };
}

export async function updatePassword(_: FormState, formData: FormData): Promise<FormState> {
  const parsed = resetSchema.safeParse(readForm(formData, ["password", "confirmPassword"]));
  if (!parsed.success) return { fieldErrors: fieldErrors(parsed.error) };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: authMessage(error) };

  revalidatePath("/", "layout");
  redirect("/dashboard?notice=password");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  revalidatePath("/", "layout");
  redirect("/");
}

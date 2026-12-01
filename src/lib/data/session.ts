import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string;
  name: string;
}

/** The verified signed-in user, or a redirect to the login page. */
export const requireUser = cache(async (): Promise<CurrentUser> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");

  const email = typeof claims.email === "string" ? claims.email : "";
  const name = claims.user_metadata?.full_name;
  return {
    id: claims.sub,
    email,
    name: typeof name === "string" && name.trim() ? name.trim() : email.split("@")[0] || "there",
  };
});

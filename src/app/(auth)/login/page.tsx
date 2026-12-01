import type { Metadata } from "next";
import { LoginForm } from "@/components/auth/auth-forms";
import { safePath } from "@/lib/paths";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next, error } = await searchParams;
  return (
    <LoginForm
      next={safePath(typeof next === "string" ? next : null)}
      linkError={error === "link"}
    />
  );
}

"use client";

import Link from "next/link";
import { useActionState, type ReactNode } from "react";
import { login, requestPasswordReset, signup, updatePassword } from "@/app/actions/auth";
import { FormMessage } from "@/components/ui/alert";
import { buttonClasses } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { SubmitButton } from "@/components/ui/submit-button";
import type { FormState } from "@/lib/form";

const linkClasses = "font-medium text-accent-strong underline-offset-4 hover:underline";

function Heading({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="mb-7">
      <h1 className="text-4xl font-medium tracking-[-0.045em]">{title}</h1>
      <p className="mt-2 text-ink-3">{children}</p>
    </header>
  );
}

function Submit({ children, pending }: { children: ReactNode; pending: string }) {
  return (
    <SubmitButton className={`${buttonClasses("primary", "lg")} w-full`} pendingLabel={pending}>
      {children}
    </SubmitButton>
  );
}

const emailField = (state: FormState) => (
  <Field
    name="email"
    label="Email"
    type="email"
    autoComplete="email"
    required
    defaultValue={state.values?.email}
    error={state.fieldErrors?.email}
  />
);

function NewPasswordFields({ state }: { state: FormState }) {
  return (
    <>
      <Field
        name="password"
        label="Password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        hint="At least 8 characters."
        error={state.fieldErrors?.password}
      />
      <Field
        name="confirmPassword"
        label="Confirm password"
        type="password"
        autoComplete="new-password"
        required
        error={state.fieldErrors?.confirmPassword}
      />
    </>
  );
}

export function LoginForm({ next, linkError }: { next: string; linkError: boolean }) {
  const [state, action] = useActionState(login, {
    error: linkError
      ? "That email link is invalid or has expired. If you have already confirmed, just log in."
      : undefined,
  });
  return (
    <>
      <Heading title="Welcome back">Log in to your Rajdhani account.</Heading>
      <form action={action} className="space-y-4">
        <input type="hidden" name="next" value={next} />
        {emailField(state)}
        <Field
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          error={state.fieldErrors?.password}
        />
        <p className="text-right text-sm">
          <Link href="/forgot-password" className={linkClasses}>Forgot password?</Link>
        </p>
        <FormMessage state={state} />
        <Submit pending="Logging in…">Log in</Submit>
      </form>
      <p className="mt-6 text-center text-sm text-ink-3">
        New to Rajdhani? <Link href="/signup" className={linkClasses}>Sign up</Link>
      </p>
    </>
  );
}

export function SignupForm() {
  const [state, action] = useActionState(signup, {});

  if (state.success) {
    return (
      <>
        <Heading title="Check your email">{state.success}</Heading>
        <Link href="/login" className={`${buttonClasses("primary", "lg")} w-full`}>
          Go to log in
        </Link>
        <p className="mt-4 text-center text-sm text-ink-3">
          Open the link in this same browser. Already registered? Just log in.
        </p>
      </>
    );
  }

  return (
    <>
      <Heading title="Create your account">Start keeping your bookings in one place.</Heading>
      <form action={action} className="space-y-4">
        <Field
          name="name"
          label="Name"
          autoComplete="name"
          required
          maxLength={80}
          defaultValue={state.values?.name}
          error={state.fieldErrors?.name}
        />
        {emailField(state)}
        <NewPasswordFields state={state} />
        <FormMessage state={state} />
        <Submit pending="Creating account…">Create account</Submit>
      </form>
      <p className="mt-6 text-center text-sm text-ink-3">
        Already have an account? <Link href="/login" className={linkClasses}>Log in</Link>
      </p>
    </>
  );
}

export function ForgotPasswordForm() {
  const [state, action] = useActionState(requestPasswordReset, {});
  return (
    <>
      <Heading title="Reset password">We will email you a link to choose a new one.</Heading>
      <form action={action} className="space-y-4">
        {emailField(state)}
        <FormMessage state={state} />
        <Submit pending="Sending…">Send reset link</Submit>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/login" className={linkClasses}>Back to log in</Link>
      </p>
    </>
  );
}

export function ResetPasswordForm() {
  const [state, action] = useActionState(updatePassword, {});
  return (
    <>
      <Heading title="Choose a new password">You will use it the next time you log in.</Heading>
      <form action={action} className="space-y-4">
        <NewPasswordFields state={state} />
        <FormMessage state={state} />
        <Submit pending="Saving…">Save new password</Submit>
      </form>
      <p className="mt-6 text-center text-sm">
        <Link href="/dashboard" className={linkClasses}>Back to dashboard</Link>
      </p>
    </>
  );
}

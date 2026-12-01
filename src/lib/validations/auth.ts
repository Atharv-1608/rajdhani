import { z } from "zod";

const email = z.string().trim().pipe(z.email("Enter a valid email address"));
const newPassword = z
  .string()
  .min(8, "Use at least 8 characters")
  .max(72, "Use 72 characters or fewer");

const matching = <T extends { password: string; confirmPassword: string }>(value: T) =>
  value.password === value.confirmPassword;
const mismatch = { message: "The passwords do not match", path: ["confirmPassword"] };

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Enter your password"),
});

export const signupSchema = z
  .object({
    name: z.string().trim().min(1, "Enter your name").max(80, "Keep your name under 80 characters"),
    email,
    password: newPassword,
    confirmPassword: z.string(),
  })
  .refine(matching, mismatch);

export const emailSchema = z.object({ email });

export const resetSchema = z
  .object({ password: newPassword, confirmPassword: z.string() })
  .refine(matching, mismatch);

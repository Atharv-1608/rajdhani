import type { Metadata } from "next";
import { InvoiceMaker } from "@/components/invoice/invoice-maker";
import { requireUser } from "@/lib/data/session";
import { todayInStudio } from "@/lib/dates";

export const metadata: Metadata = { title: "Invoice maker" };

export default async function InvoicesPage() {
  // Only signed-in people use this page. Nothing about the invoice itself reaches the server.
  await requireUser();
  return <InvoiceMaker today={todayInStudio()} />;
}

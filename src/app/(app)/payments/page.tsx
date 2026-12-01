import type { Metadata } from "next";
import { OutstandingRows, PaymentRows } from "@/components/bookings/lists";
import { Ledger, MoneyCard } from "@/components/dashboard/stat-card";
import { SetupNotice } from "@/components/layout/setup-notice";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { outstanding, paymentHistory, totalsFor } from "@/lib/calculations/finance";
import { getBookings } from "@/lib/data/bookings";
import { todayInStudio } from "@/lib/dates";
import { formatMoney } from "@/lib/money";

export const metadata: Metadata = { title: "Payments" };

export default async function PaymentsPage() {
  const result = await getBookings();
  if (result.setupNeeded) return <SetupNotice />;

  const totals = totalsFor(result.bookings);
  const history = paymentHistory(result.bookings);

  return (
    <div>
      <PageHeader title="Payments" subtitle="What has come in, and what is still owed." />
      <Ledger columns={3}>
        <MoneyCard
          label="Total amount received"
          value={formatMoney(totals.received)}
          note={`${history.length} ${history.length === 1 ? "payment" : "payments"} recorded`}
        />
        <MoneyCard
          highlight
          label="Pending payments"
          value={formatMoney(totals.pending)}
          note="Confirmed bookings, all months"
        />
        <MoneyCard
          label="Cancellation income"
          value={formatMoney(totals.cancellationIncome)}
          note="Kept on cancelled bookings"
        />
      </Ledger>
      <div className="mt-14 grid items-start gap-x-12 gap-y-14 lg:grid-cols-2">
        <Card title="Outstanding" note="Open a booking to record a payment">
          <OutstandingRows bookings={outstanding(result.bookings)} today={todayInStudio()} />
        </Card>
        <Card title="Payment history" note="Latest first">
          <PaymentRows entries={history} />
        </Card>
      </div>
    </div>
  );
}

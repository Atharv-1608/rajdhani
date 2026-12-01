import { cardClasses } from "@/components/ui/card";

/** Shown until the SQL migration has been run in Supabase. */
export function SetupNotice() {
  return (
    <div className={`${cardClasses} mx-auto max-w-xl p-8`}>
      <h1 className="text-2xl font-medium tracking-[-0.035em]">One step left: set up the database</h1>
      <p className="mt-2 text-ink-2">
        You are signed in, but Rajdhani&apos;s tables do not exist yet.
      </p>
      <ol className="mt-5 list-decimal space-y-2 pl-5 text-ink-2">
        <li>Open your project in the Supabase dashboard and choose SQL Editor.</li>
        <li>
          Paste the whole of{" "}
          <code className="rounded bg-wash px-1.5 py-0.5 text-sm break-all">
            supabase/migrations/20261201000000_bookings_and_payments.sql
          </code>
        </li>
        <li>Press Run, then reload this page.</li>
      </ol>
    </div>
  );
}

import { logout } from "@/app/actions/auth";
import { Avatar } from "@/components/ui/avatar";
import { buttonClasses } from "@/components/ui/button";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireUser } from "@/lib/data/session";

/** Uses the native popover, so it closes on Escape and outside taps. */
export async function UserMenu() {
  const user = await requireUser();
  return (
    <>
      <button
        type="button"
        popoverTarget="account-menu"
        aria-label="Account menu"
        className="rounded-full transition-[scale] duration-200 ease-spring hover:scale-105"
      >
        <Avatar name={user.name} />
      </button>
      <div
        id="account-menu"
        popover="auto"
        className="inset-auto top-16 right-[max(1rem,calc((100vw-1184px)/2+2rem))] m-0 w-64 rounded-xl border border-line bg-surface p-4 text-ink shadow-overlay"
      >
        <p className="truncate font-medium">{user.name}</p>
        <p className="truncate text-sm text-ink-3">{user.email}</p>
        <form action={logout} className="mt-3">
          <SubmitButton className={`${buttonClasses("outline", "sm")} w-full`} pendingLabel="Logging out…">
            Log out
          </SubmitButton>
        </form>
      </div>
    </>
  );
}

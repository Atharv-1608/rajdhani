import { Suspense } from "react";
import { Logo } from "@/components/brand/logo";
import { MobileNav } from "@/components/layout/mobile-nav";
import { AddBookingLink, NavLinks } from "@/components/layout/top-bar";
import { UserMenu } from "@/components/layout/user-menu";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-white"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-[1184px] items-center gap-6 px-4 sm:px-8">
          <Logo href="/dashboard" />
          <Suspense>
            <NavLinks />
          </Suspense>
          <div className="ml-auto flex items-center gap-3">
            <Suspense>
              <AddBookingLink />
            </Suspense>
            <Suspense fallback={<span className="size-10 rounded-full bg-wash" />}>
              <UserMenu />
            </Suspense>
          </div>
        </div>
      </header>
      <main
        id="main"
        className="mx-auto w-full max-w-[1184px] px-4 pt-10 pb-28 sm:px-8 sm:pt-14 lg:pb-24"
      >
        {children}
      </main>
      <Suspense>
        <MobileNav />
      </Suspense>
    </>
  );
}

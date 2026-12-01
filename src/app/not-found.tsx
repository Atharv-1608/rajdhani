import Link from "next/link";
import { buttonClasses } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="grid min-h-dvh place-items-center px-4 text-center">
      <div>
        <h1 className="text-5xl font-medium tracking-[-0.05em]">Page not found</h1>
        <p className="mt-3 text-ink-3">There is nothing at this address.</p>
        <Link href="/" className={`${buttonClasses()} mt-8`}>
          Back to the home page
        </Link>
      </div>
    </main>
  );
}

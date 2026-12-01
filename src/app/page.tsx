import Image from "next/image";
import Link from "next/link";
import { DOG_PHOTO } from "@/components/brand/dog-photo";
import { Logo } from "@/components/brand/logo";
import { buttonClasses } from "@/components/ui/button";
import { formatMoney, rupees } from "@/lib/money";

const features = [
  {
    title: "Every booking in one place",
    text: "Client, date, amount, contact details and notes. Search and filter to find any shoot in seconds.",
  },
  {
    title: "Payments you can trust",
    text: "Record advances and part payments as they arrive, and always see what is still owed.",
  },
  {
    title: "Status stays your call",
    text: "Confirmed, tentative or cancelled. Taking money never confirms a shoot behind your back.",
  },
  {
    title: "A clear monthly picture",
    text: "Earnings, collections, upcoming shoots and outstanding payments on a single dashboard.",
  },
];

/** A worked example of the counting rules: [stage, earnings, received, pending]. */
const journey: [string, number, number, number][] = [
  ["Enquiry pencilled in as tentative", 0, 0, 0],
  ["Client pays a ₹3,000 advance", 0, 3000, 0],
  ["You confirm the shoot", 10000, 3000, 7000],
  ["Client pays the remaining ₹7,000", 10000, 10000, 0],
];

const container = "mx-auto w-full max-w-[1120px] px-5 sm:px-8";
const navLink = "rounded-full px-3 py-2 text-[15px] text-ink-2 transition-colors hover:bg-wash hover:text-ink";
const heading = "text-[clamp(1.9rem,4vw,3rem)] leading-[1.06] font-medium tracking-[-0.045em]";

export default function LandingPage() {
  return (
    <>
      <header className="sticky top-0 z-30 border-b border-line bg-paper/90 backdrop-blur-md">
        <nav aria-label="Main" className={`${container} flex h-16 items-center gap-2`}>
          <Logo />
          <div className="ml-8 hidden md:flex">
            <a href="#features" className={navLink}>Features</a>
            <a href="#how-it-works" className={navLink}>How it works</a>
          </div>
          <Link href="/login" className={`${navLink} ml-auto`}>Login</Link>
          <Link href="/signup" className={`${buttonClasses("primary", "sm")} max-[379px]:!hidden`}>
            Get Started
          </Link>
        </nav>
      </header>

      <main>
        <section className={`${container} grid items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1.15fr_1fr] lg:gap-20 lg:py-28`}>
          <div>
            <h1 className="text-[clamp(2.5rem,5.6vw,4.25rem)] leading-[1.02] font-medium tracking-[-0.052em]">
              <span className="block">Your bookings.</span>
              <span className="block">Your business.</span>
              <span className="block text-ink-3">All in one place.</span>
            </h1>
            <p className="mt-7 max-w-md text-lg leading-relaxed text-ink-2">
              A simpler way to manage your shoots, track payments, and stay organised.
            </p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/signup" className={buttonClasses("primary", "lg")}>Get Started</Link>
              <Link href="/login" className={buttonClasses("quiet", "lg")}>Login</Link>
            </div>
          </div>
          <Image
            {...DOG_PHOTO}
            alt={DOG_PHOTO.alt}
            sizes="(min-width: 1024px) 30rem, (min-width: 520px) 30rem, 100vw"
            loading="eager"
            fetchPriority="high"
            className="mx-auto h-auto w-full max-w-[30rem] rounded-xl lg:mr-0"
          />
        </section>

        <section className="border-y border-line bg-wash">
          <p className={`${container} py-20 sm:py-24`}>
            <span className="block max-w-4xl text-[clamp(1.6rem,3.4vw,2.6rem)] leading-[1.2] font-medium tracking-[-0.04em] text-balance">
              Welcome to Rajdhani, a smarter, simpler way to manage your bookings and business.{" "}
              <span className="text-ink-3">
                Keep everything organized, stay on top of payments, and manage your operations
                effortlessly.
              </span>
            </span>
          </p>
        </section>

        <section id="features" className={`${container} scroll-mt-20 py-20 sm:py-28`}>
          <h2 className={`${heading} max-w-xl text-balance`}>
            Everything your day needs, nothing it doesn&apos;t.
          </h2>
          <ul className="mt-14 grid gap-x-16 sm:grid-cols-2">
            {features.map((f) => (
              <li key={f.title} className="border-t border-line-strong py-7">
                <h3 className="text-xl font-medium tracking-[-0.025em]">{f.title}</h3>
                <p className="mt-2 max-w-sm text-ink-3">{f.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="how-it-works" className="scroll-mt-16 border-y border-line bg-wash py-20 sm:py-28">
          <div className={`${container} grid items-start gap-12 lg:grid-cols-[2fr_3fr] lg:gap-16`}>
            <div>
              <h2 className={`${heading} text-balance`}>Booked money and real money, kept apart.</h2>
              <p className="mt-5 max-w-md text-ink-2">
                Follow one {formatMoney(rupees(10000))} booking. Only confirmed shoots count as
                earnings or pending payments. Cash counts as received the moment you record it.
              </p>
            </div>
            <ol className="divide-y divide-line rounded-xl border border-line bg-surface">
              {journey.map(([stage, earnings, got, due], i) => (
                <li key={stage} className="p-5 sm:p-6">
                  <p className="flex items-baseline gap-4 font-medium">
                    <span className="text-sm text-accent tabular-nums">{i + 1}</span>
                    {stage}
                  </p>
                  <dl className="mt-4 grid grid-cols-3 gap-2 pl-6">
                    {([
                      ["Earnings", earnings],
                      ["Received", got],
                      ["Pending", due],
                    ] as const).map(([label, value]) => (
                      <div key={label} className="min-w-0">
                        <dt className="text-xs text-ink-3">{label}</dt>
                        <dd className={`mt-0.5 font-medium tabular-nums sm:text-lg ${value ? "text-ink" : "text-ink-3"}`}>
                          {formatMoney(rupees(value))}
                        </dd>
                      </div>
                    ))}
                  </dl>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className={`${container} py-24 text-center sm:py-32`}>
          <h2 className="text-[clamp(2.25rem,5.5vw,4rem)] leading-[1.02] font-medium tracking-[-0.05em] text-balance">
            Bring your bookings home.
          </h2>
          <p className="mx-auto mt-5 max-w-md text-lg text-ink-3">
            Create an account and add your first shoot in a couple of minutes.
          </p>
          <Link href="/signup" className={`${buttonClasses("primary", "lg")} mt-9`}>Get Started</Link>
        </section>
      </main>

      <footer className="border-t border-line">
        <div className={`${container} flex flex-wrap items-center justify-between gap-6 py-10`}>
          <div>
            <Logo />
            <p className="mt-1 text-sm text-ink-3">
              A smarter, simpler way to manage your bookings and business.
            </p>
          </div>
          <nav aria-label="Footer" className="-mx-3 flex flex-wrap">
            <a href="#features" className={navLink}>Features</a>
            <a href="#how-it-works" className={navLink}>How it works</a>
            <Link href="/login" className={navLink}>Login</Link>
            <Link href="/signup" className={navLink}>Sign Up</Link>
          </nav>
        </div>
      </footer>
    </>
  );
}

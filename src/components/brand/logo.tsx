import Link from "next/link";

/** A plain wordmark with one small mark of the accent colour. */
export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="inline-block py-1 text-[22px] font-semibold tracking-[-0.05em] text-ink" aria-label="Rajdhani home">
      Rajdhani<span className="text-accent">.</span>
    </Link>
  );
}

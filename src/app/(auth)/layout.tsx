import Image from "next/image";
import { Logo } from "@/components/brand/logo";
import { DOG_PHOTO } from "@/components/brand/dog-photo";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="hidden flex-col items-center justify-center border-r border-line bg-wash px-12 lg:flex">
        <figure className="w-full max-w-[26rem]">
          <Image {...DOG_PHOTO} alt={DOG_PHOTO.alt} sizes="26rem" loading="eager" className="h-auto w-full rounded-xl" />
          <figcaption className="mt-6 text-2xl leading-snug font-medium tracking-[-0.035em] text-balance">
            Your bookings and payments, kept calmly in order.
          </figcaption>
        </figure>
      </aside>
      <div className="flex flex-col px-4 py-6 sm:px-8">
        <div>
          <Logo />
        </div>
        <main className="m-auto w-full max-w-sm py-10">{children}</main>
      </div>
    </div>
  );
}

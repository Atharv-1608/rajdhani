import type { Metadata, Viewport } from "next";
import "./globals.css";

const TITLE = "Rajdhani · Task & finance manager";
const DESCRIPTION =
  "Manage your bookings, track payments and keep your finances in order, all in one place.";

export const metadata: Metadata = {
  // Makes the preview image address absolute when a link is shared.
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL ??
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000"),
  ),
  title: { default: TITLE, template: "%s · Rajdhani" },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "Rajdhani",
    title: TITLE,
    description: DESCRIPTION,
    // JPEG rather than WebP: more apps can show it.
    images: [{ url: "/images/rajdhani-share.jpg", width: 640, height: 640, alt: "A golden dog with its tongue poking out" }],
  },
  twitter: { card: "summary", title: TITLE, description: DESCRIPTION },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN">
      <head>
        <link rel="preconnect" href="https://cdn.fontshare.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://api.fontshare.com/v2/css?f[]=general-sans@400,500,600&display=swap"
        />
      </head>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { SystemShell } from "@/components/shell/SystemShell";
import { ThemeHydrator } from "@/components/shell/ThemeHydrator";
import { THEME_INIT_SCRIPT } from "@/lib/state/themeStore";
import "./globals.css";

// Self-hosted (no runtime fetch to Google's font CDN) — see Blueprint §13.

const siteUrl = "https://tusharagrawal.dev";
const description =
  "Software engineer and builder — full-stack, AI, and e-commerce systems. Give this site a problem and watch it design a solution.";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Tushar Agarwal",
    template: "%s · Tushar Agarwal",
  },
  description,
  openGraph: {
    title: "Tushar Agarwal",
    description,
    type: "website",
    url: siteUrl,
  },
  twitter: {
    card: "summary_large_image",
    title: "Tushar Agarwal",
    description,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${GeistSans.variable} ${GeistMono.variable} h-full`}
      suppressHydrationWarning
    >
      <head>
        {/* Blocking, pre-hydration: applies the stored theme before first paint
            so a light/system-light visitor never sees a flash of the dark
            palette. See src/lib/state/themeStore.ts. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-bg text-ink antialiased">
        <ThemeHydrator />
        <SystemShell>{children}</SystemShell>
      </body>
    </html>
  );
}

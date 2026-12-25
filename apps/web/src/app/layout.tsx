import type { Metadata, Viewport } from "next";
import { Instrument_Serif } from "next/font/google";
import { Suspense } from "react";
import { SiteHeader } from "@/components/site-header";
import { TabBar } from "@/components/tab-bar";
import { getViewer } from "@/lib/supabase/server";
import { env } from "@/lib/env";
import "./globals.css";

const serif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  variable: "--font-instrument-serif",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(env.siteUrl),
  title: { default: "Gala — places worth trying in BGC & Makati", template: "%s · Gala" },
  description:
    "Discover cafés, date spots, hidden gems and weekend plans in BGC and Makati, recommended by real people. Save them, plan with collections, share your own.",
  applicationName: "Gala",
  openGraph: { type: "website", siteName: "Gala", locale: "en_PH" },
  twitter: { card: "summary_large_image" },
  appleWebApp: { title: "Gala", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#FBFAF7" },
    { media: "(prefers-color-scheme: dark)", color: "#0E0D0C" },
  ],
  viewportFit: "cover",
};

async function Tabs() {
  const viewer = await getViewer();
  return <TabBar username={viewer?.profile.username ?? null} />;
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={serif.variable}>
      <body className="min-h-dvh">
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-surface focus:px-4 focus:py-2">
          Skip to content
        </a>
        <Suspense fallback={<div className="h-16 border-b border-separator" />}>
          <SiteHeader />
        </Suspense>
        <main id="main" className="pb-24 md:pb-16">
          {children}
        </main>
        <Suspense fallback={null}>
          <Tabs />
        </Suspense>
      </body>
    </html>
  );
}

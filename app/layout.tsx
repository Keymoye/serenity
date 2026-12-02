import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SpaNavbar } from "@/components/layout/SpaNavbar";
import { SpaFooter } from "@/components/layout/SpaFooter";
import { CurrentUserNav } from "@/components/layout/CurrentUserNav";
import { CrossTabAuthSync } from "@/components/layout/LogoutButton";
import { ToastProvider } from "@/components/ui/Toast";
import { QueryProvider } from "@/components/query/QueryProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Serenity Spa Booking",
  description: "Online spa booking platform built with Next.js and Supabase.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased bg-spa-cream text-slate-900`}>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-sky-600 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:outline-none focus:ring-2 focus:ring-sky-400"
        >
          Skip to main content
        </a>
        <ToastProvider>
          <QueryProvider>
            {/* Auth is resolved in a nested server component (F-008): the root
                layout stays static and only the navbar subtree suspends, so
                anonymous visitors no longer force a dynamic render per request. */}
            <Suspense fallback={<SpaNavbar current={null} />}>
              <CurrentUserNav />
            </Suspense>

            {/* Cross-tab session sync: if another tab signs the user out,
                this tab redirects to login so stale auth state can't persist. */}
            <CrossTabAuthSync />

            <main id="main-content" className="mx-auto min-h-screen max-w-wide px-4 py-6">{children}</main>

            <SpaFooter />
          </QueryProvider>
        </ToastProvider>
      </body>
    </html>
  );
}
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "WellConnect | Wellness Marketplace",
  description: "Demo wellness marketplace platform built with Next.js, Supabase, PostgreSQL, and Stripe.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}

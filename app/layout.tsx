import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ADS Daily Site Report",
  description: "Avangarde Design Services — MSCP T3 Daily Site Report Generator",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased bg-slate-50">{children}</body>
    </html>
  );
}

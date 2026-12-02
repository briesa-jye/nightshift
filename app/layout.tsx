import type { Metadata } from "next";
import { Figtree, Manrope, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const figtree = Figtree({ variable: "--font-figtree", subsets: ["latin"], display: "swap" });
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
const jb = JetBrains_Mono({ variable: "--font-jb", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "Nightshift | Your property management back office, done by morning",
  description: "Receipting, reconciliation, arrears, invoices and month end, prepared overnight and waiting for your approval. Priced per property.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU" className={`${figtree.variable} ${manrope.variable} ${jb.variable}`}>
      <body>{children}</body>
    </html>
  );
}

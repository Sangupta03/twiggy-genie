import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree, IBM_Plex_Mono } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";

// Next.js downloads these when the site is built and serves them itself, so
// visitors never contact Google. globals.css decides where each one is used.
const heading = Bricolage_Grotesque({ subsets: ["latin"], variable: "--heading" });
const body = Figtree({ subsets: ["latin"], variable: "--body" });
const receipt = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "600"], variable: "--receipt" });

export const metadata: Metadata = {
  title: "Twiggy Genie",
  description: "Order food from any AI assistant, with every dish safety-checked.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable} ${receipt.variable}`}>
      <body>{children}</body>
    </html>
  );
}

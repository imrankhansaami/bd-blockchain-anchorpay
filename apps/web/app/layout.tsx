import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-manrope",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "BD Blockchain AnchorPay — Payments you can verify",
    template: "%s · BD Blockchain AnchorPay",
  },
  description:
    "A merchant payment gateway for Bangladeshi marketplaces: T+0 settlement, double-entry books, marketplace escrow and permissioned on-chain proofs.",
  keywords: [
    "payment gateway Bangladesh",
    "bKash",
    "Nagad",
    "settlement",
    "marketplace escrow",
    "blockchain payments",
    "BD Blockchain AnchorPay",
  ],
  openGraph: {
    title: "BD Blockchain AnchorPay — Payments you can verify",
    description:
      "T+0 settlement, double-entry books and a Merkle proof for every taka. Built for Bangladeshi marketplaces.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1220",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="anchor" data-scroll-behavior="smooth" suppressHydrationWarning>
      <body
        className={`${manrope.variable} ${plexMono.variable} font-sans antialiased`}
        suppressHydrationWarning
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}

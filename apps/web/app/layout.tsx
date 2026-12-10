import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Manrope } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { isStaticDemo, staticDemoRepo } from "@/lib/static-demo";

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
        {isStaticDemo ? (
          <div className="pointer-events-none fixed inset-x-0 bottom-3 z-[60] flex justify-center px-4">
            <div className="pointer-events-auto max-w-full rounded-full border border-amber-300/70 bg-amber-50/95 px-3.5 py-1.5 text-center text-[10px] leading-4 text-amber-900 shadow-lg backdrop-blur">
              GitHub Pages preview ·{" "}
              <a
                href={staticDemoRepo}
                target="_blank"
                rel="noreferrer"
                className="font-semibold underline underline-offset-2"
              >
                run the full sandbox
              </a>
            </div>
          </div>
        ) : null}
      </body>
    </html>
  );
}

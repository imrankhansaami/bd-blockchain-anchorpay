import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, Inter, Noto_Sans_Bengali } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { StaticDemoBadge } from "@/components/static-demo-badge";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const bengali = Noto_Sans_Bengali({
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-bengali",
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
  alternates: {
    languages: {
      en: "/",
      bn: "/bn",
    },
  },
};

export const viewport: Viewport = {
  themeColor: "#0b1220",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="anchor"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${bengali.variable} ${plexMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var key="anchorpay.theme";var saved=localStorage.getItem(key);var dark=window.matchMedia("(prefers-color-scheme: dark)").matches;var theme=saved==="dark"||saved==="light"?saved:(dark?"dark":"light");document.documentElement.dataset.theme=theme==="dark"?"anchor-dark":"anchor";document.documentElement.style.colorScheme=theme;}catch(e){}})();`,
          }}
        />
      </head>
      <body className="font-sans antialiased" suppressHydrationWarning>
        <Providers>{children}</Providers>
        <StaticDemoBadge />
      </body>
    </html>
  );
}

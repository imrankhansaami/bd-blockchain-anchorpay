import type { CheckoutSession } from "./types";

/**
 * GitHub Pages serves a static build. The marketing site and the hosted
 * checkout demo work without a backend; the merchant/admin sandbox needs the
 * FastAPI + Postgres stack from the repository.
 */
export const isStaticDemo = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

export const staticDemoRepo =
  "https://github.com/imrankhansaami/bd-blockchain-anchorpay";

export const staticDemoRunLocally = `${staticDemoRepo}#run-locally`;

export const staticCheckoutSession: CheckoutSession = {
  payment_id: "pay_demo_2026_1042",
  reference: "ORD-2026-1042",
  description: "Handwoven jamdani saree",
  amount_minor: 480_000,
  currency: "BDT",
  status: "created",
  merchant_name: "Nokshi Mart Limited",
  store_name: "Dhaka Craft",
  brand_color: "#0f766e",
  support_email: "support@anchorpay.dev",
  support_phone: "+880 1700 000000",
  methods: [
    {
      id: "card",
      label: "Visa / Mastercard",
      channel: "card",
      description: "Sandbox card 4242 4242 4242 4242",
    },
    {
      id: "mfs_bkash",
      label: "bKash",
      channel: "mfs",
      description: "Wallet · instant confirmation",
    },
    {
      id: "mfs_nagad",
      label: "Nagad",
      channel: "mfs",
      description: "Wallet · instant confirmation",
    },
    {
      id: "mfs_rocket",
      label: "Rocket",
      channel: "mfs",
      description: "Wallet · instant confirmation",
    },
    {
      id: "bank",
      label: "Internet banking",
      channel: "bank",
      description: "City Bank · sandbox",
    },
    {
      id: "qr",
      label: "Bangla QR",
      channel: "qr",
      description: "Scan with any Bangla QR app",
    },
  ],
  expires_at: "2030-01-01T00:00:00Z",
  customer_name: "Ayesha Rahman",
};

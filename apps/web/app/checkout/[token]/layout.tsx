import type { ReactNode } from "react";

export function generateStaticParams() {
  return [{ token: "demo_checkout_001" }];
}

export default function CheckoutTokenLayout({ children }: { children: ReactNode }) {
  return children;
}

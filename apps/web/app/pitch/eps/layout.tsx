import type { ReactNode } from "react";

export const metadata = {
  title: {
    absolute: "EPS × AnchorPay — Settlement proof briefing",
  },
  description:
    "A private technical briefing for EPS: add a permissioned settlement and audit layer beside the existing gateway.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function PitchLayout({ children }: { children: ReactNode }) {
  return children;
}

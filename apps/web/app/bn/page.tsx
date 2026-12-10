import type { Metadata } from "next";
import { HomePage } from "@/components/marketing/home-page";
import { BanglaTranslator } from "@/components/i18n/bangla-translator";

export const metadata: Metadata = {
  title: {
    absolute: "বিডি ব্লকচেইন অ্যাংকরপে — যাচাইযোগ্য পেমেন্ট",
  },
  description:
    "বাংলাদেশি মার্কেটপ্লেসের জন্য মার্চেন্ট পেমেন্ট গেটওয়ে: T+0 সেটেলমেন্ট, ডাবল-এন্ট্রি হিসাব, মার্কেটপ্লেস এসক্রো এবং পারমিশনড অন-চেইন প্রুফ।",
  alternates: {
    languages: {
      en: "/",
      bn: "/bn",
    },
  },
};

export default function BanglaPage() {
  return (
    <BanglaTranslator>
      <HomePage locale="bn" />
    </BanglaTranslator>
  );
}

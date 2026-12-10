import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Logo } from "@/components/logo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-base-200 px-6 text-center">
      <Logo />
      <p className="mt-10 text-xs font-semibold uppercase tracking-[0.2em] text-teal-700">
        404
      </p>
      <h1 className="mt-3 text-3xl font-semibold tracking-tight">This page moved.</h1>
      <p className="mt-2 max-w-md text-sm leading-6 text-base-content/60">
        The link you followed doesn&apos;t exist. The money is still safe — every payment has a
        receipt.
      </p>
      <Link href="/" className="btn btn-primary mt-6 gap-2">
        <ArrowLeft className="h-4 w-4" /> Back home
      </Link>
    </div>
  );
}

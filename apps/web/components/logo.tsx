import Link from "next/link";
import { cn } from "@/lib/utils";

export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-[11px] bg-gradient-to-br from-teal via-emerald-500 to-lime-400 shadow-[0_8px_24px_-10px_rgba(16,185,129,0.9)]",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none">
        <path
          d="M16 5.5 26 26h-5.1l-1.7-4.1h-6.4L11.1 26H6L16 5.5Z"
          fill="white"
          fillOpacity="0.96"
        />
        <path d="M14.1 17.8h3.8L16 13.2l-1.9 4.6Z" fill="#0f766e" />
        <circle cx="24.2" cy="24.2" r="2.2" fill="#ecfdf5" />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  textClassName,
  markClassName,
  href = "/",
}: {
  className?: string;
  textClassName?: string;
  markClassName?: string;
  href?: string;
}) {
  return (
    <Link
      href={href}
      aria-label="BD Blockchain AnchorPay"
      className={cn("flex items-center gap-2.5", className)}
    >
      <LogoMark className={markClassName} />
      <span className={cn("flex flex-col leading-none", textClassName)}>
        <span className="text-[8px] font-semibold uppercase tracking-[0.16em] opacity-55">
          BD Blockchain
        </span>
        <span className="mt-0.5 text-[15px] font-semibold tracking-[-0.02em]">AnchorPay</span>
      </span>
    </Link>
  );
}

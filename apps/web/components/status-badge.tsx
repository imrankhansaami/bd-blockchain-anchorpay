import { statusClass, statusLabel } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StatusBadge({
  status,
  className,
  dot = true,
}: {
  status: string;
  className?: string;
  dot?: boolean;
}) {
  return (
    <span
      className={cn(
        "badge badge-sm gap-1.5 border-0 font-medium capitalize",
        statusClass(status),
        className,
      )}
    >
      {dot ? <span className="h-1.5 w-1.5 rounded-full bg-current opacity-70" /> : null}
      {statusLabel(status)}
    </span>
  );
}

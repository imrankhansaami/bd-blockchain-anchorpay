import { format, formatDistanceToNow, parseISO } from "date-fns";

const SYMBOLS: Record<string, string> = {
  BDT: "৳",
  USD: "$",
  AED: "AED ",
  SGD: "S$",
  EUR: "€",
};

export function formatMoney(minor: number, currency = "BDT"): string {
  const value = (minor || 0) / 100;
  const symbol = SYMBOLS[currency] ?? `${currency} `;
  return `${symbol}${value.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatMoneyShort(minor: number, currency = "BDT"): string {
  const value = (minor || 0) / 100;
  const symbol = SYMBOLS[currency] ?? `${currency} `;
  if (Math.abs(value) >= 10_000_000) return `${symbol}${(value / 1_000_000).toFixed(1)}M`;
  if (Math.abs(value) >= 100_000) return `${symbol}${(value / 1_000).toFixed(1)}k`;
  return `${symbol}${value.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function formatNumber(value: number): string {
  return value.toLocaleString("en-US");
}

export function formatBps(bps: number): string {
  return `${(bps / 100).toFixed(2)}%`;
}

export function formatDate(value?: string | null): string {
  if (!value) return "—";
  try {
    return format(parseISO(value), "dd MMM yyyy");
  } catch {
    return value;
  }
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  try {
    return format(parseISO(value), "dd MMM yyyy, HH:mm");
  } catch {
    return value;
  }
}

export function timeAgo(value?: string | null): string {
  if (!value) return "—";
  try {
    return formatDistanceToNow(parseISO(value), { addSuffix: true });
  } catch {
    return value;
  }
}

export function initials(name?: string | null): string {
  if (!name) return "AP";
  return name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

export function truncateMiddle(value: string, front = 8, back = 6): string {
  if (value.length <= front + back + 3) return value;
  return `${value.slice(0, front)}…${value.slice(-back)}`;
}

export const STATUS_LABELS: Record<string, string> = {
  created: "Created",
  pending: "Pending",
  authorized: "Authorized",
  captured: "Captured",
  failed: "Failed",
  cancelled: "Cancelled",
  refunded: "Refunded",
  partially_refunded: "Partially refunded",
  expired: "Expired",
  anchored: "Anchored",
  paid: "Paid",
  funded: "Funded",
  disputed: "Disputed",
  released: "Released",
  resolved: "Resolved",
  delivered: "Delivered",
  processing: "Processing",
  operational: "Operational",
  degraded: "Degraded",
  outage: "Outage",
};

export function statusClass(status: string): string {
  switch (status) {
    case "captured":
    case "paid":
    case "anchored":
    case "released":
    case "resolved":
    case "delivered":
    case "operational":
      return "badge-success";
    case "pending":
    case "partially_refunded":
    case "disputed":
    case "degraded":
      return "badge-warning";
    case "failed":
    case "outage":
      return "badge-error";
    case "refunded":
    case "funded":
    case "processing":
      return "badge-info";
    default:
      return "badge-ghost";
  }
}

export function statusLabel(status: string): string {
  return STATUS_LABELS[status] ?? status.replaceAll("_", " ");
}

const METHOD_LABELS: Record<string, string> = {
  card: "Visa / Mastercard",
  card_intl: "International card",
  mfs_bkash: "bKash",
  mfs_nagad: "Nagad",
  mfs_rocket: "Rocket",
  bank: "Internet banking",
  wallet: "Wallet",
};

export function methodLabel(method?: string | null): string {
  if (!method) return "—";
  return METHOD_LABELS[method] ?? method;
}

export function maskEmail(email?: string | null): string {
  if (!email) return "—";
  const [name, domain] = email.split("@");
  if (!domain) return email;
  return `${name.slice(0, 2)}${"*".repeat(Math.max(name.length - 2, 1))}@${domain}`;
}

export function daysUntil(value?: string | null): number {
  if (!value) return 0;
  const target = new Date(value).getTime();
  return Math.max(0, Math.ceil((target - Date.now()) / 86_400_000));
}

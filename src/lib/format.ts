export function formatDate(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Riyadh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(date);
}

export function formatDateTime(value?: string | null) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Riyadh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function dateInput(value?: string | null) {
  if (!value) return "";
  return value.slice(0, 10);
}

export function formatSar(amount?: { halalas?: number; sar?: number } | number | null) {
  const halalas =
    typeof amount === "number"
      ? amount
      : amount?.halalas != null
        ? amount.halalas
        : amount?.sar != null
          ? Math.round(amount.sar * 100)
          : undefined;
  if (halalas == null || Number.isNaN(halalas)) return "";
  const negative = halalas < 0;
  const abs = Math.abs(Math.round(halalas));
  const whole = Math.floor(abs / 100).toLocaleString("en-US");
  const frac = String(abs % 100).padStart(2, "0");
  return `SAR ${negative ? "-" : ""}${whole}.${frac}`;
}

export function formatKm(value?: number | null) {
  if (value == null) return "";
  return `${value.toLocaleString("en-US")} km`;
}

export function initials(name: string, fallback = "US") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return fallback;
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function statusClass(code?: string) {
  if (!code) return "bg-status-muted-bg text-status-muted";
  if (["ok", "valid", "paid", "active", "approved", "delivered", "sent"].includes(code)) {
    return "bg-status-ok-bg text-status-ok";
  }
  if (["due_soon", "expiring_soon", "expiring", "unpaid", "pending", "submitted", "queued", "open"].includes(code)) {
    return "bg-status-warn-bg text-status-warn";
  }
  if (["overdue", "expired", "rejected", "failed", "suspended"].includes(code)) {
    return "bg-status-danger-bg text-status-danger";
  }
  return "bg-status-muted-bg text-status-muted";
}

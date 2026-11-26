export function formatDate(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function formatDateTime(value?: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function displayValue(value: unknown): string {
  if (value == null || value === "") return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "—";
}

export function asNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim()) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function formatMoney(value: unknown, currency?: string | null): string {
  if (value == null || value === "") return "—";

  if (typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (typeof record.formatted === "string" && record.formatted) {
      return record.formatted;
    }
    const nestedCurrency =
      (typeof record.currencyCode === "string" && record.currencyCode) ||
      (typeof record.currency === "string" && record.currency) ||
      currency;
    return formatMoney(record.amount ?? record.total ?? record.value, nestedCurrency);
  }

  const amount = asNumber(value);
  if (amount == null) {
    return typeof value === "string" ? value : "—";
  }

  try {
    return new Intl.NumberFormat(undefined, {
      style: currency ? "currency" : "decimal",
      currency: currency || undefined,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return currency ? `${amount.toFixed(2)} ${currency}` : amount.toFixed(2);
  }
}

export function formatTimeRange(start?: string | null, end?: string | null): string {
  const startLabel = formatClock(start);
  const endLabel = formatClock(end);
  if (startLabel === "—" && endLabel === "—") return "—";
  return `${startLabel} – ${endLabel}`;
}

function formatClock(value?: string | null): string {
  if (!value) return "—";
  const match = value.match(/^(\d{1,2}):(\d{2})/);
  if (!match) return value;
  return `${match[1].padStart(2, "0")}:${match[2]}`;
}

export function titleCase(value?: string | null): string {
  if (!value) return "—";
  return value.replace(/_/g, " ");
}

export function toStartIso(date: string): string | undefined {
  return date ? `${date}T00:00:00.000Z` : undefined;
}

export function toEndIso(date: string): string | undefined {
  return date ? `${date}T23:59:59.999Z` : undefined;
}

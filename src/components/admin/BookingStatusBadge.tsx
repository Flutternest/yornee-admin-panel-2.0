import { Badge } from "@/components/ui/badge";
import { titleCase } from "@/lib/format";

const statusStyles: Record<string, string> = {
  confirmed: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300",
  cancelled: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  started: "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300",
  fare_shown: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  fare_validated: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  awaiting_passengers: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  awaiting_payment: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  rooms_shown: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  rate_selected: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  confirming: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
};

export function BookingStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      variant="outline"
      className={`border-0 capitalize ${statusStyles[status] ?? "bg-muted text-muted-foreground"}`}
    >
      {titleCase(status)}
    </Badge>
  );
}

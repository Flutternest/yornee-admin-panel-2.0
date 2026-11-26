import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { JsonDialog } from "@/components/admin/JsonDialog";
import { QueryState } from "@/components/admin/PageHeader";
import { getTripItinerary } from "@/lib/admin-api";
import { ApiError } from "@/lib/api";
import { displayValue, formatDate, formatTimeRange, titleCase } from "@/lib/format";
import type { AdminItineraryItem } from "@/types/admin";
import type { TripDetailContext } from "@/pages/admin/TripDetail";

function isConfirmed(item: AdminItineraryItem) {
  const kind = item.kind;
  if (kind !== "hotel" && kind !== "flight" && kind !== "event") return false;
  return item.status === "accepted" || item.source === "booking";
}

function kindStyle(kind: string) {
  switch (kind) {
    case "flight":
      return "bg-sky-100 text-sky-800 dark:bg-sky-900/30 dark:text-sky-300";
    case "hotel":
      return "bg-violet-100 text-violet-800 dark:bg-violet-900/30 dark:text-violet-300";
    case "event":
      return "bg-pink-100 text-pink-800 dark:bg-pink-900/30 dark:text-pink-300";
    default:
      return "bg-muted text-muted-foreground";
  }
}

function statusStyle(item: AdminItineraryItem) {
  if (isConfirmed(item)) {
    return "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/30 dark:text-emerald-300";
  }
  if (item.status === "accepted") {
    return "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300";
  }
  if (item.status === "dismissed") {
    return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
  }
  return "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300";
}

function statusLabel(item: AdminItineraryItem) {
  if (isConfirmed(item)) return "Confirmed";
  if (item.status === "accepted") return "Accepted";
  return titleCase(item.status);
}

export default function TripItineraryTab() {
  const { trip } = useOutletContext<TripDetailContext>();

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin", "trip", trip.id, "itinerary"],
    queryFn: () => getTripItinerary(trip.id),
  });

  const errorMessage =
    error instanceof ApiError ? error.message : error ? "Failed to load itinerary." : null;

  const days = data?.days ?? [];

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Same day-by-day itinerary the mobile app shows: suggestions, accepted activities, and
        confirmed hotels, flights, and events.
      </p>

      <QueryState
        loading={isLoading}
        error={errorMessage}
        empty={!days.length}
        emptyMessage="No itinerary days for this group."
      >
        <div className="space-y-6">
          {days.map((day) => (
            <section key={day.date} className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">{formatDate(day.date)}</h3>
              {day.items.length === 0 ? (
                <p className="text-sm text-muted-foreground">No items on this day.</p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                  {day.items.map((item) => (
                    <Card key={item.id} className="border border-border shadow-panel dark:shadow-none">
                      <CardContent className="pt-4 space-y-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline" className={`border-0 capitalize ${kindStyle(item.kind)}`}>
                            {item.kind}
                          </Badge>
                          <Badge variant="outline" className={`border-0 ${statusStyle(item)}`}>
                            {statusLabel(item)}
                          </Badge>
                          <span className="text-xs text-muted-foreground ml-auto">
                            {formatTimeRange(item.startTime, item.endTime)}
                          </span>
                        </div>
                        <div>
                          <p className="font-medium text-sm">{item.title}</p>
                          {item.subtitle && (
                            <p className="text-sm text-muted-foreground">{item.subtitle}</p>
                          )}
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs text-muted-foreground capitalize">
                            Source: {displayValue(item.source)}
                          </p>
                          {item.payload && Object.keys(item.payload).length > 0 && (
                            <JsonDialog title={item.title} data={item.payload} />
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      </QueryState>
    </div>
  );
}
